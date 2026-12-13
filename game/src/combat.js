// combat.js — turn-based combat rules. Pure state transitions plus
// an `fx` callback so render.js can show damage numbers, flashes,
// screen shake and sound without the rules knowing about the DOM.

import { cardEffects, cardCost, makeCardInstance, REWARD_POOL } from './cards.js';
import { rollEncounter, nextIntent } from './enemies.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const hasRelic = (run, id) => run.relics.includes(id);

export function startCombat(run, nodeType, floor, rng) {
  const combat = {
    nodeType, floor, turn: 0, over: false, won: false, busy: false,
    enemies: rollEncounter(rng, nodeType, floor),
    drawPile: rng.shuffle(run.deck), hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3 + (hasRelic(run, 'crownshard') ? 1 : 0),
    block: hasRelic(run, 'slagplate') ? 8 : 0,
    strength: hasRelic(run, 'whetstone') ? 1 : 0,
    weak: 0, vuln: 0, thorns: 0,
    plating: hasRelic(run, 'ironboots') ? 1 : 0,
    powers: {}, log: '', selectedUid: null, rng,
  };
  if (hasRelic(run, 'pyrebrand')) for (const e of combat.enemies) e.poison += 3;
  for (const e of combat.enemies) nextIntent(e, floor);
  return combat;
}

export function drawCards(combat, count, fx) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      fx?.('shuffle');
    }
    combat.hand.push(combat.drawPile.pop());
    fx?.('draw');
  }
}

export function startPlayerTurn(run, combat, fx) {
  combat.turn += 1;
  combat.energy = combat.maxEnergy +
    (hasRelic(run, 'hourglass') && combat.turn % 3 === 0 ? 1 : 0);
  if (combat.plating > 0) combat.block += combat.plating;
  else if (combat.turn > 1) combat.block = 0;
  if (combat.powers.rageForge) combat.strength += combat.powers.rageForge;
  if (combat.powers.furnaceHeart) {
    for (const e of livingEnemies(combat)) applyPoison(e, combat.powers.furnaceHeart, fx);
  }
  const drawCount = 5 + (combat.powers.masterPlan ? 1 : 0) +
    (combat.turn === 1 && hasRelic(run, 'towerbell') ? 2 : 0);
  drawCards(combat, drawCount, fx);
  if (combat.turn === 1 && hasRelic(run, 'magnetstone')) conjureCards(combat, 1);
  combat.log = `Turn ${combat.turn} — play your cards, then End Turn.`;
  checkCombatEnd(run, combat, fx);
}

export const livingEnemies = (combat) => combat.enemies.filter((e) => e.alive);

function conjureCards(combat, count) {
  for (let i = 0; i < count && combat.hand.length < 10; i++) {
    const inst = makeCardInstance(combat.rng.pick(REWARD_POOL).id);
    inst.costOverride = 0;
    combat.hand.push(inst);
  }
}

export function applyPoison(enemy, amount, fx) {
  enemy.poison += amount;
  fx?.('poison', { enemy, amount });
}

export function damageEnemy(run, combat, enemy, rawAmount, fx, opts = {}) {
  if (!enemy.alive) return 0;
  let amount = rawAmount;
  if (!opts.ignoreModifiers) {
    if (combat.weak > 0 && opts.fromAttack) amount = Math.floor(amount * 0.75);
    if (enemy.vuln > 0 && opts.fromAttack) amount = Math.floor(amount * 1.5);
  }
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  fx?.('enemyHit', { enemy, amount: dealt, blocked, big: dealt >= 16 });
  if (enemy.hp <= 0) {
    enemy.alive = false;
    enemy.hp = 0;
    fx?.('enemyDeath', { enemy });
  }
  return dealt;
}

export function damagePlayer(run, combat, rawAmount, fx, sourceEnemy = null) {
  let amount = rawAmount;
  if (sourceEnemy && sourceEnemy.weak > 0) amount = Math.floor(amount * 0.75);
  if (combat.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(combat.block, amount);
  combat.block -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  fx?.('playerHit', { amount: dealt, blocked, big: dealt >= 14 });
  if (sourceEnemy && combat.thorns > 0 && sourceEnemy.alive) {
    damageEnemy(run, combat, sourceEnemy, combat.thorns, fx, { ignoreModifiers: true });
  }
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; fx?.('defeat'); }
  return dealt;
}

export function canPlay(combat, inst) {
  return !combat.over && !combat.busy && cardCost(inst) <= combat.energy;
}

/* Play one card from hand. `target` is an enemy object or null.
   Returns true when the card was played. */
export function playCard(run, combat, inst, target, fx) {
  if (!canPlay(combat, inst)) return false;
  const fxDef = cardEffects(inst);
  const targets = fxDef.aoe ? livingEnemies(combat)
    : target ? [target] : livingEnemies(combat).slice(0, 1);
  combat.energy -= cardCost(inst);
  combat.hand = combat.hand.filter((c) => c.uid !== inst.uid);
  combat.selectedUid = null;
  fx?.('playCard', { inst });

  if (fxDef.block) { combat.block += fxDef.block; fx?.('block', { amount: fxDef.block }); }
  if (fxDef.strength) { combat.strength += fxDef.strength; fx?.('buff', { text: `+${fxDef.strength} STR` }); }
  if (fxDef.thorns) { combat.thorns += fxDef.thorns; fx?.('buff', { text: `+${fxDef.thorns} Thorns` }); }
  if (fxDef.plating) { combat.plating += fxDef.plating; fx?.('buff', { text: `+${fxDef.plating} Plating` }); }
  if (fxDef.power) {
    if (fxDef.power === 'furnaceHeart') combat.powers.furnaceHeart = 3;
    if (fxDef.power === 'furnaceHeartPlus') combat.powers.furnaceHeart = 5;
    if (fxDef.power === 'rageForge') combat.powers.rageForge = 1;
    if (fxDef.power === 'rageForgePlus') combat.powers.rageForge = 2;
    if (fxDef.power === 'masterPlan') combat.powers.masterPlan = 1;
    fx?.('buff', { text: 'POWER!' });
  }
  if (fxDef.energy) { combat.energy += fxDef.energy; fx?.('energy', { amount: fxDef.energy }); }
  if (fxDef.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fxDef.heal);
    fx?.('heal', { amount: fxDef.heal });
  }
  if (fxDef.selfDmg) damagePlayer(run, combat, fxDef.selfDmg, fx);

  for (const enemy of targets) {
    if (fxDef.stripBlock) enemy.block = 0;
    if (fxDef.poison) applyPoison(enemy, fxDef.poison, fx);
    if (fxDef.weak) { enemy.weak += fxDef.weak; fx?.('debuff', { enemy, text: 'WEAK' }); }
    if (fxDef.vuln) { enemy.vuln += fxDef.vuln; fx?.('debuff', { enemy, text: 'VULNERABLE' }); }
    let base = null;
    if (fxDef.dmg) base = fxDef.dmg + combat.strength;
    if (fxDef.detonate) base = enemy.poison * fxDef.detonate;
    if (fxDef.dmgFromBlock) base = combat.block;
    if (fxDef.execute && enemy.hp * 2 < enemy.maxHp) base *= 2;
    if (base !== null) {
      const hits = fxDef.hits || 1;
      for (let h = 0; h < hits; h++) {
        damageEnemy(run, combat, enemy, base, fx, { fromAttack: Boolean(fxDef.dmg) });
      }
    }
  }
  if (fxDef.whirlwind) {
    const spent = combat.energy;
    combat.energy = 0;
    for (const enemy of livingEnemies(combat)) {
      damageEnemy(run, combat, enemy, fxDef.whirlwind * Math.max(1, spent) + combat.strength, fx, { fromAttack: true });
    }
  }
  if (fxDef.draw) drawCards(combat, fxDef.draw, fx);
  if (fxDef.conjure) conjureCards(combat, fxDef.conjure === true ? 1 : fxDef.conjure);

  if (inst.def.type !== 'power') {
    if (fxDef.exhaust) combat.exhaustPile.push(inst);
    else combat.discardPile.push(inst);
  }
  combat.log = `Played ${inst.def.name}${inst.upgraded ? '+' : ''}.`;
  checkCombatEnd(run, combat, fx);
  return true;
}

export function checkCombatEnd(run, combat, fx) {
  if (!combat.over && livingEnemies(combat).length === 0) {
    combat.over = true;
    combat.won = true;
    fx?.('victory');
  }
  return combat.over;
}

/* End the player's turn: discard (respecting Retain, burning
   Ethereal), then each living enemy ticks Ember and acts on the
   intent it showed. Animated with small delays. */
export async function endPlayerTurn(run, combat, fx, rerender) {
  if (combat.over || combat.busy) return;
  combat.busy = true;
  combat.selectedUid = null;
  const kept = [];
  for (const inst of combat.hand) {
    const def = cardEffects(inst);
    if (def.retain) kept.push(inst);
    else if (def.ethereal) combat.exhaustPile.push(inst);
    else combat.discardPile.push(inst);
  }
  combat.hand = kept;
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.vuln > 0) combat.vuln -= 1;
  combat.log = 'Enemy turn…';
  rerender();
  await wait(420);

  for (const enemy of livingEnemies(combat)) {
    if (combat.over) break;
    if (enemy.poison > 0) {
      const tick = enemy.poison;
      enemy.poison -= 1;
      damageEnemy(run, combat, enemy, tick, fx, { ignoreModifiers: true });
      fx?.('poisonTick', { enemy, amount: tick });
      rerender();
      await wait(380);
      if (!enemy.alive) { checkCombatEnd(run, combat, fx); continue; }
    }
    const intent = enemy.intent;
    fx?.('enemyAct', { enemy, intent });
    rerender();
    await wait(430);
    if (intent.kind === 'attack' || intent.kind === 'big') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits && !combat.over; h++) {
        damagePlayer(run, combat, intent.dmg + enemy.strength, fx, enemy);
        rerender();
        await wait(300);
      }
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.strength;
      fx?.('enemyBuff', { enemy, amount: intent.strength });
    } else if (intent.kind === 'debuff') {
      if (intent.weak) combat.weak += intent.weak;
      if (intent.vuln) combat.vuln += intent.vuln;
      fx?.('playerDebuff', { intent });
    } else if (intent.kind === 'block') {
      enemy.block += intent.block;
      fx?.('enemyBlock', { enemy, amount: intent.block });
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.alive) nextIntent(enemy, combat.floor);
    rerender();
    await wait(260);
  }

  combat.busy = false;
  if (!combat.over) startPlayerTurn(run, combat, fx);
  rerender();
}

export function combatRewards(run, combat, rng) {
  const base = combat.nodeType === 'elite' ? rng.int(38, 55)
    : combat.nodeType === 'boss' ? 120 : rng.int(16, 30);
  const gold = Math.round(base * (hasRelic(run, 'coinpurse') ? 1.25 : 1));
  return { gold };
}

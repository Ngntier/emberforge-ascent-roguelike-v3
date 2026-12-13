// main.js — game state and screen flow for Emberforge Ascent.
// Owns the run (HP, gold, deck, relics), routes between title / map /
// combat / reward / shop / rest / event screens, binds mouse and
// keyboard input, and turns combat.js fx events into floaters,
// flashes, shake, particles and sound.

import { makeRng, randomSeedWord } from './rng.js';
import { starterDeck, makeCardInstance, draftRewardCards, cardNeedsTarget, cardCost, REWARD_POOL } from './cards.js';
import { ENEMY_BY_ID } from './enemies.js';
import { rollRelic, RELIC_BY_ID } from './relics.js';
import { generateMap, findNode } from './map.js';
import { startCombat, startPlayerTurn, playCard, endPlayerTurn, combatRewards, hasRelic } from './combat.js';
import { backdropSvg } from './art.js';
import { initAudio, startMusic, sfx, toggleMute } from './audio.js';
import * as view from './render.js';

const params = new URLSearchParams(location.search);
const state = {
  screen: 'title',
  pendingSeed: params.get('seed') || randomSeedWord(),
  run: null, map: null, currentNodeId: null, combat: null,
  reward: null, shop: null, event: null, overlayMode: null, muted: false,
};
let rng = makeRng(state.pendingSeed);
const pendingFx = [];

const $ = (sel) => document.querySelector(sel);
const stageEl = () => $('#stage');

/* ---------------- run lifecycle ---------------- */

function newRun(seed) {
  rng = makeRng(seed);
  state.run = {
    seed, hp: 80, maxHp: 80, gold: 60,
    deck: starterDeck(), relics: [], floor: 1,
  };
  state.map = generateMap(rng);
  state.currentNodeId = null;
  state.combat = null;
  state.screen = 'map';
  stageEl().classList.remove('boss-mode');
  render();
}

function advanceToNode(node) {
  state.currentNodeId = node.id;
  node.done = true;
  state.run.floor = node.floor;
  const { run } = state;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    stageEl().classList.toggle('boss-mode', node.type === 'boss');
    state.combat = startCombat(run, node.type, node.floor, rng);
    state.screen = 'combat';
    startPlayerTurn(run, state.combat, fx);
    render();
  } else if (node.type === 'shop') {
    state.shop = makeShop();
    state.screen = 'shop';
    render();
  } else if (node.type === 'rest') {
    state.screen = 'rest';
    render();
  } else if (node.type === 'treasure') {
    const relic = rollRelic(rng, run.relics);
    if (relic) run.relics.push(relic.id);
    state.reward = { gold: rng.int(35, 60), relic, cards: [] };
    run.gold += state.reward.gold;
    state.screen = 'treasure';
    sfx.gold();
    render();
  } else if (node.type === 'event') {
    state.event = rollEvent();
    state.screen = 'event';
    render();
  }
}

function finishCombat() {
  const { run, combat } = state;
  stageEl().classList.remove('boss-mode');
  if (!combat.won) {
    state.screen = 'lose';
    sfx.defeat();
    render();
    return;
  }
  if (combat.nodeType === 'boss') {
    state.screen = 'win';
    sfx.victory();
    render();
    return;
  }
  const { gold } = combatRewards(run, combat, rng);
  run.gold += gold;
  // The forge's warmth knits you a little after every fight.
  run.hp = Math.min(run.maxHp, run.hp + 6 + (hasRelic(run, 'emberheart') ? 6 : 0));
  let relic = null;
  if (combat.nodeType === 'elite') {
    relic = rollRelic(rng, run.relics);
    if (relic) run.relics.push(relic.id);
  }
  const choices = hasRelic(run, 'glasslens') ? 4 : 3;
  state.reward = {
    gold, relic,
    cards: draftRewardCards(rng, choices, combat.nodeType === 'elite' ? 0.12 : 0),
  };
  state.screen = 'reward';
  sfx.victory();
  render();
}

function makeShop() {
  const cards = draftRewardCards(rng, 3, 0.05).map((inst) => ({
    inst, sold: false,
    price: inst.def.rarity === 'rare' ? rng.int(130, 160)
      : inst.def.rarity === 'uncommon' ? rng.int(70, 95) : rng.int(40, 60),
  }));
  return {
    cards, relic: rollRelic(rng, state.run.relics), relicSold: false,
    relicPrice: rng.int(140, 180), removeCost: 75,
  };
}

const EVENTS = [
  { title: 'THE SINGING ANVIL', icon: 'anvil',
    text: 'An anvil hums a low, perfect note. Your hammer arm tingles. Striking it might temper your deck — or your bones.',
    choices: [
      { label: 'Strike the anvil', detail: 'Upgrade a random card. Lose 6 HP.',
        apply(run) { run.hp = Math.max(1, run.hp - 6);
          const options = run.deck.filter((c) => !c.upgraded);
          if (options.length) rng.pick(options).upgraded = true; } },
      { label: 'Hum along', detail: 'Heal 12 HP.',
        apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); } },
    ] },
  { title: 'A MERCHANT OF EMBERS', icon: 'flame',
    text: 'A hooded figure cups a living ember. "Your blood for my fire, warden. A fair trade, in this place."',
    choices: [
      { label: 'Trade blood', detail: 'Lose 8 HP. Gain a rare card.',
        apply(run) { run.hp = Math.max(1, run.hp - 8);
          run.deck.push(draftRewardCards(rng, 1, 0.85)[0]); } },
      { label: 'Trade gold', detail: 'Pay 50 gold. Gain a relic.',
        apply(run) { if (run.gold >= 50) { run.gold -= 50;
          const r = rollRelic(rng, run.relics); if (r) run.relics.push(r.id); } } },
      { label: 'Walk away', detail: 'Nothing happens.',
        apply() {} },
    ] },
  { title: 'THE QUENCHING POOL', icon: 'droplet',
    text: 'Black water, perfectly still, perfectly cold. Old wardens swore it could wash a curse — or a card — clean away.',
    choices: [
      { label: 'Wash a card away', detail: 'Remove a random starter card.',
        apply(run) { const i = run.deck.findIndex((c) => c.def.rarity === 'starter');
          if (i >= 0) run.deck.splice(i, 1); } },
      { label: 'Drink deep', detail: 'Heal to full. Lose 40 gold to the pool.',
        apply(run) { run.hp = run.maxHp; run.gold = Math.max(0, run.gold - 40); } },
    ] },
  { title: 'GEARS IN THE DARK', icon: 'gear',
    text: 'A clockwork shrine ticks behind the wall. One gear is missing. Your pack, conveniently, holds scrap.',
    choices: [
      { label: 'Repair the shrine', detail: 'Gain 60 gold from its offering bowl.',
        apply(run) { run.gold += 60; } },
      { label: 'Wind it tight', detail: 'Gain +5 Max HP.',
        apply(run) { run.maxHp += 5; run.hp += 5; } },
    ] },
  { title: 'THE ASHEN LIBRARY', icon: 'book',
    text: 'Burned books, legible only by ember-light. One page still turns itself, over and over.',
    choices: [
      { label: 'Read the page', detail: 'Add 2 random cards to your deck.',
        apply(run) { run.deck.push(...draftRewardCards(rng, 2, 0.1)); } },
      { label: 'Burn it for warmth', detail: 'Heal 15 HP.',
        apply(run) { run.hp = Math.min(run.maxHp, run.hp + 15); } },
    ] },
];
function rollEvent() { return rng.pick(EVENTS); }

/* ---------------- fx: floaters, shake, sound ---------------- */

function fx(type, payload = {}) { pendingFx.push([type, payload]); }

function elementCentre(selector) {
  const el = $(selector);
  if (!el) return { x: 576, y: 300 };
  const stage = stageEl().getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  const scale = stage.width / 1152;
  return {
    x: (rect.left + rect.width / 2 - stage.left) / scale,
    y: (rect.top + rect.height / 3 - stage.top) / scale,
  };
}

function spawnFloater(text, cls, pos, jitter = 0) {
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${pos.x + (Math.random() * 2 - 1) * jitter}px`;
  el.style.top = `${pos.y}px`;
  $('#floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function flushFx() {
  while (pendingFx.length) {
    const [type, p] = pendingFx.shift();
    const enemyPos = p.enemy ? elementCentre(`#fighter-${p.enemy.uid}`) : null;
    const heroPos = elementCentre('#fighter-hero');
    switch (type) {
      case 'playCard': sfx.playCard(); break;
      case 'enemyHit':
        if (p.amount > 0) spawnFloater(`-${p.amount}`, 'dmg', enemyPos, 26);
        else if (p.blocked > 0) spawnFloater('BLOCKED', 'block', enemyPos);
        sfx.attack();
        if (p.big) { sfx.bigHit(); shakeStage(); burstAt(enemyPos, '#ffd166'); }
        flashFighter(p.enemy?.uid);
        break;
      case 'enemyDeath': sfx.death(); burstAt(enemyPos, '#ff7a1a', 26); break;
      case 'playerHit':
        if (p.amount > 0) spawnFloater(`-${p.amount}`, 'hurt', heroPos, 20);
        else if (p.blocked > 0) spawnFloater('BLOCKED', 'block', heroPos);
        if (p.amount > 0) sfx.hurt(); else sfx.block();
        if (p.big) shakeStage();
        break;
      case 'block': spawnFloater(`+${p.amount} BLOCK`, 'block', heroPos); sfx.block(); break;
      case 'poison': spawnFloater(`Ember +${p.amount}`, 'poison', enemyPos, 18); sfx.poison(); break;
      case 'poisonTick': spawnFloater(`-${p.amount} burn`, 'poison', enemyPos, 14); break;
      case 'debuff': spawnFloater(p.text, 'info', enemyPos); break;
      case 'buff': spawnFloater(p.text, 'info', heroPos); sfx.buff(); break;
      case 'energy': spawnFloater(`+${p.amount} ENERGY`, 'info', { x: 90, y: 470 }); sfx.buff(); break;
      case 'heal': spawnFloater(`+${p.amount} HP`, 'heal', heroPos); sfx.heal(); break;
      case 'draw': sfx.draw(); break;
      case 'enemyAct': {
        const el = p.enemy && $(`#fighter-${p.enemy.uid}`);
        if (el && (p.intent.kind === 'attack' || p.intent.kind === 'big')) {
          el.classList.add('lunge-left');
          setTimeout(() => el.classList.remove('lunge-left'), 340);
        }
        break;
      }
      case 'enemyBuff': spawnFloater(`+${p.amount} STR`, 'info', enemyPos); sfx.buff(); break;
      case 'enemyBlock': spawnFloater(`+${p.amount} BLOCK`, 'block', enemyPos); sfx.block(); break;
      case 'playerDebuff': spawnFloater(p.intent.vuln ? 'VULNERABLE!' : 'WEAKENED!', 'hurt', heroPos); sfx.poison(); break;
      case 'victory': case 'defeat': break;
      default: break;
    }
  }
}

function flashFighter(uid) {
  const el = uid && $(`#fighter-${uid}`);
  if (el) { el.classList.add('hit-flash'); setTimeout(() => el.classList.remove('hit-flash'), 320); }
}
function shakeStage() {
  const el = stageEl();
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 420);
}

/* ---------------- ember particles ---------------- */

const particles = [];
function burstAt(pos, colour, count = 16) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: pos.x, y: pos.y, vx: (Math.random() * 2 - 1) * 3.4,
      vy: -Math.random() * 3.6 - 0.6, life: 1, colour, size: 2 + Math.random() * 3.4,
    });
  }
}
function particleLoop() {
  const canvas = $('#particles');
  const ctx = canvas.getContext('2d');
  const step = () => {
    ctx.clearRect(0, 0, 1152, 720);
    if (Math.random() < 0.5) {
      particles.push({
        x: Math.random() * 1152, y: 726, vx: (Math.random() * 2 - 1) * 0.35,
        vy: -0.5 - Math.random() * 1.1, life: 1,
        colour: Math.random() < 0.7 ? '#ffb35c' : '#ff7a1a', size: 1.4 + Math.random() * 2.6,
      });
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy -= 0.012; p.life -= 0.008;
      if (p.life <= 0 || p.y < -12) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, Math.min(0.9, p.life));
      ctx.fillStyle = p.colour;
      ctx.shadowColor = p.colour; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    requestAnimationFrame(step);
  };
  step();
}

/* ---------------- rendering ---------------- */

function render() {
  $('#backdrop').innerHTML = backdropSvg(stageEl().classList.contains('boss-mode'));
  $('#topbar').innerHTML = view.topBarHtml(state);
  const screen = $('#screen');
  switch (state.screen) {
    case 'title': screen.innerHTML = view.titleHtml(state); break;
    case 'map': screen.innerHTML = view.mapHtml(state); break;
    case 'combat': screen.innerHTML = view.combatHtml(state); break;
    case 'reward': screen.innerHTML = view.rewardHtml(state); break;
    case 'shop': screen.innerHTML = view.shopHtml(state); break;
    case 'rest': screen.innerHTML = view.restHtml(state); break;
    case 'event': screen.innerHTML = view.eventHtml(state); break;
    case 'treasure': screen.innerHTML = view.treasureHtml(state); break;
    case 'win': case 'lose': screen.innerHTML = view.endHtml(state); break;
    default: screen.innerHTML = '';
  }
  flushFx();
}

function openOverlay(title, cards, action, hint) {
  state.overlayMode = action;
  const overlay = $('#overlay');
  overlay.innerHTML = view.cardGridOverlayHtml(title, cards, action, hint);
  overlay.hidden = false;
}
function closeOverlay() {
  state.overlayMode = null;
  $('#overlay').hidden = true;
  $('#overlay').innerHTML = '';
}

/* ---------------- actions ---------------- */

function tryPlayCard(inst, target = null) {
  const { run, combat } = state;
  if (!combat || combat.busy || combat.over) return;
  if (cardCost(inst) > combat.energy) {
    combat.log = `Not enough Energy for ${inst.def.name} (costs ${cardCost(inst)}).`;
    render();
    return;
  }
  if (cardNeedsTarget(inst) && !target) {
    combat.selectedUid = combat.selectedUid === inst.uid ? null : inst.uid;
    combat.log = combat.selectedUid ? `Choose a target for ${inst.def.name}.` : 'Card put back.';
    sfx.click();
    render();
    return;
  }
  if (playCard(run, combat, inst, target, fx)) {
    render();
    if (combat.over) setTimeout(finishCombat, 900);
  }
}

const actions = {
  'start-run'() {
    initAudio(); startMusic(); sfx.click();
    newRun(state.screen === 'title' ? state.pendingSeed : randomSeedWord());
  },
  'to-title'() { state.screen = 'title'; state.run = null; render(); },
  'toggle-mute'() { initAudio(); state.muted = toggleMute(); render(); },
  'map-node'(el) {
    const node = findNode(state.map, el.dataset.node);
    const current = state.currentNodeId ? findNode(state.map, state.currentNodeId) : null;
    const reachable = current ? current.next : state.map.floors[0].map((n) => n.id);
    if (!node || node.done || !reachable.includes(node.id)) return;
    initAudio(); startMusic(); sfx.click();
    advanceToNode(node);
  },
  'card'(el) {
    const inst = state.combat?.hand.find((c) => c.uid === Number(el.dataset.uid));
    if (inst) tryPlayCard(inst);
  },
  'enemy'(el) {
    const { combat } = state;
    if (!combat || combat.selectedUid === null) return;
    const inst = combat.hand.find((c) => c.uid === combat.selectedUid);
    const enemy = combat.enemies.find((e) => e.uid === el.dataset.enemy);
    if (inst && enemy?.alive) tryPlayCard(inst, enemy);
  },
  async 'end-turn'() {
    const { run, combat } = state;
    if (!combat || combat.busy || combat.over) return;
    sfx.turn();
    await endPlayerTurn(run, combat, fx, render);
    render();
    if (combat.over) setTimeout(finishCombat, 900);
  },
  'reward-card'(el) {
    const inst = state.reward.cards.find((c) => c.uid === Number(el.dataset.uid));
    if (inst) { state.run.deck.push(inst); sfx.gold(); }
    state.screen = 'map';
    render();
  },
  'skip-reward'() { state.screen = 'map'; render(); },
  'claim-treasure'() {
    if (hasRelic(state.run, 'brasskey')) {
      state.reward = { gold: 0, relic: null, cards: draftRewardCards(rng, 3, 0.05) };
      state.screen = 'reward';
    } else state.screen = 'map';
    render();
  },
  'shop-card'(el) {
    const offer = state.shop.cards.find((o) => o.inst.uid === Number(el.dataset.uid));
    if (!offer || offer.sold || state.run.gold < offer.price) return;
    state.run.gold -= offer.price;
    offer.sold = true;
    state.run.deck.push(offer.inst);
    sfx.gold();
    render();
  },
  'shop-relic'() {
    const { shop, run } = state;
    if (!shop.relic || shop.relicSold || run.gold < shop.relicPrice) return;
    run.gold -= shop.relicPrice;
    shop.relicSold = true;
    run.relics.push(shop.relic.id);
    sfx.gold();
    render();
  },
  'shop-remove'() {
    if (state.run.gold < state.shop.removeCost) return;
    openOverlay('REMOVE A CARD', state.run.deck, 'remove-card',
      `Costs ${state.shop.removeCost} gold. Click a card to remove it forever.`);
  },
  'remove-card'(el) {
    const i = state.run.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
    if (i < 0) return;
    state.run.deck.splice(i, 1);
    state.run.gold -= state.shop.removeCost;
    state.shop.removeCost += 25;
    closeOverlay();
    sfx.gold();
    render();
  },
  'leave-shop'() { state.screen = 'map'; render(); },
  'rest-heal'() {
    state.run.hp = Math.min(state.run.maxHp, state.run.hp + Math.round(state.run.maxHp * 0.3));
    sfx.heal();
    state.screen = 'map';
    render();
  },
  'rest-upgrade'() {
    openOverlay('SMITH A CARD', state.run.deck.filter((c) => !c.upgraded), 'upgrade-card',
      'Click a card to upgrade it permanently.');
  },
  'upgrade-card'(el) {
    const inst = state.run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (inst) inst.upgraded = true;
    closeOverlay();
    sfx.buff();
    state.screen = 'map';
    render();
  },
  'event-choice'(el) {
    const choice = state.event.choices[Number(el.dataset.choice)];
    choice.apply(state.run);
    sfx.click();
    state.screen = 'map';
    render();
  },
  'view-deck'() { if (state.run) openOverlay('YOUR DECK', state.run.deck, 'noop'); },
  'view-draw'() { if (state.combat) openOverlay('DRAW PILE', state.combat.drawPile, 'noop', 'Order hidden — shown sorted by name.'); },
  'view-discard'() { if (state.combat) openOverlay('DISCARD PILE', state.combat.discardPile, 'noop'); },
  'close-overlay'() { closeOverlay(); },
  'noop'() {},
};

document.addEventListener('click', (event) => {
  initAudio();
  const el = event.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeOverlay();
    if (state.combat) { state.combat.selectedUid = null; render(); }
    return;
  }
  if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    actions['start-run']();
    return;
  }
  if (state.screen !== 'combat' || !state.combat) return;
  if (event.key === ' ') { event.preventDefault(); actions['end-turn'](); return; }
  const index = Number(event.key) - 1;
  if (index >= 0 && index < state.combat.hand.length) {
    tryPlayCard(state.combat.hand[index]);
  }
});

/* Relic + card keyword tooltips follow the mouse. */
document.addEventListener('mouseover', (event) => {
  const tip = $('#tooltip');
  const relicEl = event.target.closest('[data-relic]');
  if (relicEl) {
    const r = RELIC_BY_ID[relicEl.dataset.relic];
    tip.innerHTML = `<b>${r.name}</b><br>${r.text}`;
    tip.hidden = false;
    return;
  }
  const cardEl = event.target.closest('.card');
  if (cardEl && state.combat) {
    const inst = state.combat.hand.find((c) => c.uid === Number(cardEl.dataset.uid));
    const summary = inst ? view.fxSummary(inst) : '';
    if (summary) { tip.innerHTML = summary; tip.hidden = false; return; }
  }
  tip.hidden = true;
});
document.addEventListener('mousemove', (event) => {
  const tip = $('#tooltip');
  if (tip.hidden) return;
  const stage = stageEl().getBoundingClientRect();
  const scale = stage.width / 1152;
  tip.style.left = `${Math.min(830, (event.clientX - stage.left) / scale + 18)}px`;
  tip.style.top = `${Math.max(56, (event.clientY - stage.top) / scale - 10)}px`;
});

/* ---------------- screenshot staging (?shot=…) ----------------
   Real game states, arranged richly: the same render path a player
   sees mid-run, with a developed deck, relics and statuses. */

function stagedEnemy(id, hp, intent, extra = {}) {
  const def = ENEMY_BY_ID[id];
  return {
    uid: `shot-${id}`, def, name: def.name, art: def.art,
    hp, maxHp: def.hp, block: 0, poison: 0, weak: 0, vuln: 0, strength: 0,
    patternStep: 0, intent, alive: true, ...extra,
  };
}

function stageShot(kind) {
  newRun('ember-forge-777');
  const { run } = state;
  run.deck.push(...['flurry', 'furnaceheart', 'bulwark', 'detonate', 'secondwind',
    'cleave', 'tempered', 'shieldbash'].map((id) => makeCardInstance(id)));
  run.relics = ['whetstone', 'slagplate', 'pyrebrand', 'towerbell'];
  run.gold = 137;

  if (kind === 'map') {
    run.floor = 5; run.hp = 58;
    // Walk a plausible road up to floor 5 so the path reads clearly.
    let node = state.map.floors[0][1];
    for (let step = 0; step < 4; step++) {
      node.done = true;
      node = findNode(state.map, node.next[0]);
    }
    node.done = true;
    state.currentNodeId = node.id;
    run.floor = node.floor;
    state.screen = 'map';
    render();
    return;
  }
  if (kind === 'reward') {
    run.floor = 6; run.hp = 49;
    state.reward = {
      gold: 48, relic: RELIC_BY_ID.crownshard,
      cards: [makeCardInstance('furnaceheart'), makeCardInstance('avalanche'),
        makeCardInstance('whirlwind')],
    };
    run.relics.push('crownshard');
    state.screen = 'reward';
    render();
    return;
  }
  // combat + boss share the arena staging
  const boss = kind === 'boss';
  run.floor = boss ? 13 : 5;
  run.hp = boss ? 41 : 58;
  stageEl().classList.toggle('boss-mode', boss);
  state.combat = startCombat(run, boss ? 'boss' : 'battle', run.floor, rng);
  const combat = state.combat;
  combat.enemies = boss
    ? [stagedEnemy('wyrm', 132, { kind: 'big', dmg: 24, hits: 1 }, { poison: 6, strength: 3 }),
       stagedEnemy('imp', 18, { kind: 'attack', dmg: 6, hits: 1 }, { vuln: 2, poison: 4 })]
    : [stagedEnemy('golem', 38, { kind: 'big', dmg: 12, hits: 1 }, { poison: 5, block: 6 }),
       stagedEnemy('priest', 31, { kind: 'buff', strength: 3 }, { vuln: 2 }),
       stagedEnemy('imp', 22, { kind: 'big', dmg: 4, hits: 2 }, { weak: 1 })];
  combat.turn = boss ? 6 : 3;
  combat.energy = 3;
  combat.block = boss ? 14 : 9;
  combat.strength = 2;
  combat.thorns = 3;
  combat.hand = ['flurry', 'furnaceheart', 'bulwark', 'detonate', 'secondwind']
    .map((id) => makeCardInstance(id, id === 'flurry'));
  combat.drawPile = run.deck.slice(0, 9);
  combat.discardPile = run.deck.slice(9, 14);
  combat.log = boss
    ? 'VULKAR rears back — a HEAVY 27 is coming. Block, burn, or finish it!'
    : 'The Golem winds up for 12 — your Ember stacks will burn it first.';
  state.screen = 'combat';
  render();
  // A couple of live damage numbers so the still frame feels mid-fight.
  const first = combat.enemies[0];
  spawnFloater('-14', 'dmg', elementCentre(`#fighter-${first.uid}`), 10);
  spawnFloater('Ember +5', 'poison', { x: elementCentre(`#fighter-${first.uid}`).x, y: elementCentre(`#fighter-${first.uid}`).y + 46 });
  burstAt(elementCentre(`#fighter-${first.uid}`), '#ffd166', 22);
}

/* ---------------- boot ---------------- */

function fitStage() {
  const scale = Math.min(window.innerWidth / 1152, window.innerHeight / 720, 1.6);
  stageEl().style.transform = `scale(${scale})`;
  stageEl().style.marginTop = `${Math.max(0, (window.innerHeight - 720 * scale) / 2)}px`;
}
window.addEventListener('resize', fitStage);
fitStage();
particleLoop();

const shot = params.get('shot');
if (shot && ['combat', 'map', 'reward', 'boss'].includes(shot)) stageShot(shot);
else render();

/* Small handle for automated playtests. */
window.__emberforge = { state, actions, newRun };

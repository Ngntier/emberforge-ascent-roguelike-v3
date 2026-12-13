// render.js — every screen as HTML strings: title, branching map,
// combat arena (hero, enemies with intent badges, fanned hand,
// energy orb, draw/discard piles), rewards, shop, rest, events.
// main.js binds clicks through data-action attributes.

import { iconSvg, cardArtSvg, creatureSvg, heroSvg } from './art.js';
import { cardName, cardText, cardCost, cardEffects } from './cards.js';
import { intentLabel } from './enemies.js';
import { RELIC_BY_ID } from './relics.js';
import { NODE_META, nodePosition, allNodes, findNode } from './map.js';

export function cardHtml(inst, opts = {}) {
  const def = inst.def;
  const cost = cardCost(inst);
  const classes = ['card', def.type, def.rarity,
    opts.unplayable ? 'unplayable' : '', opts.selected ? 'selected' : '',
    opts.targeting ? 'targeting' : ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const key = opts.key ? `<span class="key">${opts.key}</span>` : '';
  return `<div class="${classes}" data-action="${opts.action || 'card'}" data-uid="${inst.uid}"${style}
      title="${def.name} — ${def.type}">
    <div class="cost">${cost}</div>${key}
    <div class="cname">${cardName(inst)}</div>
    <div class="art">${cardArtSvg(def.icon, def.hue, def.accent)}</div>
    <div class="ctype">${def.type.toUpperCase()}${def.rarity === 'rare' ? ' ★' : ''}</div>
    <div class="ctext"><span>${cardText(inst)}</span></div>
  </div>`;
}

export function relicRowHtml(run) {
  return `<div class="relic-row">${run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<div class="relic" data-relic="${id}" title="${r.name}">${iconSvg(r.icon, '#ffd166')}</div>`;
  }).join('')}</div>`;
}

export function topBarHtml(state) {
  const { run } = state;
  if (!run) return `<span class="brand">EMBERFORGE ASCENT</span>`;
  return `<span class="brand">EMBERFORGE</span>
    <span class="pill">♥ <b>${run.hp}/${run.maxHp}</b></span>
    <span class="pill">${iconSvg('coin', '#ffd166').replace('<svg', '<svg width="17" height="17" style="vertical-align:-3px"')} <b>${run.gold}</b> gold</span>
    <span class="pill">Floor <b>${Math.min(run.floor, 13)}</b>/13</span>
    ${relicRowHtml(run)}
    <span class="spacer"></span>
    <span class="pill">Seed <b>${run.seed}</b></span>
    <button data-action="view-deck">Deck (${run.deck.length})</button>
    <button data-action="toggle-mute">${state.muted ? 'Sound: off' : 'Sound: on'}</button>`;
}

export function titleHtml(state) {
  return `<div class="screen-pad">
    <div class="title-hero">${heroSvg()}</div>
    <h1 class="game-title">EMBERFORGE<br>ASCENT</h1>
    <p class="subtitle">Climb the Hollow King's forge. Draft a deck, read every intent,<br>
      and hammer your way to the crown — or melt trying.</p>
    <button class="btn big" data-action="start-run">⚒ &nbsp;BEGIN THE CLIMB</button>
    <p class="hint">Mouse + keyboard: click cards (or <kbd>1</kbd>–<kbd>9</kbd>), click a target,
      <kbd>Space</kbd> ends the turn. &nbsp;Seed: <b>${state.pendingSeed}</b></p>
  </div>`;
}

export function mapHtml(state) {
  const { map, currentNodeId } = state;
  const current = currentNodeId ? findNode(map, currentNodeId) : null;
  const reachable = new Set(current ? current.next
    : map.floors[0].map((n) => n.id));
  const paths = [];
  for (const node of allNodes(map)) {
    const from = nodePosition(node);
    for (const nextId of node.next) {
      const toNode = findNode(map, nextId);
      const to = nodePosition(toNode);
      const hot = current && current.id === node.id;
      paths.push(`<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"
        stroke="${hot ? '#ffd166' : '#ffb35c'}" stroke-width="${hot ? 5 : 3}"
        stroke-dasharray="9 8" opacity="${hot ? 0.95 : 0.4}" stroke-linecap="round"/>`);
    }
  }
  const nodes = allNodes(map).map((node) => {
    const pos = nodePosition(node);
    const meta = NODE_META[node.type];
    const classes = ['map-node', node.type,
      node.done ? 'done' : '', node.id === currentNodeId ? 'current' : '',
      reachable.has(node.id) && !node.done ? 'reachable' : ''].join(' ');
    const you = node.id === currentNodeId ? '<div class="you-marker">▼ YOU</div>' : '';
    const label = node.type === 'boss' || reachable.has(node.id) || node.id === currentNodeId
      ? `<div class="nlabel">${meta.label}</div>` : '';
    return `<div class="${classes}" style="left:${pos.x}px;top:${pos.y}px"
      data-action="map-node" data-node="${node.id}" title="Floor ${node.floor}: ${meta.label}">
      ${you}${iconSvg(meta.icon, node.type === 'boss' ? '#ffb3c2' : '#ffd166')}${label}</div>`;
  }).join('');
  return `<div id="map-wrap">
    <div id="map-title">
      <div class="screen-title">THE CLIMB — CHOOSE YOUR ROAD</div>
      <div class="hint">Glowing rooms are reachable. Elites guard relics; the crown waits at the far end.</div>
    </div>
    <div id="map-board"><svg class="paths" viewBox="0 0 980 566">${paths.join('')}</svg>${nodes}</div>
  </div>`;
}

function statusChips(fighter, isHero = false) {
  const chips = [];
  if (fighter.poison > 0) chips.push(`<span class="chip poison">Ember ${fighter.poison}</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip weak">Weak ${fighter.weak}</span>`);
  if (fighter.vuln > 0) chips.push(`<span class="chip vuln">Vulnerable ${fighter.vuln}</span>`);
  if (fighter.strength > 0) chips.push(`<span class="chip str">Strength +${fighter.strength}</span>`);
  if (isHero && fighter.thorns > 0) chips.push(`<span class="chip thorns">Thorns ${fighter.thorns}</span>`);
  if (isHero && fighter.plating > 0) chips.push(`<span class="chip armor">Plating ${fighter.plating}</span>`);
  return `<div class="chips">${chips.join('')}</div>`;
}

function hpBarHtml(hp, maxHp, isHero = false) {
  const pct = Math.max(0, Math.min(1, hp / maxHp));
  return `<div class="hpbar ${isHero ? 'hero-hp' : ''}">
    <div class="fill" style="transform:scaleX(${pct})"></div>
    <div class="hptext">♥ ${hp} / ${maxHp}</div></div>`;
}

const ENEMY_SLOTS = {
  1: [{ x: 700, w: 270 }],
  2: [{ x: 565, w: 238 }, { x: 838, w: 238 }],
  3: [{ x: 478, w: 208 }, { x: 696, w: 208 }, { x: 914, w: 208 }],
};

export function combatHtml(state) {
  const { run, combat } = state;
  const hasBoss = combat.enemies.some((e) => e.def.tier === 4);
  const slots = hasBoss
    ? [{ x: 625, w: 316 }, { x: 925, w: 212 }]
    : ENEMY_SLOTS[Math.min(3, combat.enemies.length)] || ENEMY_SLOTS[3];
  const targeting = combat.selectedUid !== null;
  const enemies = combat.enemies.map((enemy, i) => {
    const slot = slots[i] || slots[slots.length - 1];
    const label = intentLabel(enemy.intent, enemy.strength);
    const intent = enemy.alive
      ? `<div class="intent ${enemy.intent?.kind || 'attack'} ${enemy.intent?.kind === 'big' ? 'big' : ''}">
           ${iconSvg(label.icon, '#ffffff')}<span>${label.text}</span></div>` : '';
    return `<div class="fighter enemy ${enemy.alive ? '' : 'dead'} ${targeting && enemy.alive ? 'targetable' : ''}"
        style="left:${slot.x - slot.w / 2}px;width:${slot.w}px"
        data-action="enemy" data-enemy="${enemy.uid}" id="fighter-${enemy.uid}">
      ${intent}
      <div class="body">${creatureSvg(enemy.art)}</div>
      <div class="fname">${enemy.name}</div>
      ${hpBarHtml(enemy.hp, enemy.maxHp)}
      ${enemy.block > 0 ? `<div class="block-badge">${enemy.block}</div>` : ''}
      ${statusChips(enemy)}
    </div>`;
  }).join('');

  const handCount = combat.hand.length;
  const hand = combat.hand.map((inst, i) => {
    const offset = i - (handCount - 1) / 2;
    const rotate = offset * 3.2;
    const lift = Math.abs(offset) * Math.abs(offset) * 2.4;
    return cardHtml(inst, {
      key: i + 1,
      unplayable: cardCost(inst) > combat.energy,
      selected: combat.selectedUid === inst.uid,
      targeting: combat.selectedUid === inst.uid,
      style: `transform:rotate(${rotate}deg) translateY(${lift}px);z-index:${10 + i}`,
    });
  }).join('');

  const powers = [
    combat.powers.furnaceHeart ? `Furnace Heart ${combat.powers.furnaceHeart}` : '',
    combat.powers.rageForge ? `Rage Forge +${combat.powers.rageForge}` : '',
    combat.powers.masterPlan ? 'Master Plan' : '',
  ].filter(Boolean);

  return `<div id="combat">
    <div id="arena">
      <div class="ground"></div>
      <div id="combat-log">${combat.log || ''}${powers.length ? ` &nbsp;·&nbsp; ${powers.join(' · ')}` : ''}</div>
      <div class="fighter hero" id="fighter-hero">
        <div class="intent ${combat.energy > 0 ? 'buff' : 'block'}">${iconSvg('hammer', '#ffffff')}<span>YOUR TURN ${combat.turn}</span></div>
        <div class="body">${heroSvg()}</div>
        <div class="fname">Warden of the Forge</div>
        ${hpBarHtml(run.hp, run.maxHp, true)}
        ${combat.block > 0 ? `<div class="block-badge">${combat.block}</div>` : ''}
        ${statusChips(combat, true)}
      </div>
      ${enemies}
    </div>
    <div id="hand-row">
      <div id="energy-orb"><div><div class="enum">${combat.energy}/${combat.maxEnergy}</div>
        <div class="elabel">ENERGY</div></div></div>
      <div class="pile draw" data-action="view-draw">
        <div class="stack">${combat.drawPile.length}</div><div class="plabel">DRAW PILE</div></div>
      <div id="hand">${hand || '<div class="hint" style="padding-bottom:90px">Hand empty — End Turn</div>'}</div>
      <div class="pile discard" data-action="view-discard">
        <div class="stack">${combat.discardPile.length}</div><div class="plabel">DISCARD</div></div>
      <button id="end-turn" data-action="end-turn" ${combat.busy || combat.over ? 'disabled' : ''}>
        END TURN<small>SPACE</small></button>
    </div>
  </div>`;
}

export function rewardHtml(state) {
  const { reward } = state;
  const relicBlock = reward.relic
    ? `<div class="gold-banner">Relic claimed: ${reward.relic.name} — ${reward.relic.text}</div>` : '';
  return `<div class="screen-pad">
    <div class="screen-title">VICTORY! &nbsp;+${reward.gold} GOLD</div>
    ${relicBlock}
    <div class="subtitle">Choose a card for your deck — or skip to keep it lean.</div>
    <div class="choice-row">${reward.cards.map((inst) =>
      `<div>${cardHtml(inst, { action: 'reward-card' })}</div>`).join('')}</div>
    <button class="btn big ghost" data-action="skip-reward">Skip card</button>
  </div>`;
}

export function shopHtml(state) {
  const { run, shop } = state;
  const cards = shop.cards.map((offer, i) => `<div>
      ${cardHtml(offer.inst, { action: 'shop-card' })}
      <div class="price-tag">${offer.sold ? 'SOLD' : `${offer.price} gold`}</div></div>`).join('');
  const relicOffer = shop.relic && !shop.relicSold
    ? `<div class="option panel" data-action="shop-relic" style="width:230px">
        <div class="oicon">${iconSvg(shop.relic.icon, '#ffd166')}</div>
        <h3>${shop.relic.name}</h3><p>${shop.relic.text}</p>
        <div class="price-tag">${shop.relicPrice} gold</div></div>`
    : `<div class="option panel" style="width:230px;opacity:.55">
        <div class="oicon">${iconSvg('chest', '#8a93a6')}</div><h3>Relic</h3><p>Sold out.</p></div>`;
  return `<div class="screen-pad">
    <div class="screen-title">THE SMITH'S STALL &nbsp;·&nbsp; ${run.gold} GOLD</div>
    <div class="choice-row" style="gap:26px">${cards}${relicOffer}</div>
    <div style="display:flex;gap:16px">
      <button class="btn" data-action="shop-remove" ${run.gold < shop.removeCost ? 'disabled' : ''}>
        Remove a card (${shop.removeCost} gold)</button>
      <button class="btn big" data-action="leave-shop">Leave shop</button>
    </div>
  </div>`;
}

export function restHtml(state) {
  const { run } = state;
  const heal = Math.round(run.maxHp * 0.3);
  return `<div class="screen-pad">
    <div class="screen-title">A QUIET HEARTH</div>
    <p class="event-text">The forge breathes slow here. You have <b>${run.hp}/${run.maxHp} HP</b>.</p>
    <div class="option-cards">
      <div class="option panel" data-action="rest-heal">
        <div class="oicon">${iconSvg('campfire', '#ffb35c')}</div>
        <h3>Rest</h3><p>Heal <b>${heal} HP</b> and warm your hands.</p></div>
      <div class="option panel" data-action="rest-upgrade">
        <div class="oicon">${iconSvg('anvil', '#ffd166')}</div>
        <h3>Smith</h3><p>Upgrade a card in your deck, permanently.</p></div>
    </div>
  </div>`;
}

export function eventHtml(state) {
  const ev = state.event;
  return `<div class="screen-pad">
    <div class="screen-title">${ev.title}</div>
    <div style="width:120px">${iconSvg(ev.icon, '#e6ccff')}</div>
    <p class="event-text">${ev.text}</p>
    <div class="option-cards">${ev.choices.map((choice, i) => `
      <div class="option panel" data-action="event-choice" data-choice="${i}">
        <h3>${choice.label}</h3><p>${choice.detail}</p></div>`).join('')}
    </div>
  </div>`;
}

export function treasureHtml(state) {
  const { reward } = state;
  return `<div class="screen-pad">
    <div class="screen-title">TREASURE!</div>
    <div style="width:170px">${iconSvg('chest', '#ffd166')}</div>
    <div class="gold-banner">+${reward.gold} gold${reward.relic ? ` &nbsp;·&nbsp; ${reward.relic.name}: ${reward.relic.text}` : ''}</div>
    <button class="btn big" data-action="claim-treasure">Claim and climb on</button>
  </div>`;
}

export function endHtml(state) {
  const { run } = state;
  const won = state.screen === 'win';
  return `<div class="screen-pad">
    <div style="width:230px">${won ? iconSvg('crown', '#ffd166') : creatureSvg('colossus')}</div>
    <div class="screen-title" style="font-size:56px">${won ? 'THE FORGE IS YOURS!' : 'MELTED DOWN…'}</div>
    <p class="subtitle">${won
      ? 'The Hollow King\'s crown cools in your hands. The climb is complete.'
      : `The forge claims another warden on floor ${run.floor}.`}</p>
    <div class="stat-line">
      <span>Floor <b>${Math.min(run.floor, 13)}</b></span>
      <span>Deck <b>${run.deck.length}</b> cards</span>
      <span>Relics <b>${run.relics.length}</b></span>
      <span>Gold <b>${run.gold}</b></span>
      <span>Seed <b>${run.seed}</b></span>
    </div>
    <button class="btn big" data-action="start-run">⚒ &nbsp;NEW RUN</button>
    <button class="btn ghost" data-action="to-title">Back to title</button>
  </div>`;
}

export function cardGridOverlayHtml(title, cards, action, hint = '') {
  return `<div class="screen-title">${title}</div>
    ${hint ? `<div class="hint">${hint}</div>` : ''}
    <div class="grid">${cards.map((inst) => cardHtml(inst, { action })).join('') ||
      '<p class="hint">No cards here.</p>'}</div>
    <button class="btn big" data-action="close-overlay">Close</button>`;
}

export function fxSummary(inst) {
  const fx = cardEffects(inst);
  const bits = [];
  if (fx.exhaust) bits.push('<b>Exhaust:</b> removed for this combat.');
  if (fx.ethereal) bits.push('<b>Ethereal:</b> exhausts if left in hand.');
  if (fx.retain) bits.push('<b>Retain:</b> stays in hand at end of turn.');
  if (fx.poison) bits.push('<b>Ember:</b> burns for its stacks each enemy turn, then fades by 1.');
  if (fx.weak) bits.push('<b>Weak:</b> deals 25% less attack damage.');
  if (fx.vuln) bits.push('<b>Vulnerable:</b> takes 50% more attack damage.');
  return bits.join('<br>');
}

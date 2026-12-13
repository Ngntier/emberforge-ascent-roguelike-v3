// cards.js — the full card pool: 36 distinct cards across three
// archetypes (ember/poison stacking, block-and-bash, draw/energy
// engines) plus the starter deck. Every card has an upgraded form.
// Effect fields are interpreted by combat.js playCardEffects().

function card(id, name, cost, type, rarity, icon, hue, accent, text, fx, up) {
  return { id, name, cost, type, rarity, icon, hue, accent, text, fx, up };
}

export const CARD_POOL = [
  // ---- starters ----
  card('strike', 'Forge Strike', 1, 'attack', 'starter', 'hammer', 24, '#ffb35c',
    'Deal <b>6</b> damage.', { dmg: 6 }, { text: 'Deal <b>9</b> damage.', fx: { dmg: 9 } }),
  card('guard', 'Iron Guard', 1, 'skill', 'starter', 'shield', 205, '#9fd8ff',
    'Gain <b>6</b> Block.', { block: 6 }, { text: 'Gain <b>9</b> Block.', fx: { block: 9 } }),
  card('stoke', 'Stoke the Coals', 0, 'skill', 'starter', 'flame', 32, '#ffd166',
    'Gain <b>1</b> Energy. <i>Exhaust.</i>', { energy: 1, exhaust: true },
    { text: 'Gain <b>2</b> Energy. <i>Exhaust.</i>', fx: { energy: 2, exhaust: true } }),

  // ---- ember / poison archetype ----
  card('cinderdart', 'Cinder Dart', 0, 'attack', 'common', 'spike', 14, '#ff9a3d',
    'Deal <b>3</b> damage. Apply <b>2</b> Ember.', { dmg: 3, poison: 2 },
    { text: 'Deal <b>4</b> damage. Apply <b>3</b> Ember.', fx: { dmg: 4, poison: 3 } }),
  card('slagspray', 'Slag Spray', 1, 'attack', 'common', 'droplet', 8, '#ff7a1a',
    'Apply <b>4</b> Ember to ALL enemies.', { poison: 4, aoe: true },
    { text: 'Apply <b>6</b> Ember to ALL enemies.', fx: { poison: 6, aoe: true } }),
  card('kindling', 'Kindling Hex', 1, 'skill', 'common', 'flame', 40, '#ffd166',
    'Apply <b>5</b> Ember. Draw <b>1</b> card.', { poison: 5, draw: 1 },
    { text: 'Apply <b>8</b> Ember. Draw <b>1</b> card.', fx: { poison: 8, draw: 1 } }),
  card('furnaceheart', 'Furnace Heart', 2, 'power', 'rare', 'heart', 350, '#ff8a7a',
    'At the start of your turn, apply <b>3</b> Ember to ALL enemies.', { power: 'furnaceHeart' },
    { text: 'At the start of your turn, apply <b>5</b> Ember to ALL enemies.', fx: { power: 'furnaceHeartPlus' } }),
  card('detonate', 'Detonate', 1, 'attack', 'uncommon', 'bolt', 45, '#ffe29a',
    'Deal damage equal to <b>2×</b> the target\'s Ember.', { detonate: 2 },
    { text: 'Deal damage equal to <b>3×</b> the target\'s Ember.', fx: { detonate: 3 } }),
  card('smokescreen', 'Smoke Screen', 1, 'skill', 'common', 'wind', 210, '#bfe9f7',
    'Gain <b>6</b> Block. Apply <b>2</b> Weak to ALL enemies.', { block: 6, weak: 2, aoe: true },
    { text: 'Gain <b>9</b> Block. Apply <b>3</b> Weak to ALL enemies.', fx: { block: 9, weak: 3, aoe: true } }),
  card('pyre', 'Walking Pyre', 2, 'attack', 'uncommon', 'sun', 20, '#ffb31e',
    'Deal <b>9</b> damage to ALL enemies. Apply <b>2</b> Ember to ALL.', { dmg: 9, poison: 2, aoe: true },
    { text: 'Deal <b>13</b> damage to ALL enemies. Apply <b>3</b> Ember to ALL.', fx: { dmg: 13, poison: 3, aoe: true } }),
  card('ashveil', 'Ash Veil', 1, 'skill', 'uncommon', 'moon', 260, '#e6ccff',
    'Gain <b>8</b> Block. <i>Retain.</i>', { block: 8, retain: true },
    { text: 'Gain <b>12</b> Block. <i>Retain.</i>', fx: { block: 12, retain: true } }),

  // ---- block-and-bash archetype ----
  card('shieldbash', 'Shield Bash', 1, 'attack', 'common', 'shield', 200, '#9fd8ff',
    'Gain <b>4</b> Block. Deal <b>7</b> damage.', { block: 4, dmg: 7 },
    { text: 'Gain <b>6</b> Block. Deal <b>10</b> damage.', fx: { block: 6, dmg: 10 } }),
  card('bulwark', 'Bulwark', 2, 'skill', 'common', 'anvil', 215, '#bfe3ff',
    'Gain <b>14</b> Block.', { block: 14 },
    { text: 'Gain <b>20</b> Block.', fx: { block: 20 } }),
  card('bodypress', 'Body Press', 1, 'attack', 'uncommon', 'fist', 190, '#7dd3fc',
    'Deal damage equal to your <b>Block</b>.', { dmgFromBlock: true },
    { text: 'Deal damage equal to your <b>Block</b>. Gain <b>4</b> Block.', fx: { dmgFromBlock: true, block: 4 } }),
  card('spikemail', 'Spikemail', 1, 'power', 'uncommon', 'spike', 170, '#9dff6b',
    'Gain <b>3</b> Thorns. Attackers take damage.', { thorns: 3 },
    { text: 'Gain <b>5</b> Thorns. Attackers take damage.', fx: { thorns: 5 } }),
  card('ironwill', 'Iron Will', 1, 'power', 'uncommon', 'gear', 220, '#bfe3ff',
    'Gain <b>2</b> Plating. Keep Block between turns.', { plating: 2 },
    { text: 'Gain <b>3</b> Plating. Keep Block between turns.', fx: { plating: 3 } }),
  card('avalanche', 'Avalanche Slam', 2, 'attack', 'rare', 'hammer', 210, '#dff2ff',
    'Deal <b>16</b> damage. Gain <b>8</b> Block.', { dmg: 16, block: 8 },
    { text: 'Deal <b>22</b> damage. Gain <b>12</b> Block.', fx: { dmg: 22, block: 12 } }),
  card('parry', 'Perfect Parry', 0, 'skill', 'uncommon', 'sword', 185, '#bfe9f7',
    'Gain <b>4</b> Block. Draw <b>1</b> card.', { block: 4, draw: 1 },
    { text: 'Gain <b>6</b> Block. Draw <b>1</b> card.', fx: { block: 6, draw: 1 } }),
  card('rampart', 'Rampart', 1, 'skill', 'common', 'chain', 225, '#9fd8ff',
    'Gain <b>7</b> Block. <i>Ethereal.</i>', { block: 7, ethereal: true },
    { text: 'Gain <b>11</b> Block.', fx: { block: 11 } }),

  // ---- draw / energy engine archetype ----
  card('bellowsbreath', 'Bellows Breath', 0, 'skill', 'common', 'bellows', 36, '#ffd166',
    'Draw <b>2</b> cards. <i>Exhaust.</i>', { draw: 2, exhaust: true },
    { text: 'Draw <b>3</b> cards. <i>Exhaust.</i>', fx: { draw: 3, exhaust: true } }),
  card('overclock', 'Overclock', 0, 'skill', 'uncommon', 'gear', 48, '#ffe29a',
    'Gain <b>2</b> Energy. Lose <b>2</b> HP.', { energy: 2, selfDmg: 2 },
    { text: 'Gain <b>2</b> Energy. Lose <b>1</b> HP.', fx: { energy: 2, selfDmg: 1 } }),
  card('flurry', 'Hammer Flurry', 1, 'attack', 'common', 'hammer', 28, '#ffb35c',
    'Deal <b>4</b> damage <b>3</b> times.', { dmg: 4, hits: 3 },
    { text: 'Deal <b>5</b> damage <b>3</b> times.', fx: { dmg: 5, hits: 3 } }),
  card('gearstorm', 'Gearstorm', 2, 'attack', 'uncommon', 'gear', 55, '#ffe29a',
    'Deal <b>5</b> damage to ALL enemies <b>2</b> times.', { dmg: 5, hits: 2, aoe: true },
    { text: 'Deal <b>7</b> damage to ALL enemies <b>2</b> times.', fx: { dmg: 7, hits: 2, aoe: true } }),
  card('secondwind', 'Second Wind', 1, 'skill', 'uncommon', 'wind', 160, '#9dff6b',
    'Draw <b>2</b> cards. Gain <b>1</b> Energy.', { draw: 2, energy: 1 },
    { text: 'Draw <b>3</b> cards. Gain <b>1</b> Energy.', fx: { draw: 3, energy: 1 } }),
  card('masterplan', 'Master Plan', 1, 'power', 'rare', 'book', 265, '#e6ccff',
    'Draw <b>1</b> extra card each turn.', { power: 'masterPlan' },
    { text: 'Draw <b>1</b> extra card each turn. Gain <b>1</b> Energy now.', fx: { power: 'masterPlan', energy: 1 } }),
  card('quickstep', 'Quickstep', 0, 'skill', 'common', 'wing', 150, '#9dff6b',
    'Gain <b>3</b> Block. Draw <b>1</b> card.', { block: 3, draw: 1 },
    { text: 'Gain <b>5</b> Block. Draw <b>1</b> card.', fx: { block: 5, draw: 1 } }),
  card('magnetism', 'Magnetism', 1, 'skill', 'uncommon', 'magnet', 330, '#ffb3c2',
    'Add a random card to your hand. It costs <b>0</b>.', { conjure: true },
    { text: 'Add <b>2</b> random cards to your hand. They cost <b>0</b>.', fx: { conjure: 2 } }),

  // ---- strength / scaling ----
  card('tempered', 'Tempered Steel', 1, 'power', 'common', 'sword', 16, '#ffb35c',
    'Gain <b>2</b> Strength.', { strength: 2 },
    { text: 'Gain <b>3</b> Strength.', fx: { strength: 3 } }),
  card('rageforge', 'Rage Forge', 2, 'power', 'rare', 'flame', 4, '#ff8a7a',
    'Gain <b>1</b> Strength at the start of each turn.', { power: 'rageForge' },
    { text: 'Gain <b>2</b> Strength at the start of each turn.', fx: { power: 'rageForgePlus' } }),
  card('executioner', 'Executioner', 2, 'attack', 'uncommon', 'skull', 345, '#ffb3c2',
    'Deal <b>12</b> damage. Double if the target is below half HP.', { dmg: 12, execute: true },
    { text: 'Deal <b>16</b> damage. Double if the target is below half HP.', fx: { dmg: 16, execute: true } }),
  card('cleave', 'Great Cleave', 1, 'attack', 'common', 'sword', 18, '#ffb35c',
    'Deal <b>8</b> damage to ALL enemies.', { dmg: 8, aoe: true },
    { text: 'Deal <b>11</b> damage to ALL enemies.', fx: { dmg: 11, aoe: true } }),
  card('uppercut', 'Uppercut', 2, 'attack', 'common', 'fist', 22, '#ffd166',
    'Deal <b>13</b> damage. Apply <b>1</b> Weak and <b>1</b> Vulnerable.', { dmg: 13, weak: 1, vuln: 1 },
    { text: 'Deal <b>16</b> damage. Apply <b>2</b> Weak and <b>2</b> Vulnerable.', fx: { dmg: 16, weak: 2, vuln: 2 } }),
  card('expose', 'Expose Weakness', 1, 'skill', 'common', 'eye', 300, '#ffb3c2',
    'Apply <b>2</b> Vulnerable. Draw <b>1</b> card.', { vuln: 2, draw: 1 },
    { text: 'Apply <b>3</b> Vulnerable. Draw <b>1</b> card.', fx: { vuln: 3, draw: 1 } }),
  card('sunder', 'Sunder', 1, 'attack', 'uncommon', 'bolt', 42, '#ffe29a',
    'Deal <b>10</b> damage. Remove the target\'s Block.', { dmg: 10, stripBlock: true },
    { text: 'Deal <b>14</b> damage. Remove the target\'s Block.', fx: { dmg: 14, stripBlock: true } }),
  card('whirlwind', 'Whirlwind', 0, 'attack', 'rare', 'wind', 130, '#9dff6b',
    'Spend all Energy. Deal <b>6</b> damage to ALL per Energy.', { whirlwind: 6 },
    { text: 'Spend all Energy. Deal <b>8</b> damage to ALL per Energy.', fx: { whirlwind: 8 } }),
  card('laststand', 'Last Stand', 2, 'attack', 'rare', 'crown', 38, '#ffd166',
    'Deal <b>20</b> damage. Heal <b>4</b> HP.', { dmg: 20, heal: 4 },
    { text: 'Deal <b>28</b> damage. Heal <b>6</b> HP.', fx: { dmg: 28, heal: 6 } }),
  card('tincture', 'Ember Tincture', 0, 'skill', 'uncommon', 'potion', 120, '#9dff6b',
    'Heal <b>6</b> HP. <i>Exhaust.</i>', { heal: 6, exhaust: true },
    { text: 'Heal <b>10</b> HP. <i>Exhaust.</i>', fx: { heal: 10, exhaust: true } }),
  card('hourglass', 'Borrowed Hour', 1, 'skill', 'rare', 'hourglass', 275, '#e6ccff',
    'Gain <b>2</b> Energy and draw <b>2</b> cards. <i>Exhaust.</i>', { energy: 2, draw: 2, exhaust: true },
    { text: 'Gain <b>3</b> Energy and draw <b>2</b> cards. <i>Exhaust.</i>', fx: { energy: 3, draw: 2, exhaust: true } }),
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));
export const REWARD_POOL = CARD_POOL.filter((c) => c.rarity !== 'starter');

let instanceSerial = 0;
export function makeCardInstance(id, upgraded = false) {
  const def = CARD_BY_ID[id];
  return { uid: ++instanceSerial, id, upgraded, costOverride: null, def };
}
export function cardName(inst) { return inst.def.name + (inst.upgraded ? '+' : ''); }
export function cardText(inst) { return inst.upgraded ? inst.def.up.text : inst.def.text; }
export function cardEffects(inst) { return inst.upgraded ? inst.def.up.fx : inst.def.fx; }
export function cardCost(inst) { return inst.costOverride ?? inst.def.cost; }
export function cardNeedsTarget(inst) {
  const fx = cardEffects(inst);
  return !fx.aoe && Boolean(fx.dmg || fx.poison || fx.weak || fx.vuln ||
    fx.detonate || fx.dmgFromBlock || fx.execute || fx.stripBlock);
}

export function starterDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCardInstance('strike')),
    ...Array.from({ length: 4 }, () => makeCardInstance('guard')),
    makeCardInstance('stoke'),
    makeCardInstance('cinderdart'),
  ];
}

/* Weighted reward draft: 1 of 3, rarity rolled per slot, no repeats. */
export function draftRewardCards(rng, count = 3, rareBoost = 0) {
  const chosen = [];
  const used = new Set();
  while (chosen.length < count) {
    const roll = rng.float();
    const rarity = roll < 0.09 + rareBoost ? 'rare'
      : roll < 0.42 + rareBoost ? 'uncommon' : 'common';
    const options = REWARD_POOL.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!options.length) continue;
    const pick = rng.pick(options);
    used.add(pick.id);
    chosen.push(makeCardInstance(pick.id));
  }
  return chosen;
}

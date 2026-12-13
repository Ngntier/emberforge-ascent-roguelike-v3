// relics.js — 12 forge relics. Hooks are checked by name in
// combat.js (combat start, turn start, on kill) and main.js (map).

function relic(id, name, icon, text) { return { id, name, icon, text }; }

export const RELIC_POOL = [
  relic('emberheart', 'Ember Heart', 'heart', 'Heal <b>6</b> HP after every battle.'),
  relic('brasskey', 'Brass Key', 'key', 'Treasure rooms also grant a card reward.'),
  relic('whetstone', 'Whetstone', 'sword', 'Start each combat with <b>1</b> Strength.'),
  relic('towerbell', 'Tower Bell', 'bellows', 'Draw <b>2</b> extra cards on turn 1.'),
  relic('slagplate', 'Slag Plate', 'shield', 'Start each combat with <b>8</b> Block.'),
  relic('coinpurse', 'Coin Purse', 'coin', 'Gain <b>25%</b> more gold from battles.'),
  relic('hourglass', 'Cracked Hourglass', 'hourglass', 'Every 3rd turn, gain <b>1</b> extra Energy.'),
  relic('magnetstone', 'Magnet Stone', 'magnet', 'Start each combat with a random 0-cost card in hand.'),
  relic('pyrebrand', 'Pyre Brand', 'flame', 'Enemies start combat with <b>3</b> Ember.'),
  relic('ironboots', 'Iron Boots', 'anvil', 'Gain <b>1</b> Plating in every combat.'),
  relic('glasslens', 'Glass Lens', 'eye', 'Card rewards offer <b>4</b> choices instead of 3.'),
  relic('crownshard', 'Crown Shard', 'crown', 'Gain <b>1</b> extra Energy every turn.'),
];
export const RELIC_BY_ID = Object.fromEntries(RELIC_POOL.map((r) => [r.id, r]));

export function rollRelic(rng, ownedIds) {
  const options = RELIC_POOL.filter((r) => !ownedIds.includes(r.id));
  return options.length ? rng.pick(options) : null;
}

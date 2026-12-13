// enemies.js — 13 enemy kinds, each with a readable intent pattern.
// Intents cycle (with light variation) so the player can plan around
// a big hit, a buff turn, or a debuff turn before it lands.
// kind: attack | big | buff | debuff | block

function foe(id, name, art, hp, tier, pattern, flavour) {
  return { id, name, art, hp, tier, pattern, flavour };
}
const atk = (dmg, hits = 1) => ({ kind: hits > 1 || dmg >= 16 ? 'big' : 'attack', dmg, hits });
const buff = (strength) => ({ kind: 'buff', strength });
const debuff = (weak = 0, vuln = 0) => ({ kind: 'debuff', weak, vuln });
const guardUp = (block) => ({ kind: 'block', block });

export const ENEMY_POOL = [
  foe('imp', 'Cinder Imp', 'imp', 28, 1,
    [atk(5), atk(3, 2), buff(2)], 'It giggles through the grate.'),
  foe('hound', 'Soot Hound', 'hound', 32, 1,
    [atk(7), atk(4, 2), debuff(1)], 'Teeth like broken files.'),
  foe('bat', 'Chimney Bat', 'bat', 24, 1,
    [atk(4, 2), atk(8), guardUp(8)], 'It nests in the flue.'),
  foe('bellows', 'Runaway Bellows', 'bellows', 38, 1,
    [buff(2), atk(9), atk(6)], 'Every breath feeds the fire.'),
  foe('golem', 'Slag Golem', 'golem', 50, 2,
    [atk(11), guardUp(12), atk(7, 2)], 'Cooled slag, still angry.'),
  foe('spider', 'Glass Spider', 'spider', 36, 2,
    [debuff(2), atk(6, 2), atk(10)], 'Eight eyes, all watching you.'),
  foe('wraith', 'Quench Wraith', 'wraith', 42, 2,
    [atk(10), debuff(0, 2), atk(5, 2)], 'Steam with a grudge.'),
  foe('priest', 'Ashen Cantor', 'priest', 44, 2,
    [buff(3), atk(8), debuff(1, 1)], 'It sings the forge awake.'),
  foe('serpent', 'Copper Serpent', 'serpent', 48, 2,
    [atk(5, 3), guardUp(10), atk(12)], 'Coiled around a warm pipe.'),
  foe('brute', 'Anvil Brute', 'brute', 74, 3,
    [atk(15), atk(8, 2), buff(2)], 'It carries its own anvil.'),
  foe('knight', 'Hollow Knight', 'knight', 80, 3,
    [guardUp(16), atk(14), atk(7, 2)], 'Empty armour, full of echoes.'),
  foe('wyrm', 'VULKAR, THE FURNACE WYRM', 'wyrm', 190, 4,
    [atk(18), buff(3), atk(9, 3), debuff(2, 1), atk(24)], 'The forge itself, breathing.'),
  foe('colossus', 'THE HOLLOW KING', 'colossus', 230, 4,
    [atk(20), guardUp(20), atk(11, 2), buff(4), atk(28)], 'Crowned in cold iron.'),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMY_POOL.map((e) => [e.id, e]));

/* Encounter tables by map node type and depth. HP and damage scale
   gently with floor so a growing deck stays ahead of the curve. */
export function rollEncounter(rng, nodeType, floor) {
  const scale = 1 + floor * 0.045;
  const make = (id) => {
    const def = ENEMY_BY_ID[id];
    const hp = Math.round(def.hp * scale * (0.92 + rng.float() * 0.16));
    return {
      uid: `${id}-${Math.floor(rng.float() * 1e9)}`, def, name: def.name, art: def.art,
      hp, maxHp: hp, block: 0, poison: 0, weak: 0, vuln: 0, strength: 0,
      patternStep: rng.int(0, def.pattern.length - 1), intent: null, alive: true,
    };
  };
  if (nodeType === 'boss') {
    return [make(rng.chance(0.5) ? 'wyrm' : 'colossus'), make('imp')];
  }
  if (nodeType === 'elite') {
    const elite = rng.pick(['brute', 'knight']);
    return floor > 6 && rng.chance(0.6) ? [make(elite), make(rng.pick(['imp', 'bat']))] : [make(elite)];
  }
  const tier1 = ['imp', 'hound', 'bat', 'bellows'];
  const tier2 = ['golem', 'spider', 'wraith', 'priest', 'serpent'];
  if (floor <= 2) return rng.sample(tier1, 2).map(make);
  if (floor <= 5) return [make(rng.pick(tier2)), make(rng.pick(tier1))];
  if (floor <= 8) return rng.chance(0.5)
    ? [make(rng.pick(tier2)), make(rng.pick(tier2))]
    : [make(rng.pick(tier2)), make(rng.pick(tier1)), make(rng.pick(tier1))];
  return [make(rng.pick(['brute', 'knight', ...tier2])), make(rng.pick(tier2))];
}

export function nextIntent(enemy, floor) {
  const base = enemy.def.pattern[enemy.patternStep % enemy.def.pattern.length];
  enemy.patternStep += 1;
  const dmgBonus = Math.floor(floor / 4);
  const intent = { ...base };
  if (intent.dmg) intent.dmg += dmgBonus;
  enemy.intent = intent;
  return intent;
}

export function intentLabel(intent, enemyStrength = 0) {
  if (!intent) return { icon: 'question', text: '?' };
  switch (intent.kind) {
    case 'attack': return { icon: 'sword', text: `ATTACK ${intent.dmg + enemyStrength}` };
    case 'big': return {
      icon: 'sword',
      text: intent.hits > 1
        ? `ATTACK ${intent.dmg + enemyStrength}×${intent.hits}`
        : `HEAVY ${intent.dmg + enemyStrength}`,
    };
    case 'buff': return { icon: 'fist', text: `BUFF +${intent.strength} STR` };
    case 'debuff': return { icon: 'eye', text: intent.vuln ? 'EXPOSE YOU' : 'WEAKEN YOU' };
    case 'block': return { icon: 'shield', text: `GUARD ${intent.block}` };
    default: return { icon: 'question', text: '?' };
  }
}

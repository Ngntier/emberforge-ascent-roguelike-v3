// map.js — the branching climb: 12 floors of rooms plus the boss.
// Each floor holds 3-4 nodes; edges only run upward, so every route
// is a real choice between safety, gold, cards and danger.

export const MAP_FLOORS = 12;
export const NODE_META = {
  battle:   { icon: 'sword',    label: 'BATTLE' },
  elite:    { icon: 'skull',    label: 'ELITE' },
  event:    { icon: 'question', label: 'EVENT' },
  shop:     { icon: 'shop',     label: 'SHOP' },
  rest:     { icon: 'campfire', label: 'REST' },
  treasure: { icon: 'chest',    label: 'TREASURE' },
  boss:     { icon: 'crown',    label: 'BOSS' },
  start:    { icon: 'hammer',   label: 'START' },
};

function rollNodeType(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === 6) return rng.chance(0.5) ? 'treasure' : 'rest';
  if (floor === 11) return rng.chance(0.6) ? 'rest' : 'shop';
  const roll = rng.float();
  if (roll < 0.44) return 'battle';
  if (roll < 0.58) return floor >= 3 ? 'elite' : 'battle';
  if (roll < 0.72) return 'event';
  if (roll < 0.83) return 'shop';
  if (roll < 0.93) return 'rest';
  return 'treasure';
}

export function generateMap(rng) {
  const floors = [];
  for (let floor = 1; floor <= MAP_FLOORS; floor++) {
    const count = floor === 1 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `f${floor}n${i}`, floor, slot: i, slots: count,
        type: rollNodeType(rng, floor), next: [], done: false,
      });
    }
    floors.push(nodes);
  }
  // Guarantee at least one elite, shop and rest in the back half.
  const ensure = (type, fromFloor) => {
    const all = floors.slice(fromFloor).flat();
    if (!all.some((n) => n.type === type)) rng.pick(all).type = type;
  };
  ensure('elite', 4); ensure('shop', 3); ensure('rest', 7); ensure('treasure', 2);

  for (let f = 0; f < MAP_FLOORS - 1; f++) {
    const here = floors[f];
    const above = floors[f + 1];
    for (const node of here) {
      const centre = (node.slot / Math.max(1, node.slots - 1)) * (above.length - 1);
      const targets = new Set();
      targets.add(Math.round(centre));
      if (rng.chance(0.75)) {
        const drift = rng.chance(0.5) ? -1 : 1;
        const alt = Math.min(above.length - 1, Math.max(0, Math.round(centre) + drift));
        targets.add(alt);
      }
      node.next = [...targets].map((i) => above[i].id);
    }
    // No orphan rooms: every node above gets at least one path in.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const frac = (n) => (n.slots <= 1 ? 0.5 : n.slot / (n.slots - 1));
        const nearest = here.reduce((best, n) =>
          Math.abs(frac(n) - frac(up)) < Math.abs(frac(best) - frac(up)) ? n : best, here[0]);
        nearest.next.push(up.id);
      }
    }
  }
  const boss = { id: 'boss', floor: MAP_FLOORS + 1, slot: 0, slots: 1, type: 'boss', next: [], done: false };
  for (const node of floors[MAP_FLOORS - 1]) node.next = ['boss'];
  return { floors, boss };
}

export function allNodes(map) { return [...map.floors.flat(), map.boss]; }
export function findNode(map, id) { return allNodes(map).find((n) => n.id === id) || null; }

/* Node position inside the 980x566 map board. The road runs left to
   right: floor 1 at the forge door, the boss crowned at the far end,
   so the whole climb and every branch is visible at a glance. */
export function nodePosition(node) {
  if (node.type === 'boss') return { x: 922, y: 283 };
  const x = 56 + (node.floor - 1) * 72;
  const frac = node.slots <= 1 ? 0.5 : node.slot / (node.slots - 1);
  const y = 283 + (frac - 0.5) * 392;
  return { x, y };
}

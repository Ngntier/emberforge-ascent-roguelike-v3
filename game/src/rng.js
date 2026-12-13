// rng.js — deterministic seeded randomness for reproducible runs.
// The same seed always builds the same map, shuffles and rewards,
// so a run can be shared and replayed with ?seed=<word>.

export function hashSeedWord(word) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedWord) {
  let state = hashSeedWord(String(seedWord)) || 1;
  const nextFloat = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    float: nextFloat,
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    chance(p) { return nextFloat() < p; },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    shuffle(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample(list, n) { return this.shuffle(list).slice(0, n); },
  };
}

const SEED_WORDS = ['anvil', 'cinder', 'bellows', 'magma', 'tongs', 'quench',
  'slag', 'forge', 'ember', 'hammer', 'furnace', 'ingot', 'soot', 'flame'];
export function randomSeedWord() {
  const w = () => SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)];
  return `${w()}-${w()}-${Math.floor(Math.random() * 900 + 100)}`;
}

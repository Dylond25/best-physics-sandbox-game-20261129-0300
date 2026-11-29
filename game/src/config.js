// Tumbleworks shared constants: world size, physics tuning and palette.
// One job: every number the other modules agree on lives here.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 620,
  gravity: 0.55,
  airDrag: 0.999,
  constraintPasses: 8,
  maxParts: 220,
};

export const COSTS = { beam: 1, steel: 2, box: 2, ball: 1, wheel: 3, rope: 1, pin: 0, bomb: 0 };

// Seeded random so screenshot scenes are identical on every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PALETTE = {
  skyTop: '#2c4a7a',
  skyMid: '#7fa3c9',
  skyLow: '#e8c98a',
  hillFar: '#5d7a52',
  hillNear: '#47663f',
  ground: '#6b4a2b',
  groundTop: '#8a6a3d',
  wood: '#b98a4a',
  woodDark: '#8a6530',
  steel: '#7d8ea6',
  steelDark: '#55677f',
  crate: '#c98f2e',
  rope: '#e8dcc0',
  ball: '#d95f4b',
  wheel: '#3a3f4a',
  gold: '#ffd76a',
};

// Tumbleworks levels: the three challenges and the preset demo builds.
// One job: describe each mode's goal, ground shape and win test, and
// lay out the starting scenery a mode opens with.
import { WORLD } from './config.js';
import { buildBeam, buildCrate, buildBall, buildWheel, buildRope, pinPoint } from './parts.js';

export const MODES = {
  bridge: {
    name: 'Bridge',
    goal: 'CHALLENGE 1 — BRIDGE: span the gap and hold 12 loads',
    gap: { x0: 520, x1: 760 },
    targetLoads: 12,
    hint: 'Bridge the gap, then press TEST: 12 crates drop, one by one.',
  },
  tower: {
    name: 'Tower',
    goal: 'CHALLENGE 2 — TOWER: build past the gold line, 9 m up',
    gap: null,
    targetHeight: 300, // pixels above the ground = the gold line
    hint: 'Stack crates and beams past the gold line. It must stand 5 seconds.',
  },
  launcher: {
    name: 'Launcher',
    goal: 'CHALLENGE 3 — LAUNCHER: fling the ball onto the flag, 900 m away',
    gap: null,
    targetX: 1080,
    hint: 'Build a ramp or a catapult, then TEST to launch the ball at the flag.',
  },
};

// A sturdy starter bridge so a first-time player sees a working build.
// Deck ends are pinned to the cliffs, so the span holds its shape.
export function presetBridge(store) {
  const gap = MODES.bridge.gap;
  const deckY = WORLD.groundY - 8;
  // Deck beams across the gap, anchored on both cliffs.
  buildBeam(store, gap.x0 - 60, deckY, gap.x0 + 60, deckY, 'wood');
  buildBeam(store, gap.x0 + 60, deckY, gap.x1 - 60, deckY, 'wood');
  buildBeam(store, gap.x1 - 60, deckY, gap.x1 + 60, deckY, 'wood');
  // King-post truss above the deck: diagonals + top chord + posts.
  buildBeam(store, gap.x0 - 60, deckY, gap.x0 + 30, deckY - 70, 'wood');
  buildBeam(store, gap.x1 + 60, deckY, gap.x1 - 30, deckY - 70, 'wood');
  buildBeam(store, gap.x0 + 30, deckY - 70, gap.x1 - 30, deckY - 70, 'steel');
  buildBeam(store, gap.x0 + 30, deckY, gap.x0 + 30, deckY - 70, 'wood');
  buildBeam(store, gap.x1 - 30, deckY, gap.x1 - 30, deckY - 70, 'wood');
  buildCrate(store, gap.x0 - 110, deckY - 40, 44);
  buildCrate(store, gap.x1 + 110, deckY - 40, 44);
  buildWheel(store, gap.x0 - 190, deckY - 26, 26);
  // Pin the deck's outer ends to the cliff tops.
  pinPoint(store, gap.x0 - 60, deckY);
  pinPoint(store, gap.x1 + 60, deckY);
}

// A tall lattice tower: two columns, shared joints, diagonals every
// level, base pinned to the ground — it stands instead of toppling.
export function presetTower(store) {
  const x0 = 596, x1 = 684;
  const base = WORLD.groundY;
  const levels = 6, h = 56;
  for (let i = 0; i < levels; i++) {
    const yTop = base - (i + 1) * h;
    const yBot = base - i * h;
    buildBeam(store, x0, yBot, x0, yTop, 'wood');
    buildBeam(store, x1, yBot, x1, yTop, 'wood');
    buildBeam(store, x0, yTop, x1, yTop, i % 2 ? 'steel' : 'wood');
    buildBeam(store, x0, yBot, x1, yTop, 'wood');
    buildBeam(store, x1, yBot, x0, yTop, 'wood');
  }
  // Crates wedged inside the frame for weight and looks.
  buildCrate(store, 640, base - 84, 44);
  buildCrate(store, 640, base - 196, 44);
  // A small steel platform crowning the tower.
  buildBeam(store, x0 - 14, base - levels * h, x1 + 14, base - levels * h, 'steel');
  pinPoint(store, x0, base);
  pinPoint(store, x1, base);
}

// A launcher ramp with a wheeled cart and a ball ready to fly.
// The ramp's foot and crown are pinned, so the slope keeps its shape.
export function presetLauncher(store) {
  buildBeam(store, 180, WORLD.groundY, 420, WORLD.groundY - 150, 'wood');
  buildBeam(store, 420, WORLD.groundY - 150, 560, WORLD.groundY - 60, 'steel');
  buildBeam(store, 240, WORLD.groundY, 300, WORLD.groundY - 90, 'wood');
  buildBeam(store, 300, WORLD.groundY - 90, 420, WORLD.groundY - 150, 'wood');
  buildBeam(store, 420, WORLD.groundY - 150, 420, WORLD.groundY, 'wood');
  buildWheel(store, 340, WORLD.groundY - 170, 24);
  buildWheel(store, 420, WORLD.groundY - 178, 24);
  buildBeam(store, 340, WORLD.groundY - 170, 420, WORLD.groundY - 178, 'wood');
  buildCrate(store, 380, WORLD.groundY - 210, 40);
  buildBall(store, 480, WORLD.groundY - 120, 18);
  buildRope(store, 560, WORLD.groundY - 60, 640, WORLD.groundY - 10);
  pinPoint(store, 180, WORLD.groundY);
  pinPoint(store, 420, WORLD.groundY - 150);
  pinPoint(store, 420, WORLD.groundY);
}

// A bridge mid-collapse: snap the existing deck, drop crates into the gap.
// Call after setMode('bridge') has laid the starter bridge.
export function presetCollapse(store, rng) {
  // Snap the middle deck sticks so the span gives way.
  for (const stick of store.world.sticks) {
    const mx = (stick.a.x + stick.b.x) / 2;
    if (stick.material === 'wood' && mx > 600 && mx < 680) stick.dead = true;
  }
  for (let i = 0; i < 5; i++) {
    const crate = buildCrate(store, 600 + rng() * 120, WORLD.groundY - 120 - i * 30, 40);
    for (const p of crate.points) { p.py = p.y - 4 - rng() * 6; p.px = p.x - 3 + rng() * 6; }
  }
  buildBall(store, 640, WORLD.groundY - 220, 16);
}

export function modeTitle(mode) {
  return MODES[mode].goal;
}

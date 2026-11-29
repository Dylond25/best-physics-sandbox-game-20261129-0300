// Tumbleworks screenshot scenes: deterministic staged builds for the
// entry's screenshots, driven by ?shot=start|play|end|tower&seed=N.
// One job: given a fresh game, lay out one scene and step the physics
// a fixed number of frames, so every capture is identical.
import { mulberry32, WORLD } from './config.js';
import { presetCollapse } from './levels.js';
import { buildCrate, buildBall } from './parts.js';

export function applyShot(game, name, seed) {
  const rng = mulberry32(seed || 1);
  // setMode rebuilds the world, so read the live store only after it.
  if (name === 'start') {
    // COVER: a working bridge, loaded, mid-sag, toolbar + goal visible.
    game.setMode('bridge', true);
    const store = game.store;
    game.testing = true;
    game.loadsDropped = 6;
    game.loadsHeld = 6;
    // Two stacks of crates resting on the deck near its ends, plus singles.
    buildCrate(store, 530, WORLD.groundY - 32, 40);
    buildCrate(store, 530, WORLD.groundY - 76, 40);
    buildCrate(store, 730, WORLD.groundY - 32, 40);
    buildCrate(store, 730, WORLD.groundY - 76, 40);
    buildCrate(store, 610, WORLD.groundY - 32, 40);
    buildCrate(store, 660, WORLD.groundY - 32, 40);
    buildBall(store, 640, WORLD.groundY - 110, 15);
    stepFixed(game, 90);
    game.renderer.setCamera(640, 520, 1.45);
    game.updateHud();
    return 'Bridge holding 6 of 12 loads — deck sagging, crates stacked';
  }
  if (name === 'play') {
    // A bridge mid-collapse: snapped deck, crates tumbling, dust flying.
    game.setMode('bridge', true);
    presetCollapse(game.store, rng);
    stepFixed(game, 45);
    game.renderer.spawnDust(640, WORLD.groundY - 60, 30, '#cbb98f');
    game.renderer.setCamera(640, 520, 1.45);
    game.updateHud();
    return 'Bridge mid-collapse — deck snapped, crates tumbling into the gap';
  }
  if (name === 'tower') {
    // A tall tower swaying just under the gold line.
    game.setMode('tower', true);
    stepFixed(game, 110);
    game.renderer.setCamera(640, 420, 1.3);
    game.updateHud();
    return 'Tower swaying near the gold line';
  }
  // 'end': launcher, ball mid-flight toward the flag.
  game.setMode('launcher', true);
  const store = game.store;
  const ball = buildBall(store, 560, WORLD.groundY - 180, 18);
  ball.points[0].px = ball.points[0].x - 14;
  ball.points[0].py = ball.points[0].y + 9;
  stepFixed(game, 26);
  game.renderer.spawnDust(560, WORLD.groundY - 80, 16, '#cbb98f');
  game.renderer.setCamera(660, 480, 1.25);
  game.updateHud();
  return 'Launcher — ball mid-flight toward the target flag';
}

function stepFixed(game, frames) {
  for (let i = 0; i < frames; i++) game.world.step(1);
}

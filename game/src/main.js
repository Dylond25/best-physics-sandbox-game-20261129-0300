// Tumbleworks main: the game object that owns the world, the modes,
// the load test, the score and the frame loop.
// One job: glue physics + parts + levels + render + input + audio
// into a playable sandbox with three challenges.
import { WORLD } from './config.js';
import { MODES } from './levels.js';
import { PhysicsWorld } from './physics.js';
import { PartStore, buildCrate, buildBall } from './parts.js';
import { presetBridge, presetTower, presetLauncher } from './levels.js';
import { Renderer } from './render.js';
import { InputController } from './input.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

export class Tumbleworks {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.audio = new SoundBank();
    this.mode = 'bridge';
    this.score = 0;
    this.loadsDropped = 0;
    this.loadsHeld = 0;
    this.testing = false;
    this.testTimer = 0;
    this.towerHoldTimer = 0;
    this.won = { bridge: false, tower: false, launcher: false };
    this.launched = false;
    this.buildWorld();
    this.input = new InputController(canvas, this.renderer, this);
    this.bindButtons();
    this.last = performance.now();
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) {
      // Screenshot mode: stage one scene, draw one frame, stop.
      const seed = Number(params.get('seed') || '1');
      const caption = applyShot(this, shot, seed);
      document.title = `Tumbleworks — ${caption}`;
      this.renderer.drawScene(this.world, this.mode, null, null);
      const status = document.getElementById('status');
      if (status) status.textContent = caption;
    } else {
      const tick = (now) => {
        const dt = Math.min(2, (now - this.last) / 16.7);
        this.last = now;
        this.update(dt);
        this.renderer.drawScene(this.world, this.mode, this.input.drag, this.input.hover);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
  buildWorld() {
    const mode = MODES[this.mode];
    this.world = new PhysicsWorld(WORLD.groundY, mode.gap);
    this.store = new PartStore(this.world);
    this.world.onBreak = (stick) => {
      const mx = (stick.a.x + stick.b.x) / 2;
      const my = (stick.a.y + stick.b.y) / 2;
      this.renderer.spawnDust(mx, my, 10, '#b98a4a');
      this.audio.snap();
    };
    this.world.onImpact = (x, y, strength) => {
      if (strength > 9) {
        this.renderer.spawnDust(x, y, 4, '#cbb98f');
        this.audio.thud(strength);
      }
    };
    this.loadsDropped = 0;
    this.loadsHeld = 0;
    this.testing = false;
    this.testTimer = 0;
    this.towerHoldTimer = 0;
    this.launched = false;
  }
}

Tumbleworks.prototype.setMode = function setMode(mode, silent) {
  if (!MODES[mode]) return;
  this.mode = mode;
  this.buildWorld();
  if (mode === 'bridge') presetBridge(this.store);
  if (mode === 'tower') presetTower(this.store);
  if (mode === 'launcher') presetLauncher(this.store);
  document.querySelectorAll('#hud button.tool[data-mode]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.mode === mode);
  });
  const goal = document.getElementById('goal');
  if (goal) goal.textContent = MODES[mode].goal;
  const name = document.getElementById('mode-name');
  if (name) name.textContent = MODES[mode].name;
  if (!silent) this.toast(MODES[mode].hint);
  this.updateHud();
};

Tumbleworks.prototype.resetMode = function resetMode() {
  this.setMode(this.mode);
  this.toast('Build reset — fresh start for this challenge.');
};

Tumbleworks.prototype.runTest = function runTest() {
  if (this.mode === 'bridge') {
    if (this.testing) { this.toast('Test already running — watch the loads land.'); return; }
    this.testing = true;
    this.loadsDropped = 0;
    this.loadsHeld = 0;
    this.testTimer = 0;
    this.toast('TEST: 12 crates dropping, one by one. Hold them all!');
    return;
  }
  if (this.mode === 'launcher') {
    if (this.launched) { this.toast('Already launched — press R to rebuild and try again.'); return; }
    this.launched = true;
    const ball = buildBall(this.store, 470, WORLD.groundY - 200, 18);
    ball.points[0].px = ball.points[0].x - 16;
    ball.points[0].py = ball.points[0].y + 10;
    this.renderer.burst(470, WORLD.groundY - 200, 20, '#ffd76a');
    this.audio.boom();
    this.toast('LAUNCH! Guide the ball onto the flag.');
    return;
  }
  this.toast('Tower test: build past the gold line and hold it for 5 seconds.');
};

Tumbleworks.prototype.dropOneLoad = function dropOneLoad() {
  const gap = MODES.bridge.gap;
  const cx = gap.x0 + 20 + Math.random() * (gap.x1 - gap.x0 - 40);
  buildCrate(this.store, cx, WORLD.groundY - 260, 40);
  this.loadsDropped += 1;
  this.updateHud();
};

Tumbleworks.prototype.countLoadsOnBridge = function countLoadsOnBridge() {
  const gap = MODES.bridge.gap;
  let held = 0;
  for (const part of this.store.parts) {
    if (part.kind !== 'box') continue;
    let onDeck = false;
    for (const p of part.points) {
      if (p.x > gap.x0 - 40 && p.x < gap.x1 + 40 && p.y < WORLD.groundY - 5 && p.y > WORLD.groundY - 140) onDeck = true;
    }
    if (onDeck) held += 1;
  }
  return held;
};

Tumbleworks.prototype.update = function update(dt) {
  this.world.step(dt);
  if (this.testing && this.mode === 'bridge') {
    this.testTimer += dt;
    if (this.loadsDropped < MODES.bridge.targetLoads && this.testTimer > 45) {
      this.dropOneLoad();
      this.testTimer = 0;
    }
    if (this.loadsDropped >= MODES.bridge.targetLoads && this.testTimer > 120) {
      this.testing = false;
      this.loadsHeld = this.countLoadsOnBridge();
      if (this.loadsHeld >= MODES.bridge.targetLoads && !this.won.bridge) {
        this.won.bridge = true;
        this.score += 100;
        this.audio.win();
        this.toast('🏆 BRIDGE HOLDS 12 LOADS! +100 — now try the Tower (key 2).');
      } else {
        this.toast(`Test over: ${this.loadsHeld} of 12 loads held. Strengthen the sagging span and retry!`);
      }
      this.updateHud();
    }
  }
  if (this.mode === 'tower') {
    const top = this.store.topY();
    const heightPx = WORLD.groundY - top;
    if (heightPx > MODES.tower.targetHeight) {
      this.towerHoldTimer += dt;
      if (this.towerHoldTimer > 300 && !this.won.tower) {
        this.won.tower = true;
        this.score += 100;
        this.audio.win();
        this.toast('🏆 TOWER PAST THE GOLD LINE — held 5 seconds! +100 — now the Launcher (key 3).');
      }
    } else {
      this.towerHoldTimer = 0;
    }
  }
  if (this.mode === 'launcher' && this.launched) {
    for (const ball of this.world.balls) {
      const p = ball.point;
      if (Math.abs(p.x - MODES.launcher.targetX) < 70 && p.y > WORLD.groundY - 200 && !this.won.launcher) {
        this.won.launcher = true;
        this.score += 100;
        this.audio.win();
        this.renderer.burst(p.x, p.y, 40, '#ffd76a');
        this.toast('🏆 FLAG HIT! The ball landed on target! +100 — all three challenges beaten?');
      }
    }
  }
  this.updateHud();
};

Tumbleworks.prototype.updateHud = function updateHud() {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const heightPx = this.store.parts.length ? WORLD.groundY - this.store.topY() : 0;
  const heightM = Math.max(0, heightPx / 33).toFixed(1);
  const loadsText = this.testing
    ? `${this.loadsDropped} dropped…`
    : `${this.loadsHeld} / ${MODES.bridge.targetLoads}`;
  set('loads', loadsText);
  set('height', `${heightM} m`);
  set('parts', String(this.store.count));
  set('score', String(this.score));
};

Tumbleworks.prototype.bumpScore = function bumpScore(n) {
  this.score = Math.max(0, this.score + n);
  this.updateHud();
};

Tumbleworks.prototype.toast = function toast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(this._toastTimer);
  this._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 4200);
};

Tumbleworks.prototype.bindButtons = function bindButtons() {
  document.querySelectorAll('#toolbar button.tool[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => this.input.setTool(btn.dataset.tool));
  });
  document.querySelectorAll('#hud button.tool[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => this.setMode(btn.dataset.mode));
  });
  const test = document.getElementById('btn-test');
  if (test) test.addEventListener('click', () => this.runTest());
  const clear = document.getElementById('btn-clear');
  if (clear) clear.addEventListener('click', () => {
    this.store.clear();
    this.world.clearDynamic();
    this.toast('Build cleared — the ground is yours again.');
    this.updateHud();
  });
  window.addEventListener('resize', () => this.renderer.resize());
};

const canvas = document.getElementById('game');
const game = new Tumbleworks(canvas);
// In screenshot mode the constructor already staged and drew the scene;
// only open the default challenge for live play.
if (!new URLSearchParams(location.search).get('shot')) {
  game.setMode('bridge', true);
}
window.tumbleworks = game;

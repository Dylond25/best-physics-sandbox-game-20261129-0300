// Tumbleworks input: mouse and keyboard tools for building.
// One job: turn pointer gestures into part placements, grabs, pins,
// erases and bombs, and turn keys into mode switches and tests.
import { buildBeam, buildCrate, buildBall, buildWheel, buildRope, pinPoint, explodeAt } from './parts.js';

export class InputController {
  constructor(canvas, renderer, game) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.game = game;
    this.tool = 'beam';
    this.drag = null; // {x0, y0, x1, y1, active}
    this.hover = null;
    this.grabbed = null; // physics point held by the mouse
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointerleave', () => { this.hover = null; this.drag = null; });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }
  pos(e) {
    return this.renderer.toWorld(e.clientX, e.clientY);
  }
  onDown(e) {
    const p = this.pos(e);
    if (this.tool === 'grab') {
      this.grabbed = this.nearestPoint(p.x, p.y, 40);
      return;
    }
    if (this.tool === 'erase') {
      const part = this.game.store.partAt(p.x, p.y, 40);
      if (part) { this.game.store.removePart(part); this.game.bumpScore(-1); }
      return;
    }
    if (this.tool === 'bomb') {
      const broken = explodeAt(this.game.store, p.x, p.y, 130, 14);
      this.renderer.burst(p.x, p.y, 40, '#ff9a3c');
      this.renderer.spawnDust(p.x, p.y, 24, '#8a8a8a');
      this.game.audio.boom();
      this.game.toast(broken ? `BOOM! ${broken} beams snapped.` : 'Boom! Nothing in range.');
      return;
    }
    if (this.tool === 'pin') {
      if (pinPoint(this.game.store, p.x, p.y)) this.game.toast('Pinned to the sky — that joint cannot move.');
      else this.game.toast('No joint near the cursor to pin.');
      return;
    }
    this.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, active: true };
  }
  onMove(e) {
    const p = this.pos(e);
    this.hover = p;
    if (this.grabbed) {
      this.grabbed.x = p.x; this.grabbed.y = p.y;
      this.grabbed.px = p.x; this.grabbed.py = p.y;
      return;
    }
    if (this.drag) { this.drag.x1 = p.x; this.drag.y1 = p.y; }
  }
  onUp(e) {
    if (this.grabbed) { this.grabbed = null; return; }
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    const p = this.pos(e);
    d.x1 = p.x; d.y1 = p.y;
    this.place(d);
  }
  nearestPoint(x, y, radius) {
    let best = null, bestD = radius;
    for (const pt of this.game.world.points) {
      if (pt.pinned) continue;
      const dd = Math.hypot(pt.x - x, pt.y - y);
      if (dd < bestD) { bestD = dd; best = pt; }
    }
    return best;
  }
}

InputController.prototype.place = function place(d) {
  const store = this.game.store;
  const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
  let made = null;
  if (this.tool === 'beam' || this.tool === 'steel') {
    made = buildBeam(store, d.x0, d.y0, d.x1, d.y1, this.tool);
    if (!made) { this.game.toast('Drag farther — a beam needs at least 18 px.'); return; }
  } else if (this.tool === 'rope') {
    made = buildRope(store, d.x0, d.y0, d.x1, d.y1);
    if (!made) { this.game.toast('Drag farther — a rope needs at least 24 px.'); return; }
  } else if (this.tool === 'box') {
    const size = Math.max(28, Math.min(90, len));
    made = buildCrate(store, (d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, size);
  } else if (this.tool === 'ball') {
    const r = Math.max(10, Math.min(34, len / 2));
    made = buildBall(store, d.x1, d.y1, r);
  } else if (this.tool === 'wheel') {
    const r = Math.max(16, Math.min(44, len / 2));
    made = buildWheel(store, d.x1, d.y1, r);
  }
  if (made) {
    this.game.bumpScore(1);
    this.game.audio.place();
  }
};

InputController.prototype.onKey = function onKey(e) {
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); this.game.runTest(); return; }
  if (k === 'r') { this.game.resetMode(); return; }
  if (k === 'delete' || k === 'backspace') {
    const part = this.game.store.partAt(this.hover?.x ?? 640, this.hover?.y ?? 360, 60);
    if (part) this.game.store.removePart(part);
    return;
  }
  if (k === '1') this.game.setMode('bridge');
  if (k === '2') this.game.setMode('tower');
  if (k === '3') this.game.setMode('launcher');
  if (k === 'b') this.setTool('beam');
  if (k === 'g') this.setTool('grab');
  if (k === 'e') this.setTool('erase');
};

InputController.prototype.setTool = function setTool(tool) {
  this.tool = tool;
  document.querySelectorAll('#toolbar button.tool[data-tool]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.tool === tool);
  });
};

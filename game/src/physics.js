// Tumbleworks physics: a small verlet point-and-stick engine.
// One job: move points, satisfy sticks, collide with the world, break
// overstretched sticks. No rendering and no input here.
import { WORLD } from './config.js';

export class PhysicsPoint {
  constructor(x, y, pinned, radius, mass) {
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.pinned = !!pinned;
    this.radius = radius || 4;
    this.mass = mass || 1;
    this.dead = false;
  }
  step(dt) {
    if (this.pinned || this.dead) return;
    const vx = (this.x - this.px) * WORLD.airDrag;
    const vy = (this.y - this.py) * WORLD.airDrag;
    this.px = this.x; this.py = this.y;
    this.x += vx;
    this.y += vy + WORLD.gravity * dt * dt;
  }
}

export class PhysicsStick {
  constructor(a, b, material, breakAt) {
    this.a = a; this.b = b;
    this.material = material || 'wood';
    this.rest = Math.hypot(b.x - a.x, b.y - a.y);
    this.breakAt = breakAt || 1.6; // stretch ratio that snaps the stick
    this.strain = 0; // 0 calm .. 1 about to snap, read by the renderer
    this.dead = false;
  }
  satisfy() {
    if (this.dead || this.a.dead || this.b.dead) return;
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const ratio = dist / this.rest;
    this.strain = Math.max(0, Math.min(1, (ratio - 1) / (this.breakAt - 1)));
    if (ratio > this.breakAt) { this.dead = true; return; }
    const diff = (dist - this.rest) / dist;
    const wa = this.a.pinned ? 0 : 1 / this.a.mass;
    const wb = this.b.pinned ? 0 : 1 / this.b.mass;
    const sum = wa + wb;
    if (sum === 0) return;
    const ka = (wa / sum) * diff;
    const kb = (wb / sum) * diff;
    this.a.x += dx * ka; this.a.y += dy * ka;
    this.b.x -= dx * kb; this.b.y -= dy * kb;
  }
}

export class PhysicsWorld {
  constructor(groundY, gap) {
    this.points = [];
    this.sticks = [];
    this.balls = []; // { point, radius } free circles that roll and bounce
    this.groundY = groundY;
    // gap: {x0, x1} a hole in the ground (bridge challenge) or null
    this.gap = gap || null;
    this.onBreak = null; // called with (stick) when one snaps
    this.onImpact = null; // called with (x, y, strength) on hard hits
  }
  addPoint(p) { this.points.push(p); return p; }
  addStick(s) { this.sticks.push(s); return s; }
  addBall(x, y, radius) {
    const p = new PhysicsPoint(x, y, false, radius, radius / 10);
    this.points.push(p);
    const ball = { point: p, radius };
    this.balls.push(ball);
    return ball;
  }
  groundAt(x) {
    if (this.gap && x > this.gap.x0 && x < this.gap.x1) return Infinity;
    return this.groundY;
  }
  step(dt) {
    for (const p of this.points) p.step(dt);
    for (let i = 0; i < WORLD.constraintPasses; i++) {
      for (const s of this.sticks) s.satisfy();
    }
    this.collide();
    this.points = this.points.filter((p) => !p.dead);
    this.sticks = this.sticks.filter((s) => {
      if (s.dead && this.onBreak) this.onBreak(s);
      return !s.dead;
    });
    this.balls = this.balls.filter((b) => !b.point.dead);
  }
  collide() {
    for (const p of this.points) {
      if (p.pinned || p.dead) continue;
      const gy = this.groundAt(p.x);
      if (p.y + p.radius > gy) {
        const impact = p.y - p.py;
        p.y = gy - p.radius;
        p.py = p.y + impact * 0.35; // bounce a little, lose energy
        if (impact > 6 && this.onImpact) this.onImpact(p.x, gy, impact);
      }
      if (p.x < p.radius) { p.x = p.radius; }
      if (p.x > WORLD.width - p.radius) { p.x = WORLD.width - p.radius; }
      if (p.y < p.radius) { p.y = p.radius; p.py = p.y; }
    }
    // Ball-to-ball shoves so crates and balls do not overlap.
    const bs = this.balls;
    for (let i = 0; i < bs.length; i++) {
      for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i].point, b = bs[j].point;
        const min = bs[i].radius + bs[j].radius;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        if (d < min) {
          const push = (min - d) / 2;
          const nx = dx / d, ny = dy / d;
          if (!a.pinned) { a.x -= nx * push; a.y -= ny * push; }
          if (!b.pinned) { b.x += nx * push; b.y += ny * push; }
        }
      }
    }
    // Point-vs-beam collision: crates, balls and wheels rest on beams
    // instead of falling through them. A point never collides with a
    // stick it belongs to.
    for (const p of this.points) {
      if (p.pinned || p.dead) continue;
      for (const s of this.sticks) {
        if (s.dead || s.a === p || s.b === p) continue;
        const ax = s.a.x, ay = s.a.y, bx = s.b.x, by = s.b.y;
        const dx = bx - ax, dy = by - ay;
        const lenSq = dx * dx + dy * dy || 0.0001;
        let t = ((p.x - ax) * dx + (p.y - ay) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const cx = ax + dx * t, cy = ay + dy * t;
        let nx = p.x - cx, ny = p.y - cy;
        const d = Math.hypot(nx, ny);
        const minDist = p.radius + 4;
        if (d >= minDist || d === 0) continue;
        nx /= d || 1; ny /= d || 1;
        const push = minDist - d;
        p.x += nx * push;
        p.y += ny * push;
        // Kill half the velocity into the beam, keep sliding along it.
        const vn = (p.x - p.px) * nx + (p.y - p.py) * ny;
        p.px += nx * vn * 0.5;
        p.py += ny * vn * 0.5;
      }
    }
  }
  clearDynamic() {
    this.points = this.points.filter((p) => p.pinned);
    this.sticks = this.sticks.filter((s) => s.a.pinned && s.b.pinned);
    this.balls = [];
  }
}

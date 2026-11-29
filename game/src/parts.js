// Tumbleworks parts: factories that turn a drag gesture into physics.
// One job: build beams, crates, balls, wheels, ropes, pins and bombs
// out of points and sticks, and remember them as named parts for the HUD.
import { PhysicsPoint, PhysicsStick } from './physics.js';

export class PartStore {
  constructor(world) {
    this.world = world;
    this.parts = []; // { kind, points, sticks, label }
  }
  get count() { return this.parts.length; }
  add(kind, points, sticks, label) {
    const part = { kind, points, sticks, label: label || kind };
    this.parts.push(part);
    return part;
  }
  removePart(part) {
    for (const p of part.points) p.dead = true;
    for (const s of part.sticks) s.dead = true;
    this.parts = this.parts.filter((x) => x !== part);
  }
  clear() {
    for (const part of this.parts) {
      for (const p of part.points) p.dead = true;
      for (const s of part.sticks) s.dead = true;
    }
    this.parts = [];
  }
  partAt(x, y, radius) {
    let best = null, bestD = radius;
    for (const part of this.parts) {
      for (const p of part.points) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = part; }
      }
    }
    return best;
  }
  topY() {
    let top = Infinity;
    for (const part of this.parts) {
      for (const p of part.points) top = Math.min(top, p.y);
    }
    return top;
  }
}

function makePoint(world, x, y, pinned, radius, mass) {
  const p = new PhysicsPoint(x, y, pinned, radius, mass);
  world.addPoint(p);
  return p;
}

export function buildBeam(store, x0, y0, x1, y1, material) {
  const world = store.world;
  // Snap each end onto a nearby existing joint so beams that meet
  // actually connect into one structure instead of lying loose.
  const a = snapOrNew(world, x0, y0);
  const b = snapOrNew(world, x1, y1);
  if (a === b) return null;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 18) return null;
  const stiff = material === 'steel';
  a.radius = Math.max(a.radius, 5);
  b.radius = Math.max(b.radius, 5);
  if (!stiff) { a.mass = Math.max(a.mass, 1); b.mass = Math.max(b.mass, 1); }
  const stick = new PhysicsStick(a, b, material, stiff ? 1.25 : 1.6);
  world.addStick(stick);
  // A short cross-brace keeps long beams from folding like rope.
  let brace = null;
  let mid = null;
  if (len > 90) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    mid = makePoint(world, mx, my - 8, false, 3, 0.5);
    const s1 = new PhysicsStick(a, mid, material, stiff ? 1.3 : 1.7);
    const s2 = new PhysicsStick(mid, b, material, stiff ? 1.3 : 1.7);
    world.addStick(s1); world.addStick(s2);
    brace = [s1, s2];
  }
  const sticks = brace ? [stick, ...brace] : [stick];
  const points = mid ? [a, b, mid] : [a, b];
  return store.add(material === 'steel' ? 'steel' : 'beam', points, sticks,
    stiff ? 'Steel beam' : 'Wood beam');
}

// Reuse a live joint near (x, y) so connected beams share one point;
// otherwise create a fresh point there.
function snapOrNew(world, x, y) {
  let best = null, bestD = 26;
  for (const p of world.points) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) return best;
  return makePoint(world, x, y, false, 5, 1);
}

export function buildCrate(store, cx, cy, size) {
  const world = store.world;
  const h = size / 2;
  const corners = [
    makePoint(world, cx - h, cy - h, false, 5, 1.5),
    makePoint(world, cx + h, cy - h, false, 5, 1.5),
    makePoint(world, cx + h, cy + h, false, 5, 1.5),
    makePoint(world, cx - h, cy + h, false, 5, 1.5),
  ];
  const sticks = [];
  const link = (i, j) => {
    const s = new PhysicsStick(corners[i], corners[j], 'crate', 1.35);
    world.addStick(s); sticks.push(s);
  };
  link(0, 1); link(1, 2); link(2, 3); link(3, 0); link(0, 2); link(1, 3);
  return store.add('box', corners, sticks, 'Crate');
}

export function buildBall(store, x, y, radius) {
  const world = store.world;
  const ball = world.addBall(x, y, radius);
  return store.add('ball', [ball.point], [], 'Ball');
}

export function buildWheel(store, x, y, radius) {
  const world = store.world;
  const hub = makePoint(world, x, y, false, 5, 2);
  const rim = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    rim.push(makePoint(world, x + Math.cos(a) * radius, y + Math.sin(a) * radius, false, 4, 0.8));
  }
  const sticks = [];
  for (let i = 0; i < 6; i++) {
    const s = new PhysicsStick(hub, rim[i], 'wheel', 1.3);
    world.addStick(s); sticks.push(s);
    const edge = new PhysicsStick(rim[i], rim[(i + 1) % 6], 'wheel', 1.3);
    world.addStick(edge); sticks.push(edge);
  }
  return store.add('wheel', [hub, ...rim], sticks, 'Wheel');
}

export function buildRope(store, x0, y0, x1, y1) {
  const world = store.world;
  const start = snapOrNew(world, x0, y0);
  const end = snapOrNew(world, x1, y1);
  const len = Math.hypot(end.x - start.x, end.y - start.y);
  if (len < 24 || start === end) return null;
  const n = Math.max(2, Math.round(len / 22));
  const points = [start];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    points.push(makePoint(world, start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, false, 3, 0.4));
  }
  points.push(end);
  const sticks = [];
  for (let i = 0; i < n; i++) {
    const s = new PhysicsStick(points[i], points[i + 1], 'rope', 1.05);
    world.addStick(s); sticks.push(s);
  }
  return store.add('rope', points, sticks, 'Rope');
}

export function pinPoint(store, x, y) {
  const world = store.world;
  let best = null, bestD = 30;
  for (const p of world.points) {
    if (p.pinned) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!best) return false;
  best.pinned = true;
  best.px = best.x; best.py = best.y;
  return true;
}

export function explodeAt(store, x, y, radius, power) {
  const world = store.world;
  let broken = 0;
  for (const p of world.points) {
    if (p.pinned || p.dead) continue;
    const dx = p.x - x, dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const force = power * (1 - d / radius);
      p.px = p.x - (dx / d) * force;
      p.py = p.y - (dy / d) * force - force * 0.4;
    }
  }
  for (const s of world.sticks) {
    const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.6) { s.dead = true; broken++; }
  }
  return broken;
}

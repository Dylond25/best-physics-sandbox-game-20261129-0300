// Tumbleworks renderer: everything the player sees on the canvas.
// One job: paint sky, hills, ground, parts, particles and goal markers.
// The DOM toolbar and HUD (index.html) carry the text; the canvas draws
// the world, the strain flashes and the dust.
import { WORLD, PALETTE } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = []; // {x, y, vx, vy, life, size, color}
    // Camera for screenshot scenes: focus a world point and zoom in so
    // the build fills the frame. Live play stays at zoom 1.
    this.cam = { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1 };
    this.resize();
  }
  setCamera(focusX, focusY, zoom) {
    this.cam = { x: focusX, y: focusY, zoom };
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(640, Math.floor(r.width));
    this.canvas.height = Math.max(480, Math.floor(r.height));
    this.scaleX = this.canvas.width / WORLD.width;
    this.scaleY = this.canvas.height / WORLD.height;
  }
  toWorld(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (cx - r.left) / this.scaleX, y: (cy - r.top) / this.scaleY };
  }
  spawnDust(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 4,
        vy: -Math.random() * 3 - 0.5,
        life: 30 + Math.random() * 30,
        size: 2 + Math.random() * 4,
        color: color || '#cbb98f',
      });
    }
  }
  burst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 20 + Math.random() * 25,
        size: 2 + Math.random() * 5,
        color: color || '#ff9a3c',
      });
    }
  }
}

Renderer.prototype.drawScene = function drawScene(world, mode, drag, hover) {
  const ctx = this.ctx;
  const W = this.canvas.width, H = this.canvas.height;
  ctx.save();
  ctx.scale(this.scaleX, this.scaleY);
  if (this.cam.zoom !== 1) {
    ctx.translate(WORLD.width / 2, WORLD.height * 0.58);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);
  }
  this.drawSky(ctx);
  this.drawHills(ctx);
  this.drawGround(ctx, world);
  this.drawGoalMarkers(ctx, mode);
  this.drawSticks(ctx, world);
  this.drawBalls(ctx, world);
  this.drawParticles(ctx);
  this.drawDrag(ctx, drag, hover);
  ctx.restore();
  this.drawVignette(ctx, W, H);
};

Renderer.prototype.drawSky = function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sun with a soft halo.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(1080, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 168, 0.25)';
  ctx.beginPath(); ctx.arc(1080, 110, 70, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const [cx, cy, s] of [[220, 90, 1], [520, 140, 0.7], [820, 70, 1.2]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40 * s, cy + 6, 46 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

Renderer.prototype.drawHills = function drawHills(ctx) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(300, WORLD.groundY - 130, 640, WORLD.groundY - 40);
  ctx.quadraticCurveTo(980, WORLD.groundY - 120, 1280, WORLD.groundY - 30);
  ctx.lineTo(1280, WORLD.groundY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(420, WORLD.groundY - 60, 900, WORLD.groundY - 20);
  ctx.quadraticCurveTo(1120, WORLD.groundY - 50, 1280, WORLD.groundY);
  ctx.lineTo(1280, WORLD.groundY); ctx.closePath(); ctx.fill();
};

Renderer.prototype.drawGround = function drawGround(ctx, world) {
  const gy = WORLD.groundY;
  ctx.fillStyle = PALETTE.ground;
  if (world.gap) {
    ctx.fillRect(0, gy, world.gap.x0, WORLD.height - gy);
    ctx.fillRect(world.gap.x1, gy, WORLD.width - world.gap.x1, WORLD.height - gy);
    // Rocky cliff faces inside the gap.
    ctx.fillStyle = '#54371d';
    ctx.beginPath();
    ctx.moveTo(world.gap.x0, gy); ctx.lineTo(world.gap.x0 + 26, gy + 40);
    ctx.lineTo(world.gap.x0 + 8, gy + 100); ctx.lineTo(world.gap.x0, gy + 100);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(world.gap.x1, gy); ctx.lineTo(world.gap.x1 - 26, gy + 40);
    ctx.lineTo(world.gap.x1 - 8, gy + 100); ctx.lineTo(world.gap.x1, gy + 100);
    ctx.closePath(); ctx.fill();
    // Warning stripes on both cliff edges.
    ctx.fillStyle = '#ffd76a';
    for (const ex of [world.gap.x0 - 34, world.gap.x1 + 10]) {
      ctx.fillRect(ex, gy - 6, 24, 6);
    }
  } else {
    ctx.fillRect(0, gy, WORLD.width, WORLD.height - gy);
  }
  // Grassy top edge with tufts.
  ctx.fillStyle = PALETTE.groundTop;
  if (world.gap) {
    ctx.fillRect(0, gy - 6, world.gap.x0, 10);
    ctx.fillRect(world.gap.x1, gy - 6, WORLD.width - world.gap.x1, 10);
  } else {
    ctx.fillRect(0, gy - 6, WORLD.width, 10);
  }
  ctx.fillStyle = '#5d8a46';
  ctx.fillRect(0, gy - 8, WORLD.width, 4);
  // Pebbles and grain in the dirt.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 60; i++) {
    const px = (i * 197) % WORLD.width;
    const py = gy + 14 + ((i * 89) % 80);
    ctx.fillRect(px, py, 5, 3);
  }
};

Renderer.prototype.drawGoalMarkers = function drawGoalMarkers(ctx, mode) {
  if (mode === 'tower') {
    const lineY = WORLD.groundY - 300;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(60, lineY); ctx.lineTo(1220, lineY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('★ GOLD LINE — build past here! 9 m ★', 380, lineY - 12);
  }
  if (mode === 'launcher') {
    const fx = 1080;
    ctx.strokeStyle = '#d95f4b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, WORLD.groundY - 190); ctx.lineTo(fx, WORLD.groundY); ctx.stroke();
    ctx.fillStyle = '#d95f4b';
    ctx.beginPath();
    ctx.moveTo(fx, WORLD.groundY - 190);
    ctx.lineTo(fx + 64, WORLD.groundY - 168);
    ctx.lineTo(fx, WORLD.groundY - 146);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('TARGET FLAG', fx - 118, WORLD.groundY - 200);
  }
};

Renderer.prototype.drawSticks = function drawSticks(ctx, world) {
  for (const s of world.sticks) {
    if (s.dead) continue;
    const a = s.a, b = s.b;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    if (s.material === 'rope') {
      ctx.strokeStyle = PALETTE.rope;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      continue;
    }
    const thick = s.material === 'steel' ? 9 : s.material === 'crate' ? 7 : s.material === 'wheel' ? 5 : 11;
    const base = s.material === 'steel' ? PALETTE.steel
      : s.material === 'crate' ? PALETTE.crate
      : s.material === 'wheel' ? '#2f333d' : PALETTE.wood;
    const dark = s.material === 'steel' ? PALETTE.steelDark
      : s.material === 'crate' ? '#8a5f14'
      : s.material === 'wheel' ? '#1d2026' : PALETTE.woodDark;
    ctx.save();
    ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
    ctx.rotate(angle);
    ctx.fillStyle = base;
    ctx.fillRect(-len / 2, -thick / 2, len, thick);
    // Grain lines along the beam, and rivets on steel.
    ctx.fillStyle = dark;
    if (s.material === 'steel') {
      ctx.beginPath(); ctx.arc(-len / 2 + 7, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(len / 2 - 7, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (s.material === 'wood') {
      ctx.fillRect(-len / 2 + 4, -1, len - 8, 2);
    } else if (s.material === 'crate') {
      ctx.strokeStyle = dark; ctx.lineWidth = 2;
      ctx.strokeRect(-len / 2 + 1, -thick / 2 + 1, len - 2, thick - 2);
    }
    ctx.restore();
    // Strain: a beam near snapping flashes red-orange and cracks.
    if (s.strain > 0.25) {
      ctx.strokeStyle = `rgba(255, ${Math.floor(120 - 90 * s.strain)}, 40, ${0.35 + 0.6 * s.strain})`;
      ctx.lineWidth = 2 + 3 * s.strain;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Joint bolts.
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
};

Renderer.prototype.drawBalls = function drawBalls(ctx, world) {
  for (const ball of world.balls) {
    const p = ball.point;
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath(); ctx.arc(p.x, p.y, ball.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(p.x - ball.radius * 0.3, p.y - ball.radius * 0.35, ball.radius * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a2f22';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, ball.radius, 0, Math.PI * 2); ctx.stroke();
  }
  // Pinned anchors read as gold bolts.
  for (const p of world.points) {
    if (!p.pinned) continue;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5a10';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.stroke();
  }
};

Renderer.prototype.drawParticles = function drawParticles(ctx) {
  for (const pt of this.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 50);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  this.particles = this.particles.filter((pt) => {
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life -= 1;
    return pt.life > 0;
  });
};

Renderer.prototype.drawDrag = function drawDrag(ctx, drag, hover) {
  if (drag && drag.active) {
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(drag.x0, drag.y0); ctx.lineTo(drag.x1, drag.y1); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(drag.x0, drag.y0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(drag.x1, drag.y1, 6, 0, Math.PI * 2); ctx.fill();
    const len = Math.round(Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0));
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${len} px`, (drag.x0 + drag.x1) / 2 + 10, (drag.y0 + drag.y1) / 2 - 10);
  }
  if (hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hover.x, hover.y, 12, 0, Math.PI * 2); ctx.stroke();
  }
};

Renderer.prototype.drawVignette = function drawVignette(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
};

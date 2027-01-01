// particles.js — 飛び散る粒。光るものは重ねて明るくする。座標は地図の点
import { fill, line, glow, star, oval, sin, cos, min, max, PI, TAU } from './draw.js';

const GLOWING = new Set(['spark', 'twinkle', 'ember', 'mote']);
const rnd = (a, b) => a + Math.random() * (b - a);

/** kind: spark 火花 / twinkle 星 / ember 火の粉 / mote 光の玉 / dust 土ぼこり / smoke 煙 / steam 湯気 / shard かけら / chip 木っ端 / drop しずく / petal 花びら / ring 輪 */
export function emit(list, kind, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = o.angle != null ? o.angle + rnd(-(o.spread ?? 0.5), o.spread ?? 0.5) : rnd(0, TAU), v = rnd(0.3, 1) * (o.speed ?? 3);
    const soft = kind === 'smoke' || kind === 'steam' || kind === 'dust';
    list.push({
      kind, x: x + rnd(-1, 1) * (o.w ?? 4), y: y + rnd(-1, 1) * (o.h ?? 4), vx: cos(a) * v, vy: sin(a) * v - (o.lift ?? 0),
      g: o.gravity ?? (kind === 'shard' || kind === 'chip' || kind === 'drop' || kind === 'spark' ? 0.16 : kind === 'petal' ? 0.02 : soft || kind === 'ember' || kind === 'mote' ? -0.03 : 0),
      drag: o.drag ?? (soft ? 0.93 : 0.97), r: rnd(0.6, 1.4) * (o.size ?? 5), rot: rnd(0, TAU), spin: rnd(-0.2, 0.2),
      color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color || '#ffe9a0', t: -rnd(0, o.delay ?? 0), life: rnd(0.6, 1) * (o.life ?? 50),
    });
  }
}

export function stepParticles(list) {
  let n = 0;
  for (const p of list) {
    p.t++;
    if (p.t > 0) { p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.rot += p.spin; }
    if (p.t < p.life) list[n++] = p;
  }
  list.length = n;
}

export function drawParticles(g, list) {
  for (const p of list) {
    if (p.t <= 0) continue;
    const u = p.t / p.life, a = max(0, min(1, (1 - u) * 1.6));
    g.save();
    if (GLOWING.has(p.kind)) g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a;
    if (p.kind === 'spark' || p.kind === 'ember') { g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 2.6, p.y - p.vy * 2.6); line(g, p.color, p.r * 0.7 * (1 - u * 0.6)); glow(g, p.x, p.y, p.r * 2.4, p.color, 0.6 * a); }
    else if (p.kind === 'twinkle') { const s = p.r * 1.8 * sin(min(1, u * 1.15) * PI); if (s > 0.2) { star(g, p.x, p.y, s, 0.22, 4, p.rot * 0.2); fill(g, p.color); glow(g, p.x, p.y, s * 1.8, p.color, 0.5 * a); } }
    else if (p.kind === 'mote') { glow(g, p.x, p.y, p.r * 3, p.color, a); oval(g, p.x, p.y, p.r * 0.45); fill(g, '#fff'); }
    else if (p.kind === 'smoke' || p.kind === 'steam' || p.kind === 'dust') { g.globalAlpha = a * 0.5; const r = p.r * (1 + u * 2.4); oval(g, p.x, p.y, r, r * 0.8); fill(g, p.color); oval(g, p.x - r * 0.25, p.y - r * 0.25, r * 0.6, r * 0.5); fill(g, p.color); }
    else if (p.kind === 'shard' || p.kind === 'chip') {
      g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath();
      if (p.kind === 'chip') g.rect(-p.r * 1.4, -p.r * 0.45, p.r * 2.8, p.r * 0.9);
      else { g.moveTo(-p.r, p.r * 0.6); g.lineTo(0, -p.r * 1.2); g.lineTo(p.r * 0.9, p.r * 0.4); g.closePath(); }
      fill(g, p.color); line(g, 'rgba(30,16,30,0.7)', 1.2);
    } else if (p.kind === 'drop') { oval(g, p.x, p.y, p.r * 0.5, p.r * 0.8); fill(g, p.color); }
    else if (p.kind === 'petal') { g.translate(p.x + sin(p.t * 0.12 + p.rot) * 6, p.y); g.rotate(p.rot); oval(g, 0, 0, p.r, p.r * 0.55); fill(g, p.color); }
    else if (p.kind === 'ring') { g.beginPath(); g.ellipse(p.x, p.y, p.r * (1 + u * 12), p.r * (1 + u * 12) * 0.55, 0, 0, TAU); line(g, p.color, 5 * (1 - u) + 1); }
    g.restore();
  }
}

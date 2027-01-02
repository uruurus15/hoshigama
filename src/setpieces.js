// setpieces.js — 地図の名前に合う景色(置き物・地面の描き足し・空気)。
import { fill, line, grad, glow, oval, star, sin, cos, PI, TAU } from './draw.js';
import { hash, clump } from './ground.js';
import { AREAS } from './world.js';
import { emit } from './particles.js';
import { shaft, roof, arched, rocks } from './landmark.js';

const INK = '#2b1638';
const poly = (g, pts, col, edge = INK, w = 2.4) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const stroke = (g, pts, col, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); line(g, col, w); };
const dot = (g, x, y, rx, ry, col, edge = INK, w = 2) => { oval(g, x, y, rx, ry); fill(g, col); if (edge) line(g, edge, w); };
const side = (g, x, w, a, b) => grad(g, x - w, 0, x + w, 0, 0, a, 1, b);
const bright = (g, x, y, r, col, a) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, r, col, a); g.restore(); };
const steam = (g, x, y, f, n = 5, h = 70) => { for (let i = 0; i < n; i++) { const k = (f * 0.006 + i / n) % 1; glow(g, x + sin(f * 0.02 + i * 2) * 14 + (i - n / 2) * 9, y - k * h, 10 + k * 20, '#ffffff', 0.55 * sin(k * PI)); } };
const leaves = (g, x, y, r, col, deep) => { for (const [dx, dy, s] of [[-0.7, 0.2, 0.7], [0.7, 0.2, 0.7], [0, -0.45, 0.85], [-0.35, 0.35, 0.65], [0.35, 0.35, 0.65], [0, 0.05, 0.8]]) { oval(g, x + dx * r, y + dy * r, r * s); fill(g, grad(g, x - r, y - r, x + r, y + r, 0, col, 1, deep)); line(g, '#1c3428', 1.8); } for (let i = 0; i < 40; i++) { oval(g, x + (hash(i, r) - 0.5) * r * 2.1, y + (hash(r, i) - 0.5) * r * 1.4, 4, 2.2, i); fill(g, i % 2 ? 'rgba(255,255,220,0.28)' : 'rgba(10,40,20,0.22)'); } };
const trunk = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x - w * 1.9, y); g.quadraticCurveTo(x - w * 0.8, y - 8, x - w, y - h); g.lineTo(x + w, y - h); g.quadraticCurveTo(x + w * 0.8, y - 8, x + w * 1.9, y); g.quadraticCurveTo(x, y - 7, x - w * 1.9, y); fill(g, side(g, x, w, '#a07850', '#4a3020')); line(g, INK, 2.4); for (let i = -2; i <= 2; i++) stroke(g, [x + i * w * 0.34, y - 10, x + i * w * 0.3 + (i % 2) * 3, y - h + 6], 'rgba(40,20,10,0.5)', 1.8); };

/** 雲の段。手すりはない。(x, top) = 雲の上の端、そこから下へ3マス(144)で地上に着く。up = 地上から見上げた側 */
export function drawStairs(g, x, y, f, up) {
  const N = 7, top = up ? y - 140 : y - 34;
  if (up) { oval(g, x, y, 34, 8); fill(g, 'rgba(30,30,70,0.22)'); }
  for (let i = N - 1; i >= 0; i--) {
    const k = i / (N - 1), v = top + (N - 1 - i) * 0 + k * 138, bob = sin(f * 0.025 + i * 0.9) * 2.2;
    const w = up ? 34 - (1 - k) * 12 : 22 + (1 - k) * 12;
    g.save(); g.globalAlpha = up ? 0.55 + 0.45 * k : 1 - 0.6 * k;
    const blob = (dy, col) => { g.beginPath(); for (const [dx, r] of [[-0.62, 0.42], [0.62, 0.42], [-0.22, 0.52], [0.24, 0.5]]) { g.moveTo(x + dx * w + r * w, v + bob + dy); g.ellipse(x + dx * w, v + bob + dy, r * w, r * w * 0.28, 0, 0, TAU); } fill(g, col); };
    blob(5, '#7078c0'); blob(0, '#ffffff');
    oval(g, x - w * 0.18, v + bob - 3, w * 0.45, 3); fill(g, 'rgba(255,240,190,0.75)');
    g.restore();
  }
  bright(g, x, up ? top : y - 30, 40, '#fff6c0', 0.4);
  const ay = (up ? y - 170 : y - 70) + sin(f * 0.08) * 4;
  g.save(); g.translate(x, ay); if (!up) g.scale(1, -1); poly(g, [0, -12, 12, 2, 5, 2, 5, 11, -5, 11, -5, 2, -12, 2], '#ffe058', '#6a4408', 2); g.restore();
}

const PIECES = {
  oak(g, x, y) { trunk(g, x, y, 17, 60); leaves(g, x, y - 88, 44, '#a8c050', '#4a7a30'); for (const [dx, dy] of [[-30, -70], [8, -62], [34, -80], [-6, -100]]) { dot(g, x + dx, y + dy, 5, 7, '#d89040'); dot(g, x + dx, y + dy - 5, 6, 3.4, '#7a4a20'); } for (let i = 0; i < 9; i++) { const a = x - 50 + hash(i, 3) * 100, b = y + hash(3, i) * 10; dot(g, a, b, 3.6, 5, '#d89040', '#5a3010', 1.2); dot(g, a, b - 3.6, 4.2, 2.4, '#7a4a20', null); } },
  elder(g, x, y, f) { trunk(g, x, y, 28, 92); stroke(g, [x - 27, y - 46, x, y - 38, x + 27, y - 46], '#e8d8a0', 7); for (const dx of [-16, 2, 18]) poly(g, [x + dx - 4, y - 42, x + dx + 3, y - 40, x + dx - 2, y - 30, x + dx + 2, y - 22, x + dx - 6, y - 32, x + dx - 1, y - 33], '#ffffff', '#8a8a9a', 1); dot(g, x - 4, y - 66, 7, 10, '#241410'); leaves(g, x, y - 118, 54, '#5aa880', '#1c5048'); for (let i = 0; i < 6; i++) { const k = (f * 0.004 + i / 6) % 1; bright(g, x - 50 + i * 20, y - 30 - k * 60, 6, '#c8ffe0', 0.8 * sin(k * PI)); } },
  spring(g, x, y, f, fx) { rocks(g, x, y - 14, 30, '#b8c0b8', '#7ab45a'); rocks(g, x, y - 34, 16, '#a8b0b0', '#7ab45a'); poly(g, [x - 8, y - 44, x + 8, y - 44, x + 14, y - 6, x - 14, y - 6], grad(g, 0, y - 44, 0, y - 6, 0, '#6ac0ec', 1, '#e8fbff'), '#2a5a90', 2); for (let i = 0; i < 4; i++) { const k = (f * 0.03 + i / 4) % 1; stroke(g, [x - 8 + i * 5, y - 44 + k * 32, x - 8 + i * 5, y - 36 + k * 32], '#ffffff', 2); } dot(g, x, y + 2, 42, 12, '#6ac8e8', '#3a6a80', 3); for (let i = 0; i < 2; i++) { const u = (f * 0.012 + i / 2) % 1; g.beginPath(); g.ellipse(x, y, 10 + u * 28, 3 + u * 8, 0, 0, TAU); line(g, `rgba(255,255,255,${1 - u})`, 1.8); } if (!(f % 9)) emit(fx, 'drop', x + (Math.random() - 0.5) * 24, y - 4, 1, { speed: 1.6, lift: 1.6, color: '#eaffff', size: 3, life: 26 }); },
  adit(g, x, y, f) { rocks(g, x - 52, y - 20, 22, '#8a7e98', null); rocks(g, x + 52, y - 20, 22, '#8a7e98', null); poly(g, [x - 66, y - 4, x - 52, y - 78, x - 20, y - 98, x + 24, y - 96, x + 54, y - 76, x + 66, y - 4], grad(g, 0, y - 98, 0, y, 0, '#8a7890', 1, '#40344c')); poly(g, [x - 30, y, x - 30, y - 60, x - 16, y - 70, x + 16, y - 70, x + 30, y - 60, x + 30, y], '#120a1a'); for (const q of [-1, 1]) poly(g, [x + q * 30 - 6, y, x + q * 30 - 6, y - 66, x + q * 30 + 6, y - 66, x + q * 30 + 6, y], side(g, x + q * 30, 6, '#b88a58', '#6a4428')); poly(g, [x - 44, y - 62, x - 44, y - 76, x + 44, y - 76, x + 44, y - 62], '#a87848'); for (const d of [-14, 14]) stroke(g, [x + d * 0.6, y - 30, x + d, y + 8], '#b8b0c8', 3); for (let i = 0; i < 3; i++) stroke(g, [x - 16, y - 16 + i * 10, x + 16, y - 16 + i * 10], '#6a4a38', 4); stroke(g, [x + 40, y - 62, x + 40, y - 48], INK, 2); bright(g, x + 40, y - 42, 34, '#ffc850', 0.6 + sin(f * 0.07) * 0.15); dot(g, x + 40, y - 42, 7, 9, '#ffe890'); },
  collapse(g, x, y, f, fx) { for (const [dx, a] of [[-26, -0.7], [24, 0.55]]) { g.save(); g.translate(x + dx, y - 20); g.rotate(a); poly(g, [-6, -46, 6, -46, 6, 22, -6, 22], side(g, 0, 6, '#a87848', '#4a2c18')); g.restore(); } rocks(g, x, y - 8, 40, '#7a6068', null); rocks(g, x - 4, y - 28, 20, '#8a6a68', null); for (const [dx, dy, s] of [[-30, -10, 1], [8, -34, 1.3], [34, -6, 0.9]]) { const k = sin(f * 0.15 + dx) * 3; bright(g, x + dx, y + dy - 10, 34 * s, '#ff7820', 0.75); poly(g, [x + dx - 11 * s, y + dy, x + dx - 6 * s, y + dy - 18 * s, x + dx - 2, y + dy - 10 * s, x + dx + k, y + dy - 34 * s, x + dx + 6 * s, y + dy - 14 * s, x + dx + 11 * s, y + dy], grad(g, 0, y + dy - 34 * s, 0, y + dy, 0, '#ffe860', 1, '#f04818'), '#8a2000', 1.6); } if (!(f % 12)) emit(fx, 'ember', x, y - 36, 1, { speed: 0.8, lift: 1.6, color: '#ffb040', size: 3, life: 60 }); },
  crystal(g, x, y, f) { bright(g, x, y - 40, 74, '#70e8ff', 0.4 + sin(f * 0.04 + x) * 0.15); for (const [dx, h, w, t] of [[-34, 54, 12, -10], [30, 64, 13, 12], [-12, 100, 17, -3], [12, 76, 13, 6], [0, 42, 12, 0]]) { poly(g, [x + dx - w, y, x + dx + t - w, y - h * 0.72, x + dx + t * 1.4, y - h, x + dx + t + w, y - h * 0.7, x + dx + w, y], side(g, x + dx, w, '#e8ffff', '#3a7ac0'), '#1a3a6a', 2.2); stroke(g, [x + dx, y - 3, x + dx + t * 1.4, y - h + 4], 'rgba(255,255,255,0.75)', 1.6); } rocks(g, x, y, 34, '#7a7090', null); },
  tomb(g, x, y) { poly(g, [x - 68, y, x, y - 104, x + 68, y], grad(g, x - 50, 0, x + 50, 0, 0, '#f4dca0', 1, '#b0884c')); poly(g, [x, y - 104, x + 68, y, x + 16, y], 'rgba(90,60,20,0.3)', null); g.save(); g.beginPath(); g.moveTo(x - 68, y); g.lineTo(x, y - 104); g.lineTo(x + 68, y); g.clip(); for (let v = 12; v < 104; v += 13) { stroke(g, [x - 70, y - v, x + 70, y - v], 'rgba(110,76,30,0.5)', 1.6); for (let d = -60 + (v % 26); d < 60; d += 22) stroke(g, [x + d, y - v, x + d, y - v + 13], 'rgba(110,76,30,0.4)', 1.4); } g.restore(); poly(g, [x - 16, y, x - 13, y - 30, x + 13, y - 30, x + 16, y], '#2a1c10'); poly(g, [x - 20, y - 30, x - 17, y - 38, x + 17, y - 38, x + 20, y - 30], '#e8c880'); star(g, x, y - 58, 9, 0.5); fill(g, '#ffd35c'); line(g, '#7a4a08', 1.6); for (const q of [-1, 1]) { poly(g, [x + q * 56 - 6, y + 4, x + q * 56 - 4, y - 38, x + q * 56, y - 48, x + q * 56 + 4, y - 38, x + q * 56 + 6, y + 4], side(g, x + q * 56, 6, '#f0d498', '#a07c44')); } },
  fountain(g, x, y, f) { dot(g, x, y - 2, 56, 17, '#e8d0a0', '#7a5a30', 3); dot(g, x, y - 6, 46, 13, '#5ad8d8', '#2a7a80', 2); shaft(g, x, y - 8, y - 48, 9, 6, '#fff0c8', '#e0c088', '#a07c48', 8); dot(g, x, y - 50, 24, 8, '#e8d0a0', '#7a5a30', 2.4); dot(g, x, y - 53, 19, 5, '#7ae8e8', null); shaft(g, x, y - 54, y - 74, 5, 4, '#fff0c8', '#e0c088', '#a07c48', 7); bright(g, x, y - 82, 28, '#ffe890', 0.6); star(g, x, y - 82, 9, 0.5); fill(g, '#fff2a0'); line(g, '#8a5a10', 1.6); for (const q of [-1, 1]) for (const [sx, sy, r] of [[22, -52, 18], [6, -76, 10]]) { g.beginPath(); g.moveTo(x + q * sx, y + sy); g.quadraticCurveTo(x + q * (sx + r), y + sy, x + q * (sx + r * 1.2), y + sy + r * 2); line(g, 'rgba(160,240,255,0.9)', 3); g.setLineDash([4, 7]); g.lineDashOffset = -f; line(g, '#ffffff', 1.6); g.setLineDash([]); } },
  chime(g, x, y, f) { dot(g, x, y, 40, 11, 'rgba(255,255,255,0.75)', '#6a98b0'); for (const [dx, h, w] of [[-26, 48, 9], [26, 56, 9], [0, 88, 14]]) { poly(g, [x + dx - w, y - 2, x + dx - w * 0.8, y - h + 10, x + dx, y - h, x + dx + w * 0.8, y - h + 10, x + dx + w, y - 2], side(g, x + dx, w, '#f0f8ff', '#6a88b8'), '#2a4a70', 2.2); dot(g, x + dx, y - h * 0.6, 3.4, 3.4, '#ffe890', '#8a6410', 1.2); } for (let i = 0; i < 3; i++) { const u = (f * 0.008 + i / 3) % 1; g.beginPath(); g.arc(x, y - 54, 18 + u * 44, -2.6, -0.5); line(g, `rgba(90,150,220,${0.8 * (1 - u)})`, 2.6); } const b = (f * 0.01) % 1; stroke(g, [x + 22 + b * 8, y - 76 - b * 24, x + 22 + b * 8, y - 92 - b * 24, x + 30 + b * 8, y - 88 - b * 24], `rgba(70,90,180,${1 - b})`, 2.4); dot(g, x + 18 + b * 8, y - 76 - b * 24, 5, 3.6, `rgba(70,90,180,${1 - b})`, null); },
  greenhouse(g, x, y) {
    const glass = grad(g, x - 66, y - 110, x + 66, y, 0, '#f0ffff', 1, '#7ac0c8'), gold = '#a8802c';
    poly(g, [x - 66, y - 8, x - 66, y - 60, x + 66, y - 60, x + 66, y - 8], glass, gold, 3.4);
    for (let i = 0; i < 9; i++) { const a = x - 56 + i * 14, h = 14 + hash(i, 4) * 22; stroke(g, [a, y - 12, a, y - 12 - h], '#3f8a58', 3); for (const q of [-1, 1]) dot(g, a + q * 6, y - 16 - h * 0.6, 7, 3.6, '#5aaa68', null); dot(g, a, y - 14 - h, 6, 6, ['#ff7aa8', '#ffd35c', '#c080f0'][i % 3], '#7a3868', 1.2); }
    poly(g, [x - 74, y - 60, x - 36, y - 106, x + 36, y - 106, x + 74, y - 60], grad(g, x - 60, y - 106, x + 60, y - 60, 0, '#e0fcff', 1, '#5aa8c0'), gold, 3.4);
    for (let i = -2; i <= 2; i++) stroke(g, [x + i * 14, y - 104, x + i * 29, y - 62], gold, 2.4);
    for (const d of [-44, -22, 22, 44]) stroke(g, [x + d, y - 58, x + d, y - 9], gold, 2.6);
    stroke(g, [x - 66, y - 34, x - 22, y - 34], gold, 2); stroke(g, [x + 22, y - 34, x + 66, y - 34], gold, 2);
    stroke(g, [x - 56, y - 66, x - 32, y - 98], 'rgba(255,255,255,0.95)', 4); stroke(g, [x - 60, y - 18, x - 48, y - 52], 'rgba(255,255,255,0.8)', 3);
    poly(g, [x - 15, y - 8, x - 15, y - 44, x, y - 54, x + 15, y - 44, x + 15, y - 8], 'rgba(40,90,100,0.35)', gold, 3); stroke(g, [x, y - 52, x, y - 8], gold, 2);
    poly(g, [x - 72, y + 2, x - 72, y - 9, x + 72, y - 9, x + 72, y + 2], '#d8b8a0');
    stroke(g, [x - 36, y - 108, x + 36, y - 108], gold, 5); star(g, x, y - 119, 9, 0.5); fill(g, '#ffd35c'); line(g, '#7a4a08', 1.6);
  },
  den(g, x, y, f) { poly(g, [x - 70, y, x - 62, y - 52, x - 30, y - 88, x + 20, y - 92, x + 56, y - 60, x + 70, y], grad(g, 0, y - 92, 0, y, 0, '#a8b8cc', 1, '#54607c')); poly(g, [x - 62, y - 52, x - 30, y - 88, x + 20, y - 92, x + 56, y - 60, x + 30, y - 66, x + 6, y - 58, x - 18, y - 68, x - 40, y - 52], '#f8fcff', '#6a88a8', 1.8); g.beginPath(); g.moveTo(x - 38, y); g.bezierCurveTo(x - 36, y - 66, x + 36, y - 66, x + 38, y); g.closePath(); fill(g, '#140e20'); line(g, INK, 2.6); const blink = (f % 260) < 250; if (blink) for (const q of [-1, 1]) { bright(g, x + q * 10, y - 22, 12, '#ffb020', 0.8); dot(g, x + q * 10, y - 22, 4, 2.6, '#ffe060', null); } for (const [dx, a] of [[-50, 0.4], [46, -0.5], [58, 0.9]]) { g.save(); g.translate(x + dx, y + 2); g.rotate(a); stroke(g, [-11, 0, 11, 0], INK, 7); stroke(g, [-11, 0, 11, 0], '#f4ecd8', 4); for (const q of [-11, 11]) dot(g, q, 0, 4, 4, '#f4ecd8', INK, 1.2); g.restore(); } for (const dx of [-16, 14]) for (let i = 0; i < 4; i++) stroke(g, [x + dx + i * 4, y + 6, x + dx + i * 4 + 6, y + 14], 'rgba(60,90,140,0.55)', 2.6); },
  snowcave(g, x, y) { g.beginPath(); g.moveTo(x - 72, y); g.bezierCurveTo(x - 68, y - 72, x - 20, y - 96, x + 10, y - 90); g.bezierCurveTo(x + 52, y - 84, x + 72, y - 44, x + 74, y); g.closePath(); fill(g, grad(g, x - 50, y - 90, x + 50, y, 0, '#ffffff', 1, '#98b8dc')); line(g, '#4a6a98', 2.6); g.beginPath(); g.moveTo(x - 32, y); g.bezierCurveTo(x - 30, y - 62, x + 30, y - 62, x + 32, y); g.closePath(); fill(g, grad(g, 0, y - 48, 0, y, 0, '#101838', 1, '#3a5a90')); line(g, '#2a4a78', 2.4); for (let i = 0; i < 6; i++) { const a = x - 22 + i * 9, top = y - 44 + Math.abs(i - 2.5) * 5; poly(g, [a - 4, top, a, top + 13 + hash(i, 2) * 10, a + 4, top], '#dff4ff', '#4a80b0', 1.2); } bright(g, x, y - 12, 30, '#80c8ff', 0.4); },
  crater(g, x, y, f, fx, i) {
    if (i % 2) {
      // 間欠泉のように溶岩を噴き上げる岩の柱(もう一方の、竜の巣の火口と別の形)
      for (const [dx, h, w] of [[-46, 30, 13], [44, 42, 14], [-28, 52, 14], [26, 34, 13]]) { poly(g, [x + dx - w, y, x + dx - w, y - h, x + dx - w * 0.4, y - h - 7, x + dx + w * 0.5, y - h - 6, x + dx + w, y - h, x + dx + w, y], side(g, x + dx, w, '#6a5a6a', '#241c28')); stroke(g, [x + dx, y - h - 2, x + dx, y - 4], 'rgba(255,120,40,0.55)', 2); }
      dot(g, x, y - 8, 30, 10, grad(g, x - 26, 0, x + 26, 0, 0, '#ffe060', 1, '#f04810'), '#3a1010', 3);
      const u = (f % 150) / 150, h = u < 0.55 ? 40 + Math.sin(u / 0.55 * PI) * 92 : 26 + Math.sin(f * 0.2) * 6;
      bright(g, x, y - h * 0.7, 30 + h * 0.4, '#ff6820', 0.65);
      for (const [w, c] of [[17, '#e83808'], [10, '#ff8a18'], [4, '#ffe878']]) { g.beginPath(); g.moveTo(x - w, y - 8); g.quadraticCurveTo(x - w * 0.4, y - h * 0.6, x - w * 0.7 + Math.sin(f * 0.15) * 3, y - h); g.quadraticCurveTo(x, y - h - w * 1.3, x + w * 0.7 + Math.sin(f * 0.15) * 3, y - h); g.quadraticCurveTo(x + w * 0.4, y - h * 0.6, x + w, y - 8); g.closePath(); fill(g, c); }
      for (let k = 0; k < 6; k++) { const t = (f * 0.014 + k / 6) % 1, q = k % 2 ? 1 : -1; dot(g, x + q * (8 + t * 44), y - h + t * t * h * 0.95 - Math.sin(t * PI) * 24, 4 - t * 2, 4 - t * 2, '#ffb030', '#a02800', 1); }
      if (!(f % 8)) emit(fx, 'ember', x + (Math.random() - 0.5) * 24, y - h, 1, { speed: 1.4, lift: 2, color: '#ffb040', size: 4, life: 44 });
      return;
    }
    poly(g, [x - 74, y, x - 46, y - 62, x - 30, y - 74, x - 14, y - 66, x + 8, y - 78, x + 30, y - 68, x + 48, y - 60, x + 74, y], grad(g, 0, y - 78, 0, y, 0, '#8a5a50', 1, '#3a2028')); dot(g, x, y - 62, 34, 13, grad(g, x - 30, 0, x + 30, 0, 0, '#ffe060', 1, '#f04810'), '#3a1010', 3); bright(g, x, y - 76, 56, '#ff6820', 0.7 + sin(f * 0.06) * 0.15); for (const [a, b] of [[-14, -34], [22, -40]]) { stroke(g, [x + a, y - 56, x + a - 4, y - 30, x + b, y - 8], '#ff6810', 5); stroke(g, [x + a, y - 56, x + a - 4, y - 30, x + b, y - 8], '#ffd040', 2); } for (const [dx, s] of [[-58, 1], [56, -1]]) { stroke(g, [x + dx, y, x + dx - s * 6, y - 34, x + dx + s * 10, y - 52], '#e8dcc0', 7); stroke(g, [x + dx - s * 6, y - 34, x + dx - s * 14, y - 44], '#e8dcc0', 4); } if (!(f % 10)) emit(fx, 'ember', x + (Math.random() - 0.5) * 40, y - 66, 1, { speed: 1.2, lift: 2.4, color: '#ffb040', size: 4, life: 60 }); },
  hotspring(g, x, y, f) { dot(g, x, y - 12, 56, 22, '#8a7a7a', INK, 2.6); dot(g, x, y - 13, 45, 15, grad(g, x - 40, 0, x + 40, 0, 0, '#a8f4e8', 1, '#3aa8b0'), '#2a6070', 2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(g, x + cos(a) * 50, y - 12 + sin(a) * 19, 11 + hash(i, x) * 4, 8, sin(a) > 0 ? '#b0a098' : '#9a8a88', INK, 1.8); } for (let i = 0; i < 5; i++) { const k = (f * 0.02 + hash(i, 7)) % 1; g.beginPath(); g.arc(x - 30 + i * 15, y - 13 + (i % 2) * 5, k * 5, 0, TAU); line(g, `rgba(255,255,255,${1 - k})`, 1.4); } steam(g, x, y - 20, f + x, 6, 74); },
  books(g, x, y, f) { for (const dx of [-36, 36]) { poly(g, [x + dx - 32, y, x + dx - 32, y - 96, x + dx, y - 108, x + dx + 32, y - 96, x + dx + 32, y], side(g, x + dx, 32, '#9a6a48', '#4a2c30')); for (let row = 0; row < 4; row++) { const v = y - 24 - row * 21; let a = x + dx - 26; for (let i = 0; a < x + dx + 22; i++) { const w = 4 + hash(i, row + dx) * 5, h = 12 + hash(row, i) * 6; g.fillStyle = ['#d85a5a', '#5a8ad8', '#e8c050', '#5aa878', '#a878c8'][Math.floor(hash(i + dx, row) * 5)]; g.fillRect(a, v - h + 14, w, h); g.strokeStyle = '#241028'; g.lineWidth = 1; g.strokeRect(a, v - h + 14, w, h); a += w + 1; } stroke(g, [x + dx - 30, v + 16, x + dx + 30, v + 16], '#c89868', 4); } } for (let i = 0; i < 3; i++) { const a = f * 0.012 + i * TAU / 3, bx = x + cos(a) * 44, by = y - 112 + sin(a * 2) * 9; poly(g, [bx - 11, by - 4, bx, by, bx + 11, by - 4, bx + 11, by + 5, bx, by + 9, bx - 11, by + 5], '#f4ecd8', '#6a4a30', 1.4); bright(g, bx, by, 16, '#c8b0ff', 0.6); } },
  peak(g, x, y, f) { poly(g, [x - 70, y, x - 44, y - 44, x - 30, y - 38, x - 8, y - 112, x + 10, y - 82, x + 22, y - 98, x + 44, y - 40, x + 70, y], side(g, x, 60, '#a8a0d8', '#30285c')); stroke(g, [x - 8, y - 112, x - 6, y - 60, x - 20, y - 30], 'rgba(255,255,255,0.45)', 2.4); stroke(g, [x + 22, y - 98, x + 16, y - 56, x + 30, y - 20], 'rgba(15,8,40,0.5)', 2.4); bright(g, x - 8, y - 136, 44, '#ffe890', 0.6); g.save(); g.translate(x - 8, y - 136); g.rotate(f * 0.01); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.arc(0, 0, 22, 0, 1.5); line(g, '#1c1040', 7); line(g, '#a878ff', 2.6); } star(g, 0, 0, 10, 0.5); fill(g, '#fff2a0'); line(g, '#8a5a10', 1.6); g.restore(); },
  observatory(g, x, y, f) { shaft(g, x, y - 6, y - 70, 62, 54, '#e4e0f8', '#a09cc8', '#4a4478', 13); arched(g, x, y - 6, 13, 36, false); for (const q of [-1, 1]) arched(g, x + q * 34, y - 30, 7, 20, true); dot(g, x, y - 72, 62, 13, '#c8c0e8'); g.beginPath(); g.moveTo(x - 54, y - 74); g.bezierCurveTo(x - 52, y - 148, x + 52, y - 148, x + 54, y - 74); g.closePath(); fill(g, side(g, x, 54, '#b8d8e8', '#30507c')); line(g, INK, 2.6); for (const d of [-30, -10, 26]) { g.beginPath(); g.moveTo(x + d * 1.5, y - 76); g.quadraticCurveTo(x + d, y - 124, x + d * 0.3, y - 129); line(g, 'rgba(20,30,70,0.4)', 1.8); } poly(g, [x + 6, y - 128, x + 24, y - 122, x + 30, y - 84, x + 10, y - 80], '#120c28'); g.save(); g.translate(x + 16, y - 100); g.rotate(-0.7 + sin(f * 0.006) * 0.15); poly(g, [0, -8, 56, -11, 56, 11, 0, 8], grad(g, 0, -11, 0, 11, 0, '#ffe8a0', 1, '#a87820'), '#5a3a08', 2); poly(g, [52, -14, 64, -14, 64, 14, 52, 14], '#d8a840', '#5a3a08', 2); bright(g, 66, 0, 18, '#c8e8ff', 0.7); g.restore(); },
  market(g, x, y) { poly(g, [x - 62, y, x - 62, y - 76, x - 40, y - 84, x - 20, y - 70, x + 8, y - 88, x + 62, y - 80, x + 62, y], side(g, x, 62, '#f8dcc0', '#b87c68')); for (const dx of [-36, 36]) { poly(g, [x + dx - 13, y - 30, x + dx - 13, y - 54, x + dx, y - 64, x + dx + 13, y - 54, x + dx + 13, y - 30], '#4a2830'); } poly(g, [x - 13, y, x - 13, y - 34, x, y - 44, x + 13, y - 34, x + 13, y], '#3a1c24'); for (let i = 0; i < 8; i++) { const a = x - 64 + i * 16; poly(g, [a, y - 30, a + 16, y - 30, a + 18, y - 14, a + 10, y - 9, a + 2, y - 14], i % 2 ? '#e86a5a' : '#fff0d8', '#6a2c28', 1.6); } for (const dx of [-50, 42]) { dot(g, x + dx, y - 2, 10, 11, '#c87848'); dot(g, x + dx, y - 13, 7, 3, '#8a4828'); } },
  hollow(g, x, y, f) { trunk(g, x, y, 46, 108); for (const q of [-1, 1]) stroke(g, [x + q * 50, y - 12, x + q * 78, y - 2, x + q * 92, y + 8], '#6a4830', 9); g.beginPath(); g.moveTo(x - 24, y - 4); g.bezierCurveTo(x - 30, y - 86, x + 30, y - 86, x + 24, y - 4); g.closePath(); fill(g, '#0c1c14'); line(g, '#241008', 3); bright(g, x, y - 30, 40, '#80ffb0', 0.5 + sin(f * 0.03) * 0.2); leaves(g, x, y - 128, 48, '#5a9a58', '#1c4430'); },
  throne(g, x, y, f) { for (const [dx, r] of [[-50, 22], [50, 22], [-26, 28], [26, 28], [0, 32]]) dot(g, x + dx, y - 8, r, r * 0.62, '#ffffff', '#9aa0d0', 2); poly(g, [x - 30, y - 24, x - 34, y - 104, x - 16, y - 90, x, y - 128, x + 16, y - 90, x + 34, y - 104, x + 30, y - 24], side(g, x, 34, '#fff0b0', '#c89028'), '#6a4408', 2.6); poly(g, [x - 20, y - 30, x - 20, y - 82, x, y - 102, x + 20, y - 82, x + 20, y - 30], '#7a58c8', '#3a2070', 2); for (const q of [-1, 1]) { poly(g, [x + q * 26, y - 26, x + q * 26, y - 54, x + q * 44, y - 50, x + q * 42, y - 26], side(g, x + q * 34, 10, '#ffe89a', '#b88020'), '#6a4408', 2); dot(g, x + q * 38, y - 56, 7, 7, '#9ad8ff'); } poly(g, [x - 28, y - 28, x + 28, y - 28, x + 24, y - 16, x - 24, y - 16], '#a880e0', '#3a2070', 2); bright(g, x, y - 128, 34, '#fff6c0', 0.6 + sin(f * 0.04) * 0.2); star(g, x, y - 112, 9, 0.5); fill(g, '#ffffff'); line(g, '#8a5a10', 1.4); },
  hollowtree(g, x, y, f) {
    trunk(g, x, y, 34, 96);
    for (const q of [-1, 1]) stroke(g, [x + q * 40, y - 12, x + q * 62, y - 2, x + q * 74, y + 10], '#6a4830', 9);
    g.beginPath(); g.moveTo(x - 17, y - 2); g.bezierCurveTo(x - 20, y - 52, x + 20, y - 52, x + 17, y - 2); g.closePath(); fill(g, '#120a10'); line(g, '#241008', 3);
    bright(g, x, y - 20, 26, '#ffc8f0', 0.25 + sin(f * 0.03) * 0.15);
    leaves(g, x, y - 128, 58, '#6aa870', '#1c4834');
    const k = (f * 0.004) % 1; if (k < 0.6) { const u = k / 0.6; bright(g, x + sin(u * 9) * 30, y - 24 - u * 70, 10, '#ffd8f8', sin(u * PI)); star(g, x + sin(u * 9) * 30, y - 24 - u * 70, 4, 0.35, 4); fill(g, '#fff'); }
  },
  cavemouth(g, x, y, f) {
    // こけむした岩の小山に、ぽっかり口が開いている
    poly(g, [x - 78, y + 2, x - 70, y - 42, x - 48, y - 74, x - 20, y - 100, x + 18, y - 104, x + 50, y - 78, x + 72, y - 40, x + 78, y + 2], grad(g, x - 50, y - 100, x + 50, y, 0, '#a8a0b0', 1, '#4c4458'), INK, 2.8);
    poly(g, [x - 48, y - 74, x - 20, y - 100, x + 18, y - 104, x + 50, y - 78, x + 22, y - 84, x - 6, y - 78, x - 26, y - 86], '#7cb458', '#3c6430', 2);
    for (const [a, b, c, d] of [[-62, -34, -46, -20], [-46, -56, -38, -40], [58, -36, 46, -18], [40, -66, 48, -50], [-10, -92, 6, -80]]) stroke(g, [x + a, y + b, x + c, y + d], 'rgba(30,24,44,0.55)', 2.4);
    for (const [dx, r] of [[-62, 13], [60, 15], [-42, 8]]) dot(g, x + dx, y - 3, r, r * 0.7, '#8a8296', INK, 2);
    g.beginPath(); g.moveTo(x - 30, y + 2); g.bezierCurveTo(x - 34, y - 82, x + 34, y - 82, x + 30, y + 2); g.closePath(); fill(g, grad(g, 0, y - 66, 0, y, 0, '#000000', 1, '#15101e')); line(g, INK, 3);
    for (const [dx, h] of [[-18, 13], [-4, 9], [12, 15]]) poly(g, [x + dx - 5, y - 55, x + dx, y - 55 + h, x + dx + 5, y - 55], '#8a849a', INK, 1.4);
    if ((f % 240) < 22) for (const q of [-5, 5]) { bright(g, x + q, y - 28, 8, '#ff5a3a', 0.9); dot(g, x + q, y - 28, 2.4, 1.8, '#ffd0a0', null); }
  },
  shroomhouse(g, x, y, f, fx, i) {
    const [cap, deep] = [['#ff8ab0', '#b83868'], ['#b898f8', '#5838a8'], ['#80d8c8', '#28807a'], ['#ffc868', '#b06818']][i % 4], s = [1, 0.86, 1.08, 0.92][i % 4];
    g.save(); g.translate(x, y); g.scale(s, s);
    poly(g, [-28, 0, -23, -52, 23, -52, 28, 0], side(g, 0, 28, '#fff6e0', '#d0b090'));
    g.beginPath(); g.moveTo(-9, 0); g.lineTo(-9, -20); g.bezierCurveTo(-9, -34, 9, -34, 9, -20); g.lineTo(9, 0); g.closePath(); fill(g, '#8a5a40'); line(g, INK, 2);
    for (const q of [-17, 17]) { dot(g, q, -30, 6, 7, '#ffe890', INK, 1.6); bright(g, q, -30, 14, '#ffe070', 0.6); }
    g.beginPath(); g.moveTo(-58, -48); g.bezierCurveTo(-52, -118, 52, -118, 58, -48); g.quadraticCurveTo(0, -36, -58, -48); g.closePath(); fill(g, side(g, 0, 58, cap, deep)); line(g, INK, 2.6);
    for (const [dx, dy, r] of [[-30, -68, 9], [4, -88, 11], [30, -64, 8], [-6, -58, 5]]) dot(g, dx, dy, r, r * 0.7, 'rgba(255,255,255,0.88)', null);
    g.restore();
  },
  fairyring(g, x, y, f) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, px = x + cos(a) * 56, py = y - 14 + sin(a) * 22; stroke(g, [px, py, px, py - 9], '#f0e8d8', 4); dot(g, px, py - 10, 7, 4.5, i % 2 ? '#ff9ac8' : '#c0a0ff', INK, 1.4); }
    bright(g, x, y - 20, 70, '#ffd0f8', 0.3 + sin(f * 0.04) * 0.1);
    // 輪の中で踊る妖精
    for (let i = 0; i < 3; i++) {
      const a = f * 0.018 + i * TAU / 3, px = x + cos(a) * 34, py = y - 42 + sin(a) * 13 + sin(f * 0.08 + i) * 5, flap = 0.5 + Math.abs(sin(f * 0.3 + i)) * 0.5, col = ['#ffb0d8', '#b0e0ff', '#fff0a0'][i];
      bright(g, px, py, 18, col, 0.7);
      for (const q of [-1, 1]) { g.save(); g.translate(px, py - 4); g.scale(q * flap, 1); g.beginPath(); g.ellipse(9, -4, 9, 5, -0.5, 0, TAU); fill(g, 'rgba(255,255,255,0.82)'); line(g, '#8a80c0', 1); g.restore(); }
      poly(g, [px - 5, py + 10, px, py - 3, px + 5, py + 10], col, INK, 1.4); dot(g, px, py - 7, 5, 5, '#ffe0c8', INK, 1.4);
    }
  },
};

export function drawPiece(g, kind, x, y, f, fx, i = 0) { oval(g, x, y, 66, 11); fill(g, 'rgba(15,8,30,0.22)'); PIECES[kind](g, x, y, f, fx, i); }

// ---------- 地面の描き足し(地図に入るときに一度だけ) ----------
export function decorateSet(g, a, T, below) {
  if (a.look === 'skyway') return skyway(g, a, T, below);
  const m = a.map, H = m.length, W = m[0].length, at = (x, y) => m[y]?.[x] ?? '#';
  const each = (test, f) => { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (test(at(x, y), x, y)) f(x * T, y * T, x, y, hash(x, y), hash(y, x)); };
  const grass = c => c === ',', road = c => c === '.';
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (a.id === 'r1m1') each((c) => c === ',' || c === '.', (X, Y, x, y, h, k) => { // 苔むす小道: 道ぎわの苔と苔石
    const near = road(at(x, y)) || road(at(x, y + 1)) || road(at(x, y - 1)) || road(at(x + 1, y)) || road(at(x - 1, y));
    if (!near && h < 0.6) return;
    for (let i = 0; i < 4; i++) { const px = X + hash(i, x + y) * T, py = Y + hash(x, i + y) * T; oval(g, px, py, 7 + hash(i, x) * 9, 4 + hash(y, i) * 4); fill(g, i % 2 ? 'rgba(140,200,70,0.62)' : 'rgba(90,160,60,0.6)'); }
    if (near && k > 0.7) { dot(g, X + 24, Y + 26, 13, 9, '#8a9490', '#2a3c34', 1.8); dot(g, X + 22, Y + 21, 11, 5, '#8ac848', null); }
  });
  if (a.id === 'r2m1') each(c => c === '~', (X, Y, x, y, h) => { // 葦の浮島
    if (h < 0.86) return;
    dot(g, X + 24, Y + 28, 22, 12, '#7a9a48', '#3a5a28', 2);
    for (let i = 0; i < 9; i++) { const px = X + 8 + i * 4, top = Y + 2 + hash(i, x) * 14; stroke(g, [px, Y + 30, px + (hash(i, y) - 0.5) * 8, top], i % 2 ? '#4a7a30' : '#7aa848', 2.4); if (i % 3 === 0) dot(g, px, top, 2.6, 6, '#9a6a40', null); }
  });
  if (a.id === 'r2m2') { // 湖底へ続く桟橋: いちばん広い水面へ、沈んでいく板の道
    let best = null;
    for (let y = 2; y < H - 5; y++) for (let x = 2; x < W - 3; x++) { let n = 0; for (let v = 0; v < 5; v++) for (let u = 0; u < 2; u++) n += at(x + u, y + v) === '~'; const shore = ',.'.includes(at(x, y - 1)) && ',.'.includes(at(x + 1, y - 1)); let busy = false; for (let v = -3; v < 8; v++) for (let u = -3; u < 5; u++) busy ||= at(x + u, y + v) === 'L'; if (shore && !busy && (!best || n > best[2])) best = [x, y, n]; }
    const [bx, by] = best || [2, 2], X = bx * T + 12, w = 72;
    for (let i = -3; i < 22; i++) {
      const v = by * T + i * 12, k = Math.max(0, (i - 8) / 14), inset = k * 14;
      g.globalAlpha = 1 - k * 0.85; poly(g, [X + inset, v, X + w - inset, v, X + w - inset, v + 10, X + inset, v + 10], i % 2 ? '#c89860' : '#b88850', '#5a3818', 1.6);
      if (i % 5 === 0) for (const q of [inset - 2, w - inset + 2]) dot(g, X + q, v + 5, 5, 7, '#7a5030', '#3a2008', 1.6);
    }
    g.globalAlpha = 1;
  }
  if (a.id === 'r2m3') each(c => c === ',', (X, Y, x, y, h, k) => { // 貝がらの浜: 打ち上げられた貝とヒトデ
    if (![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].some(([u, v]) => at(x + u, y + v) === '~') || h < 0.3) return;
    const px = X + 10 + k * 28, py = Y + 14 + hash(x, y + 7) * 24;
    oval(g, px + 2, py + 3, 9, 4); fill(g, 'rgba(90,60,30,0.25)');
    if (h > 0.78) { star(g, px, py, 9, 0.44, 5, k * 6); fill(g, grad(g, px - 9, py - 9, px + 9, py + 9, 0, '#ffa878', 1, '#d8603c')); line(g, '#8a3018', 1.4); for (let i = 0; i < 5; i++) { oval(g, px + cos(i * TAU / 5 + k * 6) * 4, py + sin(i * TAU / 5 + k * 6) * 4, 1); fill(g, '#ffe0c8'); } }
    else if (h > 0.55) { g.beginPath(); g.moveTo(px - 10, py + 4); g.quadraticCurveTo(px - 2, py - 11, px + 12, py - 6); g.quadraticCurveTo(px + 4, py + 8, px - 10, py + 4); fill(g, grad(g, px - 10, py - 8, px + 10, py + 6, 0, '#fff4e0', 1, '#c89870')); line(g, '#80543c', 1.4); for (let i = 0; i < 4; i++) stroke(g, [px - 5 + i * 4, py - 3 - i * 0.8, px - 2 + i * 4, py + 4 - i * 2], 'rgba(130,84,60,0.8)', 1.1); }
    else { g.beginPath(); g.moveTo(px, py + 5); g.arc(px, py + 5, 10, PI * 1.12, PI * 1.88); g.closePath(); fill(g, grad(g, px - 10, py - 5, px + 10, py + 5, 0, '#ffe8e4', 1, '#e0909c')); line(g, '#90485c', 1.4); for (const d of [-5.5, -2, 2, 5.5]) stroke(g, [px, py + 4, px + d, py - 4], 'rgba(144,72,92,0.65)', 1); }
  });
  if (a.id === 'r0m1') { // 上の段ほど明るくして、石垣と石段を描く
    g.fillStyle = 'rgba(255,250,180,0.22)'; g.fillRect(0, 0, W * T, 6 * T + 12);
    g.fillStyle = 'rgba(40,70,20,0.16)'; g.fillRect(0, 13 * T + 12, W * T, H * T);
    for (const y of [6, 13]) for (let x = 1; x < W - 1; x++) {
      const X = x * T, Y = y * T, c = at(x, y);
      if (c === 'K') {
        g.fillStyle = 'rgba(20,30,10,0.38)'; g.fillRect(X, Y + 44, T, 13);
        g.fillStyle = grad(g, 0, Y + 6, 0, Y + 46, 0, '#c8bca8', 1, '#6a5c50'); g.fillRect(X, Y + 6, T, 40);
        for (let row = 0; row < 3; row++) for (let d = (row % 2) * -12; d < T; d += 24) { const a = Math.max(0, d), b = Math.min(T, d + 24); g.beginPath(); g.roundRect(X + a + 1, Y + 9 + row * 12, b - a - 2, 11, 4); fill(g, ['#d8ccb4', '#b8ac98', '#c8b8a0'][(x + row + (d > 0)) % 3]); line(g, '#5a4a3c', 1.4); }
        stroke(g, [X, Y + 46, X + T, Y + 46], '#3a2c20', 3);
        stroke(g, [X, Y + 5, X + T, Y + 5], '#5a8c34', 11); stroke(g, [X, Y + 2, X + T, Y + 2], '#c8ec7a', 4);
        for (let i = 0; i < 5; i++) { const a = X + 4 + i * 10; stroke(g, [a, Y + 6, a + (hash(i, x) - 0.5) * 5, Y + 14 + hash(x, i) * 9], '#5a8c34', 3); }
      } else if (c === '.' || c === ',') {
        if (c !== '.' && at(x - 1, y) === 'K' && at(x + 1, y) === 'K') g.fillStyle = '#d8c090';
        for (let i = 0; i < 4; i++) { const v = Y + 4 + i * 11; poly(g, [X + 1, v, X + T - 1, v, X + T - 1, v + 7, X + 1, v + 7], '#f0dcae', '#7a5c38', 1.4); g.fillStyle = '#a8845a'; g.fillRect(X + 2, v + 7, T - 4, 4); }
        for (const q of [1, T - 1]) if (at(x + (q > 1 ? 1 : -1), y) === 'K') { stroke(g, [X + q, Y, X + q, Y + 48], '#5a4a3c', 7); stroke(g, [X + q, Y, X + q, Y + 48], '#c8bca8', 4); }
      }
    }
  }
  if (a.id === 's7m0') {
    // 雲の上の道が落とす影(上の地図と同じ位置)
    const up = AREAS.s7m2.map;
    up.forEach((r, y) => [...r].forEach((c, x) => { if (c !== 'O') { oval(g, x * T + 30, y * T + 40, 34, 30); fill(g, 'rgba(60,70,130,0.09)'); } }));
  }

  if (a.id !== 'r0m1' && m.some(r => r.includes('K'))) { passes(g, a.steps || [], T); mesa(g, m, T, a.look || a.theme); }
  if (a.id === 'r5m3') each(grass, (X, Y, x, y, h) => { // 温室の裏庭: 花壇
    if (y % 2 || !(a.pieces || []).some(([px, py]) => Math.abs(px - x) <= 4 && y - py >= 1 && y - py <= 3)) return;
    poly(g, [X + 4, Y + 10, X + 44, Y + 10, X + 44, Y + 40, X + 4, Y + 40], '#8a6a50', '#e8dcc8', 3.4);
    for (let i = 0; i < 6; i++) { const px = X + 12 + (i % 3) * 12, py = Y + 19 + Math.floor(i / 3) * 13; dot(g, px, py + 3, 6, 3, '#4a9a58', null); dot(g, px, py, 4, 4, ['#ff7aa8', '#ffd35c', '#c080f0'][(x + i) % 3], '#6a3858', 1); }
  });
  if (a.id === 'r7m1') each(road, (X, Y, x, y) => { // 溶岩の橋道: 流れをまたぐ石橋
    if (at(x, y - 1) !== 'Z' && at(x, y + 1) !== 'Z') return;
    poly(g, [X - 5, Y + 2, X + T + 5, Y + 2, X + T + 5, Y + T - 2, X - 5, Y + T - 2], '#a89088', '#3a2028', 2.4);
    for (let i = 0; i < 3; i++) stroke(g, [X + 10 + i * 15, Y + 8, X + 10 + i * 15, Y + T - 8], 'rgba(60,30,30,0.55)', 1.8);
    for (const v of [2, T - 2]) { stroke(g, [X - 6, Y + v, X + T + 6, Y + v], '#3a2028', 9); stroke(g, [X - 6, Y + v, X + T + 6, Y + v], '#d8c0a8', 5); }
  });
  if (a.look === 'root') { // 根の回廊・大樹の空洞: 地面をはう太い根
    const n = a.id === 's6m0' ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const y0 = hash(i, 5) * H * T, dir = i % 2 ? 1 : -1, x0 = dir > 0 ? 0 : W * T, len = W * T * (0.25 + hash(i, 9) * 0.3);
      const pts = []; for (let k = 0; k <= 6; k++) pts.push([x0 + dir * len * k / 6, y0 + sin(k * 1.3 + i) * 34 + (hash(i, k) - 0.5) * 22]);
      for (const [col, extra] of [['#241408', 5], ['#7a5436', 0], ['#a87c52', -9]]) for (let k = 1; k < 6; k++) { const w = 24 * (1 - k / 7) + extra, up = extra < 0 ? 3 : 0, mid = j => [(pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2 - up]; if (w <= 1) continue; const p = k === 1 ? [pts[0][0], pts[0][1] - up] : mid(k - 1), q = mid(k); g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(pts[k][0], pts[k][1] - up, ...q); line(g, col, w); }
    }
  }
  g.restore();
}

// ---------- 地図ごとの空気 ----------
export function drawAir(g, id, camX, camY, cw, ch, f) {
  if (id === 'r1m2') for (let i = 0; i < 9; i++) glow(g, camX + ((i * 173 + f * (0.25 + (i % 3) * 0.1)) % (cw + 400)) - 200, camY + 90 + hash(i, 1) * (ch - 120), 130 + hash(1, i) * 90, '#e4f4ee', 0.42);
  if (id === 'r1m3') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = camX + 80 + i * cw / 5 + sin(f * 0.006 + i) * 26; g.beginPath(); g.moveTo(x, camY); g.lineTo(x + 46, camY); g.lineTo(x - 130, camY + ch); g.lineTo(x - 240, camY + ch); g.closePath(); fill(g, grad(g, 0, camY, 0, camY + ch, 0, `rgba(255,240,150,${0.2 + sin(f * 0.02 + i * 2) * 0.06})`, 1, 'rgba(255,240,150,0.02)')); } g.restore(); }
}

// 高台の色: rock = 岩肌(影・中・明)、top/lit = 天面、bush = 木の色、woods = 木の多さ
const MESA = {
  fairy: { rock: ['#5a4870', '#8a70a0', '#b89cc8'], top: '#5cb890', lit: '#80d4a8', bush: ['#e890c8', '#b898f0', '#68c8b0'], woods: 0.5, tuft: '#3a8a68', fleck: ['#ffd8f8', '#fff0a0'] },
  abyss: { rock: ['#1c1a2a', '#34304a', '#4c4866'], top: '#545070', lit: '#6a668a', bush: ['#3a3a58', '#484868', '#2e2e48'], woods: 0, tuft: '#34324a', fleck: ['#80a0ff', '#c0a0ff'] },
  meadow: { rock: ['#5a4450', '#8a7066', '#b09684'], top: '#6aa84c', lit: '#8cc460', bush: ['#4d9a4c', '#62ae50', '#3f8a48'], woods: 0.3, tuft: '#3f7a38', fleck: ['#fff0a0', '#ffd0e4'] },
  hill: { top: '#86b44a', lit: '#a8cc60', bush: ['#5f9f42', '#d9a23c', '#78b34c'] },
  forest: { rock: ['#2c3c38', '#4c5e54', '#6c8070'], top: '#2f6a50', lit: '#408060', bush: ['#1f5c4c', '#2b7056', '#17493f'], woods: 0.55, tuft: '#1c4c38', fleck: ['#d0ffd8', '#c8a0e0'] },
  lake: { rock: ['#4a4c5c', '#727888', '#9aa2ac'], top: '#5aa468', lit: '#78c080', bush: ['#5aa86a', '#79bd78', '#3f8f60'] },
  mine: { rock: ['#2c2030', '#4e3c4a', '#746068'], top: '#8a7080', lit: '#a48a96', bush: ['#6a5a70', '#5a4a60', '#7a6a80'], woods: 0.06, tuft: '#8ad8f0', fleck: ['#a0f0ff', '#c8b0ff'] },
  desert: { rock: ['#7a4c30', '#aa7444', '#d4a260'], top: '#d8b068', lit: '#ecca86', bush: ['#6f9a4a', '#86ad56', '#5c863e'], woods: 0.08, tuft: '#9a7a40', fleck: ['#fff0c0', '#c88858'] },
  glass: { rock: ['#3a5a80', '#6a92b4', '#a8cce0'], top: '#8cc4c8', lit: '#b4e0e0', bush: ['#7ad0d8', '#a8b8f0', '#e0a8e0'], woods: 0.15, tuft: '#5a9ab0', fleck: ['#ffffff', '#c8e8ff'] },
  snow: { rock: ['#46547a', '#6c7ea4', '#98aac8'], top: '#dce8f4', lit: '#ffffff', bush: ['#3f6f68', '#4f8478', '#35605e'], woods: 0.2, tuft: '#90b0d0', fleck: ['#ffffff', '#c0dcff'] },
  volcano: { rock: ['#24141a', '#46282c', '#6a4240'], top: '#80524a', lit: '#9a6a58', bush: ['#3a2a2e', '#4a3438', '#2e2024'], woods: 0.05, tuft: '#ff7a20', fleck: ['#ff9a30', '#ffe060'] },
  tower: { rock: ['#1c1848', '#34306a', '#55508c'], top: '#6a64ac', lit: '#8480c4', bush: ['#2a2a60', '#3a3a78', '#4a4a90'], woods: 0.06, tuft: '#c8b0ff', fleck: ['#fff0a0', '#c8c0ff'] },
  stars: { rock: ['#28285c', '#46467e', '#6a6aa0'], top: '#48789c', lit: '#5a90b0', bush: ['#3f6a90', '#5080a0', '#6a5a9a'], tuft: '#a0d0ff', fleck: ['#fff4b0', '#c8e0ff'] },
  wreck: { rock: ['#4a4250', '#746a72', '#a09498'], top: '#d6bd86', lit: '#ecd9a4', bush: ['#4f9a58', '#68b068', '#3f8450'], woods: 0.1, tuft: '#7a9a50', fleck: ['#ffd8d0', '#fff8ec'] },
  fossil: { rock: ['#5a4434', '#8a6c52', '#b89876'], top: '#b49670', lit: '#ccb08a', woods: 0.04, tuft: '#8a7048', fleck: ['#fff4dc', '#e8dcc0'], bush: ['#8a9a5a', '#9aaa6a', '#7a8a4a'] },
  mirage: { rock: ['#7a4450', '#a86a6c', '#d09c90'], top: '#d8a08c', lit: '#ecbca4', woods: 0.06, tuft: '#b07068', fleck: ['#fff0e0', '#ffc8e0'], bush: ['#4f9a80', '#68b090', '#3f8470'] },
  bamboo: { rock: ['#34402c', '#586448', '#808c6a'], top: '#5a8a44', lit: '#74a456', bush: ['#7aa848', '#94bc54', '#689440'], woods: 0.4 },
  onsen: { rock: ['#5a4a50', '#847078', '#ac989c'], top: '#dce8f4', lit: '#ffffff', bush: ['#3f6f68', '#4f8478', '#35605e'], woods: 0.2, tuft: '#90b0d0', fleck: ['#ffffff', '#c0dcff'] },
  root: { rock: ['#241c14', '#43342a', '#665040'], top: '#3e5634', lit: '#52703e', bush: ['#3f7a4a', '#569056', '#2f6440'], woods: 0.35, tuft: '#80c070', fleck: ['#e0705a', '#c8a0e0'] },
};

/** 石段の抜け道 */
function passes(g, steps, T) {
  for (const [x, y] of steps) {
    const X = x * T, Y = y * T;
    for (let i = 0; i < 3; i++) { const v = Y + 5 + i * 15; poly(g, [X + 4, v, X + T - 4, v, X + T - 6, v + 8, X + 6, v + 8], 'rgba(235,220,190,0.88)', 'rgba(70,50,40,0.75)', 1.4); g.fillStyle = 'rgba(70,50,40,0.45)'; g.fillRect(X + 7, v + 8, T - 14, 4); }
  }
}

/** 曲がった高台: 'K' のマスをつないだ形に、南を向いた岩肌と、草木の茂る天面を描く */
function mesa(g, m, T, look) {
  const pal = { ...MESA.meadow, ...MESA[look] };
  const cells = [];
  m.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'K') cells.push([x, y]); }));
  const shape = (dx, dy, grow, col) => {
    g.beginPath();
    for (const [x, y] of cells) { const cx = (x + 0.5) * T + (hash(x, y) - 0.5) * 12 + dx, cy = (y + 0.5) * T + (hash(y, x) - 0.5) * 12 + dy, r = T * (0.58 + hash(x + 3, y) * 0.16) + grow;
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + hash(x, y + i) * 0.3, q = r * (0.88 + hash(x + i, y * 3) * 0.3); g[i ? 'lineTo' : 'moveTo'](cx + cos(a) * q, cy + sin(a) * q * 0.94); }
      g.closePath(); }
    fill(g, col);
  };
  const [lo, mid, hi] = pal.rock;
  shape(11, 24, 2, 'rgba(20,20,40,0.35)');                    // 落ちる影
  shape(0, 14, 3, '#2b1638'); shape(0, -16, 3, '#2b1638');
  for (let d = 14; d >= -12; d -= 2) shape(0, d, 0, d > 8 ? lo : d > -2 ? mid : hi);
  // 岩肌の割れ目(南を向いた面)
  for (const [x, y] of cells) if (m[y + 1]?.[x] !== 'K') for (let i = 0; i < 3; i++) {
    const px = x * T + 6 + i * 16 + hash(x + i, y) * 8, py = y * T + T - 2 + hash(y, x + i) * 6;
    stroke(g, [px, py, px + (hash(i, x) - 0.5) * 9, py + 11, px + (hash(x, i) - 0.5) * 7, py + 22], 'rgba(40,22,36,0.65)', 2.2);
    stroke(g, [px + 3, py + 1, px + 3 + (hash(i, x) - 0.5) * 9, py + 11], 'rgba(255,236,214,0.5)', 1.8);
  }
  shape(0, -18, 0, 'rgba(255,245,225,0.55)'); shape(0, -15, -1, pal.top); shape(-4, -20, -9, pal.lit);
  for (const [x, y] of cells) {
    const h = hash(x * 5, y * 3), cx = (x + 0.5) * T + (hash(y, x * 2) - 0.5) * 18, cy = (y + 0.5) * T - 18 + (hash(x * 2, y) - 0.5) * 16;
    if (h > 1 - pal.woods) { const s = 40 + hash(x, y * 7) * 22; oval(g, cx + 4, cy + 12, s * 0.38, s * 0.16); fill(g, 'rgba(20,50,40,0.3)'); g.drawImage(clump(pal.bush[Math.floor(hash(y, x) * 3)], x % 3), cx - s / 2, cy - s * 0.62, s, s); }
    else if (h > 0.5 - pal.woods / 2) { oval(g, cx + 3, cy + 8, 15, 6); fill(g, 'rgba(20,50,40,0.3)'); poly(g, [cx - 14, cy + 6, cx - 13, cy - 3, cx - 4, cy - 5, cx - 1, cy - 14, cx + 8, cy - 10, cx + 9, cy - 2, cx + 15, cy + 2, cx + 9, cy + 9, cx - 5, cy + 10], hi, '#4a3440', 1.8); poly(g, [cx - 4, cy - 5, cx - 1, cy - 14, cx + 8, cy - 10, cx + 2, cy - 4], 'rgba(255,250,235,0.5)', null); stroke(g, [cx - 4, cy - 5, cx + 2, cy - 4, cx + 1, cy + 9], 'rgba(70,45,55,0.55)', 1.4); }
    else if (h > 0.2) for (let i = 0; i < 5; i++) { const a = cx + (hash(i, x) - 0.5) * 30, b = cy + (hash(y, i) - 0.5) * 24; if (i < 3) stroke(g, [a - 4, b - 5, a, b + 2, a + 4, b - 6], pal.tuft, 2); else dot(g, a, b, 2.6, 2.6, pal.fleck[i % 2], null); }
  }
}

/** 雲の上: ふちにもこもこの雲、空には遠くの雲と、下にかすむ大地 */
function skyway(g, a, T, below) {
  const m = a.map, H = m.length, W = m[0].length, sky = (x, y) => (m[y]?.[x] ?? 'O') === 'O';
  // 足もとの空の下に、地上の地図がそのままかすんで見える
  if (below) {
    g.save(); g.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sky(x, y)) g.rect(x * T, y * T, T, T); g.clip();
    g.globalAlpha = 0.5; g.drawImage(below, 0, 0); g.globalAlpha = 0.5;
    AREAS.s7m0.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'T') { oval(g, x * T + 24, y * T + 20, 24, 22); fill(g, '#5a9a90'); } else if (c === '#') { oval(g, x * T + 24, y * T + 26, 22, 17); fill(g, '#8a8098'); } }));
    g.globalAlpha = 0.2; g.fillStyle = '#5a9ae8'; g.fillRect(0, 0, W * T, H * T); g.restore();
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sky(x, y)) {
    const h = hash(x, y), X = x * T, Y = y * T;
    if (h > 0.93 && sky(x - 1, y) && sky(x + 1, y) && sky(x, y - 1) && sky(x, y + 1)) for (const [dx, dy, r] of [[0, 0, 22], [22, 4, 15], [-20, 6, 13]]) { oval(g, X + 24 + dx, Y + 24 + dy, r, r * 0.45); fill(g, 'rgba(255,255,255,0.4)'); }
    else if (h < 0.1) { oval(g, X + 24, Y + 24, 26, 12, h * 9); fill(g, 'rgba(120,190,120,0.18)'); }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!sky(x, y)) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    if (!sky(x + dx, y + dy)) continue;
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3, px = (x + (dx ? (dx > 0 ? 1 : 0) : t)) * T, py = (y + (dy ? (dy > 0 ? 1 : 0) : t)) * T, r = 12 + hash(x * 3 + i, y + dx) * 7;
      oval(g, px, py + 7, r, r * 0.8); fill(g, '#aab4e4');
      oval(g, px, py, r, r * 0.8); fill(g, '#ffffff'); line(g, 'rgba(130,140,200,0.55)', 1.4);
    }
  }
}

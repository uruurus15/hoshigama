// landmark.js — 地方ごとの大きな目印
import { oval, fill, line, grad, glow, star, sin, cos, abs, min, max, PI, TAU } from './draw.js';

const poly = (g, pts, col, edge = '#2b1638', w = 2.5) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const dot = (g, x, y, r, col, edge = '#2b1638', w = 2.5) => { oval(g, x, y, r); fill(g, col); if (edge) line(g, edge, w); };
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** 積み石の塔の胴。下の半径 w0・上の半径 w1。左から光が当たり、石を一つずつ色を変えて積む */
export function shaft(g, x, y0, y1, w0, w1, light, mid, dark, rowH = 11) {
  const half = v => w0 + (w1 - w0) * (y0 - v) / (y0 - y1);
  const path = () => { g.beginPath(); g.moveTo(x - w0, y0); g.lineTo(x - w1, y1); g.quadraticCurveTo(x, y1 + w1 * 0.34, x + w1, y1); g.lineTo(x + w0, y0); g.quadraticCurveTo(x, y0 + w0 * 0.34, x - w0, y0); g.closePath(); };
  path(); fill(g, grad(g, x - w0, 0, x + w0, 0, 0, light, 0.45, mid, 1, dark));
  g.save(); path(); g.clip();
  for (let row = 0, v = y0; v > y1 - rowH; v -= rowH, row++) {
    const h = half(v), bow = h * 0.34, n = 5;
    for (let i = 0; i < n; i++) {
      const a0 = (i + (row % 2) * 0.5) / n * PI, a1 = a0 + PI / n, xa = x - cos(a0) * h, xb = x - cos(a1) * h, ya = v + sin(a0) * bow, yb = v + sin(a1) * bow, t = rnd(row + x, i);
      if (t > 0.62) { g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.lineTo(xb, yb - rowH); g.lineTo(xa, ya - rowH); g.closePath(); fill(g, t > 0.82 ? 'rgba(255,255,255,0.2)' : 'rgba(40,20,60,0.12)'); }
      g.beginPath(); g.moveTo(xa, ya); g.lineTo(xa, ya - rowH); line(g, 'rgba(43,22,56,0.34)', 1.1);
    }
    g.beginPath(); g.moveTo(x - h, v); g.quadraticCurveTo(x, v + bow * 2, x + h, v); line(g, 'rgba(43,22,56,0.42)', 1.2);
    g.beginPath(); g.moveTo(x - h, v + 1.4); g.quadraticCurveTo(x, v + bow * 2 + 1.4, x + h * 0.2, v + bow * 0.8 + 1.4); line(g, 'rgba(255,255,255,0.34)', 1);
  }
  g.restore(); path(); line(g, '#2b1638', 2.6);
  g.beginPath(); g.moveTo(x - w0 + 4, y0 - 4); g.lineTo(x - w1 + 4, y1 + 4); line(g, 'rgba(255,255,255,0.5)', 2.2);
}
/** 瓦をふいた円すい屋根 */
export function roof(g, x, y, w, h, col, deep) {
  const path = () => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.35, y - h * 0.35, x, y - h); g.quadraticCurveTo(x + w * 0.35, y - h * 0.35, x + w, y); g.quadraticCurveTo(x, y + w * 0.36, x - w, y); g.closePath(); };
  path(); fill(g, grad(g, x - w, 0, x + w, 0, 0, col, 1, deep));
  g.save(); path(); g.clip();
  for (let row = 0, v = y + 5; v > y - h + 6; v -= 8, row++) for (let sx = x - w + (row % 2) * 4.5; sx < x + w; sx += 9) { g.beginPath(); g.arc(sx, v - 3, 5, 0.1, PI - 0.1); line(g, 'rgba(30,14,44,0.4)', 1.3); g.beginPath(); g.arc(sx - 1, v - 5, 4, PI * 0.3, PI * 0.8); line(g, 'rgba(255,255,255,0.28)', 1); }
  g.restore(); path(); line(g, '#2b1638', 2.6);
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y - h - 12); line(g, '#2b1638', 3); dot(g, x, y - h - 13, 3.6, '#ffd35c', '#6a4408', 1.6);
}
/** 枠と桟のあるアーチ窓。lit なら中に灯 */
export function arched(g, x, y, w, h, lit) {
  const path = (a, b) => { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, y - b + a); g.arc(x, y - b + a, a, PI, TAU); g.lineTo(x + a, y); g.closePath(); };
  path(w + 3, h + 3); fill(g, '#d8d0e0'); line(g, '#2b1638', 1.8);
  path(w, h); fill(g, lit ? grad(g, x, y - h, x, y, 0, '#fffbe0', 1, '#ffb840') : grad(g, x, y - h, x, y, 0, '#a8d8f8', 1, '#385878')); line(g, '#4a2c1c', 1.6);
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.moveTo(x - w, y - h * 0.45); g.lineTo(x + w, y - h * 0.45); line(g, '#4a2c1c', 1.4);
  g.fillStyle = '#b0a4bc'; g.fillRect(x - w - 5, y, w * 2 + 10, 4); line(g, '#2b1638', 1.2); g.strokeRect(x - w - 5, y, w * 2 + 10, 4);
  if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - h / 2, w * 3.4, '#ffb840', 0.35); g.restore(); }
}
/** 手すりの付いた回廊 */
function balcony(g, x, y, w, col) {
  g.beginPath(); g.ellipse(x, y + 4, w, w * 0.28, 0, 0, TAU); fill(g, '#5a4a68'); line(g, '#2b1638', 2.2);
  g.beginPath(); g.ellipse(x, y, w, w * 0.28, 0, 0, TAU); fill(g, col); line(g, '#2b1638', 2.2);
  for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, px = x - cos(a) * (w - 3), py = y + sin(a) * w * 0.26; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 11); line(g, '#2b1638', 2.4); }
  g.beginPath(); g.ellipse(x, y - 11, w - 3, w * 0.25, 0, 0, PI); line(g, '#2b1638', 3.4); line(g, '#c8b890', 1.6);
}
/** 足もとの岩。苔や草をのせる */
export function rocks(g, x, y, w, col, moss) {
  for (let i = 0; i < 9; i++) {
    const t = i / 8, px = x - w + t * w * 2 + (rnd(i, x) - 0.5) * 12, r = 9 + rnd(x, i) * 10, py = y + (rnd(i, 3) - 0.3) * 9 + sin(t * PI) * 5;
    poly(g, [px - r, py, px - r * 0.7, py - r * 0.72, px - r * 0.05, py - r * 0.98, px + r * 0.72, py - r * 0.62, px + r, py], grad(g, px - r, py - r, px + r, py, 0, col, 1, '#4a4060'), '#2b1638', 1.8);
    g.beginPath(); g.moveTo(px - r * 0.6, py - r * 0.66); g.lineTo(px - r * 0.05, py - r * 0.9); line(g, 'rgba(255,255,255,0.55)', 1.8);
    if (moss && rnd(i, 9) > 0.45) { oval(g, px + r * 0.1, py - r * 0.86, r * 0.55, r * 0.22); fill(g, moss); }
  }
}
const ivy = (g, x, y, n, lean) => { for (let i = 0; i < n; i++) { const px = x + sin(i * 1.7) * 4 + i * lean, py = y - i * 6; oval(g, px, py, 4.6 - i * 0.15, 3, i); fill(g, i % 3 ? '#4f9a4a' : '#6ab45a'); line(g, '#2a5428', 0.9); } };

/** (x, y) は足もと。大きさは地図の3マスぶんほど */
export function drawLandmark(g, theme, x, y, f, i = 0) {
  oval(g, x, y - 4, 52, 13); fill(g, 'rgba(10,6,30,0.28)');
  if (theme === 'hill') {
    rocks(g, x, y, 36, '#c8beb0', '#7ab45a');
    shaft(g, x, y - 8, y - 108, 36, 23, '#fff8e8', '#ecd6ac', '#a8845c');
    for (const v of [44, 86]) { const h = 36 - 13 * (v - 8) / 100; g.beginPath(); g.moveTo(x - h, y - v); g.quadraticCurveTo(x, y - v + h * 0.6, x + h, y - v); line(g, '#2b1638', 7); line(g, '#9a6a3e', 4); }
    roof(g, x, y - 106, 31, 38, '#e07058', '#8a2c30');
    arched(g, x, y - 58, 7, 18, true); arched(g, x, y - 8, 10, 27, false);
    g.save(); g.beginPath(); g.moveTo(x - 10, y - 8); g.lineTo(x - 10, y - 25); g.arc(x, y - 25, 10, PI, TAU); g.lineTo(x + 10, y - 8); g.closePath(); fill(g, '#7a4a2e'); line(g, '#2b1638', 2); g.restore(); dot(g, x + 5, y - 19, 1.8, '#ffd35c', null);
    ivy(g, x - 30, y - 12, 8, 0.9);
    g.save(); g.translate(x, y - 104); g.rotate(f * 0.012);
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      poly(g, [-3, 0, -4, -78, 3, -78, 3, 0], '#9a6a3e', '#3a2210', 1.6);
      poly(g, [4, -20, 24, -23, 24, -76, 4, -76], grad(g, 4, 0, 24, 0, 0, '#fffdf4', 1, '#d8ccb0'), '#5a3a1c', 2);
      g.beginPath(); for (let v = -30; v > -74; v -= 9) { g.moveTo(4, v); g.lineTo(24, v - 1); } g.moveTo(14, -21.5); g.lineTo(14, -76); line(g, 'rgba(120,88,52,0.75)', 1.2);
    }
    g.restore(); dot(g, x, y - 104, 8, '#ffd35c', '#6a4408', 2); dot(g, x - 2, y - 106, 2.6, '#fff6c8', null);
  } else if (theme === 'forest') {
    poly(g, [x - 30, y, x - 14, y - 26, x - 16, y - 78, x + 16, y - 78, x + 14, y - 26, x + 30, y, x + 8, y - 8, x, y], '#6a4a34');
    for (const [dx, dy, r] of [[-40, -88, 30], [40, -90, 32], [-18, -118, 36], [22, -124, 34], [0, -92, 34]]) { dot(g, x + dx + sin(f * 0.02 + dy) * 1.5, y + dy, r, grad(g, 0, y + dy - r, 0, y + dy + r, 0, '#4fae7a', 1, '#1f5c4c'), '#123a30', 3); }
    oval(g, x, y - 36, 9, 13); fill(g, '#2a1a20'); glow(g, x, y - 36, 26, '#ffe58a', 0.6 + sin(f * 0.05) * 0.2); dot(g, x - 3, y - 38, 2, '#fff6b0', null); dot(g, x + 3, y - 38, 2, '#fff6b0', null);
    for (const [dx, s] of [[-36, 1], [34, 0.8]]) { poly(g, [x + dx - 4, y, x + dx - 3, y - 14 * s, x + dx + 3, y - 14 * s, x + dx + 4, y], '#f0e4d0'); g.beginPath(); g.ellipse(x + dx, y - 14 * s, 15 * s, 11 * s, 0, PI, TAU); g.closePath(); fill(g, '#e2604f'); line(g, '#6a2a20', 2); dot(g, x + dx - 4, y - 19 * s, 2.6 * s, '#fff', null); }
  } else if (theme === 'lake') {
    for (let i = 0; i < 2; i++) { const u = (f * 0.008 + i / 2) % 1; g.beginPath(); g.ellipse(x, y - 4, 56 + u * 24, 16 + u * 9, 0, 0, TAU); line(g, `rgba(255,255,255,${0.75 * (1 - u)})`, 2.2); }
    rocks(g, x, y - 4, 50, '#b8c0cc', '#6aa870');
    // 光の帯
    g.save(); g.globalCompositeOperation = 'lighter'; const a = f * 0.018;
    for (const d of [0, PI]) { const ex = x + cos(a + d) * 170, ey = y - 170 + sin(a + d) * 52; g.beginPath(); g.moveTo(x, y - 170); g.lineTo(ex, ey - 26); g.lineTo(ex, ey + 26); g.closePath(); fill(g, grad(g, x, y - 170, ex, ey, 0, 'rgba(255,240,160,0.4)', 1, 'rgba(255,240,160,0)')); }
    g.restore();
    shaft(g, x, y - 14, y - 152, 29, 19, '#ffffff', '#e4e8f0', '#8a98b8');
    // 青い帯
    for (const [lo, hi] of [[46, 66], [96, 116]]) { const h0 = 29 - 10 * (lo - 14) / 138, h1 = 29 - 10 * (hi - 14) / 138; g.beginPath(); g.moveTo(x - h0, y - lo); g.quadraticCurveTo(x, y - lo + h0 * 0.64, x + h0, y - lo); g.lineTo(x + h1, y - hi); g.quadraticCurveTo(x, y - hi + h1 * 0.64, x - h1, y - hi); g.closePath(); fill(g, grad(g, x - h0, 0, x + h0, 0, 0, '#6ab8e0', 0.45, '#3a88c0', 1, '#1c4878')); line(g, '#2b1638', 1.8); g.beginPath(); g.moveTo(x - h0 + 4, y - lo - 2); g.lineTo(x - h1 + 4, y - hi + 3); line(g, 'rgba(255,255,255,0.55)', 2); }
    arched(g, x, y - 12, 9, 24, false); g.beginPath(); g.moveTo(x - 9, y - 12); g.lineTo(x - 9, y - 27); g.arc(x, y - 27, 9, PI, TAU); g.lineTo(x + 9, y - 12); g.closePath(); fill(g, '#7a4a2e'); line(g, '#2b1638', 2);
    for (const [v, w] of [[14, 17], [9, 22]]) { g.fillStyle = '#c8c0cc'; g.fillRect(x - w, y - v, w * 2, 5); line(g, '#2b1638', 1.4); g.strokeRect(x - w, y - v, w * 2, 5); }
    arched(g, x - 2, y - 72, 5, 13, true); arched(g, x + 2, y - 124, 5, 12, true);
    balcony(g, x, y - 154, 30, '#b8c4d8');
    // 灯室
    poly(g, [x - 16, y - 156, x - 16, y - 184, x + 16, y - 184, x + 16, y - 156], grad(g, x, y - 184, x, y - 156, 0, '#fffef0', 1, '#ffd860'), '#2b1638', 2.4);
    g.beginPath(); for (const dx of [-8, 0, 8]) { g.moveTo(x + dx, y - 184); g.lineTo(x + dx, y - 156); } g.moveTo(x - 16, y - 170); g.lineTo(x + 16, y - 170); line(g, '#5a4a30', 1.6);
    roof(g, x, y - 184, 22, 24, '#4a86b8', '#1c3a68');
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 170, 70, '#fff3a0', 0.5 + sin(f * 0.04) * 0.2); g.restore();
  } else if (theme === 'mine') {
    poly(g, [x - 40, y, x - 28, y - 96, x - 18, y - 96, x - 24, y], '#8a5c36'); poly(g, [x + 40, y, x + 28, y - 96, x + 18, y - 96, x + 24, y], '#8a5c36');
    poly(g, [x - 40, y - 98, x + 40, y - 98, x + 40, y - 86, x - 40, y - 86], '#a8743f');
    dot(g, x, y - 92, 15, '#6a6a80'); g.save(); g.translate(x, y - 92); g.rotate(f * 0.02); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(0, 0); g.lineTo(cos(i * PI / 2) * 13, sin(i * PI / 2) * 13); } line(g, '#d8d8e8', 2.5); g.restore();
    const b = sin(f * 0.02) * 10; g.beginPath(); g.moveTo(x, y - 77); g.lineTo(x, y - 46 + b); line(g, '#3a2a20', 2); poly(g, [x - 17, y - 46 + b, x + 17, y - 46 + b, x + 12, y - 24 + b, x - 12, y - 24 + b], '#6a4a5a'); for (const dx of [-8, 2, 10]) { star(g, x + dx, y - 50 + b, 7, 0.45, 4); fill(g, '#8fe8ff'); }
  } else if (theme === 'desert') {
    for (const q of [-1, 1]) { poly(g, [x + q * 26, y, x + q * 24, y - 82, x + q * 46, y - 82, x + q * 48, y], grad(g, x + q * 24, 0, x + q * 48, 0, 0, '#f0d090', 1, '#c09050'), '#6a4a20'); g.beginPath(); for (let v = 20; v < 80; v += 20) { g.moveTo(x + q * 25, y - v); g.lineTo(x + q * 47, y - v); } line(g, 'rgba(90,60,20,0.5)', 1.5); }
    g.beginPath(); g.arc(x, y - 82, 48, PI, TAU); g.arc(x, y - 82, 24, TAU, PI, true); g.closePath(); fill(g, '#e0bc78'); line(g, '#6a4a20', 2.5);
    star(g, x, y - 118, 10, 0.5); fill(g, '#5fc8d0'); line(g, '#1a5a6a', 1.5); glow(g, x, y - 118, 24, '#7ff0ff', 0.5 + sin(f * 0.05) * 0.3);
  } else if (theme === 'glass' || theme === 'snow') {
    const [a, b, c] = theme === 'glass' ? ['#e8fbff', '#8fb8f0', '#c9a8ff'] : ['#ffffff', '#a8d8f0', '#c8eaff'];
    glow(g, x, y - 60, 80, c, 0.45 + sin(f * 0.03) * 0.15);
    for (const [dx, h, w] of [[-30, 70, 15], [30, 86, 16], [-10, 130, 21], [13, 102, 17]]) { poly(g, [x + dx - w, y, x + dx - w, y - h * 0.72, x + dx, y - h, x + dx + w, y - h * 0.72, x + dx + w, y], grad(g, x + dx - w, y - h, x + dx + w, y, 0, a, 1, b), '#4a6a9a'); g.beginPath(); g.moveTo(x + dx, y - h); g.lineTo(x + dx - w * 0.3, y - 4); line(g, 'rgba(255,255,255,0.7)', 2); }
    const k = (f * 0.012) % 1; star(g, x - 10, y - 130 + k * 70, 7 * sin(k * PI) + 0.1, 0.3, 4); fill(g, '#fff');
  } else if (theme === 'volcano' && i % 2) {
    // 低くて広い火口: 溶岩の池が煮え、両側へあふれて流れる(もう一方の、噴煙を上げる尖った山と別の形)
    poly(g, [x - 70, y, x - 56, y - 30, x - 40, y - 46, x + 42, y - 48, x + 60, y - 28, x + 72, y], grad(g, 0, y - 48, 0, y, 0, '#6a6470', 1, '#2c2832'), '#141018');
    oval(g, x + 1, y - 46, 43, 13); fill(g, '#2a1418'); line(g, '#141018', 3);
    oval(g, x + 1, y - 45, 36, 9.5); fill(g, grad(g, x - 34, 0, x + 34, 0, 0, '#ff9a20', 0.5, '#ffe060', 1, '#f05010'));
    for (let k = 0; k < 5; k++) { const u = (f * 0.012 + k / 5) % 1; oval(g, x - 24 + k * 12, y - 45 + (k % 2) * 4, 2 + u * 7, 1.4 + u * 4.5); line(g, `rgba(255,250,200,${1 - u})`, 1.8); }
    for (const [pts, w] of [[[x - 32, y - 42, x - 46, y - 26, x - 40, y - 14, x - 58, y], 9], [[x + 34, y - 42, x + 38, y - 24, x + 54, y - 12, x + 50, y], 7]]) { for (const [c, k] of [['#e84810', 1], ['#ffd040', 0.35]]) { g.beginPath(); g.moveTo(pts[0], pts[1]); g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); line(g, c, w * k); } }
    glow(g, x, y - 50, 62, '#ff7020', 0.55 + sin(f * 0.05) * 0.15);
  } else if (theme === 'volcano') {
    poly(g, [x - 56, y, x - 20, y - 92, x - 8, y - 84, x + 4, y - 96, x + 20, y - 90, x + 56, y], grad(g, 0, y - 96, 0, y, 0, '#8a4a48', 1, '#3a2030'), '#1a0c14');
    poly(g, [x - 20, y - 90, x - 8, y - 82, x + 4, y - 94, x + 20, y - 88, x + 12, y - 70, x + 16, y - 46, x + 6, y - 66, x - 4, y - 36, x - 6, y - 70], '#ff8a30', null);
    glow(g, x, y - 92, 40, '#ff7020', 0.7 + sin(f * 0.07) * 0.2);
    for (let i = 0; i < 4; i++) { const k = (f * 0.006 + i / 4) % 1; oval(g, x + sin(k * 6 + i) * 14 + k * 20, y - 100 - k * 60, 8 + k * 14); fill(g, `rgba(120,100,110,${0.6 * (1 - k)})`); }
  } else if (theme === 'tower') {
    rocks(g, x, y - 2, 40, '#a8a0d0', '#6a8ac8');
    for (const q of [-1, 1]) { shaft(g, x + q * 32, y - 8, y - 82, 12, 10, '#d8d0f8', '#9088c0', '#4a4078', 10); roof(g, x + q * 32, y - 82, 15, 34, '#7a68c8', '#2c2060'); arched(g, x + q * 32, y - 38, 3.6, 11, true); }
    shaft(g, x, y - 10, y - 156, 28, 20, '#e4defc', '#9c94cc', '#4a4078');
    for (const [dy, dx] of [[-44, -6], [-84, 6], [-120, -3]]) arched(g, x + dx, y + dy, 6, 19, true);
    arched(g, x, y - 10, 9, 25, false);
    balcony(g, x, y - 158, 29, '#b0a8dc');
    shaft(g, x, y - 160, y - 190, 16, 15, '#e4defc', '#9c94cc', '#4a4078', 10); arched(g, x, y - 166, 5, 16, true);
    roof(g, x, y - 190, 23, 46, '#6a58b8', '#24185a');
    for (const q of [-1, 1]) { const fl = sin(f * 0.06 + q) * 4; poly(g, [x + q * 25, y - 146, x + q * 37, y - 146, x + q * 37 + fl, y - 106, x + q * 31, y - 114, x + q * 25 + fl, y - 106], '#3a2a80', '#ffd35c', 1.6); star(g, x + q * 31 + fl / 3, y - 130, 4, 0.45); fill(g, '#ffe58a'); }
    g.save(); g.translate(x, y - 212); g.rotate(sin(f * 0.008) * 0.3); g.beginPath(); g.ellipse(0, 0, 36, 11, 0, 0, TAU); line(g, '#8a5a10', 4.5); line(g, '#ffd35c', 2.4); star(g, cos(f * 0.02) * 36, sin(f * 0.02) * 11, 7, 0.45); fill(g, '#fff6b0'); line(g, '#8a5a10', 1.2); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 238, 30, '#ffe58a', 0.55 + sin(f * 0.05) * 0.2); g.restore(); star(g, x, y - 238, 10, 0.5); fill(g, '#fff2a0'); line(g, '#8a5a10', 1.8);
  } else if (theme === 'stars') {
    glow(g, x, y - 70, 100, '#fff0a0', 0.4 + sin(f * 0.03) * 0.12);
    rocks(g, x, y, 42, '#b0a4d0', '#6a90b8');
    shaft(g, x, y - 10, y - 44, 24, 18, '#d8d0f0', '#9488b8', '#4a3a70', 9);
    g.save(); g.translate(x, y - 88); g.rotate(sin(f * 0.01) * 0.1);
    star(g, 0, 0, 48, 0.5, 5, -PI / 2); fill(g, grad(g, -30, -46, 30, 46, 0, '#fffce0', 1, '#e8981c')); line(g, '#7a4a08', 3);
    for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5, b = a + TAU / 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(a) * 48, sin(a) * 48); g.lineTo(cos(b) * 24, sin(b) * 24); g.closePath(); fill(g, 'rgba(255,255,255,0.35)'); g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(b) * 24, sin(b) * 24); line(g, 'rgba(122,74,8,0.5)', 1.2); }
    g.restore();
    for (let i = 0; i < 5; i++) { const k = (f * 0.007 + i / 5) % 1; star(g, x - 60 + i * 30 - k * 26, y - 160 + k * 100, 6 * sin(k * PI) + 0.1, 0.3, 4); fill(g, '#fff'); }
  } else if (theme === 'wreck') {
    poly(g, [x - 70, y - 40, x - 46, y, x + 44, y, x + 72, y - 54, x + 30, y - 40, x + 6, y - 46, x - 6, y - 32, x - 30, y - 40], grad(g, 0, y - 54, 0, y, 0, '#8a6244', 1, '#4a3024'));
    for (const v of [12, 25]) { g.beginPath(); g.moveTo(x - 52, y - v); g.lineTo(x + 52, y - v); line(g, '#2b1638', 1.6); }
    for (const dx of [-28, 4, 34]) dot(g, x + dx, y - 18, 5, '#203048');
    poly(g, [x - 8, y - 34, x + 18, y - 136, x + 25, y - 134, x + 2, y - 34], '#6a4a34');
    poly(g, [x + 17, y - 128, x - 34, y - 104, x - 20, y - 88, x - 30, y - 70, x + 4, y - 80], '#e8e0cc', '#6a5a48', 2);
  } else if (theme === 'fossil') {
    for (let i = 0; i < 5; i++) { const bx = x - 40 + i * 20, hh = 92 - abs(i - 2) * 16; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(bx, y - hh); g.quadraticCurveTo(bx + q * 30, y - hh * 0.7, bx + q * 16, y - 4); line(g, '#6a5238', 9); line(g, '#f4e8cc', 6); } }
    g.beginPath(); g.moveTo(x - 46, y - 62); g.quadraticCurveTo(x, y - 108, x + 46, y - 62); line(g, '#6a5238', 12); line(g, '#f4e8cc', 9);
    poly(g, [x + 40, y - 74, x + 76, y - 66, x + 82, y - 46, x + 66, y - 40, x + 60, y - 52, x + 40, y - 56], '#f4e8cc', '#6a5238', 2.5); dot(g, x + 62, y - 60, 6, '#3a2a1c', null);
  } else if (theme === 'mirage') {
    glow(g, x, y - 80, 90, '#ffd0e8', 0.45 + sin(f * 0.025) * 0.2);
    for (const [dx, h] of [[-44, 96], [-16, 60], [44, 80]]) { poly(g, [x + dx - 9, y, x + dx - 9, y - h, x + dx - 3, y - h - 7, x + dx + 9, y - h + 2, x + dx + 9, y], grad(g, x + dx - 9, 0, x + dx + 9, 0, 0, '#fff0e0', 1, '#c89888'), '#7a5048', 2); poly(g, [x + dx - 13, y, x + dx - 13, y - 8, x + dx + 13, y - 8, x + dx + 13, y], '#d8a890', '#7a5048', 2); }
    g.globalAlpha = 0.55 + sin(f * 0.02) * 0.2; poly(g, [x - 40, y - 108, x - 40, y - 140, x, y - 164, x + 40, y - 140, x + 40, y - 108, x + 20, y - 108, x + 20, y - 128, x, y - 140, x - 20, y - 128, x - 20, y - 108], '#ffe0f0', '#a86a9a', 2); g.globalAlpha = 1;
  } else if (theme === 'bamboo') {
    rocks(g, x, y, 48, '#c0c8b8', '#7ab45a');
    poly(g, [x - 48, y - 8, x - 48, y - 20, x + 48, y - 20, x + 48, y - 8], grad(g, 0, y - 20, 0, y - 8, 0, '#c89860', 1, '#7a4c28'), '#3a2210', 2);
    for (const q of [-1, 1]) for (const d of [20, 38]) { g.fillStyle = grad(g, x + q * d - 4, 0, x + q * d + 4, 0, 0, '#d8a870', 1, '#6a4424'); g.fillRect(x + q * d - 4, y - (d > 30 ? 74 : 70), 8, d > 30 ? 56 : 52); line(g, '#3a2210', 1.6); g.strokeRect(x + q * d - 4, y - (d > 30 ? 74 : 70), 8, d > 30 ? 56 : 52); }
    for (let dx = -38; dx <= 38; dx += 8) { g.beginPath(); g.moveTo(x + dx, y - 20); g.lineTo(x + dx, y - 34); line(g, '#6a4424', 2); } g.beginPath(); g.moveTo(x - 38, y - 34); g.lineTo(x + 38, y - 34); line(g, '#3a2210', 4);
    const path = () => { g.beginPath(); g.moveTo(x - 66, y - 66); g.quadraticCurveTo(x - 30, y - 74, x, y - 118); g.quadraticCurveTo(x + 30, y - 74, x + 66, y - 66); g.quadraticCurveTo(x, y - 78, x - 66, y - 66); g.closePath(); };
    path(); fill(g, grad(g, x - 60, 0, x + 60, 0, 0, '#7aa088', 1, '#2a4a40')); g.save(); path(); g.clip(); for (let dx = -60; dx <= 60; dx += 10) { g.beginPath(); g.moveTo(x, y - 118); g.quadraticCurveTo(x + dx * 0.7, y - 90, x + dx, y - 62); line(g, 'rgba(15,35,30,0.55)', 2); } g.restore(); path(); line(g, '#2b1638', 2.6);
    dot(g, x, y - 120, 4.5, '#ffd35c', '#6a4408', 1.6);
    const sw = sin(f * 0.03) * 2; g.beginPath(); g.moveTo(x, y - 76); g.lineTo(x + sw, y - 62); line(g, '#3a2210', 1.6); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + sw, y - 50, 44, '#fff3b0', 0.6); g.restore(); dot(g, x + sw, y - 50, 12, grad(g, 0, y - 62, 0, y - 38, 0, '#fffef0', 1, '#f0d878'), '#8a7020', 2);
  } else if (theme === 'onsen') {
    for (const [dx, dy, r] of [[-42, -8, 18], [-18, -2, 14], [18, -2, 15], [42, -9, 19], [0, -26, 16]]) dot(g, x + dx, y + dy, r, grad(g, 0, y + dy - r, 0, y + dy + r, 0, '#c8c0bc', 1, '#6a5a60'));
    oval(g, x, y - 16, 32, 13); fill(g, '#7fd8cc'); line(g, '#2a6a70', 2);
    for (const q of [-1, 1]) poly(g, [x + q * 30 - 4, y - 14, x + q * 28 - 3, y - 98, x + q * 28 + 3, y - 98, x + q * 30 + 4, y - 14], '#c84a38');
    poly(g, [x - 46, y - 104, x + 46, y - 104, x + 40, y - 92, x - 40, y - 92], '#c84a38'); poly(g, [x - 34, y - 84, x + 34, y - 84, x + 34, y - 76, x - 34, y - 76], '#c84a38');
    for (let i = 0; i < 4; i++) { const k = (f * 0.005 + i / 4) % 1; glow(g, x - 18 + i * 12 + sin(k * 6) * 8, y - 22 - k * 66, 12 + k * 16, '#ffffff', 0.7 * sin(k * PI)); }
  } else if (theme === 'root') {
    for (const q of [-1, 1]) for (const [a, h] of [[64, 46], [40, 72]]) { g.beginPath(); g.moveTo(x + q * 8, y - h); g.quadraticCurveTo(x + q * a, y - h, x + q * a, y); line(g, '#2b1638', 15); line(g, '#7a5438', 11); }
    poly(g, [x - 26, y, x - 17, y - 60, x - 22, y - 150, x + 22, y - 150, x + 17, y - 60, x + 26, y], grad(g, x - 26, 0, x + 26, 0, 0, '#a87a50', 1, '#5a3a28'));
    glow(g, x, y - 62, 44, '#a0ffc0', 0.7 + sin(f * 0.03) * 0.2); oval(g, x, y - 62, 11, 19); fill(g, '#d8ffe0'); line(g, '#2b1638', 2.5);
  } else if (theme === 'cloud') {
    for (const [i, c] of ['#ff9a9a', '#ffd080', '#fff0a0', '#a8e8a0', '#90c8f8', '#c0a0f0'].entries()) { g.beginPath(); g.arc(x, y - 20, 92 - i * 7, PI, TAU); g.globalAlpha = 0.75; line(g, c, 7); g.globalAlpha = 1; }
    for (const [dx, dy, r] of [[-52, -20, 22], [-22, -30, 28], [16, -32, 30], [50, -20, 23], [0, -14, 26]]) dot(g, x + dx + sin(f * 0.015 + dx) * 2, y + dy, r, '#ffffff', null);
    shaft(g, x, y - 34, y - 138, 23, 16, '#ffffff', '#e8e4f8', '#9a90c8', 10);
    for (const v of [62, 112]) { const h = 23 - 7 * (v - 34) / 104; g.beginPath(); g.moveTo(x - h, y - v); g.quadraticCurveTo(x, y - v + h * 0.64, x + h, y - v); line(g, '#8a6410', 5); line(g, '#ffd35c', 2.6); }
    arched(g, x, y - 38, 7, 20, false); arched(g, x, y - 80, 5.5, 17, true);
    balcony(g, x, y - 138, 24, '#d8d0f0');
    shaft(g, x, y - 140, y - 160, 12, 12, '#ffffff', '#e8e4f8', '#9a90c8', 9); arched(g, x, y - 142, 4, 13, true);
    roof(g, x, y - 160, 20, 38, '#7ab0ec', '#2c508c');
    for (const [dx, dy, r] of [[-30, -34, 16], [28, -36, 17], [2, -26, 18]]) dot(g, x + dx + sin(f * 0.015 + dx) * 2, y + dy, r, 'rgba(255,255,255,0.92)', null);
  } else { // 村の井戸
    poly(g, [x - 30, y - 4, x - 30, y - 34, x + 30, y - 34, x + 30, y - 4], '#b8b0c0'); g.beginPath(); for (let v = -30; v < 30; v += 15) { g.moveTo(x + v, y - 34); g.lineTo(x + v, y - 4); } g.moveTo(x - 30, y - 19); g.lineTo(x + 30, y - 19); line(g, 'rgba(70,60,90,0.6)', 1.5);
    for (const q of [-1, 1]) poly(g, [x + q * 26, y - 34, x + q * 26, y - 76, x + q * 20, y - 76, x + q * 20, y - 34], '#8a5c36');
    poly(g, [x - 40, y - 72, x, y - 104, x + 40, y - 72], '#4a6ac0');
    dot(g, x, y - 52, 8, '#a8743f'); g.beginPath(); g.moveTo(x, y - 74); g.lineTo(x, y - 60); line(g, '#4a3020', 2);
  }
}

/** 目印を置くマス。高い物・岩壁の固まりから、左右に離して2か所まで */
export function landmarkSpots(map) {
  // 灯台と沈んだ船は水の中に置く(world.js が 'L' を3マス並べてある)
  const wet = [];
  for (let y = 0; y < map.length; y++) { const x = map[y].indexOf('L'); if (x >= 0) wet.push([x + 1, y]); }
  if (wet.length) return wet;
  const H = map.length, W = map[0].length, solid = (x, y) => map[y]?.[x] === 'T' || map[y]?.[x] === '#';
  const cand = [];
  for (let y = 4; y < H - 1; y++) for (let x = 2; x < W - 2; x++) if (solid(x, y) && solid(x - 1, y) && solid(x + 1, y)) cand.push([x, y, solid(x, y - 1) ? 2 : 1]);
  cand.sort((a, b) => b[2] - a[2] || a[1] - b[1] || a[0] - b[0]);
  const out = [];
  for (const [x, y] of cand) if (out.every(([ox, oy]) => abs(ox - x) + abs(oy - y) > 12)) { out.push([x, y]); if (out.length === 2) break; }
  // 固まりがない地図は、上のふちに置く
  if (!out.length) out.push([Math.floor(W / 3), 2]);
  return out;
}

// landmark.js — 地方ごとの大きな目印
import { oval, fill, line, grad, glow, star, sin, cos, abs, min, max, PI, TAU } from './draw.js';

const poly = (g, pts, col, edge = '#2b1638', w = 2.5) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const dot = (g, x, y, r, col, edge = '#2b1638', w = 2.5) => { oval(g, x, y, r); fill(g, col); if (edge) line(g, edge, w); };

/** (x, y) は足もと。大きさは地図の3マスぶんほど */
export function drawLandmark(g, theme, x, y, f) {
  oval(g, x, y - 4, 52, 13); fill(g, 'rgba(10,6,30,0.28)');
  if (theme === 'hill') {
    poly(g, [x - 34, y, x - 20, y - 104, x + 20, y - 104, x + 34, y], grad(g, x - 34, 0, x + 34, 0, 0, '#fff3da', 1, '#d8bc90'));
    poly(g, [x - 27, y - 102, x, y - 132, x + 27, y - 102], '#c8574a');
    poly(g, [x - 9, y, x - 9, y - 24, x, y - 32, x + 9, y - 24, x + 9, y], '#7a4a2e');
    dot(g, x, y - 68, 7, '#8fd0f0');
    g.save(); g.translate(x, y - 104); g.rotate(f * 0.012);
    for (let i = 0; i < 4; i++) { g.rotate(PI / 2); poly(g, [-2, 0, -3, -58, 2, -58, 2, 0], '#8a5a34', '#4a2e18', 1.5); poly(g, [3, -16, 17, -18, 17, -56, 3, -56], '#fffaf0', '#8a6a4a', 2); g.beginPath(); for (let v = -24; v > -54; v -= 10) { g.moveTo(3, v); g.lineTo(17, v - 1); } line(g, '#b0906a', 1.2); }
    g.restore(); dot(g, x, y - 104, 6, '#ffd35c');
  } else if (theme === 'forest') {
    poly(g, [x - 30, y, x - 14, y - 26, x - 16, y - 78, x + 16, y - 78, x + 14, y - 26, x + 30, y, x + 8, y - 8, x, y], '#6a4a34');
    for (const [dx, dy, r] of [[-40, -88, 30], [40, -90, 32], [-18, -118, 36], [22, -124, 34], [0, -92, 34]]) { dot(g, x + dx + sin(f * 0.02 + dy) * 1.5, y + dy, r, grad(g, 0, y + dy - r, 0, y + dy + r, 0, '#4fae7a', 1, '#1f5c4c'), '#123a30', 3); }
    oval(g, x, y - 36, 9, 13); fill(g, '#2a1a20'); glow(g, x, y - 36, 26, '#ffe58a', 0.6 + sin(f * 0.05) * 0.2); dot(g, x - 3, y - 38, 2, '#fff6b0', null); dot(g, x + 3, y - 38, 2, '#fff6b0', null);
    for (const [dx, s] of [[-36, 1], [34, 0.8]]) { poly(g, [x + dx - 4, y, x + dx - 3, y - 14 * s, x + dx + 3, y - 14 * s, x + dx + 4, y], '#f0e4d0'); g.beginPath(); g.ellipse(x + dx, y - 14 * s, 15 * s, 11 * s, 0, PI, TAU); g.closePath(); fill(g, '#e2604f'); line(g, '#6a2a20', 2); dot(g, x + dx - 4, y - 19 * s, 2.6 * s, '#fff', null); }
  } else if (theme === 'lake') {
    poly(g, [x - 30, y, x - 26, y - 14, x + 26, y - 14, x + 30, y], '#8a98a8');
    poly(g, [x - 18, y - 14, x - 11, y - 100, x + 11, y - 100, x + 18, y - 14], grad(g, x - 18, 0, x + 18, 0, 0, '#ffffff', 1, '#b8c8d8'));
    for (const v of [36, 68]) poly(g, [x - 16 + v * 0.05, y - v, x - 15 + v * 0.05, y - v - 14, x + 15 - v * 0.05, y - v - 14, x + 16 - v * 0.05, y - v], '#4a8fc0', null);
    poly(g, [x - 14, y - 100, x - 14, y - 122, x + 14, y - 122, x + 14, y - 100], '#fff6b0');
    poly(g, [x - 19, y - 120, x, y - 142, x + 19, y - 120], '#3a6a9a');
    glow(g, x, y - 111, 56, '#fff3a0', 0.55 + sin(f * 0.04) * 0.3);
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
  } else if (theme === 'volcano') {
    poly(g, [x - 56, y, x - 20, y - 92, x - 8, y - 84, x + 4, y - 96, x + 20, y - 90, x + 56, y], grad(g, 0, y - 96, 0, y, 0, '#8a4a48', 1, '#3a2030'), '#1a0c14');
    poly(g, [x - 20, y - 90, x - 8, y - 82, x + 4, y - 94, x + 20, y - 88, x + 12, y - 70, x + 16, y - 46, x + 6, y - 66, x - 4, y - 36, x - 6, y - 70], '#ff8a30', null);
    glow(g, x, y - 92, 40, '#ff7020', 0.7 + sin(f * 0.07) * 0.2);
    for (let i = 0; i < 4; i++) { const k = (f * 0.006 + i / 4) % 1; oval(g, x + sin(k * 6 + i) * 14 + k * 20, y - 100 - k * 60, 8 + k * 14); fill(g, `rgba(120,100,110,${0.6 * (1 - k)})`); }
  } else if (theme === 'tower') {
    poly(g, [x - 30, y, x - 24, y - 112, x - 8, y - 100, x + 4, y - 128, x + 24, y - 108, x + 30, y], grad(g, x - 30, 0, x + 30, 0, 0, '#c8c0e8', 1, '#6a60a0'), '#2a2050');
    for (const [dx, dy] of [[-10, -78], [10, -56], [-6, -34]]) { poly(g, [x + dx - 5, y + dy + 8, x + dx - 5, y + dy - 4, x + dx, y + dy - 10, x + dx + 5, y + dy - 4, x + dx + 5, y + dy + 8], '#ffe58a'); }
    g.save(); g.translate(x, y - 150); g.rotate(sin(f * 0.008) * 0.3); oval(g, 0, 0, 34, 11); line(g, '#ffd35c', 2.5); star(g, cos(f * 0.02) * 34, sin(f * 0.02) * 11, 6, 0.45); fill(g, '#fff6b0'); star(g, 0, 0, 13, 0.5); fill(g, '#ffe58a'); line(g, '#8a5a10', 2); g.restore(); glow(g, x, y - 150, 40, '#ffe58a', 0.5);
  } else if (theme === 'stars') {
    glow(g, x, y - 60, 90, '#fff0a0', 0.55 + sin(f * 0.03) * 0.15);
    poly(g, [x - 46, y, x - 34, y - 28, x, y - 40, x + 36, y - 24, x + 46, y], grad(g, 0, y - 40, 0, y, 0, '#a89ac8', 1, '#5a4a78'));
    g.save(); g.translate(x, y - 70); g.rotate(sin(f * 0.01) * 0.12); star(g, 0, 0, 46, 0.52, 5, -PI / 2); fill(g, grad(g, 0, -46, 0, 46, 0, '#fffce0', 1, '#ffc84a')); line(g, '#8a5a18', 2.5); g.restore();
    for (let i = 0; i < 5; i++) { const k = (f * 0.007 + i / 5) % 1; star(g, x - 60 + i * 30 - k * 26, y - 150 + k * 90, 6 * sin(k * PI) + 0.1, 0.3, 4); fill(g, '#fff'); }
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
    glow(g, x + 30, y - 128, 60, '#fff8c0', 0.6); dot(g, x + 30, y - 128, 24, '#fff6c8', '#c8b868');
    for (const q of [-1, 1]) poly(g, [x + q * 34 - 3, y, x + q * 34 - 3, y - 62, x + q * 34 + 3, y - 62, x + q * 34 + 3, y], '#8a5c36');
    poly(g, [x - 42, y - 8, x - 42, y - 18, x + 42, y - 18, x + 42, y - 8], '#a87a48');
    poly(g, [x - 56, y - 58, x - 30, y - 80, x, y - 100, x + 30, y - 80, x + 56, y - 58, x + 30, y - 64, x - 30, y - 64], '#4a6a5a');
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
    poly(g, [x - 22, y - 46, x - 14, y - 112, x + 14, y - 112, x + 22, y - 46], grad(g, x - 22, 0, x + 22, 0, 0, '#fffaf0', 1, '#c8c0e0')); poly(g, [x - 22, y - 110, x, y - 142, x + 22, y - 110], '#6a9ad8'); dot(g, x, y - 84, 8, '#ffe58a');
  } else { // 村の井戸
    poly(g, [x - 30, y - 4, x - 30, y - 34, x + 30, y - 34, x + 30, y - 4], '#b8b0c0'); g.beginPath(); for (let v = -30; v < 30; v += 15) { g.moveTo(x + v, y - 34); g.lineTo(x + v, y - 4); } g.moveTo(x - 30, y - 19); g.lineTo(x + 30, y - 19); line(g, 'rgba(70,60,90,0.6)', 1.5);
    for (const q of [-1, 1]) poly(g, [x + q * 26, y - 34, x + q * 26, y - 76, x + q * 20, y - 76, x + q * 20, y - 34], '#8a5c36');
    poly(g, [x - 40, y - 72, x, y - 104, x + 40, y - 72], '#4a6ac0');
    dot(g, x, y - 52, 8, '#a8743f'); g.beginPath(); g.moveTo(x, y - 74); g.lineTo(x, y - 60); line(g, '#4a3020', 2);
  }
}

/** 目印を置くマス。高い物・岩壁の固まりから、左右に離して2か所まで */
export function landmarkSpots(map) {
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

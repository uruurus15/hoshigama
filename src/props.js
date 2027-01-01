// props.js — 地図の作り込み。地面に描き足す細かい物(一度だけ)と、壁ぎわに立つ地方ごとの物。
// 立つ物は壁のマス(T・#)の絵と入れかえるだけなので、通れる場所は変わらない。
import { fill, line, grad, glow, star, oval, sin, cos, max, PI, TAU } from './draw.js';
import { hash } from './ground.js';

const poly = (g, pts, col, edge = '#2b1638', w = 2) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const box = (g, x, y, w, h, col, r = 2, edge = '#2b1638') => { g.beginPath(); g.roundRect(x, y, w, h, r); fill(g, col); line(g, edge, 2); };
const dot = (g, x, y, rx, col, ry = rx, edge = '#2b1638') => { oval(g, x, y, rx, ry); fill(g, col); if (edge) line(g, edge, 1.8); };
const stroke = (g, pts, col, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); line(g, col, w); };

export function drawFlower(g, x, y, r, col, sway = 0) {
  stroke(g, [x, y + r * 1.8, x + sway, y], '#3f7a3a', 1.6);
  for (let k = 0; k < 5; k++) { oval(g, x + sway + cos(k * TAU / 5) * r * 0.75, y + sin(k * TAU / 5) * r * 0.6, r * 0.62, r * 0.52); fill(g, col); }
  oval(g, x + sway, y, r * 0.42); fill(g, '#ffb020');
}

// ---------- 立つ物。(x, y) は足もと ----------
const barrel = (g, x, y) => { box(g, x - 12, y - 28, 24, 28, '#a8703c', 7); for (const dy of [-21, -8]) stroke(g, [x - 12, y + dy, x + 12, y + dy], '#5a5a68', 3); dot(g, x, y - 28, 11, '#c89058', 4); };
const crate = (g, x, y) => { box(g, x - 14, y - 24, 28, 24, '#c08850'); stroke(g, [x - 12, y - 22, x + 12, y - 2], '#7a4c26', 3); stroke(g, [x + 12, y - 22, x - 12, y - 2], '#7a4c26', 3); };
const stump = (g, x, y) => { box(g, x - 13, y - 16, 26, 16, '#7a5234', 5); dot(g, x, y - 16, 13, '#dcb078', 6); g.beginPath(); g.ellipse(x, y - 16, 6, 2.6, 0, 0, TAU); line(g, '#9a7044', 1.4); };
const log = (g, x, y) => { box(g, x - 24, y - 17, 46, 16, '#7a5234', 8); dot(g, x + 21, y - 9, 6, '#dcb078', 8); for (const dx of [-14, 2]) dot(g, x + dx, y - 16, 5, '#6aa84a', 3, null); };
const mushroom = (g, x, y, cap = '#d85a50') => { box(g, x - 6, y - 22, 12, 22, '#f0e4d0', 4); g.beginPath(); g.ellipse(x, y - 22, 20, 15, 0, PI, TAU); g.closePath(); fill(g, cap); line(g, '#4a1c28', 2); for (const [dx, dy, r] of [[-9, -28, 3.4], [6, -32, 2.6], [11, -26, 2]]) dot(g, x + dx, y + dy, r, '#fff6e8', r, null); };
const pillar = (g, x, y, h, col) => { poly(g, [x - 10, y, x - 9, y - h, x - 3, y - h - 7, x + 1, y - h, x + 9, y - h - 4, x + 10, y], col); for (const k of [0.33, 0.66]) stroke(g, [x - 10, y - h * k, x + 10, y - h * k + 2], 'rgba(40,20,30,0.45)', 2); };

const STANDING = {
  hill: [
    (g, x, y) => { g.beginPath(); g.ellipse(x, y - 4, 22, 30, 0, PI, TAU); g.lineTo(x + 24, y); g.lineTo(x - 24, y); g.closePath(); fill(g, grad(g, x - 20, y - 30, x + 20, y, 0, '#ffe080', 1, '#c89028')); line(g, '#7a5410', 2); for (let i = -2; i <= 2; i++) stroke(g, [x + i * 7, y - 2, x + i * 5, y - 24], 'rgba(140,90,10,0.5)', 1.6); stroke(g, [x - 20, y - 14, x + 20, y - 14], '#a05a20', 3); },
    (g, x, y) => { stroke(g, [x, y, x, y - 44], '#8a5c36', 5); stroke(g, [x - 18, y - 32, x + 18, y - 32], '#8a5c36', 4); poly(g, [x - 10, y - 32, x + 10, y - 32, x + 7, y - 14, x - 7, y - 14], '#5a8ac8'); dot(g, x, y - 42, 8, '#f0d8a8'); poly(g, [x - 15, y - 46, x + 15, y - 46, x, y - 60], '#c89048'); },
    barrel,
    (g, x, y) => { for (const dx of [-18, 0, 18]) box(g, x + dx - 3, y - 24, 6, 24, '#c89860'); for (const dy of [-19, -9]) box(g, x - 24, y + dy, 48, 5, '#d8a870'); },
  ],
  forest: [log, stump, (g, x, y) => mushroom(g, x, y), (g, x, y, f) => { mushroom(g, x, y, '#7a6ad8'); glow(g, x, y - 26, 30, '#c0b0ff', 0.6 + sin(f * 0.04 + x) * 0.2); }],
  lake: [
    (g, x, y) => { poly(g, [x - 24, y - 14, x + 24, y - 16, x + 15, y - 1, x - 16, y], '#b07844'); stroke(g, [x - 18, y - 11, x + 19, y - 12], '#6a4020', 3); stroke(g, [x - 2, y - 12, x + 20, y - 36], '#8a5c36', 4); },
    (g, x, y, f) => { box(g, x - 3, y - 46, 6, 46, '#6a4a34'); box(g, x - 8, y - 56, 16, 14, '#ffe9a0', 4); glow(g, x, y - 49, 26, '#ffd870', 0.45 + sin(f * 0.05 + x) * 0.15); },
    barrel,
    (g, x, y, f) => { for (let i = 0; i < 6; i++) { const s = sin(f * 0.02 + i) * 2; stroke(g, [x - 14 + i * 6, y, x - 16 + i * 6.4 + s, y - 30 - (i % 3) * 8], i % 2 ? '#3f8048' : '#6aaa5a', 2.6); if (i % 2) dot(g, x - 16 + i * 6.4 + s, y - 34 - (i % 3) * 8, 3, '#9a6a40', 8); } },
  ],
  mine: [
    (g, x, y) => { poly(g, [x - 22, y - 26, x + 22, y - 26, x + 16, y - 7, x - 16, y - 7], '#6a6a7a'); for (const dx of [-10, 10]) dot(g, x + dx, y - 5, 6, '#3a3a48'); for (const [dx, r] of [[-11, 8], [2, 10], [13, 7]]) poly(g, [x + dx - r, y - 26, x + dx, y - 26 - r * 1.3, x + dx + r, y - 26], '#8ad0e8'); },
    (g, x, y) => { for (const dx of [-19, 19]) box(g, x + dx - 5, y - 52, 10, 52, '#8a5c36'); box(g, x - 28, y - 60, 56, 11, '#a87444'); stroke(g, [x - 19, y - 40, x - 8, y - 50], '#6a4426', 4); },
    (g, x, y, f) => { for (const [dx, h, w] of [[-9, 34, 8], [6, 48, 10], [17, 24, 6]]) poly(g, [x + dx - w, y, x + dx - w * 0.6, y - h * 0.75, x + dx, y - h, x + dx + w * 0.7, y - h * 0.7, x + dx + w, y], grad(g, x + dx - w, y - h, x + dx + w, y, 0, '#e0faff', 1, '#4a90c0'), '#1a3a5a'); glow(g, x, y - 24, 34, '#7fe0ff', 0.45 + sin(f * 0.05 + x) * 0.2); },
    crate,
  ],
  desert: [
    (g, x, y) => { pillar(g, x - 8, y, 40, '#e0c088'); box(g, x + 4, y - 11, 22, 11, '#c8a870', 3); },
    (g, x, y) => { box(g, x - 7, y - 44, 14, 44, '#5a9a58', 7); for (const [d, h] of [[-1, 24], [1, 32]]) { stroke(g, [x + d * 6, y - h, x + d * 17, y - h, x + d * 17, y - h - 14], '#2b1638', 10); stroke(g, [x + d * 6, y - h, x + d * 17, y - h, x + d * 17, y - h - 14], '#5a9a58', 7); } dot(g, x, y - 45, 4, '#ff8aa8'); },
    (g, x, y) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 12 + i * 9, y - 2, 16 - i * 2, PI * 1.05, PI * 1.75); line(g, '#6a5040', 6); line(g, '#f4e8cc', 3.4); } dot(g, x - 20, y - 8, 9, '#f4e8cc', 8); dot(g, x - 23, y - 10, 2.4, '#3a2a20', 2.4, null); },
    (g, x, y) => { g.beginPath(); g.ellipse(x, y - 14, 13, 14, 0, 0, TAU); fill(g, '#c87848'); line(g, '#5a2c14', 2); box(g, x - 7, y - 33, 14, 8, '#d89060'); stroke(g, [x - 12, y - 14, x + 12, y - 14], '#ffd890', 3); },
  ],
  glass: [
    (g, x, y, f) => { stroke(g, [x, y, x, y - 28], '#5ab0a0', 4); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.save(); g.translate(x + cos(a) * 10, y - 36 + sin(a) * 9); g.rotate(a); oval(g, 0, 0, 10, 5); fill(g, 'rgba(210,245,255,0.85)'); line(g, '#4a88b8', 1.6); g.restore(); } dot(g, x, y - 36, 5, '#ffe58a'); glow(g, x, y - 36, 26, '#c8f0ff', 0.4 + sin(f * 0.05 + y) * 0.2); },
    (g, x, y) => { box(g, x - 13, y - 14, 26, 14, '#b8d0e0'); poly(g, [x - 8, y - 14, x - 5, y - 40, x + 5, y - 40, x + 8, y - 14], '#e8f4fc', '#4a6a8a'); dot(g, x, y - 47, 8, '#e8f4fc', 8, '#4a6a8a'); stroke(g, [x - 5, y - 34, x - 17, y - 24], '#c8e0f0', 4); },
    (g, x, y) => pillar(g, x, y, 44, '#c8e8f4'),
  ],
  snow: [
    (g, x, y) => { dot(g, x, y - 13, 16, '#f4faff', 14, '#5a7aa0'); dot(g, x, y - 35, 11, '#f4faff', 10, '#5a7aa0'); for (const dx of [-4, 4]) dot(g, x + dx, y - 38, 1.8, '#2b1638', 1.8, null); poly(g, [x, y - 34, x + 10, y - 32, x, y - 31], '#ff9030', null); box(g, x - 10, y - 27, 20, 5, '#d84a4a'); },
    (g, x, y) => { stump(g, x, y); dot(g, x, y - 18, 14, '#ffffff', 5, null); },
    (g, x, y) => { crate(g, x, y); box(g, x - 16, y - 28, 32, 7, '#ffffff', 4, '#8aa8c8'); },
    (g, x, y) => { for (const [dx, h] of [[-10, 30], [5, 42], [16, 22]]) poly(g, [x + dx - 7, y, x + dx, y - h, x + dx + 7, y], grad(g, x + dx - 7, y - h, x + dx + 7, y, 0, '#ffffff', 1, '#7ab0e0'), '#3a6a9a'); },
  ],
  volcano: [
    (g, x, y, f) => { poly(g, [x - 22, y, x - 9, y - 20, x + 9, y - 20, x + 22, y], '#4a3038'); dot(g, x, y - 20, 9, '#ff7a20', 4); glow(g, x, y - 22, 26, '#ff6010', 0.7); for (let i = 0; i < 3; i++) { const k = (f * 0.008 + i / 3 + x) % 1; oval(g, x + sin(k * 6 + i) * 6, y - 24 - k * 40, 4 + k * 8); fill(g, `rgba(150,130,140,${0.5 * (1 - k)})`); } },
    (g, x, y) => { for (const [dx, h] of [[-11, 28], [3, 48], [15, 20]]) poly(g, [x + dx - 8, y, x + dx + 2, y - h, x + dx + 8, y], grad(g, x + dx - 8, y - h, x + dx + 8, y, 0, '#7a6078', 1, '#241830')); },
    (g, x, y) => { stroke(g, [x, y, x - 2, y - 36], '#3a2428', 8); stroke(g, [x - 2, y - 24, x - 18, y - 42], '#3a2428', 4); stroke(g, [x - 2, y - 32, x + 14, y - 50], '#3a2428', 4); },
  ],
  tower: [
    (g, x, y) => { box(g, x - 20, y - 50, 40, 50, '#5a4468'); for (let r = 0; r < 3; r++) { for (let i = 0; i < 5; i++) box(g, x - 17 + i * 7, y - 45 + r * 16 + (i % 3), 6, 12 - (i % 3), ['#c85a6a', '#5a8ac8', '#d8b050', '#6aa878'][(i + r) % 4], 1); } },
    (g, x, y, f) => { box(g, x - 3, y - 24, 6, 24, '#8a6a30'); for (const a of [0, 1.1, -1.1]) { g.save(); g.translate(x, y - 38); g.rotate(a + f * 0.004); g.beginPath(); g.ellipse(0, 0, 16, 7, 0, 0, TAU); line(g, '#ffd35c', 2.6); g.restore(); } dot(g, x, y - 38, 5, '#a8e0ff'); },
    (g, x, y, f) => { box(g, x - 3, y - 40, 6, 40, '#8a6a30'); box(g, x - 12, y - 42, 24, 4, '#c89c40'); for (const dx of [-9, 0, 9]) { box(g, x + dx - 2, y - 52, 4, 10, '#fff4d8', 1); const s = sin(f * 0.2 + dx + x) * 1.2; oval(g, x + dx, y - 56 + s, 2.4, 4); fill(g, '#ffc040'); } glow(g, x, y - 54, 34, '#ffb040', 0.5); },
    (g, x, y) => pillar(g, x, y, 46, '#8a80b8'),
  ],
};
STANDING.meadow = STANDING.hill;

/** この壁のマスに立つ物(なければ null)。下が歩ける壁ぎわだけ、まばらに */
export function propAt(map, x, y, theme) {
  const list = STANDING[theme], row = map[y + 1];
  if (!list || !row || y < 1 || !',.'.includes(row[x]) || hash(x * 3 + 5, y * 7 + 1) < 0.58) return null;
  // となりどうしに同じ大きな物が並ばないように、左右どちらかは空ける
  if (x > 0 && hash((x - 1) * 3 + 5, y * 7 + 1) >= 0.58 && x % 2) return null;
  return list[Math.floor(hash(x + 11, y + 23) * list.length)];
}

// ---------- 地面の描き足し ----------
export function decorateGround(g, map, theme, T, seed) {
  const H = map.length, W = map[0].length, at = (x, y) => map[y]?.[x] ?? '#';
  const road = c => c === '.' || c === '>';
  const open = c => c === ',' || c === '.';
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const c = at(x, y), X = x * T, Y = y * T, h = hash(x + seed, y), h2 = hash(y, x + seed);
    if (!open(c)) continue;
    const px = X + 8 + h * (T - 16), py = Y + 8 + h2 * (T - 16);
    // 坑道には線路、塔には敷石、湖には板の道
    if (road(c)) {
      const across = road(at(x - 1, y)) || road(at(x + 1, y));
      if (theme === 'mine') {
        g.save(); g.translate(X + T / 2, Y + T / 2); if (!across) g.rotate(PI / 2);
        for (let i = -2; i < 2; i++) { g.fillStyle = '#6a4a38'; g.fillRect(i * 12 + 3, -15, 6, 30); }
        for (const d of [-9, 9]) { stroke(g, [-T / 2, d, T / 2, d], '#2c2434', 4); stroke(g, [-T / 2, d - 1, T / 2, d - 1], '#b8b0c8', 1.6); }
        g.restore();
      } else if (theme === 'tower') {
        g.beginPath(); g.roundRect(X + 3, Y + 3, T - 6, T - 6, 4); line(g, 'rgba(255,215,120,0.4)', 1.6);
        if ((x + y) % 3 === 0) { star(g, X + T / 2, Y + T / 2, 9, 0.35, 4); fill(g, 'rgba(255,225,140,0.35)'); }
      } else if (theme === 'desert' || theme === 'glass') {
        if (h < 0.6) for (const [dx, dy, w, hh] of [[5, 6, 18, 14], [26, 10, 16, 16], [10, 27, 22, 13]]) { g.beginPath(); g.roundRect(X + dx + h2 * 4, Y + dy, w, hh, 4); fill(g, theme === 'desert' ? 'rgba(232,206,150,0.75)' : 'rgba(220,244,250,0.7)'); line(g, theme === 'desert' ? 'rgba(130,96,50,0.55)' : 'rgba(80,130,160,0.5)', 1.4); }
      } else if (h < 0.22) { for (let i = 0; i < 2; i++) { oval(g, px + i * 9 - 4, py + i * 11 - 6, 3, 4.6, 0.3); fill(g, theme === 'snow' ? 'rgba(90,130,180,0.35)' : 'rgba(90,60,40,0.25)'); } } // 足あと
    }
    if (c !== ',') continue;
    // 草地の斑: 色のちがう土や苔
    if (h2 > 0.86) { oval(g, px, py, 15 + h * 14, 8 + h * 7, h * PI); fill(g, { snow: 'rgba(150,190,230,0.28)', volcano: 'rgba(40,16,24,0.35)', desert: 'rgba(190,140,80,0.25)', tower: 'rgba(30,20,70,0.3)', mine: 'rgba(30,24,50,0.3)' }[theme] || 'rgba(40,90,40,0.2)'); }
    if (h > 0.8) {
      const k = Math.floor(h2 * 3);
      if (theme === 'forest') { if (k === 0) for (let i = 0; i < 6; i++) { oval(g, px + hash(i, x) * 30 - 15, py + hash(y, i) * 22 - 11, 4, 2.2, i); fill(g, ['#c87838', '#d8a840', '#a85830'][i % 3]); } else if (k === 1) { for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(px, py + 6); g.quadraticCurveTo(px + i * 8, py - 8, px + i * 13, py - 1); line(g, '#3f7a48', 2.4); } } else { stroke(g, [px - 12, py + 3, px + 12, py - 4], '#6a4a34', 3); stroke(g, [px, py, px + 6, py + 7], '#6a4a34', 2); } }
      else if (theme === 'hill' || theme === 'meadow') { if (k === 0) for (let i = 0; i < 5; i++) drawFlower(g, px + hash(i, x) * 32 - 16, py + hash(y, i) * 20 - 10, 2.6, ['#fff6d8', '#ffc4da', '#ffe05a'][(x + i) % 3]); else if (k === 1) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { oval(g, px + i * 9 - 9 + cos(j * TAU / 3) * 3, py + (i % 2) * 6 + sin(j * TAU / 3) * 3, 3); fill(g, '#5aa048'); } }
      else if (theme === 'lake') { for (let i = 0; i < 3; i++) { const a = px + i * 11 - 11, b = py + (i % 2) * 7; g.beginPath(); g.arc(a, b, 4, PI, TAU); g.closePath(); fill(g, i % 2 ? '#ffd8d0' : '#fff4e0'); line(g, '#a87868', 1.2); } }
      else if (theme === 'mine') { if (k) for (let i = 0; i < 5; i++) { const a = px + hash(i, x) * 28 - 14, b = py + hash(y, i) * 20 - 10; poly(g, [a - 5, b + 3, a - 1, b - 4, a + 5, b + 2], i % 2 ? '#8a8098' : '#6a6080', '#332a44', 1.2); } else { stroke(g, [px - 10, py + 8, px + 6, py - 8], '#8a5c36', 4); g.beginPath(); g.arc(px + 2, py - 3, 10, -2.4, 0.2); line(g, '#c8c4d8', 3.4); } }
      else if (theme === 'desert') { if (k === 0) { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X + 4, Y + 10 + i * 9); g.quadraticCurveTo(px, Y + 4 + i * 9, X + T - 4, Y + 11 + i * 9); line(g, 'rgba(150,108,60,0.4)', 1.6); } } else if (k === 1) { poly(g, [px - 11, py + 2, px - 3, py - 8, px + 9, py - 4, px + 7, py + 5], '#c88858', '#6a3a20', 1.4); } }
      else if (theme === 'glass') { for (let i = 0; i < 5; i++) { const a = px + hash(i, x) * 28 - 14, b = py + hash(y, i) * 22 - 11; star(g, a, b, 3.5 + hash(i, y) * 3, 0.25, 4, i); fill(g, i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(170,220,255,0.9)'); } }
      else if (theme === 'snow') { if (k === 0) for (let i = 0; i < 4; i++) { oval(g, px - 16 + i * 11, py + (i % 2) * 7, 3.4, 4.4, 0.5); fill(g, 'rgba(90,130,190,0.4)'); } else { oval(g, px, py, 17, 8); fill(g, 'rgba(255,255,255,0.85)'); line(g, 'rgba(120,160,200,0.6)', 1.4); } }
      else if (theme === 'volcano') { const pts = [px - 18, py + 6, px - 7, py - 3, px + 2, py + 4, px + 11, py - 8, px + 19, py - 2]; stroke(g, pts, '#2a1018', 5); stroke(g, pts, k ? '#ff7a20' : '#c83c18', 2); }
      else if (theme === 'tower') { if (k === 0) { g.save(); g.translate(px, py); g.rotate(h2 * 3); g.fillStyle = '#e8dcc0'; g.fillRect(-8, -6, 16, 12); for (let i = -2; i <= 2; i += 2) stroke(g, [-5, i, 5, i], '#8a7a68', 1); g.restore(); } else { for (let i = 0; i < 4; i++) { oval(g, px + cos(i * 1.7) * 13, py + sin(i * 2.3) * 9, 1.6); fill(g, '#ffe9a0'); } stroke(g, [px - 13, py + 5, px, py - 8, px + 12, py + 2], 'rgba(255,225,150,0.4)', 1); } }
    }
    // 道のわきの柵や縁石
    if (road(at(x, y + 1)) && !road(at(x, y - 1)) && h > 0.45 && h < 0.75) {
      if (theme === 'hill' || theme === 'lake' || theme === 'meadow') { for (const dx of [8, 38]) { g.fillStyle = '#8a6038'; g.fillRect(X + dx, Y + T - 20, 5, 17); } stroke(g, [X + 4, Y + T - 16, X + T - 2, Y + T - 15], '#b0844c', 3.4); }
      else for (let i = 0; i < 4; i++) dot(g, X + 7 + i * 12, Y + T - 6 + (i % 2) * 2, 5.5, { snow: '#dce8f4', volcano: '#5a4048', desert: '#d8bc84', tower: '#8a84b8', glass: '#c8e8f0' }[theme] || '#9a9088', 4, 'rgba(30,20,40,0.6)');
    }
  }
  g.restore();
}

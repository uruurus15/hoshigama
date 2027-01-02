// worldmap.js — 全体地図の下絵(海・島・地方ごとの地色と景色・道)。一度描いて使い回す
import { fill, line, grad, oval, star, sin, cos, abs, floor, PI, TAU } from './draw.js';
import { hash, tone, clump } from './ground.js';

export const SPOT = [[75, 318], [165, 282], [105, 192], [212, 132], [318, 182], [300, 290], [440, 305], [520, 255], [448, 160], [545, 90],
  [232, 350], [122, 68], [292, 82], [362, 354], [530, 348], [556, 180], [386, 78], [468, 44], [52, 228], [150, 358]];
const LOOK = ['town', 'hill', 'forest', 'lake', 'mine', 'desert', 'glass', 'snow', 'volcano', 'tower', 'stars', 'wreck', 'fossil', 'mirage', 'bamboo', 'onsen', 'root', 'cloud', 'fairy', 'abyss'];
const TINT = { town: '#b4dc7c', hill: '#c4d870', forest: '#4f9a68', lake: '#8ac888', mine: '#a89088', desert: '#f0d088', glass: '#b8e4e0', snow: '#f0f6fc', volcano: '#a86860', tower: '#8c86c8', stars: '#90a8d8', wreck: '#a8c090', fossil: '#d8c098', mirage: '#f0bca0', bamboo: '#8cbc68', onsen: '#dce4ec', root: '#7c9860', cloud: '#e0f0ff', fairy: '#a8e0b8', abyss: '#6a6488' };
const COAST = [[46, 372], [18, 300], [58, 240], [44, 170], [92, 128], [70, 62], [128, 30], [200, 60], [262, 36], [340, 40], [420, 20], [492, 8], [578, 40], [612, 104], [590, 146], [614, 196], [578, 248], [608, 330], [566, 388], [478, 378], [410, 394], [330, 388], [262, 396], [196, 380], [120, 392]];

const smooth = (g, pts) => {
  g.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.moveTo(...mid(pts[pts.length - 1], pts[0]));
  pts.forEach((p, i) => g.quadraticCurveTo(p[0], p[1], ...mid(p, pts[(i + 1) % pts.length])));
  g.closePath();
};
const poly = (g, p, col, edge) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); fill(g, col); if (edge) line(g, edge, 1.2); };
const tree = (g, x, y, col, s) => { oval(g, x, y + 1, 7 * s, 2.5 * s); fill(g, 'rgba(20,20,40,0.25)'); g.fillStyle = '#6a4630'; g.fillRect(x - 1.2 * s, y - 6 * s, 2.4 * s, 7 * s); const d = 20 * s; g.drawImage(clump(col, floor(x) % 3), x - d / 2, y - d * 0.95, d, d); };
const peak = (g, x, y, w, h, col, cap) => { poly(g, [x - w, y, x, y - h, x + w, y], col, tone(col, -0.5)); poly(g, [x, y - h, x + w, y, x + w * 0.15, y], tone(col, -0.25)); if (cap) poly(g, [x - w * 0.38, y - h * 0.62, x, y - h, x + w * 0.38, y - h * 0.62, x + w * 0.12, y - h * 0.68, x - w * 0.08, y - h * 0.56], cap); };

/** 地方の景色の小物を一つ */
function prop(g, look, x, y, r) {
  const s = 0.75 + r * 0.5;
  if (look === 'town') { if (r > 0.55) { poly(g, [x - 7, y, x - 7, y - 9, x + 7, y - 9, x + 7, y], '#fff0d8', '#6a4a30'); poly(g, [x - 10, y - 8, x, y - 17, x + 10, y - 8], r > 0.75 ? '#d0604a' : '#5a70b8', '#4a2a30'); } else tree(g, x, y, '#62a84e', s); }
  else if (look === 'hill') { if (r > 0.82) { poly(g, [x - 5, y, x - 3, y - 15, x + 3, y - 15, x + 5, y], '#fff3da', '#6a4a30'); g.beginPath(); for (const a of [0.6, 2.17, 3.74, 5.31]) { g.moveTo(x, y - 15); g.lineTo(x + cos(a) * 10, y - 15 + sin(a) * 10); } line(g, '#8a5a34', 2.4); } else tree(g, x, y, r > 0.5 ? '#d9a23c' : '#6fa84a', s); }
  else if (look === 'forest') tree(g, x, y, r > 0.5 ? '#2b7056' : '#1f5c4c', s * 1.15);
  else if (look === 'lake') { if (r > 0.45) { oval(g, x, y, 11 * s, 5.5 * s); fill(g, '#5ab6e0'); line(g, '#eaf8ff', 1.4); } else tree(g, x, y, '#5aa86a', s); }
  else if (look === 'mine') peak(g, x, y, 11 * s, 15 * s, '#8a706a');
  else if (look === 'desert') { if (r > 0.82) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 9, x, y - 15); line(g, '#8a5c36', 2.6); for (const q of [-1, 0, 1]) { g.beginPath(); g.moveTo(x, y - 15); g.quadraticCurveTo(x + q * 7, y - 22, x + q * 11 + 2, y - 13); line(g, '#5a9a4a', 2.6); } } else { g.beginPath(); g.moveTo(x - 13 * s, y); g.quadraticCurveTo(x, y - 11 * s, x + 13 * s, y); fill(g, '#e8bc68'); g.beginPath(); g.moveTo(x - 13 * s, y); g.quadraticCurveTo(x, y - 11 * s, x + 13 * s, y); line(g, '#fff0c0', 1.4); } }
  else if (look === 'glass') { for (const [dx, h] of [[-4, 10], [1, 16], [6, 8]]) poly(g, [x + dx - 3, y, x + dx - 3, y - h * s * 0.7, x + dx, y - h * s, x + dx + 3, y - h * s * 0.7, x + dx + 3, y], r > 0.5 ? '#c8b0f8' : '#90e0e0', '#4a5a90'); }
  else if (look === 'snow') { if (r > 0.45) peak(g, x, y, 14 * s, 21 * s, '#8aa4c0', '#ffffff'); else { poly(g, [x - 7, y, x, y - 16 * s, x + 7, y], '#3f6f68', '#23403c'); poly(g, [x - 3, y - 10 * s, x, y - 16 * s, x + 3, y - 10 * s], '#ffffff'); } }
  else if (look === 'volcano') { if (r > 0.8) { peak(g, x, y, 14, 20, '#6a4048'); poly(g, [x - 4, y - 14, x, y - 20, x + 4, y - 14, x + 1, y - 8], '#ff8a30'); for (let i = 0; i < 3; i++) { oval(g, x + i * 4, y - 25 - i * 6, 3.5 + i * 1.5); fill(g, 'rgba(90,70,80,0.45)'); } } else peak(g, x, y, 10 * s, 12 * s, '#7a4a48'); }
  else if (look === 'tower') { if (r > 0.6) { star(g, x, y - 8, 4 + r * 3, 0.35, 4); fill(g, '#fff6b0'); } else peak(g, x, y, 7 * s, 17 * s, '#6a60a0'); }
  else if (look === 'stars') { star(g, x, y - 6, 4 + r * 5, 0.45); fill(g, '#fff0a0'); line(g, '#a87a20', 1); }
  else if (look === 'wreck') { poly(g, [x - 10, y - 6, x - 6, y, x + 7, y, x + 11, y - 8], '#8a6244', '#3a2418'); g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 3, y - 20); line(g, '#6a4a34', 2); }
  else if (look === 'fossil') { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + i * 5 - 5, y, 8 - abs(i - 1) * 2, PI, PI * 1.75); line(g, '#fff6e0', 2.4); } }
  else if (look === 'mirage') { for (const [dx, h] of [[-6, 16], [3, 10]]) { poly(g, [x + dx - 2.5, y, x + dx - 2.5, y - h, x + dx + 2.5, y - h - 2, x + dx + 2.5, y], '#fff0e0', '#a86a60'); } }
  else if (look === 'bamboo') { for (const [dx, h] of [[-4, 18], [1, 23], [6, 15]]) { g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x + dx + 1, y - h * s); line(g, '#4f8a3c', 2.6); oval(g, x + dx + 4, y - h * s + 2, 5, 1.8, -0.5); fill(g, '#6ab45a'); } }
  else if (look === 'onsen') { oval(g, x, y, 10, 5); fill(g, '#6ac8c0'); line(g, '#8a7a80', 2.4); for (let i = 0; i < 3; i++) { oval(g, x - 3 + i * 3, y - 8 - i * 4, 3 + i); fill(g, 'rgba(255,255,255,0.7)'); } }
  else if (look === 'fairy') { if (r > 0.5) { g.fillStyle = '#fff4dc'; g.fillRect(x - 2.5, y - 6, 5, 7); oval(g, x, y - 7, 7 * s, 4.5 * s); fill(g, r > 0.75 ? '#ff8ab0' : '#b898f8'); } else tree(g, x, y, '#68c8a0', s); }
  else if (look === 'abyss') { if (r > 0.7) { oval(g, x, y - 4, 8 * s, 6 * s); fill(g, '#181424'); line(g, '#8a84a0', 2); } else peak(g, x, y, 9 * s, 12 * s, '#5a5470'); }
  else if (look === 'root') tree(g, x, y, r > 0.5 ? '#3f7a4a' : '#569056', s * 1.2);
  else { for (const [dx, dy, rr] of [[-7, 0, 6], [0, -3, 8], [8, 0, 5]]) { oval(g, x + dx, y + dy, rr * s); fill(g, '#ffffff'); } }
}

const cache = new Map();
/** shown = 見せる地方の番号の集まり、sides = 見せる寄り道の [番号, host]。ほかは雲の下 */
export function worldMapImage(shown, sides) {
  const key = [...shown].join();
  if (cache.has(key)) return cache.get(key);
  const K = 2, cv = document.createElement('canvas'); cv.width = 620 * K; cv.height = 400 * K;
  const g = cv.getContext('2d'); g.scale(K, K); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = grad(g, 0, 0, 0, 400, 0, '#7cc4e4', 1, '#3f86bc'); g.fillRect(0, 0, 620, 400);
  for (let i = 0; i < 190; i++) { const x = hash(i, 3) * 620, y = hash(5, i) * 400; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 3, x + 8, y); g.quadraticCurveTo(x + 12, y + 3, x + 16, y); line(g, `rgba(255,255,255,${0.14 + hash(i, i) * 0.26})`, 1.2); }
  // 浅瀬の帯と島の影
  smooth(g, COAST); line(g, 'rgba(190,240,250,0.45)', 26); line(g, 'rgba(220,250,255,0.6)', 13);
  g.save(); g.translate(0, 7); smooth(g, COAST); fill(g, 'rgba(20,50,90,0.35)'); g.restore();
  smooth(g, COAST); fill(g, '#c8a870');
  g.save(); g.translate(0, -5); smooth(g, COAST); fill(g, '#cfe294'); line(g, '#f4e8b8', 5); g.clip();
  // 地方ごとの地色をにじませる
  SPOT.forEach(([x, y], i) => {
    if (!shown.has(i)) return;
    const r = i < 10 ? 100 : 68, c = TINT[LOOK[i]], gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, c); gr.addColorStop(0.55, c + 'e0'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  });
  for (let i = 0; i < 2600; i++) { const x = hash(i, 11) * 620, y = hash(13, i) * 400; oval(g, x, y, 0.8 + hash(i, 2) * 1.8, 0.8); fill(g, hash(2, i) > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(60,70,40,0.18)'); }
  // 湖と川
  if (shown.has(3)) { g.beginPath(); g.moveTo(222, 128); g.bezierCurveTo(262, 120, 250, 236, 214, 250); g.bezierCurveTo(186, 262, 140, 300, 126, 400); line(g, '#e8f8ff', 8); line(g, '#5ab6e0', 5);
  oval(g, 236, 142, 36, 22, -0.3); fill(g, '#5ab6e0'); line(g, '#e8f8ff', 2.4); }
  g.restore();
  // 道(寄り道は細い点線)
  const road = (a, b, wide) => {
    const [ax, ay] = a, [bx, by] = b, mx = (ax + bx) / 2 + (by - ay) * 0.14, my = (ay + by) / 2 - (bx - ax) * 0.14;
    g.beginPath(); g.moveTo(ax, ay - 5); g.quadraticCurveTo(mx, my - 5, bx, by - 5);
    if (wide) { line(g, 'rgba(90,60,30,0.45)', 9); line(g, '#f8e8bc', 6); g.setLineDash([2, 8]); line(g, '#b89058', 2.4); }
    else { g.setLineDash([1, 8]); line(g, 'rgba(90,60,30,0.6)', 6); line(g, '#fff4d0', 3); }
    g.setLineDash([]);
  };
  for (let i = 0; i < 9; i++) if (shown.has(i) && shown.has(i + 1)) road(SPOT[i], SPOT[i + 1], true);
  for (const [i, host] of sides) road(SPOT[host], SPOT[i], false);
  // 景色の小物(丸い目印と名前の場所はあける)
  const items = [];
  SPOT.forEach(([x, y], i) => {
    if (!shown.has(i)) return;
    const n = i < 10 ? 26 : 14;
    for (let k = 0, placed = 0; k < 90 && placed < n; k++) {
      const a = hash(i + 1, k) * TAU, d = 27 + hash(k, i + 7) * (i < 10 ? 46 : 30), px = x + cos(a) * d * 1.15, py = y + sin(a) * d;
      const clear = SPOT.every(([sx, sy]) => Math.hypot(px - sx, py - sy) > 27 && !(abs(px - sx) < 52 && py > sy + 22 && py < sy + 52));
      if (!clear || items.some(q => Math.hypot(px - q.x, (py - q.y) * 1.3) < 14) || px < 30 || px > 596 || py < 24 || py > 382) continue;
      items.push({ x: px, y: py, look: LOOK[i], r: hash(k + 3, i) }); placed++;
    }
  });
  items.sort((a, b) => a.y - b.y).forEach(p => prop(g, p.look, p.x, p.y, p.r));
  // 方角の星と船
  g.save(); g.translate(34, 42); star(g, 0, 0, 22, 0.25, 4); fill(g, '#fff6d0'); line(g, '#8a6a30', 1.2); star(g, 0, 0, 12, 0.3, 4, PI / 4); fill(g, '#ffd35c'); g.restore();
  poly(g, [20, 142, 26, 150, 44, 150, 50, 140], '#8a5c36', '#3a2418'); poly(g, [34, 140, 34, 118, 48, 136], '#fffaf0', '#8a6a4a');
  // 知らない土地は雲でおおう(島の形も、この先の地方も分からないように)
  const known = [...shown].map(i => SPOT[i]);
  const puffs = [];
  for (let gy = -1; gy < 20; gy++) for (let gx = -1; gx < 30; gx++) {
    const x = gx * 23 + (gy % 2) * 11 + hash(gx + 3, gy + 5) * 10, y = gy * 22 + hash(gy + 9, gx + 2) * 10;
    const d = Math.min(...known.map(([sx, sy]) => Math.hypot((x - sx) / 1.2, y - sy)));
    if (d > 62) puffs.push([x, y, 15 + hash(gx, gy) * 7 + Math.min(8, (d - 62) / 8), Math.min(1, (d - 62) / 34)]);
  }
  for (const [x, y, r, a] of puffs) { g.globalAlpha = 0.55 + a * 0.45; oval(g, x, y + 5, r * 1.25, r * 0.85); fill(g, '#9aa8c8'); }
  for (const [x, y, r, a] of puffs) { g.globalAlpha = 0.55 + a * 0.45; oval(g, x, y, r * 1.2, r * 0.82); fill(g, '#dfe6f6'); oval(g, x - r * 0.2, y - r * 0.28, r * 0.7, r * 0.42); fill(g, '#f8faff'); }
  g.globalAlpha = 1;
  cache.set(key, cv.toDataURL());
  return cache.get(key);
}

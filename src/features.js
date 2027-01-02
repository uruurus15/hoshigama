// features.js — 地形の理由が見て分かるようにするもの: 急流の滝・つる草の崖・水門の水路。
import { fill, line, grad, glow, oval, sin, cos, min, max, PI, TAU } from './draw.js';
import { hash } from './ground.js';
import { emit } from './particles.js';

const poly = (g, pts, col, edge = '#2b1638', w = 2.5) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };

/** 岩の面: 高さのちがう岩の柱を並べ、左を明るく右を暗くして、上に草をのせる */
function face(g, x0, x1, top, base, grass, seed) {
  const n = max(2, Math.round((x1 - x0) / 38)), w = (x1 - x0) / n, heads = [];
  oval(g, (x0 + x1) / 2, base + 2, (x1 - x0) / 2 + 8, 9); fill(g, 'rgba(10,6,30,0.3)');
  for (const layer of [0, 1]) for (let i = 0; i < n - layer; i++) {
    const a = x0 + (i + layer * 0.5) * w - 5, b = a + w + 10, m = (a + b) / 2;
    const t = layer ? top + (base - top) * (0.34 + hash(i, seed + 1) * 0.28) : top + hash(i, seed) * 20;
    const bot = base + (layer ? 3 : -2) - hash(seed, i + layer) * 6;
    poly(g, [a, bot, a + 3 + hash(i, 2) * 5, t + 10, m - w * 0.16, t, m + w * 0.24, t + 4 + hash(i, 4) * 6, b - 2, t + 15, b, bot], grad(g, a, 0, b, 0, 0, layer ? '#c8b29c' : '#b09886', 0.55, '#8a7268', 1, '#54404a'), '#2b1638', 2.4);
    poly(g, [m + w * 0.12, t + 8, b - 3, t + 17, b - 2, bot - 3, m + w * 0.28, bot - 2], 'rgba(40,20,45,0.28)', null);
    g.beginPath(); g.moveTo(a + 7, t + 14); g.lineTo(a + 5, bot - 12); line(g, 'rgba(255,240,218,0.45)', 2.4);
    for (let k = 0; k < 2; k++) { const y = t + 22 + hash(i + k, seed + 7) * max(6, bot - t - 36); g.beginPath(); g.moveTo(a + 4, y); g.lineTo(m - 3, y + 5 - k * 9); g.lineTo(m + 6, y + 13 - k * 8); line(g, 'rgba(45,28,40,0.5)', 1.8); }
    if (!layer) heads.push([m - w * 0.02, t + 1]);
  }
  for (const [i, [x, y]] of heads.entries()) { oval(g, x, y + 2, w * 0.5, 7); fill(g, grass); for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 7, y); g.lineTo(x + k * 7 + (hash(i, k) - 0.5) * 8, y - 7 - hash(k, i) * 7); line(g, grass, 2); } }
  for (let i = 0; i < n * 2; i++) { const x = x0 + hash(i, seed + 9) * (x1 - x0), r = 4 + hash(seed, i + 9) * 6; poly(g, [x - r, base + 5, x - r * 0.4, base + 5 - r, x + r * 0.6, base + 6 - r * 0.8, x + r, base + 6], '#a89284', '#2b1638', 1.6); }
}

/** 急流のみなもと。x = 滝の左端(急流のいちばん左のマス) */
export function drawWaterfall(g, x, f, fx, icy) {
  const top = -18, foot = 102, cx = x + 52;
  face(g, x - 22, x + 38, top + 2, 76, '#5aa45a', 3);
  face(g, x + 68, x + 134, top + 22, 60, '#5aa45a', 8);
  // 雪の峰では、両わきの流れが凍りついている(まん中だけが落ち続ける)
  if (icy) for (const [x0, n, len] of [[x - 30, 7, 92], [x + 76, 9, 78]]) for (let i = 0; i < n; i++) {
    const px = x0 + i * 7.5, l = len * (0.55 + hash(i, x0) * 0.45);
    poly(g, [px - 6, top, px - 4, top + l * 0.7, px, top + l, px + 4, top + l * 0.6, px + 6, top], grad(g, px - 6, 0, px + 6, 0, 0, '#f4fdff', 1, '#7ac0e8'), '#3a78a8', 1.4);
  }
  // 落ちる水
  g.save(); g.beginPath(); g.moveTo(cx - 25, top); g.bezierCurveTo(cx - 22, 30, cx - 42, 60, cx - 42, foot); g.lineTo(cx + 44, foot); g.bezierCurveTo(cx + 42, 60, cx + 25, 30, cx + 25, top); g.closePath();
  fill(g, grad(g, 0, top, 0, foot, 0, '#5ab4ea', 0.6, '#a8e4fc', 1, '#ffffff')); g.clip();
  for (let i = 0; i < 15; i++) { const px = cx - 39 + i * 5.6, k = (f * (0.024 + (i % 3) * 0.005) + hash(i, 4)) % 1, y = top - 24 + k * (foot - top + 34); g.beginPath(); g.moveTo(px, y); g.lineTo(px + (px - cx) * 0.06, y + 24 + (i % 4) * 7); line(g, i % 4 ? 'rgba(255,255,255,0.94)' : 'rgba(40,110,190,0.75)', 3); }
  g.restore();
  g.beginPath(); g.moveTo(cx - 25, top); g.bezierCurveTo(cx - 22, 30, cx - 42, 60, cx - 42, foot); g.moveTo(cx + 25, top); g.bezierCurveTo(cx + 25, 30, cx + 42, 60, cx + 44, foot); line(g, '#1c4878', 2.8);
  g.beginPath(); g.ellipse(cx, top + 1, 26, 6, 0, PI, TAU); line(g, '#ffffff', 5);
  // 滝つぼの泡としぶき
  for (let i = 0; i < 16; i++) { const k = (f * 0.018 + i / 16) % 1, px = cx - 46 + hash(i, 2) * 92 + k * 30; oval(g, px, foot - 2 + hash(i, 6) * 24 - sin(k * PI) * 12, 5 + k * 11, 4 + k * 5); fill(g, `rgba(255,255,255,${0.95 * (1 - k)})`); }
  glow(g, cx, foot - 4, 68, '#ffffff', 0.6 + sin(f * 0.11) * 0.12);
  if (!(f % 4)) emit(fx, 'drop', cx + (Math.random() - 0.5) * 70, foot, 2, { speed: 3, lift: 2.4, color: '#eaffff', size: 5, life: 32 });
}

/** つる草の下がる崖。横幅 w の一続きの壁(まん中の登り口は field.js の drawObstacle が重ねる) */
export function drawCliff(g, x, w, f, th) {
  face(g, x - 10, x + w + 10, -20, 138, th.leaf?.[1] || '#5aa45a', 21);
  for (let i = 0; i < 6; i++) {
    const px = x + 18 + i * (w - 36) / 5; if (Math.abs(px - (x + w / 2)) < 34) continue;
    const len = 46 + hash(i, 12) * 60, sw = sin(f * 0.03 + i) * 3;
    g.beginPath(); g.moveTo(px, -8); g.quadraticCurveTo(px + sw * 2, len / 2, px + sw, len); line(g, '#3f7a3a', 2.6);
    for (let k = 6; k < len; k += 11) { oval(g, px + sw * k / len + (k % 2 ? 5 : -5), k, 5, 3, k % 2 ? 0.6 : -0.6); fill(g, '#6ab45a'); }
  }
}

/** 水門から貯水槽へ引いた石の水路。flow = 水が流れている度合い */
export function drawChannels(g, devices, q, f, flow) {
  const tx = q.X - 24, ty = q.Y - 10;
  for (const d of devices) {
    const x = d.x * 48 + 24, y = d.y * 48 + 38;
    const path = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (ty - y) * 0.5); g.lineTo(tx, y + (ty - y) * 0.5); g.lineTo(tx, ty); };
    g.lineJoin = 'round'; path(); line(g, '#241a28', 15); path(); line(g, '#a89898', 11); path(); line(g, '#3a2a34', 5);
    if (flow > 0) { path(); g.globalAlpha = flow; line(g, '#5ab8f0', 5); g.setLineDash([7, 13]); g.lineDashOffset = -f * 1.6; path(); line(g, '#e8faff', 2.4); g.setLineDash([]); g.globalAlpha = 1; }
  }
}

/** 門の上手の貯水槽。pour = 開く場面で水を注いでいる度合い */
export function drawTank(g, q, f, flow, pour) {
  const x = q.X - 26, base = q.Y - 4, top = base - 78;
  for (const dx of [-22, 18]) { g.fillStyle = '#5a3c2c'; g.fillRect(x + dx, base - 30, 7, 32); line(g, '#241410', 1.6); g.strokeRect(x + dx, base - 30, 7, 32); }
  poly(g, [x - 30, base - 28, x - 34, top, x + 34, top, x + 30, base - 28], grad(g, x - 34, 0, x + 34, 0, 0, '#c89868', 1, '#6a4428'), '#241410', 2.6);
  for (let dx = -20; dx <= 20; dx += 10) { g.beginPath(); g.moveTo(x + dx * 1.1, top + 2); g.lineTo(x + dx, base - 30); line(g, 'rgba(40,20,10,0.5)', 1.4); }
  for (const v of [top + 12, base - 40]) { g.beginPath(); g.moveTo(x - 33, v); g.lineTo(x + 33, v); line(g, '#4a4a58', 5); }
  oval(g, x, top, 34, 10); fill(g, '#3a2a34'); line(g, '#241410', 2.4);
  oval(g, x, top + 2, 28, 7); fill(g, grad(g, x - 28, 0, x + 28, 0, 0, '#8ad8ff', 1, '#2a78c0'));
  g.beginPath(); g.ellipse(x - 6 + sin(f * 0.04) * 6, top + 1, 10, 2.4, 0, 0, TAU); line(g, 'rgba(255,255,255,0.85)', 1.6);
  // 火へ向けた注ぎ口
  poly(g, [x + 30, top + 22, x + 50, top + 26, x + 50, top + 36, x + 30, top + 38], '#8a8090', '#241410', 2);
  const k = pour > 0 && pour < 1 ? min(1, sin(min(1, pour * 1.15) * PI) * 2) : flow > 0 ? 0.16 : 0;
  if (k > 0) {
    const ex = q.X + q.W / 2, ey = q.Y + q.H - 8;
    const arc = o => { g.beginPath(); g.moveTo(x + 49, top + 31 + o); g.quadraticCurveTo(ex - 10, top + 10 + o, k > 0.3 ? ex + o : x + 56, k > 0.3 ? ey : base); };
    arc(0); line(g, 'rgba(90,184,240,0.85)', 3 + k * 16); g.setLineDash([9, 11]); g.lineDashOffset = -f * 4; arc(-2); line(g, '#ffffff', 1.4 + k * 4); g.setLineDash([]);
    if (k > 0.3) glow(g, ex, ey, 46, '#dff4ff', 0.7 * k);
  }
}

/** 空の穴のふち: 上が陸のマスに、土と岩の断面を垂らす */
export function drawSkyRims(g, map, T) {
  const sky = (x, y) => map[y]?.[x] === '~';
  for (let y = 1; y < map.length; y++) for (let x = 0; x < map[y].length; x++) {
    if (!sky(x, y) || sky(x, y - 1)) continue;
    const X = x * T, Y = y * T - 2, l = sky(x - 1, y) ? 0 : 5, r = sky(x + 1, y) ? 0 : 5;
    g.beginPath(); g.moveTo(X + l, Y); g.lineTo(X + T - r, Y);
    for (let i = 4; i >= 0; i--) g.lineTo(X + l + (T - l - r) * i / 4, Y + 15 + hash(x * 4 + i, y) * 15 - (i === 0 && l || i === 4 && r ? 9 : 0));
    g.closePath(); fill(g, grad(g, 0, Y, 0, Y + 28, 0, '#b08a68', 1, '#5a4458')); line(g, '#3a2840', 1.8);
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X + i * 12, Y + 4); g.lineTo(X + i * 12 - 2, Y + 13 + hash(x, y + i) * 6); line(g, 'rgba(50,28,50,0.55)', 1.6); }
    g.beginPath(); g.moveTo(X + l, Y); g.lineTo(X + T - r, Y); line(g, '#6ab45a', 5);
  }
}

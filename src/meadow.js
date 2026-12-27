// meadow.js — 草原の戦闘の背景。動かない景色は一度だけ細かく描いてためておき、雲・草・花びら・蝶・光だけを毎コマ描く。
import { fill, line, grad, oval, leaf, glow, sin, cos, abs, max, lerp, PI, TAU } from './draw.js';
import { sh, rock, onPaper } from './foes.js';

export const PAD = 24; // 画面のゆれで端が見えないための余白
export const hash = (i, k = 0) => { const n = sin(i * 127.1 + k * 311.7 + 4.7) * 43758.5453; return n - Math.floor(n); };
export const INK = '#2c3a3e';
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let still = null, clouds = null, size = 0;

export function drawMeadow(g, f, W, H) {
  const M = g.getTransform(), sc = Math.hypot(M.a, M.b);
  if (!still || size !== sc) { size = sc; still = onPaper(8, () => paint(sc, W, H)).img; clouds = [0, 1, 2].map(i => cloud(sc, i)); }
  g.drawImage(still.sky, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
  for (let i = 0; i < 6; i++) { const far = i % 2, s = far ? 0.5 : 0.9 + hash(i) * 0.3, w = 260 * s, x = (hash(i, 2) * W + i * 190 + f * (far ? 0.05 : 0.13)) % (W + w * 1.4) - w * 1.2, y = far ? 150 + hash(i, 3) * 50 : 24 + hash(i, 3) * 76; g.globalAlpha = far ? 0.75 : 0.95; g.drawImage(clouds[i % 3], x, y, w, w * 0.5); }
  g.globalAlpha = 1;
  g.drawImage(still.land, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
  // 草の上を渡る風の光
  for (let i = 0; i < 3; i++) { const u = (f * 0.0016 + i / 3) % 1, x = lerp(-200, W + 200, u), y = 412 + i * 48; g.save(); g.translate(x, y); g.scale(1, 0.13); glow(g, 0, 0, 190, '#f8ffc0', 0.24 * sin(u * PI)); g.restore(); }
  // 花びら
  for (let i = 0; i < 16; i++) { const x = (hash(i, 7) * W + f * (0.5 + hash(i, 8) * 0.5)) % (W + 40) - 20, y = 130 + (hash(i, 9) * 380 + f * 0.22) % 400 + sin(f * 0.02 + i) * 14, r = f * 0.03 + i; oval(g, x, y, 3.4, 1.2 + abs(sin(r)) * 1.2, r); g.globalAlpha = 0.85; fill(g, i % 3 ? '#fff3f6' : '#ffc4d4'); g.globalAlpha = 1; }
  for (let i = 0; i < 2; i++) butterfly(g, 470 + i * 380 + sin(f * 0.008 + i * 2) * 70, 330 + i * 24 + sin(f * 0.021 + i) * 20, f + i * 9, i ? '#ffe07a' : '#a8d4ff');
  // 差しこむ光
  g.save(); g.globalCompositeOperation = 'lighter'; g.transform(1, 0, 0.42, 1, 0, 0); for (let i = 0; i < 3; i++) { const x = 30 + i * 210 + sin(f * 0.005 + i) * 26, w = 110 + i * 24; g.globalAlpha = 0.17 + sin(f * 0.012 + i * 2) * 0.04; g.drawImage(still.ray, x, -PAD, w, 470); } g.restore();
  front(g, f, W, H);
  const v = g.createRadialGradient(W / 2, H * 0.5, H * 0.5, W / 2, H * 0.5, W * 0.7); v.addColorStop(0, 'rgba(30,24,70,0)'); v.addColorStop(1, 'rgba(30,24,70,0.34)'); g.fillStyle = v; g.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
}

export function butterfly(g, x, y, f, c) { g.save(); g.translate(x, y); g.rotate(-0.3); const w = 0.3 + abs(sin(f * 0.2)) * 0.7; for (const q of [-1, 1]) { oval(g, q * 4 * w, -2.4, 4 * w, 4, q * 0.5); fill(g, c); line(g, INK, 0.8); oval(g, q * 3 * w, 2.4, 2.8 * w, 2.8); fill(g, sh(c, 0.35)); line(g, INK, 0.7); } g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 4); line(g, INK, 1.5); g.restore(); }

/** 手前の草と花。まん中は低くして、人物とボタンのじゃまをしない */
export function front(g, f, W, H, cols = ['#1f5a47', '#2a6d4b', '#377e4c', '#184a44'], blooms = ['#f3b6cc', '#f4ecd2'], vein = 'rgba(178,226,120,0.45)') {
  for (let i = 0; i < 74; i++) {
    const x = hash(i, 21) * (W + 60) - 30, side = abs(x - W / 2) / (W / 2), h = 14 + side ** 2 * 62 * (0.55 + hash(i, 22) * 0.6), s = sin(f * 0.025 + x * 0.012) * (2 + h * 0.07), y = H + 10, lean = (hash(i, 23) - 0.5) * 22;
    g.beginPath(); leaf(g, x, y, x + lean * 0.2, y - h * 0.6, x + lean + s, y - h - 10, 4.6 + hash(i, 24) * 3); fill(g, cols[i % 4]);
    if (i % 3 === 0) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean + s, y - h - 9); line(g, vein, 1); }
    if (blooms && i % 7 === 0 && side > 0.55) { const fx = x + lean + s, fy = y - h - 10; for (let k = 0; k < 5; k++) { const t = k / 5 * TAU + i; oval(g, fx + cos(t) * 5, fy + sin(t) * 4.4, 4, 3.4, t); fill(g, blooms[i % 2]); line(g, 'rgba(50,40,80,0.5)', 0.8); } oval(g, fx, fy, 2.8); fill(g, '#f5c14c'); }
  }
}

export function cloud(sc, k) {
  const c = sheet(260 * sc, 130 * sc), g = c.getContext('2d'); g.scale(sc, sc);
  const L = [[54, 84, 22], [92, 70, 32], [136, 58, 41], [178, 72, 31], [214, 86, 20], [112, 84, 30], [160, 86, 30]].map(([x, y, r], i) => [x + (hash(i, k + 40) - 0.5) * 18, y + (hash(i, k + 50) - 0.5) * 12, r * (0.86 + hash(i, k + 60) * 0.26)]);
  const all = () => { g.beginPath(); for (const [x, y, r] of L) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(260, 0); g.lineTo(260, 96); g.quadraticCurveTo(200, 104, 130, 101); g.quadraticCurveTo(60, 104, 0, 96); g.closePath(); g.clip();
  all(); fill(g, grad(g, 0, 20, 0, 102, 0, '#ffffff', 0.5, '#f4f8ff', 1, '#bcd2ee')); all(); g.clip();
  for (const [x, y, r] of L) { oval(g, x + r * 0.1, y + r * 0.16, r * 0.98); fill(g, 'rgba(150,182,226,0.13)'); const q = g.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.2, x - r * 0.1, y - r * 0.12, r * 0.95); q.addColorStop(0, 'rgba(255,254,246,0.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); oval(g, x, y, r); fill(g, q); }
  g.restore(); return c;
}

function paint(sc, W, H) {
  const make = draw => { const c = sheet((W + PAD * 2) * sc, (H + PAD * 2) * sc), g = c.getContext('2d'); g.scale(sc, sc); g.translate(PAD, PAD); draw(g); return c; };
  return { sky: make(g => sky(g, W, H)), land: make(g => land(g, W, H)), ray: ray() };
}
/** 光の筋: 横はふちへ、縦は下へ消える */
export function ray() { const c = sheet(64, 128), g = c.getContext('2d'); g.fillStyle = grad(g, 0, 0, 64, 0, 0, 'rgba(255,240,184,0)', 0.5, '#fff0b8', 1, 'rgba(255,240,184,0)'); g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-in'; g.fillStyle = grad(g, 0, 0, 0, 128, 0, '#fff', 1, 'rgba(255,255,255,0)'); g.fillRect(0, 0, 64, 128); return c; }
function sky(g, W, H) {
  g.fillStyle = grad(g, 0, -PAD, 0, 370, 0, '#4f9fe6', 0.45, '#93cdf5', 0.8, '#dff1ee', 1, '#fff1cf'); g.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
  glow(g, 130, 20, 420, '#fff3c4', 0.75);
  g.save(); g.globalAlpha = 0.15; for (let i = 0; i < 14; i++) { const x = hash(i, 60) * W, y = 30 + hash(i, 61) * 170; g.beginPath(); leaf(g, x, y, x + 60, y - 9, x + 130 + hash(i, 62) * 90, y - 3, 3.5); fill(g, '#ffffff'); } g.restore();
}

export const hill = (g, W, y, amp, seed) => { const h = x => y - (sin(x * 0.006 + seed) * 0.6 + sin(x * 0.0137 + seed * 2.3) * 0.4) * amp; return { h, path: () => { g.beginPath(); g.moveTo(-PAD, 640); for (let x = -PAD; x <= W + PAD; x += 8) g.lineTo(x, h(x)); g.lineTo(W + PAD, 640); g.closePath(); } }; };

/** 山なみ。rows = [ふもとの高さ, 色, 峰の高さ, 数, くじ]。snow 以下のくじの列に雪をのせる */
export function mountains(g, W, rows, snow = 1, shade = 'rgba(66,92,160,0.17)', haze = 0.5) {
  for (const [base, col, hs, n, k] of rows) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * (W + 160) - 80 + (hash(i, k) - 0.5) * 50, h = hs * (0.62 + hash(i, k + 9) * 0.5), w = h * 1.25, y = base - h, R = u => (hash(i * 9 + u, k + 3) - 0.5) * 12;
    g.beginPath(); g.moveTo(x - w, 380); g.lineTo(x - w * 0.55 + R(1), y + h * 0.52); g.lineTo(x - w * 0.2, y + h * 0.18 + R(2) * 0.4); g.lineTo(x, y); g.lineTo(x + w * 0.24, y + h * 0.26 + R(3) * 0.4); g.lineTo(x + w * 0.6 + R(4), y + h * 0.6); g.lineTo(x + w, 380); g.closePath(); fill(g, grad(g, 0, y, 0, 350, 0, sh(col, 0.12), 1, sh(col, haze)));
    g.save(); g.clip(); g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + 7, y + h * 0.24); g.lineTo(x - 9, y + h * 0.5); g.lineTo(x + 12, 380); g.lineTo(x + w * 1.2, 380); g.lineTo(x + w, y); g.closePath(); fill(g, shade);
    if (k <= snow) { g.beginPath(); g.moveTo(x - w * 0.3, y + h * 0.3); for (let j = 0; j <= 6; j++) g.lineTo(x - w * 0.24 + j * w * 0.09, y + h * (j % 2 ? 0.2 : 0.34)); g.lineTo(x + w, y - 9); g.lineTo(x - w, y - 9); g.closePath(); fill(g, 'rgba(255,255,255,0.72)'); }
    for (let j = 0; j < 7; j++) { const a = x + (hash(j, i + 70) - 0.5) * w * 1.1, b = y + h * (0.4 + hash(j, i + 80) * 0.5); g.beginPath(); leaf(g, a, b, a + 5, b + 11, a + (hash(j, i) - 0.4) * 22, b + 26, 1.8); fill(g, j % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(60,90,150,0.17)'); } g.restore();
  }
}
function land(g, W, H) {
  // 遠い山なみ。左から日が当たり、右の面はかげる
  mountains(g, W, [[318, '#9fc2e2', 128, 7, 1], [330, '#86b4cf', 84, 9, 2]]);
  // 三段の丘。奥ほど青く淡い
  const A = hill(g, W, 322, 22, 1.2), B = hill(g, W, 340, 20, 3.9), C = hill(g, W, 360, 12, 5.6);
  A.path(); fill(g, grad(g, 0, 290, 0, 370, 0, '#a9d29a', 1, '#8fc48c'));
  g.save(); A.path(); g.clip(); // 畑の縞
  for (const [x, w, c] of [[250, 120, '#d8d684'], [380, 90, '#9acb74'], [610, 130, '#e2d38a'], [760, 90, '#8cc07c']]) { const y = A.h(x) + 6; g.beginPath(); g.moveTo(x - w / 2, y + 6); g.quadraticCurveTo(x, y - 7, x + w / 2, y + 4); g.lineTo(x + w * 0.62, y + 34); g.lineTo(x - w * 0.62, y + 36); g.closePath(); fill(g, c); g.save(); g.clip(); for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(x + i * w * 0.08, y - 8); g.lineTo(x + i * w * 0.12, y + 40); line(g, 'rgba(90,120,60,0.28)', 1.2); } g.restore(); } g.restore();
  for (let i = 0; i < 70; i++) { const x = hash(i, 90) * W, y = A.h(x) + 1 + (i % 5) * 1.4; tiny(g, x, y, 4 + hash(i, 91) * 5, i % 2 ? '#6fae80' : '#7fba86'); }
  mill(g, 452, A.h(452) + 5, 0.62); house(g, 414, A.h(414) + 9, 0.8, '#5f7fc0'); house(g, 492, A.h(492) + 10, 0.95, '#c8705c'); house(g, 520, A.h(520) + 14, 0.75, '#5f7fc0'); house(g, 392, A.h(392) + 15, 0.65, '#c8705c');
  B.path(); fill(g, grad(g, 0, 318, 0, 390, 0, '#94cc74', 1, '#79b765')); B.path(); line(g, 'rgba(240,255,190,0.5)', 1.6);
  g.save(); B.path(); g.clip(); // 里へつづく小川
  g.beginPath(); g.moveTo(548, 316); g.bezierCurveTo(600, 334, 500, 340, 566, 352); g.bezierCurveTo(620, 362, 640, 366, 610, 384); g.lineTo(690, 384); g.bezierCurveTo(690, 362, 650, 354, 600, 346); g.bezierCurveTo(550, 338, 630, 334, 556, 316); g.closePath(); fill(g, grad(g, 0, 318, 0, 380, 0, '#d8f2ff', 1, '#6fb8e4')); line(g, '#5a9a74', 1.4);
  for (let i = 0; i < 90; i++) { const x = hash(i, 100) * W, y = B.h(x) + 5 + hash(i, 101) * 30; g.beginPath(); leaf(g, x, y, x + 8, y - 3, x + 18, y, 1.3); fill(g, i % 2 ? 'rgba(232,255,176,0.4)' : 'rgba(54,120,74,0.26)'); } g.restore();
  for (let i = 0; i < 44; i++) { const x = hash(i, 110) * W; if (x > 530 && x < 660) continue; tiny(g, x, B.h(x) + 3 + (i % 4) * 2, 8 + hash(i, 111) * 9, i % 3 ? '#4f9a62' : '#62a964'); }
  // 中ほどの木
  tree(g, 236, 368, 0.5, 11); tree(g, 306, 362, 0.38, 12); tree(g, 728, 366, 0.46, 13); tree(g, 800, 370, 0.56, 14);
  // 戦う場所の草地
  C.path(); fill(g, grad(g, 0, 350, 0, H, 0, '#a9d968', 0.35, '#8ccb5c', 1, '#5aa552')); C.path(); line(g, 'rgba(250,255,200,0.7)', 2);
  g.save(); C.path(); g.clip(); ground(g, W, H); g.restore();
  fence(g, C, 120, 330); fence(g, C, 700, 850);
  tree(g, 74, 392, 1.02, 21); tree(g, -8, 408, 1.24, 22); tree(g, 900, 392, 1.04, 23); tree(g, 978, 410, 1.26, 24);
  for (const [x, y, s, q] of [[150, 390, 0.9, 1], [196, 383, 0.6, 2], [380, 377, 0.62, 3], [470, 380, 0.52, 4], [640, 378, 0.6, 5], [828, 386, 0.86, 6], [776, 380, 0.58, 7]]) bush(g, x, y, s, q);
}

export function tiny(g, x, y, r, c) { oval(g, x, y - r * 0.5, r * 0.8, r * 0.75); fill(g, c); oval(g, x - r * 0.2, y - r * 0.75, r * 0.45, r * 0.35); fill(g, sh(c, 0.3)); }
export function house(g, x, y, s, roof) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = grad(g, -9, 0, 9, 0, 0, '#fff4d8', 1, '#d8c4a8'); g.fillRect(-9, -11, 18, 12); g.fillStyle = '#7a5238'; g.fillRect(-2, -6, 4, 7); g.fillStyle = '#ffd97a'; g.fillRect(-7, -8, 3, 3); g.fillRect(4, -8, 3, 3);
  g.beginPath(); g.moveTo(-12, -10); g.lineTo(-6, -20); g.lineTo(6, -20); g.lineTo(12, -10); g.closePath(); fill(g, grad(g, -9, -20, 9, -10, 0, sh(roof, 0.3), 1, sh(roof, -0.2))); line(g, 'rgba(40,50,80,0.55)', 0.8); g.fillStyle = '#a8806c'; g.fillRect(4, -24, 3, 6); g.restore();
}
function mill(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-13, 0); g.lineTo(-8, -48); g.lineTo(8, -48); g.lineTo(13, 0); g.closePath(); fill(g, grad(g, -12, 0, 12, 0, 0, '#fffaf0', 1, '#cdbfae')); line(g, 'rgba(60,60,90,0.5)', 1); g.beginPath(); g.moveTo(-11, -46); g.quadraticCurveTo(0, -68, 11, -46); g.closePath(); fill(g, '#5f7fc0'); line(g, 'rgba(40,50,80,0.6)', 1); g.fillStyle = '#7a5238'; g.fillRect(-3, -10, 6, 10);
  g.translate(0, -48); g.rotate(0.5); for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.rect(3, -1, 30, 8); fill(g, 'rgba(255,252,240,0.95)'); line(g, '#8a7460', 1); for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(3 + k * 6, -1); g.lineTo(3 + k * 6, 7); line(g, '#b8a48c', 0.6); } } g.restore();
}
export function fence(g, C, x0, x1) {
  const n = Math.round((x1 - x0) / 26), Y = x => C.h(x) + 11; for (const d of [-13, -6]) { g.beginPath(); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); g.lineTo(x, Y(x) + d + (hash(i, d) - 0.5) * 2); } line(g, INK, 4.6); line(g, '#b98d5e', 2.8); }
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = Y(x); g.beginPath(); g.moveTo(x - 3, y + 2); g.lineTo(x - 3, y - 17); g.lineTo(x, y - 20); g.lineTo(x + 3, y - 17); g.lineTo(x + 3, y + 2); g.closePath(); fill(g, grad(g, x - 3, 0, x + 3, 0, 0, '#dcb27e', 1, '#94683f')); line(g, INK, 1); }
}
/** 葉のかたまり。外のふちどり → 暗い葉 → 明るい葉の順に、一枚ずつ重ねる */
export function foliage(g, L, c, seed, unit) {
  const all = d => { g.beginPath(); for (const [x, y, r] of L) { const n = Math.round(9 + r * 0.22), R = r + d; g.moveTo(x + R, y); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, u = (i + 1) / n * TAU, b = R * (1.13 + hash(i, x + y) * 0.1); g.quadraticCurveTo(x + cos(t) * b, y + sin(t) * b, x + cos(u) * R, y + sin(u) * R); } } };
  all(1.6); fill(g, INK); all(0); fill(g, sh(c, -0.28));
  g.save(); all(0); g.clip();
  L.forEach(([x, y, r], j) => {
    const q = g.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r * 1.1); q.addColorStop(0, sh(c, 0.16)); q.addColorStop(0.6, c); q.addColorStop(1, sh(c, -0.3)); oval(g, x, y, r * 0.98); fill(g, q);
    const n = Math.round(26 + r * 1.5); for (let i = 0; i < n; i++) { const t = hash(i, seed + j) * TAU, d = Math.sqrt(hash(i, seed + j + 30)) * r * 0.98, px = x + cos(t) * d, py = y + sin(t) * d, li = -(cos(t) * 0.55 + sin(t) * 0.85) * d / r + (hash(i, 5) - 0.5) * 0.5, a = t * 0.4 + hash(i, 6) * 2 - 1, w = unit * (0.8 + hash(i, 7) * 0.6); g.beginPath(); leaf(g, px - cos(a) * w, py - sin(a) * w, px, py - w * 0.3, px + cos(a) * w, py + sin(a) * w, w * 0.75); fill(g, li > 0.45 ? sh(c, 0.52) : li > 0.12 ? sh(c, 0.26) : li > -0.25 ? sh(c, -0.06) : sh(c, -0.4)); }
  }); g.restore();
}
export function tree(g, x, y, s, seed, col, fruit = true) {
  g.save(); g.translate(x, y); g.scale(s, s); const far = s < 0.7, c = col || (far ? '#5fa866' : seed % 2 ? '#4f9d4e' : '#479250');
  oval(g, 8, 2, 62, 10); fill(g, 'rgba(24,50,50,0.26)');
  const T = () => { g.beginPath(); g.moveTo(-22, 5); g.quadraticCurveTo(-9, -8, -10, -48); g.quadraticCurveTo(-13, -74, -36, -92); g.lineTo(-26, -98); g.quadraticCurveTo(-6, -86, -2, -72); g.quadraticCurveTo(6, -90, 28, -100); g.lineTo(35, -92); g.quadraticCurveTo(12, -76, 10, -48); g.quadraticCurveTo(10, -10, 25, 5); g.quadraticCurveTo(14, 1, 8, 6); g.quadraticCurveTo(0, 0, -7, 7); g.quadraticCurveTo(-12, 1, -22, 5); g.closePath(); };
  T(); fill(g, grad(g, -14, 0, 14, 0, 0, '#b58657', 0.5, '#8a5f3e', 1, '#583a34')); g.save(); T(); g.clip(); for (let i = 0; i < 22; i++) { const u = -14 + hash(i, seed) * 28, v = -86 + hash(i, seed + 1) * 84; g.beginPath(); leaf(g, u, v, u + 2, v + 9, u - 1, v + 20, 1.4); fill(g, i % 3 ? 'rgba(50,28,38,0.42)' : 'rgba(255,226,170,0.4)'); } g.restore(); T(); line(g, INK, 2 / Math.sqrt(s));
  const L = [[-46, -92, 28], [44, -94, 29], [-28, -78, 21], [26, -78, 21], [-34, -124, 32], [36, -126, 31], [0, -104, 32], [0, -146, 35]].map(([a, b, r], i) => [a + (hash(i, seed + 2) - 0.5) * 12, b + (hash(i, seed + 3) - 0.5) * 10, r * (0.92 + hash(i, seed + 4) * 0.18)]);
  foliage(g, L, c, seed, far ? 6 : 4.6);
  if (!far && fruit) for (let i = 0; i < 9; i++) { const a = -56 + hash(i, seed + 5) * 112, b = -140 + hash(i, seed + 6) * 62; oval(g, a, b, 3.6); fill(g, seed % 2 ? '#f0705c' : '#ffc84e'); line(g, INK, 1); oval(g, a - 1.1, b - 1.2, 1.1); fill(g, '#fff6e0'); }
  g.restore();
}
export function flower(g, x, y, r, c, seed = 0) { for (let k = 0; k < 5; k++) { const t = k / 5 * TAU + seed; oval(g, x + cos(t) * r * 0.75, y + sin(t) * r * 0.62, r * 0.6, r * 0.46, t); fill(g, c); line(g, 'rgba(70,50,90,0.4)', max(0.4, r * 0.12)); } oval(g, x, y, r * 0.36, r * 0.32); fill(g, '#ffc83e'); }
const PETAL = ['#ffffff', '#ffb8cc', '#fff0a0', '#c6b8ff'];
export function bush(g, x, y, s, seed, col = '#58a852', blooms = 7) {
  g.save(); g.translate(x, y); g.scale(s, s); oval(g, 4, 2, 36, 7); fill(g, 'rgba(24,50,50,0.26)');
  foliage(g, [[-19, -10, 14], [19, -10, 14], [-8, -20, 16], [10, -19, 16], [0, -9, 14]], col, seed + 60, 3.6);
  for (let i = 0; i < blooms; i++) flower(g, -24 + hash(i, seed + 8) * 48, -28 + hash(i, seed + 9) * 24, 4, PETAL[seed % 4], i); g.restore();
}
function ground(g, W, H) {
  // 日なたと日かげ
  for (let i = 0; i < 46; i++) { const x = hash(i, 200) * W, y = 380 + hash(i, 201) * 210; g.save(); g.translate(x, y); g.scale(1, 0.2); glow(g, 0, 0, 80 + hash(i, 202) * 100, i % 2 ? '#d8f48c' : '#3f8e58', i % 2 ? 0.34 : 0.26); g.restore(); }
  // 踏みならされた土
  const dirt = (x, y, rx, ry, k) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, r = 1 + sin(t * 5 + k) * 0.05 + sin(t * 11 + k * 2) * 0.05; g.lineTo(x + cos(t) * rx * r, y + sin(t) * ry * r); } g.closePath(); };
  for (const [x, y, rx, ry, k] of [[222, 452, 178, 27, 1], [700, 458, 214, 32, 2], [466, 462, 130, 15, 3]]) { dirt(x, y, rx, ry, k); g.globalAlpha = 0.5; fill(g, '#cfc27e'); dirt(x, y + 1, rx * 0.84, ry * 0.76, k + 1); fill(g, '#e2d198'); g.globalAlpha = 1; }
  for (let i = 0; i < 60; i++) { const x = 60 + hash(i, 210) * 840, y = 434 + hash(i, 211) * 46; oval(g, x, y, 2 + hash(i, 212) * 2.4, 1.1); fill(g, i % 2 ? 'rgba(120,96,64,0.4)' : 'rgba(255,250,220,0.6)'); }
  // 草の葉。奥は細かく、手前は長い。土の上はまばらに
  const N = 1700; for (let i = 0; i < N; i++) {
    const v = i / N, y = 366 + v ** 1.25 * 238, x = hash(i, 220) * (W + 40) - 20, z = 0.45 + v * 0.95, bare = [[222, 452, 168, 24], [700, 458, 204, 28]].some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 < 1); if (bare && i % 7) continue;
    const h = (6 + hash(i, 221) * 7) * z, l = (hash(i, 222) - 0.5) * 9 * z; g.beginPath(); leaf(g, x, y, x + l * 0.2, y - h * 0.6, x + l, y - h, 1.5 * z); fill(g, ['#6fb850', '#58a24e', '#b8e274', '#8ed05c', '#4a9450'][i % 5]);
  }
  for (let i = 0; i < 44; i++) { const x = hash(i, 230) * W, y = 384 + hash(i, 231) * 196, z = 0.55 + (y - 384) / 260; if (y > 425 && y < 486 && x > 60 && x < 900) continue; const h = 9 * z; for (const q of [-1, 0, 1]) { const a = x + q * 6 * z, b = y - (q ? 0 : 4 * z); g.beginPath(); g.moveTo(a, b + 1); g.lineTo(a, b - h); line(g, '#3f8a4a', 1.1 * z); flower(g, a, b - h, 3.8 * z, PETAL[i % 4], q + i); } }
  for (const [x, y, r] of [[402, 412, 8], [416, 416, 5], [540, 500, 9], [60, 500, 11], [78, 507, 6], [860, 512, 12], [842, 520, 6], [610, 404, 6], [330, 520, 7]]) { oval(g, x + 2, y + r * 0.5, r * 1.3, r * 0.35); fill(g, 'rgba(24,50,50,0.3)'); rock(g, x, y, r, r * 0.68, '#b9b4bc', x); }
}

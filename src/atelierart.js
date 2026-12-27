// atelierart.js — 題の画面と、調合中の工房の絵。動かない層は一度だけ描いて使い回す。
import { oval, fill, line, grad, glow, star, bz, sin, cos, abs, min, max, PI, TAU } from './draw.js';

const rnd = i => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const poly = (g, pts, col, edge, w = 2) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const rrect = (g, x, y, w, h, r, col, edge, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (col) fill(g, col); if (edge) line(g, edge, lw); };

const cache = {};
function layer(key, g, W, H, paint) {
  const k = g.getTransform().a;
  if (cache[key]?.k !== k) {
    const c = document.createElement('canvas'); c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
    const a = c.getContext('2d'); a.setTransform(k, 0, 0, k, 0, 0); paint(a); cache[key] = { k, c };
  }
  g.drawImage(cache[key].c, 0, 0, W, H);
}

// ---------- 小物 ----------
function bottle(g, x, y, s, col, shape) {
  g.save(); g.translate(x, y); g.scale(s, s);
  oval(g, 0, 1, 13, 3); fill(g, 'rgba(0,0,0,0.35)');
  const body = () => {
    g.beginPath();
    if (shape === 0) { g.arc(0, -11, 11, -1.15, PI + 1.15); g.lineTo(-3.5, -30); g.lineTo(3.5, -30); g.closePath(); }
    else if (shape === 1) { g.roundRect(-8, -28, 16, 28, 5); }
    else { g.moveTo(-3.5, -30); g.lineTo(3.5, -30); g.lineTo(3.5, -22); g.lineTo(12, -2); g.quadraticCurveTo(13, 0, 10, 0); g.lineTo(-10, 0); g.quadraticCurveTo(-13, 0, -12, -2); g.lineTo(-3.5, -22); g.closePath(); }
  };
  body(); fill(g, 'rgba(190,220,255,0.22)');
  g.save(); body(); g.clip(); g.fillStyle = grad(g, 0, -18, 0, 0, 0, col, 1, '#241440'); g.fillRect(-14, -17, 28, 18); oval(g, 0, -17, 12, 2); fill(g, col); g.restore();
  body(); line(g, 'rgba(220,235,255,0.55)', 1.2);
  rrect(g, -4.5, -35, 9, 6, 2, '#b07a48', '#3a2012', 1);
  g.beginPath(); g.moveTo(-6, -15); g.quadraticCurveTo(-7, -9, -4, -5); line(g, 'rgba(255,255,255,0.7)', 2);
  g.restore();
}
function books(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [i, c, dx, w] of [[0, '#8a3a4a', -2, 66], [1, '#2f6a68', 3, 58], [2, '#5a4a9a', -4, 62]]) {
    const by = -i * 13;
    rrect(g, dx - w / 2, by - 13, w, 13, 3, c, '#1c0e24', 1.6);
    rrect(g, dx - w / 2 + 5, by - 10, w - 8, 7, 2, '#f4e6c4');
    g.fillStyle = '#e8b848'; g.fillRect(dx - w / 2 + 2, by - 12, 3, 11);
  }
  g.restore();
}
function herbs(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 0); line(g, '#c8a060', 1.5);
  for (let i = 0; i < 11; i++) {
    const a = PI / 2 + (i - 5) * 0.13, l = 30 + rnd(i + x) * 22, ex = cos(a) * l, ey = sin(a) * l;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(ex * 0.4, ey * 0.6, ex, ey); line(g, '#4a6a3a', 1.6);
    for (let j = 1; j < 5; j++) { oval(g, ex * j / 4.6 + (j % 2 ? 3 : -3), ey * j / 4.6, 4.4, 2.2, a + (j % 2 ? 0.7 : -0.7)); fill(g, j % 2 ? col : '#5f8a48'); }
  }
  rrect(g, -5, -3, 10, 6, 2, '#a85a48', '#3a1a18', 1);
  g.restore();
}
function lantern(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -16); line(g, '#2a1a30', 2);
  poly(g, [-11, -12, 0, -20, 11, -12], '#c89040', '#3a2010', 1.6);
  rrect(g, -9, -12, 18, 22, 4, grad(g, 0, -12, 0, 10, 0, '#fff6c0', 1, '#ffb050'), '#3a2010', 2);
  for (const dx of [-3, 3]) { g.beginPath(); g.moveTo(dx, -12); g.lineTo(dx, 10); line(g, 'rgba(90,50,20,0.6)', 1.2); }
  rrect(g, -11, 9, 22, 5, 2, '#c89040', '#3a2010', 1.6);
  g.restore();
}
const flower = (g, x, y, r, col) => { for (let p = 0; p < 5; p++) { oval(g, x + cos(p * TAU / 5) * r, y + sin(p * TAU / 5) * r, r * 0.85); fill(g, col); } oval(g, x, y, r * 0.6); fill(g, '#ffd35c'); };

// ---------- 調合中の工房 ----------
function workshopStill(g, W, H) {
  g.fillStyle = grad(g, 0, 0, 0, H, 0, '#241838', 0.6, '#3c2842', 1, '#241422'); g.fillRect(0, 0, W, H);
  // 石積みの壁
  for (let r = 0; r < 14; r++) for (let c = -1; c < 17; c++) {
    const x = c * 64 + (r % 2) * 32, y = r * 34;
    rrect(g, x + 2, y + 2, 60, 30, 6, `rgba(${120 + rnd(r * 31 + c) * 40},${90 + rnd(r * 7 + c) * 30},${130 + rnd(c * 13 + r) * 30},0.18)`, 'rgba(10,4,20,0.35)', 1.5);
  }
  // 月の見える丸窓
  const wx = 214, wy = 156;
  glow(g, wx, wy, 190, '#8ab0ff', 0.45);
  g.save(); oval(g, wx, wy, 112); g.clip();
  g.fillStyle = grad(g, 0, wy - 112, 0, wy + 112, 0, '#101848', 0.7, '#4a3a8a', 1, '#c87a90'); g.fillRect(wx - 120, wy - 120, 240, 240);
  for (let i = 0; i < 80; i++) { star(g, wx - 110 + rnd(i) * 220, wy - 110 + rnd(i + 50) * 170, 0.8 + rnd(i + 9) * 2.4, 0.4, 4); fill(g, `rgba(255,250,220,${0.35 + rnd(i + 3) * 0.6})`); }
  glow(g, wx + 46, wy - 48, 70, '#fff0c0', 0.8); g.save(); g.beginPath(); g.arc(wx + 46, wy - 48, 24, 0, TAU); g.arc(wx + 58, wy - 56, 21, 0, TAU, true); g.clip('evenodd'); oval(g, wx + 46, wy - 48, 24); fill(g, '#fff6d8'); g.restore();
  for (const [base, col] of [[wy + 58, '#3a2a6a'], [wy + 82, '#221a48']]) { g.beginPath(); g.moveTo(wx - 120, wy + 130); for (let x = -120; x <= 120; x += 20) g.lineTo(wx + x, base + sin(x * 0.04 + base) * 14); g.lineTo(wx + 120, wy + 130); fill(g, col); }
  g.restore();
  oval(g, wx, wy, 112); line(g, '#2a1424', 20); oval(g, wx, wy, 112); line(g, '#8a5a3a', 13); oval(g, wx, wy, 107); line(g, '#d8a868', 2);
  g.beginPath(); g.moveTo(wx - 112, wy); g.lineTo(wx + 112, wy); g.moveTo(wx, wy - 112); g.lineTo(wx, wy + 112); line(g, '#6a4030', 7); line(g, '#b88858', 1.6);
  // 棚と瓶
  const shelf = (x, y, w) => { rrect(g, x, y, w, 12, 3, grad(g, 0, y, 0, y + 12, 0, '#a8704a', 1, '#5a3426'), '#24100c', 2); for (const dx of [14, w - 22]) poly(g, [x + dx, y + 12, x + dx + 8, y + 12, x + dx + 2, y + 30], '#4a2a20'); };
  const cols = ['#5ae0c8', '#ff7a8a', '#ffd35c', '#8a9aff', '#c890ff', '#7ae070'];
  for (const [x, y, w, n] of [[-6, 300, 104, 3], [-6, 382, 92, 3], [352, 74, 190, 6], [366, 190, 170, 5], [720, 88, 250, 8]]) {
    shelf(x, y, w);
    for (let i = 0; i < n; i++) { const bx = x + 18 + i * (w - 30) / Math.max(1, n - 1) * 0.94, c = cols[(i + y) % 6]; glow(g, bx, y - 14, 26, c, 0.35); bottle(g, bx, y, 0.85 + rnd(i + y) * 0.35, c, (i + (x > 0 ? 1 : 0)) % 3); }
  }
  // 梁と、つるした薬草
  rrect(g, -10, -8, W + 20, 30, 4, grad(g, 0, -8, 0, 22, 0, '#7a4a30', 1, '#3a2018'), '#1c0c08', 3);
  for (let x = 30; x < W; x += 120) { g.beginPath(); g.moveTo(x, 4); g.quadraticCurveTo(x + 40, 10, x + 90, 2); line(g, 'rgba(20,8,4,0.4)', 1.5); }
  for (const [x, c] of [[34, '#8ac060'], [96, '#c89ad8'], [356, '#e0b860'], [612, '#8ac060'], [668, '#e88a8a'], [928, '#c89ad8']]) herbs(g, x, 38, 0.95, c);
  // 床と作業台
  g.fillStyle = grad(g, 0, 496, 0, H, 0, '#6a4030', 1, '#2a1410'); g.fillRect(0, 496, W, H - 496);
  g.fillStyle = '#c08a58'; g.fillRect(0, 496, W, 4);
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 66, 500); g.lineTo(i * 66 - 60 + i * 8, H); line(g, 'rgba(16,6,4,0.4)', 2); }
}
/** 調合の画面の後ろに敷く。大釜は左の魔法陣の下に置く */
export function drawWorkshop(g, f, W, H, cauldron = null) {
  layer('workshop', g, W, H, a => workshopStill(a, W, H));
  // ランプのゆらぎ
  for (const [x, y] of [[372, 128], [20, 132], [944, 190]]) { glow(g, x, y + 2, 92 + sin(f * 0.09 + x) * 5, '#ffb060', 0.5 + sin(f * 0.13 + x) * 0.06); lantern(g, x, y, 1.15); }
  if (!cauldron) return vignette(g, W, H);
  // 釜の光と、立ちのぼる星
  const cx = 214, cy = 540;
  glow(g, cx, cy - 190, 260, '#5ad8c8', 0.26 + sin(f * 0.04) * 0.05);
  glow(g, cx, cy - 56, 150, '#9ffff0', 0.55);
  cauldron(g, cx, cy, 11, f);
  for (let i = 0; i < 46; i++) {
    const u = (f * 0.0035 + rnd(i)) % 1, x = cx + sin(i * 2.4 + f * 0.015) * (24 + u * 170), y = cy - 70 - u * 440;
    star(g, x, y, (1 - u) * (3 + rnd(i + 7) * 6), 0.35, 4); fill(g, i % 3 ? '#d8fff4' : '#ffe89a');
  }
  vignette(g, W, H);
}
function vignette(g, W, H) {
  const v = g.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, W * 0.65);
  v.addColorStop(0, 'rgba(12,4,28,0)'); v.addColorStop(1, 'rgba(12,4,28,0.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

// ---------- 題の画面 ----------
const ridge = (g, W, H, base, amp, col, seed, step = 14) => {
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W + step; x += step) g.lineTo(x, base - abs(sin(x * 0.0062 + seed)) * amp - abs(sin(x * 0.021 + seed * 3)) * amp * 0.28);
  g.lineTo(W, H); g.closePath(); fill(g, col);
};
const pine = (g, x, y, s, col) => { for (let i = 0; i < 3; i++) poly(g, [x - (13 - i * 3) * s, y - i * 10 * s, x, y - (22 + i * 11) * s, x + (13 - i * 3) * s, y - i * 10 * s], col); };
function house(g, x, y, s, roof) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly(g, [-16, 0, -16, -20, 16, -20, 16, 0], '#4a3460', '#241440', 1.2);
  poly(g, [-21, -19, 0, -37, 21, -19], roof, '#241440', 1.2);
  for (const dx of [-8, 6]) { g.fillStyle = '#ffe28a'; g.fillRect(dx - 3, -14, 6, 8); }
  g.restore(); glow(g, x, y - 10 * s, 22 * s, '#ffcf6a', 0.55);
}
function atelierHouse(g, x, y) {
  const E = '#1c0e2c';
  glow(g, x, y - 90, 170, '#ffb070', 0.3);
  // 塔
  rrect(g, x + 44, y - 170, 56, 170, 6, grad(g, x + 44, 0, x + 100, 0, 0, '#d8b8a0', 1, '#6a4a6a'), E, 3);
  poly(g, [x + 36, y - 166, x + 72, y - 232, x + 108, y - 166], grad(g, x + 36, 0, x + 108, 0, 0, '#6a62b8', 1, '#2a2260'), E, 3);
  star(g, x + 72, y - 238, 9, 0.5); fill(g, '#ffd95a'); line(g, E, 1.5);
  // 母屋
  rrect(g, x - 88, y - 100, 140, 100, 4, grad(g, x - 88, 0, x + 52, 0, 0, '#f0d4b0', 1, '#9a6a78'), E, 3);
  for (const dx of [-88, -40, 8, 52]) { g.beginPath(); g.moveTo(x + dx, y - 100); g.lineTo(x + dx, y); line(g, '#6a3a34', 6); }
  g.beginPath(); g.moveTo(x - 88, y - 56); g.lineTo(x + 52, y - 56); line(g, '#6a3a34', 5);
  poly(g, [x - 112, y - 94, x - 18, y - 182, x + 70, y - 94], grad(g, 0, y - 182, 0, y - 94, 0, '#7a5ab0', 1, '#3a2468'), E, 3);
  for (let r = 0; r < 5; r++) { const yy = y - 106 - r * 14, half = 80 - r * 15; for (let t = -half; t < half; t += 13) { g.beginPath(); g.arc(x - 20 + t, yy, 6.5, 0, PI); line(g, 'rgba(20,8,40,0.45)', 1.3); } }
  rrect(g, x - 74, y - 178, 20, 46, 3, '#7a5060', E, 2.4);
  // 丸窓と窓と扉
  const win = (wx, wy, r) => { glow(g, wx, wy, r * 3.2, '#ffd070', 0.75); oval(g, wx, wy, r); fill(g, grad(g, 0, wy - r, 0, wy + r, 0, '#fffbd8', 1, '#ffbc58')); line(g, '#5a2e28', 4); g.beginPath(); g.moveTo(wx - r, wy); g.lineTo(wx + r, wy); g.moveTo(wx, wy - r); g.lineTo(wx, wy + r); line(g, '#5a2e28', 2); };
  win(x - 18, y - 130, 16); win(x - 62, y - 34, 13); win(x + 72, y - 122, 12); win(x + 72, y - 60, 12);
  g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x - 30, y - 34); g.quadraticCurveTo(x - 10, y - 58, x + 10, y - 34); g.lineTo(x + 10, y); g.closePath(); fill(g, grad(g, x - 30, 0, x + 10, 0, 0, '#a86a40', 1, '#5a3422')); line(g, E, 3);
  oval(g, x + 2, y - 22, 3); fill(g, '#ffd95a');
  // つた
  for (let i = 0; i < 70; i++) { const u = i / 70, vx = x + 96 - u * 26 + sin(u * 14) * 10, vy = y - u * 160; oval(g, vx + rnd(i) * 10 - 5, vy, 5.5, 3.5, rnd(i + 2) * 3); fill(g, i % 3 ? '#3f7a58' : '#5a9a68'); if (i % 11 === 3) flower(g, vx, vy, 3, '#f0c8ff'); }
}
function titleStill(g, W, H) {
  g.fillStyle = grad(g, 0, 0, 0, 470, 0, '#0c0c34', 0.3, '#24206a', 0.55, '#56408c', 0.78, '#c8708a', 1, '#ffc88a'); g.fillRect(0, 0, W, H);
  // 天の川
  g.save(); g.translate(430, 150); g.rotate(-0.42);
  for (let i = 0; i < 16; i++) { const x = -520 + i * 70; g.save(); g.translate(x, sin(i * 1.7) * 22); g.scale(1.8, 0.75); glow(g, 0, 0, 70 + rnd(i) * 50, ['#8a7ae0', '#5a9ad8', '#c878b8'][i % 3], 0.24); g.restore(); }
  for (let i = 0; i < 1100; i++) { const x = -540 + rnd(i) * 1080, y = (rnd(i + 1) - 0.5) * (rnd(i + 2) * 170) + sin(x * 0.012) * 14; g.fillStyle = `rgba(255,${238 + rnd(i + 3) * 17},${210 + rnd(i + 4) * 45},${0.2 + rnd(i + 5) * 0.6})`; const r = rnd(i + 6) < 0.97 ? 1 : 2.2; g.fillRect(x, y, r, r); }
  g.restore();
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,248,224,${0.25 + rnd(i + 70) * 0.55})`; const r = 0.8 + rnd(i + 71) * 1.3; g.fillRect(rnd(i + 72) * W, rnd(i + 73) * 320, r, r); }
  // 三日月
  glow(g, 100, 92, 110, '#fff0c0', 0.55); g.save(); g.beginPath(); g.arc(100, 92, 30, 0, TAU); g.arc(114, 82, 27, 0, TAU, true); g.clip('evenodd'); oval(g, 100, 92, 30); fill(g, grad(g, 80, 70, 120, 120, 0, '#fffdf0', 1, '#ffd890')); g.restore();
  // 雲
  for (const [cx, cy, s, c] of [[150, 300, 1.2, 'rgba(230,140,170,0.35)'], [520, 340, 1.6, 'rgba(255,190,150,0.4)'], [860, 288, 1.1, 'rgba(190,130,200,0.4)']]) for (let i = 0; i < 9; i++) { g.save(); g.translate(cx + (i - 4) * 28 * s, cy + rnd(i + cx) * 14); g.scale(2, 0.55); glow(g, 0, 0, 30 * s, c, 1); g.restore(); }
  // 遠い山(雪の頂)と霧
  ridge(g, W, H, 432, 112, grad(g, 0, 320, 0, 440, 0, '#8a78b8', 1, '#c0809a'), 0.6);
  ridge(g, W, H, 456, 70, grad(g, 0, 386, 0, 460, 0, '#5c4c90', 1, '#8a5c8c'), 2.4);
  g.fillStyle = grad(g, 0, 400, 0, 470, 0, 'rgba(255,200,170,0)', 1, 'rgba(255,200,170,0.4)'); g.fillRect(0, 400, W, 70);
  // 森と村
  ridge(g, W, H, 486, 40, '#3a3068', 4.1);
  for (let i = 0; i < 80; i++) { const x = rnd(i + 200) * W; pine(g, x, 466 + rnd(i + 201) * 26, 0.5 + rnd(i + 202) * 0.5, i % 2 ? '#2c2656' : '#342c62'); }
  for (let i = 0; i < 11; i++) house(g, 432 + i * 30 + rnd(i) * 12, 486 + sin(i * 1.9) * 10, 0.62 + rnd(i + 5) * 0.3, ['#8a4a68', '#4a5a98', '#6a3a78'][i % 3]);
  // 丘と工房
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, 500); g.quadraticCurveTo(200, 470, 420, 516); g.quadraticCurveTo(640, 548, 760, 500); g.quadraticCurveTo(860, 466, W, 480); g.lineTo(W, H); g.closePath(); fill(g, grad(g, 0, 470, 0, H, 0, '#2f4a58', 1, '#16222e'));
  g.save(); g.translate(868, 512); g.scale(0.72, 0.72); atelierHouse(g, 0, 0); g.restore();
  for (const [x, y, s] of [[944, 524, 1.7], [968, 540, 1.3], [712, 506, 0.9], [20, 522, 1.6], [54, 512, 1.1]]) pine(g, x, y, s, '#1c3440');
  // 石畳のテラス
  g.beginPath(); g.moveTo(-10, 548); g.quadraticCurveTo(360, 508, 700, 560); g.lineTo(720, H + 10); g.lineTo(-10, H + 10); g.closePath(); fill(g, grad(g, 0, 520, 0, H, 0, '#6a5a80', 1, '#2e2440')); line(g, '#1c1030', 3);
  g.save(); g.clip();
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { const x = c * 54 + (r % 2) * 27 - 20, y = 530 + r * 18; rrect(g, x, y, 49, 15, 7, `rgba(255,236,255,${0.05 + rnd(r * 17 + c) * 0.12})`, 'rgba(20,8,40,0.4)', 1.4); }
  glow(g, 380, 556, 230, '#7ff0d8', 0.45);
  g.restore();
}
function titleProps(g) {
  books(g, 510, 584, 1.15); bottle(g, 505, 545, 1.05, '#c890ff', 0);
  bottle(g, 562, 590, 1.55, '#ff7a8a', 2); bottle(g, 598, 594, 1.15, '#ffd35c', 1); bottle(g, 56, 590, 1.4, '#5ae0c8', 0);
}
/** 夜空と景色 */
export function drawTitleBack(g, f, W, H) {
  layer('title', g, W, H, a => titleStill(a, W, H));
  for (let i = 0; i < 46; i++) { const a = abs(sin(f * 0.018 + i * 1.3)); g.globalAlpha = a; star(g, rnd(i + 300) * W, rnd(i + 301) * 300, 2 + rnd(i + 302) * 4, 0.28, 4); fill(g, '#fff8d8'); }
  g.globalAlpha = 1;
  // 流れ星
  const k = (f % 420) / 60; if (k < 1) { const x = 620 - k * 330, y = 16 + k * 130; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 35); line(g, grad(g, x, y, x + 90, y - 35, 0, `rgba(255,250,220,${1 - k})`, 1, 'rgba(255,250,220,0)'), 2.4); }
  // 煙
  for (let i = 0; i < 4; i++) { const u = (f * 0.0032 + i / 4) % 1; oval(g, 822 + sin(u * 5) * 10 - u * 20, 377 - u * 70, 5 + u * 13); fill(g, `rgba(220,206,255,${0.3 * (1 - u)})`); }
}

// 釜から題字の下へ昇る星の流れ
const PATH = [372, 474, 446, 372, 404, 190, 500, 112];
const at = u => { const v = 1 - u, [a, b, c, d, e, h, i, j] = PATH; return [v * v * v * a + 3 * v * v * u * c + 3 * v * u * u * e + u * u * u * i, v * v * v * b + 3 * v * v * u * d + 3 * v * u * u * h + u * u * u * j]; };
export function drawVortex(g, f) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [off, col, w] of [[0, 'rgba(120,255,230,', 20], [2.1, 'rgba(255,220,120,', 12], [4.2, 'rgba(190,150,255,', 14]]) {
    const up = [], down = [];
    for (let k = 0; k <= 60; k++) {
      const u = k / 60, [x, y] = at(u), r = 14 + u * 46, cx = x + cos(u * 10 - f * 0.035 + off) * r, cy = y + sin(u * 10 - f * 0.035 + off) * r * 0.42;
      const h = sin(u * PI) * w * 0.5; up.push([cx, cy - h]); down.push([cx, cy + h]);
    }
    for (const [grow, al] of [[1, 0.22], [0.35, 0.5]]) {
      g.beginPath();
      up.forEach(([x, y], k) => { const m = (y + down[k][1]) / 2; g.lineTo(x, m + (y - m) * grow); });
      for (let k = down.length - 1; k >= 0; k--) { const m = (up[k][1] + down[k][1]) / 2; g.lineTo(down[k][0], m + (down[k][1] - m) * grow); }
      g.closePath(); fill(g, grad(g, PATH[0], PATH[1], PATH[6], PATH[7], 0, col + '0)', 0.3, col + al + ')', 0.75, col + al + ')', 1, col + '0)'));
    }
  }
  for (let i = 0; i < 70; i++) { const u = (f * 0.0024 + rnd(i)) % 1, [x, y] = at(u), r = (10 + u * 52) * rnd(i + 1), a = i * 2.4 + f * 0.03; star(g, x + cos(a) * r, y + sin(a) * r * 0.55, (2 + rnd(i + 2) * 6) * sin(u * PI) + 0.3, 0.3, 4); fill(g, i % 3 ? '#fff0b0' : '#b8fff0'); }
  g.restore();
}
/** 流れに乗って回る素材。icons は読み込み済みの画像 */
export function drawFloating(g, f, icons) {
  icons.forEach((im, i) => {
    if (!im.complete || !im.naturalWidth) return;
    const u = (f * 0.0011 + i / icons.length) % 1, [x, y] = at(u), r = 30 + u * 44, a = i * 1.9 + f * 0.018, s = 22 + sin(u * PI) * 20;
    g.save(); g.globalAlpha = min(1, sin(u * PI) * 1.8); g.translate(x + cos(a) * r, y + sin(a) * r * 0.5); g.rotate(sin(f * 0.02 + i) * 0.4);
    glow(g, 0, 0, s, '#fff4c0', 0.6); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore();
  });
}
/** 手前の小物と草花、舞う光 */
export function drawTitleFront(g, f, W, H) {
  layer('titlefront', g, W, H, a => {
    titleProps(a);
    for (let i = 0; i < 120; i++) {
      const x = rnd(i + 400) * W; if (x > 110 && x < 640 && i % 4) continue;
      const y = H + 4 - rnd(i + 401) * 12, h = 14 + rnd(i + 402) * 36, s = (rnd(i + 403) - 0.5) * 14;
      a.beginPath(); a.moveTo(x - 3, y + 8); a.quadraticCurveTo(x, y - h * 0.5, x + s, y - h); a.quadraticCurveTo(x + 2, y - h * 0.4, x + 4, y + 8); fill(a, i % 3 ? '#1c3a44' : '#2f5650');
      if (i % 5 === 0) flower(a, x + s, y - h, 3.4, i % 2 ? '#d8c0ff' : '#fff0f8');
    }
    lantern(a, 86, 530, 1.1); a.beginPath(); a.moveTo(86, 492); a.lineTo(86, 486); a.quadraticCurveTo(60, 470, 56, 500); a.lineTo(56, 580); line(a, '#2a1a30', 6);
  });
  glow(g, 86, 530, 90, '#ffb860', 0.45 + sin(f * 0.11) * 0.08);
  for (let i = 0; i < 30; i++) { const k = (f * 0.0016 + rnd(i + 500)) % 1, x = rnd(i + 501) * W + sin(f * 0.012 + i) * 26; glow(g, x, H - 10 - k * 460, 6 + (i % 3) * 3, i % 2 ? '#ffe58a' : '#a8f0ff', sin(k * PI) * 0.85); }
}

/** 題字 */
export function drawLogo(g, x, y, f) {
  glow(g, x, y, 270, '#150a34', 0.72);
  // 後ろの紋章(星図の輪)
  g.save(); g.translate(x, y - 6);
  g.save(); g.rotate(f * 0.0016);
  for (const [r, w] of [[124, 1.6], [112, 0.8]]) { oval(g, 0, 0, r); line(g, 'rgba(255,214,130,0.55)', w); }
  for (let i = 0; i < 48; i++) { g.rotate(TAU / 48); g.beginPath(); g.moveTo(0, -112); g.lineTo(0, i % 4 ? -117 : -124); line(g, 'rgba(255,214,130,0.55)', 1.2); }
  for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); star(g, 0, -118, 5, 0.3, 4, -PI / 2); fill(g, '#ffe9a8'); }
  g.restore(); g.restore();
  const word = (t, px, py, size, gap = 0) => {
    g.font = `900 ${size}px "Yu Mincho","Hiragino Mincho ProN","BIZ UDPMincho",serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.letterSpacing = gap + 'px';
    g.lineWidth = size * 0.24; g.strokeStyle = '#170a2e'; g.strokeText(t, px, py + size * 0.1); g.strokeText(t, px, py);
    g.lineWidth = size * 0.15; g.strokeStyle = grad(g, 0, py - size, 0, py + size * 0.2, 0, '#fff2b8', 0.5, '#d89a30', 1, '#8a4a18'); g.strokeText(t, px, py);
    g.lineWidth = size * 0.065; g.strokeStyle = '#2a1456'; g.strokeText(t, px, py);
    g.fillStyle = grad(g, 0, py - size * 0.86, 0, py + size * 0.08, 0, '#ffffff', 0.45, '#fff2c0', 0.55, '#ffc860', 1, '#f08a48'); g.fillText(t, px, py);
    g.textAlign = 'left'; g.letterSpacing = '0px';
  };
  word('ユノと', x - 78, y - 36, 44, 4); word('星の大釜', x, y + 48, 84, 2);
  // 字の上を走るつや
  const sweep = ((f * 4) % 900) - 250;
  g.save(); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.rect(x - 170, y - 22, 340, 72); g.clip(); g.translate(x - 200 + sweep, y + 14); g.rotate(0.45); g.fillStyle = grad(g, -26, 0, 26, 0, 0, 'rgba(255,255,255,0)', 0.5, 'rgba(255,255,255,0.14)', 1, 'rgba(255,255,255,0)'); g.fillRect(-26, -70, 52, 140); g.restore();
  // 大きな星と三日月
  const sx = x + 76, sy = y - 52;
  glow(g, sx, sy, 56, '#ffe58a', 0.8);
  g.beginPath(); g.arc(sx, sy, 27, 0.55, PI * 1.55); g.quadraticCurveTo(sx - 16, sy + 10, sx + 23, sy + 14); fill(g, grad(g, sx - 27, sy, sx + 20, sy + 20, 0, '#fff0a8', 1, '#d8902c')); line(g, '#170a2e', 3);
  star(g, sx + 8, sy - 3, 18 + sin(f * 0.05) * 1.6, 0.46, 5, -PI / 2 + sin(f * 0.03) * 0.2); fill(g, '#fffbe0'); line(g, '#170a2e', 3);
  for (let i = 0; i < 4; i++) { const k = (f * 0.01 + i / 4) % 1; star(g, x - 165 + i * 108, y - 8 + (i % 2) * 58, sin(k * PI) * 13 + 0.1, 0.18, 4); fill(g, '#fff'); }
  // 副題の帯
  const by = y + 96;
  for (const q of [-1, 1]) poly(g, [x + q * 188, by - 12, x + q * 226, by - 12, x + q * 212, by + 2, x + q * 226, by + 16, x + q * 188, by + 16], '#4a2468', '#e8b860', 1.5);
  rrect(g, x - 200, by - 17, 400, 30, 6, grad(g, 0, by - 17, 0, by + 13, 0, '#6a3a90', 1, '#341858'), '#f0c868', 2);
  g.font = '700 15px "Yu Mincho","Hiragino Mincho ProN",serif'; g.textAlign = 'center'; g.fillStyle = '#fff6dc'; g.fillText('採って、混ぜて、強くなる。見習い錬金術師の物語', x, by + 3); g.textAlign = 'left';
}

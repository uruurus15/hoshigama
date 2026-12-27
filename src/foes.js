// foes.js — 敵の絵。体の型ごとに待ち・攻め・やられ・歩きの専用の動きを持ち、同じ型でも敵ごとに体のつくりと持ち物を替える。
// 単位: 足もとが (0,0)。横向きの敵は左(ユノの側)を向く
// 細かさ D: 0 = 地図、1 = 戦闘、2 = 大きい窓の主。輪郭は同じで、内側の線だけが増える
import { bz, fill, line, grad, oval, leaf, star, glow, inked, stamp, sin, cos, abs, min, max, lerp, clamp, floor, PI, TAU } from './draw.js';

let D = 1, lights = [];
// ---------- 色 ----------
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixes = new Map();
const mix = (p, q, k) => { const id = p + q + k; let r = mixes.get(id); if (!r) { const u = rgb(p), v = rgb(q); r = '#' + u.map((x, i) => Math.round(x + (v[i] - x) * k).toString(16).padStart(2, '0')).join(''); if (mixes.size > 6000) mixes.clear(); mixes.set(id, r); } return r; };
/** 明るい側は生成りへ、暗い側は青むらさきへ寄せる。戻りも16進なので重ねて使える */
const sh = (c, k) => (k < 0 ? mix(c, '#1d1240', -k) : mix(c, '#fff8e4', k));
const ink = c => sh(c, -0.7);
// ---------- 形 ----------
function later(a, x, y, r, color, alpha = 0.6) { const M = a.getTransform(); lights.push([M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f, r * Math.hypot(M.a, M.b), color, alpha]); }
const poly = (a, p) => { a.beginPath(); for (let i = 0; i < p.length; i += 2) a.lineTo(p[i], p[i + 1]); a.closePath(); };
/** 点のまん中を通る、なめらかな輪 */
function blob(a, p) { const n = p.length / 2, X = i => p[(i % n) * 2], Y = i => p[(i % n) * 2 + 1]; a.beginPath(); a.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) a.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); a.closePath(); }
const clip = (a, P, fn) => { a.save(); P(); a.clip(); fn(); a.restore(); };
const at = (a, x, y, r, fn, k = 1, ky = k) => { a.save(); a.translate(x, y); if (r) a.rotate(r); if (k !== 1 || ky !== 1) a.scale(k, ky); fn(); a.restore(); };
const leaves = (a, c, w, L) => { a.beginPath(); for (const q of L) leaf(a, q[0], q[1], q[2], q[3], q[4], q[5], q[6] ?? w); fill(a, c); };
const seg = (a, c, w, ...L) => { a.beginPath(); for (const p of L) { a.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) a.lineTo(p[i], p[i + 1]); } line(a, c, w); };
const arcs = (a, c, w, ...L) => { a.beginPath(); for (const p of L) { a.moveTo(p[0], p[1]); a.quadraticCurveTo(p[2], p[3], p[4], p[5]); } line(a, c, w); };
const dots = (a, c, L) => { a.beginPath(); for (const [x, y, r, q = r] of L) { a.moveTo(x + r, y); a.ellipse(x, y, r, q, 0, 0, TAU); } fill(a, c); };
/** 立体の塗り。左上から光、右下に影の三日月、影の側のふちに照り返し。o: { d 影の幅, tex 模様, lw, ln, hi } */
function form(a, P, c, x, y, r, o = {}) {
  const d = o.d ?? r * 0.2, g = a.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.05, x, y, r * 1.35);
  g.addColorStop(0, sh(c, o.hi ?? 0.38)); g.addColorStop(0.42, c); g.addColorStop(1, sh(c, -0.3)); P(); fill(a, g);
  if (D || o.tex) clip(a, P, () => {
    o.tex?.();
    if (!D) return;
    a.save(); a.translate(-d, -d); P(); line(a, o.shade || 'rgba(40,18,92,0.2)', d * 2.3); a.restore();
    a.save(); a.translate(-r * 0.05, -r * 0.05); P(); line(a, 'rgba(190,214,255,0.3)', r * 0.09); a.restore();
    a.save(); a.translate(r * 0.07, r * 0.07); P(); line(a, 'rgba(255,252,232,0.42)', r * 0.1); a.restore();
  });
  P(); line(a, o.ln || ink(c), o.lw || 0.42);
}
const ball = (a, x, y, rx, ry, c, o = {}) => form(a, () => oval(a, x, y, rx, ry, o.r || 0), c, x, y, max(rx, ry), { d: min(rx, ry) * 0.24, ...o });
/** 毛の輪: 外へはねた房をならべる。lean は毛の流れ */
function tuftRing(a, x, y, rx, ry, n, out, lean = 0.5) { a.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * TAU - PI / 2, u = t + TAU / n * 0.5, L = out * (0.75 + 0.5 * abs(sin(i * 2.7))); const px = x + cos(t) * rx, py = y + sin(t) * ry; if (!i) { a.moveTo(px, py); } const s = cos(u) >= 0 ? 1 : -1; if (i < n) { const v = t + TAU / n, hx = x + cos(u) * (rx + L) + 0, hy = y + sin(u) * (ry + L) + L * lean; a.quadraticCurveTo(x + cos(t + TAU / n * 0.2) * (rx + L * 0.7), y + sin(t + TAU / n * 0.2) * (ry + L * 0.7), hx, hy); a.quadraticCurveTo(x + cos(u) * (rx + L * 0.1) + s * 0, y + sin(u) * (ry + L * 0.1), x + cos(v) * rx, y + sin(v) * ry); } } a.closePath(); }
/** 体の面にそった短い毛の筋 */
function furLines(a, x, y, rx, ry, c, n = 14, w = 0.16, len = 1.5) { if (!D) return; const L = []; for (let i = 0; i < n; i++) { const t = i * 2.4, r = 0.35 + 0.55 * ((i * 0.618) % 1), px = x + cos(t) * rx * r, py = y + sin(t) * ry * r, dx = cos(t) * 0.5, dy = 0.75 + sin(t) * 0.3; L.push([px, py, px + dx * len * 0.3, py + dy * len * 0.6, px + dx * len, py + dy * len]); } leaves(a, c, w, L); }
const furBall = (a, x, y, rx, ry, c, o = {}) => form(a, () => tuftRing(a, x, y, rx, ry, o.n || 14, o.out ?? 1.2, o.lean ?? 0.4), c, x, y, max(rx, ry), { d: min(rx, ry) * 0.2, ...o, tex: () => { o.tex?.(); furLines(a, x, y, rx, ry, sh(c, -0.28), o.lines || 12, 0.17, 1.6); furLines(a, x - rx * 0.2, y - ry * 0.3, rx * 0.7, ry * 0.6, sh(c, 0.4), 7, 0.14, 1.4); } });
/** 太さの変わる管(手足・尾・首・根)。p = 制御点。戻り値は u(0〜1) の位置と向き */
function limb(a, p, w0, w1, c, o = {}) {
  const N = o.n || (D ? 10 : 7), pt = u => { let q = p.slice(); while (q.length > 2) { const r = []; for (let i = 0; i + 3 < q.length; i += 2) r.push(lerp(q[i], q[i + 2], u), lerp(q[i + 1], q[i + 3], u)); q = r; } return q; };
  const A = []; for (let i = 0; i <= N; i++) A.push(pt(i / N));
  const nrm = i => { const u = A[max(0, i - 1)], v = A[min(N, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, wd = i => { const u = i / N; return lerp(w0, w1, u) * (o.bulge ? 1 + sin(u * PI) * o.bulge : 1) / 2; };
  const P = () => { a.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = nrm(i); a.lineTo(A[i][0] + x * wd(i), A[i][1] + y * wd(i)); } if (w1 > 0.8) { const [x, y] = nrm(N), t = Math.atan2(y, x); a.arc(A[N][0], A[N][1], w1 / 2, t, t - PI, true); } for (let i = N; i >= 0; i--) { const [x, y] = nrm(i); a.lineTo(A[i][0] - x * wd(i), A[i][1] - y * wd(i)); } if (w0 > 0.8) { const [x, y] = nrm(0), t = Math.atan2(-y, -x); a.arc(A[0][0], A[0][1], w0 / 2, t, t - PI, true); } a.closePath(); };
  const m = A[N >> 1], R = max(w0, w1, Math.hypot(A[N][0] - A[0][0], A[N][1] - A[0][1]) * 0.55);
  form(a, P, c, m[0], m[1], R, { d: max(w0, w1) * 0.16, ...o, tex: o.rings || o.tex ? () => { o.tex?.(); if (o.rings && D) for (let i = 1; i < o.rings; i++) { const q = pt(i / o.rings), j = Math.round(i / o.rings * N), [x, y] = nrm(j), w = wd(j); a.beginPath(); a.moveTo(q[0] + x * w, q[1] + y * w); a.quadraticCurveTo(q[0] + y * w * 0.7, q[1] - x * w * 0.7, q[0] - x * w, q[1] - y * w); line(a, o.ring || sh(c, -0.35), 0.3); } } : null });
  return u => { const q = pt(u), i = Math.round(u * N), [x, y] = nrm(i); return [q[0], q[1], Math.atan2(-x, y)]; };
}
/** 岩: 角ばった塊。上の面と影の面、割れ目 */
function rock(a, x, y, rx, ry, c, seed = 0, o = {}) {
  const n = o.n || 8, p = []; for (let i = 0; i < n; i++) { const t = i / n * TAU + 0.3 + seed, k = 0.9 + 0.14 * sin(seed * 5 + i * 2.3); const sq = v => Math.sign(v) * abs(v) ** 0.74; p.push(x + sq(cos(t)) * rx * k * 0.97, y + sq(sin(t)) * ry * k * 0.97); }
  const P = () => poly(a, p);
  form(a, P, c, x, y, max(rx, ry), { hi: 0.32, ...o, tex: () => {
    const m = [x - rx * 0.12, y - ry * 0.16]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, nx = (p[i * 2] + p[j * 2]) / 2 - x, ny = (p[i * 2 + 1] + p[j * 2 + 1]) / 2 - y, l = -(nx / rx + ny / ry * 1.3) * 0.5; a.beginPath(); a.moveTo(p[i * 2], p[i * 2 + 1]); a.lineTo(p[j * 2], p[j * 2 + 1]); a.lineTo(lerp(p[j * 2], m[0], 0.42), lerp(p[j * 2 + 1], m[1], 0.42)); a.lineTo(lerp(p[i * 2], m[0], 0.42), lerp(p[i * 2 + 1], m[1], 0.42)); a.closePath(); fill(a, l > 0 ? `rgba(255,250,228,${l * 0.42})` : `rgba(38,22,84,${-l * 0.36})`); }
    if (D) { dots(a, sh(c, -0.25), [[x + rx * 0.2, y + ry * 0.15, 0.24], [x - rx * 0.3, y + ry * 0.3, 0.18], [x + rx * 0.05, y - ry * 0.4, 0.2]]); o.tex?.(); } else o.tex?.();
  } });
}
/** 苔: 上がもこもこ、下がたれる、ひとつながりの塊 */
function moss(a, x, y, w, h, r = 0, c = '#7fae56') { at(a, x, y, r, () => { const n = max(3, Math.round(w / 1.5)), P = () => { a.beginPath(); a.moveTo(-w, 0); for (let i = 0; i < n; i++) { const u = -w + (i + 0.5) / n * w * 2, v = -w + (i + 1) / n * w * 2; a.quadraticCurveTo(u, -h * (1.5 + 0.4 * sin(i * 2.1)), v, i < n - 1 ? -h * 0.45 : 0); } for (let i = n - 1; i >= 0; i--) { const u = -w + (i + 0.5) / n * w * 2, v = -w + i / n * w * 2; a.quadraticCurveTo(u, h * (0.8 + 0.9 * abs(sin(i * 1.7 + 1))), v, h * 0.1); } a.closePath(); }; form(a, P, c, 0, 0, w, { d: h * 0.3, lw: 0.3, tex: () => D && dots(a, sh(c, 0.4), [[-w * 0.5, -h * 0.4, 0.28], [w * 0.1, -h * 0.5, 0.32], [w * 0.55, -h * 0.2, 0.26]]) }); }); }
const crack = (a, c, w, p) => { a.beginPath(); a.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) a.lineTo(p[i], p[i + 1]); line(a, c, w); };
/** 結晶の柱。面ごとに明るさを替える */
function gem(a, x, y, w, h, c, r = 0, o = {}) {
  at(a, x, y, r, () => {
    const P = () => poly(a, o.stub ? [0, -h, w, -h * 0.45, w * 0.8, h * 0.4, -w * 0.8, h * 0.4, -w, -h * 0.45] : [0, -h, w, -h * 0.28, w * 0.62, h * 0.7, 0, h, -w * 0.62, h * 0.7, -w, -h * 0.28]), b = o.stub ? h * 0.4 : h;
    P(); fill(a, grad(a, -w, -h, w, h, 0, sh(c, 0.75), 0.5, c, 1, sh(c, -0.35)));
    const e = o.stub ? -h * 0.3 : -h * 0.05, L = o.stub ? -h * 0.45 : -h * 0.28;
    poly(a, [0, -h, -w, L, -w * 0.25, e]); fill(a, 'rgba(255,255,255,0.5)'); poly(a, [0, -h, w, L, w * 0.35, e]); fill(a, sh(c, 0.2)); poly(a, [w, L, w * 0.35, e, w * 0.2, b, w * 0.62, o.stub ? b : h * 0.7]); fill(a, sh(c, -0.32));
    if (D) { seg(a, 'rgba(255,255,255,0.8)', 0.22, [0, -h, -w * 0.25, e, -w * 0.12, b * 0.9], [-w, L, -w * 0.25, e, w * 0.35, e, w, L]); if (h > 5) seg(a, 'rgba(255,255,255,0.85)', 0.4, [-w * 0.6, h * 0.05, -w * 0.5, h * 0.36]); }
    P(); line(a, ink(c), o.lw || 0.4);
  });
}
/** 炎の房。base から tip へ伸び、f でゆれる */
function flame(a, x, y, w, h, f, c0, c1, c2, lean = 0) {
  const tongue = (k, c) => { const H = h * k, W = w * (0.35 + k * 0.65), t = lean * k + sin(f * 0.18 + x) * W * 0.3; bz(a, [x - W, y, x - W * 1.25, y - H * 0.45, x + t * 0.2 - W * 0.2, y - H * 0.55, x + t, y - H, x + t * 0.3 + W * 0.35, y - H * 0.6, x + W * 1.25, y - H * 0.4, x + W, y, x + W * 0.5, y + W * 0.7, x - W * 0.5, y + W * 0.7, x - W, y]); fill(a, c); };
  tongue(1, c0); line(a, ink(c0), 0.32); tongue(0.72, c1); tongue(0.42, c2);
}
function softLeaf(a, x, y, len, w, r, c, o = {}) { at(a, x, y, r, () => { const P = () => { a.beginPath(); a.moveTo(0, 0); a.quadraticCurveTo(len * 0.35, -w, len, 0); a.quadraticCurveTo(len * 0.4, w * 0.9, 0, 0); a.closePath(); }; P(); fill(a, grad(a, 0, -w * 0.6, 0, w * 0.6, 0, sh(c, 0.35), 0.5, c, 1, sh(c, -0.25))); if (D) { leaves(a, sh(c, 0.55), 0.09, [[0, 0, len * 0.5, 0.1, len * 0.92, 0]]); arcs(a, sh(c, -0.3), 0.14, [len * 0.3, 0, len * 0.42, -w * 0.2, len * 0.5, -w * 0.36], [len * 0.5, 0, len * 0.6, -w * 0.15, len * 0.68, -w * 0.28], [len * 0.36, 0, len * 0.48, w * 0.2, len * 0.56, w * 0.32]); } P(); line(a, o.ln || ink(c), 0.32); }); }
const metalFill = (a, x0, y0, x1, y1, c) => grad(a, x0, y0, x1, y1, 0, sh(c, 0.65), 0.28, sh(c, 0.1), 0.46, sh(c, -0.28), 0.6, sh(c, 0.3), 0.8, c, 1, sh(c, -0.4));
const GOLD = '#f3bd48';
// ---------- 顔 ----------
/** 目ひとつ。q = 外側の向き。o: { iris, slit, lid(まぶたの色), white } */
function eye(a, x, y, r, q, s, o = {}) {
  const K = '#1d1030';
  if (s.hurt) { a.beginPath(); a.moveTo(x + q * r, y - r * 0.95); a.lineTo(x - q * r * 0.75, y); a.lineTo(x + q * r, y + r * 0.95); line(a, K, r * 0.48); return; }
  if (s.blink && !o.open) { a.beginPath(); a.moveTo(x - r, y); a.quadraticCurveTo(x, y + r * 0.9, x + r, y); line(a, K, r * 0.42); return; }
  const ry = r * 1.28, P = () => oval(a, x, y, r, ry), ir = o.iris || '#e8843a', fierce = o.fierce;
  P(); fill(a, grad(a, 0, y - ry, 0, y + ry, 0, '#150b26', 0.4, sh(ir, -0.6), 0.72, ir, 1, sh(ir, 0.6)));
  clip(a, P, () => {
    if (D > 1) { a.beginPath(); for (let i = 0; i < 9; i++) { const t = PI * (0.05 + i / 8 * 0.9); a.moveTo(x + cos(t) * r * 0.45, y + sin(t) * ry * 0.45); a.lineTo(x + cos(t) * r * 0.85, y + sin(t) * ry * 0.85); } line(a, sh(ir, 0.45), r * 0.07); }
    if (o.slit) oval(a, x, y + r * 0.1, r * 0.2, ry * 0.78); else oval(a, x, y - r * 0.05, r * 0.46, ry * 0.5); fill(a, '#12081f');
    oval(a, x - r * 0.34, y - ry * 0.36, r * 0.36, r * 0.4); fill(a, '#fff'); oval(a, x + r * 0.36, y + ry * 0.4, r * 0.17); fill(a, 'rgba(255,255,255,0.9)');
    if (fierce && o.lid) { poly(a, [x - q * r * 1.3, y - ry * 0.28, x + q * r * 1.3, y - ry * 1.02, x + q * r * 1.3, y - ry * 1.6, x - q * r * 1.3, y - ry * 1.6]); fill(a, o.lid); }
  });
  P(); line(a, K, r * 0.2);
  if (fierce) leaves(a, K, r * 0.34, [[x - q * r * 1.25, y - ry * 0.3, x - q * r * 0.1, y - ry * 0.86, x + q * r * 1.5, y - ry * 1.16]]);
  else leaves(a, K, r * 0.26, [[x - q * r * 1, y - ry * 0.55, x + q * r * 0.1, y - ry * 1.4, x + q * r * 1.35, y - ry * 0.5]]);
}
const eyes = (a, x, y, gap, r, s, o = {}) => { eye(a, x - gap, y, r, -1, s, o); eye(a, x + gap * (o.near ?? 1), y, r * (o.near ?? 1), 1, s, o); };
const blush = (a, x, y, gap, r = 1, c = 'rgba(255,110,130,0.45)') => { for (const q of [-1, 1]) { oval(a, x + q * gap, y, r, r * 0.6); fill(a, c); } };
/** 口。open 0 = 線、1 = 大口。fang = 牙の数 */
function mouth(a, x, y, w, open, o = {}) {
  const c = o.c || '#3a1230';
  if (open < 0.08) { a.beginPath(); a.moveTo(x - w, y - (o.up ?? 0.3)); a.quadraticCurveTo(x, y + (o.dip ?? 0.8), x + w, y - (o.up ?? 0.3)); line(a, c, o.lw || 0.45); if (o.fang) for (const q of [-1, 1]) { poly(a, [x + q * w * 0.62 - 0.45, y + 0.05, x + q * w * 0.62 + 0.45, y + 0.05, x + q * w * 0.62, y + 1.3]); fill(a, '#fffdf0'); line(a, c, 0.18); } return; }
  const h = (o.h || w * 1.1) * open, P = () => { a.beginPath(); a.moveTo(x - w, y - 0.3); a.quadraticCurveTo(x, y + 0.1, x + w, y - 0.3); a.bezierCurveTo(x + w * 0.9, y + h * 1.2, x - w * 0.9, y + h * 1.2, x - w, y - 0.3); a.closePath(); };
  P(); fill(a, grad(a, 0, y, 0, y + h, 0, '#4a0c26', 1, '#93203c')); clip(a, P, () => { oval(a, x, y + h * 0.88, w * 0.62, h * 0.4); fill(a, '#ff8a94'); if (o.fang) { a.beginPath(); for (let i = 0; i < o.fang; i++) { const u = x - w * 0.8 + (i + 0.5) / o.fang * w * 1.6, t = w * 0.62 / o.fang; a.moveTo(u - t, y - 0.4); a.lineTo(u, y + min(h * 0.45, 1.8)); a.lineTo(u + t, y - 0.4); } fill(a, '#fffdf0'); } }); P(); line(a, c, 0.32);
}
// ---------- 動きの読み ----------
// 攻めは「ためる(0〜0.35) → 打ち込む(0.35〜0.6) → 戻る」
const wind = k => (k < 0.35 ? k / 0.35 : k < 0.45 ? 1 - (k - 0.35) / 0.1 : 0);
const strike = k => (k < 0.35 ? 0 : k < 0.6 ? (k - 0.35) / 0.25 : 1 - (k - 0.6) / 0.4);
// 歩き: s.m は足運びの位相(歩いていなければ null)。step = その側の足の上がり具合
const step = (s, q) => (s.m === null ? 0 : max(0, sin(s.m + (q > 0 ? PI : 0))));
const gait = s => (s.m === null ? 0 : abs(sin(s.m)));
const sway = s => (s.m === null ? 0 : sin(s.m));

const SPRITES = {};
// ---------- つゆぷよ ----------
SPRITES.puyo = (a, c, f, s) => {
  const land = s.m === null ? 0 : max(0, 0.35 - gait(s)) * 0.6, sq = 1 + sin(f * 0.1) * 0.07 - s.w * 0.3 + s.s * 0.15 - land + gait(s) * 0.1, rx = 9.4 / sq, ry = 8 * sq, L = s.s * 7 + gait(s) * 4.6, tip = 0.8 + sin(f * 0.1 - 0.8) * 0.9, ty = -ry * 2.22 - L;
  for (const [x, r] of [[-rx - 1.6, 1], [rx + 1, 1.3], [rx + 3, 0.6]]) { oval(a, x, 0.6, r * 1.2, r * 0.6); fill(a, sh(c, 0.3)); line(a, ink(c), 0.28); }
  const P = () => bz(a, [-rx, -1 - L, -rx - 1.6, -ry - L, -rx * 0.55, -ry * 1.7 - L, tip, ty, tip - 0.4, -ry * 1.75 - L, rx + 1.4, -ry * 1.35 - L, rx, -1 - L, rx * 0.8, 1.9 - L, -rx * 0.8, 1.9 - L, -rx, -1 - L]);
  P(); fill(a, grad(a, -rx, -ry * 2 - L, rx * 0.6, 1 - L, 0, sh(c, 0.75), 0.36, sh(c, 0.18), 0.72, c, 1, sh(c, -0.18)));
  clip(a, P, () => {
    oval(a, 1.4, -ry * 0.62 - L, rx * 0.8, ry * 0.76); fill(a, grad(a, 0, -ry * 1.3 - L, 0, 0, 0, sh(c, -0.02), 1, mix(c, '#3a5fd0', 0.42))); // 奥の濃い芯
    oval(a, -rx * 0.2, -0.4 - L, rx * 0.78, 1.8); fill(a, 'rgba(226,255,250,0.55)'); // 底にたまる光
    P(); line(a, 'rgba(236,255,255,0.5)', 1.7); // 厚みのある縁
    if (D) { for (const [x, y, r, v] of [[4.8, 0.5, 0.8, 0.9], [2.6, 1.2, 0.5, 1.3], [-5.4, 0.35, 0.55, 1.1], [5.9, 1, 0.42, 0.7], [-1.8, 1.32, 0.36, 1.5]]) { const u = (f * 0.004 * v + y) % 1.35; oval(a, x + sin(f * 0.05 + x) * 0.4, -ry * u - L, r); fill(a, 'rgba(255,255,255,0.24)'); line(a, 'rgba(255,255,255,0.8)', 0.16); } }
  });
  P(); line(a, ink(c), 0.45);
  bz(a, [-rx * 0.72, -ry * 0.86 - L, -rx * 0.72, -ry * 1.3 - L, -rx * 0.4, -ry * 1.56 - L, -rx * 0.16, -ry * 1.72 - L, -rx * 0.2, -ry * 1.4 - L, -rx * 0.5, -ry * 1.2 - L, -rx * 0.52, -ry * 0.86 - L]); fill(a, 'rgba(255,255,255,0.86)'); oval(a, -rx * 0.62, -ry * 0.58 - L, 0.7, 0.9); fill(a, 'rgba(255,255,255,0.8)');
  for (const q of [-1, 1]) softLeaf(a, tip, ty + 0.5, 4.6, 1.9, (q > 0 ? -0.5 : PI + 0.5) + sin(f * 0.1 + q) * 0.12, '#6cc25a'); // 頭の若葉
  oval(a, tip + 3.4, ty - 1.9 + sin(f * 0.1) * 0.3, 0.75, 0.85); fill(a, '#dffaff'); line(a, '#3a7fa8', 0.2);
  eyes(a, 0, -ry * 0.78 - L, 3.4, 1.45, s, { iris: '#38b8d8', fierce: s.w > 0 || s.s > 0, lid: sh(c, -0.1) }); blush(a, 0, -ry * 0.42 - L, 5.4, 1.15);
  mouth(a, 0, -ry * 0.42 - L, 1.1 + s.s * 0.8, max(0.55, s.s * 1.2), { h: 1.7 });
};
// ---------- つばさのある敵 ----------
/** こうもりの羽。骨3本と、骨の間でたるむ膜 */
function batWing(a, q, c, o = {}) {
  const k = o.k || 1, B = [[15.4, -4.2], [12.2, 3.2], [6.8, 5.4]].map(([x, y]) => [x * k * q, y * k]), J = [q * 7.2 * k, -8 * k];
  const P = () => { a.beginPath(); a.moveTo(0, -1.4); a.quadraticCurveTo(q * 3 * k, -6.6 * k, J[0], J[1]); a.quadraticCurveTo(q * 12 * k, -8.6 * k, B[0][0], B[0][1]); a.quadraticCurveTo(q * 12 * k, -2.2 * k, B[1][0], B[1][1]); a.quadraticCurveTo(q * 9 * k, 0.4 * k, B[2][0], B[2][1]); a.quadraticCurveTo(q * 3.6 * k, 1.8 * k, 0, 3.4); a.closePath(); };
  P(); fill(a, grad(a, 0, -7 * k, q * 12 * k, 4 * k, 0, sh(c, -0.34), 0.55, sh(c, -0.12), 1, o.edge || sh(c, 0.28)));
  if (D) clip(a, P, () => { for (const [x, y] of B) { a.beginPath(); a.moveTo(J[0], J[1]); a.quadraticCurveTo((J[0] + x) / 2 + q * 1.4, (J[1] + y) / 2, x, y); line(a, 'rgba(34,14,80,0.26)', 2.2); } arcs(a, 'rgba(255,255,255,0.22)', 0.2, [q * 8.4, -4, q * 9.6, -2.4, q * 9.8, -0.4], [q * 6, -3, q * 6.6, -0.6, q * 6.4, 1.8], [q * 11, -5, q * 12, -4, q * 12.4, -2.6]); o.tex?.(); });
  for (const [x, y] of B) { a.beginPath(); a.moveTo(J[0], J[1]); a.quadraticCurveTo((J[0] + x) / 2 + q * 1.2, (J[1] + y) / 2 - 0.4, x, y); line(a, sh(c, -0.5), 0.7); line(a, sh(c, 0.12), 0.36); }
  P(); line(a, ink(c), 0.42);
  a.beginPath(); a.moveTo(0, -0.6); a.quadraticCurveTo(q * 3 * k, -6 * k, J[0], J[1]); line(a, ink(c), 1.7); line(a, sh(c, 0.06), 1);
  poly(a, [J[0] - q * 0.7, J[1], J[0] + q * 0.4, J[1] - 2.4, J[0] + q * 0.9, J[1] + 0.2]); fill(a, '#fff2d0'); line(a, ink(c), 0.25);
}
SPRITES.bat = (a, c, f, s, id) => {
  const y = -12.6 + sin(f * 0.12) * 1.6 + s.s * 6 + sway(s) * 2.4, flap = s.m === null ? sin(f * (s.w ? 0.7 : 0.32)) * 0.6 - s.s * 0.8 : sin(s.m * 2) * 0.95, mad = s.w > 0 || s.s > 0, K = (id === 'dfly' ? dragonfly : id === 'frostmoth' ? frostMoth : null);
  if (K) return K(a, c, f, s, y, flap, mad);
  const mole = id === 'moth', ice = id === 'icebat', fire = id === 'fbat', cloud = id === 'e_cloud';
  if (cloud) for (const [x, dy, r] of [[-9, 4, 3.4], [9, 4, 3.6], [-5.4, 7, 3.6], [5, 7.2, 3.8], [0, 8, 4]]) ball(a, x + sin(f * 0.05 + x) * 0.6, y + dy, r, r * 0.86, '#dfeaff', { ln: '#5a6a9a' });
  for (const q of [-1, 1]) at(a, q * 4.6, y - 0.6, q * flap, () => {
    batWing(a, q, c, { edge: fire ? '#ffd45a' : ice ? '#eafaff' : cloud ? '#ffe9b0' : null, k: cloud ? 1.12 : 1 });
    if (ice) { gem(a, q * 7.2, -8.4, 1.1, 3, '#c8f4ff', q * 0.3, { stub: 1, lw: 0.3 }); for (const [x, yy] of [[12.2, 3.2], [6.8, 5.4]]) { poly(a, [q * x - 0.7, yy - 0.6, q * x + 0.7, yy - 0.6, q * x, yy + 2.6]); fill(a, '#e8fbff'); line(a, ink(c), 0.25); } }
    if (fire) for (const [x, yy] of [[15, -4], [12, 2.6], [7, 4.8]]) flame(a, q * x, yy, 1, 3.4, f + x * 9, '#ff7a30', '#ffc040', '#fff2b0', q * 1);
  });
  if (fire) for (const x of [-3.6, 0, 3.6]) flame(a, x, y - 4.4, 1.9, 6.6 - abs(x) * 0.5, f + x * 7, '#f0502a', '#ffb03a', '#fff0a8', x * 0.3);
  // 耳
  for (const q of [-1, 1]) if (mole) ball(a, q * 4.6, y - 5, 1.7, 1.6, c, { tex: () => { oval(a, q * 4.7, y - 4.9, 0.9); fill(a, '#ffb0b8'); } });
  else if (!fire) { const e = sin(f * 0.13 + q) * 0.3, P = () => { a.beginPath(); a.moveTo(q * 1.4, y - 5); a.quadraticCurveTo(q * 2.6, y - 11, q * 6 + e, y - 12 - s.w * 1.6); a.quadraticCurveTo(q * 7.4, y - 7, q * 5.8, y - 2.6); a.closePath(); }; form(a, P, c, q * 4, y - 7, 4); a.beginPath(); a.moveTo(q * 3, y - 5.2); a.quadraticCurveTo(q * 3.8, y - 9, q * 5.7 + e, y - 10.4 - s.w * 1.4); a.quadraticCurveTo(q * 6.2, y - 6.6, q * 5, y - 4); a.closePath(); fill(a, ice ? '#e4f8ff' : cloud ? '#ffe0a0' : '#ffb4c0'); }
  // 足
  for (const q of [-1, 1]) seg(a, mole ? '#ff9aa6' : sh(c, -0.4), 0.6, [q * 2, y + 5.4, q * 2.2, y + 7.6], [q * 2.2, y + 7.4, q * 1.4, y + 8.4], [q * 2.2, y + 7.4, q * 3, y + 8.4]);
  furBall(a, 0, y, 6.2, 6.2, c, { n: 16, out: 1.3 });
  // 胸の毛
  const chest = () => tuftRing(a, 0, y + 3.4, 3.4, 2, 9, 0.9, 0.9); chest(); fill(a, cloud ? '#fffaf0' : fire ? '#ffd070' : sh(c, 0.55));
  if (ice) for (const [x, r] of [[-2.2, -0.3], [0, 0], [2.2, 0.3]]) gem(a, x, y - 5.6, 1.1, 3.6 - abs(x) * 0.5, '#bdf0ff', r, { stub: 1, lw: 0.3 });
  if (cloud) { for (const [x, dy, r] of [[-5.6, 2.6, 2.4], [5.6, 2.6, 2.4], [-3, 4.6, 2.4], [3, 4.6, 2.4], [0, 5.4, 2.5]]) ball(a, x, y + dy, r, r * 0.9, '#f6faff', { ln: '#6a7aa8' }); for (const q of [-1, 1]) limb(a, [q * 2, y - 5.6, q * 2.4, y - 9, q * 0.8 + q * 3, y - 11.4], 1.7, 0.2, GOLD, { rings: 4 }); star(a, 0, y - 5, 1.4, 0.45, 4); fill(a, '#fff4b0'); line(a, '#8a5a10', 0.25); }
  if (mole) {
    // もぐら: 桃色の鼻と、土を掘る大きな手
    eyes(a, 0, y - 1.6, 3, 1.15, s, { iris: '#a060e0', fierce: mad, lid: sh(c, -0.1) });
    ball(a, 0, y + 1.3, 2.9, 2.1, '#ffd9d2', { ln: '#8a4a5a' }); ball(a, 0, y + 0.3, 1.5, 1.15, '#ff8fa0', { ln: '#8a2f4a' }); dots(a, '#7a2440', [[-0.5, y + 0.4, 0.22], [0.5, y + 0.4, 0.22]]); if (D) { oval(a, -0.5, y - 0.2, 0.4, 0.24); fill(a, '#fff'); seg(a, sh(c, -0.55), 0.14, [-2.8, y + 1.2, -5.6, y + 0.6], [-2.8, y + 1.8, -5.5, y + 2], [2.8, y + 1.2, 5.6, y + 0.6], [2.8, y + 1.8, 5.5, y + 2]); }
    mouth(a, 0, y + 2.5, 0.9 + s.s * 0.6, s.s, { lw: 0.35 }); 
    for (const q of [-1, 1]) at(a, q * (4.4 + s.s * 0.8), y + 4 - s.w * 2, q * (0.5 - s.w * 0.8 + s.s * 0.5), () => { for (const i of [-1, 0, 1]) leaves(a, '#fff4dc', 0.5, [[i * 1, 1, i * 1.5, 2.6, i * 1.3, 4]]); ball(a, 0, 0.4, 2.1, 1.7, '#ff9fac', { ln: '#8a2f4a' }); if (D) seg(a, '#d05a74', 0.2, [-0.5, 0.8, -0.6, 1.6], [0.5, 0.8, 0.6, 1.6]); });
  } else {
    eyes(a, 0, y - 0.8, 2.8, 1.4, s, { iris: ice ? '#3aa0f0' : fire ? '#ffb020' : cloud ? '#e0a020' : '#c04ae0', fierce: mad || fire || cloud, lid: sh(c, -0.12), slit: cloud || fire });
    a.beginPath(); a.moveTo(-0.7, y + 1); a.quadraticCurveTo(0, y + 0.6, 0.7, y + 1); a.quadraticCurveTo(0, y + 1.9, -0.7, y + 1); fill(a, ink(c)); mouth(a, 0, y + 2.4, 1.7, s.s, { fang: 2, dip: 0.5 }); if (ice) blush(a, 0, y + 1.4, 4.2, 0.9, 'rgba(120,190,255,0.6)');
  }
  if (fire) later(a, 0, y - 6, 9, '#ff9a40', 0.35); if (ice) later(a, 0, y - 7, 6, '#bff0ff', 0.4);
};
function dragonfly(a, c, f, s, y, flap, mad) {
  // 大とんぼ: 四枚の羽・節のある長い尾・大きな複眼。羽は速くふるえる
  const buzz = sin(f * 1.1) * 0.16 + flap * 0.35, curl = s.w * 5 - s.s * 7;
  const wing = (ang, len, w) => at(a, 1, y - 2.2, ang, () => { const P = () => bz(a, [0, 0, len * 0.3, -w * 1.1, len * 0.86, -w * 1.2, len, -w * 0.2, len * 1.02, w * 0.6, len * 0.4, w * 0.9, 0, 0]); P(); fill(a, grad(a, 0, 0, len, 0, 0, '#a8e8e0', 0.6, '#dcfaf4', 1, '#fbfff4')); if (D) clip(a, P, () => { arcs(a, 'rgba(40,120,130,0.55)', 0.16, [0, 0, len * 0.5, -w * 0.55, len, -w * 0.3], [0, 0, len * 0.5, w * 0.1, len * 0.96, w * 0.24], [len * 0.2, 0, len * 0.5, w * 0.4, len * 0.7, w * 0.5]); for (let i = 1; i < 9; i++) seg(a, 'rgba(40,120,130,0.4)', 0.13, [len * i / 9, -w, len * (i / 9 - 0.04), w]); a.beginPath(); a.moveTo(len * 0.12, -w * 0.2); a.quadraticCurveTo(len * 0.5, -w * 0.9, len * 0.8, -w * 0.7); line(a, 'rgba(255,255,255,0.85)', 0.5); }); oval(a, len * 0.84, -w * 0.62, 1.2, 0.45, 0.1); fill(a, '#2f7a86'); P(); line(a, '#1c5a62', 0.36); });
  wing(-0.42 - buzz, 15.5, 2.6); wing(-PI + 0.42 + buzz, 14.5, 2.6);
  const T = limb(a, [2, y + 0.4, 9, y - 1, 14, y + 2 - curl * 0.3, 19.5, y - 1 - curl], 3, 1.5, c, { rings: 9, n: 14, tex: () => { a.beginPath(); a.moveTo(3, y - 0.4); a.bezierCurveTo(9, y - 1.8, 14, y + 1 - curl * 0.3, 19, y - 1.6 - curl); line(a, '#f4ffb0', 0.6); } });
  const e = T(1); for (const q of [-1, 1]) leaves(a, ink(c), 0.6, [[e[0], e[1], e[0] + 1.6, e[1] + q * 0.9, e[0] + 2.6, e[1] + q * 1.6]]);
  wing(0.12 + buzz * 1.3, 13.5, 2.8); wing(-PI - 0.12 - buzz * 1.3, 12.5, 2.8);
  for (const [x, k] of [[-2.4, 0], [-0.4, 1], [1.6, 2]]) { const u = sin(f * 0.1 + k) * 0.5; crack(a, ink(c), 0.6, [x, y + 2, x - 1.6, y + 4.6 + u, x - 0.6 - s.s * 2, y + 7 + u - s.w * 1.6]); }
  furBall(a, 0.6, y, 4.4, 4, c, { n: 14, out: 0.8, tex: () => { arcs(a, '#1f6a70', 0.8, [-1.4, y - 4, 0.4, y, -1, y + 4], [2, y - 4, 3.4, y, 2, y + 4]); } });
  for (const q of [-1, 1]) arcs(a, ink(c), 0.3, [-4 + q, y - 4, -5 + q * 1.4, y - 6, -6.4 + q * 2.2, y - 6.6]);
  ball(a, -4.2, y + 0.4, 3.6, 3.2, sh(c, 0.1));
  for (const q of [1, -1]) { const x = -4.2 + q * 2.5; ball(a, x, y - 1.2, 2.5, 2.9, '#e8513a', { r: q * 0.25, tex: () => { if (D) for (let i = -3; i <= 3; i++) { seg(a, 'rgba(90,10,40,0.32)', 0.13, [x + i * 0.75, y - 4.4, x + i * 0.75, y + 2], [x - 3, y - 1.2 + i * 0.75, x + 3, y - 1.2 + i * 0.75]); } } }); if (s.hurt) seg(a, '#2a0a20', 0.5, [x - 1, y - 2.2, x + 1, y - 0.4], [x + 1, y - 2.2, x - 1, y - 0.4]); else { oval(a, x - 0.8, y - 2.2, 0.72, 0.85); fill(a, '#fff'); oval(a, x + 0.7, y + 0.2, 0.3); fill(a, 'rgba(255,255,255,0.85)'); } if (mad) leaves(a, '#2a0a20', 0.45, [[-4.2 + q * 0.5, y - 2.8, x, y - 4, x + q * 2, y - 4.2]]); }
  mouth(a, -4.4, y + 2.5, 1.3, s.s, { fang: 2, dip: 0.4 });
}
function frostMoth(a, c, f, s, y, flap, mad) {
  // 霜の蛾: 雪の結晶もようの大きな羽、羽毛の触角、白い襟毛
  const wing = (q, low) => at(a, q * 2.4, y + (low ? 1.6 : -0.6), q * (flap * (low ? 0.4 : 0.55) + (low ? 0.5 : -0.1)), () => {
    const k = low ? 0.72 : 1, P = () => { a.beginPath(); a.moveTo(0, 0); a.bezierCurveTo(q * 3 * k, -9 * k, q * 11 * k, -12.4 * k, q * 16 * k, -8.4 * k); a.quadraticCurveTo(q * 14.4 * k, -6 * k, q * 15.2 * k, -3.6 * k); a.quadraticCurveTo(q * 12.8 * k, -2.4 * k, q * 13 * k, 0.4 * k); a.quadraticCurveTo(q * 10 * k, 0.6 * k, q * 8.8 * k, 3.2 * k); a.quadraticCurveTo(q * 4 * k, 3.6 * k, 0, 1.6); a.closePath(); };
    P(); fill(a, grad(a, 0, 0, q * 14 * k, -5 * k, 0, sh(c, -0.18), 0.5, c, 0.82, '#eef6ff', 1, '#ffffff'));
    clip(a, P, () => { P(); line(a, 'rgba(110,140,220,0.55)', 1.8); if (D) for (const [x, yy] of [[13, -8], [13, -4], [11, 0], [7, 2]]) arcs(a, 'rgba(90,120,200,0.5)', 0.18, [0, 0, q * x * 0.5 * k, yy * 0.8 * k, q * x * k, yy * k]); const ex = q * 9.4 * k, ey = -5 * k, r = 2.7 * k; oval(a, ex, ey, r * 1.15); fill(a, '#5a78d0'); oval(a, ex, ey, r * 0.85); fill(a, '#e9f4ff'); if (D) { a.beginPath(); for (let i = 0; i < 3; i++) { const t = i * PI / 3; a.moveTo(ex - cos(t) * r * 0.7, ey - sin(t) * r * 0.7); a.lineTo(ex + cos(t) * r * 0.7, ey + sin(t) * r * 0.7); } line(a, '#4a68c8', 0.34); } });
    P(); line(a, '#3a4478', 0.42);
  });
  for (const q of [-1, 1]) wing(q, true); for (const q of [-1, 1]) wing(q, false);
  limb(a, [0, y + 1, 0, y + 5, sin(f * 0.08) * 0.8 - s.s * 2, y + 9.4], 5, 1.6, '#eaf0ff', { rings: 5, ln: '#4a5488', ring: '#8fa0d8' });
  for (const q of [-1, 1]) { const e = sin(f * 0.1 + q) * 0.4, X = q * 7, Y = y - 11 + e; a.beginPath(); a.moveTo(q * 1.4, y - 5); a.quadraticCurveTo(q * 3, y - 10, X, Y); line(a, '#3a4478', 0.6); if (D) for (let i = 1; i < 7; i++) { const u = i / 6, x = lerp(lerp(q * 1.4, q * 3, u), lerp(q * 3, X, u), u), yy = lerp(lerp(y - 5, y - 10, u), lerp(y - 10, Y, u), u); seg(a, '#5a6aa8', 0.3, [x, yy, x + q * 1.6, yy + 0.7], [x, yy, x - q * 0.5, yy - 1.6]); } }
  ball(a, 0, y - 2.4, 4.4, 4, '#f4f7ff', { ln: '#4a5488' });
  eyes(a, 0, y - 2.6, 2.4, 1.5, s, { iris: '#4a90f0', fierce: mad, lid: '#dfe8ff' }); blush(a, 0, y - 0.6, 3.2, 0.7);
  furBall(a, 0, y + 2, 4.6, 2.4, '#ffffff', { n: 12, out: 1.4, lean: 0.9, ln: '#5a6498' });
  if (s.s > 0.1) for (let i = 0; i < 7; i++) star(a, -7 - s.s * (4 + i * 2), y + sin(i * 2.3) * 6, 1 + i % 3 * 0.3, 0.3, 6), fill(a, '#ffffff'), line(a, '#7a90d8', 0.18);
}
// ---------- どんぐり兵・火の子鬼 ----------
SPRITES.acorn = (a, c, f, s, id) => {
  const hop = abs(sin(f * 0.09)) * 1.4 + s.s * 4, imp = id === 'imp';
  if (imp) { const T = limb(a, [3, -4 - hop, 11, -1 - hop, 9 + sin(f * 0.1) * 2, -10 - hop], 1.5, 0.8, c); const e = T(1); at(a, e[0], e[1], e[2] + 0.2, () => { poly(a, [0, -1.8, 3.8, 0, 0, 1.8, 0.8, 0]); fill(a, sh(c, -0.4)); line(a, ink(c), 0.3); }); }
  for (const q of [-1, 1]) at(a, q * 3.6 + q * s.s, -1 - step(s, q) * 2.6, -q * step(s, q) * 0.5, () => { if (imp) { for (const i of [-1, 0, 1]) leaves(a, '#fff0d0', 0.4, [[i * 1.3, 0.4, i * 1.6 - 0.4, 1, i * 1.7 - 0.6, 1.5]]); ball(a, 0, 0, 2.6, 1.5, c); } else { form(a, () => bz(a, [-3, 1.2, -3.4, -0.8, -1.4, -2, 0.6, -2, 2.8, -1.8, 3, 0.6, 2.8, 1.2, 1, 1.5, -1.4, 1.5, -3, 1.2]), '#8a5a34', 0, 0, 3); if (D) seg(a, '#4a2a16', 0.22, [-2.8, 0.7, 2.7, 0.7]); } });
  at(a, 0, -hop - gait(s), s.w * 0.22 - s.s * 0.24 + sway(s) * 0.14, () => {
    const P = () => bz(a, [-7.4, -12, -8.4, -5, -4.6, -1.2, 0, -0.4, 4.6, -1.2, 8.4, -5, 7.4, -12, 6, -17, -6, -17, -7.4, -12]);
    form(a, P, c, 0, -9, 8, { tex: () => { if (imp) { if (D) { arcs(a, sh(c, -0.3), 0.3, [-3.6, -3.6, 0, -2, 3.6, -3.6]); } } else { if (D) for (let i = -3; i <= 3; i++) arcs(a, i % 2 ? sh(c, 0.3) : sh(c, -0.26), i % 2 ? 0.34 : 0.26, [i * 1.9, -13, i * 2.6, -7, i * 1.1, -1.4]); } } });
    if (imp) {
      // 腰布・角・炎の髪
      form(a, () => { a.beginPath(); a.moveTo(-7.4, -5.6); a.quadraticCurveTo(0, -3.4, 7.4, -5.6); a.lineTo(6, -2.4); a.lineTo(4, -3.4); a.lineTo(2.4, -0.8); a.lineTo(0, -2.6); a.lineTo(-2.4, -0.8); a.lineTo(-4, -3.4); a.lineTo(-6, -2.4); a.closePath(); }, '#f0b83c', 0, -3.6, 6, { tex: () => seg(a, '#5a3010', 0.7, [-5, -5, -4.2, -3.6], [-1.6, -4.4, -1, -2.6], [2.2, -4.6, 1.8, -2.8], [5.2, -5, 4.8, -3.6]) });
      for (const x of [-4.6, -2, 4.4, 2, 0]) flame(a, x, -14.4 + abs(x) * 0.3, 2.3, 7.6 - abs(x) * 0.55 + s.w * 3 + s.s * 2, f + x * 11, '#ff6a24', '#ffb834', '#fff2ac', x * 0.4 + 1);
      for (const q of [-1, 1]) { limb(a, [q * 4, -14, q * 6.6, -16.4, q * 6.4, -21], 2.5, 0.3, '#ffe9bc', { rings: 5, ln: '#6a3a1c', ring: '#c08a50' }); form(a, () => { a.beginPath(); a.moveTo(q * 6.6, -11.4); a.quadraticCurveTo(q * 10, -14.4, q * 12, -13.4); a.quadraticCurveTo(q * 10.6, -9.8, q * 7, -8.4); a.closePath(); }, c, q * 9, -11.6, 3); leaves(a, '#ffb0a0', 0.5, [[q * 7.6, -10.6, q * 9.4, -12, q * 11, -12.6]]); }
      later(a, 0, -18, 9, '#ffae50', 0.35);
    } else {
      form(a, () => { a.beginPath(); a.moveTo(-9.6, -12.4); a.bezierCurveTo(-9.6, -22, 9.6, -22, 9.6, -12.4); a.quadraticCurveTo(7, -10.8, 0, -10.4); a.quadraticCurveTo(-7, -10.8, -9.6, -12.4); a.closePath(); }, '#8a5a34', 0, -15, 9, { hi: 0.3, tex: () => { for (let r = 0; r < 4; r++) for (let i = -4; i <= 4; i++) { const k = 1 - r * 0.2, x = (i + (r % 2) * 0.5) * 2.5 * k, y = -12 - r * 2.2 - (1 - (x / 10) ** 2) * -0.8; a.beginPath(); a.moveTo(x - 1.25 * k, y - 1.6); a.quadraticCurveTo(x - 1.1 * k, y + 0.9, x, y + 1); a.quadraticCurveTo(x + 1.1 * k, y + 0.9, x + 1.25 * k, y - 1.6); if (D) line(a, '#4f2f1a', 0.3); } if (D) for (let i = -3; i <= 2; i++) leaves(a, 'rgba(255,222,160,0.5)', 0.3, [[i * 2.4 + 0.5, -14.6, i * 2.3 + 0.9, -13.8, i * 2.4 + 1.5, -14.4]]); } });
      limb(a, [0, -19, 0.4, -22, 2.8, -22.8], 1.8, 1.3, '#7a4c2a', { ln: '#3a2010' }); softLeaf(a, 1, -21.2, 6, 2, 0.1 + sin(f * 0.08) * 0.14, '#8bbf4a');
      if (D) { oval(a, -4.6, -7, 0.7, 1.6, 0.2); fill(a, 'rgba(255,250,225,0.75)'); }
      // 葉のたすき
      a.beginPath(); a.moveTo(-7.4, -4.8); a.quadraticCurveTo(0, -2.2, 7.4, -4.8); line(a, '#33541e', 1.5); line(a, '#7ab04a', 0.95); star(a, 0, -3.4, 1.4); fill(a, '#ffd35c'); line(a, '#7a4a10', 0.24);
    }
    eyes(a, 0, imp ? -9.6 : -8, 2.9, imp ? 1.5 : 1.35, s, { iris: imp ? '#ffcf30' : '#d08030', fierce: true, lid: sh(c, -0.14), slit: imp }); if (!imp) blush(a, 0, -5.9, 4.8, 0.85);
    mouth(a, 0, imp ? -6.6 : -5.7, imp ? 2 : 1, s.s, imp ? { fang: 2, dip: 0.6 } : { dip: -0.3, up: -0.2 });
    // 手と槍(子鬼は炎の三つまた)
    ball(a, -7.8, -6.4 + s.w * 1.2, 1.8, 1.7, imp ? c : sh(c, 0.12));
    at(a, 8 - s.s * 13, -7 + s.s * 2.5, lerp(-1.1, -0.4, s.w) - s.s * 1.9, () => {
      a.beginPath(); a.moveTo(-6, 0); a.quadraticCurveTo(2, 0.5, 11, 0); line(a, '#3f2614', 1.75); line(a, imp ? '#7a3a4a' : '#a5733f', 1.1); if (D) seg(a, 'rgba(255,230,180,0.6)', 0.25, [-5, -0.25, 9, -0.25]);
      if (imp) { seg(a, '#3a1424', 1.5, [10.6, -2.6, 10.6, 2.6], [10.6, -2.6, 14.6, -2.8], [10.6, 0, 15.6, 0], [10.6, 2.6, 14.6, 2.8]); seg(a, '#ffcf6a', 0.8, [10.6, -2.6, 10.6, 2.6], [10.6, -2.6, 14.4, -2.8], [10.6, 0, 15.4, 0], [10.6, 2.6, 14.4, 2.8]); }
      else { seg(a, '#c03a30', 1, [9.2, -1, 9.2, 1]); poly(a, [10, 0, 11.4, -2.1, 16.4, 0, 11.4, 2.1]); fill(a, '#8c9ab0'); poly(a, [10, 0, 11.4, -2.1, 16.4, 0]); fill(a, '#eef4fb'); poly(a, [10, 0, 11.4, -2.1, 16.4, 0, 11.4, 2.1]); line(a, '#2f3a4c', 0.35); dots(a, '#e2504a', [[8, 1.6, 0.8], [7, 2.2, 0.65]]); }
      ball(a, 0, 0, 1.9, 1.75, imp ? c : sh(c, 0.12)); if (D) seg(a, ink(c), 0.2, [0.5, -0.9, 1.1, -0.2], [0.4, 0.3, 1.1, 0.5]);
    });
  });
};
// ---------- 甲虫 ----------
SPRITES.beetle = (a, c, f, s, id) => {
  const br = sin(f * 0.05) * 0.4, lady = id === 'ladyb', boss = id === 'beetle', leg = lady ? '#4a3a52' : sh(c, -0.4);
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const up = s.m === null ? 0 : max(0, sin(s.m * 1.4 + i * 2.1 + (q > 0 ? PI : 0))) * 3.2, kx = q * (12.4 + i), ky = -6 + i * 2 + sin(f * (s.w ? 0.6 : 0.08) + i + q) * 0.7 - up, ex = q * (14 + i * 1.7), ey = 0.4 - up; limb(a, [q * 6, -8 + i * 2.2, q * 9, -10 + i * 2, kx, ky], 2.2, 1.5, leg); limb(a, [kx, ky, (kx + ex) / 2 + q * 0.6, ky + 1.6, ex, ey], 1.5, 0.7, leg); seg(a, ink(leg), 0.4, [ex, ey, ex + q * 1.2, ey + 0.5]); if (D) seg(a, sh(leg, -0.3), 0.24, [lerp(kx, ex, 0.4), lerp(ky, ey, 0.4), lerp(kx, ex, 0.4) + q, lerp(ky, ey, 0.4) - 0.5]); }
  at(a, 0, s.w * 2.4 - s.s * 5 - gait(s) * 0.8, s.s * 0.12 + sway(s) * 0.05, () => {
    const y = -13.4 - br, P = () => bz(a, [-11.6, y + 4, -12.6, y - 4, -7, y - 10.4, 0, y - 10.4, 7, y - 10.4, 12.6, y - 4, 11.6, y + 4, 9.6, y + 9.4, -9.6, y + 9.4, -11.6, y + 4]);
    if (s.s > 0.05) for (const q of [-1, 1]) at(a, q * 3, y - 6, q * (0.5 + s.s * 0.4) + sin(f * 1.3) * 0.1, () => { oval(a, q * 8, -2, 9, 3); fill(a, '#e4f4ff'); line(a, '#5a7a9a', 0.35); }); // 羽を開いて跳びかかる
    form(a, P, c, 0, y, 12, { hi: lady ? 0.45 : 0.3, tex: () => {
      if (lady) dots(a, '#38203a', [[-6.4, y - 3.4, 2.3, 2.6], [6.4, y - 3.4, 2.3, 2.6], [-7.6, y + 3, 1.9, 2.1], [7.6, y + 3, 1.9, 2.1], [0, y - 7.6, 2.4, 1.7], [-2.8, y + 1.6, 1.3], [2.8, y + 1.6, 1.3]]);
      else { if (D) for (const q of [-1, 1]) for (let i = 1; i < 5; i++) arcs(a, i % 2 ? sh(c, -0.3) : sh(c, 0.3), 0.3, [q * i * 1.2, y - 10, q * i * 3.3, y - 3, q * i * 2.4, y + 9]); }
    } });
    a.beginPath(); a.moveTo(0, y - 10.2); a.quadraticCurveTo(0.6, y, 0, y + 7); line(a, ink(c), 0.6);
    if (boss) for (const [x, yy, r, q, n] of [[-7.6, -3, 4.4, 4, 1], [7.4, -3.4, 4.6, 4.2, 2], [-4, -8, 4, 3, 3], [4.4, -8.2, 3.8, 2.9, 4], [-8.6, 3.4, 3.4, 3, 5], [8.8, 3, 3.4, 3, 6]]) rock(a, x, y + yy, r, q, n % 2 ? '#a08a78' : '#b89a78', n, { tex: n < 3 ? () => { moss(a, x - 0.4, y + yy - q * 0.72, 2.8, 1); } : null });
    if (!lady) for (const [x, yy, w, h, r] of boss ? [[-10, -7, 1.6, 4.4, -0.7], [10, -7.4, 1.6, 4.8, 0.7], [0, -10, 1.8, 4, 0]] : [[-6.4, -6.6, 1.9, 5, -0.5], [-9, -2.6, 1.4, 3.4, -1], [5.6, -7.6, 1.6, 4, 0.4], [8.6, -4, 2, 4.8, 0.9], [-2.4, -9.4, 1.3, 3, -0.1]]) gem(a, x, y + yy, w, h, boss ? '#ffb84a' : '#7fe6d4', r, { stub: 1, lw: 0.32 });
    else if (D) { a.beginPath(); a.moveTo(-8.6, y - 5.6); a.quadraticCurveTo(-6.6, y - 9, -3.4, y - 9.6); line(a, 'rgba(255,255,255,0.8)', 0.9); }
    const H = lady ? '#4a3852' : sh(c, -0.12), hy = -6;
    ball(a, 0, hy - 3.4, 7.4, 2.8, H); if (lady) dots(a, '#fff6ea', [[-4.8, hy - 3.8, 1.5, 1.1], [4.8, hy - 3.8, 1.5, 1.1]]); // 胸の板
    if (lady) for (const q of [-1, 1]) { const X = q * (5.4 + sin(f * 0.1) * 0.3), Y = -14.6 + s.w * 2; arcs(a, '#38203a', 0.7, [q * 2, hy - 3.4, q * 2.8, -13.4, X, Y]); ball(a, X, Y, 1, 1, '#ffcf5a'); }
    ball(a, 0, hy, 6.4, 4.6, lady ? '#5a4462' : c); 
    if (lady) { oval(a, 0, hy + 0.7, 5, 3.4); fill(a, '#ffe6d0'); }
    for (const q of [-1, 1]) at(a, q * 2.4, hy + 3.4, q * (0.2 - s.w * 0.5 + s.s * 0.3), () => { a.beginPath(); a.moveTo(-0.9 * q, 0); a.quadraticCurveTo(q * 2.6, 0.8, q * 0.4, 3); a.quadraticCurveTo(q * 0.8, 1.4, -q * 0.6, 1.2); a.closePath(); fill(a, lady ? '#6a5474' : '#f0d8a8'); line(a, ink(c), 0.32); }); // 大あご
    if (!lady) { const h = boss ? 1.25 : 0.95; const T = limb(a, [0, hy - 2.6, -5, hy - 9 * h, -1, hy - 17 * h - s.w * 4 + s.s * 2], 3.6, 0.9, '#ecd6a4', { ln: '#6a4a1c', rings: 6, ring: '#b48a50' }); if (boss) for (const q of [-1, 1]) limb(a, [q * 3.6, hy - 3, q * 7, hy - 5, q * 6.6, hy - 10], 2.2, 0.3, '#ecd6a4', { ln: '#6a4a1c', rings: 4, ring: '#b48a50' }); }
    eyes(a, 0, hy + 0.3, 3.1, 1.3, s, { iris: lady ? '#d8403a' : boss ? '#ff8a20' : '#30b0a0', fierce: true, lid: lady ? '#5a4462' : sh(c, -0.12) }); if (lady) blush(a, 0, hy + 2.4, 4, 0.8);
    mouth(a, 0, hy + 3, 1.1, s.s, { dip: 0.3 });
  });
};
// ---------- かえる ----------
SPRITES.frog = (a, c, f, s, id) => {
  const br = sin(f * 0.07) * 0.6, leap = s.s * 5 + gait(s) * 6, algae = id === 'kappa', lord = id === 'toad';
  if (lord) for (let i = 0; i < 5; i++) { const x = -15 + i * 7.4 + sin(f * 0.02 + i) * 2; oval(a, x, -1 - (i % 2) * 1.4, 4.4, 1.9); fill(a, i % 2 ? '#d9d0f4' : '#c8bcec'); line(a, '#7a6ab0', 0.24); }
  for (const q of [-1, 1]) { ball(a, q * 8.4, -3 - leap * 0.3, 4.6, 3.4, c, { r: q * -0.3, tex: () => D && dots(a, sh(c, -0.22), [[q * 9, -4.4, 0.9], [q * 7, -3, 0.6]]) }); for (const t of [-1, 0, 1]) { limb(a, [q * 9, -1 - leap * 0.25, q * 10 + t * 1.4, -0.4 - leap * 0.2, q * 10.4 + t * 2.2, 0.3 - leap * 0.2], 1.2, 0.9, c); ball(a, q * 10.4 + t * 2.3, 0.3 - leap * 0.2, 0.95, 0.8, sh(c, 0.35)); } }
  at(a, 0, -leap, 0, () => {
    const y = -8.6 - br * 0.5, P = () => bz(a, [-10.4, y + 2, -11.4, y - 4, -8, y - 8.4, 0, y - 8.4, 8, y - 8.4, 11.4, y - 4, 10.4, y + 2, 8.6, y + 8.4, -8.6, y + 8.4, -10.4, y + 2]);
    form(a, P, c, 0, y, 10.6, { tex: () => { dots(a, sh(c, -0.2), [[-7.6, y - 3, 1.7, 1.3], [7.8, y - 2.4, 1.5, 1.2], [-5.6, y - 6, 1, 0.8], [8.6, y + 2, 1.2, 1], [-9, y + 1, 1.1, 0.9], [2.8, y - 7.2, 1.2, 0.7]]); if (D) dots(a, sh(c, 0.4), [[-7.8, y - 3.4, 0.6, 0.4], [7.6, y - 2.8, 0.5, 0.4]]); } });
    const by = -5.8 - br; ball(a, 0, by, 6.8, 4.9 + s.w * 1.6, '#f2f6cf', { ln: sh(c, -0.45), lw: 0.25, tex: () => D && arcs(a, 'rgba(120,150,80,0.4)', 0.22, [-6, by + 0.4, 0, by + 1.6, 6, by + 0.4], [-5.4, by + 2.4, 0, by + 3.6, 5.4, by + 2.4]) });
    if (lord) for (const [x, yy, r] of [[-8.6, -13, 1.2], [8.4, -13.6, 1.3], [-10, -9.6, 1], [9.8, -9.4, 1.1], [6.6, -5, 0.8], [-7.8, -5.4, 0.8]]) ball(a, x, yy, r, r * 0.9, '#d6b2ff', { ln: ink(c), lw: 0.26 });
    for (const q of [-1, 1]) limb(a, [q * 6.4, -6, q * 7.6, -3, q * 5.4, -0.2 + leap * 0.3], 2.4, 1.6, c);
    for (const q of [-1, 1]) for (const t of [-1, 0, 1]) ball(a, q * 5.2 + t * 1.3, 0.1 + leap * 0.3, 0.8, 0.7, sh(c, 0.35), { lw: 0.26 });
    if (algae) { // 藻のかつらと睡蓮
      for (let i = -4; i <= 4; i++) limb(a, [i * 1.7, -17 - br, i * 2.7, -16 - br, i * 3 + sin(f * 0.07 + i) * 0.7, -13.6 - br + (abs(i) > 2 ? 5 + abs(i) % 2 * 2 : 0)], 2, 0.7, i % 2 ? '#3f8a3e' : '#5aa84a');
      form(a, () => { a.beginPath(); a.ellipse(0, -18.6 - br, 8, 2.2, 0, 0.12, TAU - 0.12); a.lineTo(1, -18.6 - br); a.closePath(); }, '#6cc25a', 0, -18.6 - br, 7, { tex: () => D && seg(a, '#3f8a3e', 0.22, [1, -18.6 - br, -7, -19.6 - br], [1, -18.6 - br, -6, -17.4 - br], [1, -18.6 - br, 0, -20.4 - br], [1, -18.6 - br, 1, -16.8 - br]) });
      for (const t of [-1.1, 1.1, -0.6, 0.6, 0]) softLeaf(a, -1.6, -19.2 - br, 4.6, 1.6, -PI / 2 + t, '#ffb8d4', { ln: '#8a3a64' }); dots(a, '#ffe06a', [[-1.6, -20 - br, 0.9]]);
    }
    for (const q of [-1, 1]) ball(a, q * 5.4, -15.6 - br, 3.6, 3.6, c);
    eyes(a, 0, -15.8 - br, 5.4, 2.1, s, { iris: lord ? '#ffcf30' : algae ? '#f0d040' : '#f0a030', fierce: s.w > 0 || lord, lid: sh(c, -0.1), slit: lord });
    if (D) dots(a, ink(c), [[-1, -12.4 - br, 0.24, 0.32], [1, -12.4 - br, 0.24, 0.32]]);
    mouth(a, 0, -10.2 - br, 5.4, s.s, { up: 0.6, dip: 1.7, h: 5, lw: 0.6, c: ink(c) }); if (!s.s) blush(a, 0, -10.4 - br, 7.4, 1.1);
    if (s.s > 0.05) { const T = limb(a, [0, -8.6, -8 * s.s, -3, -17 * s.s, -8 + sin(f * 0.5)], 2.6, 2, '#f0708a', { ln: '#7a1c3c' }); const e = T(1); ball(a, e[0], e[1], 2, 1.8, '#ff8fa4', { ln: '#7a1c3c' }); }
    if (lord) { // 霧の冠
      form(a, () => poly(a, [-4.6, -18 - br, -5.6, -23.4 - br, -2.6, -20.6 - br, 0, -25 - br, 2.6, -20.6 - br, 5.6, -23.4 - br, 4.6, -18 - br]), GOLD, 0, -20.6 - br, 5, { ln: '#6a3f0c' }); dots(a, '#fff4c0', [[-5.6, -23.6 - br, 0.7], [0, -25.2 - br, 0.8], [5.6, -23.6 - br, 0.7]]); gem(a, 0, -20 - br, 1, 1.5, '#9a6aff', 0, { lw: 0.24 });
      if (s.w > 0) for (let i = 0; i < 6; i++) { oval(a, sin(i * 2) * 8, -10 - s.w * 6 - i * 1.4, 1.6 - i * 0.12); fill(a, '#d9d0f4'); line(a, '#7a6ab0', 0.2); }
    } else if (!algae) { softLeaf(a, 0.4, -18 - br, 5.6, 2.4, -0.7 + sin(f * 0.06) * 0.1, '#a8dc6a'); if (D) for (let i = 0; i < 3; i++) { const u = (f * 0.012 + i / 3) % 1; oval(a, 7 + i, -14 - u * 7, 0.8 * (1 - u) + 0.15); fill(a, '#d8f4ff'); line(a, '#5a9ab8', 0.16); } }
  });
};
// ---------- 炎の霊 ----------
SPRITES.wisp = (a, c, f, s, id) => {
  const y = -11.6 + sin(f * 0.1) * 2 - s.s * 2 - gait(s) * 1.6, r = 6.8 + s.w * 2.2, sand = id === 'mirage', c1 = sand ? '#ffe08a' : '#ffc850', c2 = '#fff6c8';
  if (s.m !== null) for (let i = 1; i < 5; i++) flame(a, sin(s.m - i * 0.9) * 2.4 + i * 1.8, y + r + i * 2, 1.7 - i * 0.25, 4 - i * 0.5, f + i * 8, c, c1, c2);
  const orb = front => { for (let i = 0; i < 3; i++) { const t = f * 0.06 + i * TAU / 3; if ((sin(t) > 0) !== front) continue; const ox = cos(t) * (11.4 + s.s * 6), oy = y + 1 + sin(t) * 4; if (sand) { gem(a, ox, oy, 1.2, 2.1, '#ffd070', t, { lw: 0.26 }); } else flame(a, ox, oy, 1.4, 4.2, f * 1.3 + i * 20, c, c1, c2); } };
  orb(false);
  const wob = sin(f * 0.2) * 2, P = () => bz(a, [-r, y + 1.4, -r - 2.4, y - r * 0.9, -r * 0.7, y - r * 0.9, -r * 0.66 - 1, y - r * 1.62, -r * 0.1, y - r * 1.4, -r * 0.2, y - r * 1.7, 1 + wob, y - r * 2.5, r * 0.3, y - r * 1.7, r * 0.7, y - r * 1.2, r * 0.86 + 0.8, y - r * 1.55, r + 0.4, y - r * 1, r + 2, y - r * 0.4, r, y + 1.4, r * 0.8, y + r * 1.26, -r * 0.8, y + r * 1.26, -r, y + 1.4]);
  P(); fill(a, grad(a, 0, y - r * 2.4, 0, y + r, 0, sh(c, -0.12), 0.35, c, 0.75, c1, 1, sand ? '#ffd48a' : '#ff9a40'));
  clip(a, P, () => { for (const [k, col] of [[0.76, c1], [0.5, c2]]) at(a, 0, y + r * 0.35, 0, () => { bz(a, [-r, 0.6, -r - 1.4, -r * 1, -r * 0.4, -r * 1.1, 0.8 + wob * 0.6, -r * 2.1, r * 0.5, -r * 1.1, r + 1.4, -r * 0.8, r, 0.6, r * 0.7, r * 0.8, -r * 0.7, r * 0.8, -r, 0.6]); fill(a, col); }, k); if (D) for (let i = 0; i < 6; i++) { const u = (f * 0.012 + i / 6) % 1; leaves(a, 'rgba(255,255,255,0.65)', 0.2, [[sin(i * 2.6) * r * 0.8, y + r * 0.8 - u * r * 2.2, sin(i * 2.6) * r * 0.75, y + r * 0.4 - u * r * 2.2, sin(i * 2.6) * r * 0.6, y - u * r * 2.2]]); } if (sand) for (let i = 0; i < 4; i++) { const yy = y - r * 1.2 + i * 3.4 + sin(f * 0.08 + i) * 0.7; a.beginPath(); a.moveTo(-r * 1.4, yy); a.bezierCurveTo(-r * 0.4, yy - 1.8, r * 0.3, yy + 1.8, r * 1.4, yy); line(a, 'rgba(255,255,255,0.4)', 0.55); } });
  P(); line(a, ink(c), 0.42);
  if (sand) { const T = f * 0.03; a.beginPath(); a.ellipse(0, y - r * 0.62, r * 0.98, 1.7, 0, 0, PI); line(a, '#8a4a10', 1.9); line(a, GOLD, 1.2); gem(a, 0, y - r * 0.44, 1.2, 1.8, '#ff6a5a', 0, { lw: 0.28 }); void T; }
  eyes(a, 0, y + 0.6, 2.9, 1.5, s, { iris: sand ? '#e06a20' : '#f04a20', fierce: s.s > 0 || s.w > 0, lid: c1 }); blush(a, 0, y + 3, 4.4, 1, 'rgba(255,90,80,0.55)'); mouth(a, 0, y + 3, 0.9 + s.s * 1.2, max(0.5, s.s), { h: 1.8 });
  orb(true);
  later(a, 0, y - 2, 16 + sin(f * 0.13) * 1.4, sand ? '#ffd890' : '#ffa050', 0.32);
};
// ---------- 歩く切り株 ----------
SPRITES.stump = (a, c, f, s, id) => {
  const ice = id === 'pinewood', gr = ice ? '#5f9a8c' : '#6fb04a';
  for (const q of [-1, 1]) { const u = step(s, q); limb(a, [q * 3, -4, q * 8, -5 - u * 5, q * 9, -1 - u * 3.4, q * 12.4 + q * s.s * 3, 0.4 - u * 3], 5, 1, c, { rings: 4 }); limb(a, [q * 3, -2.6, q * 6, -1 - u * 3, q * 7.4, 0.8 - u * 3], 3, 0.8, sh(c, -0.08)); }
  at(a, 0, -gait(s), sin(f * 0.05) * 0.03 + s.w * 0.14 - s.s * 0.18 + sway(s) * 0.1, () => {
    const arm = q => at(a, q * 6.6, -12.6, q * (-0.3 + sin(f * 0.08 + q) * 0.1) - q * s.w * 1.4 + q * s.s * 1.6, () => { limb(a, [0, 0, q * 4, 1.4, q * 6, -2.4, q * 9.6, -3], 3, 1.3, c, { rings: 4 }); limb(a, [q * 6, -1.4, q * 7.6, -3.6, q * 7, -6], 1.4, 0.5, c); for (const [dx, dy, r, L] of [[9.6, -3, -0.6, 5], [9.8, -2.6, 0.3, 4.6], [9.2, -3.4, -1.5, 4], [7, -6, -1.1, 3.4]]) at(a, q * dx, dy, 0, () => softLeaf(a, 0, 0, L, ice ? 1.1 : 2, q > 0 ? r : PI - r, gr)); if (ice) ball(a, q * 9, -3.8, 2, 1, '#f4faff', { ln: '#7a94b0' }); });
    arm(-1); arm(1);
    const P = () => bz(a, [-7.4, -1.6, -8.6, -6, -7.4, -10, -7.6, -14, -7.7, -16, -8.2, -17.4, -8.2, -18.4, -4, -17, 4, -17, 8.2, -18.4, 8.2, -17.4, 7.7, -16, 7.6, -14, 7.4, -10, 8.6, -6, 7.4, -1.6, 3, 0.8, -3, 0.8, -7.4, -1.6]);
    form(a, P, c, 0, -9.6, 9.6, { tex: () => { if (D) for (let i = -4; i <= 4; i++) { const w = sin(i * 3.1) * 0.9; a.beginPath(); a.moveTo(i * 1.9, -18); a.bezierCurveTo(i * 1.8 + w, -13, i * 2 - w, -7, i * 1.9 + w * 0.5, 1); line(a, i % 2 ? sh(c, -0.42) : sh(c, 0.26), i % 2 ? 0.42 : 0.28); } oval(a, 5, -4.4, 1.5, 1.9); fill(a, sh(c, -0.3)); if (D) { oval(a, 5, -4.4, 0.8, 1.1); line(a, sh(c, 0.2), 0.24); } } });
    oval(a, 0, -18, 8.3, 2.7); fill(a, grad(a, -8, 0, 8, 0, 0, '#ffe8bc', 1, '#d8a868')); for (const k of [0.76, 0.52, 0.28]) { a.beginPath(); a.ellipse(0.4, -18, 8.3 * k, 2.7 * k, 0, 0, TAU); line(a, '#b07e48', 0.3); } if (D) seg(a, '#b07e48', 0.24, [0.4, -18, 6.8, -18.9], [0.4, -18, -4, -16.4]); oval(a, 0, -18, 8.3, 2.7); line(a, ink(c), 0.45);
    if (ice) { form(a, () => blob(a, [-9, -17.6, -7.6, -20.4, -2, -21.6, 4, -21.2, 8.6, -19.6, 9, -16.8, 6.4, -15.2, 4, -17, 1.4, -14.4, -1.6, -16.8, -4.4, -14.8, -6.6, -16.4]), '#f4faff', 0, -18.6, 8, { ln: '#6a84a4' }); for (const [x, h] of [[-6, 3], [-3.6, 2], [2.4, 2.6], [6.4, 3.4]]) { poly(a, [x - 0.7, -15.6, x + 0.7, -15.6, x, -15.6 + h]); fill(a, '#d4f2ff'); line(a, '#5a84a8', 0.22); } for (const [dx, r] of [[0, 0], [-2.2, -0.4], [2.2, 0.4]]) at(a, dx, -20.4, r, () => { for (let i = 0; i < 3; i++) { poly(a, [0, -7.6 + i * 1.8, 2 + i * 0.5, -3.6 + i * 1.8, -2 - i * 0.5, -3.6 + i * 1.8]); fill(a, i % 2 ? '#5f9a8c' : '#4a8478'); line(a, '#1c3f40', 0.26); } }, 0.8); }
    else { limb(a, [-2, -18, -2.6, -20.4, -1.4, -22.4], 1.2, 0.8, '#8bbf4a'); softLeaf(a, -1.4, -22, 4.8, 1.8, -0.4 + sin(f * 0.09) * 0.14, '#9ad45a'); softLeaf(a, -1.6, -22, 4.2, 1.7, PI + 0.5 + sin(f * 0.09 + 1) * 0.14, '#7fc04a'); limb(a, [4.8, -17.6, 5, -18.8, 4.8, -20], 1.3, 1, '#f6ead0'); form(a, () => { a.beginPath(); a.moveTo(2.2, -19.4); a.bezierCurveTo(2.4, -22.8, 7.2, -22.8, 7.4, -19.4); a.closePath(); }, '#e2574c', 4.8, -20.6, 2.6, { tex: () => dots(a, '#fff', [[4, -20.6, 0.45], [5.8, -20.2, 0.4], [5, -21.6, 0.35]]) }); moss(a, -5.6, -3.6, 2.2, 1.1, 0.2); }
    for (const q of [-1, 1]) { oval(a, q * 3, -11, 2.2, 2.4); fill(a, 'rgba(30,14,30,0.55)'); }
    eyes(a, 0, -11, 3, 1.4, s, { iris: ice ? '#50c8f0' : '#a8d030', fierce: true, lid: sh(c, -0.22) });
    poly(a, [-0.9, -9.8, 0.9, -9.8, 1.2, -7.8, -1.2, -7.8]); fill(a, sh(c, 0.12)); line(a, ink(c), 0.28);
    const o = s.s, P2 = () => blob(a, [-2.8, -6.4, 0, -6.8 - o * 0.6, 2.8, -6.4, 1.8, -5 + o * 1.6, 0, -4.6 + o * 2.2, -1.8, -5 + o * 1.6]); P2(); fill(a, '#2a1220'); line(a, ink(c), 0.4); poly(a, [-1.4, -6.5, -0.4, -6.5, -0.9, -5.4]); fill(a, '#f6e2b4');
  });
};
// ---------- 石の人形・雪だるま武者・化石の王獣・隕石 ----------
SPRITES.golem = (a, c, f, s, id) => {
  const br = sin(f * 0.04) * 0.5 + gait(s) * 1.2, snow = id === 'yeti', met = id === 'meteorg', bone = id === 'e_fossil', hot = 0.6 + 0.4 * sin(f * 0.09), G = met ? mix('#ff7a2a', '#ffe28a', hot) : '#7ff0d0';
  const lump = (x, y, rx, ry, n, t) => (snow ? ball(a, x, y, rx, ry, c, { ln: '#5a7090', tex: () => { if (D) dots(a, 'rgba(150,180,220,0.5)', [[x + rx * 0.3, y + ry * 0.2, 0.3], [x - rx * 0.2, y + ry * 0.5, 0.24], [x + rx * 0.1, y - ry * 0.5, 0.26]]); t?.(); } }) : rock(a, x, y, rx, ry, c, n, { tex: () => { if (met) crack(a, G, 0.5, [x - rx * 0.7, y - ry * 0.1, x - rx * 0.1, y + ry * 0.2, x + rx * 0.1, y - ry * 0.3, x + rx * 0.7, y + ry * 0.2]); else if (D) crack(a, sh(c, -0.45), 0.26, [x + rx * 0.1, y - ry * 0.7, x + rx * 0.3, y - ry * 0.2, x + rx * 0.1, y + ry * 0.1]); t?.(); } }));
  if (met) for (let i = 0; i < 4; i++) { const t = f * 0.03 + i * TAU / 4; if (sin(t) < 0) rock(a, cos(t) * 17, -19 + sin(t) * 5, 1.7, 1.5, c, i); }
  for (const q of [-1, 1]) { const u = step(s, q) * 3.2; lump(q * 5, -3.2 - u, 3.7, 4, q + 2); if (!snow) rock(a, q * 5.6, -0.6 - u, 4, 1.8, sh(c, -0.12), q + 5); else { ball(a, q * 5.4, -0.7 - u, 4, 1.7, '#a8483c', { ln: '#4a1c24' }); } }
  const y = -13.4 - br;
  const armed = q => at(a, q * 9.4 - (q < 0 ? s.s * 0.6 : 0), -17.4 - br, q * (0.2 - s.w * 1.8) + s.s * (q < 0 ? 1.15 : 0.35) + sway(s) * 0.3, () => {
    lump(q * 1.2, 4.4, 3, 4.2, q + 8); lump(q * 1.6, 11 + (q < 0 ? s.s * 1.2 : 0), 4.1, 3.8, q + 11, () => { if (D && !snow) seg(a, sh(c, -0.4), 0.3, [q * 1.6 - 1.4, 12.6 + (q < 0 ? s.s * 1.2 : 0), q * 1.6 - 1.4, 15], [q * 1.6 + 0.2, 12.8 + (q < 0 ? s.s * 1.2 : 0), q * 1.6 + 0.2, 15], [q * 1.6 + 1.8, 12.6 + (q < 0 ? s.s * 1.2 : 0), q * 1.6 + 1.8, 15]); });
    if (snow) { form(a, () => { a.beginPath(); a.moveTo(-3.8, -1); a.quadraticCurveTo(q * 0.6, -4.4, 4.2, -1); a.lineTo(4.6, 3.6); a.lineTo(-4.2, 3.6); a.closePath(); }, '#b84a40', 0, 1, 4, { ln: '#4a1c24', tex: () => seg(a, GOLD, 0.5, [-4.4, 0.6, 5, 0.6], [-4.4, 2.6, 5, 2.6]) }); } else if (!met && !bone) { moss(a, q * 1.2, 0.8, 3, 1.2, q * 0.12); }
    if (bone) for (const i of [-1, 0, 1]) limb(a, [q * 1.6 + i * 1.8, 13 + (q < 0 ? s.s * 1.2 : 0), q * 1.4 + i * 2.2, 15, q * 0.8 + i * 1.9, 16.6 + s.s * 2], 1.3, 0.2, '#fff2d4', { ln: '#6a4a2c' });
  });
  armed(-1); armed(1);
  lump(0, y, 9.2, 8, 0.4, () => { if (bone) for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { arcs(a, '#6a4a2c', 1.4, [0, y - 5 + i * 2.9, q * 5, y - 6 + i * 2.9, q * 7.4, y - 2.6 + i * 2.7]); arcs(a, '#fff2d4', 0.85, [0, y - 5 + i * 2.9, q * 5, y - 6 + i * 2.9, q * 7.4, y - 2.6 + i * 2.7]); } });
  if (snow) { // 胴よろい
    form(a, () => { a.beginPath(); a.moveTo(-7, y - 5); a.quadraticCurveTo(0, y - 2.6, 7, y - 5); a.lineTo(8, y + 3.6); a.quadraticCurveTo(0, y + 6.6, -8, y + 3.6); a.closePath(); }, '#b84a40', 0, y, 8, { ln: '#4a1c24', tex: () => { for (let r = 0; r < 3; r++) { arcs(a, '#6a2028', 0.4, [-9, y - 2.4 + r * 2.6, 0, y + 0.2 + r * 2.6, 9, y - 2.4 + r * 2.6]); if (D) for (let i = -3; i <= 3; i++) seg(a, '#ffe2a0', 0.4, [i * 2, y - 3.4 + r * 2.6 - abs(i) * 0.16, i * 2, y - 2.2 + r * 2.6 - abs(i) * 0.16]); } } });
    seg(a, '#4a1c24', 1.9, [-8.6, y + 4, 8.6, y + 4]); seg(a, '#f3e3bc', 1.2, [-8.6, y + 4, 8.6, y + 4]); star(a, 0, y + 4, 1.9, 0.5, 6); fill(a, '#eaf6ff'); line(a, '#4a6a94', 0.26);
  } else { star(a, 0, y + (bone ? -0.4 : 0), 3.3, 0.6, 6); fill(a, sh(c, -0.5)); gem(a, 0, y, 1.9, 2.8, met ? '#ffb04a' : bone ? '#ffcf5a' : '#6fe8cc', 0, { lw: 0.3 }); later(a, 0, y, 6.4, G, 0.35 + 0.15 * hot); if (D && !bone && !met) arcs(a, G, 0.4, [-6.4, y - 2.4, -5, y - 4, -4.2, y - 2], [4.2, y + 3.2, 5.6, y + 4, 6.6, y + 2.2]); }
  if (!snow && !met && !bone) { moss(a, -4.4, y - 6.4, 3.6, 1.4, -0.2); moss(a, 5.4, y - 6, 2.4, 1.1, 0.3); }
  const hy = -23.6 - br;
  if (bone) { // 角竜の頭骨
    for (const q of [-1, 1]) limb(a, [q * 3.6, hy - 2, q * 7, hy - 3.4, q * 8.6, hy - 8.4], 2.4, 0.3, '#fff2d4', { ln: '#6a4a2c', rings: 5, ring: '#c8a878' });
    form(a, () => blob(a, [-7.4, hy - 1, -6, hy - 6, 0, hy - 7, 6, hy - 6, 7.4, hy - 1, 4.6, hy + 2, 3, hy + 5.4, 0, hy + 6.4, -3, hy + 5.4, -4.6, hy + 2]), '#f6e4c0', 0, hy, 7, { ln: '#6a4a2c', tex: () => D && seg(a, '#b8925e', 0.24, [-1, hy - 7, -0.2, hy - 4.6, -1.2, hy - 3], [4, hy - 5, 3, hy - 3.6]) });
    limb(a, [0, hy + 3, -0.6, hy + 0.6, 0, hy - 1.6], 1.9, 0.3, '#fff2d4', { ln: '#6a4a2c' });
    for (const q of [-1, 1]) { oval(a, q * 3.1, hy - 0.6, 2, 2.1, q * 0.3); fill(a, '#2a1426'); oval(a, q * 3.1, hy - 0.4, s.hurt ? 0.9 : 1, s.hurt ? 0.25 : 1.1); fill(a, G); later(a, q * 3.1, hy - 0.4, 2.6, '#ffcf5a', 0.6); }
    for (const x of [-1.9, -0.6, 0.6, 1.9]) { poly(a, [x - 0.5, hy + 5 + s.s, x + 0.5, hy + 5 + s.s, x, hy + 6.8 + s.s]); fill(a, '#fff'); line(a, '#6a4a2c', 0.2); } form(a, () => poly(a, [-4, hy - 5.4, -4.6, hy - 9.6, -2, hy - 7.6, 0, hy - 11, 2, hy - 7.6, 4.6, hy - 9.6, 4, hy - 5.4]), GOLD, 0, hy - 7.4, 4, { ln: '#6a3f0c' });
    return;
  }
  lump(0, hy, 5.8, 5, 2.2);
  if (snow) {
    eyes(a, 0, hy + 0.6, 2.5, 1.2, s, { iris: '#4a8ae0', fierce: true, lid: '#d4e2f4' }); limb(a, [0, hy + 2, -1.6, hy + 2.6, -3.4, hy + 2.8], 1.5, 0.3, '#ff9a4a', { ln: '#8a3a14', rings: 4 }); mouth(a, 0.4, hy + 3.6, 1.3, s.s, { dip: 0.2 });
    form(a, () => { a.beginPath(); a.moveTo(-7.8, hy); a.quadraticCurveTo(-7.4, hy - 7.6, 0, hy - 7.8); a.quadraticCurveTo(7.4, hy - 7.6, 7.8, hy); a.lineTo(5.4, hy - 1); a.quadraticCurveTo(0, hy - 3.6, -5.4, hy - 1); a.closePath(); }, '#4a4f7c', 0, hy - 4, 7, { tex: () => D && seg(a, '#8f96c8', 0.24, [0, hy - 8, 0, hy - 2], [-3, hy - 7.4, -3.8, hy - 1.6], [3, hy - 7.4, 3.8, hy - 1.6]) });
    for (const q of [-1, 1]) limb(a, [q * 0.8, hy - 4.4, q * 3.6, hy - 6, q * 4.4, hy - 11.4], 2, 0.3, GOLD, { ln: '#6a3f0c' }); star(a, 0, hy - 4.4, 1.9, 0.5, 6); fill(a, '#fff4c4'); line(a, '#6a3f0c', 0.28);
    // えりまき
    form(a, () => blob(a, [-6, hy + 4, 0, hy + 6, 6, hy + 4, 5.8, hy + 6.8, 0, hy + 8, -5.8, hy + 6.8]), '#4a90c0', 0, hy + 6, 6); limb(a, [4, hy + 6.4, 8, hy + 7, 9 + sin(f * 0.1), hy + 10], 2.2, 2.4, '#4a90c0');
    return;
  }
  for (const q of [-1, 1]) { oval(a, q * 2.3, hy + 0.1, 1.8, 1.4); fill(a, '#231530'); oval(a, q * 2.3, hy + 0.2, 1.15, s.hurt || s.blink ? 0.22 : 0.95); fill(a, met ? '#ffd86a' : '#ffe98a'); if (!s.hurt && !s.blink) { oval(a, q * 2.3 - 0.3, hy - 0.1, 0.35); fill(a, '#fff'); } later(a, q * 2.3, hy, 2.4, '#ffd860', 0.5); }
  seg(a, ink(c), 0.9, [-4.6, hy - 1.6, -1, hy - 0.8], [4.6, hy - 1.6, 1, hy - 0.8]); seg(a, ink(c), 0.45, [-1.8, hy + 2.8, -0.6, hy + 2.4, 0.6, hy + 2.8, 1.8, hy + 2.4]);
  if (met) { for (const x of [-3.2, 0, 3.2]) flame(a, x, hy - 3.8, 1.7, 5.6 - abs(x) * 0.5, f + x * 9, '#e0522a', '#ffb040', '#fff0b0', 1); later(a, 0, hy - 6, 8, '#ff9a40', 0.35); for (let i = 0; i < 4; i++) { const t = f * 0.03 + i * TAU / 4; if (sin(t) >= 0) rock(a, cos(t) * 17, -19 + sin(t) * 5, 1.9, 1.6, c, i); } }
  else { moss(a, -0.4, hy - 4, 4, 1.5); limb(a, [0, hy - 5, 0.2, hy - 6.4, 0.6, hy - 7.6], 0.7, 0.5, '#5a9a40'); for (let i = 0; i < 5; i++) { const t = i * TAU / 5; oval(a, 0.6 + cos(t) * 1.1, hy - 8.2 + sin(t) * 1.1, 0.85); fill(a, '#fff6fa'); line(a, '#8a5a7a', 0.16); } dots(a, '#ffd35c', [[0.6, hy - 8.2, 0.7]]); }
};
// ---------- 胞子茸 ----------
SPRITES.shroom = (a, c, f, s) => {
  const br = sin(f * 0.07) * 0.5;
  for (const q of [-1, 1]) ball(a, q * 3.6, -1.2 - step(s, q) * 3, 3, 1.9, '#d8b184', { ln: '#6a4226' });
  at(a, 0, -gait(s) * 1.4 + s.w * 2 - s.s * 3, sway(s) * 0.13 - s.w * 0.18 + s.s * -0.3, () => {
    form(a, () => bz(a, [-5, -13, -5, -9, -7.4, -4, -4.6, -1.4, -2, -0.2, 2, -0.2, 4.6, -1.4, 7.4, -4, 5, -9, 5, -13, -5, -13]), '#f8ead0', 0, -7, 7, { ln: '#6a4a3a', tex: () => D && arcs(a, 'rgba(190,140,100,0.5)', 0.24, [-4.4, -4, -4.8, -2.6, -3.4, -1.6], [4.6, -5, 5, -3, 3.8, -1.8]) });
    eyes(a, 0, -7.8, 2.6, 1.4, s, { iris: '#a050d0', fierce: s.s > 0 || s.w > 0, lid: '#ead2b4' }); blush(a, 0, -5.4, 4.2, 1); mouth(a, 0, -5.4, 0.9 + s.s, max(0.5, s.s), { h: 1.7 });
    const t = -14.6 - br - s.w * 2, w = 12.4;
    // かさの裏のひだ
    form(a, () => { a.beginPath(); a.moveTo(-w + 0.6, t + 1.6); a.quadraticCurveTo(0, t + 7, w - 0.6, t + 1.6); a.quadraticCurveTo(0, t - 2, -w + 0.6, t + 1.6); a.closePath(); }, '#e8cbe0', 0, t + 2, 10, { ln: ink(c), tex: () => D && a.beginPath() === undefined && (() => { for (let i = -8; i <= 8; i++) { a.moveTo(i * 0.5, t); a.lineTo(i * 1.6, t + 6); } line(a, '#a87aa8', 0.22); })() });
    form(a, () => { a.beginPath(); a.moveTo(-w, t + 2); a.bezierCurveTo(-w, t - 14 - s.w * 2, w, t - 14 - s.w * 2, w, t + 2); a.quadraticCurveTo(w * 0.86, t + 3.4, w * 0.62, t + 2.4); a.quadraticCurveTo(0, t + 5, -w * 0.62, t + 2.4); a.quadraticCurveTo(-w * 0.86, t + 3.4, -w, t + 2); a.closePath(); }, c, 0, t - 3, 12, { tex: () => { if (D) for (let i = -4; i <= 4; i++) arcs(a, i % 2 ? 'rgba(255,240,255,0.22)' : 'rgba(90,40,130,0.18)', 0.6, [i * 0.8, t - 9, i * 2.6, t - 5, i * 2.9, t + 3]); } });
    for (const [x, y, r, k] of [[-6.6, -2.4, 2.2, 0.85], [1.6, -5.6, 2.8, 0.75], [7.6, -1.4, 1.7, 0.95], [-2.2, 0.8, 1.2, 0.8], [-3.2, -7, 1, 0.7], [5.6, -5.8, 0.9, 0.8]]) ball(a, x, t + y, r, r * k, '#fff4dc', { ln: sh(c, -0.45), lw: 0.26 });
  });
  if (D) for (let i = 0; i < 5; i++) { const u = (f * 0.005 + i / 5) % 1; oval(a, sin(i * 2.3 + f * 0.02) * 13, -12 - u * 12, 0.65 * (1 - u) + 0.15); fill(a, '#f4dcff'); }
  if (s.s > 0.1) for (let i = 0; i < 10; i++) { const x = -7 - s.s * (5 + i * 1.6), y = -9 + sin(i * 2.2) * 9 * s.s, r = 1 + i % 3 * 0.6; ball(a, x, y, r, r, i % 2 ? sh(c, 0.35) : '#b8e08a', { lw: 0.24 }); }
};
// ---------- 湖畔がに ----------
SPRITES.crab = (a, c, f, s) => {
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const up = s.m === null ? 0 : max(0, sin(s.m * 1.5 + i * 2 + (q > 0 ? PI : 0))) * 3, kx = q * (11.6 + i * 1.6), ky = -7.4 + i * 2 - up, ex = q * (13.6 + i * 1.9), ey = 0.5 - up; limb(a, [q * 6, -6 + i, q * 9, -8.6 + i * 1.6, kx, ky], 2.4, 1.7, c); limb(a, [kx, ky, kx + q * 1.6, ky + 2, ex, ey], 1.7, 0.4, sh(c, -0.12)); }
  at(a, sway(s) * 1.8, -gait(s) * 0.6, 0, () => {
    const claw = q => at(a, q * 9.6, -10.4, q * (-0.3 - s.w * 0.9 + s.s * 1.1 + sin(f * 0.08 + q) * 0.12), () => { limb(a, [q * -1, 1, q * 1.6, 1, q * 2.4, -2.4], 2.6, 2.2, c); const g_ = 0.3 + s.w * 0.6 - s.s * 0.5, K = q < 0 ? 1.12 : 0.96; at(a, q * 2.8, -3, 0, () => { const jaw = u => at(a, u * 0.4, -3.4, u * g_ * 0.6, () => form(a, () => { a.beginPath(); a.moveTo(u * -1, 1); a.quadraticCurveTo(u * 5, -0.6, u * 1, -6.6); a.quadraticCurveTo(u * 1.4, -3.2, -u * 0.2, -1.6); a.closePath(); }, c, u * 1.4, -2.4, 3.4, { tex: () => dots(a, '#fff0dc', [[u * 1.3, -5.6, 0.9]]) })); jaw(-1); jaw(1); ball(a, 0, -0.6, 4.3, 4.1, c, { tex: () => D && dots(a, sh(c, 0.45), [[-1.2, -1.6, 0.5], [0.6, -0.4, 0.4], [-0.4, 1, 0.36]]) }); }, K); });
    claw(-1); claw(1);
    form(a, () => bz(a, [-10, -8.6, -11, -12.4, -5.6, -14.6, 0, -14.6, 5.6, -14.6, 11, -12.4, 10, -8.6, 8, -2.4, -8, -2.4, -10, -8.6]), c, 0, -8.6, 10, { hi: 0.42, tex: () => { oval(a, 0, -3, 8, 3.4); fill(a, '#ffe6cc'); if (D) { dots(a, sh(c, 0.5), [[-6, -11, 0.7], [-4, -12.6, 0.5], [6.4, -10.6, 0.6], [4.6, -12.4, 0.45], [7.6, -8.6, 0.4]]); arcs(a, sh(c, -0.3), 0.35, [-3, -13.6, 0, -11.6, 3, -13.6]); arcs(a, 'rgba(180,100,70,0.5)', 0.24, [-5, -3.8, 0, -2.6, 5, -3.8]); } } });
    for (const q of [-1, 1]) for (const i of [0, 1]) { poly(a, [q * (9 + i * 0.7), -12 + i * 2.4, q * (11.8 + i * 0.4), -13 + i * 2.6, q * (9.8 + i * 0.4), -10.2 + i * 2.2]); fill(a, sh(c, 0.35)); line(a, ink(c), 0.28); }
    star(a, 5.2, -13.4, 1.9, 0.5); fill(a, '#ffd87a'); line(a, '#8a4a20', 0.28); // ついてきた海星
    for (const q of [-1, 1]) limb(a, [q * 3, -13, q * 3.4, -15, q * 3.9, -16.8 - s.w * 1.4], 1.6, 1.4, c);
    eyes(a, 0, -18 - s.w * 1.4, 3.9, 1.9, s, { iris: '#38a0c0', fierce: s.w > 0 || s.s > 0, lid: c }); blush(a, 0, -7.4, 5.4, 1.1, 'rgba(255,240,200,0.6)');
    mouth(a, 0, -7.6, 2, s.s, { h: 2.6 }); if (D) for (let i = 0; i < 3; i++) { const u = (f * 0.01 + i / 3) % 1; oval(a, -1.6 + i * 1.6 + sin(u * 6) * 0.6, -6 + u * -1.2 + 1.2, 0.7 * sin(u * PI) + 0.12); fill(a, '#f0fbff'); line(a, '#5a9ab8', 0.16); }
  });
};
// ---------- へび ----------
SPRITES.serpent = (a, c, f, s, id) => {
  const worm = id === 'sworm', lord = id === 'serpent', root = id === 'e_root', m = s.m === null ? f * 0.05 : s.m, belly = worm ? '#f6dfb0' : root ? '#d8c890' : '#eaf6e0', rings = root ? 0 : worm ? 9 : 0;
  const skin = (x, y, w) => { if (!D) return; if (root) { for (let i = -2; i <= 2; i++) arcs(a, i % 2 ? sh(c, -0.45) : sh(c, 0.3), 0.32, [x - w, y + i * 1.2, x, y + i * 1.5 - 0.8, x + w, y + i * 1.2]); return; } if (worm) return; for (let r = -2; r <= 1; r++) for (let i = -3; i <= 3; i++) { const u = x + (i + (r & 1) * 0.5) * 1.5, v = y + r * 1.4; a.beginPath(); a.arc(u, v, 0.8, 0.2, PI - 0.2); line(a, sh(c, -0.32), 0.2); } };
  // とぐろ(うしろから前へ)
  const lift = i => (s.m === null ? 0 : abs(sin(m - i * 0.8)) * 2);
  limb(a, [9, -2.4 - lift(6), 14, -1 - lift(7), 17 + sway(s), -3, 19 + sin(f * 0.08) * 1.4, -8], 4, 0.7, c, { rings: rings ? 6 : 0 });
  if (lord) { const X = 18.6 + sin(f * 0.08) * 1.4; form(a, () => { a.beginPath(); a.moveTo(X, -6.6); a.quadraticCurveTo(X - 3, -10, X - 1, -13); a.quadraticCurveTo(X + 0.6, -10.6, X + 1.4, -12.4); a.quadraticCurveTo(X + 3.6, -10, X + 0.6, -6.6); a.closePath(); }, '#7fe0e0', X, -9.6, 3); }
  ball(a, 5.4, -3.6 - lift(4), 7.4, 4.4, c, { tex: () => { skin(6.4, -5 - lift(4), 7); if (worm) for (const x of [0, 3, 6, 9]) arcs(a, sh(c, -0.35), 0.35, [x + 1, -9, x + 2.4, -4, x + 0.6, 1]); } });
  ball(a, 2.4, -5.6 - lift(2), 6.6, 3.6, c, { tex: () => { skin(2.4, -6.6 - lift(2), 6); if (worm) for (const x of [-3, 0, 3, 6]) arcs(a, sh(c, -0.35), 0.35, [x, -10, x + 1.4, -5.6, x, -2]); } });
  const hx = -5 + s.w * 4 - s.s * 9 + sway(s) * 1.6, hy = -18.4 - s.w * 4 + s.s * 8;
  if (lord || id === 'eel') { // 背びれ
    for (const u of [0.25, 0.45, 0.65, 0.82]) { const x = lerp(lerp(1, 4.6 + s.w * 3, u), lerp(4.6 + s.w * 3, hx + 1.6, u), u), y = lerp(lerp(-5, -12, u), lerp(-12, hy + 2, u), u); form(a, () => { a.beginPath(); a.moveTo(x, y + 2); a.quadraticCurveTo(x + 5, y + 1, x + 6.4, y - 2 + sin(f * 0.1 + u * 5) * 0.6); a.quadraticCurveTo(x + 3, y - 2.6, x, y - 2.4); a.closePath(); }, lord ? '#7fe0e0' : '#ffcf7a', x + 3, y, 3); }
  }
  const N = limb(a, [0, -5, 4.6 + s.w * 3, -11, hx + 1.4, hy + 2], 6.8, 5.6, c, { rings, tex: () => { for (let i = 0; i < 4; i++) skin(3 - i * 1.2, -7 - i * 3.2, 4); } });
  if (!worm) { a.beginPath(); for (let i = 0; i <= 8; i++) { const [x, y, r] = N(i / 8); a.lineTo(x - cos(r) * 1.7, y - sin(r) * 1.7); } line(a, sh(belly, -0.4), 2.5); line(a, belly, 2); if (D) for (let i = 1; i < 8; i++) { const [x, y] = N(i / 8); seg(a, sh(belly, -0.35), 0.22, [x - 2.7, y - 0.4, x - 0.8, y]); } }
  if (worm) { // 砂くぐり: 目のない丸い口。歯が輪にならぶ
    ball(a, hx, hy, 6, 5.6, c, { tex: () => D && arcs(a, sh(c, -0.35), 0.35, [hx + 2.4, hy - 6, hx + 5, hy, hx + 2.4, hy + 6]) });
    const o = 3.4 + s.s * 1.6 - s.w * 1.2, mx = hx - 1.4, my = hy + 0.6; ball(a, mx, my, o + 1, o + 0.8, '#f0a890', { ln: '#6a2a2a' }); oval(a, mx, my, o, o * 0.94); fill(a, grad(a, 0, my - o, 0, my + o, 0, '#3a0a1c', 1, '#8a2434')); line(a, '#4a1420', 0.3);
    for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + 0.2; at(a, mx + cos(t) * o * 0.96, my + sin(t) * o * 0.9, t, () => { poly(a, [0.2, -0.75, -o * 0.42, 0, 0.2, 0.75]); fill(a, '#fff6dc'); line(a, '#6a3a2a', 0.18); }); }
    for (const q of [-1, 1]) eye(a, hx + (q > 0 ? 3.4 : -3.4), hy - 4.7, 1.15, q, s, { iris: '#e0a020', open: 0 });
    for (let i = 0; i < 4; i++) { const u = (f * 0.012 + i / 4) % 1; oval(a, -7 + i * 5, -u * 3 + 0.6, 0.8 * (1 - u) + 0.2); fill(a, '#ecd09a'); }
    for (const x of [-9, 12]) ball(a, x, 0.4, 3.2, 1.2, '#ecd09a', { ln: '#8a6430' });
    if (s.s > 0.15) for (let i = 0; i < 6; i++) ball(a, mx - 5 - i * 1.7 * s.s, my + sin(i * 2.4) * 3, 1.1 - i * 0.08, 1 - i * 0.08, '#f0d49a', { ln: '#8a6430', lw: 0.24 });
    return;
  }
  // 頭
  if (lord) for (const q of [1, -1]) limb(a, [hx + 1 + q * 2.4, hy - 3.6, hx + 3.6 + q * 2.4, hy - 6.6, hx + 5 + q * 3, hy - 10.6], 1.9, 0.3, '#fff0c8', { ln: '#6a4a1c', rings: 4, ring: '#c89a50' });
  if (root) for (const q of [1, -1]) { const T = limb(a, [hx + 1 + q * 2.4, hy - 3, hx + 2 + q * 3.4, hy - 6.6, hx + 1.6 + q * 5.4, hy - 9], 1.8, 0.6, '#a8804c'); const e = T(1); softLeaf(a, e[0], e[1], 3.8, 1.6, -PI / 2 + q * 0.7, '#a8dc5a'); softLeaf(a, e[0], e[1], 3.2, 1.4, -PI / 2 - q * 0.6, '#8ac84a'); }
  for (const q of [1, -1]) if (!root) form(a, () => { const X = hx + 1 + q * 4.4, e = sin(f * 0.1 + q) * 0.6; a.beginPath(); a.moveTo(X - q, hy - 2); a.quadraticCurveTo(X + q * 3.6, hy - 5, X + q * 4.4, hy - 3 + e); a.quadraticCurveTo(X + q * 3, hy - 1, X + q * 4.2, hy + 1 + e); a.quadraticCurveTo(X + q * 2, hy + 1.6, X - q, hy + 2.6); a.closePath(); }, lord ? '#7fe0e0' : '#ffcf7a', hx + q * 7, hy, 4, { tex: () => D && seg(a, 'rgba(20,60,100,0.35)', 0.24, [hx + 1 + q * 4, hy, hx + 1 + q * 8, hy - 2.6], [hx + 1 + q * 4, hy + 0.6, hx + 1 + q * 8, hy + 0.4]) });
  form(a, () => bz(a, [hx - 6.8, hy + 1.4, hx - 7, hy - 2.4, hx - 4.6, hy - 5.4, hx, hy - 5.4, hx + 4.6, hy - 5.4, hx + 6.6, hy - 2.4, hx + 6, hy + 1, hx + 5, hy + 4.8, hx - 4.6, hy + 5.6, hx - 6.8, hy + 1.4]), c, hx, hy, 6.6, { tex: () => { oval(a, hx - 2, hy + 4.4, 6, 2.7); fill(a, belly); if (root) skin(hx, hy - 2, 6); else if (D) dots(a, sh(c, -0.25), [[hx + 1, hy - 4.4, 0.8, 0.5], [hx - 1.6, hy - 4.6, 0.6, 0.4], [hx + 3.6, hy - 3.6, 0.7, 0.5]]); } });
  if (root) moss(a, hx + 0.6, hy - 4.6, 3.4, 1.2);
  if (lord) { gem(a, hx - 1, hy - 4.4, 1.3, 2, '#fff0a8', 0, { lw: 0.28 }); later(a, hx - 1, hy - 4.4, 4, '#fff0a8', 0.4); for (const q of [-1, 1]) { const E = [hx - 3.4 + q * 2.6, hy + 2, hx - 7 + q * 5, hy + 2.6, hx - 6 + q * 7 + sin(f * 0.08 + q) * 0.8, hy + 7.4]; arcs(a, '#1c3a6a', 0.9, E); arcs(a, '#a8f0f0', 0.5, E); } }
  if (sin(f * 0.12) > 0.5 || s.s > 0) { const X = hx - 6, l = 3 + s.s * 3; seg(a, '#7a1c3c', 1, [X, hy + 2.8, X - l, hy + 3.4], [X - l, hy + 3.4, X - l - 1.8, hy + 2.2], [X - l, hy + 3.4, X - l - 1.8, hy + 4.8]); seg(a, '#ff7088', 0.55, [X, hy + 2.8, X - l, hy + 3.4], [X - l, hy + 3.4, X - l - 1.8, hy + 2.2], [X - l, hy + 3.4, X - l - 1.8, hy + 4.8]); }
  eyes(a, hx - 1.4, hy - 1, 2.7, 1.45, s, { iris: lord ? '#ffd040' : root ? '#d8e040' : '#f0a030', fierce: lord || root || s.w > 0 || s.s > 0, slit: true, lid: sh(c, -0.1) });
  if (D) dots(a, ink(c), [[hx - 5.4, hy + 0.9, 0.22], [hx - 4, hy + 1.1, 0.22]]); mouth(a, hx - 2.4, hy + 2.4, 2.8, s.s, { h: 3.6, fang: 2, dip: 0.7 });
};
// ---------- 火とかげ・子竜・火口の竜 ----------
SPRITES.lizard = (a, c, f, s, id) => {
  const sw = sin(f * 0.09) * 1.6 + sway(s) * 3, dr = id === 'drake', lord = id === 'wyrm', belly = '#ffe2a8', wingK = lord ? 1 : dr ? 0.62 : 0;
  const wingD = q => at(a, 3 + q * 1.4, -11.4, 0.1 + sin(f * 0.07) * 0.1 - s.w * 0.4 + s.s * 0.6 + (q > 0 ? 0.28 : 0), () => batWing(a, 1, q > 0 ? c : sh(c, -0.2), { k: wingK, edge: '#ffb054' }));
  if (wingK) wingD(-1);
  const T = limb(a, [5, -5, 12, -2, 17, -4 + sw * 0.4, 16.4, -12 + sw], 5.4, 1.4, c, { tex: () => D && arcs(a, belly, 1.1, [6, -2.4, 13, -1, 17.4, -8 + sw]) });
  for (const u of [0.25, 0.42, 0.58, 0.72]) { const [x, y, r] = T(u); at(a, x, y, r, () => { poly(a, [2.4 - u * 1.8, -1, 4.8 - u * 2, 0.3, 2.2 - u * 1.8, 1]); fill(a, '#ffc24a'); line(a, '#7a3a10', 0.24); }); }
  const e = T(1); if (dr || lord) at(a, e[0], e[1] + 0.6, 0.2, () => { poly(a, [0, -4.6, 2.2, -1, 0, 0.8, -2.2, -1]); fill(a, lord ? '#ffc24a' : sh(c, -0.35)); line(a, ink(c), 0.3); }); else { flame(a, e[0], e[1], 2.2, 7, f, '#ff6a2a', '#ffb83a', '#fff2b0', 1); later(a, e[0], e[1] - 3, 7.4, '#ffae50', 0.45); }
  const leg = (x, q, col) => { const u = step(s, q); limb(a, [x, -6, x + 1.6, -3.4 - u * 2, x - 0.4 + sway(s) * q * 2, -1 - u * 2.8], 4, 2.6, col); ball(a, x - 1.2 + sway(s) * q * 2, -0.7 - u * 2.8, 2.7, 1.4, col); for (const i of [-1, 0, 1]) { oval(a, x - 2.8 + i * 1.1 + sway(s) * q * 2, -0.1 - u * 2.8, 0.6, 0.42); fill(a, '#fff2d0'); line(a, ink(c), 0.2); } };
  leg(5.6, -1, sh(c, -0.16)); leg(-3, 1, sh(c, -0.16));
  at(a, -s.s * 4 + s.w * 2 + sway(s) * 1.2, -gait(s), 0, () => {
    const by = -8;
    for (const [x, y, h] of [[1.4, by - 5, 3.4], [4, by - 4.8, 3.2], [6.6, by - 3.6, 2.6]]) { const t = sin(f * 0.14 + x) * 0.3; poly(a, [x - 1.5, y + 1.4, x + 1 + t, y - h, x + 1.8, y + 1.6]); fill(a, '#ffc24a'); line(a, '#7a3a10', 0.28); }
    form(a, () => bz(a, [-6, by + 1, -7, by - 4, -2, by - 6, 2.4, by - 5.8, 7, by - 5.6, 9.6, by - 2, 9, by + 2, 8, by + 6.4, -4, by + 6.6, -6, by + 1]), c, 1.6, by, 8.4, { tex: () => { oval(a, -2, by + 5, 7, 3.6); fill(a, belly); if (D) { arcs(a, '#d89a5a', 0.24, [-7, by + 3.4, -2, by + 4.6, 4, by + 3.6], [-6, by + 5, -2, by + 6, 3.6, by + 5]); for (const [x, y] of [[3, -2.6], [5, -1.6], [4, -0.4], [6.4, 0], [1.4, -1.4], [6.6, -2.8], [2.6, 0.6]]) { a.beginPath(); a.arc(x, by + y, 0.7, 0.2, PI - 0.2); line(a, sh(c, -0.35), 0.24); } } } });
    if (wingK) wingD(1);
    const hx = -5.8, hy = -14.4 - s.w;
    limb(a, [-1.4, by - 2, -3, by - 5, hx + 1.4, hy + 2], 6, 6, c, { lw: 0.01, ln: c });
    if (lord || dr) for (const q of [1, -1]) limb(a, [hx + 1.4 + q * 2.4, hy - 3.6, hx + 4.6 + q * 2.4, hy - 4.6, hx + (lord ? 8 : 5.8) + q * 2, hy - (lord ? 10 : 7)], lord ? 2.4 : 1.7, 0.3, '#fff0cc', { ln: '#6a3a1c', rings: lord ? 6 : 4, ring: '#c89058' });
    else for (const [dx, r] of [[-1, -0.2], [1.4, 0.2], [3.6, 0.6]]) at(a, hx + dx, hy - 4.4, r, () => { poly(a, [-1.2, 1, 0.2, -3.2 + sin(f * 0.12 + dx) * 0.3, 1.3, 1]); fill(a, '#ffc24a'); line(a, '#7a3a10', 0.28); });
    for (const q of [1, -1]) form(a, () => { const X = hx + 1 + q * 5; a.beginPath(); a.moveTo(X - q * 0.8, hy - 1.6); a.lineTo(X + q * 3.2, hy - 3.4); a.lineTo(X + q * 2.2, hy - 0.8); a.lineTo(X + q * 3, hy + 1.2); a.lineTo(X - q * 0.4, hy + 1.6); a.closePath(); }, '#ffb054', hx + q * 7, hy, 3, { ln: '#7a3a10', lw: 0.3 });
    form(a, () => bz(a, [hx - 7, hy + 1.6, hx - 6.8, hy - 1.4, hx - 5, hy - 5.2, hx, hy - 5.2, hx + 5, hy - 5.2, hx + 6.4, hy - 2, hx + 6, hy + 1, hx + 5.2, hy + 4.6, hx - 6, hy + 5.6, hx - 7, hy + 1.6]), c, hx, hy, 6.8, { tex: () => { oval(a, hx - 2.4, hy + 4.4, 5.6, 2.8); fill(a, belly); if (D) dots(a, sh(c, -0.24), [[hx + 3, hy - 3.6, 0.7, 0.5], [hx + 4.4, hy - 1.8, 0.6], [hx + 1, hy - 4.4, 0.6, 0.4]]); } });
    eyes(a, hx - 1.2, hy - 0.8, 2.8, 1.5, s, { iris: lord ? '#ffe040' : dr ? '#50d080' : '#ffb020', fierce: true, slit: dr || lord, lid: sh(c, -0.14) });
    if (D) dots(a, ink(c), [[hx - 5.4, hy + 1.2, 0.26, 0.2], [hx - 3.8, hy + 1.4, 0.26, 0.2]]); mouth(a, hx - 2.4, hy + 2.4, 2.9, s.s, { h: 3.8, fang: 4, dip: 0.6 }); if (!lord) blush(a, hx - 1.2, hy + 1.8, 4.6, 0.8);
    if (lord) { gem(a, hx - 0.6, hy - 3.8, 1.1, 1.8, '#ffb040', 0, { lw: 0.26 }); }
    if (s.s > 0.1) { const n = lord ? 8 : 6; for (let i = n - 1; i >= 0; i--) { const u = i / n, x = hx - 6 - i * 2 * s.s, y = hy + 3.4 + sin(f * 0.7 + i) * i * 0.35, r = 0.9 + i * (lord ? 0.52 : 0.42); oval(a, x, y, r, r * 0.9); fill(a, '#f0502a'); line(a, '#7a1c14', 0.24); oval(a, x + 0.3, y, r * 0.66); fill(a, '#ffb83a'); oval(a, x + 0.5, y, r * 0.34); fill(a, '#fff6c8'); void u; } later(a, hx - 11, hy + 3, 10, '#ff9a40', 0.4 * s.s); }
  });
};
// ---------- さそり ----------
SPRITES.scorpion = (a, c, f, s, id) => {
  const king = id === 'sphinx';
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const up = s.m === null ? 0 : max(0, sin(s.m * 1.6 + i * 2.2 + (q > 0 ? PI : 0))) * 2.8, x = q * (9 + i * 1.6), y = -7.6 + i * 2 - up; limb(a, [q * 3.4, -5.4 + i * 0.6, q * 6, -8.4 + i * 1.4, x, y], 2, 1.5, sh(c, -0.12)); limb(a, [x, y, x + q * 1, y + 2, q * (11.4 + i * 1.8), 0.5 - up], 1.5, 0.4, sh(c, -0.22)); }
  // 尾: ためて、頭ごしに突き出す。節はつながる
  const P = [[7, -7], [12.4, -9.4], [14.4, -15.4], [11.6 - s.s * 3, -21 + s.w], [5 - s.s * 7, -23.4 + s.w * 1 + s.s * 3], [-1.6 - s.s * 9, -21.6 + s.s * 10 + sin(f * 0.07) * 0.8]];
  a.beginPath(); P.forEach(([x, y], i) => a.lineTo(x + sway(s) * i * 0.4, y)); line(a, ink(c), 3.4); line(a, sh(c, -0.25), 2.6);
  P.forEach(([x, y], i) => { const n = P[min(5, i + 1)], p = P[max(0, i - 1)], r = Math.atan2(n[1] - p[1], n[0] - p[0]); if (i < 5) ball(a, x + sway(s) * i * 0.4, y, 3.5 - i * 0.26, 2.7 - i * 0.16, c, { r, tex: () => D && at(a, x + sway(s) * i * 0.4, y, r, () => arcs(a, king ? '#7a3f0a' : sh(c, -0.35), 0.4, [1.4, -3, 2.4, 0, 1.4, 3])) }); });
  const [tx0, ty] = P[5], tx = tx0 + sway(s) * 2; ball(a, tx, ty, 2.7, 2.5, king ? '#c04a7a' : '#a03a6a', { ln: '#3a0a2a' }); form(a, () => { a.beginPath(); a.moveTo(tx - 1.6, ty - 1.8); a.quadraticCurveTo(tx - 7, ty - 0.6, tx - 5.4, ty + 5.4); a.quadraticCurveTo(tx - 3.6, ty + 1.8, tx - 0.4, ty + 2); a.closePath(); }, king ? '#c04a7a' : '#a03a6a', tx - 3, ty + 1, 3.6, { ln: '#3a0a2a' }); if (D) { const u = (f * 0.02) % 1; oval(a, tx - 5.4, ty + 5.8 + u * 3, 0.5 * (1 - u) + 0.15, 0.7 * (1 - u) + 0.15); fill(a, '#c8f05a'); line(a, '#4a6a10', 0.16); }
  if (king) for (const [i, x] of [[1, 0], [3, 0]]) { const [px, py] = P[i]; void x; ball(a, px, py, 1.3, 1.3, '#58c8d8', { ln: '#1c4a5a', lw: 0.26 }); }
  at(a, -gait(s) * 0.6, -gait(s) * 0.6, 0, () => {
    form(a, () => bz(a, [-4, -4, -4, -11, 0, -12.4, 3, -12, 8, -11.4, 10.4, -8, 9.4, -5, 8, -1.6, -3, -1.4, -4, -4]), c, 3, -7, 7.6, { tex: () => { for (const x of [0, 3, 6]) { arcs(a, king ? '#8a4a10' : sh(c, -0.36), 0.5, [x, -13, x + 2.4, -7, x, -1]); if (D) arcs(a, sh(c, 0.42), 0.3, [x + 0.6, -12.6, x + 3, -7, x + 0.6, -2]); } if (king) for (const x of [1.8, 4.8]) dots(a, '#ffe9a0', [[x + 0.4, -8.4, 0.8]]); } });
    const arm = q => at(a, q > 0 ? -3.4 : -10.4, q > 0 ? -2.6 : -5, q * 0.1 - s.w * q * 0.4, () => { const X = q > 0 ? -5 - s.s * 4 : -7.4 - s.s * 3.4, K = q > 0 ? 0.98 : 0.92; limb(a, [0, 0, q * 2 - 1.6, 2, X + 1.6, 0.8], 2.4, 2.2, c); at(a, X, 0.2, 0.1, () => { const g_ = 0.25 + s.w * 0.6 - s.s * 0.4 + sin(f * 0.07 + q) * 0.06; for (const u of [-1, 1]) at(a, -1.6, u * 0.6, -u * g_ * 0.6, () => form(a, () => { a.beginPath(); a.moveTo(1, u * 1.6); a.quadraticCurveTo(-3.4, u * 3.2, -5.4, u * 0.3); a.quadraticCurveTo(-3, u * 0.9, -0.6, -u * 0.3); a.closePath(); }, c, -2, u, 3.2)); ball(a, 0, 0, 3.1, 2.8, c, { tex: () => D && dots(a, sh(c, 0.45), [[0.4, -1.2, 0.4], [1.2, 0, 0.32]]) }); }, K); });
    arm(-1);
    const hx = -4.4, hy = -8.4;
    form(a, () => bz(a, [hx - 6, hy + 1, hx - 6, hy - 3.4, hx - 3, hy - 4.8, hx, hy - 4.8, hx + 3.4, hy - 4.8, hx + 6, hy - 3, hx + 5.6, hy + 1, hx + 5, hy + 5, hx - 5, hy + 5.2, hx - 6, hy + 1]), c, hx, hy, 6);
    if (king) { // 王の頭巾
      for (const q of [-1, 1]) form(a, () => { const X = hx + q * 4.6; a.beginPath(); a.moveTo(X - q, hy - 3.6); a.quadraticCurveTo(X + q * 3.8, hy - 1, X + q * 3, hy + 4.4); a.lineTo(X - q * 0.2, hy + 4); a.closePath(); }, '#3f78c0', hx + q * 6, hy, 4, { ln: '#1c2f5a', tex: () => seg(a, '#ffd35c', 0.7, [hx + q * 2, hy - 1, hx + q * 10, hy - 1], [hx + q * 2, hy + 1, hx + q * 10, hy + 1], [hx + q * 2, hy + 3, hx + q * 10, hy + 3]) });
      form(a, () => { a.beginPath(); a.moveTo(hx - 6, hy - 2.4); a.quadraticCurveTo(hx - 5, hy - 8, hx, hy - 8); a.quadraticCurveTo(hx + 5, hy - 8, hx + 6, hy - 2.4); a.quadraticCurveTo(hx, hy - 5, hx - 6, hy - 2.4); a.closePath(); }, '#3f78c0', hx, hy - 5.4, 6, { ln: '#1c2f5a', tex: () => { for (const x of [-4, -2, 0, 2, 4]) seg(a, '#ffd35c', 0.6, [hx + x, hy - 9, hx + x * 1.3, hy - 2]); } }); a.beginPath(); a.moveTo(hx - 6, hy - 2.6); a.quadraticCurveTo(hx, hy - 5.2, hx + 6, hy - 2.6); line(a, '#7a3f0a', 1.6); line(a, '#ffd35c', 1); limb(a, [hx, hy - 4.6, hx - 1.8, hy - 8, hx - 0.4, hy - 10.4], 1.6, 0.6, '#ffd35c', { ln: '#7a3f0a' }); dots(a, '#e2504a', [[hx, hy - 4.4, 0.8]]);
    } else for (const q of [-1, 1]) { poly(a, [hx + q * 2, hy - 4, hx + q * 3.6, hy - 6.6, hx + q * 4.2, hy - 3.2]); fill(a, sh(c, 0.3)); line(a, ink(c), 0.28); }
    eyes(a, hx - 0.4, hy - 0.2, 2.7, 1.45, s, { iris: king ? '#40d0e0' : '#c0e040', fierce: true, lid: sh(c, -0.14), slit: king });
    for (const q of [-1, 1]) at(a, hx - 0.4 + q * 1.4, hy + 3.2, q * (0.1 + s.s * 0.4), () => { limb(a, [0, 0, q * 0.8, 1.4, -q * 0.3, 2.4], 1.2, 0.3, '#ffe6b8', { ln: ink(c) }); }); mouth(a, hx - 0.4, hy + 2.6, 1, s.s, { dip: 0.3 });
    arm(1);
  });
};
// ---------- 針まる草 ----------
SPRITES.cactus = (a, c, f, s) => {
  for (const q of [-1, 1]) ball(a, q * 3.6, -1 - step(s, q) * 3, 3, 1.9, sh(c, -0.22), { r: -q * step(s, q) * 0.5 });
  at(a, 0, -gait(s) * 1.6, sway(s) * 0.12 - s.w * 0.2 + s.s * -0.24, () => {
    const spines = (L, k = 1) => { for (const [x, y] of L) { dots(a, '#fff4c8', [[x, y, 0.42]]); seg(a, '#fffbe4', 0.26, [x, y, x - 1.3 * k, y - 1.1 - s.w], [x, y, x + 1.3 * k, y - 1.1 - s.w], [x, y, x, y - 1.6 - s.w], [x, y, x - 1.2 * k, y + 0.6], [x, y, x + 1.2 * k, y + 0.6]); } };
    for (const q of [-1, 1]) at(a, q * 5.4, -11, q * (s.w * 0.9 - s.s * 0.6) + sin(f * 0.06 + q) * 0.08, () => { const H = q > 0 ? 9 : 7; limb(a, [0, 0, q * 5.4, 1.2, q * 5, -H], 4.4, 4.8, c, { bulge: 0.08, tex: () => D && arcs(a, sh(c, -0.3), 0.3, [q * 3.6, 0, q * 4, -4, q * 3.8, -H - 2], [q * 5.6, 0, q * 6, -4, q * 5.6, -H - 2]) }); spines([[q * 4.8, -H + 0.6], [q * 5, -3], [q * 2, 0.4]], 0.8); if (q < 0) { for (let i = 0; i < 5; i++) { const t = i * TAU / 5; oval(a, q * 5 + cos(t) * 1.2, -H - 2.6 + sin(t) * 0.7, 0.9); fill(a, '#ffd070'); line(a, '#a05a1c', 0.2); } dots(a, '#fff2b0', [[q * 5, -H - 2.6, 0.7]]); } });
    form(a, () => bz(a, [-6.4, -4, -7.8, -10, -7.4, -18, -6.4, -20.6, -5, -26.4, 5, -26.4, 6.4, -20.6, 7.4, -18, 7.8, -10, 6.4, -4, 5.6, -0.4, -5.6, -0.4, -6.4, -4]), c, 0, -13, 11.5, { d: 1.8, tex: () => { for (const x of [-4.6, -1.6, 1.6, 4.6]) { arcs(a, sh(c, -0.32), 0.6, [x * 0.5, -26, x * 1.3, -13, x * 0.8, 0]); if (D) arcs(a, sh(c, 0.4), 0.3, [x * 0.5 - 0.7, -25, x * 1.3 - 0.8, -13, x * 0.8 - 0.7, 0]); } } });
    spines([[-3.2, -20.4], [3.2, -20.8], [0, -22.8], [-5.4, -11.4], [5.6, -11.6], [-3, -5], [3.2, -4.8], [0.2, -6.8]]);
    eyes(a, 0, -14.8, 2.9, 1.5, s, { iris: '#f0a030', fierce: true, lid: sh(c, -0.12) }); blush(a, 0, -12.2, 4.6, 1); const o = s.s; if (o > 0.08) mouth(a, 0, -11.4, 1.6, o, { h: 3 }); else mouth(a, 0, -11.2, 1.1, 0, { dip: -0.2, up: -0.3 });
    // 頭の花
    at(a, 1.8, -25.6, 0.12 + sin(f * 0.06) * 0.06, () => { for (const t of [-1.3, 1.3, -0.75, 0.75, -0.25, 0.3]) softLeaf(a, 0, 0, 4.4, 1.7, -PI / 2 + t, '#ff86ac', { ln: '#8a2450' }); dots(a, '#ffd35c', [[0, -0.8, 1.1]]); if (D) dots(a, '#c07a1a', [[-0.4, -1, 0.2], [0.4, -0.7, 0.2], [0, -1.4, 0.18]]); });
  });
  if (s.s > 0.1) for (let i = 0; i < 7; i++) { const x = -8 - s.s * (9 + i * 1.6), y = -20 + i * 2.6; leaves(a, '#4a5a24', 0.55, [[x - 0.4, y, x + 2, y, x + 4.4, y + 0.3]]); leaves(a, '#fffbe0', 0.32, [[x, y, x + 2, y, x + 4, y + 0.3]]); }
};
// ---------- 硝子の番兵 ----------
SPRITES.crystal = (a, c, f, s) => {
  const y = -14.6 + sin(f * 0.08) * 1.6 - gait(s) * 1.4, spin = s.m === null ? f * 0.02 : s.m * 0.8;
  const orbit = front => { for (let i = 0; i < 4; i++) { const t = spin + i * TAU / 4, out = 12.4 + s.w * 3 - s.s * 4; if ((sin(t) > 0) !== front) continue; gem(a, cos(t) * out - s.s * 12 * (i === 0 ? 1 : 0), y + sin(t) * 5, 2.3, 4.6, ['#a0e0ff', '#c8b8ff', '#ffc4e0', '#b0f4dc'][i], cos(t) * 0.4); } };
  orbit(false);
  for (const [x, dy, w, h, r] of [[-5.4, 3.4, 2.6, 6, -0.6], [5.4, 3.4, 2.6, 6, 0.6], [-6.4, -2.6, 2.2, 5, -1], [6.4, -2.6, 2.2, 5, 1]]) gem(a, x, y + dy, w, h, mix(c, '#b8a0ff', 0.35), r);
  at(a, 0, y, sway(s) * 0.12, () => {
    const w = 7.8 + s.s, h = 11.4 + s.w; gem(a, 0, 0, w, h, c, 0);
    clip(a, () => poly(a, [0, -h, w, -h * 0.28, w * 0.62, h * 0.7, 0, h, -w * 0.62, h * 0.7, -w, -h * 0.28]), () => { if (D) { poly(a, [-w, h * 0.1, w, -h * 0.5, w, -h * 0.34, -w, h * 0.26]); fill(a, 'rgba(255,255,255,0.3)'); poly(a, [-w, h * 0.34, w, -h * 0.26, w, -h * 0.2, -w, h * 0.4]); fill(a, 'rgba(255,220,250,0.4)'); poly(a, [w * 0.1, h, w, h * 0.2, w, h]); fill(a, 'rgba(160,130,255,0.35)'); } });
    // 光る芯と、星をはめた胸当て
    form(a, () => poly(a, [-5.2, 3, 0, 5.2, 5.2, 3, 3.6, 6.6, 0, 8.4, -3.6, 6.6]), GOLD, 0, 5, 5, { ln: '#6a3f0c' }); star(a, 0, 5.8, 1.6, 0.5, 4); fill(a, '#fff'); line(a, '#6a8ab0', 0.24);
    form(a, () => poly(a, [-4.6, -6, -5.4, -10, -2.6, -8.4, 0, -12.6, 2.6, -8.4, 5.4, -10, 4.6, -6, 0, -7.4]), GOLD, 0, -8, 5, { ln: '#6a3f0c' }); gem(a, 0, -8.6, 0.9, 1.5, '#ff9ad0', 0, { lw: 0.22 });
    eyes(a, 0, -1.4, 2.8, 1.5, s, { iris: '#4a80f0', fierce: true, lid: '#7ab8e4' }); mouth(a, 0, 1.6, 1, s.s, { dip: 0.2 });
  });
  orbit(true); if (D) for (let i = 0; i < 4; i++) { const u = (f * 0.01 + i * 0.27) % 1; star(a, sin(i * 2.4) * 11, y + cos(i * 3.1) * 9, 1.2 * sin(u * PI) + 0.05, 0.25, 4); fill(a, '#fff'); }
  later(a, 0, y, 15, '#bfeaff', 0.25);
};
// ---------- 溶岩亀 ----------
SPRITES.turtle = (a, c, f, s) => {
  const br = sin(f * 0.04) * 0.4, tuck = s.w * 5, sk = '#8a8492', hot = mix('#ff6a20', '#ffd860', 0.5 + 0.5 * sin(f * 0.08));
  const foot = (x, u) => { limb(a, [x * 0.8, -6, x, -4 - u, x, -1.4 - u], 4.6, 4.4, sk); ball(a, x, -1 - u, 3, 1.6, sk); for (const i of [-1, 0, 1]) { oval(a, x + i * 1.5 - 0.4, -0.1 - u, 0.7, 0.5); fill(a, '#ffe6b8'); line(a, '#3a2f3a', 0.2); } };
  limb(a, [10, -6, 14, -5, 15.4 + sin(f * 0.08), -2.6], 3, 0.5, sk); foot(9, step(s, 1) * 2.8); foot(-4, step(s, 1) * 2); 
  at(a, -s.s * 6, -gait(s) * 0.7 - s.s * 2, sway(s) * 0.05 + s.s * 0.1, () => {
    const dome = () => { a.beginPath(); a.moveTo(-12.4, -6); a.bezierCurveTo(-13, -24 - br, 13, -24 - br, 12.4, -6); a.quadraticCurveTo(0, -2, -12.4, -6); };
    form(a, dome, sh(c, -0.35), 0, -13, 12.4, { tex: () => { dome(); fill(a, grad(a, 0, -20, 0, -4, 0, hot, 1, '#ff5a1a')); // 甲のすきまを流れる溶岩
      const pl = [[0, -15.6, 4.1, 3.6], [-7.7, -15, 3.7, 3.7], [7.7, -15, 3.7, 3.7], [-4.2, -8.4, 4, 3.4], [4.2, -8.4, 4, 3.4], [-11, -8, 2.9, 3.2], [11, -8, 2.9, 3.2]]; pl.forEach(([x, y, rx, ry], i) => rock(a, x, y - br, rx, ry, c, i * 0.7 + 1, { n: 6, lw: 0.34 })); } });
    form(a, () => { a.beginPath(); a.moveTo(-13.4, -6.6); a.quadraticCurveTo(0, -1.8, 13.4, -6.6); a.quadraticCurveTo(13.6, -4, 11.6, -3.4); a.quadraticCurveTo(0, 0.6, -11.6, -3.4); a.quadraticCurveTo(-13.6, -4, -13.4, -6.6); a.closePath(); }, sh(c, -0.12), 0, -4, 12, { d: 0.6, tex: () => D && seg(a, sh(c, -0.5), 0.3, [-8, -6, -7.6, -2], [-4, -5, -3.8, -1], [0, -5, 0, -1], [4, -5, 3.8, -1], [8, -6, 7.6, -2]) });
    // 頂の火口
    form(a, () => poly(a, [-3.4, -18.4 - br, -2.2, -22.4 - br, 2.4, -22.4 - br, 3.6, -18.4 - br]), sh(c, -0.1), 0, -20.4 - br, 3.4); oval(a, 0, -22.4 - br, 2.3, 0.9); fill(a, hot); line(a, ink(c), 0.3); arcs(a, hot, 0.7, [-1, -22 - br, -1.6, -20.6 - br, -1.2, -19.4 - br]);
    for (let i = 0; i < 3; i++) { const u = (f * 0.012 + i / 3) % 1; oval(a, sin(i * 2 + u * 3) * 1.8, -23.4 - br - u * 5, 0.9 * (1 - u) + 0.2); fill(a, i % 2 ? '#ffb040' : '#ff7030'); line(a, '#7a1c14', 0.18); } later(a, 0, -22 - br, 7, '#ff9a40', 0.4); later(a, 0, -12, 13, '#ff7a30', 0.16);
    const hx = -11 + tuck, hy = -9.6;
    limb(a, [-7, -7.6, hx + 2, hy + 1], 5, 5, sk); ball(a, hx, hy, 5, 4.6, sk, { tex: () => { oval(a, hx - 0.6, hy + 3.6, 4.6, 2.2); fill(a, '#c8bcc0'); if (D) dots(a, sh(sk, -0.25), [[hx + 2.4, hy - 2.6, 0.6], [hx + 3.4, hy - 0.8, 0.5], [hx + 0.8, hy - 3.6, 0.5, 0.35]]); } });
    for (const q of [-1, 1]) { poly(a, [hx + q * 2 - 1, hy - 3.6, hx + q * 2.6, hy - 6.6, hx + q * 2 + 1, hy - 3.6]); fill(a, '#ffb84a'); line(a, '#6a2f10', 0.28); }
    eyes(a, hx - 0.8, hy - 0.6, 2.3, 1.35, s, { iris: '#ff8a20', fierce: s.w > 0 || s.s > 0, lid: sh(sk, -0.15) }); mouth(a, hx - 1.2, hy + 2, 2.1, s.s, { h: 3, dip: 0.6 });
  });
  foot(5, step(s, -1) * 2); foot(-9, step(s, -1) * 2.8);
};
// ---------- 花 ----------
SPRITES.flower = (a, c, f, s, id) => {
  const queen = id === 'queen', moon = id === 'lotus', glass = !moon, stem = queen ? '#5fc0b0' : moon ? '#5a78b8' : '#4f9a62', sx = sin(f * 0.05) * 2 - s.s * 5, sy = -17.6 - gait(s) * 2;
  if (s.m !== null) for (const q of [-1, 1]) limb(a, [0, -3, q * 6, -3 - step(s, q) * 5, q * 9 + sway(s) * 2, 0.4 - step(s, q) * 2], 2.2, 0.7, '#8a6a44');
  else for (const q of [-1, 1]) limb(a, [0, -1.4, q * 3.6, -1.2, q * 6, 0.6], 1.8, 0.5, '#8a6a44');
  const leafy = (q, k) => at(a, 0, -1.6, 0, () => { const tip = [q * 14 * k, -4 * k - s.s * 8 + s.w * 3 + sin(f * 0.06 + q) * 0.8], P = () => { a.beginPath(); a.moveTo(0, 0); a.bezierCurveTo(q * 3 * k, -9 * k - s.s * 4, q * 10 * k, -10 * k - s.s * 6, tip[0], tip[1]); a.bezierCurveTo(q * 9 * k, 0.5, q * 4 * k, 1.6, 0, 1); a.closePath(); }; form(a, P, stem, q * 7 * k, -3, 7, { d: 1, tex: () => { if (!D) return; arcs(a, sh(stem, 0.5), 0.45, [0, 0, q * 7 * k, -5 * k - s.s * 3, tip[0], tip[1]]); for (const u of [0.3, 0.5, 0.7]) { const x = tip[0] * u, y = -4.6 * k * sin(u * 2.4); arcs(a, sh(stem, -0.3), 0.24, [x, y, x + q * 1.6, y - 1.4, x + q * 2, y - 3], [x, y, x + q * 1.8, y + 0.6, x + q * 2.6, y + 2]); } } }); });
  leafy(-1, 1); leafy(1, 1); if (queen) { leafy(-1, 0.68); leafy(1, 0.68); }
  const T = limb(a, [0, 0, -4 + sway(s) * 4, -8, sx, sy + 3], 3, 2.4, stem, { rings: 0, tex: () => D && arcs(a, sh(stem, 0.5), 0.4, [-0.6, 0, -4.4 + sway(s) * 4, -8, sx - 0.6, sy + 3]) });
  for (const u of [0.3, 0.55]) { const [x, y] = T(u); for (const q of [-1, 1]) { poly(a, [x + q * 1, y - 0.7, x + q * 2.8, y - 1, x + q * 1, y + 0.6]); fill(a, sh(stem, 0.45)); line(a, ink(stem), 0.24); } }
  at(a, sx, sy, sway(s) * 0.2, () => {
    const open = 1 + sin(f * 0.08) * 0.05 - s.w * 0.35 + s.s * 0.35;
    const petal = (L, w, col, k) => { const P = () => { a.beginPath(); a.moveTo(0, 0); if (glass) { a.lineTo(-w * open, -L * 0.55 * open); a.lineTo(-w * 0.5 * open, -L * 0.86 * open); a.lineTo(0, -L * open); a.lineTo(w * 0.5 * open, -L * 0.86 * open); a.lineTo(w * open, -L * 0.55 * open); } else { a.bezierCurveTo(-w * 1.5 * open, -L * 0.4 * open, -w * open, -L * 0.9 * open, 0, -L * open); a.bezierCurveTo(w * open, -L * 0.9 * open, w * 1.5 * open, -L * 0.4 * open, 0, 0); } a.closePath(); }; P(); fill(a, grad(a, 0, 0, 0, -L * open, 0, sh(col, -0.35), 0.5, col, 1, sh(col, 0.6))); if (glass) { poly(a, [0, 0, -w * open, -L * 0.55 * open, -w * 0.5 * open, -L * 0.86 * open, 0, -L * open]); fill(a, 'rgba(255,255,255,0.26)'); if (D) seg(a, 'rgba(255,255,255,0.85)', 0.24, [0, -1, 0, -L * open], [-w * 0.66 * open, -L * 0.5 * open, -w * 0.4 * open, -L * 0.76 * open]); } else if (D) { arcs(a, 'rgba(255,255,255,0.55)', 0.24, [0, -4, -0.9, -L * 0.6 * open, -0.5, -L * 0.88 * open], [0, -4, 1, -L * 0.6 * open, 0.9, -L * 0.82 * open]); dots(a, 'rgba(120,40,140,0.4)', [[0, -L * 0.62 * open, 0.36], [0.5, -L * 0.72 * open, 0.26], [-0.5, -L * 0.74 * open, 0.26]]); } P(); line(a, ink(col), 0.36); void k; };
    const n = queen ? 9 : 7; for (let i = 0; i < n; i++) at(a, 0, 0, (i + 0.5) * TAU / n + f * 0.004, () => petal(queen ? 13.4 : 12.4, 3.4, moon ? sh(c, -0.12) : mix(c, '#a080ff', 0.3), 0)); for (let i = 0; i < n; i++) at(a, 0, 0, i * TAU / n + f * 0.004, () => petal(queen ? 10.6 : 10, 3.1, c, 1));
    if (moon) { a.beginPath(); a.arc(0, 0, 6.6, 0, TAU); line(a, 'rgba(255,250,210,0.9)', 0.6); }
    const fc = queen ? '#e8f8ff' : moon ? '#fff0b8' : '#ffd86a'; ball(a, 0, 0, 5.6, 5.4, fc, { ln: queen ? '#3a6a8a' : '#8a5a1c', tex: () => { if (D) for (let i = 0; i < 16; i++) { const t = i * TAU / 16; dots(a, queen ? '#a8d8f0' : '#e8a040', [[cos(t) * 4.9, sin(t) * 4.7, 0.42]]); } } });
    if (queen) { form(a, () => poly(a, [-4, -4, -5.4, -8.6, -2.6, -6.8, 0, -11, 2.6, -6.8, 5.4, -8.6, 4, -4, 0, -5]), GOLD, 0, -6.6, 5, { ln: '#6a3f0c' }); gem(a, 0, -7, 1.1, 1.8, '#ff8ac8', 0, { lw: 0.26 }); dots(a, '#fff', [[-5.4, -8.8, 0.7], [5.4, -8.8, 0.7], [0, -11.2, 0.8]]); }
    if (moon) at(a, 0, -4.6, 0.3, () => { a.beginPath(); a.arc(0, -1.6, 2.4, 0.4, TAU - 1.5); a.quadraticCurveTo(-1.6, -1.4, 2.2, -0.6); a.closePath(); fill(a, GOLD); line(a, '#6a3f0c', 0.3); });
    eyes(a, 0, -0.6, 2.4, 1.35, s, { iris: queen ? '#d050b0' : moon ? '#7a60e0' : '#e04a80', fierce: true, lid: sh(fc, -0.16) }); blush(a, 0, 1.6, 3.8, 0.8); mouth(a, 0, 2, queen ? 1.4 : 1.6, s.s, { h: 3, fang: queen ? 2 : 5, dip: 0.6 });
  });
  if (moon) later(a, sx, sy, 13, '#e8c8ff', 0.28); if (queen) later(a, sx, sy, 16, '#c0f0ff', 0.26);
  if (D) for (let i = 0; i < 5; i++) { const u = (f * 0.006 + i / 5) % 1; star(a, sx + sin(i * 2.4 + f * 0.01) * 14, sy + 8 - u * 16, 0.9 * sin(u * PI) + 0.05, 0.3, 4); fill(a, moon ? '#fff2b8' : '#ffffff'); }
};
// ---------- こだま霊・風の抜けがら・蜃気楼の商王 ----------
SPRITES.ghost = (a, c, f, s, id) => {
  const y = -14.4 + sin(f * 0.07) * 2.2 - s.s * 2, lean = (s.m === null ? 0 : 3.4) + s.s * 4, wind_ = id === 'sylph', king = id === 'e_mirage';
  if (id === 'echo') for (let i = 1; i < 4; i++) for (const q of [-1, 1]) { const r = 10.6 + i * 2 + sin(f * 0.08 - i) * 0.5; a.beginPath(); a.ellipse(0, y - 1, r, r * 0.9, 0, q > 0 ? -0.3 : PI - 0.3, q > 0 ? 0.3 : PI + 0.3); line(a, sh(c, 0.45), 0.8 - i * 0.12); } // 声の波
  at(a, 0, 0, 0, () => {
    if (s.m !== null) a.transform(1, 0, -0.14, 1, 0, 0);
    if (wind_) for (const q of [-1, 1]) at(a, q * 5, y + 1, q * (0.2 + sin(f * 0.1) * 0.16) - q * s.w * 0.7 + q * s.s * 0.4, () => { for (const [r, L] of [[-0.75, 12], [-0.3, 11], [0.15, 9], [0.55, 7]]) at(a, 0, 0, 0, () => softLeaf(a, 0, 0, L, 2.4, q > 0 ? r : PI - r, sh(c, 0.35))); });
    const hem = (k, dy) => { a.quadraticCurveTo(9.6 * k + lean * 0.4, y + 6, 10 * k + lean, y + 11 + dy); for (let i = 3; i >= -2; i--) { a.quadraticCurveTo((i * 3.2 + 1.9) * k + lean * 0.7, y + 13.4 + dy + sin(f * 0.13 + i) * 1.6, i * 3.2 * k + lean * 0.6, y + 9.6 + dy + cos(f * 0.13 + i) * 1.2); } a.quadraticCurveTo(-9.4 * k + lean * 0.4, y + 13 + dy, -9.8 * k + lean * 0.3, y + 10 + dy); };
    const P = () => { a.beginPath(); a.moveTo(-9, y); a.bezierCurveTo(-9.4, y - 14, 9.4, y - 14, 9, y); hem(1, 0); a.quadraticCurveTo(-9.6, y + 5, -9, y); a.closePath(); };
    P(); fill(a, grad(a, -6, y - 12, 4, y + 13, 0, sh(c, 0.72), 0.42, sh(c, 0.12), 0.75, c, 1, sh(c, 0.55)));
    clip(a, P, () => { a.save(); a.translate(-2, -1); P(); line(a, 'rgba(70,40,150,0.2)', 4.4); a.restore(); for (let i = -2; i <= 3; i++) { a.beginPath(); a.moveTo(i * 2.6, y + 3); a.quadraticCurveTo(i * 3 + 0.6, y + 8, i * 3.2 + 1.4 + lean * 0.6, y + 14); line(a, i % 2 ? 'rgba(255,255,255,0.5)' : 'rgba(80,50,160,0.25)', 0.55); } if (D) { a.beginPath(); a.moveTo(-6.6, y - 2); a.quadraticCurveTo(-6.4, y - 8, -1.6, y - 9.6); line(a, 'rgba(255,255,255,0.85)', 1); dots(a, 'rgba(255,255,255,0.55)', [[5, y - 6, 0.5], [6.2, y - 3.6, 0.35], [-5.6, y + 1, 0.4]]); } });
    P(); line(a, ink(c), 0.44);
    if (king) { // 商王: 頭布・ひげ・金の首飾り
      form(a, () => blob(a, [-10, y - 6, -9, y - 11, -4, y - 14.6, 3, y - 14.8, 9, y - 11.4, 10, y - 6.4, 5, y - 4.8, -5, y - 4.8]), '#fff4e0', 0, y - 9.6, 9, { ln: '#7a4a5a', tex: () => arcs(a, 'rgba(200,120,150,0.6)', 0.6, [-10, y - 6, -3, y - 14, 6, y - 14], [-7, y - 4.6, 1, y - 11, 9.6, y - 11], [-1, y - 4.4, 5, y - 7, 10, y - 7.4]) });
      for (const [dx, r] of [[-0.7, -0.4], [0.7, 0.4], [0, 0]]) softLeaf(a, dx, y - 11, 7, 2, -PI / 2 + r + sin(f * 0.08) * 0.08, ['#5ac8c0', '#5a90e0', '#ff7aa8'][[-0.7, 0.7, 0].indexOf(dx)]); ball(a, 0, y - 9.4, 2, 2, GOLD, { ln: '#6a3f0c' }); gem(a, 0, y - 9.4, 1, 1.4, '#ff5a7a', 0, { lw: 0.22 });
      a.beginPath(); a.moveTo(-8, y + 4.6); a.quadraticCurveTo(0, y + 9.4, 8, y + 4.6); line(a, '#6a3f0c', 1.7); line(a, GOLD, 1); for (const x of [-5, -2.6, 0, 2.6, 5]) { const yy = y + 7.4 - (x * x) * 0.06; gem(a, x, yy + 0.6, 0.9, 1.4, x ? '#70e0d0' : '#ff7a9a', 0, { lw: 0.22 }); }
    }
    if (wind_) { for (const q of [-1, 1]) limb(a, [q * 3, y - 9, q * 7, y - 13, q * 4.6 + sin(f * 0.1 + q), y - 14.6], 2, 0.4, sh(c, 0.3)); for (let i = 0; i < 3; i++) { const t = f * 0.05 + i * 2.1, u = cos(t); a.beginPath(); a.ellipse(lean * 0.5, y + 5 + i * 2.4, 12 - i, 2.4, 0.1, t, t + 1.8); line(a, 'rgba(255,255,255,0.95)', 0.6); void u; } gem(a, 0, y - 6.6, 1, 1.7, '#fff0a0', 0, { lw: 0.24 }); }
    if (id === 'echo') { for (const q of [-1, 1]) { const T = limb(a, [q * 5, y - 9, q * 8, y - 12, q * 7, y - 14.4], 1.8, 0.7, sh(c, 0.1)); const e = T(1); ball(a, e[0], e[1] - 1, 1.6, 1.5, '#ffe9a8', { ln: ink(c) }); } a.beginPath(); a.moveTo(-7, y + 4); a.quadraticCurveTo(0, y + 7, 7.4, y + 4); line(a, '#5a4a9a', 1.5); line(a, '#ffb8d0', 0.9); ball(a, 0, y + 6.4, 1.8, 1.8, GOLD, { ln: '#6a3f0c' }); seg(a, '#6a3f0c', 0.3, [-1, y + 6.8, 1, y + 6.8]); }
    for (const q of [-1, 1]) at(a, q * 8, y + 1.4, q * (0.6 - s.w * 1.8 + s.s * 0.9) + sin(f * 0.09 + q) * 0.16 + sway(s) * 0.3, () => { form(a, () => { a.beginPath(); a.moveTo(-q * 0.6, -1.4); a.quadraticCurveTo(q * 4, -3.4, q * 7.6, -1); a.quadraticCurveTo(q * 8, 0.6, q * 6.6, 1); a.quadraticCurveTo(q * 6.8, 2.2, q * 5, 2); a.quadraticCurveTo(q * 2, 3, -q * 0.6, 1.6); a.quadraticCurveTo(-q * 2, 0.2, -q * 0.6, -1.4); a.closePath(); }, sh(c, 0.2), q * 3, 0, 4.4, { ln: ink(c) }); if (king) { seg(a, '#6a3f0c', 1.3, [q * 5, -2.4, q * 5, 2]); seg(a, GOLD, 0.8, [q * 5, -2.4, q * 5, 2]); } });
    const ey = y - 2; eyes(a, 0, ey, 3.1, 1.7, s, { iris: king ? '#e05a90' : wind_ ? '#30c0a0' : '#8a5af0', fierce: s.s > 0 || s.w > 0 || king, lid: sh(c, 0.2) }); blush(a, 0, ey + 3, 5, 1.1);
    if (king) for (const q of [-1, 1]) leaves(a, '#5a2a3a', 1, [[0, y + 1.6, q * 3, y + 0.8, q * 4.6, y - 0.6]]); mouth(a, 0, y + 2.2, 1.3 + s.s * 1, max(0.6, s.s * 1.3), { h: 2.4 });
  });
  if (s.s > 0.1) for (let i = 0; i < 4; i++) { const x = -10 - s.s * (4 + i * 3.4); a.beginPath(); a.arc(x, y + 1, 2.4 + i * 1.3, PI * 0.72, PI * 1.28); line(a, ink(c), 1); line(a, sh(c, 0.6), 0.6); }
  if (D) for (let i = 0; i < 4; i++) { const u = (f * 0.007 + i / 4) % 1; star(a, sin(i * 2.7) * 13, y + 9 - u * 18, sin(u * PI) + 0.05, 0.3, 4); fill(a, '#fff'); }
};
// ---------- から鎧・鏡の騎士・沈船の番 ----------
SPRITES.knight = (a, c, f, s, id) => {
  const run = s.m !== null, mirror = id === 'mknight', wreck = id === 'e_wreck', cape = wreck ? '#2f6a64' : mirror ? '#4a78c8' : '#4a3a86', trim = wreck ? '#c89a5a' : GOLD, y0 = -2 + sin(f * 0.07) * 1.2, ln = ink(c);
  const plate = (P, x0, yy0, x1, y1, tex) => { P(); fill(a, metalFill(a, x0, yy0, x1, y1, c)); if (tex) clip(a, P, tex); P(); line(a, ln, 0.42); };
  at(a, 0, y0 - 1.6 - gait(s) * 2, -s.w * -0.12 - s.s * 0.2 + (run ? -0.1 : 0), () => {
    const w1 = sin(f * 0.09) * 1.6 - (run ? -5 : 0) + sway(s) * 1.6, w2 = sin(f * 0.09 + 2) * 1.4;
    form(a, () => { a.beginPath(); a.moveTo(-6, -17); a.quadraticCurveTo(-11 + (run ? 3 : 0), -7, -9.6 + w1, 1.4); for (let i = 0; i < 4; i++) { const x = -9.6 + w1 + (i + 1) * 5 + (i === 3 ? w2 : 0); a.quadraticCurveTo(x - 2.5, wreck ? 3.4 - (i % 2) * 4 : 2.6, x, i % 2 ? 0.6 : 1.4); } a.quadraticCurveTo(12 + (run ? 3 : 0), -7, 6, -17); a.closePath(); }, cape, 0, -8, 11, { d: 1.6, tex: () => { for (const x of [-5, -1.6, 1.8, 5.2]) arcs(a, sh(cape, -0.4), 0.7, [x * 0.8, -16, x * 1.2, -7, x * 1.5 + w1 * 0.5, 2]); if (!wreck) { a.beginPath(); a.moveTo(-10 + w1, -0.4); a.quadraticCurveTo(0, 1.4, 12 + w2, -0.4); line(a, trim, 0.7); if (D) for (const [x, yy] of [[-7, -4], [7.6, -4.6], [-5.4, -9], [6.4, -9.6], [0.4, -3]]) star(a, x, yy, 0.8, 0.4, 4), fill(a, '#ffe9a0'); } else if (D) dots(a, 'rgba(10,30,40,0.45)', [[-6, -3, 0.9], [6.4, -5, 0.8], [2, -2, 0.6]]); } });
    // 足よろい
    for (const q of [-1, 1]) { const u = step(s, q) * 2.4; plate(() => bz(a, [q * 1, -7, q * 1.2, -4, q * 1, -2, q * 0.8, 0.6 - u, q * 2, 1.6 - u, q * 5, 1.6 - u, q * 5.8, 0.4 - u, q * 5.2, -2, q * 5.4, -5, q * 5, -7, q * 4, -7.6, q * 2, -7.6, q * 1, -7]), 0, -7, q * 5, 2, () => D && seg(a, ln, 0.3, [q * 0.6, -3.2 - u, q * 6, -3.6 - u], [q * 0.6, -0.8 - u, q * 6, -0.8 - u])); }
    // 腰と胴
    plate(() => poly(a, [-5.4, -9.4, 5.4, -9.4, 7, -4.6, 3.6, -5.6, 0, -3.6, -3.6, -5.6, -7, -4.6]), -6, -10, 6, -4, () => D && seg(a, ln, 0.28, [-2, -10, -2.6, -4], [2, -10, 2.6, -4]));
    const chest = () => bz(a, [-6.6, -16.6, -7.4, -12, -5.4, -9.6, -4.4, -8.8, -2, -8, 2, -8, 4.4, -8.8, 5.4, -9.6, 7.4, -12, 6.6, -16.6, 4, -19.6, -4, -19.6, -6.6, -16.6]);
    plate(chest, -7, -19, 7, -8, () => { arcs(a, sh(c, -0.45), 0.36, [0, -20, 0.6, -14, 0, -8]); if (D) arcs(a, 'rgba(255,255,255,0.7)', 0.5, [-5, -17, -5.6, -13, -3.6, -10]); if (wreck) { dots(a, 'rgba(168,92,48,0.75)', [[4.4, -11, 1.5, 1.1], [-4.6, -10, 1.2, 0.8], [2, -17.6, 1.4, 0.7]]); } });
    seg(a, '#5a3a14', 1.7, [-5, -9.2, 5, -9.2]); seg(a, trim, 1.05, [-5, -9.2, 5, -9.2]);
    if (mirror) { oval(a, 0, -13.6, 2.6, 2.9); fill(a, grad(a, -2, -16, 2, -11, 0, '#ffffff', 0.5, '#9ad0ff', 1, '#d8c8ff')); line(a, '#6a3f0c', 1); line(a, GOLD, 0.6); seg(a, '#fff', 0.4, [-1.2, -13, 0.4, -15]); }
    else if (wreck) { a.beginPath(); a.moveTo(0, -16.8); a.lineTo(0, -11.4); a.moveTo(-1.6, -15.4); a.lineTo(1.6, -15.4); a.moveTo(-2.4, -13); a.quadraticCurveTo(-2, -11, 0, -11.2); a.quadraticCurveTo(2, -11, 2.4, -13); line(a, '#4a2a10', 1.2); line(a, trim, 0.7); }
    else { star(a, 0, -13.6, 2.7, 0.45); fill(a, GOLD); line(a, '#6a3f0c', 0.3); later(a, 0, -13.6, 4, '#ffe9a0', 0.35); }
    // 盾の腕(左 = 前)
    at(a, -7.6 - s.s * 1.4, -13 + s.w * 1, sin(f * 0.07) * 0.05 + sway(s) * 0.12, () => { limb(a, [0.8, -2.4, -1, 0, -1, 2], 3, 2.6, c); const S_ = () => bz(a, [-5.4, -3.8, -3, -4.4, -2.4, -5, -1, -5.6, 0.6, -5, 1.4, -4.4, 3.6, -3.8, 3.8, 1.6, 2.4, 5, -1, 7.4, -4.4, 5, -5.8, 1.6, -5.4, -3.8]); S_(); fill(a, mirror ? grad(a, -5, -5, 4, 7, 0, '#ffffff', 0.35, '#b8e4ff', 0.6, '#8ab4f0', 1, '#e4d4ff') : grad(a, -5, -5, 4, 7, 0, sh(cape, 0.4), 1, sh(cape, -0.2))); clip(a, S_, () => { if (mirror) { poly(a, [-6, 1, 3, -6, 5, -6, -6, 4]); fill(a, 'rgba(255,255,255,0.75)'); } else if (wreck) { dots(a, '#f0e6d4', [[-3.6, 3, 1.1], [-2, 4.4, 0.9], [1.8, -2.6, 0.9]]); dots(a, '#5a4a5a', [[-3.6, 3, 0.4], [-2, 4.4, 0.34], [1.8, -2.6, 0.34]]); } S_(); line(a, 'rgba(30,14,70,0.25)', 2.4); }); S_(); line(a, '#5a3a14', 1.25); line(a, trim, 0.75); if (!mirror) { star(a, -0.9, 0.6, 2.2, 0.42, 4); fill(a, trim); line(a, '#5a3a14', 0.26); } });
    for (const q of [-1, 1]) { plate(() => { a.beginPath(); a.moveTo(q * 4, -18.6); a.bezierCurveTo(q * 6, -21.6, q * 11, -20.6, q * 10.8, -14.4); a.quadraticCurveTo(q * 7.6, -15.4, q * 4.6, -14.6); a.closePath(); }, q * 4, -21, q * 11, -14, () => D && arcs(a, ln, 0.3, [q * 4, -16.8, q * 8, -18.2, q * 11.4, -16.6])); if (D) dots(a, trim, [[q * 6, -15.8, 0.4], [q * 9.4, -15.6, 0.4]]); }
    // 剣の腕
    at(a, 9 - s.s * 15, -13 + s.s * 1.6, lerp(-1.1, -0.5, s.w) - s.s * 2.2, () => { const B = () => poly(a, [2, -1.5, 15.4, -1.2, 19.4, 0, 15.4, 1.2, 2, 1.5]); B(); fill(a, wreck ? '#8fb0a8' : '#c8dcf4'); poly(a, [2, -1.5, 15.4, -1.2, 19.4, 0, 2, 0]); fill(a, wreck ? '#c4d8cc' : '#ffffff'); if (wreck) { dots(a, '#9a5a34', [[7, 0.8, 0.9, 0.5], [12, -0.6, 0.8, 0.4], [15, 0.6, 0.6, 0.3]]); } B(); line(a, '#2f3a5c', 0.38); if (D) seg(a, 'rgba(90,120,190,0.7)', 0.26, [3, 0, 16, 0]); seg(a, '#5a3a14', 1.8, [1.4, -3.2, 1.4, 3.2]); seg(a, trim, 1.1, [1.4, -3.2, 1.4, 3.2]); seg(a, '#3a2040', 1.6, [0.8, 0, -2.6, 0]); ball(a, -3, 0, 1.1, 1.1, trim, { ln: '#5a3a14' }); ball(a, -0.4, 0, 2, 1.9, c); });
    // かぶと。目は中の暗がりで光る
    const plume = wreck ? null : mirror ? '#6ab0ff' : '#f0688a';
    if (plume) for (const [k, r] of [[1, 0], [0.8, 0.35]]) limb(a, [0, -28, 4 * k, -32.4 + r * 3 + sin(f * 0.12) * 0.6, 9.6 * k + (run ? 2 : 0), -28 + r * 5 + sin(f * 0.12 + 1)], 2.8, 0.7, plume, { rings: 6, bulge: 0.3 });
    const helm = () => bz(a, [-5.6, -20, -6.4, -24, -5.4, -28.6, 0, -28.8, 5.4, -28.6, 6.4, -24, 5.6, -20, 4, -18, 1.4, -17.4, 0, -16.6, -1.4, -17.4, -4, -18, -5.6, -20]);
    plate(helm, -6, -29, 6, -17, () => { if (D) { arcs(a, 'rgba(255,255,255,0.8)', 0.6, [-4.4, -24.6, -4, -27.4, -1.4, -28]); for (const q of [-1, 1]) for (const i of [0, 1, 2]) seg(a, ln, 0.4, [q * (1.6 + i * 1.1), -20.2, q * (1.5 + i * 1), -18.6]); } if (wreck) dots(a, 'rgba(168,92,48,0.7)', [[3.4, -26, 1.4, 1], [-4.4, -20, 1, 0.8]]); });
    poly(a, [-5, -25, -1, -23.8, 0, -22.8, 1, -23.8, 5, -25, 4.8, -22.2, 0.8, -21, 0, -19, -0.8, -21, -4.8, -22.2]); fill(a, '#150e2c'); line(a, ln, 0.34);
    const gl = wreck ? '#7affc8' : mirror ? '#8ae0ff' : '#ffe27a'; for (const q of [-1, 1]) { at(a, q * 2.6, -23.1, q * -0.24, () => { oval(a, 0, 0, 1.3, s.hurt || s.blink ? 0.22 : 0.85); fill(a, gl); if (!s.hurt && !s.blink) { oval(a, -0.3, -0.2, 0.4, 0.34); fill(a, '#fff'); } }); later(a, q * 2.6, -23.1, 2.6, gl, 0.6); }
    seg(a, '#5a3a14', 1.1, [0, -28.8, 0, -24]); seg(a, trim, 0.65, [0, -28.8, 0, -24]);
    if (mirror) for (const q of [-1, 1]) form(a, () => { a.beginPath(); a.moveTo(q * 5, -25.6); a.quadraticCurveTo(q * 9.4, -27, q * 10, -30); a.quadraticCurveTo(q * 6, -29.4, q * 4.4, -27.4); a.closePath(); }, '#f4f8ff', q * 7, -27.4, 3, { ln: '#3a4a7a', tex: () => D && seg(a, '#a0b8e0', 0.24, [q * 5, -26.4, q * 9, -28.6]) });
    if (wreck) { for (const [x, L, k] of [[-4.6, 7, 0], [-2.4, 4, 1], [3.6, 5, 2], [5, 8, 3]]) limb(a, [x, -27.4 + abs(x) * 0.3, x + sin(f * 0.07 + k) * 0.8 + x * 0.3, -24, x * 1.3 + sin(f * 0.07 + k + 1), -27 + L], 1.6, 0.6, k % 2 ? '#4a9a5a' : '#357a50'); for (const [x, yy, r] of [[2.6, -28, 1.5], [4.6, -26.6, 1.1], [9, -19.4, 1.2]]) { poly(a, [x - r, yy + r * 0.7, x - r * 0.5, yy - r * 0.8, x + r * 0.5, yy - r * 0.8, x + r, yy + r * 0.7]); fill(a, '#f0e8d8'); line(a, '#5a4a4a', 0.26); oval(a, x, yy - r * 0.7, r * 0.45, r * 0.22); fill(a, '#4a3a4a'); } star(a, -7.4, -18.4, 1.9, 0.5); fill(a, '#ff9a70'); line(a, '#7a3020', 0.28); }
  });
};
// ---------- 狼・雪原の大獣 ----------
SPRITES.wolf = (a, c, f, s, id) => {
  const br = sin(f * 0.07) * 0.4, big = id === 'mammoth', starry = id === 'e_star', bam = id === 'e_bamboo', dark = big ? sh(c, -0.3) : sh(c, -0.22), light = sh(c, 0.6), ln = ink(sh(c, -0.12)), O = { ln };
  const leg = (x, q, col) => { const u = step(s, q), g_ = s.m === null ? 0 : cos(s.m + (q > 0 ? PI : 0)); limb(a, [x + 0.6, -9, x + 1.4 + g_ * 1.4, -5 - u, x - 0.2 + g_ * 3.4, -1.4 - u * 2.6], big ? 5.4 : 4, big ? 4.4 : 2.7, col, O); ball(a, x - 1 + g_ * 3.6, -0.7 - u * 2.6, big ? 3 : 2.3, 1.4, big ? sh(col, -0.1) : light, O); if (D) seg(a, ln, 0.26, [x - 2 + g_ * 3.6, 0.2 - u * 2.6, x - 2 + g_ * 3.6, -0.6 - u * 2.6], [x - 0.6 + g_ * 3.6, 0.4 - u * 2.6, x - 0.6 + g_ * 3.6, -0.4 - u * 2.6]); };
  at(a, s.w * 3 - s.s * 7, -gait(s) * 1.6 - s.s * 3, 0, () => {
    leg(7, -1, dark); leg(-2.6, 1, dark);
    const tw = sin(f * 0.1) * 1.4 + sway(s) * 3;
    form(a, () => { a.beginPath(); a.moveTo(8, -13); if (big) { a.quadraticCurveTo(13, -14, 14, -8 + tw * 0.4); a.lineTo(12.6, -8.6 + tw * 0.4); a.quadraticCurveTo(12, -11, 8, -10); } else { a.bezierCurveTo(13, -13, 13, -22 + tw, 19, -24 + tw); a.quadraticCurveTo(18.6, -21.4 + tw, 20.6, -20.4 + tw); a.quadraticCurveTo(19, -18.6 + tw, 20, -16.4 + tw * 0.7); a.quadraticCurveTo(17.4, -15 + tw * 0.5, 17.4, -12.6 + tw * 0.4); a.quadraticCurveTo(13, -9, 8, -9.4); } a.closePath(); }, c, 14, -16, 6, { ...O, tex: () => { if (!big) { a.beginPath(); a.moveTo(15, -26 + tw); a.quadraticCurveTo(16.4, -17 + tw, 22, -14 + tw); a.lineTo(24, -28 + tw); a.closePath(); fill(a, light); } furLines(a, 14, -15 + tw * 0.5, 5, 6, sh(c, -0.25), 7, 0.18, 1.8); } });
    furBall(a, 2.4, -11.6 - br, big ? 10.6 : 9, (big ? 7.8 : 5.4) + br, c, { n: big ? 20 : 17, out: big ? 1.8 : 1.1, lean: big ? 1.1 : 0.6, lines: 18, ...O, tex: () => { oval(a, 2, -6 - br, 9, 3); fill(a, big ? sh(c, 0.3) : light); if (bam) arcs(a, '#5a8a3a', 0.8, [4, -18, 5, -14, 4.4, -11], [7, -17, 8, -13, 7.4, -10.4], [1, -18, 2, -14.6, 1.4, -12]); if (starry && D) for (const [x, y, r] of [[3, -13, 1.2], [7, -12, 0.9], [5, -15, 0.7], [0.4, -15, 0.8], [8.4, -9.6, 0.7]]) star(a, x, y, r, 0.35, 4), fill(a, '#fff'); } });
    leg(8.6, 1, c); leg(-4.6, -1, c);
    if (big) { // 背のこぶと、たれ下がる長い毛
      furBall(a, 0, -17 - br, 7.6, 5, sh(c, 0.12), { n: 15, out: 1.6, lean: 0.9, ...O }); for (let i = 0; i < 7; i++) { const x = -5 + i * 2.6; leaves(a, ln, 1.1, [[x, -9, x + 0.4, -5, x + 0.2 + sin(f * 0.07 + i) * 0.5, -1.8 - (i % 2)]]); leaves(a, sh(c, i % 2 ? -0.05 : 0.2), 0.78, [[x, -9.4, x + 0.4, -5.4, x + 0.2 + sin(f * 0.07 + i) * 0.5, -2.4 - (i % 2)]]); } moss(a, 1.6, -22 - br, 5, 1.6, 0.1, '#ffffff');
    }
    at(a, -7, -16 + s.w * 4 - s.s * 2, s.w * 0.3 - s.s * 0.2, () => {
      if (!big) { // えり毛
        furBall(a, 2.6, 3.4, 5.6, 5.4, light, { n: 13, out: 1.7, lean: 0.8, ...O }); }
      for (const q of [1, -1]) if (big) { form(a, () => blob(a, [q * 3.6, -4, q * 8, -5.6 + s.w, q * 10.6, -1 + sin(f * 0.06 + q) * 0.6, q * 8.6, 3, q * 5, 2]), dark, q * 7, -1, 4.6, { ...O, tex: () => { oval(a, q * 7.4, -0.8, 2, 2.4); fill(a, '#e8b8c8'); } }); }
      else { const e = sin(f * 0.09 + q) * 0.3 - s.w * 0.6; form(a, () => { a.beginPath(); a.moveTo(q * 1, -3.6); a.quadraticCurveTo(q * 2.6, -10, q * 5.6 + e, -12.4); a.quadraticCurveTo(q * 7.4, -7, q * 6, -1.4); a.closePath(); }, c, q * 4.4, -6, 4, O); a.beginPath(); a.moveTo(q * 2.6, -4); a.quadraticCurveTo(q * 3.8, -8.4, q * 5.4 + e, -10.4); a.quadraticCurveTo(q * 6, -6.6, q * 5, -3); a.closePath(); fill(a, starry ? '#ffb84a' : bam ? '#6aa04a' : '#8fa8d8'); }
      furBall(a, 0, 0, big ? 7 : 6, big ? 6.2 : 5.2, c, { n: 15, out: big ? 1.3 : 1, lean: 0.4, lines: 8, ...O });
      if (big) { // 長い鼻と牙
        for (const q of [1, -1]) limb(a, [-1 + q * 3, 2.6, -2 + q * 5, 8, -7 + q * 4.6, 8.6, -9.6 + q * 3.4, 4.4], 2.4, 0.3, '#fff6e0', { ln: '#6a5a4a', rings: 5, ring: '#d0b890' });
        limb(a, [-1, 1, -2.6, 8, -4 - s.s * 6, 13 - s.s * 9, -7.4 - s.s * 4, 9.6 - s.s * 8], 4.2, 2, c, { rings: 9, n: 14, ...O }); moss(a, 0, -5.4, 5.4, 2, 0, '#ffffff'); eyes(a, -1, -1, 3.4, 1.35, s, { iris: '#50a0e0', fierce: true, lid: dark });
        if (s.s > 0.1) for (let i = 0; i < 6; i++) star(a, -12 - s.s * i * 2.2, 3 + sin(i * 2.4) * 4, 1.4, 0.35, 6), fill(a, '#fff'), line(a, '#5a80b8', 0.24); return;
      }
      for (const q of [-1, 1]) leaves(a, light, 1.3, [[q * 2.6, 3.6, q * 5.4, 2, q * 7, 3.4 + sin(f * 0.08) * 0.2]]);
      ball(a, -1.4, 2.4, 3.6, 2.6 + s.s * 0.4, light, { ...O, lw: 0.32 }); eyes(a, 0, -1, 2.7, 1.3, s, { iris: starry ? '#ffb020' : bam ? '#80c030' : '#40a0f0', fierce: true, lid: sh(c, -0.12), slit: true });
      form(a, () => { a.beginPath(); a.moveTo(-3.8, 0.6); a.quadraticCurveTo(-2.4, -0.2, -1, 0.6); a.quadraticCurveTo(-1.6, 2.4, -2.4, 2.4); a.quadraticCurveTo(-3.2, 2.4, -3.8, 0.6); a.closePath(); }, '#3a2a42', -2.4, 1.2, 1.4, { ln: '#1c1026', lw: 0.24 }); mouth(a, -1.8, 3.6, 2.1, s.s, { h: 3, fang: 4, dip: 0.6 });
      if (starry) { star(a, 0, -4.4, 2, 0.42); fill(a, '#fff6c0'); line(a, '#8a5a10', 0.28); later(a, 0, -4.4, 5, '#fff0a0', 0.5); } else if (bam) { a.beginPath(); a.arc(0.2, -4.6, 1.8, 0.3, PI * 1.6); a.quadraticCurveTo(-0.6, -4.8, 2, -4); a.closePath(); fill(a, '#fff2b0'); line(a, '#6a6a1c', 0.26); for (const r of [-0.5, 0.1, 0.6]) softLeaf(a, 5, 1.6, 6, 1.5, r, '#6ab04a'); } else if (D) leaves(a, '#7a98d0', 0.6, [[0, -5, 0.2, -3.4, 0, -2.2], [-1.4, -4.6, -1.2, -3.6, -1.3, -2.8], [1.4, -4.6, 1.2, -3.6, 1.3, -2.8]]);
    });
    if (starry) later(a, 14, -18, 9, '#ffe890', 0.22);
  });
};
// ---------- どんぐり大将・湯守りの大熊 ----------
SPRITES.bear = (a, c, f, s, id) => {
  const br = sin(f * 0.06) * 0.5, bath = id === 'e_onsen', cream = '#fbe2b8', O = { ln: ink(c) };
  for (const q of [-1, 1]) { const u = step(s, q) * 3; ball(a, q * 5.8, -2.8 - u, 4.2, 3.4, c, O); oval(a, q * 6.2, -1.9 - u, 2.3, 1.7); fill(a, '#e8a890'); if (D) dots(a, '#e8a890', [[q * 4.4, -4.2 - u, 0.5], [q * 6, -4.7 - u, 0.5], [q * 7.6, -4.2 - u, 0.5]]); }
  at(a, 0, -s.w * 2 - gait(s) * 1.4, s.s * -0.12 + sway(s) * 0.07, () => {
    furBall(a, 0, -11.4 - br, 10, 9.2 + br, c, { n: 18, out: 1.2, lean: 0.6, lines: 18, ...O, tex: () => { tuftRing(a, 0, -9 - br, 6, 6, 14, 0.8, 0.6); fill(a, cream); furLines(a, 0, -9 - br, 5, 5, '#e0b884', 9, 0.16, 1.5); } });
    if (bath) { // 腰の手ぬぐいと桶
      form(a, () => { a.beginPath(); a.moveTo(-10, -8 - br); a.quadraticCurveTo(0, -4.6 - br, 10, -8 - br); a.lineTo(9.6, -3); a.quadraticCurveTo(0, 0.4, -9.6, -3); a.closePath(); }, '#f4f6fc', 0, -5, 9, { ln: '#4a5a8a', tex: () => { for (const x of [-6, -2, 2, 6]) seg(a, '#5a90d0', 0.7, [x, -8, x * 1.05, 0]); } }); 
    } else { // 木の葉のたすきと勲章
      a.beginPath(); a.moveTo(-8.6, -16 - br); a.quadraticCurveTo(-1, -9 - br, 8, -6.4 - br); line(a, '#2f4a1c', 2.6); line(a, '#7ab04a', 1.9); if (D) for (const u of [0.15, 0.38, 0.62, 0.86]) softLeaf(a, lerp(-8.6, 8, u), lerp(-16, -6.4, u) + sin(u * PI) * 1.6 - br, 3.2, 1.3, 0.2 + u * 0.5, '#a8d85a'); star(a, -3.4, -11 - br, 2.4); fill(a, GOLD); line(a, '#6a3f0c', 0.32); ball(a, -3.4, -11 - br, 0.9, 0.9, '#e2574c', { ln: '#6a1c1c', lw: 0.24 });
    }
    for (const q of [-1, 1]) { ball(a, q * 6.7, -28 - br, 3.1, 3, c, O); oval(a, q * 6.7, -27.6 - br, 1.6, 1.6); fill(a, '#e8a890'); }
    furBall(a, 0, -22.2 - br, 8.4, 7.2, c, { n: 18, out: 1, lean: 0.4, lines: 10, ...O });
    ball(a, 0, -19.6 - br, 4.2, 3, cream, { ln: sh(c, -0.5), lw: 0.3 }); ball(a, 0, -21.2 - br, 1.8, 1.2, '#4a2a2a', { ln: '#1c0c14' }); oval(a, -0.5, -21.6 - br, 0.5, 0.3); fill(a, '#fff');
    seg(a, '#4a2424', 0.34, [0, -20 - br, 0, -19 - br]); mouth(a, 0, -18.7 - br, 2, s.s, { h: 3.4, fang: 2, dip: 0.6 });
    eyes(a, 0, -23.6 - br, 3.8, 1.4, s, { iris: bath ? '#50a0d0' : '#e89030', fierce: !bath || s.w > 0 || s.s > 0, lid: sh(c, -0.14) }); blush(a, 0, -20.6 - br, 6, 1.1, bath ? 'rgba(255,90,90,0.6)' : undefined);
    if (bath) { form(a, () => blob(a, [-6, -28 - br, -5.4, -31.4 - br, 0, -32.4 - br, 5.4, -31.4 - br, 6, -28 - br, 0, -27 - br]), '#f4f6fc', 0, -30 - br, 5.6, { ln: '#4a5a8a', tex: () => seg(a, '#5a90d0', 0.8, [-6, -29.4 - br, 6, -29.4 - br], [-6, -31 - br, 6, -31 - br]) }); for (let i = 0; i < 3; i++) { const u = (f * 0.008 + i / 3) % 1; a.beginPath(); a.moveTo(-9 + i * 9, -26 - u * 5); a.quadraticCurveTo(-7.6 + i * 9, -27.6 - u * 5, -9 + i * 9, -29 - u * 5); a.quadraticCurveTo(-10.4 + i * 9, -30.4 - u * 5, -9 + i * 9, -32 - u * 5); line(a, '#ffffff', 0.8 * sin(u * PI) + 0.1); } }
    else { form(a, () => { a.beginPath(); a.moveTo(-6.2, -27.6 - br); a.bezierCurveTo(-6, -34 - br, 6, -34 - br, 6.2, -27.6 - br); a.quadraticCurveTo(0, -26 - br, -6.2, -27.6 - br); a.closePath(); }, '#8a5a34', 0, -30 - br, 6, { ln: '#33180c', tex: () => { if (D) for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) { a.beginPath(); a.arc((i + (r % 2) * 0.5) * 2, -28.4 - r * 1.8 - br, 1.05, 0.1, PI - 0.1); line(a, '#4f2f1a', 0.28); } } }); limb(a, [0, -32 - br, 0.2, -34 - br, 1.8, -34.6 - br], 1.4, 1, '#7a4c2a', { ln: '#33180c' }); star(a, 0, -29.4 - br, 2.1); fill(a, GOLD); line(a, '#6a3f0c', 0.3); }
    // 腕: 攻めは大きく振りかぶって叩き落とす(ユノの側 = 左の腕が主)
    for (const q of [1, -1]) at(a, q * 9, -15.6 - br, q * (-0.35 + sin(f * 0.06) * -0.05) + (q < 0 ? s.w * 2.4 + (s.s ? lerp(2.4, 0.9, min(1, s.s * 1.4)) : 0) : -s.w * 1.2) + sway(s) * 0.4, () => {
      if (bath && q > 0) at(a, 1, 11, 0, () => { form(a, () => poly(a, [-4, -2.4, 4, -2.4, 3.2, 3.4, -3.2, 3.4]), '#d8a868', 0, 0, 4, { ln: '#5a3418', tex: () => { seg(a, '#8a5a30', 0.24, [-1.6, -3, -1.4, 4], [1.4, -3, 1.2, 4]); seg(a, GOLD, 0.7, [-5, 1, 5, 1]); } }); oval(a, 0, -2.4, 4, 1.1); fill(a, '#bfeaff'); line(a, '#5a3418', 0.36); });
      limb(a, [0, -0.4, q * 1.6, 4, q * 0.6, 9], 6, 6, c, { bulge: 0.12, ...O, tex: () => furLines(a, q * 0.8, 4.4, 2.6, 5, sh(c, -0.28), 7, 0.18, 1.5) }); oval(a, q * 0.6, 9.8, 1.9, 1.6); fill(a, '#e8a890'); for (const i of [-1, 0, 1]) { poly(a, [q * 0.6 + i * 1.7 - 0.6, 11.2, q * 0.6 + i * 1.7 + 0.6, 11.2, q * 0.6 + i * 1.8, 13.4]); fill(a, '#fff6e0'); line(a, '#3a2413', 0.26); } });
  });
};
// ---------- 星喰い ----------
SPRITES.eater = (a, c, f, s) => {
  const y = -17.6 + sin(f * 0.05) * 1.4 - gait(s) * 3, hot = '#c8a8ff', R = 12.6 + s.w;
  for (const back of [true, false]) for (let i = 0; i < 6; i++) { // 触手: 奥の列と手前の列。先は巻く
    const q = i < 3 ? -1 : 1, j = i % 3; if ((j === 1) !== back) continue; const b = sin(f * 0.06 + i * 1.3), up = step(s, q) * (6 - j * 2), sx = q * (4 + j * 3.2), ex = q * (7 + j * 6.6) - s.s * (q < 0 ? 5 : 1), ey = -1 - (2 - j) * -0.2 - up - s.s * (q < 0 ? 9 - j * 2 : 0) - s.w * 3;
    const T = limb(a, [sx, y + 7, sx + q * (3 + j * 3), y + 12 + b * 2, ex + q * (2 + b), ey - 3 + b, ex - q * 1.6, ey + 0.6], 5 - j * 0.5, 1.2, back ? sh(c, -0.15) : c, { n: 13, tex: () => D && !back && arcs(a, 'rgba(200,170,255,0.4)', 0.4, [sx, y + 7, sx + q * (4 + j * 3), y + 11 + b * 2, ex, ey - 1]) });
    if (!back) for (const u of [0.45, 0.62, 0.78]) { const [x, yy, r] = T(u); oval(a, x - cos(r) * q * 0.6, yy + 0.5, 0.85 - u * 0.4); fill(a, '#e8c8ff'); line(a, '#2a1450', 0.2); }
  }
  // 角
  for (const q of [-1, 1]) { limb(a, [q * 7, y - 8, q * 12, y - 12, q * 10.6, y - 18.4], 4, 0.4, '#d8c4ff', { ln: '#2a1450', rings: 7, ring: '#8a6ac8' }); limb(a, [q * 3, y - 10.6, q * 4.6, y - 14, q * 3.4, y - 16.6], 2.4, 0.3, '#d8c4ff', { ln: '#2a1450', rings: 4, ring: '#8a6ac8' }); }
  const P = () => oval(a, 0, y, R, R * 0.95);
  P(); { const g = a.createRadialGradient(-4, y - 5, 1, 0, y, R * 1.1); g.addColorStop(0, '#8a78e0'); g.addColorStop(0.45, c); g.addColorStop(0.8, '#2a1c66'); g.addColorStop(1, '#160c40'); fill(a, g); }
  clip(a, P, () => { // 体の中は夜空
    for (const [x, dy, r, col] of [[-6, 5, 8, '#c050b0'], [7, -4, 7, '#3a70d0'], [3, 8, 6, '#6a40c8']]) glow(a, x + sin(f * 0.01) * 1.5, y + dy, r, col, 0.5);
    a.save(); a.translate(0, y); a.rotate(-0.5); oval(a, 0, 0, 15, 2.6); fill(a, 'rgba(210,190,255,0.14)'); a.restore();
    for (let i = 0; i < 26; i++) { const t = i * 2.4 + f * 0.004, r = 3 + (i * 5.3) % 10, tw = 0.6 + 0.4 * sin(f * 0.08 + i * 2); if (i % 4 === 0) { star(a, cos(t) * r, y + sin(t) * r, 1.1 * tw, 0.25, 4); fill(a, '#fff8d8'); } else { oval(a, cos(t) * r, y + sin(t) * r, 0.24 * tw); fill(a, '#e8dcff'); } }
    a.save(); a.translate(-1.6, -1.6); P(); line(a, 'rgba(10,2,40,0.4)', 4.6); a.restore(); a.save(); a.translate(0.6, 0.6); P(); line(a, 'rgba(210,200,255,0.55)', 0.9); a.restore();
  });
  P(); line(a, '#140a34', 0.5);
  // 冠のように浮く、食べた星
  for (let i = 0; i < 5; i++) { const t = f * 0.012 + i * TAU / 5, x = cos(t) * 8, yy = y - 14.6 + sin(t) * 1.8; star(a, x, yy, 1.7, 0.45); fill(a, i % 2 ? '#ffe48a' : '#fff6d0'); line(a, '#6a3f0c', 0.26); if (D) later(a, x, yy, 3, '#ffe9a0', 0.4); }
  for (const [ex, ey, r, q] of [[-5.4, -4.4, 2.4, -1], [5.4, -4.4, 2.4, 1]]) { eye(a, ex, y + ey, r, q, s, { iris: '#ffc820', slit: true, fierce: true, lid: '#30207a' }); later(a, ex, y + ey, 4, '#ffd860', 0.3); }
  { const r = 1.8, ey = y - 8; oval(a, 0, ey, r * 0.95, s.hurt ? 0.4 : s.blink ? 0.3 : r * 1.25); fill(a, grad(a, 0, ey - 2, 0, ey + 2, 0, '#ff6a9a', 1, '#ffd0a0')); line(a, '#140a34', 0.4); if (!s.hurt && !s.blink) { oval(a, 0, ey, 0.4, r); fill(a, '#2a0a20'); oval(a, -0.6, ey - 0.8, 0.42); fill(a, '#fff'); } later(a, 0, ey, 3.4, '#ff8ab0', 0.4); }
  const m = 2.8 + s.s * 4.6 + s.w * 1.8, mw = 7.2, my = y + 4.4, M = () => { a.beginPath(); a.moveTo(-mw, my - 1.4); a.quadraticCurveTo(0, my - m * 0.5, mw, my - 1.4); a.bezierCurveTo(mw * 0.9, my + m * 1.25, -mw * 0.9, my + m * 1.25, -mw, my - 1.4); a.closePath(); };
  M(); fill(a, '#0c0420'); clip(a, M, () => { glow(a, 0, my + m * 0.6, 7, '#ff70c0', 0.75); glow(a, 0, my + m * 0.7, 3.4, '#fff0c0', 0.8); for (let i = -3; i <= 3; i++) { const x = i * 2.05, up = my - 1.4 - (1 - (x / mw) ** 2) * (m * 0.25 - 0.7) - 0.4; poly(a, [x - 1.05, up, x, up + min(3, m * 0.62) + 0.5, x + 1.05, up]); fill(a, '#fffaf0'); if (i < 3) { const lo = my + m * 0.95 * (1 - ((x + 1) / mw) ** 2) + 0.5; poly(a, [x + 0.2, lo, x + 1, lo - min(2.2, m * 0.45), x + 1.8, lo]); fill(a, '#e8dcf8'); } } }); M(); line(a, '#140a34', 0.9); line(a, hot, 0.42);
  if (s.s > 0.1) for (let i = 0; i < 6; i++) { const u = 1 - s.s, t = i * 1.05; star(a, -13 - i * 2.4 * (0.4 + u), my + sin(t * 2.2) * (3 + i), 1.3, 0.4); fill(a, '#ffe9a0'); line(a, '#6a3f0c', 0.24); } // 星を吸いこむ
};

/** 背の高い型の頭の高さ(単位)。戦闘の体力の帯をこの上へ逃がす */
export const HEAD = { golem: 37, knight: 36, ghost: 34, wisp: 32, cactus: 32, flower: 31, bat: 27 };
const caches = new Map();
const seedOf = k => { let n = 0; for (const ch of k) n = (n * 31 + ch.charCodeAt(0)) % 997; return n; };
/** o: { f, act: 'idle'|'attack'|'walk'|'hurt'|'down', k: 0〜1, scale, key } */
export function drawEnemy(g, e, x, y, o = {}) {
  const S = o.scale || (e.boss ? 1.5 : 1), f = o.f || 0, k = clamp(o.k || 0), act = o.act || 'idle';
  const key = o.key || e.id; let c = caches.get(key); if (!c) caches.set(key, (c = { seed: seedOf(key) }));
  const M = g.getTransform(), p = Math.hypot(M.a, M.b) * S;
  oval(g, x, y + 0.6 * S, 10 * S, 2.4 * S); fill(g, 'rgba(20,14,40,0.3)');
  // 立ちと歩きは2回に1回だけ描き直す(敵ごとに回をずらす)
  const sig = e.id + act + p, still = (act === 'idle' || act === 'walk') && c.sig === sig && c.img && !c.kept;
  if (still) c.kept = true; else {
    const s = { w: act === 'attack' ? wind(k) : 0, s: act === 'attack' ? strike(k) : 0, hurt: act === 'hurt' || act === 'down', m: act === 'walk' ? f * 0.24 : null, blink: act === 'idle' && (f + c.seed) % 190 < 8 };
    D = p < 3.1 ? 0 : p < 8 ? 1 : 2; lights = [];
    c.img = inked(c, p, [38, 46, 9], a => {
      if (act === 'hurt') { a.translate(sin(k * 30) * (1 - k) * 2.4 + (1 - k) * 2, 0); a.rotate((1 - k) * 0.16); }
      if (act === 'down') { a.translate(0, k * 4); a.scale(1 + k * 0.5, 1 - k * 0.75); }
      SPRITES[e.sprite](a, e.color, f, s, e.id);
    });
    c.lights = lights; c.kept = c.sig !== sig && c.seed % 2 === 1; c.sig = sig;
  }
  const fade = act === 'down' ? 1 - k * 0.8 : 1; stamp(g, c.img, x, y, fade);
  if (c.lights.length) {
    const X = Math.round(M.a * x + M.c * y + M.e) - c.img.ox, Y = Math.round(M.b * x + M.d * y + M.f) - c.img.oy;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; for (const [lx, ly, r, col, al] of c.lights) glow(g, X + lx, Y + ly, r, col, al * fade); g.restore();
  }
}

// ---------- 仲間の絵(companion.js)と共用する道具 ----------
/** 細かさを決めて描き、紙と光を返す */
export const onPaper = (p, draw) => { D = p < 3.1 ? 0 : p < 8 ? 1 : 2; lights = []; const img = draw(); return { img, lights }; };
export { D, sh, ink, later, poly, clip, at, leaves, seg, arcs, dots, form, ball, furBall, limb, rock, moss, crack, gem, flame, softLeaf, metalFill, eyes, blush, mouth, GOLD };

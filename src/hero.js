// hero.js — 見習い錬金術師「ユノ」。地図・戦闘・工房・会話の絵はすべてこの一枚の描き方から出る。
// 単位: 足もとが (0,0)、背丈は約 30。向きは 'down'(正面) 'up'(うしろ) 'right' 'left'(left は紙ごと裏返し)
// 姿勢: idle walk pick sickle axe net stir attack cast guard hurt win down
// 細かさ D: 0 = 地図(約4画素/単位まで)、1 = 戦闘(8まで)、2 = 題・会話・工房の大きな絵。輪郭と比率はどれも同じで、内側の線と小物だけが変わる
import { bz, fill, line, grad, oval, leaf, star, glow, inked, stamp, sin, cos, abs, min, max, lerp, clamp, PI, TAU, floor } from './draw.js';

const C = {
  hair: '#4460b4', hairD: '#2f3f8c', hairDD: '#232862', hairL: '#6f93de', hairLL: '#c6dcff', tip: '#9fd2f4', ln: '#1b2052',
  skin: '#fff1e5', skinD: '#f9cdb6', lnSkin: '#a9584a', white: '#fffdf7', whiteD: '#d3cce8', lnWhite: '#7a6f9c',
  cape: '#fdf0d2', capeD: '#eccf9c', lnCape: '#7a5a2a', lining: '#f2a83a', liningD: '#b9691a', dress: '#2f8290', dressD: '#1b5063', dressL: '#5bb8b8', lnDress: '#0f3040',
  gold: '#ffd35c', goldL: '#fff4bd', goldD: '#c07f1a', lnGold: '#7a3f0a', boot: '#96593a', bootL: '#c08457', bootD: '#5a3020', lnBoot: '#33180c', wood: '#b57a48', woodL: '#e0ad74', woodD: '#6f4526',
  red: '#e2574c', redL: '#ff8a70', redD: '#a32c3c', lash: '#21143a', mouth: '#8c2430',
};

const POSE_LEN = { pick: 40, sickle: 34, axe: 36, net: 38, stir: 48, attack: 24, cast: 30, hurt: 20, win: 60 };
export const poseLen = p => POSE_LEN[p] || 0;

export function newHero() { return { cache: {}, braid: 0, bv: 0, ch: [0, 0, 0, 0], cape: 0, cv2: 0, rib: 0, rv: 0, px: null }; }

let D = 2; // 今描いている絵の細かさ
// 光はふちどりに含めないよう、場所だけ覚えて貼ったあとに描く
let lights = [];
function later(a, x, y, r, color, alpha) { const M = a.getTransform(); lights.push([M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f, r * Math.hypot(M.a, M.b), color, alpha]); }
const leaves = (a, c, w, L) => { a.beginPath(); for (const q of L) leaf(a, q[0], q[1], q[2], q[3], q[4], q[5], q[6] ?? w); fill(a, c); };
const metal = (a, x0, y0, x1, y1) => grad(a, x0, y0, x1, y1, 0, C.goldL, 0.4, C.gold, 0.72, C.goldD, 1, '#f0b244');
const clipTo = (a, path, fn) => { a.save(); path(); a.clip(); fn(); a.restore(); };
/** 角の立った星。腕ごとに明るい面と暗い面を分ける */
function gemStar(a, x, y, r, inner, light, mid, dark, ln, w, rot = -PI / 2, n = 5) {
  star(a, x, y, r, inner, n, rot); fill(a, mid);
  if (D) { a.beginPath(); for (let i = 0; i < n; i++) { const t = rot + i * TAU / n, u = t - PI / n; a.moveTo(x, y); a.lineTo(x + cos(t) * r, y + sin(t) * r); a.lineTo(x + cos(u) * r * inner, y + sin(u) * r * inner); a.closePath(); } fill(a, light); a.beginPath(); { const t = rot + floor(n / 2) * TAU / n, u = t + PI / n; a.moveTo(x, y); a.lineTo(x + cos(t) * r, y + sin(t) * r); a.lineTo(x + cos(u) * r * inner, y + sin(u) * r * inner); a.closePath(); } fill(a, dark); }
  star(a, x, y, r, inner, n, rot); line(a, ln, w);
}

// ---------- 顔 ----------
function eye(a, x, y, rx, ry, q, mood, blink) {
  if (mood === 'happy' || mood === 'win') {
    a.beginPath(); a.moveTo(x - rx * 1.06, y + 0.9); a.quadraticCurveTo(x, y - 2.3, x + rx * 1.06, y + 0.9); a.quadraticCurveTo(x, y - 1.05, x - rx * 1.06, y + 0.9); a.closePath(); fill(a, C.lash);
    if (D) leaves(a, C.lash, 0.12, [[x + q * rx * 0.86, y + 0.3, x + q * rx * 1.3, y + 0.25, x + q * rx * 1.5, y - 0.2], [x + q * rx * 0.62, y - 0.4, x + q * rx * 1.05, y - 0.5, x + q * rx * 1.25, y - 0.95]]); return;
  }
  if (mood === 'hurt' || mood === 'down') { a.beginPath(); a.moveTo(x + q * rx * 0.8, y - 1.1); a.lineTo(x - q * rx * 0.7, y + 0.1); a.lineTo(x + q * rx * 0.8, y + 1.1); line(a, C.lash, 0.62); if (D) { oval(a, x + q * rx * 1.12, y + 1.3, 0.36, 0.5, q * 0.3); fill(a, '#bfe9ff'); line(a, '#5a9ad0', 0.12); } return; }
  if (blink > 0.75) { a.beginPath(); a.moveTo(x - rx, y + 0.35); a.quadraticCurveTo(x, y + 1.75, x + rx, y + 0.35); a.quadraticCurveTo(x, y + 1.15, x - rx, y + 0.35); a.closePath(); fill(a, C.lash); line(a, C.lash, 0.2); leaves(a, C.lash, 0.1, [[x + q * rx * 0.8, y + 0.7, x + q * rx * 1.1, y + 0.95, x + q * rx * 1.4, y + 0.85]]); return; }
  const h = ry * (1 - blink * 0.7), cy = y + (ry - h) * 0.5, up = cy - h;
  const shape = () => oval(a, x, cy, rx, h);
  shape(); fill(a, grad(a, 0, up, 0, cy + h, 0, '#b9c0de', 0.4, '#f6f8ff', 1, '#ffffff'));
  clipTo(a, shape, () => {
    const ix = x - q * 0.1, iy = y + ry * 0.1, irx = rx * 0.85, iry = ry * 0.93;
    oval(a, ix, iy, irx, iry); fill(a, grad(a, 0, iy - iry, 0, iy + iry, 0, '#082540', 0.34, '#0c5f6e', 0.62, '#1fae9c', 0.84, '#7fe6b4', 1, '#e6ffc4'));
    if (D) {
      oval(a, ix, iy + iry * 0.62, irx * 0.72, iry * 0.36); fill(a, 'rgba(214,255,190,0.5)'); // 下からの照り返し
      if (D > 1) { // 虹彩の筋: 長短をまぜる
        a.beginPath(); for (let i = 0; i < 15; i++) { const n = PI * (-0.06 + i / 14 * 1.12), r0 = i % 2 ? 0.5 : 0.44, r1 = i % 2 ? 0.74 : 0.9; a.moveTo(ix + cos(n) * irx * r0, iy + sin(n) * iry * r0); a.lineTo(ix + cos(n) * irx * r1, iy + sin(n) * iry * r1); } line(a, 'rgba(6,74,92,0.42)', rx * 0.045);
        a.beginPath(); for (let i = 0; i < 8; i++) { const n = PI * (0.12 + i / 7 * 0.76); a.moveTo(ix + cos(n) * irx * 0.56, iy + sin(n) * iry * 0.56); a.lineTo(ix + cos(n) * irx * 0.8, iy + sin(n) * iry * 0.8); } line(a, 'rgba(240,255,200,0.55)', rx * 0.035);
      }
      oval(a, ix, iy - iry * 0.05, irx * 0.47, iry * 0.5); fill(a, grad(a, 0, iy - iry * 0.5, 0, iy + iry * 0.5, 0, 'rgba(20,70,90,0)', 0.55, 'rgba(255,214,96,0.35)', 1, 'rgba(255,222,110,0.95)')); // 瞳をふちどる金の輪
      oval(a, ix, iy, irx, iry); line(a, '#06243a', rx * 0.12);
    }
    oval(a, ix, iy - iry * 0.08, irx * 0.36, iry * 0.4); fill(a, '#041a2a');
    a.beginPath(); a.moveTo(x - rx * 1.2, up - 1); a.lineTo(x + rx * 1.2, up - 1); a.lineTo(x + rx * 1.2, up + h * 0.62); a.quadraticCurveTo(x, up + h * 0.3, x - rx * 1.2, up + h * 0.62); a.closePath(); fill(a, 'rgba(16,14,60,0.34)'); // まぶたの影
    a.fillStyle = '#fff'; oval(a, x - rx * 0.32, y - ry * 0.32, rx * 0.4, ry * 0.27, -0.35); a.fill();
    if (D) { star(a, x + rx * 0.36, y + ry * 0.44, rx * 0.3, 0.42, 4); a.fill(); oval(a, x + rx * 0.24, y - ry * 0.6, rx * 0.1); a.fill(); if (D > 1) { oval(a, x - rx * 0.46, y + ry * 0.24, rx * 0.075); a.fill(); oval(a, x - rx * 0.1, y + ry * 0.72, rx * 0.07); a.fill(); } } else { oval(a, x + rx * 0.36, y + ry * 0.46, rx * 0.2, ry * 0.15); a.fill(); }
  });
  // うわまつげ: 目じりへ太くなり、二すじはねる
  const iX = x - q * rx * 1.04, oX = x + q * rx * 1.08, iY = cy - h * 0.34, oY = cy - h * 0.2;
  a.beginPath(); a.moveTo(iX, iY); a.bezierCurveTo(x - q * rx * 0.62, up - h * 0.2, x + q * rx * 0.55, up - h * 0.34, oX + q * rx * 0.1, oY - h * 0.16); a.quadraticCurveTo(oX + q * rx * 0.3, oY - h * 0.02, oX + q * rx * 0.5, oY - h * 0.1); a.quadraticCurveTo(oX + q * rx * 0.26, oY + h * 0.2, oX - q * rx * 0.06, oY + h * 0.2); a.bezierCurveTo(x + q * rx * 0.62, up + h * 0.16, x - q * rx * 0.5, up + h * 0.14, iX, iY); a.closePath(); fill(a, C.lash);
  if (D) {
    leaves(a, C.lash, 0.13, [[oX - q * 0.1, oY + h * 0.14, oX + q * rx * 0.24, oY + h * 0.24, oX + q * rx * 0.44, oY + h * 0.16], [x + q * rx * 0.66, up + h * 0.08, x + q * rx * 1.05, up - h * 0.12, x + q * rx * 1.3, up - h * 0.1]]);
    leaves(a, 'rgba(120,56,70,0.75)', 0.07, [[x - q * rx * 0.5, up - h * 0.3, x + q * rx * 0.2, up - h * 0.56, x + q * rx * 0.98, up - h * 0.1]]); // 二重
    leaves(a, 'rgba(92,40,66,0.75)', 0.09, [[x - q * rx * 0.1, cy + h * 1.03, x + q * rx * 0.62, cy + h * 1.06, x + q * rx * 0.98, cy + h * 0.5]]);
  }
}
function mouthOpen(a, mx, my, w, h) {
  const p = () => { a.beginPath(); a.moveTo(mx - w, my - 0.25); a.quadraticCurveTo(mx, my + 0.12, mx + w, my - 0.25); a.bezierCurveTo(mx + w * 0.86, my + h, mx - w * 0.86, my + h, mx - w, my - 0.25); a.closePath(); };
  p(); fill(a, grad(a, 0, my - 0.2, 0, my + h, 0, '#7c1730', 1, '#b8304a'));
  if (D) clipTo(a, p, () => { oval(a, mx, my + h * 0.84, w * 0.72, h * 0.4); fill(a, '#ff8d93'); oval(a, mx - w * 0.1, my + h * 0.62, w * 0.28, h * 0.08); fill(a, 'rgba(255,220,220,0.7)'); a.beginPath(); a.moveTo(mx - w, my - 0.4); a.lineTo(mx + w, my - 0.4); a.lineTo(mx + w * 0.7, my + 0.12); a.quadraticCurveTo(mx, my + 0.36, mx - w * 0.7, my + 0.12); a.closePath(); fill(a, '#fff'); });
  a.beginPath(); a.moveTo(mx - w * 1.1, my - 0.34); a.quadraticCurveTo(mx, my + 0.14, mx + w * 1.1, my - 0.34); line(a, C.mouth, D ? 0.2 : 0.32); if (D) { p(); line(a, C.mouth, 0.13); }
}
function face(a, t, mood, blink, talk) {
  // t: 0 正面 〜 1 横向き寄り。原点は頭のまん中
  const ex = [lerp(-3, -0.6, t), lerp(3, 4.2, t)], rx = [lerp(1.55, 1.6, t), lerp(1.55, 1.15, t)], glad = mood === 'happy' || mood === 'win';
  for (const i of [0, 1]) { // ほお
    const bx = lerp(i ? 4.1 : -4.1, i ? 5 : -1.9, t), w = i ? lerp(1.3, 0.75, t) : 1.3;
    if (D) { const G = a.createRadialGradient(bx, 3.75, 0, bx, 3.75, 1.75); G.addColorStop(0, `rgba(255,104,104,${glad ? 0.72 : 0.56})`); G.addColorStop(0.5, `rgba(255,118,110,${glad ? 0.46 : 0.32})`); G.addColorStop(1, 'rgba(255,130,120,0)'); oval(a, bx, 3.75, w * 1.35, 1.05); fill(a, G); a.beginPath(); for (const j of [-0.48, 0, 0.48]) { a.moveTo(bx + j * w + 0.15, 3.45); a.lineTo(bx + j * w - 0.15, 4); } line(a, 'rgba(226,78,84,0.62)', 0.13); oval(a, bx - w * 0.42, 3.36, 0.2, 0.12, -0.4); fill(a, 'rgba(255,255,255,0.9)'); }
    else { oval(a, bx, 3.65, w, 0.72); fill(a, `rgba(255,112,106,${glad ? 0.6 : 0.44})`); }
  }
  for (const i of [0, 1]) { const q = i ? 1 : -1, hard = mood === 'fierce'; a.save(); if (hard) { a.translate(ex[i], 1.5); a.rotate(q * -0.17); a.translate(-ex[i], -1.5); } eye(a, ex[i], 1.5, rx[i], 2.05, q, mood, hard ? max(blink, 0.2) : blink); a.restore(); } // きりっ: 目がしらを下げ、まぶたを少しおろす
  if (D) { const nx = lerp(0, 2.55, t); oval(a, nx, 3.28, 0.2, 0.12); fill(a, '#e08f76'); oval(a, nx - 0.08, 3.02, 0.12, 0.09); fill(a, 'rgba(255,255,255,0.9)'); }
  const mx = lerp(0, 2.2, t), my = 4.4;
  if (talk) mouthOpen(a, mx, my, 1, 1.25);
  else if (glad) mouthOpen(a, mx, my, 1.25, 1.75);
  else if (mood === 'hurt' || mood === 'down') { oval(a, mx, my + 0.4, 0.78, 0.62); fill(a, '#97243c'); line(a, C.mouth, 0.18); if (D) { oval(a, mx, my + 0.72, 0.48, 0.24); fill(a, '#ff8d93'); } }
  else if (mood === 'fierce') { a.beginPath(); a.moveTo(mx - 0.95, my + 0.32); a.quadraticCurveTo(mx, my + 0.5, mx + 1.05, my - 0.24); line(a, C.mouth, D ? 0.26 : 0.38); if (D) { a.beginPath(); a.moveTo(mx + 0.92, my - 0.42); a.lineTo(mx + 1.16, my - 0.08); line(a, C.mouth, 0.16); } }
  else { a.beginPath(); a.moveTo(mx - 0.98, my - 0.16); a.quadraticCurveTo(mx, my + 0.92, mx + 0.98, my - 0.16); line(a, C.mouth, D ? 0.27 : 0.38); if (D) { a.beginPath(); a.moveTo(mx - 1.12, my - 0.3); a.lineTo(mx - 0.86, my - 0.1); a.moveTo(mx + 1.12, my - 0.3); a.lineTo(mx + 0.86, my - 0.1); line(a, 'rgba(140,36,48,0.8)', 0.16); a.beginPath(); a.moveTo(mx - 0.34, my + 0.86); a.lineTo(mx + 0.34, my + 0.86); line(a, 'rgba(236,140,120,0.7)', 0.14); } }
}
function brows(a, t, mood) { // 前髪の上に透かして描く
  const ex = [lerp(-3, -0.6, t), lerp(3, 4.2, t)], s = mood === 'fierce' ? 1.15 : mood === 'hurt' || mood === 'down' ? -0.6 : 0, u = mood === 'happy' || mood === 'win' ? 0.4 : 0;
  leaves(a, mood === 'fierce' ? '#10123c' : mood ? '#1c2258' : 'rgba(28,34,88,0.8)', mood === 'fierce' ? 0.44 : D ? 0.24 : 0.3, ex.map((x, i) => { const q = i ? 1 : -1; return [x - q * 1.05, -1.7 + s - u, x + q * 0.1, -2.55 - u, x + q * 1.25, -1.65 - s * 0.4 - u]; }));
}

// ---------- 髪 ----------
/** 毛束でぎざぎざになった下のふち。右から左へ [先x, 先y, 切れこみx, 切れこみy, …]。cx より右の束は右へ、左の束は左へ流れる */
function locks(a, px, py, L, cx, dy = 0) {
  for (let i = 0; i < L.length; i += 4) {
    const tx = L[i], ty = L[i + 1] + dy, nx = L[i + 2], ny = L[i + 3] + dy;
    if (tx >= cx) { a.quadraticCurveTo(px, lerp(py, ty, 0.62), tx, ty); a.quadraticCurveTo(lerp(tx, nx, 0.72), lerp(ty, ny, 0.26), nx, ny); }
    else { a.quadraticCurveTo(lerp(px, tx, 0.28), lerp(py, ty, 0.74), tx, ty); a.quadraticCurveTo(nx, lerp(ty, ny, 0.38), nx, ny); }
    px = nx; py = ny;
  }
}
const TOP = [-7.1, 1, -8.3, -5, -4.6, -8.5, 0, -8.5, 4.6, -8.5, 8.3, -5, 7.1, 1];
const BANG = [6.4, 4.6, 5.4, -1.1, 4.75, -0.1, 3.75, -1.9, 1.55, 1, 0.55, -3.7, -1.35, -0.75, -1.75, -1.75, -3.9, 0.75, -4.9, -1.1, -6, 5, -7.1, 1];
const capPath = (a, dy = 0) => { a.beginPath(); a.moveTo(TOP[0], TOP[1]); for (let i = 2; i < TOP.length; i += 6) a.bezierCurveTo(TOP[i], TOP[i + 1], TOP[i + 2], TOP[i + 3], TOP[i + 4], TOP[i + 5]); locks(a, 7.1, 1, BANG, 0.55, dy); a.closePath(); };
const FACE0 = [-5.8, -2, -6.1, 0.6, -6, 2.6, -4.8, 4, -3.6, 5.4, -1.6, 6.2, 0, 6.2, 1.6, 6.2, 3.6, 5.4, 4.8, 4, 6, 2.6, 6.1, 0.6, 5.8, -2, 5.2, -6, -5.2, -6, -5.8, -2];
const FACE1 = [-4.8, -2, -5, 0.6, -4.8, 2.4, -3.4, 3.9, -2, 5.4, 0.6, 6.3, 2.6, 6.2, 4.4, 6, 5.8, 5, 6.2, 3.4, 6.6, 2, 6, 0.8, 6.1, -1.6, 6.3, -6, -4.4, -6, -4.8, -2];

/** からだのうしろへ落ちる髪。からだより先に描く */
function hairBehind(a, H, t) {
  const s = H.ch[1] * 0.7, p = () => { a.beginPath(); a.moveTo(-6.4, -4); a.bezierCurveTo(-8.6, -1.4, -9, 2, -8.7, 5); a.quadraticCurveTo(-8.8 + s * 0.4, 7.4, -9.8 + s, 8.8); a.quadraticCurveTo(-8.2 + s, 8.7, -7.5 + s * 0.8, 7.9); a.quadraticCurveTo(-7.2 + s, 9.8, -7.4 + s * 1.2, 11); a.quadraticCurveTo(-5.4 + s, 10.2, -4.6 + s * 0.8, 8.6); a.quadraticCurveTo(-3.6 + s, 10.2, -2.4 + s, 10.8); a.lineTo(2.4 + s, 10.8); a.quadraticCurveTo(3.6 + s, 10.2, 4.4 + s * 0.8, 8.6); a.quadraticCurveTo(5.2 + s, 10.4, 7.2 + s * 1.2, 11.2); a.quadraticCurveTo(7 + s, 9.4, 7.4 + s * 0.8, 7.9); a.quadraticCurveTo(8.2 + s, 8.8, 9.8 + s, 9); a.quadraticCurveTo(8.8 + s * 0.4, 7.4, 8.7, 5); a.bezierCurveTo(9, 2, 8.6, -1.4, 6.4, -4); a.closePath(); };
  a.save(); a.translate(t * -0.7, 0); p(); fill(a, grad(a, 0, -3, 0, 11, 0, C.hairDD, 0.5, C.hairD, 0.78, C.hair, 0.93, C.hairL, 1, C.tip));
  if (D) clipTo(a, p, () => { leaves(a, 'rgba(18,20,70,0.5)', 0.24, [[7.2, 0, 8.6, 4, 7.7 + s, 8], [6.4, 1, 7.4, 6, 6.6 + s, 10.4], [5.4, 4, 5.8, 7, 5.2 + s, 9.6], [-7.2, 0, -8.6, 4, -7.7 + s, 8], [-6.4, 2, -7.2, 6, -6.7 + s, 10.2], [-5.4, 4, -5.8, 7, -5 + s, 9.4]]); leaves(a, 'rgba(160,196,255,0.5)', 0.14, [[8.1, 1.4, 8.6, 4.4, 8.4 + s, 7.6], [-8.1, 1.4, -8.6, 4.4, -8.4 + s, 7.6], [6.9, 6, 6.9, 8.4, 6.9 + s, 10.4]]); });
  p(); line(a, C.ln, D ? 0.26 : 0.32); a.restore();
}
/** 右の横髪: 顔のわきへ落ち、先が淡い水色へ抜ける */
function sideLock(a, H, t) {
  const s = H.ch[1] * 0.8, x = lerp(0, 0.3, t), P = [5.6 + x, -2, 7.7 + x, -0.6, 7.9 + x, 3.4, 7.3 + x + s * 0.5, 6, 7.1 + x + s * 0.8, 7.4, 7.5 + x + s, 8.6, 8.3 + x + s, 9.4, 6.4 + x + s, 9.2, 5.5 + x + s * 0.8, 7.7, 5.4 + x + s * 0.5, 6, 5.3 + x, 4, 5.9 + x, 1.4, 5.6 + x, -2];
  bz(a, P); fill(a, grad(a, 0, -2, 0, 9.4, 0, C.hair, 0.42, C.hair, 0.7, C.hairL, 1, C.tip));
  if (D) clipTo(a, () => bz(a, P), () => { leaves(a, 'rgba(30,36,110,0.5)', 0.2, [[6.2 + x, 0, 6.6 + x, 4, 6 + x + s * 0.6, 7.4], [5.8 + x, 3, 5.7 + x, 5, 5.9 + x + s * 0.5, 7]]); leaves(a, 'rgba(214,232,255,0.9)', 0.17, [[7.1 + x, 1, 7.5 + x, 3.4, 6.95 + x + s * 0.4, 6], [6.6 + x + s * 0.5, 6.6, 6.7 + x + s * 0.7, 7.8, 7.3 + x + s, 8.9]]); });
  bz(a, P); line(a, C.ln, D ? 0.25 : 0.32);
}
/** ふとい三つ編み。左右の束が交互に上へかぶさる */
function braid(a, H, x, y, n = 6) {
  const at = k => { const c = H.ch, u = k * 3, i = min(2, floor(u)), v = lerp(c[i], c[i + 1], u - i); return [x + v * k * 4.4, y + k * n * 1.78]; };
  const e = at(1), up = at(0.9), tl = Math.atan2(e[0] - up[0], e[1] - up[1]);
  // 毛先
  a.save(); a.translate(e[0], e[1] + 0.5); a.rotate(-tl); const w = H.ch[3] * 1.3;
  const T = () => { a.beginPath(); a.moveTo(-0.7, 0); a.quadraticCurveTo(-2 + w * 0.3, 2.2, -1.9 + w, 4.3); a.quadraticCurveTo(-1.1 + w * 0.9, 3.9, -0.8 + w * 0.8, 3.2); a.quadraticCurveTo(-0.5 + w, 4.6, 0.3 + w * 1.1, 5.3); a.quadraticCurveTo(0.7 + w * 0.9, 4.4, 0.8 + w * 0.8, 3.3); a.quadraticCurveTo(1.3 + w * 0.8, 3.9, 2.1 + w, 4); a.quadraticCurveTo(1.9 + w * 0.3, 2, 0.7, 0); a.closePath(); };
  T(); fill(a, grad(a, 0, 0, 0, 5, 0, C.hairD, 0.35, C.hair, 0.68, C.hairL, 1, C.tip)); if (D) leaves(a, 'rgba(30,36,110,0.5)', 0.14, [[-0.4, 0.8, -1 + w * 0.4, 2.2, -1.2 + w * 0.9, 3.6], [0.1, 0.8, 0.1 + w * 0.5, 2.6, 0.2 + w, 4.5], [0.5, 0.8, 1.1 + w * 0.4, 2, 1.5 + w * 0.9, 3.4]]); T(); line(a, C.ln, D ? 0.25 : 0.32); a.restore();
  // 編み目: 下から描いて、上の束がかぶさる
  const N = 9; for (let i = N - 1; i >= 0; i--) {
    const k = (i + 0.45) / N, c = at(k), q = i % 2 ? 1 : -1, r = lerp(1.78, 1.12, k), d = at(min(1, k + 0.06)), rot = -Math.atan2(d[0] - c[0], max(0.01, d[1] - c[1]));
    a.save(); a.translate(c[0], c[1]); a.rotate(rot); a.scale(q * r, r);
    const L = [-0.7, -0.5, -0.3, -1.12, 0.7, -1.16, 1.06, -0.62, 1.4, -0.08, 1.1, 0.56, 0.42, 0.98, 0.1, 1.18, -0.36, 1.36, -0.72, 1.34, -0.16, 0.86, -0.2, 0.1, -0.7, -0.5];
    bz(a, L); fill(a, grad(a, q > 0 ? 1.2 : 0.9, -0.9, -0.6, 0.9, 0, C.hairL, 0.42, q > 0 ? '#4058aa' : C.hair, 0.8, C.hairD, 1, C.hairDD));
    if (D) { a.save(); bz(a, L); a.clip(); a.beginPath(); a.moveTo(-0.34, -0.72); a.quadraticCurveTo(0.6, -0.3, -0.1, 1.12); a.moveTo(0.05, -0.95); a.quadraticCurveTo(1.05, -0.4, 0.36, 0.9); line(a, 'rgba(22,24,80,0.5)', D > 1 ? 0.085 : 0.13); if (D > 1) { a.beginPath(); a.moveTo(-0.16, -0.84); a.quadraticCurveTo(0.84, -0.36, 0.14, 1.02); line(a, 'rgba(22,24,80,0.34)', 0.055); } leaves(a, `rgba(206,226,255,${q > 0 ? 0.62 : 0.95})`, 0.12, [[0.3, -0.92, 1, -0.62, 0.94, 0.14]]); a.restore(); }
    bz(a, L); line(a, C.ln, (D ? 0.24 : 0.3) / r); a.restore();
  }
  // 布のリボン
  a.save(); a.translate(e[0], e[1] + 0.45); a.rotate(-tl); const v = H.rib * 0.6;
  for (const q of [-1, 1]) { const S = [0, 0, q * 0.5, 1, q * 1.4 + v, 1.7, q * 1.7 + v, 2.9, q * 1.5 + v, 2.7, q * 1 + v, 2.7, q * 0.7 + v, 2.9, q * 0.6 + v * 0.6, 1.8, 0, 1, 0, 0]; bz(a, S); fill(a, grad(a, 0, 0, 0, 3, 0, C.liningD, 0.4, C.lining, 1, '#ffd07a')); line(a, '#8a4a0c', 0.2); }
  for (const q of [-1, 1]) { const S = [0, 0, q * 0.7, -1.5, q * 2.5, -1.5, q * 2.45, -0.1, q * 2.4, 1.1, q * 0.9, 1, 0, 0]; bz(a, S); fill(a, grad(a, 0, -1.2, 0, 1, 0, '#ffd486', 0.45, C.lining, 1, '#cf7a1c')); if (D) leaves(a, 'rgba(130,60,10,0.55)', 0.16, [[q * 0.3, -0.1, q * 1, -0.5, q * 1.7, -0.5], [q * 0.3, 0.1, q * 1, 0.3, q * 1.5, 0.3]]); bz(a, S); line(a, '#8a4a0c', D ? 0.2 : 0.28); }
  oval(a, 0, 0, 0.62, 0.7); fill(a, metal(a, -0.5, -0.7, 0.5, 0.7)); line(a, C.lnGold, 0.18); a.restore();
}
function hairClip(a, H, x, y) { // 星の髪留め。下にしずくの石がゆれる
  const s = H.rib * 0.5;
  if (D) { a.beginPath(); a.moveTo(x + 0.5, y + 1); a.quadraticCurveTo(x + 0.7 + s * 0.4, y + 1.9, x + 0.7 + s, y + 2.5); line(a, C.goldD, 0.16); bz(a, [x + 0.7 + s, y + 2.3, x + 1.25 + s, y + 3, x + 1.3 + s, y + 3.7, x + 0.7 + s, y + 3.7, x + 0.1 + s, y + 3.7, x + 0.15 + s, y + 3, x + 0.7 + s, y + 2.3]); fill(a, grad(a, 0, y + 2.3, 0, y + 3.7, 0, '#e6fff8', 0.5, '#5fd8c8', 1, '#1c8c96')); line(a, '#0f4a58', 0.15); }
  gemStar(a, x, y, 1.75, 0.5, C.goldL, C.gold, C.goldD, C.lnGold, D ? 0.24 : 0.3); if (D) { oval(a, x, y, 0.34); fill(a, '#fff'); }
}
function strap(a, c, y, front) { // ゴーグルの帯。頭の形に切って、側面へ回りこませる
  a.beginPath(); a.moveTo(-8.6, y + 2.2); a.quadraticCurveTo(c, y - 1.6, 8.6, y + 2.2); line(a, C.lnBoot, 1.75); a.beginPath(); a.moveTo(-8.6, y + 2.2); a.quadraticCurveTo(c, y - 1.6, 8.6, y + 2.2); line(a, C.boot, 1.3);
  if (D) { a.beginPath(); a.moveTo(-8.6, y + 1.85); a.quadraticCurveTo(c, y - 1.95, 8.6, y + 1.85); line(a, C.bootL, 0.22); a.setLineDash([0.36, 0.34]); a.beginPath(); a.moveTo(-8.6, y + 2.55); a.quadraticCurveTo(c, y - 1.25, 8.6, y + 2.55); line(a, '#f0c48c', 0.13); a.setLineDash([]); }
  for (const x of front ? [-5.6, 5.8] : [0]) { const yy = front ? y + 1 : y + 0.3; a.save(); a.translate(x, yy); a.rotate(front ? x * 0.045 : 0); a.beginPath(); a.rect(-0.42, -0.82, 0.84, 1.64); line(a, C.lnGold, 0.54); line(a, C.gold, 0.28); a.restore(); }
}
function goggles(a, t) {
  const y = -5.35, c = lerp(0, 1.4, t);
  clipTo(a, () => bz(a, [...TOP, 7, 3, -7, 3, -7.1, 1]), () => strap(a, c, y, true));
  a.beginPath(); a.moveTo(c - 0.9, y - 0.1); a.quadraticCurveTo(c, y - 0.7, c + 0.9, y - 0.1); line(a, C.lnGold, 0.95); a.beginPath(); a.moveTo(c - 0.9, y - 0.1); a.quadraticCurveTo(c, y - 0.7, c + 0.9, y - 0.1); line(a, C.gold, 0.5);
  for (const q of [-1, 1]) {
    const x = c + q * lerp(2.5, 2.1, t), r = q > 0 ? lerp(2, 1.6, t) : 2, h = 1.88, sx = r / 2;
    oval(a, x, y + 0.45, r, h); fill(a, 'rgba(20,20,70,0.4)'); // 髪へ落ちる影
    oval(a, x, y, r, h); fill(a, metal(a, x - r, y - h, x + r * 0.7, y + h)); line(a, C.lnGold, 0.26);
    if (D > 1) for (let i = 0; i < 6; i++) { const n = i / 6 * TAU + 0.5; oval(a, x + cos(n) * r * 0.86, y + sin(n) * h * 0.86, 0.12); fill(a, '#8a5210'); }
    oval(a, x, y, r - 0.5, h - 0.5); fill(a, '#5a3410'); const g0 = () => oval(a, x, y, r - 0.66, h - 0.66); g0(); fill(a, grad(a, x - 1, y - 1.2, x + 0.8, y + 1.2, 0, '#1c5f8c', 0.45, '#46b4d2', 0.8, '#a6f0ea', 1, '#f0ffe0'));
    clipTo(a, g0, () => { a.beginPath(); a.moveTo(x - 1.15 * sx, y + 0.35); a.lineTo(x + 0.15 * sx, y - 1.3); a.lineTo(x + 0.72 * sx, y - 1.3); a.lineTo(x - 0.75 * sx, y + 0.85); a.closePath(); fill(a, 'rgba(255,255,255,0.72)'); if (D) { a.beginPath(); a.moveTo(x - 0.45 * sx, y + 1.1); a.lineTo(x + 1 * sx, y - 1); a.lineTo(x + 1.22 * sx, y - 0.8); a.lineTo(x - 0.2 * sx, y + 1.2); a.closePath(); fill(a, 'rgba(255,255,255,0.42)'); } });
    if (D) { star(a, x + 0.6 * sx, y + 0.5, 0.36, 0.3, 4); fill(a, '#fff'); a.beginPath(); a.arc(x, y, r - 0.2, PI * 1.08, PI * 1.5); line(a, 'rgba(255,255,255,0.9)', 0.16); }
  }
}
function ahoge(a, H, y) {
  const s = H.ch[1] * 0.9, u = H.ch[2] * 1.5;
  const p = () => { a.beginPath(); a.moveTo(-0.9, y + 1.6); a.bezierCurveTo(-1.8 + s * 0.4, y - 1.4, -1.2 + s, y - 4.2, 2.7 + u, y - 3.5); a.bezierCurveTo(0.9 + s, y - 2.9, 0.5 + s * 0.5, y - 1.2, 1.2, y + 1.6); a.closePath(); };
  a.beginPath(); a.moveTo(-1.6, y + 1.6); a.quadraticCurveTo(-2.6 + s * 0.5, y - 0.6, -3.4 + s, y - 1.6); a.quadraticCurveTo(-1.6 + s * 0.5, y - 1.2, -0.3, y + 1.4); a.closePath(); fill(a, C.hair); line(a, C.ln, D ? 0.26 : 0.32);
  p(); fill(a, grad(a, 0, y + 1, 2.4, y - 3.8, 0, C.hair, 0.55, C.hairL, 1, C.tip)); line(a, C.ln, D ? 0.26 : 0.32); if (D) leaves(a, 'rgba(222,236,255,0.9)', 0.14, [[-0.4, y + 0.2, -0.8 + s * 0.7, y - 2.4, 1 + u * 0.7, y - 3.2]]);
}
function shine(a, y, bend, L) { // 髪のつや: 毛の流れにそった短い光を、弧の上にそろえて重ねる
  const u = x => y + x * x * bend, len = [1, 0.62, 0.86, 0.5, 0.94, 0.7];
  for (const [k, c] of [[1, 'rgba(150,186,255,0.5)'], [0.62, 'rgba(236,245,255,0.92)']]) {
    a.beginPath(); for (const [x0, x1, h] of L) { const n = max(3, Math.round((x1 - x0) / 0.24)); for (let i = 0; i <= n; i++) { const v = i / n, x = lerp(x0, x1, v), e = h * k * len[(i * 5 + n) % 6] * (0.45 + 0.55 * sin(PI * (0.12 + v * 0.76))) * 0.95; leaf(a, x - x * 0.015, u(x) - e * 0.6, x, u(x), x + x * 0.03, u(x) + e, k < 1 ? 0.27 : 0.34); } } fill(a, c);
  }
}

function headFront(a, H, t, mood, blink, talk) {
  const F = t > 0.4 ? FACE1 : FACE0, cx = lerp(0, 0.9, t);
  if (t > 0.4) sideLock(a, H, t);
  bz(a, F); fill(a, C.skin);
  clipTo(a, () => bz(a, F), () => {
    a.save(); a.translate(cx + 0.12, 0); a.beginPath(); a.moveTo(-9, -9); a.lineTo(9, -9); a.lineTo(9, 2); a.lineTo(7.1, 2); locks(a, 7.1, 1, BANG, 0.55, 0.85); a.lineTo(-9, 1.8); a.closePath(); fill(a, C.skinD); a.restore(); // 前髪の影
    if (D) { const x = lerp(-6.2, -5, t); a.beginPath(); a.moveTo(x, 0); a.bezierCurveTo(x + 1.2, 2.4, x + 2.4, 4.6, lerp(0, 2, t), 6.1); a.lineTo(x, 7); a.closePath(); fill(a, 'rgba(246,176,150,0.42)'); }
    face(a, t, mood, blink, talk);
  });
  bz(a, F); line(a, C.lnSkin, D ? 0.24 : 0.3);
  if (t <= 0.4) sideLock(a, H, t);
  a.save(); a.translate(cx, 0); ahoge(a, H, -7.9);
  const cap = () => capPath(a); cap(); fill(a, grad(a, 0, -8.5, 0, 4.6, 0, C.hairL, 0.24, C.hair, 0.62, C.hair, 0.8, '#4f6cc4', 1, C.hairL));
  clipTo(a, cap, () => {
    a.beginPath(); a.moveTo(-9, -6); a.quadraticCurveTo(-5.6, -2.6, -5.9, 5); a.lineTo(-9, 5); a.closePath(); fill(a, 'rgba(38,34,120,0.34)'); a.beginPath(); a.moveTo(9, -5); a.quadraticCurveTo(6.2, -2.4, 5.7, 5); a.lineTo(9, 5); a.closePath(); fill(a, 'rgba(38,34,120,0.3)');
    if (D) { // 束の重なりの影と、つむじへ集まる毛筋
      leaves(a, 'rgba(30,34,116,0.55)', 0.26, [[5.3, -0.9, 5.2, -3.6, 3.2, -6.6], [3.75, -1.7, 3.4, -4.4, 1.8, -7], [0.55, -3.5, 1, -5.4, 0.7, -8], [-1.75, -1.55, -1.3, -4.4, -0.2, -7.2], [-4.9, -0.9, -4.6, -3.8, -2.4, -6.8]]);
      if (D > 1) { leaves(a, 'rgba(28,32,110,0.5)', 0.075, [[6.4, 2.4, 6.7, -1.4, 5, -4.6], [5.8, 1.6, 6.1, -1.2, 4.6, -4.2], [4.3, -0.8, 4.1, -2.4, 3.2, -4], [2, -0.4, 2.4, -2.2, 1.7, -4.2], [1.3, -0.2, 1.7, -2, 1.1, -3.9], [-1.2, -1.1, -1.2, -2.4, -0.6, -3.8], [-3.2, -0.4, -2.9, -2.2, -1.9, -4], [-3.7, -0.4, -3.6, -2.4, -2.6, -4.2], [-5.9, 2.8, -6.2, -0.6, -4.8, -3.8], [-6.4, 1.8, -6.8, -1.4, -5.4, -4.2], [-3.4, -7, -2, -7.9, -0.4, -8.2], [3.6, -7, 2.2, -7.9, 0.8, -8.2], [2.2, -7.2, 1.5, -7.9, 0.5, -8.3]]); leaves(a, 'rgba(196,220,255,0.75)', 0.08, [[6, 3.6, 6.3, 1.4, 6, -0.6], [1.6, 0, 1.9, -1.1, 1.7, -2], [-3.4, -0.1, -3.4, -1.2, -3, -2], [-5.8, 3.8, -6, 1.6, -5.7, -0.4], [4.5, -0.5, 4.5, -1.4, 4.2, -2.1]]); }
      shine(a, -3.05, 0.05, [[-6.4, -4.9, 0.9], [-4.4, -2.2, 1.15], [-1.5, 0, 0.7], [0.9, 3, 1.1], [3.7, 5, 0.8]]); shine(a, -7.75, 0.05, [[-2.9, -0.9, 0.5], [1.2, 2.6, 0.42]]);
    } else leaves(a, 'rgba(198,220,255,0.9)', 0.5, [[-5.6, -2, -3.8, -2.9, -1.8, -2.8], [1, -2.9, 2.6, -3.1, 4.2, -2.4, 0.42]]);
  });
  cap(); line(a, C.ln, D ? 0.26 : 0.32); a.restore();
  brows(a, t, mood);
  goggles(a, t);
  hairClip(a, H, lerp(5.6, 6.2, t), -1.5);
  if (D > 1) leaves(a, C.hair, 0.09, [[-6.4 + t, 2.2, -5.2 + t, 3.4, -5.4 + t + H.ch[1], 4.8]]); // ほつれ毛
  braid(a, H, lerp(-6.5, -5.6, t), 2.2);
}

function headBack(a, H) {
  const s = H.ch[1] * 0.7, L = [8.6 + s, 7.6, 6.9 + s * 0.6, 6.7, 6 + s, 9.3, 4.2 + s * 0.6, 7.3, 2.4 + s, 9.7, 0.6 + s * 0.6, 7.6, -1.5 + s, 9.8, -3 + s * 0.6, 7.5, -5 + s, 9.5, -6.7 + s * 0.6, 6.8, -8.6 + s, 7.8, -8.5, 2.6];
  const p = () => { a.beginPath(); a.moveTo(-8.5, 2.6); a.bezierCurveTo(-8.9, -4.6, -5.4, -8.5, 0, -8.5); a.bezierCurveTo(5.4, -8.5, 8.9, -4.6, 8.5, 2.6); locks(a, 8.5, 2.6, L, 0.4); a.closePath(); };
  ahoge(a, H, -7.9); p(); fill(a, grad(a, 0, -8.5, 0, 9.6, 0, C.hairL, 0.2, C.hair, 0.6, '#3a50a4', 0.82, C.hair, 0.93, C.hairL, 1, C.tip));
  clipTo(a, p, () => {
    a.beginPath(); a.moveTo(9, -6); a.quadraticCurveTo(5.4, 0, 7, 10); a.lineTo(10, 10); a.closePath(); fill(a, 'rgba(38,34,120,0.36)');
    leaves(a, 'rgba(26,30,104,0.5)', D ? 0.28 : 0.42, [[0.1, -8, -5.6, -1, -6.7 + s, 6.6], [0.2, -8, -2.8, -1, -3 + s, 7.4], [0.4, -8, 0.9, -1, 0.6 + s, 7.4], [0.6, -8, 3.8, -1, 4.2 + s, 7.2], [0.8, -8, 6.4, -1, 6.9 + s, 6.6]]);
    if (D) { leaves(a, 'rgba(26,30,104,0.42)', 0.1, [[-0.2, -7.6, -7.2, -1, -7.8 + s, 6.8], [0, -7, -4.2, 0, -4.8 + s, 8.4], [0.2, -7, -1.2, 0, -1.4 + s, 8.8], [0.5, -7, 2.4, 0, 2.4 + s, 8.6], [0.7, -7, 5, 0, 5.8 + s, 8.4]]); leaves(a, 'rgba(190,216,255,0.6)', 0.11, [[-4.4, 2, -5, 5, -5 + s, 8.4], [-1, 2, -1.6, 5, -1.5 + s, 8.8], [3, 2, 2.8, 5, 2.5 + s, 8.6]]); shine(a, -2.5, 0.045, [[-6.6, -4.4, 1.2], [-3.8, -1.1, 1.5], [-0.3, 2.2, 1.35], [3, 5.6, 1.1]]); } else leaves(a, 'rgba(198,220,255,0.85)', 0.6, [[-6, -0.9, -3.4, -2.5, -0.4, -2.4], [1.4, -2.3, 3.6, -2.2, 5.4, -1.1]]);
    strap(a, 0, -5.2, false);
  });
  p(); line(a, C.ln, D ? 0.26 : 0.32);
  braid(a, H, 6, 2.6);
}

// ---------- からだ ----------
function boot(a, x, y, t, lift) {
  a.save(); a.translate(x, y - lift); const f = t * 1.1, mid = f * 0.5;
  const P = () => { a.beginPath(); a.moveTo(-1.55, -3.3); a.lineTo(1.55, -3.3); a.lineTo(1.6 + f, -1.5); a.bezierCurveTo(2.5 + f, -1.1, 2.6 + f, -0.4, 2.35 + f, 0.25); a.lineTo(-1.95, 0.25); a.quadraticCurveTo(-2.1, -1.2, -1.55, -3.3); a.closePath(); };
  P(); fill(a, grad(a, -1.5, -3.2, 2 + f, 0.3, 0, C.bootL, 0.4, C.boot, 1, C.bootD));
  if (D) clipTo(a, P, () => { a.beginPath(); a.moveTo(0.9 + f, 0.4); a.quadraticCurveTo(0.9 + f, -1, 2.2 + f, -1.3); line(a, 'rgba(60,26,12,0.6)', 0.18); leaves(a, 'rgba(255,226,180,0.75)', 0.16, [[1.35 + f, -0.95, 1.95 + f, -0.95, 2.2 + f, -0.35], [-1.35, -2.4, -1.6, -1.4, -1.65, -0.5]]); });
  P(); line(a, C.lnBoot, D ? 0.24 : 0.3);
  a.beginPath(); a.moveTo(-2.05, 0.15); a.lineTo(2.45 + f, 0.15); a.lineTo(2.35 + f, 0.75); a.lineTo(-2.0, 0.75); a.closePath(); fill(a, '#3d2014'); line(a, C.lnBoot, 0.2); if (D) { a.beginPath(); a.moveTo(-1.9, 0.3); a.lineTo(2.3 + f, 0.3); line(a, '#c99462', 0.13); }
  // ひも
  a.beginPath(); a.moveTo(-0.62 + mid, -2.25); a.lineTo(0.72 + mid, -1.7); a.moveTo(0.72 + mid, -2.25); a.lineTo(-0.62 + mid, -1.7); if (D) { a.moveTo(-0.5 + mid, -1.5); a.lineTo(0.8 + mid, -1); a.moveTo(0.8 + mid, -1.5); a.lineTo(-0.5 + mid, -1); } line(a, '#ffe9c4', D ? 0.2 : 0.26);
  // 折り返し
  bz(a, [-1.95, -3.75, -1, -3.35, 1, -3.35, 1.95, -3.75, 2, -3.2, 1.95, -2.9, 1.8, -2.55, 0.9, -2.2, -0.9, -2.2, -1.8, -2.55, -1.95, -2.9, -2, -3.2, -1.95, -3.75]); fill(a, grad(a, -1.8, 0, 1.9, 0, 0, C.cape, 1, C.capeD)); line(a, C.lnCape, D ? 0.2 : 0.28); if (D) { a.beginPath(); a.moveTo(-1.7, -2.85); a.quadraticCurveTo(0, -2.45, 1.7, -2.85); line(a, C.gold, 0.2); }
  a.restore();
}
function leg(a, x, y, hip) {
  a.beginPath(); a.moveTo(x * 0.6, hip); a.lineTo(x, y - 3); line(a, C.lnWhite, 2.6); a.beginPath(); a.moveTo(x * 0.6, hip); a.lineTo(x, y - 3); line(a, C.white, 2.1); a.beginPath(); a.moveTo(x * 0.6 + 0.6, hip); a.lineTo(x + 0.6, y - 3); line(a, C.whiteD, 0.6);
}
/** 袖: 肩でふくらみ、手首でしぼる。袖口は折り返しに金のふち */
function sleeve(a, sx, sy, hx, hy) {
  const L = max(1.6, Math.hypot(hx - sx, hy - sy)), an = Math.atan2(hy - sy, hx - sx), dn = cos(an) >= 0 ? 1 : -1; // dn: 紙の上で下になる側
  a.save(); a.translate(sx, sy); a.rotate(an); a.scale(1, dn);
  const w = L * 0.74, P = () => { a.beginPath(); a.moveTo(-0.9, -1); a.bezierCurveTo(-0.2, -2, w * 0.45, -1.9, w * 0.72, -1.75); a.quadraticCurveTo(w * 0.96, -1.6, w, -0.95); a.lineTo(w, 1); a.quadraticCurveTo(w * 0.98, 2.05, w * 0.72, 2.1); a.bezierCurveTo(w * 0.4, 2.1, -0.1, 1.9, -0.9, 1.1); a.quadraticCurveTo(-1.6, 0, -0.9, -1); a.closePath(); };
  P(); fill(a, grad(a, 0, -1.8, 0, 2.1, 0, '#ffffff', 0.45, C.white, 1, C.whiteD));
  if (D) clipTo(a, P, () => { a.beginPath(); a.moveTo(-1.4, 1.5); a.bezierCurveTo(w * 0.3, 0.7, w * 0.7, 1.5, w, 0.3); a.lineTo(w, 3); a.lineTo(-1.4, 3); a.closePath(); fill(a, 'rgba(140,126,190,0.36)'); leaves(a, 'rgba(112,98,160,0.62)', 0.13, [[w, -0.5, w * 0.8, -0.8, w * 0.52, -1], [w, 0.1, w * 0.76, 0.1, w * 0.46, 0], [w, 0.6, w * 0.8, 1, w * 0.56, 1.1], [-0.8, 0.5, w * 0.1, 0.9, w * 0.32, 0.8]]); });
  P(); line(a, C.lnWhite, D ? 0.24 : 0.32);
  // 袖口
  const c0 = w - 0.15, c1 = L * 0.93, Q = () => { a.beginPath(); a.moveTo(c0, -1.25); a.quadraticCurveTo((c0 + c1) / 2, -1.75, c1, -1.5); a.quadraticCurveTo(c1 + 0.45, 0, c1, 1.5); a.quadraticCurveTo((c0 + c1) / 2, 1.75, c0, 1.25); a.quadraticCurveTo(c0 + 0.4, 0, c0, -1.25); a.closePath(); };
  Q(); fill(a, grad(a, 0, -1.6, 0, 1.6, 0, '#ffd486', 0.45, C.lining, 1, C.liningD)); if (D) { a.save(); Q(); a.clip(); a.beginPath(); a.moveTo(c1 - 0.32, -1.6); a.quadraticCurveTo(c1 + 0.14, 0, c1 - 0.32, 1.6); line(a, C.goldL, 0.22); a.restore(); } Q(); line(a, '#8a4a0c', D ? 0.2 : 0.28);
  if (D) { oval(a, lerp(c0, c1, 0.42) + 0.15, 0.1, 0.3); fill(a, C.goldL); line(a, C.lnGold, 0.13); }
  a.restore();
}
/** 手。grip は柄の向き(握る手)。なければ腕の向き ang へひらく */
function hand(a, x, y, ang, grip = null) {
  a.save(); a.translate(x, y); const ln = D ? 0.2 : 0.3;
  if (grip !== null) {
    a.rotate(grip); if (cos(grip) < -0.001) a.scale(1, -1);
    bz(a, [-1.3, -0.4, -1.35, -1.2, -0.6, -1.3, 0, -1.26, 0.8, -1.3, 1.35, -1.1, 1.32, -0.3, 1.45, 0.3, 1.42, 1, 1.05, 1.2, 0.8, 1.42, 0.45, 1.4, 0.32, 1.24, 0.05, 1.5, -0.3, 1.46, -0.42, 1.24, -0.7, 1.42, -1.2, 1.3, -1.25, 0.9, -1.45, 0.5, -1.35, 0, -1.3, -0.4]); fill(a, grad(a, 0, -1.2, 0, 1.4, 0, C.skin, 0.6, C.skin, 1, C.skinD)); line(a, C.lnSkin, ln);
    if (D) { a.beginPath(); a.moveTo(0.36, 1.22); a.quadraticCurveTo(0.44, 0.6, 0.3, 0.1); a.moveTo(-0.42, 1.22); a.quadraticCurveTo(-0.34, 0.6, -0.46, 0.14); line(a, C.lnSkin, 0.15); bz(a, [-0.7, -0.95, 0, -1.25, 1, -0.95, 1.05, -0.5, 1.05, -0.1, 0.2, -0.15, -0.5, -0.3, -0.9, -0.4, -1, -0.8, -0.7, -0.95]); fill(a, C.skin); line(a, C.lnSkin, 0.15); if (D > 1) { oval(a, 0.72, -0.62, 0.17, 0.13); fill(a, '#ffd9cc'); } }
  } else {
    a.rotate(ang); if (cos(ang) < 0) a.scale(1, -1);
    if (!D) { oval(a, 0.1, 0, 1.35, 1.2); fill(a, C.skin); line(a, C.lnSkin, ln); a.restore(); return; }
    bz(a, [-1, -0.75, -0.7, -1.2, -0.2, -1.65, 0.3, -1.75, 0.75, -1.8, 0.85, -1.3, 0.5, -1.05, 1, -1.05, 1.7, -0.95, 1.75, -0.6, 1.8, -0.35, 1.5, -0.25, 1.35, -0.25, 1.95, -0.25, 2.05, 0.25, 1.6, 0.32, 1.45, 0.34, 1.9, 0.4, 1.8, 0.85, 1.35, 0.85, 1.1, 1.2, 0, 1.25, -1, 0.8, -1.3, 0.3, -1.3, -0.4, -1, -0.75]); fill(a, grad(a, 0, -1.1, 0, 1.2, 0, C.skin, 0.6, C.skin, 1, C.skinD)); line(a, C.lnSkin, ln);
    a.beginPath(); a.moveTo(1.35, -0.25); a.lineTo(0.75, -0.2); a.moveTo(1.5, 0.33); a.lineTo(0.8, 0.34); line(a, C.lnSkin, 0.14);
  }
  a.restore();
}

function crystal(a, sx, sy, r, rot) { // 杖の先に浮かぶ星の結晶
  star(a, sx, sy, r, 0.42, 4, rot); fill(a, '#c9f4ff');
  a.beginPath(); for (let i = 0; i < 4; i++) { const n = rot + i * PI / 2, u = n + PI / 4; a.moveTo(sx, sy); a.lineTo(sx + cos(n) * r, sy + sin(n) * r); a.lineTo(sx + cos(u) * r * 0.42, sy + sin(u) * r * 0.42); a.closePath(); } fill(a, '#6cc9f2');
  if (D) { star(a, sx, sy, r * 0.5, 0.45, 4, rot); fill(a, '#ffffff'); }
  star(a, sx, sy, r, 0.42, 4, rot); line(a, '#1f74a4', D ? 0.2 : 0.28);
}
/** 撹拌杖: 手を支点に、先に三日月の金の輪と浮かぶ星。butt = 手から下の長さ */
function staff(a, H, x, y, ang, f, glowK, butt = 6) {
  if (butt > 3) castLight(a, x + cos(ang) * 14.5, y + sin(ang) * 14.5, glowK); // 近くの髪・ほお・袖へ薄く光を乗せてから、杖を重ねる
  a.save(); a.translate(x, y); a.rotate(ang);
  const P = () => { a.beginPath(); a.moveTo(-butt, -0.62); a.quadraticCurveTo(2, -0.85, 10.9, -0.6); a.lineTo(10.9, 0.6); a.quadraticCurveTo(2, 0.85, -butt, 0.62); a.closePath(); };
  P(); fill(a, grad(a, 0, -0.8, 0, 0.8, 0, C.woodL, 0.35, C.wood, 1, C.woodD));
  if (D) clipTo(a, P, () => { a.beginPath(); for (const [x0, x1, v] of [[-5.4, -2.6, 0.1], [-4.6, -1.8, -0.24], [2.6, 6.4, 0.16], [3.6, 9.4, -0.14], [6.8, 10.4, 0.28]]) { a.moveTo(x0, v); a.quadraticCurveTo((x0 + x1) / 2, v + 0.16, x1, v); } line(a, 'rgba(84,46,18,0.65)', 0.12); oval(a, 6.6, 0.02, 0.42, 0.2); line(a, 'rgba(84,46,18,0.7)', 0.11); a.beginPath(); a.moveTo(-butt, -0.42); a.quadraticCurveTo(2, -0.62, 10.6, -0.4); line(a, 'rgba(255,232,190,0.75)', 0.13); });
  P(); line(a, '#43240f', D ? 0.24 : 0.32);
  // 革巻き
  if (butt > 3) { a.beginPath(); a.rect(-2.3, -0.92, 4.5, 1.84); fill(a, grad(a, 0, -0.9, 0, 0.9, 0, '#b85a48', 0.5, '#8c3440', 1, '#5c1c30')); line(a, '#3a0f1c', 0.2); if (D) { a.beginPath(); for (let i = 0; i < 6; i++) { a.moveTo(-1.9 + i * 0.78, -0.9); a.lineTo(-2.2 + i * 0.78, 0.9); } line(a, 'rgba(255,190,150,0.55)', 0.12); } }
  // 石突き
  oval(a, -butt - 0.35, 0, 0.98, 0.95); fill(a, metal(a, -butt - 1, -0.9, -butt + 0.6, 0.9)); line(a, C.lnGold, 0.22); a.beginPath(); a.rect(-butt + 0.3, -0.86, 0.5, 1.72); fill(a, C.goldD); line(a, C.lnGold, 0.16);
  // リボン二本: 遅れてなびく
  const r = H.rib, up = -ang; a.save(); a.translate(10.1, 0); a.rotate(up); for (const [q, len] of [[1, 5.2], [-1, 4]]) { const w = r * 0.75 + sin(f * 0.07 + q) * 0.35 + q * 0.5; a.beginPath(); a.moveTo(-0.5, 0); a.bezierCurveTo(q * 1.1 - 0.5, len * 0.4, w - 1.3, len * 0.6, w * 1.6 - 0.7, len); a.lineTo(w * 1.6, len - 0.6); a.lineTo(w * 1.6 + 0.8, len - 0.1); a.bezierCurveTo(w + 0.2, len * 0.62, q * 1.1 + 0.7, len * 0.4, 0.5, 0); a.closePath(); fill(a, grad(a, 0, 0, 0, len, 0, C.redD, 0.4, C.red, 1, C.redL)); line(a, '#6a1428', D ? 0.18 : 0.26); } a.restore();
  // つばと三日月
  a.beginPath(); a.rect(9.5, -1, 1.2, 2); fill(a, metal(a, 9.5, -1, 10.7, 1)); line(a, C.lnGold, 0.2); if (D) { oval(a, 10.1, 0, 0.42); fill(a, C.red); line(a, '#6a1428', 0.14); oval(a, 9.98, -0.14, 0.13); fill(a, '#fff'); }
  const M = () => { a.beginPath(); a.arc(13.7, 0, 3.45, PI * 0.24, PI * 1.76, false); a.quadraticCurveTo(14.9, -2.5, 14.3, -2.15); a.arc(14.25, 0, 2.12, PI * 1.5, PI * 0.5, true); a.quadraticCurveTo(14.9, 2.5, 13.7 + cos(PI * 0.24) * 3.45, sin(PI * 0.24) * 3.45); a.closePath(); };
  M(); fill(a, metal(a, 11, -3.4, 15.5, 3.2)); if (D) clipTo(a, M, () => { a.beginPath(); a.arc(13.7, 0, 3.12, PI * 0.5, PI * 1.5); line(a, 'rgba(255,255,236,0.95)', 0.18); a.beginPath(); for (let i = 0; i < 9; i++) { const n = PI * (0.56 + i * 0.11); a.moveTo(13.9 + cos(n) * 2.5, sin(n) * 2.5); a.lineTo(13.8 + cos(n) * 2.9, sin(n) * 2.9); } line(a, 'rgba(138,74,12,0.75)', 0.12); }); M(); line(a, C.lnGold, D ? 0.24 : 0.32);
  const sx = 14.5, sy = sin(f * 0.08) * 0.3; later(a, sx, sy, 3.8 + glowK * 3, '#8fe6ff', 0.6); crystal(a, sx, sy, 1.95, f * 0.02);
  if (D) for (let i = 0; i < 3; i++) { const n = f * 0.05 + i * TAU / 3; later(a, sx + cos(n) * 2.8, sy + sin(n) * 2.3, 0.5, 'star', 1); }
  a.restore();
}
function castLight(a, x, y, k) {
  const r = 10 + k * 3; a.save(); a.globalCompositeOperation = 'source-atop'; const G = a.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(150,238,255,0.5)'); G.addColorStop(0.45, 'rgba(120,214,255,0.2)'); G.addColorStop(1, 'rgba(120,200,255,0)'); a.fillStyle = G; a.fillRect(x - r, y - r, r * 2, r * 2); a.restore();
}

function tool(a, kind, x, y, ang) {
  a.save(); a.translate(x, y); a.rotate(ang);
  a.beginPath(); a.rect(-2.4, -0.62, 10.6, 1.24); fill(a, grad(a, 0, -0.6, 0, 0.6, 0, C.woodL, 0.4, C.wood, 1, C.woodD)); line(a, '#43240f', 0.26); if (D) { a.beginPath(); a.moveTo(2.4, 0.1); a.quadraticCurveTo(4.4, 0.3, 6.4, 0.06); line(a, 'rgba(84,46,18,0.6)', 0.12); }
  a.beginPath(); a.rect(-2.7, -0.76, 1, 1.52); fill(a, C.gold); line(a, C.lnGold, 0.2);
  if (kind === 'sickle') { const B = () => { a.beginPath(); a.moveTo(7.2, -0.7); a.bezierCurveTo(10.4, -2.2, 13.6, 0.4, 11.4, 5.8); a.bezierCurveTo(11.3, 2.6, 9.8, 1.1, 7.2, 1); a.closePath(); }; B(); fill(a, grad(a, 8, -1.4, 11.4, 4.6, 0, '#ffffff', 0.4, '#c6d8e6', 1, '#7c92a8')); if (D) { a.beginPath(); a.moveTo(8, 0.5); a.bezierCurveTo(10.4, 0.9, 11.4, 2.4, 11.5, 4.6); line(a, 'rgba(255,255,255,0.95)', 0.18); leaves(a, 'rgba(76,98,124,0.5)', 0.16, [[7.8, -0.5, 10.6, -1, 12, 1.6]]); } B(); line(a, '#33414f', 0.26); }
  else if (kind === 'axe') { const B = () => { a.beginPath(); a.moveTo(6.2, -1); a.lineTo(9, -1.2); a.quadraticCurveTo(10.1, 1, 11.6, 4.8); a.quadraticCurveTo(8, 6, 4.9, 3.9); a.quadraticCurveTo(6.6, 1.6, 6.2, -1); a.closePath(); }; B(); fill(a, grad(a, 7, -1, 8.6, 5.4, 0, '#8496a6', 0.55, '#c4d2dc', 0.8, '#eef6fa', 1, '#ffffff')); if (D) { a.beginPath(); a.moveTo(5.6, 3.3); a.quadraticCurveTo(8.2, 4.8, 10.9, 4); line(a, 'rgba(90,110,130,0.7)', 0.16); star(a, 7.7, 1.4, 0.75, 0.45); fill(a, C.gold); line(a, C.lnGold, 0.13); } B(); line(a, '#33414f', 0.26); }
  else { oval(a, 11.2, 0, 3.4, 3.9); fill(a, 'rgba(235,255,245,0.35)'); a.save(); oval(a, 11.2, 0, 3.3, 3.8); a.clip(); a.beginPath(); for (let i = -5; i <= 5; i += D ? 1.1 : 1.6) { a.moveTo(11.2 + i - 4, -4); a.lineTo(11.2 + i + 4, 4); a.moveTo(11.2 + i + 4, -4); a.lineTo(11.2 + i - 4, 4); } line(a, 'rgba(60,110,90,0.7)', D ? 0.16 : 0.22); a.restore(); oval(a, 11.2, 0, 3.4, 3.9); line(a, C.lnGold, 0.95); oval(a, 11.2, 0, 3.4, 3.9); line(a, C.gold, 0.55); if (D) { a.beginPath(); a.ellipse(11.2, 0, 3.4, 3.9, 0, PI * 0.9, PI * 1.5); line(a, C.goldL, 0.2); } }
  a.beginPath(); a.rect(6.5, -0.85, 0.7, 1.7); fill(a, C.goldD); line(a, C.lnGold, 0.18); a.restore();
}

function cauldron(a, x, f, lit = 0.55) {
  // 混ぜる姿のときの星の大釜
  a.save(); a.translate(x, 0);
  later(a, 0, -9, 10, '#8ff0d8', lit);
  a.beginPath(); a.moveTo(-6.4, -8); a.bezierCurveTo(-9, -1, -5, 1.4, 0, 1.4); a.bezierCurveTo(5, 1.4, 9, -1, 6.4, -8); a.closePath(); fill(a, grad(a, -7, -8, 7, 1, 0, '#6d6f98', 0.45, '#3b3a62', 1, '#1f1d3c')); line(a, '#14122c', 0.4);
  oval(a, 0, -8, 6.8, 2); fill(a, '#54537c'); line(a, '#14122c', 0.4); oval(a, 0, -8, 5.6, 1.4); fill(a, grad(a, -5, -9, 5, -7, 0, '#8ff0d8', 0.5, '#c9fff0', 1, '#5fc8e8'));
  for (let i = 0; i < 4; i++) { const k = ((f * 0.02 + i * 0.26) % 1), bx = sin(i * 2.3 + f * 0.03) * 3.6; star(a, bx, -8.4 - k * 7, (1 - k) * 0.95 + 0.2, 0.45, 4); fill(a, i % 2 ? '#fff6b0' : '#c9fff0'); }
  star(a, 0, -2.8, 2, 0.5); fill(a, C.gold); line(a, '#7a3f0a', 0.3);
  a.restore();
}

function skirt(a, hip, sway, w) {
  const N = 5, hem = (y, d, e) => { for (let i = 0; i < N; i++) { const x0 = lerp(-w, w, i / N) * e + sway, x1 = lerp(-w, w, (i + 1) / N) * e + sway; a.quadraticCurveTo((x0 + x1) / 2, y + d, x1, y); } };
  // 裾からのぞく白いフリル
  a.beginPath(); a.moveTo(-w * 0.8, hip + 2.4); a.lineTo(-w * 0.96 + sway, hip + 4.6); for (let i = 0; i < 9; i++) { const x0 = lerp(-w, w, i / 9) * 0.96 + sway, x1 = lerp(-w, w, (i + 1) / 9) * 0.96 + sway; a.quadraticCurveTo((x0 + x1) / 2, hip + 6.2, x1, hip + 4.7); } a.lineTo(w * 0.8, hip + 2.4); a.closePath(); fill(a, grad(a, 0, hip + 4, 0, hip + 5.6, 0, C.whiteD, 1, '#ffffff')); line(a, C.lnWhite, D ? 0.2 : 0.28);
  const P = () => { a.beginPath(); a.moveTo(-3.1, hip - 2); a.bezierCurveTo(-4, hip, -w + 0.4, hip + 1.6, -w + sway, hip + 4); hem(hip + 4, 1.3, 1); a.bezierCurveTo(w - 0.4, hip + 1.6, 4, hip, 3.1, hip - 2); a.closePath(); };
  P(); fill(a, grad(a, 0, hip - 2, 0, hip + 5, 0, C.dressL, 0.35, C.dress, 1, C.dressD));
  clipTo(a, P, () => {
    // ひだ: 谷の影と山の光
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = u * w + sway, x0 = u * 2.7; a.beginPath(); a.moveTo(x0, hip - 2); a.quadraticCurveTo(lerp(x0, x, 0.5), hip + 1.4, x - 0.9, hip + 6); a.lineTo(x + 0.75, hip + 6); a.quadraticCurveTo(lerp(x0, x, 0.5) + 0.3, hip + 1.4, x0 + 0.15, hip - 2); a.closePath(); fill(a, 'rgba(8,40,60,0.42)'); }
    if (D) { leaves(a, 'rgba(180,244,232,0.6)', 0.2, [0.5, 1.5, 2.5, 3.5].map(i => { const u = i / N * 2 - 1; return [u * 3.1, hip - 0.6, u * w * 0.78, hip + 1.2, u * w * 0.98 + sway, hip + 2.6]; })); }
    a.beginPath(); a.moveTo(-w + sway - 0.2, hip + 3.2); hem(hip + 3.2, 1.3, 1.02); line(a, C.goldD, 0.72); a.beginPath(); a.moveTo(-w + sway - 0.2, hip + 3.14); hem(hip + 3.14, 1.3, 1.02); line(a, C.gold, 0.46);
    if (D) { a.beginPath(); a.moveTo(-w + sway, hip + 2.45); hem(hip + 2.45, 1.3, 1); line(a, 'rgba(255,226,140,0.75)', 0.12); }
    a.beginPath(); a.moveTo(-4, hip - 0.7); a.quadraticCurveTo(0, hip + 0.4, 4, hip - 0.7); a.lineTo(4, hip - 2.5); a.lineTo(-4, hip - 2.5); a.closePath(); fill(a, 'rgba(8,34,54,0.34)'); // ベルトの影
  });
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 2 - 1, x = u * w * 0.92 + sway, y = hip + 2.15; if (!D) { if (i % 2 === 0) { star(a, x, y, 0.85); fill(a, C.gold); } } else if (i % 2 === 0) gemStar(a, x, y, 0.82, 0.48, C.goldL, C.gold, C.goldD, 'rgba(110,60,10,0.9)', 0.12); else { star(a, x, y + 0.1, 0.42, 0.34, 4); fill(a, C.goldL); } }
  P(); line(a, C.lnDress, D ? 0.26 : 0.34);
}
function torso(a, sh, hip, back, side) {
  const w = side ? 2.9 : 3.4, c = side ? 0.7 : 0;
  a.beginPath(); a.moveTo(-w, hip - 1.4); a.quadraticCurveTo(-w - 0.6, sh + 2, -w + 0.4, sh); a.quadraticCurveTo(0, sh - 1.4, w - 0.4, sh); a.quadraticCurveTo(w + 0.6, sh + 2, w, hip - 1.4); a.closePath(); fill(a, grad(a, -w, sh, w, hip, 0, C.white, 1, C.whiteD)); line(a, C.lnWhite, 0.26);
  if (!back && D) leaves(a, 'rgba(120,104,168,0.5)', 0.12, [[c - 1.7, sh + 0.6, c - 1.5, sh + 1.8, c - 1.7, sh + 2.8], [c + 1.7, sh + 0.6, c + 1.5, sh + 1.8, c + 1.7, sh + 2.8]]);
  const B = () => { a.beginPath(); a.moveTo(-w + 0.2, hip - 1); a.lineTo(-w + 0.6, sh + 2.6); a.quadraticCurveTo(c * 0.5, sh + 3.5, w - 0.6, sh + 2.6); a.lineTo(w - 0.2, hip - 1); a.closePath(); };
  B(); fill(a, grad(a, 0, sh + 2.6, 0, hip, 0, C.dressL, 1, C.dress)); line(a, C.lnDress, 0.26);
  if (!back) {
    if (D) { a.setLineDash([0.34, 0.26]); a.beginPath(); a.moveTo(-w + 0.9, sh + 3.15); a.quadraticCurveTo(c * 0.5, sh + 4, w - 0.9, sh + 3.15); line(a, C.goldL, 0.13); a.setLineDash([]); a.beginPath(); for (const q of [-1, 1]) { a.moveTo(c + q * 0.55, sh + 3.4); a.lineTo(c - q * 0.55, sh + 4.2); } line(a, C.white, 0.18); }
    for (const q of [-1, 1]) { a.beginPath(); a.moveTo(q * (w - 1.2), sh + 3.1); a.lineTo(q * 1.6, sh); line(a, C.lnDress, 1.2); a.beginPath(); a.moveTo(q * (w - 1.2), sh + 3.1); a.lineTo(q * 1.6, sh); line(a, C.dress, 0.8); oval(a, q * (w - 1.25), sh + 3.2, 0.52); fill(a, metal(a, q * w - 1.7, sh + 2.7, q * w - 0.7, sh + 3.7)); line(a, C.lnGold, 0.16); }
  }
  // ベルト
  const e = w + 0.3; a.beginPath(); a.moveTo(-e, hip - 1.55); a.quadraticCurveTo(0, hip - 0.7, e, hip - 1.55); line(a, C.lnBoot, 1.6); a.beginPath(); a.moveTo(-e, hip - 1.55); a.quadraticCurveTo(0, hip - 0.7, e, hip - 1.55); line(a, C.boot, 1.18); if (D) { a.beginPath(); a.moveTo(-e, hip - 1.92); a.quadraticCurveTo(0, hip - 1.07, e, hip - 1.92); line(a, C.bootL, 0.18); a.setLineDash([0.3, 0.3]); a.beginPath(); a.moveTo(-e, hip - 1.2); a.quadraticCurveTo(0, hip - 0.35, e, hip - 1.2); line(a, '#f0c48c', 0.1); a.setLineDash([]); }
  if (back) return;
  a.save(); a.translate(c * 0.9, hip - 1.12); a.beginPath(); a.rect(-0.95, -0.82, 1.9, 1.64); fill(a, metal(a, -0.9, -0.8, 0.9, 0.8)); line(a, C.lnGold, 0.2); if (D) { a.beginPath(); a.rect(-0.48, -0.42, 0.96, 0.84); fill(a, C.bootD); star(a, 0, 0, 0.44, 0.46); fill(a, C.goldL); } a.restore();
  // 腰の小瓶: 光る液と泡
  { const x = -w + 0.75, y = hip + 0.55; if (D) { a.beginPath(); a.moveTo(x, hip - 1.1); a.lineTo(x, y - 1.4); line(a, C.lnBoot, 0.36); }
    const G = () => bz(a, [x - 0.42, y - 1.25, x - 0.42, y - 0.75, x - 1.25, y - 0.5, x - 1.25, y + 0.4, x - 1.25, y + 1.3, x - 0.6, y + 1.55, x, y + 1.55, x + 0.6, y + 1.55, x + 1.25, y + 1.3, x + 1.25, y + 0.4, x + 1.25, y - 0.5, x + 0.42, y - 0.75, x + 0.42, y - 1.25, x + 0.2, y - 1.3, x - 0.2, y - 1.3, x - 0.42, y - 1.25]);
    G(); fill(a, '#e4fbff'); clipTo(a, G, () => { a.beginPath(); a.moveTo(x - 1.4, y); a.quadraticCurveTo(x - 0.6, y - 0.3, x, y); a.quadraticCurveTo(x + 0.6, y + 0.3, x + 1.4, y); a.lineTo(x + 1.4, y + 2); a.lineTo(x - 1.4, y + 2); a.closePath(); fill(a, grad(a, 0, y, 0, y + 1.6, 0, '#a8ffd8', 0.5, '#3fd6b8', 1, '#12909c')); if (D) { a.fillStyle = 'rgba(240,255,250,0.95)'; for (const [dx, dy, r] of [[-0.3, 0.7, 0.16], [0.35, 0.95, 0.12], [0.1, 0.35, 0.1]]) { oval(a, x + dx, y + dy, r); a.fill(); } } });
    if (D) { leaves(a, 'rgba(255,255,255,0.95)', 0.16, [[x - 0.85, y - 0.1, x - 1.02, y + 0.5, x - 0.7, y + 1.1]]); } G(); line(a, '#17545c', D ? 0.2 : 0.28); a.beginPath(); a.rect(x - 0.46, y - 1.85, 0.92, 0.72); fill(a, C.woodL); line(a, C.lnBoot, 0.16); }
  // 小袋
  if (!side) { const x = w - 0.55, y = hip - 0.5; bz(a, [x - 1.1, y, x - 1.35, y + 1.2, x - 1.1, y + 1.95, x, y + 1.95, x + 1.1, y + 1.95, x + 1.35, y + 1.2, x + 1.1, y, x + 0.6, y - 0.3, x - 0.6, y - 0.3, x - 1.1, y]); fill(a, grad(a, 0, y, 0, y + 2, 0, C.bootL, 1, C.boot)); line(a, C.lnBoot, 0.22); bz(a, [x - 1.2, y - 0.1, x - 1.2, y + 0.7, x - 0.5, y + 1, x, y + 1, x + 0.5, y + 1, x + 1.2, y + 0.7, x + 1.2, y - 0.1, x + 0.6, y - 0.4, x - 0.6, y - 0.4, x - 1.2, y - 0.1]); fill(a, C.boot); line(a, C.lnBoot, 0.18); oval(a, x, y + 0.92, 0.26); fill(a, C.gold); if (D) line(a, C.lnGold, 0.12); }
}
function cape(a, H, sh, hip, back, side) {
  const s = H.cape;
  if (back) {
    const P = () => { a.beginPath(); a.moveTo(-3.4, sh - 0.7); a.bezierCurveTo(-6 + s, sh + 0.8, -6.9 + s, sh + 4, -6.7 + s * 2, hip + 1.4); a.quadraticCurveTo(-5 + s * 2, hip + 1.9, -3.6 + s * 2, hip + 0.9); a.quadraticCurveTo(-1.8 + s * 2, hip + 2.6, s * 2, hip + 2.3); a.quadraticCurveTo(1.8 + s * 2, hip + 2.6, 3.6 + s * 2, hip + 0.9); a.quadraticCurveTo(5 + s * 2, hip + 1.9, 6.7 + s * 2, hip + 1.4); a.bezierCurveTo(6.9 + s, sh + 4, 6 + s, sh + 0.8, 3.4, sh - 0.7); a.closePath(); };
    P(); fill(a, grad(a, -4, sh, 5, hip + 2, 0, '#fffaf0', 0.4, C.cape, 1, C.capeD));
    clipTo(a, P, () => { leaves(a, 'rgba(170,124,64,0.42)', 0.42, [[-2.4, sh + 0.6, -3.6 + s, sh + 4, -3.6 + s * 2, hip + 1.2], [2.4, sh + 0.6, 3.6 + s, sh + 4, 3.6 + s * 2, hip + 1.2]]); if (D) leaves(a, 'rgba(170,124,64,0.4)', 0.15, [[-3.6, sh + 2, -5.2 + s, sh + 5, -5.2 + s * 2, hip + 1], [3.6, sh + 2, 5.2 + s, sh + 5, 5.2 + s * 2, hip + 1], [-0.6, hip - 1, -1 + s, hip + 0.4, -1.4 + s * 2, hip + 1.8]]);
      const hem = (d, c, w) => { a.beginPath(); a.moveTo(-7 + s * 2, hip + 1.2 - d); a.quadraticCurveTo(-5 + s * 2, hip + 1.9 - d, -3.6 + s * 2, hip + 0.9 - d); a.quadraticCurveTo(-1.8 + s * 2, hip + 2.6 - d, s * 2, hip + 2.3 - d); a.quadraticCurveTo(1.8 + s * 2, hip + 2.6 - d, 3.6 + s * 2, hip + 0.9 - d); a.quadraticCurveTo(5 + s * 2, hip + 1.9 - d, 7 + s * 2, hip + 1.2 - d); line(a, c, w); }; hem(0.55, C.liningD, 1.05); hem(0.55, C.lining, 0.8); if (D) hem(1.25, C.gold, 0.16); });
    if (D) { oval(a, s * 1.2, sh + 5, 2.15, 2); line(a, C.lining, 0.2); oval(a, s * 1.2, sh + 5, 1.8, 1.66); line(a, C.goldD, 0.1); }
    gemStar(a, s * 1.2, sh + 5, 1.6, 0.48, '#ffc970', C.lining, C.liningD, '#8a4a0c', D ? 0.18 : 0.25); P(); line(a, C.lnCape, D ? 0.26 : 0.34);
  } else {
    const P = () => { a.beginPath(); a.moveTo(-3.4, sh - 0.6); a.quadraticCurveTo(-8 + s, sh + 3, -7.4 + s * 2.2 - (side ? 2 : 0), hip + 1.4); a.quadraticCurveTo(-5 + s * 1.6, hip + 1.6, -3.6 + s, hip + 0.4); a.quadraticCurveTo(-1.6 + s, hip + 0.8, 0, hip); a.quadraticCurveTo(2 + s, hip - 0.6, (side ? 3 : 7.4) + s * 1.4, hip + (side ? -1 : 1.4)); a.quadraticCurveTo(8 + s * 0.6 - (side ? 4 : 0), sh + 3, 3.4, sh - 0.6); a.closePath(); };
    P(); fill(a, grad(a, 0, sh, 0, hip + 2, 0, '#c9761c', 0.6, C.lining, 1, '#ffc566')); if (D) clipTo(a, P, () => leaves(a, 'rgba(130,58,8,0.5)', 0.26, [[-3.4, sh + 1, -5.6 + s, sh + 4, -5 + s * 2, hip + 1.4], [-4, sh + 2, -7 + s, sh + 5, -7 + s * 2 - (side ? 1.4 : 0), hip + 1], [3.4, sh + 1, 5.6 + s, sh + 4, 5.2 + s * 1.6, hip + 1.2]])); P(); line(a, '#7a4a10', D ? 0.28 : 0.34);
  }
}
/** 肩にかかる短いケープ。前は開き、星のブローチで留める */
function capelet(a, H, sh, side) {
  const s = H.cape * 0.5, c = side ? 0.9 : 0;
  a.save(); a.translate(0, sh);
  for (const q of side ? [1, -1] : [-1, 1]) {
    const k = side && q > 0 ? 0.72 : 1, X = v => c + q * v * k, P = () => { a.beginPath(); a.moveTo(X(0.1), 0.1); a.quadraticCurveTo(X(1.1), 1.4, X(1.8) + s, 3); a.quadraticCurveTo(X(2.7) + s, 3.7, X(3.5) + s, 2.9); a.quadraticCurveTo(X(4.5) + s, 3.3, X(5.25) + s, 2.3); a.bezierCurveTo(X(5.2), 0.8, X(4.2), -0.5, X(2.6), -1.1); a.lineTo(X(0.1), -1.1); a.closePath(); };
    P(); fill(a, grad(a, X(0), -1, X(4.6), 3, 0, '#fffaf0', 0.45, C.cape, 1, C.capeD));
    clipTo(a, P, () => { if (D) leaves(a, 'rgba(170,124,64,0.5)', 0.16, [[X(1.6), 0, X(2.7), 1.2, X(3.5) + s, 2.8], [X(2.4), -0.6, X(4), 0.4, X(4.6) + s, 2]]); const hem = (d, col, w) => { a.beginPath(); a.moveTo(X(0.1), 0.1 - d * 0.4); a.quadraticCurveTo(X(1.1 + d * 0.3), 1.4 - d * 0.5, X(1.8 + d * 0.2) + s, 3 - d); a.quadraticCurveTo(X(2.7) + s, 3.7 - d, X(3.5) + s, 2.9 - d); a.quadraticCurveTo(X(4.5) + s, 3.3 - d, X(5.4) + s, 2.2 - d); line(a, col, w); }; hem(0, C.liningD, 1.15); hem(0, C.lining, 0.86); if (D) hem(0.72, C.gold, 0.13); });
    P(); line(a, C.lnCape, D ? 0.24 : 0.32);
  }
  // えりとブローチ
  for (const q of [-1, 1]) { const X = v => c + q * v * (side && q > 0 ? 0.75 : 1); a.beginPath(); a.moveTo(c, 0.1); a.quadraticCurveTo(X(0.9), 1.3, X(1.7), 1.35); a.quadraticCurveTo(X(2.7), 0.4, X(2.7), -0.9); a.lineTo(c, -0.9); a.closePath(); fill(a, grad(a, 0, -0.8, 0, 1.3, 0, C.whiteD, 0.5, C.white)); line(a, C.lnWhite, D ? 0.2 : 0.28); if (D) { a.beginPath(); a.moveTo(X(0.45), 0.35); a.quadraticCurveTo(X(1.1), 0.95, X(1.62), 0.98); a.quadraticCurveTo(X(2.3), 0.2, X(2.35), -0.6); line(a, C.dressL, 0.14); } }
  if (D) for (const q of [-1, 1]) { const u = H.rib * 0.4; bz(a, [c, 0.7, c + q * 0.3, 1.6, c + q * 0.5 + u, 2.2, c + q * 0.95 + u, 3, c + q * 0.4 + u, 3, c + q * 0.1 + u, 2.6, c - q * 0.2, 0.9, c, 0.7]); fill(a, grad(a, 0, 0.8, 0, 3, 0, C.redD, 1, C.red)); line(a, '#6a1428', 0.14); }
  oval(a, c, 0.5, 1.12, 1.08); fill(a, metal(a, c - 1, -0.6, c + 0.9, 1.5)); line(a, C.lnGold, D ? 0.2 : 0.28); if (D) { oval(a, c, 0.5, 0.78, 0.75); fill(a, grad(a, 0, -0.2, 0, 1.2, 0, '#1c7c94', 1, '#7ff0dc')); star(a, c, 0.5, 0.62, 0.45); fill(a, '#fffbe0'); oval(a, c - 0.36, 0.16, 0.18, 0.11, -0.6); fill(a, '#fff'); } else { star(a, c, 0.5, 0.7); fill(a, '#2f8290'); }
  a.restore();
}

/** 全身。o: {dir, pose, k(姿勢の進み 0〜1), f(コマ), mood, talk} */
function figure(a, H, o) {
  const f = o.f, pose = o.pose || 'idle', k = clamp(o.k || 0), dir = o.dir || 'down';
  const back = dir === 'up', side = dir === 'right' || dir === 'left', t = side ? 1 : 0;
  const walk = pose === 'walk', ph = f * 0.26, bob = walk ? abs(sin(ph)) * 1.1 : sin(f * 0.055) * 0.25;
  let lean = walk && side ? 0.07 : 0, crouch = 0, hop = 0, headTilt = 0, mood = o.mood || '';
  if (pose === 'pick') { crouch = sin(min(1, k * 1.6) * PI / 2) * 3.4 * (k > 0.8 ? (1 - k) * 5 : 1); lean = 0.18 * (crouch / 3.4); mood = k > 0.7 ? 'happy' : ''; }
  if (pose === 'sickle') { crouch = 2.4; lean = 0.12; mood = 'fierce'; }
  if (pose === 'axe') { lean = k < 0.45 ? -0.12 * (k / 0.45) : k < 0.65 ? lerp(-0.12, 0.26, (k - 0.45) * 5) : lerp(0.26, 0, (k - 0.65) / 0.35); crouch = k > 0.55 && k < 0.8 ? 1.6 : 0; mood = 'fierce'; }
  if (pose === 'net') { lean = sin(k * PI) * 0.2; mood = k > 0.6 ? 'happy' : ''; }
  if (pose === 'attack') { lean = k < 0.35 ? -0.14 : 0.2 * (1 - (k - 0.35) / 0.65); mood = 'fierce'; }
  if (pose === 'cast') { lean = k < 0.4 ? -0.18 : 0.16 * (1 - k); mood = 'fierce'; }
  if (pose === 'guard') { crouch = 1.8; lean = -0.06; mood = 'fierce'; }
  if (pose === 'hurt') { lean = -0.26 * (1 - k * 0.6); mood = 'hurt'; }
  if (pose === 'win') { hop = max(0, sin(k * PI * 4)) * (k < 0.5 ? 4 : 0); mood = 'win'; headTilt = k > 0.5 ? 0.14 : 0; }
  if (pose === 'stir') { mood = 'happy'; lean = sin(f * 0.14) * 0.05; }
  const hip = -7.4 - bob + crouch, sh = -13 - bob + crouch, hy = -20.2 - bob + crouch * 1.1;

  if (pose === 'down') { // 倒れた姿: ぺたんと座りこむ
    const head = fn => { a.save(); a.translate(0.4, -15.4); a.rotate(0.22); fn(); a.restore(); };
    head(() => hairBehind(a, H, 0)); cape(a, H, -8.6, -3, false, false);
    leg(a, -4.6, -0.2, -3); leg(a, 4.6, -0.2, -3); boot(a, -5.4, 0, -0.6, 0); boot(a, 5.4, 0, 0.6, 0);
    skirt(a, -2.6, 0.2, 6.6); torso(a, -8.6, -3.2, false); for (const q of [-1, 1]) { sleeve(a, q * 3, -7.8, q * 5.6, -1.6); hand(a, q * 5.6, -1.6, PI / 2); }
    capelet(a, H, -8.6, false); head(() => headFront(a, H, 0, 'down', 0, false));
    staff(a, H, -10, -0.6, -0.06, f, 0); return;
  }

  a.save(); a.translate(0, -hop); a.translate(0, hip); a.rotate(lean); a.translate(0, -hip);
  const head = fn => { a.save(); a.translate(side ? 0.7 : 0, hy); a.rotate(headTilt + (walk ? sin(ph * 2) * 0.02 : 0) - lean * 0.5); fn(); a.restore(); };
  // ---- 手の位置と持ち物 ----
  const sw = walk ? sin(ph) : 0;
  let hf = [side ? 4.5 + sw * 1.6 : 6.4, sh + 6.2 - abs(sw) * 0.6], hb = [side ? -0.8 - sw * 2.4 : -5.6, sh + 6.2 - abs(sw) * 0.6];
  let sa = null, held = null, ta = 0, gk = 0, sp = null, butt = 6, both = false; // sp: 杖の支点。both: 両手で握る
  if (!back) { sa = -PI / 2 + (side ? 0.6 : 0.4) + sw * 0.05; sp = hf; }
  else { hf = [6.6, sh + 6]; hb = [-6.8, sh + 6]; sa = -PI / 2 - 0.36; sp = hb; }
  if (pose === 'pick') { hf = [lerp(4.4, 5.6, k), lerp(sh + 6, -2, sin(k * PI))]; hb = [-4.6, sh + 6]; sa = null; if (k > 0.55) hb = [-1.6, sh + 3.4]; if (back) hf[0] += 1.6; }
  if (pose === 'sickle' || pose === 'axe' || pose === 'net') {
    sa = null; held = pose; both = true;
    if (pose === 'sickle') { const s = k < 0.3 ? 0 : min(1, (k - 0.3) / 0.35); ta = lerp(-2.3, 0.75, s) + (k > 0.65 ? (k - 0.65) * -1.4 : 0); hf = [lerp(-1, 6.4, s), sh + 4 + s * 2]; }
    if (pose === 'axe') { const up = min(1, k / 0.45), dn = clamp((k - 0.45) / 0.18); ta = lerp(lerp(0.4, -2.2, up), 0.9, dn); hf = [lerp(lerp(4, 0.5, up), 6.4, dn), lerp(lerp(sh + 5, sh - 4, up), sh + 6, dn)]; }
    if (pose === 'net') { const s = min(1, k / 0.65); ta = lerp(-2.7, 0.5, 1 - (1 - s) * (1 - s)); hf = [lerp(-2, 6, s), sh + 3.6 - sin(s * PI) * 5]; }
    hb = [hf[0] - 3, hf[1] + 1];
  }
  if (pose === 'stir') { const s = sin(f * 0.16), c = cos(f * 0.16); sa = 0.8 + s * 0.06; sp = [6.6 + s * 1.5, sh + 1.5 + c * 0.6]; hf = [sp[0] + cos(sa) * 1.5, sp[1] + sin(sa) * 1.5]; hb = [sp[0] - cos(sa) * 1.3, sp[1] - sin(sa) * 1.3]; butt = 2.9; gk = 0.4; both = true; }
  if (pose === 'attack') { const s = clamp((k - 0.28) / 0.3); ta = k < 0.28 ? lerp(-1.2, -2.5, k / 0.28) : lerp(-2.5, 0.55, 1 - (1 - s) ** 3); sa = ta; hf = [lerp(k < 0.28 ? 1 : -1, 7, s), sh + 1.6 + s * 3]; sp = hf; hb = [hf[0] - 4, hf[1] + 1.6]; gk = s * (1 - k); }
  if (pose === 'cast') { const s = clamp((k - 0.35) / 0.2); hf = [lerp(-3, 8.4, s), lerp(sh - 4.4, sh + 0.4, s)]; hb = [-5.6, sh + 4]; sa = -PI / 2 - 0.62; sp = hb; gk = 0.3; }
  if (pose === 'guard') { hf = [9, sh + 2.4]; hb = [4.6, sh + 4.4]; sa = -PI / 2 + 0.1; sp = hf; gk = 0.6; }
  if (pose === 'hurt') { hf = [7.6, sh + 0.6]; hb = [-7.4, sh + 0.4]; sa = -0.5; sp = hf; }
  if (pose === 'win') { hf = [7, sh - 4.4 - sin(f * 0.2) * 0.6]; hb = [-6, sh + 2.6]; sa = -PI / 2 + 0.34; sp = hf; gk = 0.8; }

  const angOf = (sx, h) => Math.atan2(h[1] - sh - 0.8, h[0] - sx), sF = side ? 1 : 3.2, sB = side ? -1.2 : -3.2, hi = hf[1] < sh + 1.6 || both && !back; // hi: 手前の腕が顔や胸の前へ来る
  const gripF = held ? ta : sp && sp === hf || pose === 'stir' ? sa : null, gripB = pose === 'stir' ? sa : sp === hb && sa !== null ? sa : null;
  const armF = () => sleeve(a, sF, sh + 0.8, hf[0], hf[1]), armB = () => sleeve(a, sB, sh + 0.8, hb[0], hb[1]), handF = () => hand(a, hf[0], hf[1], angOf(sF, hf), gripF), handB = () => hand(a, hb[0], hb[1], angOf(sB, hb), gripB);
  const rod = () => staff(a, H, sp[0], sp[1], sa, f, gk, butt);

  if (pose === 'stir') cauldron(a, 11, f, 0.26);
  if (back && sa !== null) rod();
  if (!back) { cape(a, H, sh, hip, false, side); head(() => hairBehind(a, H, t)); }
  if (side || back) { if (pose === 'cast') rod(); armB(); handB(); }
  if (back && !held && pose !== 'pick') { armF(); handF(); }
  // 脚
  for (const q of [-1, 1]) {
    let x = q * (side ? 1.4 : 2.3), lift = 0;
    const p = ph + (q > 0 ? PI : 0);
    if (walk) { if (side) { x += cos(p) * 3.4; lift = max(0, sin(p)) * 2.2; } else lift = max(0, sin(p)) * 2; }
    if (pose === 'attack' || pose === 'axe' || pose === 'cast') x += q * 1.1;
    if (pose === 'win' && hop > 0.5 && q > 0) lift = 2.4;
    leg(a, x, -lift, hip + 1); boot(a, x, 0, side ? 1 : q * 0.25, lift);
  }
  skirt(a, hip, walk ? sin(ph * 2) * 0.35 : sin(f * 0.055) * 0.12, side ? 5.4 : 6.2);
  torso(a, sh, hip, back, side);
  if (back) cape(a, H, sh, hip, true, false);
  if (!back && !side && pose !== 'stir') { armB(); handB(); }
  if (pose === 'stir') armB(); // 奥の腕はケープの下から出す
  if (!back && !hi) armF();
  if (!back) capelet(a, H, sh, side);
  if (back) head(() => headBack(a, H)); else head(() => headFront(a, H, t, mood, o.blink || 0, o.talk && f % 14 < 7));
  // 手前の腕と持ち物
  if (pose === 'stir') { // 穂先は液の中。水面より下は描かない
    armF(); a.save(); a.beginPath(); a.rect(-30, -60, 70, 52.2); a.clip(); const lit = lights.length; rod(); lights.length = lit; a.restore();
    const ex = sp[0] + (-7.8 - sp[1]) / Math.tan(sa); oval(a, ex, -7.8, 2.2 + sin(f * 0.2) * 0.3, 0.6); line(a, 'rgba(255,255,255,0.9)', 0.4); handB();
  } else if (sa !== null && !back && pose !== 'cast') rod();
  if (held && !back) tool(a, held, hf[0], hf[1], ta);
  if (hi && pose !== 'stir' || back && (held || pose === 'pick')) armF();
  if (held && back) tool(a, held, hf[0], hf[1], ta);
  if (!back || held || pose === 'pick') handF();
  if (pose === 'cast' && k < 0.5) bomb(a, hf[0], hf[1] - 1.8);
  if (pose === 'pick' && k > 0.55) { const x = hf[0], y = hf[1] - 1.6; leaves(a, '#8fdc62', 1.15, [[x, y + 0.6, x - 1.4, y - 0.4, x - 1.7, y - 1.8], [x, y + 0.6, x + 1.2, y - 0.2, x + 1.7, y - 1.5]]); leaves(a, '#4fa83e', 1, [[x, y + 0.7, x, y - 0.8, x + 0.1, y - 2.5]]); if (D) leaves(a, '#d8ff9c', 0.12, [[x, y + 0.4, x, y - 0.8, x + 0.1, y - 2]]); }
  a.restore();
}
function bomb(a, x, y) {
  oval(a, x, y, 2); fill(a, grad(a, x - 1.4, y - 1.4, x + 1.4, y + 1.6, 0, '#8a78b8', 0.4, '#4a3a6a', 1, '#20163a')); line(a, '#1c1430', 0.28); if (D) { a.beginPath(); a.arc(x, y, 1.95, 0.2, 2.6); line(a, C.goldD, 0.3); oval(a, x - 0.7, y - 0.75, 0.5, 0.3, -0.7); fill(a, 'rgba(255,255,255,0.85)'); }
  a.beginPath(); a.moveTo(x + 0.9, y - 1.6); a.quadraticCurveTo(x + 1.2, y - 2.4, x + 1.9, y - 2.3); line(a, '#c9a878', 0.36); star(a, x + 2, y - 2.3, 1.2, 0.4, 6); fill(a, '#ffd35c'); star(a, x + 2, y - 2.3, 0.6, 0.45, 6); fill(a, '#fffbe0');
}

const BOX = [26, 44, 12]; // 下は鎌と斧の刃先が切れない広さ
const potCache = {};
/** 大釜だけを描く。(x, y) は大釜の足もと */
export function drawCauldron(g, x, y, S, f) {
  const M = g.getTransform(), p = Math.hypot(M.a, M.b) * S;
  lights = [];
  stamp(g, inked(potCache, p, [12, 20, 4], a => cauldron(a, 0, f)), x, y);
}
/**
 * g の (x, y) を足もととして描く。
 * o: {dir, pose, k, f, scale, mood, talk, alpha, shadow}
 */
export function drawHero(g, H, x, y, o = {}) {
  const S = o.scale || 1, dir = o.dir || 'down', f = o.f || 0;
  // 揺れもの: 前の位置との差で振り、先の節ほど遅れてついてくる
  const dx = H.px === null ? 0 : clamp((x - H.px) / S, -3, 3); H.px = x;
  const want = (o.pose === 'walk' ? sin(f * 0.26) * 0.3 : sin(f * 0.045) * 0.12) - dx * 0.35 * (dir === 'left' ? -1 : 1);
  H.bv = (H.bv + (want - H.braid) * 0.16) * 0.8; H.braid = clamp(H.braid + H.bv, -1.2, 1.2);
  H.ch[0] = H.braid * 0.5; for (let i = 1; i < 4; i++) H.ch[i] += ((i === 1 ? H.braid : H.ch[i - 1]) - H.ch[i]) * [0, 0.5, 0.26, 0.2][i];
  H.cv2 = (H.cv2 + (want * 0.8 - H.cape) * 0.12) * 0.82; H.cape = clamp(H.cape + H.cv2, -1.1, 1.1);
  H.rv = (H.rv + (want * 1.5 - H.rib) * 0.09) * 0.87; H.rib = clamp(H.rib + H.rv, -1.8, 1.8);
  const b = (f + (o.seed || 0) * 37) % 190, blink = b < 8 ? [0.4, 0.8, 1, 1, 1, 0.8, 0.5, 0.2][floor(b)] : 0;
  const M = g.getTransform(), p = Math.hypot(M.a, M.b) * S;
  D = p < 4.2 ? 0 : p < 8 ? 1 : 2;
  if (o.shadow !== false) { g.save(); oval(g, x, y + 0.4 * S, 7.5 * S, 2.2 * S); fill(g, 'rgba(20,14,40,0.28)'); g.restore(); }
  // 大きく立っているだけのときは2回に1回だけ描き直す。姿勢・向き・大きさ・表情・まばたきが変わればすぐ描く
  const key = [o.pose, dir, p, o.mood, o.talk, blink].join(), still = (!o.pose || o.pose === 'idle') && p > 5;
  if (!still || key !== H.key || !H.img || H.kept) { lights = []; H.img = inked(H.cache, p, BOX, a => { if (dir === 'left') a.scale(-1, 1); figure(a, H, { ...o, dir, blink }); }); H.lights = lights; H.key = key; H.kept = false; } else H.kept = true;
  const img = H.img; lights = H.lights;
  stamp(g, img, x, y, o.alpha ?? 1);
  const X = Math.round(M.a * x + M.c * y + M.e) - img.ox, Y = Math.round(M.b * x + M.d * y + M.f) - img.oy;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= o.alpha ?? 1; for (const [lx, ly, r, color, al] of lights) { if (color === 'star') { star(g, X + lx, Y + ly, r, 0.3, 4); fill(g, '#eafbff'); } else glow(g, X + lx, Y + ly, r, color, al); } g.restore();
}

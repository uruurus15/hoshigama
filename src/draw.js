// draw.js — 絵の道具(曲線・塗り・ふちどり)
export const TAU = Math.PI * 2;
export const { sin, cos, abs, min, max, hypot, atan2, PI, sign, floor, round, sqrt } = Math;
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// S = [x,y, (c1x,c1y,c2x,c2y,x,y)…] の三次曲線
export function bz(a, S, close = true) { a.beginPath(); a.moveTo(S[0], S[1]); for (let i = 2; i < S.length; i += 6) a.bezierCurveTo(S[i], S[i + 1], S[i + 2], S[i + 3], S[i + 4], S[i + 5]); if (close) a.closePath(); }
export const fill = (a, c) => { a.fillStyle = c; a.fill(); };
export const line = (a, c, w) => { a.strokeStyle = c; a.lineWidth = w; a.lineCap = 'round'; a.lineJoin = 'round'; a.stroke(); };
export function grad(a, x0, y0, x1, y1, ...s) { const q = a.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < s.length; i += 2) q.addColorStop(s[i], s[i + 1]); return q; }
export const oval = (a, x, y, rx, ry = rx, r = 0) => { a.beginPath(); a.ellipse(x, y, max(0.01, rx), max(0.01, ry), r, 0, TAU); };
/** 両はしが細い一筋 */
export function leaf(a, x0, y0, qx, qy, x1, y1, w) { let nx = -(y1 - y0), ny = x1 - x0; const l = hypot(nx, ny) || 1; nx *= w / l; ny *= w / l; a.moveTo(x0, y0); a.quadraticCurveTo(qx + nx, qy + ny, x1, y1); a.quadraticCurveTo(qx - nx, qy - ny, x0, y0); }
export function star(a, x, y, r, inner = 0.45, n = 5, rot = -PI / 2) { a.beginPath(); for (let i = 0; i < n * 2; i++) { const t = rot + i * PI / n, q = i % 2 ? r * inner : r; a.lineTo(x + cos(t) * q, y + sin(t) * q); } a.closePath(); }
// 同じ色のまま透明へ消す(黒へ向かうと、ふちが灰色ににごる)
export function clear0(c) {
  if (c[0] === '#') return c.length === 4 ? c + '0' : c.slice(0, 7) + '00';
  const m = c.match(/[\d.]+/g); return `rgba(${m[0]},${m[1]},${m[2]},0)`;
}
export function glow(a, x, y, r, color, alpha = 0.7) { const g = a.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, clear0(color)); const o = a.globalAlpha; a.globalAlpha = o * alpha; a.fillStyle = g; a.fillRect(x - r, y - r, r * 2, r * 2); a.globalAlpha = o; }

// 小さな紙に描いてから、光・影・外のふちどりをまとめてつけて貼る
const sheet = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
let tmp = null;
/** box = [左右の半分, 上, 下](単位)。paint(a) は足もとを原点に単位座標で描く。戻り値は {c, ox, oy} */
export function inked(cache, p, box, paint, ink = '#2b1638') {
  const [bx, bu, bd] = box, W = Math.ceil(bx * 2 * p), H = Math.ceil((bu + bd) * p);
  const cv = cache.cv || (cache.cv = sheet()), a = cv.g;
  if (cv.c.width !== W || cv.c.height !== H) { cv.c.width = W; cv.c.height = H; } else { a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H); }
  const ox = round(bx * p), oy = round(bu * p);
  a.save(); a.setTransform(p, 0, 0, p, ox, oy); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; paint(a); a.restore();
  // 左上は暖かく、右下は青むらさきへ
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop';
  const lg = a.createLinearGradient(ox - 12 * p, oy - 26 * p, ox + 10 * p, oy); lg.addColorStop(0, 'rgba(255,246,214,0.18)'); lg.addColorStop(0.45, 'rgba(255,240,214,0)'); lg.addColorStop(1, 'rgba(60,40,130,0.2)'); a.fillStyle = lg; a.fillRect(0, 0, W, H);
  if (!tmp) tmp = sheet(); const T = tmp, b = T.g; if (T.c.width < W || T.c.height < H) { T.c.width = max(T.c.width, W); T.c.height = max(T.c.height, H); }
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, T.c.width, T.c.height); b.drawImage(cv.c, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = ink; b.fillRect(0, 0, W, H);
  const r = max(1.1, p * 0.22), n = p > 8 ? 16 : 8; a.globalCompositeOperation = 'destination-over';
  for (let i = 0; i < n; i++) a.drawImage(T.c, 0, 0, W, H, cos(i / n * TAU) * r, sin(i / n * TAU) * r, W, H);
  a.globalCompositeOperation = 'source-over';
  return { c: cv.c, ox, oy };
}
/** inked の結果を (x, y) が足もとになるよう、今の変形の向きに合わせて貼る */
export function stamp(g, img, x, y, alpha = 1) {
  const M = g.getTransform(), X = M.a * x + M.c * y + M.e, Y = M.b * x + M.d * y + M.f;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= alpha; g.drawImage(img.c, round(X) - img.ox, round(Y) - img.oy); g.restore();
}

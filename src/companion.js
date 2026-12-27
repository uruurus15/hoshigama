// companion.js — 仲間の絵。ゴーレム3種(岩の盾・鉄の槌・炉)とホムンクルス3種(癒やし・風・霜)。右(敵の側)を向く。
// act: idle / walk / attack / skill / heal / guard / hurt / down。k は動きの進み 0〜1。素材の道具は敵(foes.js)と共用
import { bz, fill, line, grad, oval, star, glow, inked, stamp, sin, cos, abs, min, max, PI, TAU } from './draw.js';
import { onPaper, D, sh, ink, later, poly, clip, at, leaves, seg, arcs, dots, form, ball, furBall, limb, rock, moss, crack, gem, flame, softLeaf, metalFill, eyes, blush, mouth, GOLD } from './foes.js';

const ease = u => u * u * (3 - 2 * u);
const part = (k, a, b) => max(0, min(1, (k - a) / (b - a)));
const GOLEM = { guard: 1, hammer: 1, furnace: 1 };
const U = 2.4; // 呼ぶ側の scale 1 = 絵の 2.4 単位
const caches = new Map();

export function drawAlly(g, a, x, y, o = {}) {
  const { f = 0, act = 'idle', k = 0, scale = 1 } = o, S = scale * U, M = g.getTransform(), p = Math.hypot(M.a, M.b) * S;
  const down = act === 'down' ? ease(min(1, k * 1.6)) : 0, key = o.key || a.key || a.role; let c = caches.get(key); if (!c) caches.set(key, (c = {}));
  const q = (GOLEM[a.role] ? golemPose : homunPose)(f, act, k, down);
  oval(g, x, y + 0.4 * S, (9.5 + down * 4) * S, 2.4 * S); fill(g, 'rgba(20,14,40,0.3)');
  const sig = a.role + a.color + act + p;
  if (c.sig === sig && (act === 'idle' || act === 'walk') && !c.kept) c.kept = true;
  else { const r = onPaper(p, () => inked(c, p, [36, 40, 15], h => (GOLEM[a.role] ? golem : homun)(h, a, f, act, k, down, q))); c.img = r.img; c.lights = r.lights; c.sig = sig; c.kept = false; }
  const Y = y - q.hop * S; stamp(g, c.img, x, Y);
  const ox = Math.round(M.a * x + M.c * Y + M.e) - c.img.ox, oy = Math.round(M.b * x + M.d * Y + M.f) - c.img.oy;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; for (const [lx, ly, r, col, al] of c.lights) glow(g, ox + lx, oy + ly, r, col, al); g.restore();
  g.save(); g.translate(x, y); g.scale(S, S); effects(g, a, act, k); g.restore();
}

// ---------- 術の光(絵の上に重ねる) ----------
function effects(g, a, act, k) {
  const c = CORE[a.role];
  if (act === 'guard') { g.globalAlpha = sin(min(1, k) * PI) * 0.9; for (const [r, w] of [[0, 1.1], [1.6, 0.4]]) { g.beginPath(); g.ellipse(4, -13, 15 + r, 18 + r, 0, -1.3, 1.3); line(g, w > 1 ? c : '#f4fff8', w); } }
  if (act === 'heal') for (let i = 0; i < 7; i++) { const u = (k * 1.5 + i / 7) % 1; g.globalAlpha = sin(u * PI); star(g, sin(i * 2.4) * 10, -4 - u * 24, 1.4 + i % 3 * 0.5, 0.32, 4); fill(g, i % 2 ? '#b0ffc0' : '#fff6c8'); }
  if (act === 'skill' && k > 0.3) { const u = part(k, 0.3, 1); g.globalAlpha = 1 - u; for (let i = 0; i < 10; i++) { const t = i / 10 * TAU + u * 2, r = u * (15 + i % 3 * 4); star(g, 2 + cos(t) * r, -13 + sin(t) * r * 0.8, 2.2 - i % 2 * 0.8, 0.3, a.role === 'frost' ? 6 : 4, t); fill(g, i % 2 ? '#fffdf0' : c); } }
  g.globalAlpha = 1;
}
const CORE = { guard: '#7ff0b8', hammer: '#7cc8ff', furnace: '#ffae3c', nurse: '#ff7fa4', wind: '#62dc92', frost: '#74ccff' };

// ---------- ゴーレム ----------
// 腕の角度: 0 = 下げる、負 = 前(右)へ上げる
function golemPose(f, act, k, down) {
  const q = { hop: 0, lean: 0, F: -0.22, B: 0.2, st: 0, br: sin(f * 0.05) * 0.4 };
  if (act === 'attack') { const w = ease(part(k, 0, 0.4)), s = ease(part(k, 0.45, 0.66)), r = ease(part(k, 0.76, 1)); q.F += -2.5 * w + 1.35 * s + 1.15 * r; q.B += 0.5 * w - 0.5 * r; q.lean = -0.14 * w + 0.34 * s - 0.2 * r; }
  else if (act === 'skill') { const u = ease(part(k, 0, 0.42)), s = ease(part(k, 0.5, 0.66)), r = ease(part(k, 0.76, 1)); q.F += -2.6 * u + 1.8 * s + 0.8 * r; q.B += 2.6 * u - 2 * s - 0.6 * r; q.hop = sin(part(k, 0.2, 0.62) * PI) * 7.5; q.lean = -0.08 * u + 0.22 * s - 0.14 * r; }
  else if (act === 'guard') { const u = ease(min(1, k * 2.5)); q.F -= 0.75 * u; q.B -= 0.7 * u; q.lean = -0.07 * u; }
  else if (act === 'hurt') { const u = sin(k * PI); q.lean = -0.26 * u; q.F -= 0.8 * u; q.B += 0.7 * u; }
  else if (act === 'walk') { q.st = sin(f * 0.24); q.F += q.st * 0.35; q.B += q.st * 0.35; q.hop = abs(q.st) * 0.5; q.lean = q.st * 0.03; }
  else { q.F += sin(f * 0.05) * 0.04; q.B -= sin(f * 0.05) * 0.04; }
  q.F -= down * 0.35; q.B += down * 0.4; q.lean -= down * 0.1; return q;
}
const rivets = (a, L) => { dots(a, '#3b2c4a', L.map(([x, y]) => [x, y, 0.5])); dots(a, '#ffe9ae', L.map(([x, y]) => [x - 0.08, y - 0.1, 0.32])); };
/** 鉄の板(角の丸い四角) */
function plate(a, x, y, w, h, c, r = 1.4, tex) { const P = () => { a.beginPath(); a.roundRect(x - w / 2, y - h / 2, w, h, r); }; form(a, P, c, x, y, max(w, h) * 0.6, { d: 0.7, tex: () => { a.fillStyle = metalFill(a, x - w / 2, y - h / 2, x + w / 2, y + h / 2, c); a.globalAlpha = 0.6; a.fillRect(x - w, y - h, w * 2, h * 2); a.globalAlpha = 1; tex?.(); } }); }

function golem(a, al, f, act, k, down, q) {
  const role = al.role, c = al.color, C = CORE[role], stone = role === 'guard', off = down > 0.4, hot = act === 'skill' ? sin(k * PI) : 0;
  const lump = (x, y, w, h, col, s) => (stone ? rock(a, x, y, w, h, col, s) : plate(a, x, y, w * 1.9, h * 1.9, col, role === 'furnace' ? 2.2 : 1.5));
  const back = sh(c, -0.2), by = down * 4.2 + q.br * 0.4;
  // 関節は魔法の光でつながる
  const joint = (x, y) => { ball(a, x, y, 1.7, 1.7, off ? '#5a5468' : sh(C, -0.15), { lw: 0.3 }); if (!off) later(a, x, y, 3, C, 0.3); };
  const arm = (x, y, r, col, near) => at(a, x, y, r, () => {
    joint(0, 0.4); joint(0, 5.4); lump(0, 2.8, 3.2, 3, col, near ? 0.4 : 1.3); lump(0, 8.2, 3.7, 3.4, col, near ? 2 : 0.8);
    if (D) seg(a, ink(col), 0.28, [-1.3, 9, -1.3, 10.9], [0.2, 9.2, 0.2, 11.2], [1.6, 9, 1.6, 10.8]);
    if (!near) return;
    if (stone) shield(a, C, c, off);
    else if (role === 'hammer') hammer(a, C, f, off);
    else for (const u of [-2, 0, 2]) { poly(a, [u - 0.8, 11, u + 0.8, 11, u, 13.2]); fill(a, metalFill(a, u, 11, u + 1, 13, '#d8d2e0')); line(a, ink('#8a8498'), 0.28); }
  });
  a.rotate(q.lean);
  // 足は地面に残し、胴だけ沈む
  for (const s of [-1, 1]) { const up = max(0, s * q.st) * 1.8, x = s * (4.2 + down * 2.4); lump(x, -2.6 - up, 3.5, 2.7, s < 0 ? back : c, s + 2); if (role === 'hammer') { plate(a, x + 0.5, -1.3 - up, 7.2, 2.2, sh(c, -0.3), 0.9); rivets(a, [[x - 1.8, -1.3 - up], [x + 2.6, -1.3 - up]]); } joint(x * 0.9, -5.2 + by * 0.6 - up * 0.5); }
  a.translate(0, by); arm(-7.8, -15.6, q.B, back, false);
  if (role === 'furnace') chimney(a, c, f, off);
  // 胴
  if (stone) {
    rock(a, 0, -11.8, 8.4, 7, c, 0.6, { n: 9, tex: () => { crack(a, sh(c, -0.5), 0.34, [-7, -14, -5, -12.4, -5.6, -10.6, -3.8, -8.6]); crack(a, sh(c, -0.5), 0.3, [6.8, -9, 5, -8.4, 4.4, -6.6]); if (D && !off) { arcs(a, C, 0.36, [-3.4, -12, -5, -14, -6, -16.6], [3.4, -12, 5, -14, 6.2, -16.4]); arcs(a, C, 0.36, [0, -8.4, 0.6, -6.6, 0, -5]); } } });
    moss(a, -5, -17.4, 3.6, 1.5, -0.25); moss(a, 5.4, -17.2, 3.2, 1.4, 0.3, '#93bd5e');
    softLeaf(a, 5.4, -18.4, 3, 1.1, -0.8, '#8fcf5c'); softLeaf(a, 5, -18.4, 2.6, 1, -2.2, '#76b84e');
  } else {
    plate(a, 0, -11.8, 16, 13.4, c, 3.4, () => { if (role === 'hammer') { a.fillStyle = sh(c, -0.32); a.fillRect(-9, -7.6, 18, 2); seg(a, sh(c, 0.6), 0.3, [-9, -7.7, 9, -7.7]); } else for (let r = 0; r < 5; r++) seg(a, sh(c, -0.45), 0.3, [-9, -17 + r * 2.7, 9, -17 + r * 2.7], ...[-6, -2, 2, 6].map(u => [u + (r % 2) * 2, -17 + r * 2.7, u + (r % 2) * 2, -14.3 + r * 2.7])); });
    if (role === 'hammer') { rivets(a, [[-6.2, -16.6], [6.2, -16.6], [-6.2, -6.6], [-2, -6.6], [2, -6.6], [6.2, -6.6]]); for (const s of [-1, 1]) { ball(a, s * 7.6, -17, 3.8, 2.8, sh(c, -0.12)); arcs(a, GOLD, 0.6, [s * 7.6 - 3.3, -16, s * 7.6, -14.8, s * 7.6 + 3.3, -16]); } }
  }
  if (role === 'furnace') oven(a, C, f, hot, off);
  else {
    ball(a, 0, -11.6, 3.6, 3.6, sh(c, -0.45), { lw: 0.4 }); oval(a, 0, -11.6, 3.3, 3.3); line(a, GOLD, 0.6);
    gem(a, 0, -11.6, 1.7, 2.6, off ? '#6a6478' : C); if (!off) later(a, 0, -11.6, 6 + hot * 5 + q.br, C, 0.6);
  }
  // 頭
  at(a, 0.6 + down * 1.2, -20.4 + q.br * 0.5 + down * 1, down * 0.22, () => head(a, role, c, C, f, act, k, off));
  arm(7.8, -15.6, q.F - (role === 'hammer' && act !== 'attack' && act !== 'skill' ? 0.5 * (1 - down) : 0), c, true);
}
function head(a, role, c, C, f, act, k, off) {
  const shut = off || (act === 'hurt' && k < 0.6), blink = f % 190 < 6;
  if (role === 'guard') rock(a, 0, 0, 5.6, 4.4, sh(c, 0.12), 1.1); else plate(a, 0, 0, 11, 8.2, sh(c, 0.1), 2.6);
  if (role === 'hammer') { for (const s of [-1, 1]) limb(a, [s * 4, -2.6, s * 8.4, -3, s * 7.4, -8.6], 2.6, 0.4, '#efe4cc', { rings: 5 }); poly(a, [-1.4, -4.8, 1.4, -4.8, 1.9, 1, 0.4, 3, -1.1, 1]); fill(a, metalFill(a, -2, -5, 2, 3, GOLD)); line(a, ink(GOLD), 0.32); }
  // 目の溝
  for (const s of role === 'hammer' ? [-1, 1] : [0]) { a.beginPath(); if (s) a.roundRect(s < 0 ? -4.4 : 2, -1.3, 2.6, 2.8, 1); else a.roundRect(-3.5, -1.5, 8, 3, 1.5); fill(a, '#1a1026'); line(a, sh(c, -0.5), 0.35); }
  if (!shut) for (const x of role === 'hammer' ? [-3, 3.4] : [-1.4, 2.8]) { const h = blink ? 0.2 : 1.05; oval(a, x, 0, 0.95, h); fill(a, C); if (!blink) { oval(a, x - 0.2, -0.3, 0.4, 0.45); fill(a, '#ffffff'); later(a, x, 0, 2.6, C, 0.6); } }
  if (role === 'guard') { moss(a, 0, -3.6, 5.4, 1.9, 0); at(a, -2.4, -5.6, sin(f * 0.04) * 0.1, () => { seg(a, '#5f9440', 0.45, [0, 1.4, 0, -1]); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU - PI / 2; oval(a, cos(t) * 1.05, -1.8 + sin(t) * 1.05, 0.8, 0.8); fill(a, '#fff3f8'); line(a, '#b98aa6', 0.2); } oval(a, 0, -1.8, 0.65); fill(a, '#ffd35c'); }); if (D) arcs(a, sh(c, -0.5), 0.34, [-1, 2.7, 0.6, 3.4, 2.4, 2.6]); }
  if (role === 'furnace') { plate(a, 0, -4.4, 9, 2.4, '#5d5468', 1); rivets(a, [[-3, -4.4], [0, -4.4], [3, -4.4]]); seg(a, '#3a2030', 0.4, [-1.6, 2.6, -1.6, 3.5], [0, 2.6, 0, 3.5], [1.6, 2.6, 1.6, 3.5]); }
}
function shield(a, C, c, off) {
  at(a, 1, 8.2, 0.15, () => {
    const P = () => bz(a, [0, -7, 3, -6.6, 5.2, -5.6, 5.4, -4, 5.8, 1.5, 3.6, 5.6, 0, 7.6, -3.6, 5.6, -5.8, 1.5, -5.4, -4, -5.2, -5.6, -3, -6.6, 0, -7]);
    form(a, P, sh(c, 0.14), 0, 0, 7, { tex: () => { at(a, 0, 0, 0, () => { P(); line(a, sh(c, -0.35), 1.6); }, 0.86); crack(a, sh(c, -0.45), 0.3, [3.8, -5, 2.6, -3.4, 3.4, -2]); } }); P(); line(a, GOLD, 0.5);
    for (let i = 0; i < 4; i++) at(a, 0, 0, i * PI / 2, () => gem(a, 0, -2.4, 0.8, 1.6, off ? '#6a6478' : C)); ball(a, 0, 0, 1.1, 1.1, GOLD); if (!off) later(a, 0, 0, 5, C, 0.45);
    moss(a, -2.6, -5.6, 2.4, 1, -0.2);
  });
}
function hammer(a, C, f, off) {
  limb(a, [0, 4.6, 0, 9, 0, 13], 1.5, 1.5, '#8a5a3a', { rings: 6 });
  plate(a, 0, 15, 12.6, 7.4, '#7c86a8', 1.4); for (const s of [-1, 1]) { plate(a, s * 6, 15, 2.2, 8.6, '#aab4d0', 0.8); }
  a.beginPath(); a.rect(-3.4, 11.4, 1.1, 7.2); a.rect(2.3, 11.4, 1.1, 7.2); fill(a, metalFill(a, -3, 11, 3, 18, GOLD)); line(a, ink(GOLD), 0.24);
  star(a, 0, 15, 1.9, 0.42, 4); fill(a, off ? '#6a6478' : C); line(a, ink(C), 0.28); if (!off) later(a, 0, 15, 4.6, C, 0.6);
}
function oven(a, C, f, hot, off) {
  const P = () => { a.beginPath(); a.moveTo(-5.2, -6.4); a.lineTo(-5.2, -11.6); a.bezierCurveTo(-5, -16.8, 5, -16.8, 5.2, -11.6); a.lineTo(5.2, -6.4); a.closePath(); };
  P(); line(a, '#4a4256', 2.2); P(); line(a, '#8f86a2', 1.1); P(); fill(a, grad(a, 0, -16, 0, -6, 0, '#2a0e14', 1, off ? '#3a2028' : '#a8301c'));
  if (!off) { clip(a, P, () => { for (const [x, w, h] of [[-2.8, 1.8, 5], [2.8, 1.8, 5.4], [0, 2.4, 7.4]]) flame(a, x, -6.2, w, h + hot * 3, f, '#f0622c', '#ffae3c', '#fff0a0'); }); later(a, 0, -10, 9 + hot * 9 + sin(f * 0.13), C, 0.55); }
  seg(a, '#3b3448', 0.7, [-2.6, -15, -2.6, -6.4], [0, -15.6, 0, -6.4], [2.6, -15, 2.6, -6.4]); if (D) seg(a, '#a59cba', 0.2, [-2.8, -14.8, -2.8, -6.6], [-0.2, -15.4, -0.2, -6.6], [2.4, -14.8, 2.4, -6.6]);
}
function chimney(a, c, f, off) {
  plate(a, -5, -21.4, 4, 8, '#6a6078', 0.8); plate(a, -5, -25.4, 5.2, 1.9, '#8f86a2', 0.7);
  if (!off) for (let i = 0; i < 3; i++) { const u = (f * 0.008 + i / 3) % 1; ball(a, -5 - u * 3 + sin(f * 0.04 + i * 2) * 0.6, -27.4 - u * 7, 1 + sin(u * PI) * 1.3, 1 + sin(u * PI) * 1.2, '#d9d2e2', { lw: 0.24 }); }
}

// ---------- ホムンクルス ----------
function homunPose(f, act, k, down) {
  const q = { hop: 0.6 + sin(f * 0.07) * 0.5, lean: 0, F: -0.55, B: 0.45, spin: 0, leg: 0, T: -1.9 };
  if (act === 'attack') { const w = ease(part(k, 0, 0.38)), s = ease(part(k, 0.4, 0.6)), r = ease(part(k, 0.75, 1)); q.lean = -0.2 * w + 0.46 * s - 0.26 * r; q.F += -2.2 * w + 1.5 * s + 0.7 * r; q.B += 0.9 * w - 0.9 * r; q.hop += sin(part(k, 0.22, 0.75) * PI) * 6; q.leg = 1.6 * s * (1 - r); q.T += 1.9 * w + 0.2 * s - 2.1 * r; }
  else if (act === 'skill') { q.spin = ease(part(k, 0.1, 0.7)) * TAU; q.hop += sin(part(k, 0, 0.85) * PI) * 11; const u = sin(part(k, 0, 1) * PI); q.F -= 1.8 * u; q.B += 1.8 * u; q.T += 1.4 * u; }
  else if (act === 'heal') { const u = ease(min(1, k * 2)) - ease(part(k, 0.8, 1)); q.F -= 1.7 * u; q.B += 1.7 * u; q.T += 1.4 * u; q.hop += sin(k * PI) * 2.6; }
  else if (act === 'hurt') { const u = sin(k * PI); q.lean = -0.36 * u; q.F -= 1.3 * u; q.B += 1.3 * u; }
  else if (act === 'walk') { q.leg = sin(f * 0.3) * 2; q.F += q.leg * 0.2; q.B += q.leg * 0.2; q.hop = abs(sin(f * 0.3)) * 1.5; }
  else q.F += sin(f * 0.07) * 0.08;
  q.hop *= 1 - down; q.lean -= down * 1.35; return q;
}
const LOOK = { nurse: { hair: '#c0708c', eye: '#e0568a' }, wind: { hair: '#5fae78', eye: '#3aa860' }, frost: { hair: '#a4c4ee', eye: '#4a86e0' } };
const SKIN = '#ffe4d0';
function homun(a, al, f, act, k, down, q) {
  const role = al.role, c = al.color, C = CORE[role], { hair, eye } = LOOK[role], sw = sin(f * 0.07), cs = cos(q.spin), trim = role === 'nurse' ? '#fff6ee' : role === 'wind' ? '#fff0c4' : '#f4faff';
  a.translate(down * -2, down * -4); a.rotate(q.lean); a.scale(abs(cs) < 0.12 ? 0.12 : cs, 1);
  // 後ろ髪
  if (role === 'frost') { const P = () => bz(a, [-6.6, -21, -10, -14, -10 + sw * 0.5, -9, -8.4 + sw, -6, -6.4, -8, -5, -7, -4 + sw * 0.5, -5.4, -1, -8, 3, -8, 5.4 + sw * 0.4, -6.4, 8, -10, 8.4, -15, 7, -21]); form(a, P, hair, 0, -14, 9); arcs(a, sh(hair, -0.3), 0.3, [-7, -16, -8.2, -11, -7.4, -8], [6, -16, 7, -11, 5.6, -8.4]); }
  if (role === 'wind') limb(a, [-5, -22, -13, -23 + sw, -11 - sw, -14, -15, -12 + sw * 1.5], 3.8, 0.3, hair, { rings: 0 });
  if (role === 'nurse') for (const s of [-1, 1]) ball(a, s * 7.6, -16.4, 2.6, 3.4, hair, { r: s * -0.2 });
  // 風の子の肩布は体の後ろでなびく
  if (role === 'wind') { const P = () => bz(a, [-3, -12.6, -9, -11, -13, -8 + sw, -15, -5 + sw * 1.6, -11, -5, -9, -3.4 + sw, -8, -2.6, -5, -4, -3, -6, -2, -8]); form(a, P, sh(c, -0.18), -8, -7, 7, { tex: () => arcs(a, sh(c, 0.4), 0.3, [-3, -11, -9, -9, -13.4, -5.4]) }); }
  const arm = (x, r, near) => at(a, x, -11.6, r, () => {
    form(a, () => bz(a, [-1.3, -0.4, -1.9, 2, -2.1, 3.4, -2, 4.6, -1, 5.2, 1, 5.2, 2, 4.6, 2.1, 3.4, 1.9, 2, 1.3, -0.4]), near ? c : sh(c, -0.2), 0, 2.4, 3); ball(a, 0, 6.2, 1.3, 1.3, SKIN, { lw: 0.32 });
    if (role === 'frost') furBall(a, 0, 4.9, 2.1, 0.9, trim, { n: 9, out: 0.4, lw: 0.28, lines: 0 }); else { a.beginPath(); a.roundRect(-2.1, 4.2, 4.2, 1.1, 0.5); fill(a, trim); line(a, ink(c), 0.26); }
    if (near && !down) tool(a, role, C, f, q.T);
  });
  arm(-3.6, q.B, false);
  for (const s of [-1, 1]) { const u = q.leg * s, y = -max(0, u) * 0.7; limb(a, [s * 1.9, -5, s * 1.9 + u * 0.4, -3 + y, s * 1.9 + u * 0.6, -2 + y], 1.7, 1.6, '#fff0e6'); const x = s * 1.9 + u * 0.6; form(a, () => bz(a, [x - 1.5, y - 2.6, x - 1.5, y - 1, x - 1.7, y, x - 1.4, y, x, y + 0.2, x + 2, y + 0.2, x + 2.3, y - 0.3, x + 2.3, y - 1.3, x + 1.4, y - 1.6, x + 1.4, y - 2.6]), '#7a4a4e', x, y - 1.2, 2.4); seg(a, trim, 0.5, [x - 1.4, y - 2.5, x + 1.3, y - 2.5]); }
  // 服: すその波とひだ
  const dress = (y1, w, col, o) => { const P = () => { a.beginPath(); a.moveTo(-2.8, -12.8); a.bezierCurveTo(-4, -9, -w - 0.6, y1 - 2, -w, y1); for (let i = 0; i < 5; i++) { const u = -w + (i + 0.5) / 5 * w * 2, v = -w + (i + 1) / 5 * w * 2; a.quadraticCurveTo(u, y1 + 1.5 + sin(f * 0.07 + i) * 0.25, v, y1); } a.bezierCurveTo(w + 0.6, y1 - 2, 4, -9, 2.8, -12.8); a.closePath(); }; form(a, P, col, 0, -8, 6.6, { tex: () => { o?.(); if (D) arcs(a, sh(col, -0.25), 0.26, [-2.4, -9, -3.4, -6, -4.4, y1], [2.4, -9, 3.4, -6, 4.4, y1], [0, -8, 0.2, -6, 0, y1]); } }); };
  dress(-3.2, 6.8, trim); dress(-4.3, 6.5, c, () => { arcs(a, trim, 0.45, [-7, -5.4, 0, -3.8, 7, -5.4]); if (role === 'frost' && D) for (const x of [-4, 0, 4]) { star(a, x, -6.4, 0.85, 0.25, 6); fill(a, '#fff'); } });
  if (role === 'nurse') { const P = () => bz(a, [-2.2, -12, -3, -9, -4.2, -7, -4, -5, -2, -4, 2, -4, 4, -5, 4.2, -7, 3, -9, 2.2, -12]); form(a, P, '#fffaf4', 0, -8, 5); bz(a, [0, -5.6, -3, -7.6, -1.4, -9.4, 0, -8, 1.4, -9.4, 3, -7.6, 0, -5.6]); fill(a, '#ff6f96'); line(a, ink('#ff6f96'), 0.26); }
  seg(a, role === 'wind' ? '#8a5a3a' : sh(c, -0.4), 0.9, [-3.6, -9.6, 3.6, -9.6]); if (role === 'wind') { ball(a, 0, -9.6, 0.9, 0.9, GOLD, { lw: 0.26 }); ball(a, 3.4, -8.4, 1.4, 1.5, '#a06a44', { lw: 0.3 }); }
  // えりとブローチ
  if (role === 'frost') furBall(a, 0, -12.2, 4.4, 1.5, trim, { n: 16, out: 0.5, lines: 0, lw: 0.3 }); else for (const s of [-1, 1]) { bz(a, [0, -12.8, s * 2, -13.4, s * 3.8, -12.8, s * 4, -11.6, s * 2.6, -10.4, s * 1, -10.6, 0, -12]); fill(a, trim); line(a, ink(c), 0.28); }
  for (const s of [-1, 1]) { poly(a, [0, -11.6, s * 2.4, -12.8, s * 2.2, -10.4]); fill(a, C); line(a, ink(C), 0.28); } ball(a, 0, -11.6, 0.8, 0.8, GOLD, { lw: 0.26 });
  // 頭
  ball(a, -0.2, -19, 7.6, 7, hair); ball(a, 0.5, -18.2, 6.3, 5.8, SKIN, { hi: 0.55, lw: 0.34 }); oval(a, 0.5, -18.2, 6.05, 5.55); fill(a, grad(a, 0, -23, 0, -12.6, 0, '#f3bfae', 0.4, SKIN, 0.8, '#fff0e2', 1, '#ffd2c0'));
  const s = { hurt: act === 'hurt' && k < 0.6, blink: down > 0.4 || (act === 'heal' && k > 0.2 && k < 0.8) || (f + 60) % 170 < 7 };
  eyes(a, 1, -17.6, 2.8, 1.4, s, { iris: eye }); blush(a, 1, -15.2, 3.9, 1);
  mouth(a, 1, -14.8, 0.95, act === 'attack' || act === 'skill' || s.hurt ? 0.9 : 0, { lw: 0.32 }); if (D) arcs(a, '#d89a88', 0.22, [0.9, -16.1, 1.2, -15.9, 1.4, -16.1]);
  if (D) leaves(a, sh(hair, -0.45), 0.2, [[-3, -20.2, -1.8, -20.9, -0.6, -20.3], [2.6, -20.3, 3.8, -20.9, 5, -20.2]]);
  // 前髪とつや
  form(a, () => bz(a, [-7, -16.8, -8.6, -22, -5, -26.4, 0.4, -26.2, 6, -26, 8.6, -22, 7.4, -16.6, 6.6, -18, 6.4, -19.4, 6, -20.8, 5, -19.4, 4, -19, 3.2, -18.9, 3.4, -20, 3, -21, 2.4, -21.8, 1.4, -20, 0, -19.2, -1, -19, -0.8, -20, -1, -21, -1.4, -21.8, -2.6, -20, -4, -19, -5, -18.6, -5.4, -18, -6, -17, -7, -16.8]), hair, 0, -22, 8, { tex: () => { arcs(a, sh(hair, 0.6), 0.7, [-5, -22.4, 0, -24.6, 5.4, -22.2]); if (D) arcs(a, sh(hair, -0.3), 0.24, [-3, -25, -4.6, -22, -4.6, -19.6], [1, -25.6, 1.2, -23, 0.4, -20], [4, -25, 5.4, -23, 5.4, -20.6]); } });
  if (role === 'wind') at(a, -5, -21.6, -2.2 + sw * 0.08, () => { softLeaf(a, 0, 0, 5, 1.6, 0, '#fff4cc'); softLeaf(a, 0, 0, 4, 1.3, 0.6, '#8fe0a0'); });
  if (role === 'frost') { star(a, 5.4, -21.4, 1.7, 0.3, 6); fill(a, '#eafcff'); line(a, '#3f6fb0', 0.28); later(a, 5.4, -21.4, 3, C, 0.4); }
  if (role === 'nurse') for (const q of [-1, 1]) { poly(a, [-5.4, -21.4, -5.4 + q * 2.4, -23, -5.4 + q * 2.2, -20]); fill(a, '#fff4f6'); line(a, ink('#ff7fa4'), 0.28); }
  flask(a, role, C, f, down);
  arm(3.6, q.F, true);
}
/** 頭にのせた硝子のびん。命の水が入っている */
function flask(a, role, C, f, down) {
  at(a, 0, -25.6, sin(f * 0.07 + 1) * 0.05 - 0.06, () => {
    const P = () => bz(a, [-1.2, -6, -1.2, -4.6, -3.8, -4, -3.8, -1.4, -3.8, 1.2, 3.8, 1.2, 3.8, -1.4, 3.8, -4, 1.2, -4.6, 1.2, -6]), t = sin(f * 0.09) * 0.35;
    P(); fill(a, grad(a, -3, -6, 3, 1, 0, '#f4fdff', 1, '#bfdcf0'));
    clip(a, P, () => { a.beginPath(); a.moveTo(-5, -2.6 + t); a.quadraticCurveTo(0, -3 - t, 5, -2.6 - t); a.lineTo(5, 3); a.lineTo(-5, 3); a.closePath(); fill(a, grad(a, 0, -3, 0, 1, 0, sh(C, 0.4), 1, C)); dots(a, '#ffffff', [[-1.8, -0.6 - (f * 0.02) % 1.6, 0.28], [2, 0 - (f * 0.03) % 2, 0.22]]); star(a, 0, -1.5, 1.4, 0.42, role === 'frost' ? 6 : 4, role === 'wind' ? f * 0.05 : -PI / 2); fill(a, '#fffbe0'); });
    arcs(a, '#ffffff', 0.45, [-2.8, -2.8, -2.5, -3.6, -1.6, -4]); P(); line(a, '#3f5f86', 0.4); a.beginPath(); a.roundRect(-1.7, -7.8, 3.4, 2.1, 0.6); fill(a, grad(a, -1.7, 0, 1.7, 0, 0, '#c89060', 1, '#8a5836')); line(a, '#4a2a1c', 0.34);
    if (!down) later(a, 0, -1.5, 4.6, C, 0.22);
  });
}
/** 手に持つ道具: 癒やしの小びん、風車、氷の杖 */
function tool(a, role, C, f, T) {
  at(a, 0, 6.4, role === 'nurse' ? 0.55 : T, () => {
    if (role === 'nurse') { at(a, 0, 1.6, PI, () => { ball(a, 0, -0.4, 2.1, 2.1, '#eafcff', { lw: 0.34 }); clip(a, () => oval(a, 0, -0.4, 1.8, 1.8), () => { a.fillStyle = '#7fe0a0'; a.fillRect(-3, -0.7, 6, 4); }); a.beginPath(); a.rect(-0.7, -3.4, 1.4, 1.5); fill(a, '#b07a4c'); line(a, '#4a2a1c', 0.28); }); later(a, 0, 1.8, 3.6, '#8affb0', 0.5); return; }
    limb(a, [0, -2.4, 0, 2, 0, 5.4], 0.9, 0.9, role === 'wind' ? '#a8703f' : '#dcecff');
    if (role === 'wind') { for (let i = 0; i < 4; i++) at(a, 0, 6, f * 0.09 + i * PI / 2, () => { bz(a, [0, 0, 0.4, -2, 1.6, -3.6, 3.6, -3.8, 3, -2, 1.8, -0.6, 0, 0]); fill(a, i % 2 ? '#fff4cc' : C); line(a, ink('#3f9a60'), 0.3); }); ball(a, 0, 6, 0.8, 0.8, GOLD, { lw: 0.26 }); }
    else { gem(a, -1.2, 6, 0.8, 1.8, '#bfe8ff', 0.7); gem(a, 1.2, 6, 0.8, 1.8, '#bfe8ff', -0.7); gem(a, 0, 7, 1.3, 2.8, C); later(a, 0, 7, 4.6, C, 0.55); }
  });
}

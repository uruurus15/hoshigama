// scene.js — 戦闘の背景。地方ごとに遠景・中景・足もと・舞うものを描く。
import { fill, line, grad, oval, star, glow, clear0, sin, cos, abs, PI, TAU } from './draw.js';
import { drawMeadow } from './meadow.js';

const P = {
  meadow: { sky: ['#8fd0ff', '#fff2d0'], far: '#a8cfd8', mid: '#7fb86a', ground: '#93c862', edge: '#6fa84a', prop: 'tree', leaf: '#4d9a4c', air: '#fff6b0' },
  hill: { sky: ['#7ec4f8', '#fdebc0'], far: '#b0cbd0', mid: '#98b85a', ground: '#b0cc68', edge: '#88a84a', prop: 'mill', leaf: '#5f9f42', air: '#fff6b0' },
  forest: { sky: ['#2f6a70', '#a8d8b0'], far: '#3f7a70', mid: '#245a48', ground: '#4e8c66', edge: '#356a50', prop: 'trunk', leaf: '#1f5c4c', air: '#d8ffb0' },
  lake: { sky: ['#78b8f0', '#e8f6ff'], far: '#8fb8d0', mid: '#4a9ad0', ground: '#d8d09a', edge: '#b0a870', prop: 'reed', leaf: '#4f8f50', air: '#ffffff' },
  mine: { sky: ['#171022', '#4a3a4a'], far: '#2e2234', mid: '#453648', ground: '#7a665e', edge: '#55463f', prop: 'crystal', leaf: '#7fd0ea', air: '#ffe0c0' },
  desert: { sky: ['#f0b878', '#fff0c8'], far: '#d8a868', mid: '#e0b870', ground: '#ecd08a', edge: '#c8a058', prop: 'ruin', leaf: '#6f9a4a', air: '#fff0c0' },
  glass: { sky: ['#a8b8f8', '#e8fff8'], far: '#b0d0e8', mid: '#88c8c8', ground: '#b4e0d8', edge: '#88bab6', prop: 'crystal', leaf: '#c0a8f8', air: '#ffffff' },
  snow: { sky: ['#8098c0', '#e8f0f8'], far: '#a8b8d0', mid: '#d0dcea', ground: '#f4f9fd', edge: '#c0d0e0', prop: 'pine', leaf: '#3f6f68', air: '#ffffff' },
  volcano: { sky: ['#2a1020', '#c8502a'], far: '#4a2430', mid: '#32202a', ground: '#66504e', edge: '#453238', prop: 'dead', leaf: '#241a1c', air: '#ffb050' },
  tower: { sky: ['#0c0a2a', '#4a3a80'], far: '#1c1a48', mid: '#2c2a60', ground: '#59599c', edge: '#3b3b72', prop: 'column', leaf: '#9a96d0', air: '#d8d0ff' },
};

export function drawScene(g, theme, f, W, H) {
  if (theme === 'meadow') return drawMeadow(g, f, W, H);
  const p = P[theme] || P.meadow;
  g.fillStyle = grad(g, 0, 0, 0, 360, 0, p.sky[0], 1, p.sky[1]); g.fillRect(0, 0, W, H);
  const night = theme === 'tower' || theme === 'volcano' || theme === 'mine';
  if (theme === 'tower') for (let i = 0; i < 90; i++) { star(g, (i * 173) % W, (i * 97) % 300, 1 + (sin(f * 0.04 + i) + 1), 0.4, 4); fill(g, '#fff6c8'); }
  if (theme === 'tower') { glow(g, 760, 90, 90, '#fff0c0', 0.8); oval(g, 760, 90, 34); fill(g, '#fff6d8'); }
  if (!night) for (let i = 0; i < 5; i++) { const x = ((i * 260 + f * (0.12 + i * 0.02)) % (W + 240)) - 120, y = 60 + (i * 47) % 130; g.globalAlpha = 0.8; for (const [dx, dy, r] of [[0, 0, 26], [28, 6, 20], [-28, 8, 18], [10, -12, 20]]) { oval(g, x + dx, y + dy, r * 1.3, r * 0.75); fill(g, '#ffffff'); } g.globalAlpha = 1; }
  // 遠い山・丘
  const ridge = (y, amp, step, col, sharp) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + step; x += step) { const h = y - abs(sin(x * 0.0071 + y)) * amp - abs(sin(x * 0.019 + amp)) * amp * 0.4; if (sharp) g.lineTo(x, h); else g.quadraticCurveTo(x - step / 2, h - 8, x, h); } g.lineTo(W, H); fill(g, col); };
  const rocky = theme === 'mine' || theme === 'volcano' || theme === 'snow';
  ridge(320, rocky ? 150 : 90, rocky ? 70 : 40, p.far, rocky);
  if (theme === 'volcano') { glow(g, 480, 160, 150, '#ff7a2a', 0.7); for (let i = 0; i < 6; i++) { const k = (f * 0.004 + i / 6) % 1; oval(g, 480 + sin(i * 3 + k * 4) * 40, 170 - k * 150, 14 + k * 40); fill(g, `rgba(60,30,40,${0.5 * (1 - k)})`); } }
  if (theme === 'mine') for (let i = 0; i < 14; i++) { const x = i * 74 + 10, h = 40 + (i * 37) % 70; g.beginPath(); g.moveTo(x - 26, 0); g.lineTo(x, h); g.lineTo(x + 30, 0); g.closePath(); fill(g, '#221a2c'); }
  ridge(348, rocky ? 70 : 46, 44, p.mid, rocky);
  if (theme === 'lake') for (let i = 0; i < 26; i++) { const y = 306 + (i * 17) % 60, x = (i * 151 + f * 0.3) % W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + (i % 3) * 14, y); line(g, 'rgba(255,255,255,0.55)', 2); }
  // 中景の置き物
  for (const [x, s] of p.prop === 'mill' ? [[64, 1.15], [520, 0.55], [900, 1.25]] : [[30, 1.25], [118, 0.85], [400, 0.6], [520, 0.7], [842, 0.9], [934, 1.3]]) prop(g, p, x, 366 + s * 12, s, f);
  // 足もと
  g.beginPath(); g.moveTo(0, 372); g.quadraticCurveTo(260, 352, 500, 368); g.quadraticCurveTo(760, 386, W, 362); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); fill(g, grad(g, 0, 360, 0, H, 0, p.ground, 1, p.edge)); line(g, 'rgba(255,255,255,0.35)', 3);
  for (let i = 0; i < 70; i++) { const x = (i * 139 + 23) % W, y = 385 + (i * 71) % 190, s = 0.5 + (y - 380) / 220; if (i % 3) { g.beginPath(); g.moveTo(x - 4 * s, y); g.lineTo(x - 6 * s, y - 9 * s); g.moveTo(x, y); g.lineTo(x + s, y - 12 * s); g.moveTo(x + 4 * s, y); g.lineTo(x + 7 * s, y - 8 * s); line(g, p.edge, 2 * s); } else { oval(g, x, y, 7 * s, 3 * s); fill(g, 'rgba(20,14,40,0.16)'); } }
  // 足もとの重なり: 土の濃淡、草むら、花、小石
  for (let i = 0; i < 26; i++) { const x = (i * 211 + 40) % W, y = 392 + (i * 97) % 170; oval(g, x, y, 34 + (i % 4) * 16, 7 + (i % 3) * 3); fill(g, i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(20,30,20,0.09)'); }
  for (let i = 0; i < 15; i++) {
    const x = (i * 173 + 90) % W, y = 384 + (i * 41) % 34, s = 0.7 + (i % 3) * 0.2, sw = sin(f * 0.03 + i) * 2;
    oval(g, x, y + 2, 20 * s, 5 * s); fill(g, 'rgba(10,8,30,0.2)');
    for (const [dx, dy, r] of [[-10, -5, 9], [10, -5, 9], [0, -11, 12]]) { oval(g, x + (dx + sw * 0.5) * s, y + dy * s, r * s); fill(g, p.edge); line(g, 'rgba(10,20,30,0.28)', 1.4); }
    if (i % 2) for (const [dx, dy] of [[-8, -8], [7, -13], [11, -3]]) { star(g, x + dx * s + sw, y + dy * s, 4.2 * s, 0.55, 5); fill(g, p.air); }
  }
  for (const x of [230, 680]) { oval(g, x, 430, 120, 26); fill(g, 'rgba(255,255,255,0.1)'); }
  for (let i = 0; i < 26; i++) { const x = (i * 197 + f * (theme === 'desert' ? 2.6 : 0.3)) % W, y = theme === 'snow' ? (i * 71 + f * 1.1) % H : theme === 'volcano' ? H - ((i * 71 + f * 0.9) % H) : 80 + ((i * 83 + sin(f * 0.02 + i) * 30) % 440); g.globalAlpha = 0.35 + sin(f * 0.06 + i) * 0.25; oval(g, x + sin(f * 0.01 + i) * 16, y, 2.4); fill(g, p.air); g.globalAlpha = 1; }
  // 差しこむ光
  g.save(); for (let i = 0; i < 4; i++) { const x = 90 + i * 250 + sin(f * 0.005 + i) * 30; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 80, 0); g.lineTo(x - 110, H); g.lineTo(x - 260, H); g.closePath(); g.fillStyle = grad(g, 0, 0, 0, H, 0, p.sky[1], 1, clear0(p.sky[1])); g.globalAlpha = 0.16; g.fill(); } g.restore();
  glow(g, 150, 30, 360, p.sky[1], 0.55);
  // 手前の草(人物の足より下)
  const dark = 'rgba(16,28,30,0.55)';
  for (let i = 0; i < 80; i++) { const edge = i % 2 ? 1 : -1, x = 480 + edge * (150 + (i * 47) % 340), y = H + 6, h = 22 + (i % 6) * 11 + abs(x - 480) * 0.07, s = sin(f * 0.025 + i) * 5; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - h * 0.5, x + s, y - h); g.quadraticCurveTo(x + 3, y - h * 0.4, x + 8, y); fill(g, dark); }
  const v = g.createRadialGradient(W / 2, H * 0.55, H * 0.4, W / 2, H * 0.55, W * 0.66); v.addColorStop(0, 'rgba(24,12,56,0)'); v.addColorStop(1, 'rgba(24,12,56,0.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function prop(g, p, x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sw = sin(f * 0.02 + x) * 2;
  const ball = (bx, by, r, c) => { oval(g, bx, by, r); fill(g, c); line(g, 'rgba(10,20,30,0.35)', 2); oval(g, bx - r * 0.3, by - r * 0.35, r * 0.4, r * 0.28, -0.4); fill(g, 'rgba(255,255,255,0.18)'); };
  if (p.prop === 'tree') { g.fillStyle = '#7a5230'; g.fillRect(-8, -70, 16, 72); ball(-28 + sw, -80, 34, p.leaf); ball(30 + sw, -80, 34, p.leaf); ball(sw, -118, 44, p.leaf); }
  else if (p.prop === 'mill') { g.beginPath(); g.moveTo(-26, 0); g.lineTo(-16, -100); g.lineTo(16, -100); g.lineTo(26, 0); g.closePath(); fill(g, '#f4e4c0'); line(g, '#8a6a40', 2); g.beginPath(); g.moveTo(-22, -98); g.lineTo(0, -122); g.lineTo(22, -98); g.closePath(); fill(g, '#c0584a'); g.translate(0, -98); g.rotate(f * 0.012 + x); for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.rect(4, -5, 62, 14); fill(g, 'rgba(255,250,235,0.9)'); line(g, '#8a6a40', 2); } }
  else if (p.prop === 'trunk') { g.beginPath(); g.moveTo(-26, 6); g.quadraticCurveTo(-12, -100, -16, -300); g.lineTo(18, -300); g.quadraticCurveTo(12, -100, 28, 6); g.closePath(); fill(g, '#2e3a34'); ball(-20 + sw, -190, 42, p.leaf); ball(28 + sw, -220, 46, p.leaf); g.beginPath(); g.ellipse(26, -18, 16, 10, 0, PI, TAU); fill(g, '#e0705a'); }
  else if (p.prop === 'reed') { for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 7, 0); g.quadraticCurveTo(i * 8, -50, i * 10 + sw * 3, -80 - abs(i % 3) * 14); line(g, p.leaf, 3.4); if (i % 2) { oval(g, i * 10 + sw * 3, -86 - abs(i % 3) * 14, 5, 13); fill(g, '#9a6a40'); } } }
  else if (p.prop === 'crystal') { glow(g, 0, -40, 70, p.leaf, 0.45); for (const [dx, h, w] of [[-26, 60, 16], [24, 50, 14], [0, 120, 22]]) { g.beginPath(); g.moveTo(dx - w, 4); g.lineTo(dx - w, -h + 20); g.lineTo(dx, -h); g.lineTo(dx + w, -h + 20); g.lineTo(dx + w, 4); g.closePath(); fill(g, grad(g, dx - w, -h, dx + w, 0, 0, '#f4ffff', 0.45, p.leaf, 1, '#3a4a80')); line(g, 'rgba(30,30,80,0.55)', 2); } }
  else if (p.prop === 'ruin') { g.fillStyle = '#c8a870'; g.fillRect(-18, -110, 36, 112); g.fillRect(-26, -122, 52, 14); g.fillRect(-24, -4, 48, 10); g.strokeStyle = 'rgba(90,60,30,0.4)'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(-18, -i * 24); g.lineTo(18, -i * 24 + (i % 2) * 6); g.stroke(); } }
  else if (p.prop === 'pine') { g.fillStyle = '#5a4438'; g.fillRect(-6, -30, 12, 32); for (let i = 0; i < 4; i++) { const by = -24 - i * 30, w = 46 - i * 9; g.beginPath(); g.moveTo(-w, by); g.lineTo(sw * i * 0.3, by - 52); g.lineTo(w, by); g.quadraticCurveTo(0, by + 10, -w, by); fill(g, p.leaf); g.beginPath(); g.moveTo(-w * 0.45, by - 29); g.lineTo(sw * i * 0.3, by - 52); g.lineTo(w * 0.45, by - 29); g.quadraticCurveTo(0, by - 22, -w * 0.45, by - 29); fill(g, '#f4fbff'); } }
  else if (p.prop === 'dead') { g.beginPath(); g.moveTo(0, 4); g.lineTo(-2, -110); g.moveTo(-1, -60); g.lineTo(-34, -96); g.lineTo(-40, -126); g.moveTo(-1, -78); g.lineTo(28, -118); g.lineTo(48, -124); line(g, p.leaf, 10); glow(g, 0, 0, 34, '#ff6a20', 0.5); }
  else if (p.prop === 'column') { g.fillStyle = grad(g, -20, 0, 20, 0, 0, '#8a86c0', 1, '#3a3870'); g.fillRect(-20, -170, 40, 172); g.fillStyle = '#aaa6d8'; g.fillRect(-28, -182, 56, 14); g.fillRect(-28, -6, 56, 12); glow(g, 0, -100, 26, '#ffe58a', 0.6 + sin(f * 0.04 + x) * 0.2); star(g, 0, -100, 12, 0.45); fill(g, '#ffe58a'); }
  g.restore();
}

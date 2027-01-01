// traverse.js — 身を守る品は地形を変えない。ユノの姿のほうが変わる(靴で溶岩を歩く、舟板で水を渡る、など)。
import { fill, line, grad, glow, oval, sin, cos, PI, TAU } from './draw.js';
import { drawHero } from './hero.js';

/** 乗り物(筏・舟板)。(x, y) は真ん中。k = 組み上がり具合、moving なら航跡を引く */
export function drawCraft(g, x, y, kind, f, k = 1, moving = false) {
  if (k <= 0) return;
  const bob = sin(f * 0.06) * 2, w = kind === 'raft' ? 68 : 58, h = kind === 'raft' ? 52 : 26;
  g.save();
  oval(g, x, y + bob + 6, w * 0.62, h * 0.55); fill(g, 'rgba(10,50,90,0.3)');
  if (moving) for (let i = 0; i < 3; i++) { const u = (f * 0.03 + i / 3) % 1; g.beginPath(); g.ellipse(x - u * 26, y + bob + 4, w * 0.55 + u * 18, h * 0.55 + u * 8, 0, PI * 0.55, PI * 1.45); line(g, `rgba(255,255,255,${0.9 * (1 - u)})`, 2.6); }
  else { const u = (f * 0.01) % 1; g.beginPath(); g.ellipse(x, y + bob + 5, w * 0.5 + u * 14, h * 0.5 + u * 8, 0, 0, TAU); line(g, `rgba(255,255,255,${0.6 * (1 - u)})`, 1.8); }
  if (kind === 'raft') {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const s = Math.max(0, Math.min(1, k * (n + 2) - i)); if (!s) continue;
      const ly = y - h / 2 + i * h / n + bob, lx = x - w / 2 - (1 - s) * 90;
      g.globalAlpha = s; g.beginPath(); g.roundRect(lx, ly, w, h / n - 0.6, 6); fill(g, grad(g, 0, ly, 0, ly + 11, 0, i % 2 ? '#d09c64' : '#bc8650', 1, '#7a4c28')); line(g, '#4a2c14', 1.5); oval(g, lx + w - 4, ly + h / n / 2, 3.2, 4.6); fill(g, '#e8c490');
    }
    if (k >= 1) for (const dx of [-w / 2 + 14, w / 2 - 14]) { g.fillStyle = '#e8d8a0'; g.fillRect(x + dx - 3, y - h / 2 + bob, 6, h); line(g, '#8a7440', 1); }
  } else {
    g.globalAlpha = k;
    g.beginPath(); g.moveTo(x - w / 2, y - h / 2 + bob); g.lineTo(x + w / 2 - 14, y - h / 2 + bob); g.quadraticCurveTo(x + w / 2 + 12, y + bob, x + w / 2 - 14, y + h / 2 + bob); g.lineTo(x - w / 2, y + h / 2 + bob); g.closePath();
    fill(g, grad(g, 0, y - h / 2, 0, y + h / 2, 0, '#b8f0ff', 0.5, '#70b8d8', 1, '#3a78a8')); line(g, '#1c4468', 2.4);
    for (const dy of [-5, 5]) { g.beginPath(); g.moveTo(x - w / 2 + 5, y + dy + bob); g.lineTo(x + w / 2 - 10, y + dy + bob); line(g, 'rgba(255,255,255,0.8)', 1.8); }
  }
  g.restore();
}

const boot = (g, x, y, dir) => {
  g.beginPath(); g.moveTo(x - 6, y - 15); g.lineTo(x + 5, y - 15); g.lineTo(x + 5, y - 7); g.quadraticCurveTo(x + 11 * dir + 2, y - 7, x + 10 * dir, y); g.lineTo(x - 6, y); g.closePath();
  fill(g, grad(g, x - 7, y - 16, x + 9, y, 0, '#ff9a60', 1, '#b02818')); line(g, '#3a0c08', 2);
  g.beginPath(); g.roundRect(x - 8, y - 19, 15, 6, 2); fill(g, '#ffd35c'); line(g, '#6a4408', 1.6);
};

/** 装いを込みでユノを描く。gear: boots / board / raft / canopy / ward / climb / float / null */
export function drawTraveler(g, H, x, y, o, gear, f) {
  let lift = 0;
  if (gear === 'board' || gear === 'raft') lift = 3 - sin(f * 0.06) * 2;
  if (gear === 'float') lift = 20 + sin(f * 0.09) * 5;
  if (gear === 'climb') { o = { ...o, dir: 'up' }; lift = 6 + Math.abs(sin(f * 0.16)) * 6; }
  g.save();
  if (gear === 'board') drawCraft(g, x, y - 2, 'board', f, 1, o.pose === 'walk');
  if (gear === 'boots') {
    for (let i = 0; i < 3; i++) { const u = (f * 0.028 + i / 3) % 1; g.beginPath(); g.ellipse(x, y - 1, 12 + u * 24, 4 + u * 9, 0, 0, TAU); line(g, `rgba(255,240,150,${0.9 * (1 - u)})`, 3); }
    glow(g, x, y - 4, 30, '#8ae8ff', 0.55);
  }
  if (gear === 'float') {
    oval(g, x, y, 13, 4); fill(g, 'rgba(10,6,30,0.35)');
    for (let i = 0; i < 3; i++) { const u = (f * 0.03 + i / 3) % 1; g.beginPath(); g.ellipse(x, y - u * lift * 1.4, 22 - u * 9, 6, 0, 0, TAU); line(g, `rgba(220,255,245,${sin(u * PI)})`, 2.4); }
  }
  if (gear === 'canopy') { g.beginPath(); g.moveTo(x - 12, y - 24 - lift); g.lineTo(x, y - 100 - lift); line(g, '#4a2c14', 5); line(g, '#c89058', 2.4); }
  g.restore();
  drawHero(g, H, x, y - lift, { ...o, shadow: gear !== 'float' && gear !== 'climb' });
  g.save();
  if (gear === 'boots') { boot(g, x - 7, y + 2, -0.4); boot(g, x + 8, y + 2, 1); }
  if (gear === 'float') { g.translate(x + 2, y - lift - 92 + sin(f * 0.07) * 3); g.rotate(-0.5 + sin(f * 0.05) * 0.2); g.beginPath(); g.moveTo(-18, 6); g.quadraticCurveTo(-4, -14, 20, -8); g.quadraticCurveTo(4, 10, -18, 6); fill(g, '#e8fff8'); line(g, '#3a8a78', 2); g.beginPath(); g.moveTo(-22, 9); g.lineTo(16, -6); line(g, '#3a8a78', 1.6); }
  if (gear === 'climb') for (const dx of [-16, 16]) { const u = (f * 0.08 + (dx > 0 ? 0.5 : 0)) % 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + dx + i * 4 - 4, y - 8 + u * 6); g.lineTo(x + dx + i * 4 - 6, y + 4 + u * 10); line(g, `rgba(255,245,200,${1 - u})`, 2); } }
  if (gear === 'canopy') {
    const top = y - 108 - lift, flap = sin(f * 0.22) * 3;
    g.beginPath(); g.moveTo(x - 52, top + 20 + flap); g.quadraticCurveTo(x - 34, top - 20, x, top - 16); g.quadraticCurveTo(x + 36, top - 20, x + 52, top + 22 - flap);
    for (let i = 3; i >= 0; i--) g.quadraticCurveTo(x - 39 + i * 26, top + 6, x - 52 + i * 26, top + 20 + (i % 2 ? -flap : flap));
    g.closePath(); fill(g, grad(g, x, top - 20, x, top + 22, 0, '#fff4d0', 1, '#e8b050')); line(g, '#6a3c10', 2.4);
    for (const dx of [-26, 0, 26]) { g.beginPath(); g.moveTo(x, top - 16); g.quadraticCurveTo(x + dx * 0.9, top - 8, x + dx, top + 12); line(g, '#c86a30', 3); }
    oval(g, x, top - 18, 4); fill(g, '#ffd35c'); line(g, '#6a3c10', 1.6);
  }
  if (gear === 'ward') {
    const cy = y - 40;
    g.globalCompositeOperation = 'lighter'; glow(g, x, cy, 62, '#60c8ff', 0.4); g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.ellipse(x, cy, 38, 50, 0, 0, TAU); fill(g, 'rgba(150,220,255,0.16)'); line(g, 'rgba(210,245,255,0.95)', 2.6);
    g.beginPath(); g.ellipse(x, cy, 32, 44, 0, PI * 1.1, PI * 1.45); line(g, '#ffffff', 3);
    for (let i = 0; i < 3; i++) { const a = f * 0.04 + i * TAU / 3, px = x + cos(a) * 42, py = cy + sin(a) * 20; g.save(); g.translate(px, py); g.rotate(sin(a) * 0.3); g.fillStyle = '#fff6d0'; g.fillRect(-5, -9, 10, 18); line(g, '#a83818', 1.4); g.strokeRect(-5, -9, 10, 18); g.fillStyle = '#d83820'; g.fillRect(-1, -6, 2, 12); g.fillRect(-3, -2, 6, 2); g.restore(); }
  }
  g.restore();
}

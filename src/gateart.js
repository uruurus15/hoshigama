// gateart.js — 地方の関門の絵と、開くときの変化。
// p = 開き具合(0 = 閉じている、1 = 開いた)。閉じた絵は「なぜその品が要るのか」が見て分かるようにする。
import { fill, line, grad, glow, star, oval, sin, cos, abs, min, max, PI, TAU } from './draw.js';
import { hash } from './ground.js';
import { emit } from './particles.js';
import { drawFlower } from './props.js';

const span = (p, a, b) => max(0, min(1, (p - a) / (b - a)));
const ease = t => t * t * (3 - 2 * t);
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const poly = (g, pts, col, edge = '#2b1638', w = 2.5) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (col) fill(g, col); if (edge) line(g, edge, w); };
const rock = (g, x, y, r, col = '#8a8090') => { poly(g, [x - r, y, x - r * 0.75, y - r * 0.8, x - r * 0.1, y - r * 1.15, x + r * 0.7, y - r * 0.75, x + r, y], grad(g, x - r, y - r, x + r, y, 0, col, 1, '#3a3048'), '#241a34', 2); };

/** 開いたあとに地面に残るもの(花・光)。関門の前後に咲く */
function bloom(g, q, p, f) {
  // 花が咲くのは、氷が融けた所だけ
  const k = span(p, 0.75, 1); if (!k || q.key !== 'ember') return;
  const cols = { plank: '#fff6d8', lantern: '#c8f0ff', raft: '#ffc4da', boots: '#ffd890', veil: '#ffe05a', bell: '#d8c8ff', ember: '#aee8ff', charmfire: '#ff9a70', starkey: '#fff2a0' }[q.key];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, h = hash(i, 7), x = (side < 0 ? q.X - 8 - h * 70 : q.X + q.W + 8 + h * 70), y = q.Y + (i % 4 < 2 ? -6 - hash(i, 3) * 34 : q.H + 6 + hash(i, 5) * 34);
    const s = back(span(k, i / 60, i / 60 + 0.5)); if (s <= 0) continue;
    drawFlower(g, x, y, 4.2 * s, cols, sin(f * 0.03 + i) * 1.5);
  }
}

/** 水や溶岩の上に描くもの。水も溶岩も消さない */
export function drawGateFloor(g, q, p, f, fx) {
  const { X, Y, W, H, key } = q, T = W / 2;
  if (key === 'plank') {
    // 橋脚と、両岸に残った橋の根もと
    const stub = (x0, dir) => { for (let i = 0; i < 3; i++) { const w = 16 - i * 4 - hash(i, dir) * 4; g.fillStyle = i % 2 ? '#a8784a' : '#926038'; poly(g, [x0, Y + 10 + i * 26, x0 + dir * w, Y + 12 + i * 26, x0 + dir * (w - 6), Y + 20 + i * 26, x0 + dir * (w + 3), Y + 32 + i * 26, x0, Y + 32 + i * 26], g.fillStyle, '#4a2c16', 2); } };
    if (p < 1) { stub(X, 1); stub(X + W, -1); }
    for (const [dx, dy] of [[30, 2], [66, 2], [30, H - 4], [66, H - 4]]) { g.fillStyle = '#6a4426'; g.fillRect(X + dx - 5, Y + dy - 8, 10, 20); line(g, '#3a2210', 1.5); oval(g, X + dx, Y + dy + 12, 11, 4); line(g, 'rgba(255,255,255,0.5)', 1.5); }
    if (p < 0.2) for (let i = 0; i < 3; i++) { const k = (f * 0.004 + i / 3) % 1, x = X + 22 + i * 24, y = Y - 20 + k * (H + 40); g.save(); g.globalAlpha = sin(k * PI) * (1 - p * 5); g.translate(x, y); g.rotate(sin(f * 0.03 + i) * 0.5); poly(g, [-15, -4, 12, -5, 16, 0, 12, 4, -15, 4, -11, 0], '#b98650', '#4a2c16', 1.6); g.restore(); }
    // 板が一枚ずつ落ちてくる
    for (let i = 0; i < 8; i++) {
      const k = span(p, 0.08 + i * 0.075, 0.2 + i * 0.075); if (!k) continue;
      const x = X + i * W / 8, drop = (1 - ease(k)) * -150;
      g.save(); g.globalAlpha = min(1, k * 3); g.fillStyle = i % 2 ? '#d09a60' : '#b88048'; g.beginPath(); g.roundRect(x, Y + 5 + drop, W / 8 - 1, H - 10, 3); g.fill(); line(g, '#5a3618', 1.6);
      for (const dy of [12, H - 16]) { oval(g, x + W / 16, Y + dy + drop, 2); fill(g, '#5a3618'); } g.restore();
      if (fx && k >= 1 && !q.done['p' + i]) { q.done['p' + i] = true; emit(fx, 'dust', x + 6, Y + H / 2, 7, { h: H / 2, speed: 1.5, color: '#e8d0a8', size: 5, life: 34 }); emit(fx, 'drop', x + 6, Y + H, 5, { speed: 3, lift: 2, color: '#d8f4ff', size: 5 }); }
    }
    const rail = span(p, 0.72, 0.95);
    if (rail) for (const dy of [2, H - 4]) { g.beginPath(); g.moveTo(X - 4, Y + dy - 16); g.quadraticCurveTo(X + W / 2 * rail, Y + dy - 8, X - 4 + (W + 8) * rail, Y + dy - 16); line(g, '#e8c888', 4); for (let i = 0; i <= 4; i++) if (i / 4 <= rail) { g.fillStyle = '#8a5a30'; g.fillRect(X - 7 + i * W / 4, Y + dy - 22, 7, 24); oval(g, X - 3.5 + i * W / 4, Y + dy - 23, 5); fill(g, '#c8925a'); } }
  } else if (key === 'raft') {
    // 両岸の桟橋
    for (const [x0, dir] of [[X - 20, 1], [X + W + 20, -1]]) { for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#a87a4c' : '#956638'; g.fillRect(x0 + dir * i * 9 - (dir < 0 ? 9 : 0), Y + 16, 8, H - 32); } g.fillStyle = '#6a4426'; g.fillRect(x0 + dir * 22 - 4, Y + 6, 8, 20); g.fillRect(x0 + dir * 22 - 4, Y + H - 22, 8, 20); }
    if (p < 0.1) { g.beginPath(); g.moveTo(X - 2, Y + 14); g.quadraticCurveTo(X + 14, Y + 30 + sin(f * 0.04) * 3, X + 26, Y + 40); line(g, '#d8c090', 2.4); }
  } else if (key === 'boots') {
    // 溶岩はそのまま。靴を履いたユノが上を歩く(絵は traverse.js)
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X + W / 2, Y + H / 2, 110, '#ff5010', 0.35 + sin(f * 0.07) * 0.12); g.restore();
  }
  bloom(g, q, p, f);
}

/** 立ちふさがる関門(ユノと前後が入れ替わる高さで描く) */
export function drawGateWall(g, q, p, f, fx) {
  const { X, Y, W, H, key } = q, cx = X + W / 2, by = Y + H;
  const pillar = (x, h, col, cap) => { poly(g, [x - 16, by + 4, x - 13, by - h, x + 13, by - h, x + 16, by + 4], grad(g, x - 16, 0, x + 16, 0, 0, col, 1, '#3a2c48'), '#241a34', 2.6); g.fillStyle = cap; g.fillRect(x - 19, by - h - 12, 38, 13); line(g, '#241a34', 2); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - 14, by - h * i / 4); g.lineTo(x + 14, by - h * i / 4 + 3); line(g, 'rgba(20,10,30,0.45)', 2); } };

  if (key === 'lantern') {
    // 苔むした石の門と、灯の消えた大きな灯籠。霧は draw の最後に重ねる
    pillar(X - 6, 128, '#8a9a90', '#5a7a60'); pillar(X + W + 6, 128, '#8a9a90', '#5a7a60');
    poly(g, [X - 34, by - 140, cx, by - 178, X + W + 34, by - 140, X + W + 22, by - 126, X - 22, by - 126], '#4a6a58', '#1f3028', 3);
    // 仕掛けで開けたときは門の灯がともる。品で開けたときは、作った灯を門に下げる
    const lit = q.byItem ? 0 : span(p, 0.3, 0.7);
    if (q.byItem && p > 0) {
      const a = span(p, 0, 0.25), ly = by - 112;
      g.save(); g.globalAlpha = a; g.beginPath(); g.moveTo(cx, by - 132); g.lineTo(cx, ly - 14); line(g, '#2a2438', 3);
      g.beginPath(); g.roundRect(cx - 16, ly - 14, 32, 38, 10); fill(g, grad(g, cx, ly - 14, cx, ly + 24, 0, '#fffbe0', 1, '#ffc850')); line(g, '#5a3a10', 2.6);
      g.fillStyle = '#5a3a10'; g.fillRect(cx - 14, ly - 18, 28, 6); g.fillRect(cx - 14, ly + 22, 28, 6);
      g.globalCompositeOperation = 'lighter'; glow(g, cx, ly + 5, 120 + sin(f * 0.08) * 8, '#ffd870', 0.75 * a); g.restore();
    }
    for (const x of [X - 6, X + W + 6]) { poly(g, [x - 10, by - 96, x + 10, by - 96, x + 8, by - 70, x - 8, by - 70], lit ? '#ffe9a0' : '#3a4a48', '#1a2428', 2); if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, by - 83, 70 * lit, '#ffd060', 0.7 * lit); g.restore(); } }
  } else if (key === 'veil') {
    pillar(X - 8, 104, '#d8b070', '#a87c40'); pillar(X + W + 8, 142, '#c8a060', '#8a6030');
    g.beginPath(); g.moveTo(X - 8, by - 112); g.quadraticCurveTo(cx, by - 196, X + W - 14, by - 176); line(g, '#a87c40', 14); line(g, '#241a34', 2);
    for (let i = 0; i < 3; i++) rock(g, X + 10 + i * 40, by + 6 + (i % 2) * 5, 11 + i * 3, '#c89860');
  } else if (key === 'bell') {
    // 鈴の紋がある硝子の大扉。音の波で割れて左右に開く
    const open = ease(span(p, 0.5, 0.9)), h = 168, half = W / 2 + 2;
    for (const dir of [-1, 1]) {
      const x0 = cx + dir * (half * 0 + open * 42), x1 = x0 + dir * half * (1 - open * 0.55);
      g.beginPath(); g.moveTo(x0, by); g.lineTo(x0, by - h); g.quadraticCurveTo(x1, by - h + 8, x1, by - h + 58); g.lineTo(x1, by); g.closePath();
      g.save(); g.globalAlpha = 0.86; fill(g, grad(g, x0, by - h, x1, by, 0, '#f4feff', 0.5, '#a8dcf0', 1, '#6a98d0')); g.restore(); line(g, '#ffd35c', 3.4);
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.2, by - 24 - i * 44); g.lineTo(x0 + (x1 - x0) * 0.7, by - 56 - i * 44); line(g, 'rgba(255,255,255,0.75)', 3); }
    }
    if (open < 0.3) {
      // 封印の紋(音符)。歌や鐘の音で光って砕ける
      const hum = span(p, 0.05, 0.5);
      g.save(); g.globalAlpha = 1 - open * 3.3; g.translate(cx, by - 92);
      for (const r of [24, 17]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); line(g, '#7a58c0', 2.6); }
      for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -31); line(g, '#7a58c0', 2.6); }
      oval(g, -4, 7, 6, 4.4, -0.4); fill(g, '#7a58c0'); g.beginPath(); g.moveTo(1, 6); g.lineTo(1, -11); g.lineTo(9, -6); line(g, '#7a58c0', 3);
      if (hum) { g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 60, '#ffe080', hum); }
      g.restore();
    }
    if (q.byItem && p > 0 && p < 0.75) {
      // 作った開き鐘が、扉の前で鳴る
      g.save(); g.translate(cx, by - 168); g.rotate(sin(f * 0.35) * 0.5 * (1 - span(p, 0.55, 0.75))); g.globalAlpha = 1 - span(p, 0.6, 0.75);
      poly(g, [-26, 30, -20, -4, -10, -22, 0, -27, 10, -22, 20, -4, 26, 30], grad(g, -22, -22, 22, 30, 0, '#fff0a0', 1, '#d89820'), '#7a4a08', 2.6); oval(g, 0, 36, 7); fill(g, '#ffd35c'); line(g, '#7a4a08', 2); g.restore();
    }
    pillar(X - 20, 160, '#b8d8e8', '#ffd35c'); pillar(X + W + 20, 160, '#b8d8e8', '#ffd35c');
    if (fx && p > 0.05 && p < 0.5 && !(q.tick % 14)) emit(fx, 'ring', cx, by - (q.byItem ? 160 : 92), 1, { speed: 0, size: 8, color: '#fff0a0', life: 40 });
    if (fx && open > 0.05 && !q.done.crack) { q.done.crack = true; emit(fx, 'shard', cx, by - 90, 46, { w: 20, h: 70, speed: 5, lift: 2, color: ['#e8fbff', '#a8dcf0', '#fff6c0'], size: 7, life: 70 }); }
  } else if (key === 'ember') {
    // 道をふさぐ氷の塊。中に凍りついたものが見える。熾火で融ける
    const melt = ease(span(p, 0.2, 0.92)), k = 1 - melt;
    oval(g, cx, by - 4, 66 + melt * 40, 20 + melt * 14); fill(g, `rgba(150,210,245,${0.25 + melt * 0.5})`);
    if (k > 0.02) {
      g.save(); g.translate(cx, by); g.scale(1 - melt * 0.25, k);
      g.globalAlpha = 0.9; poly(g, [-64, 2, -60, -90, -38, -132, -20, -104, 2, -170, 24, -118, 44, -146, 62, -88, 64, 2], grad(g, -60, -170, 50, 0, 0, '#f4feff', 0.45, '#9ad0f4', 1, '#4a80c0'), '#2a5a90', 3); g.globalAlpha = 1;
      g.globalAlpha = 0.4; oval(g, 0, -52, 13); fill(g, '#123a68'); poly(g, [-18, -40, 18, -40, 10, -4, -10, -4], '#123a68', null); g.globalAlpha = 1;
      for (const [a, b, c, d] of [[-46, -20, -34, -96], [-6, -60, 4, -150], [34, -30, 44, -120]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); line(g, 'rgba(255,255,255,0.85)', 4); }
      g.restore();
      const tw = (f * 0.01) % 1; if (!p && tw < 0.25) { star(g, X + 12, by - 118, 10 * sin(tw * 4 * PI), 0.2, 4); fill(g, '#fff'); }
    }
    if (p > 0) {
      // 置いた熾火は、融かしたあとも消えずに燃え続ける
      const fl = sin(f * 0.2) * 3;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, cx, by - 8, 42 + fl * 2, '#ff7a20', 0.9); g.restore();
      oval(g, cx, by + 2, 17, 6); fill(g, '#3a2430'); g.beginPath(); g.moveTo(cx - 12, by); g.bezierCurveTo(cx - 14, by - 14, cx - 3, by - 16, cx + fl, by - 30 - fl); g.bezierCurveTo(cx + 5, by - 16, cx + 15, by - 14, cx + 12, by); g.closePath(); fill(g, '#ff8a20'); line(g, '#a82808', 2); oval(g, cx, by - 7, 6, 8); fill(g, '#fff0a0');
    }
    if (p > 0.1 && p < 0.95) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, cx, by - 30, 90, '#ff8030', 0.75 * sin(span(p, 0.1, 0.95) * PI)); g.restore(); }
    if (fx && p > 0.15 && p < 0.9 && !(q.tick % 3)) { emit(fx, 'steam', cx, by - 40 * k - 10, 2, { w: 50, h: 50 * k, speed: 1, lift: 1.6, color: '#ffffff', size: 11, life: 60 }); emit(fx, 'drop', cx, by - 120 * k, 3, { w: 55, h: 30, speed: 1, color: '#c8ecff', size: 6 }); }
  } else if (key === 'charmfire') {
    // 火の壁。水門の開け方で消える本数が変わる
    const lit = q.lit || [1, 1, 1, 1], out = q.byItem ? 0 : ease(span(p, 0.25, 0.85));
    pillar(X - 20, 74, '#7a5058', '#c8603a'); pillar(X + W + 20, 74, '#7a5058', '#c8603a');
    oval(g, cx, by - 2, 58, 15); fill(g, '#2a1418');
    for (let i = 0; i < 4; i++) {
      const x = X + 12 + i * (W - 24) / 3, h = (lit[i] ? 118 + sin(f * 0.17 + i * 2) * 18 + (i % 2) * 20 : 0) * (1 - out);
      if (h > 6) {
        g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, by - h * 0.4, h * 0.6, '#ff5a10', 0.6); g.restore();
        for (const [s, c0, c1] of [[1, '#ff9a20', '#d82810'], [0.66, '#ffe060', '#ff7a10'], [0.34, '#fffbe0', '#ffd040']]) { const w = 19 * s, hh = h * (0.45 + s * 0.55), lean = sin(f * 0.11 + i + s * 3) * 8; g.beginPath(); g.moveTo(x - w, by); g.bezierCurveTo(x - w * 1.5, by - hh * 0.4, x - w * 0.2 + lean, by - hh * 0.6, x + lean, by - hh); g.bezierCurveTo(x + w * 0.4, by - hh * 0.55, x + w * 1.5, by - hh * 0.4, x + w, by); g.closePath(); fill(g, grad(g, 0, by - hh, 0, by, 0, c0, 1, c1)); }
        if (fx && !(q.tick % 9)) emit(fx, 'ember', x, by - h, 1, { speed: 1.2, lift: 1.4, color: '#ffc040', size: 4, life: 45 });
      } else { oval(g, x, by - 4, 9, 4); fill(g, '#5a3a3a'); oval(g, x, by - 4, 4, 2); fill(g, `rgba(255,120,40,${0.4 + sin(f * 0.08 + i) * 0.3})`); }
    }
    if (fx && !q.byItem && p > 0.25 && p < 0.9 && !(q.tick % 3)) emit(fx, 'smoke', cx, by - 30, 2, { w: 50, speed: 1, lift: 2, color: '#6a5a68', size: 12, life: 70 });
  } else if (key === 'starkey') {
    // 星の鍵穴がある大扉。鍵が差さると光の柱が立ち、扉が開く
    const turn = span(p, 0.1, 0.45), open = ease(span(p, 0.5, 0.92)), h = 190;
    g.beginPath(); g.moveTo(X - 18, by); g.lineTo(X - 18, by - h + 56); g.arc(cx, by - h + 56, W / 2 + 18, PI, TAU); g.lineTo(X + W + 18, by); g.closePath(); fill(g, '#2a2258'); line(g, '#ffd35c', 5);
    if (open) { g.save(); g.clip(); fill(g, grad(g, 0, by - h, 0, by, 0, '#fffbe0', 1, '#a890ff')); for (let i = 0; i < 18; i++) { const k = (f * 0.012 + i * 0.137) % 1; star(g, X + hash(i, 2) * W, by - k * h, 5 * (1 - k) + 1, 0.3, 4); fill(g, '#fff'); } g.restore(); }
    for (const dir of [-1, 1]) {
      const w = (W / 2 + 12) * (1 - open * 0.86), x0 = dir < 0 ? X - 12 : X + W + 12 - w;
      g.beginPath(); g.roundRect(x0, by - h + 44, w, h - 46, dir < 0 ? [40 * (1 - open), 2, 0, 0] : [2, 40 * (1 - open), 0, 0]); fill(g, grad(g, x0, 0, x0 + w, 0, 0, '#6a58b8', 1, '#35286a')); line(g, '#ffd35c', 2.6);
      for (let i = 0; i < 3; i++) { g.beginPath(); g.rect(x0 + 5, by - h + 60 + i * 44, max(0, w - 10), 32); line(g, 'rgba(255,211,92,0.45)', 2); }
    }
    if (!open) { g.save(); g.translate(cx, by - 88); g.rotate(ease(turn) * PI); star(g, 0, 0, 24, 0.48); fill(g, turn ? '#fff6b0' : '#0c0824'); line(g, '#ffd35c', 3.4); g.restore(); }
    const beam = sin(span(p, 0.35, 0.95) * PI);
    if (beam > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = beam; g.fillStyle = grad(g, cx - 46, 0, cx + 46, 0, 0, 'rgba(255,230,140,0)', 0.5, 'rgba(255,250,220,0.95)', 1, 'rgba(255,230,140,0)'); g.fillRect(cx - 46, by - 620, 92, 620); glow(g, cx, by - 88, 170, '#ffe080', 0.8); g.restore(); }
    if (fx && p > 0.45 && p < 0.9 && !(q.tick % 2)) emit(fx, 'twinkle', cx, by - 90, 2, { w: 60, h: 90, speed: 3, color: ['#fff6b0', '#d8c8ff', '#ffffff'], size: 7, life: 60 });
    pillar(X - 34, 120, '#6a58a8', '#ffd35c'); pillar(X + W + 34, 120, '#6a58a8', '#ffd35c');
  } else if (key === 'plank' || key === 'raft') {
    // 岸の立て札
    const x = X - 30, y = Y - 6; g.fillStyle = '#6a4426'; g.fillRect(x - 3, y - 26, 6, 28); g.beginPath(); g.roundRect(x - 22, y - 48, 44, 25, 4); fill(g, '#d8a868'); line(g, '#4a2c14', 2);
    if (p < 0.5) { g.beginPath(); g.moveTo(x - 10, y - 43); g.lineTo(x + 10, y - 29); g.moveTo(x + 10, y - 43); g.lineTo(x - 10, y - 29); line(g, '#c03030', 4); } else { g.beginPath(); g.arc(x, y - 36, 8, 0, TAU); line(g, '#2a8a40', 4); }
  } else if (key === 'boots') {
    const x = X - 26, y = by + 8; g.fillStyle = '#5a4048'; g.fillRect(x - 3, y - 24, 6, 26); g.beginPath(); g.roundRect(x - 18, y - 44, 36, 24, 4); fill(g, '#c8a888'); line(g, '#3a2428', 2);
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 10, y - 26); g.quadraticCurveTo(x + i * 10 - 5, y - 33, x + i * 10, y - 39); line(g, '#d8481e', 2.6); }
  }
}

/** 地図の上にかぶさるもの(霧と砂嵐)。関門から先がまるごと見えない */
export function drawGateSky(g, q, p, f, mapW, mapH) {
  const { X, Y, W, key } = q, gone = ease(span(p, 0.3, 0.95));
  if (gone >= 1 || (key !== 'lantern' && key !== 'veil')) return;
  const x0 = X + (key === 'veil' ? 4 : 12) + gone * (mapW - X), right = mapW - x0;
  if (right <= 0) return;
  g.save();
  if (key === 'lantern') {
    g.globalAlpha = 1 - gone * 0.4;
    g.fillStyle = grad(g, x0 - 44, 0, x0 + 76, 0, 0, 'rgba(225,236,246,0)', 1, 'rgba(225,236,246,0.93)'); g.fillRect(x0 - 44, 0, right + 44, mapH);
    for (let i = 0; i < 70; i++) { const x = x0 - 20 + ((hash(i, 1) * right + f * (0.15 + hash(i, 2) * 0.3)) % (right + 60)), y = hash(i, 3) * mapH; glow(g, x, y + sin(f * 0.012 + i) * 14, 60 + hash(i, 4) * 70, i % 3 ? '#ffffff' : '#c8d8ea', 0.5); }
    for (let i = 0; i < 7; i++) glow(g, X + W / 2 + sin(f * 0.018 + i * 2) * 70, Y + 20 + cos(f * 0.014 + i * 3) * 80, 58, '#ffffff', 0.55 * (1 - gone));
  } else {
    g.globalAlpha = 1 - gone * 0.5;
    g.fillStyle = grad(g, x0 - 40, 0, x0 + 110, 0, 0, 'rgba(206,158,92,0)', 1, 'rgba(206,158,92,0.82)'); g.fillRect(x0 - 40, 0, right + 40, mapH);
    g.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const len = 16 + hash(i, 5) * 46, x = x0 - 40 + ((hash(i, 1) * right - f * (5 + hash(i, 2) * 6)) % (right + 60) + right + 60) % (right + 60), y = hash(i, 3) * mapH + sin(f * 0.09 + i) * 7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + 3); line(g, i % 3 ? 'rgba(255,232,180,0.75)' : 'rgba(150,100,50,0.7)', 1.4 + hash(i, 6) * 2.4);
    }
    for (let i = 0; i < 12; i++) glow(g, x0 + ((hash(i, 8) * right - f * 2.4) % right + right) % right, hash(i, 9) * mapH, 90, '#e8b870', 0.45);
  }
  g.restore();
}

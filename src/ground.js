// ground.js — 地面の絵(地図に入るときに一度だけ描く)。
// 色の面は半分の大きさで1点ずつ塗る(道と水の輪郭はなめらかにゆらす)。草・小石・花などの細かい物はその上に線で描く。
import { fill, line, oval, star, sin, cos, min, max, floor, PI, TAU } from './draw.js';

export const hash = (x, y) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453; return n - floor(n); };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const tone = (c, k) => { const t = k > 0 ? 255 : 0, a = Math.abs(k); return '#' + rgb(c).map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join(''); };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const step = (lo, hi, v) => { const t = max(0, min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

// 速い値ノイズ
const TAB = Float32Array.from({ length: 4096 }, (_, i) => hash(i * 0.37, i * 1.91));
const at = (x, y) => TAB[((x & 63) << 6) | (y & 63)];
function noise(x, y) {
  const X = floor(x), Y = floor(y), u = x - X, v = y - Y, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const a = at(X, Y), b = at(X + 1, Y), c = at(X, Y + 1), d = at(X + 1, Y + 1);
  return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
}

/** マスの中心を結んだなめらかな「そこにある度合い」(0〜1) */
function makeField(map, T, test) {
  const H = map.length, W = map[0].length;
  const v = (x, y) => (test(map[max(0, min(H - 1, y))][max(0, min(W - 1, x))]) ? 1 : 0);
  return (px, py) => {
    const fx = px / T - 0.5, fy = py / T - 0.5, x = floor(fx), y = floor(fy), u = fx - x, w = fy - y;
    const lin = v(x, y) * (1 - u) * (1 - w) + v(x + 1, y) * u * (1 - w) + v(x, y + 1) * (1 - u) * w + v(x + 1, y + 1) * u * w;
    const cx = floor(px / T), cy = floor(py / T);
    return v(cx, cy) ? max(lin, 1.05 - Math.hypot(px / T - cx - 0.5, py / T - cy - 0.5)) : lin;
  };
}

const GRASSY = ['flower', 'shroom', 'reed'];

export function paintGround(map, th, theme, T, seed) {
  const W = map[0].length * T, H = map.length * T, S = 2, w = W / S, h = H / S;
  const water = makeField(map, T, c => c === '~' || c === 'w');
  const road = makeField(map, T, c => c === '.' || c === '>' || c === 'G' || c === 'C');
  const wood = makeField(map, T, c => c === 'T' || c === '#');
  const wob = (x, y) => (noise(x / 19 + seed, y / 19) - 0.5) * 0.34 + (noise(x / 7, y / 7 + seed) - 0.5) * 0.14;
  const fw = (x, y) => water(x, y) + wob(x, y);
  const fr = (x, y) => road(x, y) + wob(x + 999, y + 333) * 0.8;

  const low = document.createElement('canvas'); low.width = w; low.height = h;
  const lg = low.getContext('2d'), img = lg.createImageData(w, h), d = img.data;
  const ground = rgb(th.ground), light = rgb(th.light), dark = rgb(th.dark), deep = rgb(tone(th.dark, -0.3));
  const path = rgb(th.path), edge = rgb(th.edge), wat = rgb(th.water), shallow = rgb(tone(th.water, 0.35)), abyss = rgb(tone(th.water, -0.3));
  const shore = rgb(th.shore), wet = rgb(tone(th.shore, -0.32)), foam = rgb(theme === 'volcano' ? '#ffd060' : '#f4fdff');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * S + 1, y = j * S + 1;
    const big = noise(x / 150 + seed, y / 120), mid = noise(x / 46, y / 40 + seed), fine = noise(x / 9 + seed, y / 9);
    const m = big * 0.55 + mid * 0.32 + fine * 0.13;
    let c = m > 0.5 ? mix(ground, light, step(0.5, 0.68, m)) : mix(ground, dark, step(0.5, 0.3, 1 - m) || step(0, 0.22, 0.5 - m));
    // 木立と岩の足もとは影を落とす
    const shade = wood(x - 6, y - 12);
    if (shade > 0.05) c = mix(c, deep, step(0.05, 0.9, shade) * 0.6);
    const p = fr(x, y);
    if (p > 0.36) {
      const grain = noise(x / 5, y / 5), lump = noise(x / 27 + 7, y / 23);
      let q = mix(path, edge, step(0.45, 0.8, lump) * 0.55 + (grain - 0.5) * 0.45);
      q = mix(edge, q, step(0.5, 0.68, p));
      // 草と土の境: 暗いふちを一本通す
      c = mix(mix(c, deep, step(0.36, 0.47, p) * 0.45), q, step(0.45, 0.52, p));
    }
    const a = fw(x, y);
    if (a > 0.24) {
      c = mix(c, mix(shore, wet, step(0.4, 0.52, a)), step(0.26, 0.36, a));
      if (a > 0.5) {
        const flow = noise(x / 34 + seed, y / 9);
        let q = mix(shallow, wat, step(0.56, 0.74, a));
        q = mix(q, abyss, step(0.76, 1.05, a) * (0.5 + mid * 0.5));
        q = mix(q, shallow, step(0.66, 0.8, flow) * 0.55);
        // 岸の下の影と、そのすぐ内側の泡
        if (fw(x, y - 9) < 0.5) q = mix(q, abyss, 0.45);
        q = mix(q, foam, (1 - step(0.02, 0.05, Math.abs(a - 0.56))) * (0.35 + fine * 0.65));
        c = mix(c, q, step(0.5, 0.53, a));
      }
    }
    const k = (j * w + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  lg.putImageData(img, 0, 0);

  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(low, 0, 0, W, H);
  g.lineCap = 'round';
  const open = (x, y) => fr(x, y) < 0.42 && fw(x, y) < 0.3;
  const blade = (x, y, len, col, wdt) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (hash(x, y) - 0.5) * 3, y - len * 0.6, x + (hash(y, x) - 0.5) * 8, y - len); line(g, col, wdt); };
  const grassy = GRASSY.includes(th.deco);

  // 草の穂と砂つぶ
  const tones = [tone(th.ground, -0.2), tone(th.ground, 0.2), tone(th.ground, -0.34), tone(th.light, 0.3)];
  for (let gy = 6; gy < H; gy += 9) for (let gx = 3; gx < W; gx += 9) {
    const r = hash(gx + seed, gy), x = gx + hash(gy, gx) * 8, y = gy + hash(gx, gy + seed) * 8;
    if (!open(x, y)) continue;
    if (grassy) {
      const thick = noise(x / 60, y / 55 + seed);
      if (r < 0.24 + thick * 0.5) { const t = r < 0.12 ? 2 : thick > 0.55 ? 1 : 0; for (let k = -1; k <= 1; k++) blade(x + k * 3, y + Math.abs(k), 5 + thick * 7 - Math.abs(k) * 2, tones[t], 1.5); }
      else if (r > 0.985) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); fill(g, tones[3]); }
    } else if (r < 0.34) { oval(g, x, y, 1 + hash(x, y) * 1.6, 0.9 + hash(y, x)); fill(g, r < 0.17 ? tones[2] : tones[1]); }
    else if (r > 0.96) blade(x, y, 6, tones[0], 1.4);
  }

  // 小石(道の上と、ところどころ)
  const stone = (x, y, r, col) => { oval(g, x + 1, y + r * 0.45, r * 1.05, r * 0.6); fill(g, 'rgba(20,10,30,0.25)'); oval(g, x, y, r, r * 0.74, (hash(x, y) - 0.5)); fill(g, col); line(g, tone(col, -0.42), 1); oval(g, x - r * 0.28, y - r * 0.28, r * 0.42, r * 0.24); fill(g, tone(col, 0.42)); };
  const rock = theme === 'volcano' ? '#6a5054' : theme === 'snow' ? '#b8c8da' : theme === 'tower' ? '#7a76b0' : '#b4ab9c';
  for (let gy = 8; gy < H; gy += 17) for (let gx = 8; gx < W; gx += 17) {
    const x = gx + hash(gy, gx + seed) * 12, y = gy + hash(gx + 3, gy) * 12, r = hash(x, y);
    const p = fr(x, y), a = fw(x, y);
    if (a > 0.36 && a < 0.49 && r > 0.3) stone(x, y, 3 + r * 5, rock);
    else if (p > 0.56 && a < 0.3 && r > 0.82) stone(x, y, 1.6 + (r - 0.82) * 18, tone(th.path, -0.16));
    else if (p > 0.4 && p < 0.5 && r > 0.55 && grassy && a < 0.3) for (let k = 0; k < 4; k++) blade(x + k * 3 - 5, y + 2, 6 + hash(k, x) * 5, tones[k % 2 ? 0 : 1], 1.6);
    else if (p < 0.3 && a < 0.2 && r > 0.93) stone(x, y, 2 + (r - 0.93) * 50, rock);
  }

  // 水の上: すいれんの葉ときらめき
  for (let gy = 14; gy < H; gy += 31) for (let gx = 14; gx < W; gx += 31) {
    const x = gx + hash(gy, gx) * 20, y = gy + hash(gx, gy + 5) * 20, r = hash(x + seed, y);
    if (fw(x, y) < 0.72) continue;
    if (r > 0.86 && (theme === 'forest' || theme === 'lake' || theme === 'hill' || theme === 'meadow')) {
      g.beginPath(); g.ellipse(x, y, 9, 6, 0, 0.45, TAU - 0.2); g.lineTo(x, y); g.closePath(); fill(g, '#6ab45a'); line(g, '#2f6a3a', 1.2);
      if (r > 0.95) { for (let k = 0; k < 6; k++) { oval(g, x + cos(k * TAU / 6) * 3.4, y - 2 + sin(k * TAU / 6) * 2.4, 2.8, 2); fill(g, '#ffe4ee'); } oval(g, x, y - 2, 1.8); fill(g, '#ffc23a'); }
    } else if (r < 0.4) { g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 2.5, x + 6, y); line(g, theme === 'volcano' ? 'rgba(255,230,150,0.6)' : 'rgba(255,255,255,0.45)', 1.4); }
  }

  // 地方ごとの飾り(花は群れて咲く)
  for (let y = 1; y < map.length - 1; y++) for (let x = 1; x < map[0].length - 1; x++) {
    if (map[y][x] !== ',' || hash(x + seed, y * 3) < (th.deco === 'ember' ? 0.92 : 0.78)) continue;
    const X = x * T + 10 + hash(y, x) * 28, Y = y * T + 14 + hash(x + 3, y) * 24, r = hash(x, y + seed);
    if (!open(X, Y)) continue;
    if (th.deco === 'flower') {
      const col = ['#fff6d8', '#ffc4da', '#c8d4ff', '#ffe05a'][floor(r * 4)];
      for (let k = 0; k < 7; k++) { const fx = X + (hash(k, X) - 0.5) * 34, fy = Y + (hash(X, k) - 0.5) * 24, s = 1.7 + hash(k, Y) * 1.5; if (!open(fx, fy)) continue; blade(fx, fy + 6, 6, tones[2], 1.2); for (let i = 0; i < 5; i++) { oval(g, fx + cos(i * TAU / 5) * s, fy + sin(i * TAU / 5) * s, s * 0.85); fill(g, col); } oval(g, fx, fy, s * 0.6); fill(g, '#f09a20'); }
    } else if (th.deco === 'shroom') {
      for (let k = 0; k < 3; k++) { const fx = X + k * 9 - 8, fy = Y + (k % 2) * 6, s = 1 - k * 0.18; oval(g, fx, fy + 1, 6 * s, 2.4); fill(g, 'rgba(10,10,30,0.25)'); g.fillStyle = '#f0e4d0'; g.fillRect(fx - 2 * s, fy - 7 * s, 4 * s, 8 * s); g.beginPath(); g.ellipse(fx, fy - 7 * s, 7.5 * s, 6 * s, 0, PI, TAU); g.closePath(); fill(g, r > 0.5 ? '#e0705a' : '#c8a0e0'); line(g, '#5a2a3a', 1); oval(g, fx - 2 * s, fy - 10 * s, 1.6); fill(g, '#fff4e8'); }
    } else if (th.deco === 'reed') {
      for (let k = 0; k < 6; k++) blade(X + k * 4 - 10, Y + 8, 16 + hash(k, X) * 12, k % 2 ? '#3f8048' : '#5fa25a', 2);
      for (const k of [2, 4]) { oval(g, X + k * 3 - 8, Y - 16 - k, 2.4, 6); fill(g, '#9a6a40'); }
    } else if (th.deco === 'shell') {
      if (r < 0.45) { star(g, X, Y, 7, 0.45, 5, r * 9); fill(g, '#f08860'); line(g, '#a8502c', 1.2); }
      else { g.beginPath(); g.arc(X, Y, 6, PI, TAU); g.closePath(); fill(g, r < 0.75 ? '#ffd8d0' : '#fff6e8'); line(g, '#a87868', 1.2); for (const d of [-3, 0, 3]) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + d, Y - 5); line(g, '#a87868', 0.8); } }
    } else if (th.deco === 'gem') {
      oval(g, X, Y + 1, 16, 5); fill(g, 'rgba(10,6,30,0.28)');
      for (let k = 0; k < 4; k++) { const fx = X + k * 7 - 10, hh = 8 + hash(k, X) * 14, c = theme === 'mine' ? ['#7fd0ea', '#a0f0f0'][k % 2] : ['#c0a8f8', '#90e0e0'][k % 2]; g.beginPath(); g.moveTo(fx - 4, Y); g.lineTo(fx - 3, Y - hh * 0.7); g.lineTo(fx + 1, Y - hh); g.lineTo(fx + 4, Y - hh * 0.6); g.lineTo(fx + 4, Y); g.closePath(); fill(g, c); line(g, 'rgba(20,20,60,0.55)', 1.1); g.beginPath(); g.moveTo(fx - 1, Y - 2); g.lineTo(fx + 1, Y - hh + 2); line(g, 'rgba(255,255,255,0.8)', 1); }
    } else if (th.deco === 'bone') {
      if (r > 0.55) { g.beginPath(); g.moveTo(X - 9, Y); g.quadraticCurveTo(X, Y - 10, X + 10, Y - 2); line(g, '#7a5a3a', 5); line(g, '#f8eed8', 3); oval(g, X - 9, Y, 3); fill(g, '#f8eed8'); }
      else for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(X, Y + k * 7, 20 - k * 4, 4, 0, PI, TAU); line(g, 'rgba(140,100,50,0.4)', 1.8); }
    } else if (th.deco === 'drift') {
      for (const [dx, dy, a, b] of [[0, 0, 16, 7], [10, 3, 9, 5], [-11, 3, 8, 4]]) { oval(g, X + dx, Y + dy + 3, a, b * 0.7); fill(g, 'rgba(90,130,190,0.3)'); oval(g, X + dx, Y + dy, a, b); fill(g, '#ffffff'); }
    } else if (th.deco === 'ember') {
      g.beginPath(); g.moveTo(X - 14, Y + 4); g.lineTo(X - 3, Y - 4); g.lineTo(X + 3, Y + 3); g.lineTo(X + 15, Y - 5); g.moveTo(X - 3, Y - 4); g.lineTo(X - 1, Y - 13); line(g, 'rgba(255,90,20,0.35)', 6); line(g, '#ff8a2a', 2); oval(g, X - 3, Y - 4, 2); fill(g, '#ffe060');
    } else if (th.deco === 'star') {
      g.beginPath(); g.arc(X, Y, 15, 0, TAU); line(g, 'rgba(200,190,255,0.35)', 1.2); g.beginPath(); g.arc(X, Y, 10, 0, TAU); line(g, 'rgba(200,190,255,0.22)', 1); star(g, X, Y, 6 + r * 4, 0.3, 4); fill(g, 'rgba(255,240,170,0.85)');
    }
  }
  return cv;
}

// ---------- 葉の茂み(色ごとに一度描いて使い回す) ----------
const cache = new Map();
export function clump(col, v = 0) {
  const key = col + v; let cv = cache.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 112;
  const g = cv.getContext('2d'), R = 40, C = 56;
  const lobes = [[0, 0, 1]].concat(Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 9 + hash(v, i) * 0.5; return [cos(a) * R * 0.66, sin(a) * R * 0.62, 0.34 + hash(i, v) * 0.14]; }));
  const shape = (grow, dx, dy) => { g.beginPath(); for (const [x, y, s] of lobes) { const r = (s === 1 ? R * 0.78 : R * s) + grow; g.moveTo(C + x + dx + r, C + y + dy); g.arc(C + x + dx, C + y + dy, r, 0, TAU); } };
  shape(3.4, 0, 0); fill(g, tone(col, -0.62));
  shape(0, 0, 0); fill(g, tone(col, -0.26));
  g.save(); shape(0, 0, 0); g.clip();
  // 下は暗く、左上ほど明るい葉を重ねる
  for (let i = 0; i < 230; i++) {
    const x = C + (hash(i, v + 1) - 0.5) * R * 2.2, y = C + (hash(v + 2, i) - 0.5) * R * 2.1;
    const lit = ((C - x) * 0.45 + (C - y)) / R + (hash(i, i) - 0.5) * 0.8;
    oval(g, x, y, 6.4, 3.4, hash(i, v + 3) * PI); fill(g, tone(col, lit > 0.7 ? 0.34 : lit > 0.25 ? 0.14 : lit > -0.25 ? -0.04 : -0.22));
  }
  oval(g, C - 13, C - 20, 17, 11, -0.5); fill(g, 'rgba(255,255,220,0.16)');
  g.restore();
  cache.set(key, cv); return cv;
}

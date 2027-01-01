// inst.js — 楽器と打ちものを計算で作る(DOM に触らない。Worker でも node でも同じ音になる)
export const SR = 32000;
const { sin, cos, exp, min, max, abs, floor, round, tanh, PI, sqrt } = Math, TAU = PI * 2;
export const mtof = m => 440 * 2 ** ((m - 69) / 12);
export const rnd = seed => { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; }; };
export const buf = sec => new Float32Array(floor(sec * SR));

// ---- 小さな道具 ----
export function lowpass(d, fc) { const k = 1 - exp(-TAU * fc / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * k; d[i] = y; } return d; }
export function highpass(d, fc) { const k = exp(-TAU * fc / SR); let y = 0, x0 = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y = k * (y + x - x0); x0 = x; d[i] = y; } return d; }
export function bandpass(d, f, q) { const w = TAU * min(f, SR * 0.45) / SR, al = sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d; }
export const add = (out, d, at = 0, g = 1) => { const o = floor(at * SR); for (let i = 0; i < d.length && i + o < out.length; i++) out[i + o] += d[i] * g; return out; };
export function noise(sec, decay, seed = 1) { const d = buf(sec), r = rnd(seed); for (let i = 0; i < d.length; i++) d[i] = r() * exp(-i / SR / decay); return d; }
export function fadeTail(d, sec = 0.03) { const n = min(d.length, floor(sec * SR)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; }
/** 大きさをそろえる: 頭の部分の実効値を rms に。山は 0.9 まで */
export function level(d, rms = 0.16, sec = 0.4) { const n = min(d.length, floor(sec * SR)); let e = 0, p = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; for (const v of d) p = max(p, abs(v)); const k = min(rms / sqrt(e / n + 1e-12), 0.9 / (p + 1e-9)); for (let i = 0; i < d.length; i++) d[i] *= k; return d; }
/** 周波数が f0 から f1 へ動く正弦波 */
export function sweep(sec, f0, f1, decay, attack = 0.004, harm = [1]) { const d = buf(sec); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, f = f0 * (f1 / f0) ** (t / sec); p += TAU * f / SR; let v = 0; harm.forEach((a, h) => { if (a && f * (h + 1) < SR * 0.45) v += a * sin(p * (h + 1)); }); d[i] = v * min(1, t / attack) * exp(-t / decay); } return fadeTail(d, 0.01); }
/** 減衰する部分音の重ね [周波数, 大きさ, 減衰秒] */
export function partials(sec, list, attack = 0.002) { const d = buf(sec); for (const [f, a, k] of list) { if (f > SR * 0.46) continue; const w = TAU * f / SR, c = 2 * cos(w), g = exp(-1 / (SR * k)); let y1 = sin(-w), y2 = sin(-2 * w), e = a; for (let i = 0; i < d.length && e > 1e-4; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[i] += y * e * min(1, i / (attack * SR)); e *= g; } } return d; }

// ---- 弾く弦: 倍音ごとに減り方を変える(高い倍音ほど早く消える) ----
function pluck(m, { sec, t60, pos, n, roll, click, clickF, body = [], seed, rms }) {
  const f = mtof(m), k = (262 / f) ** 0.4, list = [];
  for (let h = 1; h <= n; h++) { const hf = f * h * sqrt(1 + 0.00003 * h * h); list.push([hf, abs(sin(h * PI * pos)) / h ** roll + 0.004, (t60 * k / 6.9) / h ** 0.75]); }
  const d = partials(min(sec, max(0.5, sec * k)), list);
  add(d, bandpass(noise(0.03, 0.004, seed + m), clickF, 0.9), 0, click);
  const o = Float32Array.from(d, v => v * 0.8);
  for (const [bf, q, g] of body) add(o, bandpass(Float32Array.from(d), bf, q), 0, g);
  return fadeTail(level(o, rms, 0.3), 0.15);
}
const harp = m => pluck(m, { sec: 2.8, t60: 3.2, pos: 0.21, n: 14, roll: 1.25, click: 0.25, clickF: 2600, body: [[220, 3, 0.35], [520, 4, 0.25]], seed: 11, rms: 0.15 });
const lute = m => pluck(m, { sec: 1.9, t60: 2.1, pos: 0.13, n: 18, roll: 1.0, click: 0.55, clickF: 3400, body: [[190, 4, 0.5], [390, 5, 0.45], [1100, 4, 0.2]], seed: 23, rms: 0.14 });
const pizz = m => pluck(m, { sec: 1.4, t60: 1.6, pos: 0.25, n: 9, roll: 1.35, click: 0.35, clickF: 1200, body: [[110, 3, 0.6], [260, 4, 0.4]], seed: 31, rms: 0.2 });

// ---- 鳴りもの ----
const bells = (m, list, sec, rms, click = 0, seed = 1) => { const f = mtof(m), k = (523 / f) ** 0.3, d = partials(sec, list.map(([r, a, t]) => [f * r, a, t * k])); if (click) add(d, bandpass(noise(0.02, 0.003, seed + m), min(9000, f * 5), 1.4), 0, click); return fadeTail(level(d, rms, 0.25), 0.2); };
const celesta = m => bells(m, [[1, 1, 0.55], [2, 0.18, 0.25], [3.01, 0.12, 0.16], [5.4, 0.05, 0.05]], 1.8, 0.14, 0.15, 41);
const musicbox = m => bells(m, [[1, 1, 0.75], [2.76, 0.3, 0.2], [5.4, 0.12, 0.07], [2.002, 0.08, 0.4]], 2.2, 0.13, 0.3, 43);
const glock = m => bells(m, [[1, 1, 0.9], [2.76, 0.45, 0.3], [5.4, 0.22, 0.12], [8.9, 0.08, 0.05]], 2.4, 0.12, 0.25, 47);
const marimba = m => bells(m, [[1, 1, 0.28], [3.93, 0.28, 0.06], [9.2, 0.07, 0.025]], 1.1, 0.17, 0.4, 53);

// ---- 吹く: 倍音の重ね + 息 + 遅れて入るゆれ ----
const TN = 2048;
const table = (f, amps) => { const t = new Float32Array(TN + 1); amps.forEach((a, h) => { if (a && (h + 1) * f < SR * 0.45) for (let i = 0; i <= TN; i++) t[i] += a * sin(TAU * (h + 1) * i / TN); }); return t; };
const look = (t, p) => { const x = (p - floor(p)) * TN, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); };
function wind(m, { amps, breath, bq, vib, hz, vibAt, att, scoop, seed, rms }) {
  const f = mtof(m), d = buf(3.4), T = table(f, amps), air = bandpass(noise(3.4, 1e9, seed + m), f * 2, bq), r = rnd(seed * 3 + m); let p = 0, drift = 0;
  // ゆっくりした揺れは、平均を引いて音程がずれないようにする
  const wander = new Float32Array(d.length); let mean = 0;
  for (let i = 0; i < d.length; i++) { drift += (r() - drift) * 0.0008; wander[i] = drift; mean += drift; }
  mean /= d.length;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, late = min(1, max(0, t - vibAt) / 0.35), v = sin(TAU * hz * t) * late;
    p += f * 2 ** ((vib * v + (wander[i] - mean) * 30 - scoop * exp(-t / 0.03)) / 1200) / SR;
    d[i] = (look(T, p) * (1 + 0.06 * v) + air[i] * breath * (1 + 2 * exp(-t / 0.05))) * min(1, t / att);
  }
  return fadeTail(level(d, rms, 0.8), 0.2);
}
const flute = m => wind(m, { amps: [1, 0.28, 0.1, 0.04, 0.02], breath: 0.55, bq: 3, vib: 14, hz: 5.2, vibAt: 0.25, att: 0.045, scoop: 14, seed: 61, rms: 0.17 });
const ocarina = m => wind(m, { amps: [1, 0.05, 0.14, 0.01, 0.03], breath: 0.3, bq: 5, vib: 11, hz: 4.8, vibAt: 0.2, att: 0.03, scoop: 22, seed: 67, rms: 0.16 });
const clarinet = m => wind(m, { amps: [1, 0.03, 0.55, 0.05, 0.3, 0.05, 0.14, 0.03, 0.07], breath: 0.16, bq: 2, vib: 7, hz: 4.6, vibAt: 0.4, att: 0.05, scoop: 8, seed: 71, rms: 0.16 });
const horn = m => wind(m, { amps: [1, 0.72, 0.5, 0.32, 0.2, 0.12, 0.07, 0.04], breath: 0.06, bq: 2, vib: 5, hz: 4.4, vibAt: 0.5, att: 0.07, scoop: 20, seed: 73, rms: 0.17 });

// ---- のばす音: 少しずつ違う声の重ね。輪の長さに波の数をそろえて、つぎ目を出さない ----
function ensemble(m, { amps, form = () => 1, voices, len = 2.5, rms = 0.13 }) {
  // 輪の長さを、元の高さの波がちょうど整数個になるように決める
  const f = mtof(m), L = round(round(f * len) / f * SR), sec = L / SR, d = new Float32Array(L), h = [];
  for (let k = 1; k <= 24; k++) h.push(amps(k) * form(k * f));
  const T = table(f, h);
  const base = max(1, round(f * sec));
  voices.forEach(([cent, depth, vc, ph]) => { const cyc = base + Math.sign(cent) * round(base * (2 ** (abs(cent) / 1200) - 1)), dep = f * sec * (2 ** (depth / 1200) - 1) / (TAU * vc); for (let i = 0; i < L; i++) { const u = i / L; d[i] += look(T, cyc * u + ph + dep * sin(TAU * (vc * u + ph))); } });
  return level(d, rms, len);
}
const bump = (x, c, w, g) => g * exp(-(((x - c) / w) ** 2));
const VOICES = [[-9, 9, 11, 0.13], [-4, 11, 13, 0.57], [0, 8, 12, 0.31], [4, 10, 14, 0.79], [9, 9, 10, 0.92]];
const strings = m => ensemble(m, { amps: k => 1 / k ** 1.15, form: x => (0.5 + bump(x, 450, 250, 0.5) + bump(x, 1200, 500, 0.4) + bump(x, 2600, 900, 0.35)) / (1 + (x / 4500) ** 4), voices: VOICES });
const choir = m => ensemble(m, { amps: k => 1 / k ** 0.9, form: x => 0.06 + bump(x, 600, 150, 1) + bump(x, 1050, 180, 0.6) + bump(x, 2700, 350, 0.18), voices: VOICES });
const glass = m => ensemble(m, { amps: k => [0, 1, 0.08, 0.28, 0.03, 0.12][k] || 0, voices: [[-3, 3, 7, 0.2], [3, 4, 9, 0.6], [0, 2, 5, 0.9]], rms: 0.11 });

// ---- 打ちもの ----
const drum = (f, drop, dec, sec, nz, nzF, nzD, rms, seed) => { const d = sweep(sec, f * drop, f, dec, 0.002, [1, 0.25]); add(d, lowpass(noise(min(sec, nzD * 7), nzD, seed), nzF), 0, nz); return fadeTail(level(d, rms, 0.2), 0.05); };
const HITS = {
  kick: () => drum(52, 2.4, 0.13, 0.45, 0.4, 900, 0.006, 0.24, 81),
  frame: () => drum(108, 1.35, 0.16, 0.55, 0.7, 1800, 0.02, 0.19, 83),
  timp: () => drum(73, 1.12, 0.55, 1.6, 0.6, 600, 0.03, 0.22, 85),
  snare: () => { const d = highpass(noise(0.28, 0.06, 87), 1500); add(d, sweep(0.12, 240, 180, 0.04), 0, 0.5); return fadeTail(level(d, 0.14, 0.12), 0.05); },
  tamb: () => { const d = highpass(noise(0.22, 0.05, 89), 5200); add(d, partials(0.2, [[6300, 0.25, 0.06], [8100, 0.2, 0.05], [9700, 0.15, 0.04]])); return fadeTail(level(d, 0.08, 0.1), 0.05); },
  shaker: () => { const d = highpass(noise(0.12, 0.03, 91), 4200); for (let i = 0; i < d.length; i++) d[i] *= min(1, i / (0.012 * SR)); return fadeTail(level(d, 0.07, 0.08), 0.03); },
  clap: () => { const d = buf(0.25); for (const at of [0, 0.011, 0.023]) add(d, bandpass(noise(0.1, 0.022, 93 + at * 1000), 1400, 1.2), at, 1); return fadeTail(level(d, 0.13, 0.1), 0.05); },
  wood: () => fadeTail(level(partials(0.2, [[820, 1, 0.035], [1710, 0.4, 0.02]]), 0.11, 0.08), 0.02),
  triangle: () => fadeTail(level(partials(1.4, [[4150, 1, 0.5], [5930, 0.6, 0.35], [8430, 0.35, 0.2]]), 0.05, 0.3), 0.2),
  swell: () => { const d = highpass(noise(1.8, 1e9, 97), 3000); for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] *= t < 0.75 ? (t / 0.75) ** 2.4 : exp(-(t - 0.75) * 14); } return fadeTail(level(d, 0.06, 1.8), 0.1); },
  crash: () => { const d = highpass(noise(2, 0.5, 99), 2500); add(d, partials(1.6, [[3150, 0.1, 0.5], [4470, 0.08, 0.4], [6210, 0.07, 0.3]])); return fadeTail(level(d, 0.07, 0.5), 0.3); },
};

const span = (a, b, s) => { const L = []; for (let m = a; m <= b; m += s) L.push(m); return L; };
/** 楽器の一覧。zones = 作っておく高さ(間は再生の速さで埋める) / loop = のばす音 / att・rel = 立ち上がりと離したあと(秒) / min = 短く弾いても残る長さ */
export const INST = {
  harp: { make: harp, zones: span(40, 92, 4), rel: 0.35, min: 0.8 }, lute: { make: lute, zones: span(44, 84, 4), rel: 0.18, min: 0.45 }, pizz: { make: pizz, zones: span(28, 60, 4), rel: 0.12, min: 0.3 },
  celesta: { make: celesta, zones: span(60, 100, 4), rel: 0.4, min: 0.9 }, musicbox: { make: musicbox, zones: span(60, 100, 4), rel: 0.4, min: 1 }, glock: { make: glock, zones: span(72, 104, 4), rel: 0.4, min: 1 }, marimba: { make: marimba, zones: span(48, 88, 4), rel: 0.15, min: 0.4 },
  flute: { make: flute, zones: span(60, 96, 4), rel: 0.1, min: 0.08 }, ocarina: { make: ocarina, zones: span(60, 92, 4), rel: 0.09, min: 0.08 }, clarinet: { make: clarinet, zones: span(50, 86, 4), rel: 0.1, min: 0.08 }, horn: { make: horn, zones: span(41, 77, 4), rel: 0.16, min: 0.1 },
  strings: { make: strings, zones: span(36, 88, 4), loop: true, att: 0.22, rel: 0.45 }, choir: { make: choir, zones: span(48, 84, 4), loop: true, att: 0.4, rel: 0.6 }, glass: { make: glass, zones: span(60, 96, 4), loop: true, att: 0.5, rel: 0.9 },
};
for (const k in HITS) INST[k] = { make: HITS[k], zones: [60], hit: true, rel: 0.1, min: 0 };
export const makeZone = (k, m) => INST[k].make(m);

/** 部屋の響き(左右で違う、だんだん暗くなる雑音) */
export function room(sr = SR, sec = 1.8) {
  const out = [0, 1].map(c => { const r = rnd(101 + c * 37), d = new Float32Array(floor(sr * sec)); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; y += (r() - y) * (0.6 * exp(-t * 1.8) + 0.07); d[i] = y * exp(-t * 6.9 / sec) * min(1, t / 0.012); } for (const [ms, g] of [[13, 0.5], [23, -0.38], [31, 0.3], [47, -0.22]]) d[floor(sr * (ms + c * 3.7) / 1000)] += g; return d; });
  let e = 0; for (const d of out) for (const v of d) e += v * v; const g = 1 / sqrt(e / 2); for (const d of out) for (let i = 0; i < d.length; i++) d[i] *= g; return out;
}

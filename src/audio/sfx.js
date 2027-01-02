// sfx.js — 効果音(計算で作る。DOM に触らない)。大きさは種類ごとの目標にそろえる
import { SR, buf, add, noise, lowpass, highpass, bandpass, sweep, partials, fadeTail, rnd, mtof, makeZone } from './inst.js';
const { sin, exp, min, max, abs, sqrt, floor, PI, pow } = Math;

// ---- 部品 ----
const S = (d, sec, ...layers) => { for (const [x, at = 0, g = 1] of layers) add(d, x, at, g); return d; };
const mix = (sec, ...layers) => S(buf(sec), sec, ...layers);
const tone = (f0, f1, dec, sec = dec * 5, harm = [1], att = 0.004) => sweep(sec, f0, f1, dec, att, harm);
const puff = (f, q, dec, sec = dec * 6, seed = 1) => bandpass(noise(sec, dec, seed), f, q);
const hiss = (f, dec, sec = dec * 6, seed = 2) => highpass(noise(sec, dec, seed), f);
const thud = (f, dec, seed = 3) => mix(dec * 5, [tone(f * 2.2, f, dec, dec * 5, [1, 0.3], 0.002)], [lowpass(noise(dec * 2, dec * 0.35, seed), f * 9), 0, 0.8]);
/** 風を切る音: 帯域を動かしながら膨らんで消える */
function whoosh(sec, f0, f1, q, seed = 4) { const d = noise(sec, 1e9, seed), out = buf(sec), n = 24; for (let k = 0; k < n; k++) { const a = floor(k * d.length / n), b = floor((k + 1) * d.length / n), seg = bandpass(d.slice(max(0, a - 200), b), f0 * pow(f1 / f0, k / (n - 1)), q); for (let i = a; i < b; i++) out[i] = seg[i - max(0, a - 200)] * pow(sin(PI * i / d.length), 1.5); } return out; }
const ring = (f, dec, sec = dec * 4) => partials(sec, [[f, 1, dec], [f * 2.76, 0.4, dec * 0.4], [f * 5.4, 0.18, dec * 0.2]]);
const metal = (f, dec) => partials(dec * 4, [[f, 1, dec], [f * 1.47, 0.7, dec * 0.8], [f * 2.09, 0.6, dec * 0.6], [f * 2.93, 0.4, dec * 0.4], [f * 4.1, 0.25, dec * 0.25]]);
/** 楽器の音をそのまま使う */
const note = (inst, m, sec) => { const z = makeZone(inst, m), d = z.slice(0, floor(min(sec, z.length / SR) * SR)); return fadeTail(d, min(0.1, sec / 3)); };
const run = (inst, notes, gap, len) => mix(gap * notes.length + len, ...notes.map((m, i) => [note(inst, m, len), i * gap]));
const bubbles = (n, sec, lo, hi, seed) => { const r = rnd(seed), out = buf(sec + 0.15); for (let i = 0; i < n; i++) { const f = lo + abs(r()) * (hi - lo); add(out, tone(f, f * 1.9, 0.025, 0.09), abs(r()) * sec, 0.4 + abs(r()) * 0.6); } return out; };
const crackle = (n, sec, f, seed) => { const r = rnd(seed), out = buf(sec + 0.05); for (let i = 0; i < n; i++) add(out, puff(f * (0.6 + abs(r())), 2, 0.004, 0.03, seed + i), abs(r()) * sec, 0.4 + abs(r())); return out; };

// ---- 属性 ----
const ELEM = {
  fire: p => mix(0.6, [whoosh(0.4, 300 * p, 1800 * p, 0.8, 11)], [crackle(18, 0.45, 2200 * p, 13), 0.05, 0.7], [thud(80 * p, 0.09), 0.02, 0.7]),
  ice: p => mix(0.7, [ring(2100 * p, 0.14), 0, 0.5], [ring(3150 * p, 0.1), 0.04, 0.4], [ring(2640 * p, 0.16), 0.09, 0.4], [hiss(6000, 0.07), 0, 0.5]),
  bolt: p => mix(0.5, [hiss(2500, 0.025), 0, 1], [tone(2400 * p, 120, 0.07, 0.3, [1, 0.6, 0.5, 0.4, 0.3]), 0, 0.6], [crackle(12, 0.3, 4200 * p, 17), 0.03, 0.9]),
  wind: p => mix(0.7, [whoosh(0.6, 500 * p, 2600 * p, 2.5, 19)], [whoosh(0.45, 900 * p, 1500 * p, 5, 21), 0.12, 0.6]),
};
// ---- 杖の型: 振る音と当たる音 ----
const SWING = { staff: [600, 1600, 1.2], blade: [2000, 5200, 2.2], spear: [900, 4200, 3], hammer: [180, 700, 0.9], baton: [1200, 2800, 4] };
const tick = (f, p) => puff(f * p, 2.5, 0.012);
const HIT = {
  staff: p => mix(0.4, [thud(150 * p, 0.05), 0, 0.7], [ring(880 * p, 0.07), 0, 0.5], [tick(2700, p), 0, 1.3]),
  blade: p => mix(0.35, [hiss(3500, 0.035), 0, 0.9], [metal(1900 * p, 0.07), 0.005, 0.5], [thud(170 * p, 0.03), 0, 0.6]),
  spear: p => mix(0.35, [puff(3000 * p, 2, 0.022), 0, 1.6], [thud(130 * p, 0.04), 0.012, 0.55], [metal(2500 * p, 0.04), 0, 0.3]),
  hammer: p => mix(0.7, [thud(62 * p, 0.14), 0, 0.8], [tick(2300, p), 0, 1.1], [puff(420 * p, 0.8, 0.07), 0, 0.8], [metal(310 * p, 0.12), 0.01, 0.3]),
  baton: p => mix(0.5, [ring(1318 * p, 0.1), 0, 0.6], [ring(1760 * p, 0.09), 0.035, 0.5], [thud(190 * p, 0.03), 0, 0.5]),
};
// ---- 足音 ----
const STEP = {
  grass: p => mix(0.12, [puff(1500 * p, 0.7, 0.018), 0, 1], [thud(120 * p, 0.012), 0, 0.5]),
  stone: p => mix(0.12, [puff(2800 * p, 1.8, 0.008), 0, 1], [thud(160 * p, 0.015), 0, 0.7]),
  wood: p => mix(0.14, [partials(0.12, [[320 * p, 1, 0.022], [690 * p, 0.5, 0.014]])], [puff(1800, 1, 0.006), 0, 0.5]),
  water: p => mix(0.22, [puff(1100 * p, 1, 0.035), 0, 1], [bubbles(3, 0.08, 500, 900, 23), 0.01, 0.8]),
  sand: p => mix(0.16, [hiss(2200 * p, 0.032), 0, 1]),
  snow: p => mix(0.16, [puff(3600 * p, 0.6, 0.012), 0, 1], [puff(900 * p, 2, 0.03), 0.02, 0.8]),
};
const GATHER = {
  bush: (p, tool) => mix(0.45, [puff(3200 * p, 0.8, 0.05), 0, 1], [puff(2100 * p, 1, 0.04), 0.09, 0.8], ...(tool ? [[whoosh(0.18, 2500, 6000, 3, 25), 0, 1], [metal(3300 * p, 0.05), 0.08, 0.4]] : [])),
  tree: (p, tool) => mix(0.5, [thud(210 * p, 0.04)], [puff(2600, 0.8, 0.07), 0.06, 0.5], ...(tool ? [[thud(140 * p, 0.07), 0.01, 1], [crackle(6, 0.06, 1500, 27), 0.01, 0.7]] : [])),
  rock: (p, tool) => mix(0.5, [puff(1900 * p, 2, 0.02), 0, 1], [thud(110 * p, 0.04), 0, 0.7], [crackle(5, 0.2, 2600, 29), 0.06, 0.6], ...(tool ? [[metal(2100 * p, 0.09), 0, 0.7]] : [])),
  water: (p, tool) => mix(0.55, [puff(900 * p, 0.8, 0.09), 0, 1], [bubbles(6, 0.25, 420, 1100, 31), 0.05, 1], ...(tool ? [[whoosh(0.25, 600, 1800, 1.5, 33), 0, 0.9]] : [])),
};
// ---- 奥義 ----
const common = p => mix(0.7, [whoosh(0.45, 400, 3600, 2, 35)], [run('glock', [86, 88, 93], 0.05, 0.4), 0.12, 0.5]);
const ART = {
  reap: p => mix(1.1, [common(p)], [whoosh(0.3, 5000, 900, 3, 37), 0.35, 1], [thud(90, 0.1), 0.5, 1], [run('celesta', [74, 76, 81, 86], 0.06, 0.5), 0.6, 0.7]),
  fireflies: p => mix(1.2, [common(p)], ...[0, 1, 2, 3, 4, 5].map(i => [ring(1500 + i * 330, 0.09), 0.3 + i * 0.085, 0.4]), [ELEM.wind(1.4), 0.3, 0.6]),
  quake: p => mix(1.4, [common(p), 0, 0.7], [thud(38, 0.3), 0.35, 1], [lowpass(noise(1, 0.3, 39), 260), 0.35, 1.2], [crackle(20, 0.6, 700, 41), 0.4, 0.8]),
  harpoon: p => mix(0.9, [whoosh(0.35, 700, 6000, 5, 43)], [metal(900, 0.14), 0.34, 0.7], [thud(100, 0.09), 0.34, 1]),
  haze: p => mix(1.4, [common(p), 0, 0.7], [ELEM.fire(0.7), 0.25, 1], [ELEM.fire(1), 0.5, 0.9], [ELEM.fire(1.3), 0.75, 0.7]),
  chorus: p => mix(1.4, [run('glock', [81, 86, 88, 93, 98], 0.09, 0.9)], [run('celesta', [69, 74, 76, 81], 0.09, 0.9), 0.04, 0.8], [ring(2349, 0.3), 0.5, 0.5]),
  mirror: p => mix(1.3, [note('glass', 81, 1.2), 0, 1], [note('glass', 88, 1.1), 0.08, 0.8], [ring(2800, 0.22), 0.2, 0.5], [ring(2805, 0.22), 0.42, 0.35]),
  icebind: p => mix(1.2, [ELEM.ice(0.8), 0, 1], [ELEM.ice(1.2), 0.2, 0.8], [note('glass', 93, 0.8), 0.35, 0.6], [crackle(14, 0.4, 5200, 45), 0.3, 0.7]),
  roar: p => mix(1.5, [tone(190, 70, 0.4, 1.3, [1, 0.8, 0.7, 0.55, 0.4, 0.3], 0.08), 0, 1], [tone(196, 66, 0.4, 1.3, [1, 0.6, 0.5, 0.4], 0.1), 0, 0.7], [puff(600, 0.7, 0.35, 1.3, 47), 0.05, 1]),
  meteors: p => mix(1.6, [common(p), 0, 0.6], ...[0, 1, 2, 3].map(i => [mix(0.4, [tone(2600 - i * 260, 300, 0.09, 0.3, [1, 0.3])], [thud(85 + i * 12, 0.07), 0.14, 1], [hiss(4000, 0.05), 0.14, 0.6]), 0.3 + i * 0.22, 1])),
};

// ---- 一覧: 名前 → [目標の大きさ dB, 作り方(高さの倍率), 変種の数] ----
const UI = -32, MID = -24, BIG = -17;
const L = {
  move: [-27, p => tone(1250 * p, 1250 * p, 0.012, 0.06, [1, 0.2]), 3],
  ok: [-30, p => mix(0.2, [note('marimba', 81, 0.14)], [note('marimba', 88, 0.14), 0.045, 0.9])],
  back: [-26, p => mix(0.2, [note('marimba', 76, 0.12)], [note('marimba', 69, 0.14), 0.045, 0.9])],
  deny: [-23, p => mix(0.24, [tone(233, 220, 0.035, 0.1, [1, 0, 0.5, 0, 0.5, 0, 0.35])], [tone(196, 185, 0.04, 0.12, [1, 0, 0.5, 0, 0.5, 0, 0.35]), 0.1], [puff(1300, 2, 0.02), 0, 0.5], [puff(1100, 2, 0.02), 0.1, 0.5])],
  page: [UI, p => mix(0.18, [whoosh(0.16, 2200 * p, 4800 * p, 0.8, 49)]), 2],
  equip: [-23.5, p => mix(0.35, [metal(1500, 0.06), 0, 0.5], [puff(900, 1, 0.04), 0, 0.8], [note('harp', 74, 0.3), 0.04, 0.7])],
  buy: [-27, p => mix(0.4, [metal(2900, 0.07), 0, 0.6], [metal(3400, 0.09), 0.08, 0.6])],
  learn: [MID, p => run('celesta', [74, 81, 86], 0.08, 0.5)],
  idea: [MID, p => run('musicbox', [81, 86, 88, 93], 0.07, 0.7)],
  levelup: [BIG, p => mix(1.3, [run('harp', [62, 64, 69, 74, 76, 81, 86], 0.06, 0.8)], [note('glock', 93, 0.9), 0.42, 0.7])],
  // 調合
  put_fire: [MID, p => mix(0.4, [bubbles(2, 0.04, 500 * p, 700 * p, 51)], [crackle(8, 0.16, 2400 * p, 53), 0.05, 0.7], [note('marimba', 74, 0.25), 0, 0.8]), 3],
  put_ice: [MID, p => mix(0.5, [bubbles(2, 0.04, 500 * p, 700 * p, 55)], [ring(2093 * p, 0.09), 0.03, 0.5], [note('marimba', 81, 0.25), 0, 0.8]), 3],
  put_bolt: [MID, p => mix(0.4, [bubbles(2, 0.04, 500 * p, 700 * p, 57)], [crackle(5, 0.08, 5000 * p, 59), 0.03, 0.9], [note('marimba', 76, 0.25), 0, 0.8]), 3],
  put_wind: [MID, p => mix(0.45, [bubbles(2, 0.04, 500 * p, 700 * p, 61)], [whoosh(0.28, 900 * p, 2600 * p, 2, 63), 0.02, 0.6], [note('marimba', 76, 0.25), 0, 0.8]), 3],
  remove: [-27, p => tone(700, 260, 0.06, 0.25, [1, 0.2])],
  link: [MID, p => mix(0.8, [note('glass', 86, 0.7)], [note('celesta', 93, 0.4), 0.05, 0.7])],
  star: [MID, p => mix(0.6, [note('glock', 88 , 0.4)], [note('glock', 93, 0.45), 0.07, 0.9])],
  stir: [MID, p => mix(1.6, [bubbles(26, 1.35, 260, 900, 65)], ...[0, 1, 2].map(i => [whoosh(0.5, 300, 800, 1.2, 67 + i), i * 0.45, 0.55]))],
  rise: [MID, p => mix(0.9, [tone(220, 880, 0.5, 0.8, [1, 0.3], 0.25)], [bubbles(14, 0.7, 600, 1800, 71), 0, 0.7])],
  done1: [BIG, p => mix(1, [run('celesta', [81, 86, 88], 0.09, 0.6)], [puff(1200, 0.6, 0.12), 0, 0.25])],
  done2: [BIG, p => mix(1.2, [run('celesta', [74, 76, 81, 86], 0.08, 0.8)], [run('harp', [62, 69, 74], 0.08, 0.8), 0, 0.7])],
  done3: [BIG, p => mix(1.7, [run('celesta', [74, 76, 81, 86, 88], 0.07, 1)], [run('harp', [50, 62, 69, 74, 76], 0.07, 1), 0, 0.8], [run('glock', [93, 98], 0.12, 0.9), 0.45, 0.6], [makeZone('swell', 60).slice(SR * 0.6), 0, 0.3])],
  great: [BIG, p => mix(1.8, [run('glock', [86, 88, 93, 98, 100], 0.06, 0.8)], [run('harp', [50, 57, 62, 64, 69, 74], 0.045, 1.2), 0, 0.9], [makeZone('crash', 60), 0.3, 0.5])],
  gem: [MID, p => mix(0.9, [ring(2637, 0.18), 0, 0.6], [ring(3520, 0.14), 0.09, 0.5], [note('glass', 88, 0.8), 0.05, 0.8])],
  // 戦闘
  ...Object.fromEntries(Object.entries(SWING).map(([k, [a, b, q]], i) => [`swing_${k}`, [-27, p => whoosh(k === 'hammer' ? 0.34 : 0.2, a * p, b * p, q, 73 + i), 3]])),
  ...Object.fromEntries(Object.entries(HIT).map(([k, f]) => [`hit_${k}`, [k === 'hammer' ? -19 : -22, f, 3]])),
  ...Object.fromEntries(Object.entries(ELEM).map(([k, f]) => [`elem_${k}`, [-22, f, 2]])),
  crit: [BIG, p => mix(0.5, [metal(2400 * p, 0.09), 0, 0.8], [thud(90, 0.08), 0, 1], [hiss(5000, 0.04), 0, 0.6]), 2],
  weak: [-21, p => mix(0.45, [note('glock', 93, 0.3)], [note('glock', 98, 0.35), 0.05]), 2],
  guard: [-22, p => mix(0.4, [metal(780 * p, 0.08), 0, 0.6], [thud(140, 0.04), 0, 0.5], [puff(2600 * p, 2.5, 0.016), 0, 1.2]), 2],
  block: [-22, p => mix(0.35, [metal(1150 * p, 0.06), 0, 0.8], [puff(2000, 1.5, 0.02), 0, 0.6]), 3],
  dodge: [MID, p => mix(0.3, [whoosh(0.22, 3600 * p, 1200 * p, 2.5, 83)], [note('flute', 91, 0.12), 0.08, 0.4]), 2],
  barrier: [MID, p => mix(0.7, [note('glass', 74, 0.65)], [note('glass', 81, 0.6), 0.03, 0.8])],
  buff: [MID, p => run('celesta', [76, 81, 86, 88], 0.05, 0.35)],
  heal: [MID, p => mix(0.9, [run('harp', [74, 76, 81, 86], 0.07, 0.6)], [note('glass', 88, 0.7), 0.1, 0.4])],
  cure: [MID, p => mix(0.8, [run('celesta', [81, 88, 93], 0.09, 0.5)], [hiss(6000, 0.12), 0, 0.15])],
  st_burn: [MID, p => crackle(22, 0.4, 2000 * p, 85), 2],
  st_poison: [-21, p => mix(0.6, [bubbles(9, 0.4, 150 * p, 420 * p, 87)], [tone(300, 160, 0.15, 0.4, [1, 0.5]), 0, 0.3]), 2],
  st_freeze: [MID, p => mix(0.6, [crackle(10, 0.18, 5600 * p, 89)], [ring(2350 * p, 0.16), 0.1, 0.8]), 2],
  st_para: [-20, p => mix(0.5, ...[0, 1, 2, 3].map(i => [tone(90 * p, 85, 0.025, 0.07, [1, 0.8, 0.7, 0.6, 0.5, 0.4]), i * 0.09])), 2],
  st_sleep: [MID, p => mix(0.9, [note('ocarina', 76, 0.35)], [note('ocarina', 69, 0.5), 0.3, 0.8])],
  dot: [-24, p => mix(0.25, [bubbles(3, 0.08, 220 * p, 420 * p, 91)], [thud(130, 0.025), 0, 0.5]), 3],
  break: [BIG, p => mix(0.9, [crackle(16, 0.12, 3800, 93), 0, 1], [metal(620, 0.16), 0, 0.5], [thud(55, 0.16), 0.02, 1], [tone(1400, 200, 0.12, 0.4, [1, 0.4]), 0, 0.5])],
  down: [-21.5, p => mix(0.55, [tone(1400 * p, 220, 0.12, 0.4, [1, 0.4])], [puff(2200, 1.5, 0.05), 0.12, 0.9]), 3],
  hurt: [-22, p => mix(0.35, [thud(105 * p, 0.06)], [puff(850 * p, 1, 0.035), 0, 0.7], [puff(1900 * p, 2, 0.022), 0, 1.7]), 3],
  hurt_big: [BIG, p => mix(0.9, [thud(48 * p, 0.2)], [puff(500 * p, 0.6, 0.14), 0, 0.9], [tone(220, 60, 0.18, 0.6, [1, 0.6, 0.4]), 0, 0.5]), 2],
  encounter: [-19, p => mix(0.9, [run('horn', [62, 69], 0.11, 0.45)], [makeZone('timp', 60), 0, 0.8], [whoosh(0.3, 500, 4000, 2, 95), 0, 0.5])],
  boss_appear: [BIG, p => mix(2.6, [makeZone('timp', 60), 0, 1], [makeZone('timp', 60), 0.45, 1], [makeZone('crash', 60), 0.9, 0.9], [note('horn', 45, 1.7), 0.9, 1], [note('horn', 52, 1.7), 0.9, 0.7], [note('choir', 57, 1.7), 0.9, 0.9], [thud(36, 0.5), 0.9, 1])],
  item_use: [MID, p => mix(0.35, [whoosh(0.22, 700, 2200 * p, 1.5, 97)], [metal(2000, 0.035), 0, 0.3]), 2],
  burst: [BIG, p => mix(0.9, [thud(52 * p, 0.18)], [lowpass(noise(0.8, 0.16, 99), 2400 * p), 0, 1], [crackle(14, 0.35, 1800, 101), 0.08, 0.6]), 3],
  ally_attack: [-23, p => mix(0.3, [whoosh(0.16, 800 * p, 2400 * p, 2, 103)], [thud(200 * p, 0.03), 0.1, 0.9]), 3],
  ally_skill: [-22, p => mix(0.5, [note('marimba', 69, 0.3)], [note('marimba', 76, 0.35), 0.07], [thud(100, 0.07), 0.14, 0.9]), 2],
  ally_guard: [-22, p => mix(0.6, [metal(560, 0.12), 0, 0.6], [note('horn', 57, 0.35), 0, 0.8])],
  ally_heal: [MID, p => run('ocarina', [81, 86, 88], 0.08, 0.3)],
  ally_down: [MID, p => run('clarinet', [69, 65, 60], 0.13, 0.35)],
  revive: [BIG, p => mix(1.6, [note('choir', 69, 1.5)], [run('harp', [57, 64, 69, 76, 81, 88], 0.08, 0.9), 0.1, 0.9])],
  flee: [MID, p => mix(0.6, ...[0, 1, 2, 3, 4].map(i => [STEP.grass(1 + i * 0.06), i * 0.085, 1 - i * 0.16]))],
  cc_full: [-27, p => run('glock', [93, 100], 0.05, 0.25)],
  ...Object.fromEntries(Object.entries(ART).map(([k, f]) => [`art_${k}`, [BIG, f]])),
  enemy_attack: [-23, p => mix(0.4, [whoosh(0.3, 900 * p, 2600 * p, 1.4, 113)], [whoosh(0.22, 2000 * p, 3000 * p, 4, 115), 0.05, 0.8], [tone(150 * p, 90, 0.09, 0.3, [1, 0.6, 0.4, 0.3], 0.05), 0, 0.5]), 3],
  skip: [-20, p => mix(0.45, [tone(880 * p, 620, 0.07, 0.2, [1, 0.5, 0.4, 0.2])], [tone(660 * p, 440, 0.09, 0.25, [1, 0.5, 0.4, 0.2]), 0.16]), 2],
  // 探索
  ...Object.fromEntries(Object.keys(GATHER).flatMap(k => [[`gather_${k}`, [-23, p => GATHER[k](p, false), 3]], [`gather_${k}_tool`, [-21.5, p => GATHER[k](p, true), 3]]])),
  ...Object.fromEntries(Object.entries(STEP).map(([k, f]) => [`step_${k}`, [k === 'stone' || k === 'wood' ? -27.5 : k === 'grass' ? -29.5 : k === 'water' ? -27.5 : -31.5, f, 4]])),
  get: [MID, p => run('marimba', [81, 86], 0.075, 0.3)],
  chest: [BIG, p => mix(1.3, [thud(180, 0.04), 0, 0.6], [tone(180, 320, 0.12, 0.25, [1, 0.5, 0.3]), 0.02, 0.35], [run('celesta', [74, 81, 86, 88, 93], 0.07, 0.8), 0.22, 1])],
  obstacle: [BIG, p => mix(1.1, [thud(46, 0.22)], [lowpass(noise(0.9, 0.22, 105), 1100), 0, 1], [crackle(22, 0.6, 900, 107), 0.05, 0.9])],
  travel: [MID, p => mix(1.1, [whoosh(0.9, 300, 3200, 1.5, 109)], [run('glass', [74, 81, 86], 0.16, 0.7), 0.1, 0.8])],
  gate: [BIG, p => mix(1.4, [lowpass(noise(1.1, 0.5, 111), 420), 0, 1], [thud(55, 0.2), 0.75, 1], [run('horn', [57, 64, 69], 0.14, 0.7), 0.3, 0.6])],
};

export const SFX = Object.keys(L);
/** 音の高さがある音。高さはゆらさず、曲の調に合わせて移す */
export const TUNED = /^(ok|back|link|star|learn|idea|done|great|levelup|barrier|buff|heal|cure|revive|chest|get|ally_heal|st_sleep|cc_full|gem|put_|weak|art_)/;
export const variants = name => L[name]?.[2] || 1;
export const targetDb = name => L[name][0];
const rms50 = d => { const w = floor(SR * 0.05); let best = 0, s = 0; for (let i = 0; i < d.length; i++) { s += d[i] * d[i]; if (i >= w) s -= d[i - w] * d[i - w]; best = max(best, s); } return sqrt(max(0, best) / w); };
/** 名前と変種から音を作る。seGain = 鳴らすときの音量(目標の大きさはこの音量をかけた値) */
export function render(name, v = 0, seGain = 0.8) {
  const [db, make] = L[name], d = make([1, 0.94, 1.065, 0.9][v % 4] * 1);
  const out = fadeTail(Float32Array.from(d), 0.01);
  // 楽器の音を使う音は高さの倍率が効かないので、再生の速さで変種を作る
  const rate = TUNED.test(name) ? 1 : [1, 0.965, 1.04, 0.93][v % 4], res = new Float32Array(floor(out.length / rate));
  for (let i = 0; i < res.length; i++) { const x = i * rate, j = floor(x); res[i] = (out[j] || 0) + ((out[j + 1] || 0) - (out[j] || 0)) * (x - j); }
  const k = pow(10, db / 20) / (rms50(res) * seGain + 1e-9); let p = 0;
  for (const x of res) p = max(p, abs(x));
  const g = min(k, 0.95 / (p * seGain + 1e-9));
  for (let i = 0; i < res.length; i++) res[i] *= g;
  return res;
}

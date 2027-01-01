// score.js — 譜の読み取り。曲 → 音の並び(拍の単位)
import { INST, rnd } from './inst.js';
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const midiOf = s => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('音名: ' + s); return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const QUAL = { '': [0, 4, 7], '7sus4': [0, 5, 7, 10], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], add9: [0, 4, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], m7b5: [0, 3, 6, 10], madd9: [0, 3, 7, 14] };
export function chordOf(s) {
  const m = /^([A-G])([#b]?)(maj7|m7b5|madd9|7sus4|m7|m6|sus4|sus2|dim|add9|m|7|6)?(?:\/([A-G])([#b]?))?$/.exec(s);
  if (!m) throw new Error('和音: ' + s);
  const pc = (l, a) => (NOTE[l.toLowerCase()] + (a === '#' ? 1 : a === 'b' ? 11 : 0)) % 12;
  const root = pc(m[1], m[2]);
  return { root, tones: QUAL[m[3] || ''], bass: m[4] ? pc(m[4], m[5]) : root, name: s };
}
/**
 * "d5:1.5 e5 r:1 | ..." → [{t, d, m, ...}]。長さの指定がなければ半拍。小節の長さが合わなければ errs に入れる。
 * 音名の前: ~ 前の音からなめらかに / (e5) 前打音。長さの後: ! 強く / ? 弱く / ' 短く切る
 */
export function parseMel(text, meter, errs, where) {
  const out = []; let bar = 0;
  for (const chunk of text.split('|').map(x => x.trim()).filter(Boolean)) {
    let t = 0;
    for (const tok of chunk.split(/\s+/)) {
      const q = /^(~)?(?:\(([a-g][#b]?\d)\))?([a-g][#b]?\d|r)(?::([\d.]+))?([!?'])?$/.exec(tok);
      if (!q) { errs.push(`${where}: 読めない音 ${tok}`); continue; }
      const [, slur, grace, n, len, mark] = q, d = len ? +len : 0.5;
      if (n !== 'r') out.push({ t: bar * meter + t, d, m: midiOf(n), ...(slur ? { slur: true } : {}), ...(grace ? { grace: midiOf(grace) } : {}), ...(mark === '!' ? { acc: 1.12 } : mark === '?' ? { acc: 0.72 } : {}), ...(mark === "'" ? { stac: true } : {}) });
      t += d;
    }
    if (Math.abs(t - meter) > 1e-6) errs.push(`${where} ${bar + 1}小節め: 長さ ${t} ≠ ${meter}`);
    bar++;
  }
  return { notes: out, bars: bar };
}
/** 小節ごとの和音。"D | G,A" のように、小節の中はコンマで等分 */
const parseChords = (text, meter) => text.split('|').map(x => x.trim()).filter(Boolean).flatMap((bar, i) => { const l = bar.split(','); return l.map((c, j) => ({ t: i * meter + j * meter / l.length, d: meter / l.length, bar: i, ...chordOf(c.trim()) })); });
/** 前の音にいちばん近い高さで、その音名を置く */
const near = (pc, prev, lo, hi) => { let best = null; for (let m = lo; m <= hi; m++) if (m % 12 === pc && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m; return best; };
const inRange = (pc, lo) => lo + ((pc - lo % 12) + 12) % 12;

const GEN = {
  // 手書きの旋律(src の mel = 主旋律、mel2 = 対旋律)。拍の位置と、4小節の山なりで強さが変わる
  mel: (s, P, sec, key = 'mel') => sec[key].flatMap(n => {
    const beat = n.t % s.meter, arc = 0.86 + 0.14 * Math.sin(Math.PI * ((n.t / s.meter) % 4) / 4);
    const v = Math.min(1, (beat < 1e-6 ? 0.96 : Math.abs(beat % 1) < 1e-6 ? 0.86 : 0.76) * arc * (n.acc || 1));
    const note = { t: n.t, d: n.stac ? n.d * 0.45 : n.d, m: n.m + 12 * (P.oct || 0), v, slur: n.slur, stac: n.stac };
    return n.grace === undefined ? [note] : [{ t: n.t - 0.09, d: 0.09, m: n.grace + 12 * (P.oct || 0), v: v * 0.7, grace: true }, { ...note, slur: true }];
  }),
  mel2: (s, P, sec) => GEN.mel(s, P, sec, 'mel2'),
  // 合いの手: 主旋律が伸びる・休む所では和音の音を駆けのぼり、細かく動く所では長い音で支える
  fill: (s, P, sec) => {
    const out = [], half = s.meter >= 4 ? s.meter / 2 : s.meter - 1.5;
    let prev = P.around ?? 69;
    const chordAt = t => [...sec.chords].reverse().find(x => x.t <= t + 1e-6);
    // 鳴っている旋律と半音でぶつかる音は避ける
    const ok = (pc, t, d) => sec.mel.every(n => n.t >= t + d - 1e-6 || n.t + n.d <= t + 1e-6 || (n.d < 0.75 && d < 0.75) || ![1, 11].includes((n.m - pc + 120) % 12));
    const tone = (t, d, from, dir) => { const c = chordAt(t); let best = null; for (let m = from - 9; m <= from + 9; m++) { if (!c.tones.slice(0, 3).some(iv => (c.root + iv) % 12 === m % 12) || !ok(m % 12, t, d)) continue; const x = dir ? (m - from) * dir : Math.abs(m - from); if (dir && x <= 0) continue; if (best === null || x < (dir ? (best - from) * dir : Math.abs(best - from))) best = m; } return best; };
    for (let b = 0; b < sec.bars; b++) {
      const t0 = b * s.meter, on = sec.mel.filter(n => n.t >= t0 - 1e-6 && n.t < t0 + s.meter - 1e-6), late = on.filter(n => n.t >= t0 + half - 1e-6).length;
      const a = P.around ?? 69, add = (t, d, v, dir) => { const from = Math.max(a - 9, Math.min(a + 9, prev)), m = tone(t, d, from, dir) ?? tone(t, d, from, 0); if (m !== null) { out.push({ t, d, m, v }); prev = m; } };
      if (late <= 1) {
        const dir = prev > (P.around ?? 69) + 3 ? -1 : prev < (P.around ?? 69) - 3 ? 1 : b % 4 === 3 ? -1 : 1;
        if (on.length - late <= 2) add(t0, half, 0.6, 0);
        const n = Math.max(2, Math.round((s.meter - half) / 0.5));
        for (let k = 0; k < n; k++) add(t0 + half + k * 0.5, k === n - 1 ? s.meter - half - k * 0.5 : 0.5, 0.62 + 0.06 * k, k ? dir : 0);
      } else add(t0, s.meter, 0.55, 0);
    }
    return out;
  },
  // 対旋律: 和音の3度か5度を、なめらかにつなぐ
  counter: (s, P, sec) => { let prev = P.around ?? 64; return sec.chords.map((c, i) => { const tone = c.tones[(P.start ?? 1) + (i % 4 === 3 ? 1 : 0)] ?? c.tones[1]; const a = P.around ?? 64; prev = near((c.root + tone) % 12, Math.max(a - 7, Math.min(a + 7, prev)), a - 7, a + 9); return { t: c.t, d: c.d, m: prev, v: 0.7 }; }); },
  // 分散和音: pat の数字は和音の音の番号(3以上は1オクターブ上)
  arp: (s, P, sec) => { const out = [], step = P.step ?? 0.5, pat = P.pat; let k = 0; for (const c of sec.chords) { const base = inRange(c.root, P.lo ?? 55); for (let t = 0; t < c.d - 1e-6; t += step, k++) { const x = pat[k % pat.length]; if (x === null) continue; const n = c.tones.length; out.push({ t: c.t + t, d: step * (P.hold ?? 1.6), m: base + c.tones[x % n] + 12 * Math.floor(x / n), v: Math.abs(t % 1) < 1e-6 ? 0.8 : 0.55 }); } } return out; },
  // 和音の刻み: rhythm は [拍, 長さ, 強さ]
  comp: (s, P, sec) => { const out = []; for (let b = 0; b < sec.bars; b++) for (const [at, d, v = 0.7] of P.rhythm) { const t = b * s.meter + at, c = [...sec.chords].reverse().find(x => x.t <= t + 1e-6); c.tones.slice(0, 3).forEach((iv, j) => out.push({ t: t + j * (P.strum ?? 0.015), d, m: inRange((c.root + iv) % 12, P.lo ?? 57), v })); } return out; },
  // 低音: line は [拍, 長さ, 'r'根音 '5' 'o'上の根音]
  // 'n' = 次の和音の低音へ寄る経過音(次が同じなら5度)、'3' = 和音の3度
  bass: (s, P, sec) => { const out = []; for (let b = 0; b < sec.bars; b++) for (const [at, d, what = 'r', v = 0.9] of P.line) { const t = b * s.meter + at, c = [...sec.chords].reverse().find(x => x.t <= t + 1e-6), root = inRange(c.bass, P.lo ?? 38); const fifth = (c.root + (c.tones[2] ?? 7)) % 12; let m = what === '5' ? inRange(fifth, root) : what === '3' ? inRange((c.root + c.tones[1]) % 12, root) : what === 'o' ? root + 12 : root; if (what === 'n') { const nx = sec.chords.find(x => x.t > t + 1e-6) || sec.chords[0]; const to = inRange(nx.bass, P.lo ?? 38); m = to === root ? inRange(fifth, root) : to + (to > root ? -2 : 2); if (s.scale && !s.scale.includes(m % 12)) m += to > root ? 1 : -1; } out.push({ t, d, m, v }); } return out; },
  // 持続和音: 前の和音から近い形を選ぶ
  pad: (s, P, sec) => { let prev = [P.around ?? 60, (P.around ?? 60) + 4, (P.around ?? 60) + 7]; return sec.chords.flatMap(c => { const a = P.around ?? 60; prev = prev.map((p, j) => near((c.root + c.tones[j % c.tones.length]) % 12, Math.max(a - 5, Math.min(a + 12, p)), a - 7, a + 14)); return prev.map(m => ({ t: c.t, d: c.d, m, v: 0.6 })); }); },
  // 打ちもの: pat は1小節ぶん。x = 強く、o = 弱く、. = 休み
  perc: (s, P, sec) => { const out = [], pat = P.pat.replace(/\s/g, ''), step = s.meter / pat.length; for (let b = 0; b < sec.bars; b++) { const p = P.fill && b === sec.bars - 1 ? P.fill.replace(/\s/g, '') : pat, st = s.meter / p.length; [...p].forEach((ch, i) => { if (ch !== '.') out.push({ t: b * s.meter + i * st, d: step, m: 60, v: ch === 'x' ? 0.9 : 0.45 }); }); } return out; },
};

const BLOWN = ['flute', 'ocarina', 'clarinet', 'horn'];
const cache = new Map();
/** 曲を読む。{ events: [{t,d,m,v,p,inst}], starts: 段の頭の拍, loopAt, length, errs } */
export function compile(id, songs) {
  const key = songs[id]; if (cache.has(key)) return cache.get(key);
  const s = songs[id], errs = [], secs = {};
  for (const [name, x] of Object.entries(s.sections)) {
    const chords = parseChords(x.chords, s.meter), bars = chords[chords.length - 1].bar + 1;
    let mel = [];
    if (x.mel) { const p = parseMel(x.mel, s.meter, errs, `${id}.${name}`); mel = p.notes; if (p.bars !== bars) errs.push(`${id}.${name}: 旋律 ${p.bars}小節 / 和音 ${bars}小節`); }
    let mel2 = [];
    if (x.mel2) { const p = parseMel(x.mel2, s.meter, errs, `${id}.${name}(2)`); mel2 = p.notes; if (p.bars !== bars) errs.push(`${id}.${name}: 対旋律 ${p.bars}小節 / 和音 ${bars}小節`); }
    secs[name] = { chords, bars, mel, mel2, parts: x.parts, with: x.with, dyn: x.dyn };
  }
  const events = [], starts = []; let t0 = 0, loopAt = 0;
  s.form.split(/\s+/).forEach((name, i) => {
    const sec = secs[name]; if (!sec) { errs.push(`${id}: 段 ${name} がない`); return; }
    if (i === (s.loop ?? 0)) loopAt = t0;
    starts.push({ t: t0, name });
    for (const spec of sec.parts.split(/\s+/)) {
      const [pname, over] = spec.split(':'), P = { ...s.parts[pname], ...sec.with?.[pname], ...(over ? { i: over } : {}) };
      if (!s.parts[pname]) { errs.push(`${id}.${name}: 声部 ${pname} がない`); continue; }
      const [d0, d1] = sec.dyn || [1, 1], len = sec.bars * s.meter;
      for (const n of GEN[P.src](s, P, sec)) events.push({ ...n, t: t0 + n.t, v: n.v * (d0 + (d1 - d0) * Math.max(0, n.t) / len), p: pname, i: P.i });
    }
    t0 += sec.bars * s.meter;
  });
  events.sort((a, b) => a.t - b.t);
  // 管は、切れ目なく続く音を自動でなめらかにつなぐ(' と休みと同じ高さの連打は切る)
  const prev = {};
  for (const e of events) {
    const q = prev[e.p];
    if (q && BLOWN.includes(e.i) && !q.stac && !e.stac && q.m !== e.m && Math.abs(q.t + q.d - e.t) < 0.02) e.slur = true;
    prev[e.p] = e;
  }
  // 人が弾くゆれ(種は固定なので毎回同じ)。時刻 ±6ms、強さ ±5%
  const r = rnd(id.length * 131 + events.length), spb = 60 / s.bpm;
  for (const e of events) { e.j = r() * 0.006 / spb; e.v = Math.max(0.1, Math.min(1, e.v * (1 + r() * 0.05))); }
  const out = { id, song: s, events, starts, loopAt, length: t0, errs, secs };
  cache.set(key, out);
  return out;
}
/** 音ひとつの鳴らし方: どの録り音を、どの速さ・大きさ・明るさで */
export function voice(ev, part, spb) {
  const I = INST[ev.i], z = I.hit ? 60 : I.zones.reduce((a, b) => (Math.abs(b - ev.m) < Math.abs(a - ev.m) ? b : a));
  const blown = !I.loop && !I.hit && I.rel < 0.17 && I.min < 0.15; // 管
  return {
    key: `${ev.i} ${z}`, rate: I.hit ? 1 : 2 ** ((ev.m - z) / 12), g: (part.g ?? 0.5) * ev.v,
    // つながる管の音は、吹きはじめ(しゃくり)を飛ばして録り音の途中から
    skip: ev.slur && blown ? 0.1 : 0,
    att: ev.slur && blown ? 0.035 : I.att || 0.004, hold: ev.grace ? ev.d * spb : Math.max(ev.d * spb * (ev.stac ? 1 : part.legato ?? 0.95), ev.stac ? 0.08 : I.min || 0), rel: I.rel || 0.15, loop: !!I.loop,
    cut: I.hit ? 0 : Math.round(900 + 10500 * ev.v * ev.v), pan: part.pan || 0, rev: part.rev ?? 0.25,
  };
}
export const zoneKeys = (id, songs) => [...new Set(compile(id, songs).events.map(e => voice(e, {}, 1).key))];

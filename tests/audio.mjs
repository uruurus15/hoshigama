// audio.mjs — 音の検査(ブラウザーなし): 譜、楽器の音程、場面の対応、呼び出している名前
import fs from 'fs';
import { SONGS } from '../src/audio/songs.js';
import { JINGLES } from '../src/audio/jingles.js';
import { compile, voice } from '../src/audio/score.js';
import { INST, SR, makeZone, mtof } from '../src/audio/inst.js';
import { SFX, variants, render } from '../src/audio/sfx.js';
import { songFor, stepFor } from '../src/audio/scene.js';
import { AREAS } from '../src/world.js';
import { ARTS } from '../src/data/gear.js';

let ng = 0;
const check = (ok, msg) => { if (!ok) { ng++; console.log('FAIL', msg); } };

for (const [all, once] of [[SONGS, false], [JINGLES, true]]) for (const id in all) {
  const C = compile(id, all), S = C.song;
  check(!C.errs.length, `${id}: ${C.errs.join(' / ')}`);
  const sec = (C.length - C.loopAt) * 60 / S.bpm;
  if (!once) check(sec >= (S.restart ? 75 : 80), `${id}: 一まわり ${sec.toFixed(0)}秒`);
  check(C.events.every(e => Number.isFinite(e.m) && e.m >= 24 && e.m <= 108), `${id}: 音域の外`);
}

// 音程: いちばん強い周期を自己相関で測る(打ちもの以外、作っておく高さ全部)
for (const k in INST) {
  if (INST[k].hit) continue;
  for (const m of INST[k].zones) {
    const d = makeZone(k, m), f = mtof(m), P = SR / f;
    check(d.every(Number.isFinite), `${k} ${m}: NaN`);
    // のばす音は輪ぜんたい、ほかは 0.3 秒目から
    const loop = !!INST[k].loop, a = loop ? 0 : Math.floor(0.25 * SR), N = loop ? d.length : Math.min(16384, d.length - a - Math.ceil(P * 40));
    if (N < P * 8) continue;
    const at0 = i => (loop ? d[i % d.length] : d[i] || 0);
    const corr = lag => { let s = 0, e = 0; const l = Math.floor(lag), t = lag - l; for (let i = a; i < a + N; i += loop ? 3 : 1) { const y = at0(i + l) * (1 - t) + at0(i + l + 1) * t; s += at0(i) * y; e += y * y; } return s / Math.sqrt(e + 1e-20); };
    const n = Math.max(1, Math.round(300 / P)); let best = -Infinity, lagAt = n * P;
    for (let c = -30; c <= 30; c++) { const lag = n * P * 2 ** (c / 1200); const v = corr(lag); if (v > best) { best = v; lagAt = lag; } }
    const cents = 1200 * Math.log2(n * P / lagAt), lim = loop ? 8 : 6;
    check(Math.abs(cents) <= lim, `${k} ${m}: 音程 ${cents.toFixed(1)} セント`);
  }
}

// 和音と低音、長い音どうしの半音、曲どうしの旋律の似かた、跳躍
const heads = {};
const OK_CLASH = {};
for (const id in SONGS) {
  const C = compile(id, SONGS), S = C.song;
  for (const [name, X] of Object.entries(C.secs)) {
    for (const [pn, part] of Object.entries(S.parts)) {
      if (part.src !== 'bass') continue;
      for (const e of C.events.filter(x => x.p === pn)) { /* 段ごとの和音と突き合わせる */
        const st = C.starts.filter(q => q.t <= e.t + 0.02).pop(); if (st.name !== name) continue;
        const c = [...X.chords].reverse().find(q => q.t <= e.t - st.t + 0.02), pc = e.m % 12;
        const inChord = c.tones.some(iv => (c.root + iv) % 12 === pc) || pc === c.bass;
        const last = Math.abs((e.t - st.t + e.d) % S.meter) < 0.03 || S.meter - ((e.t - st.t + e.d) % S.meter) < 0.03; const passing = e.t - st.t - c.t > 0.4 && (e.d <= 0.5 || (last && e.d <= 1)); // 経過音
        check(inChord || passing, `${id}.${name} ${pn}: 低音 ${pc} が ${c.name} にない(${((e.t - st.t) / S.meter + 1).toFixed(2)}小節め)`);
      }
    }
  }
  const long = C.events.filter(e => !INST[e.i].hit && e.d >= 0.9);
  const clash = [];
  for (let i = 0; i < long.length; i++) for (let j = i + 1; j < long.length; j++) {
    const a = long[i], b = long[j]; if (b.t >= a.t + a.d - 0.9) break;
    const d = Math.abs(a.m - b.m); if (d !== 1 && d !== 13) continue;
    const st = C.starts.filter(q => q.t <= b.t + 0.02).pop(), c = [...C.secs[st.name].chords].reverse().find(q => q.t <= b.t - st.t + 0.02);
    const has = m => c.tones.some(iv => (c.root + iv) % 12 === m % 12);
    if (has(a.m) && has(b.m)) continue; // 7th などは和音の中の半音
    const low = a.m < b.m ? a : b; if (low.m % 12 === c.bass && !has(low.m)) continue; // 低音の保続
    clash.push(`${st.name} ${((b.t - st.t) / S.meter + 1).toFixed(2)} ${a.p}${a.m}/${b.p}${b.m} (${c.name})`);
  }
  check(clash.length <= (OK_CLASH[id] || 0), `${id}: 半音の衝突 ${clash.length}: ${clash.slice(0, 6).join(', ')}`);
  const A = C.secs.A.mel; heads[id] = A.slice(0, 8).map(x => ((x.m - S.key) % 12 + 12) % 12);
  for (const [name, X] of Object.entries(C.secs)) {
    if (X.mel.length < 6) continue;
    let leap = 0; for (let i = 1; i < X.mel.length; i++) if (Math.abs(X.mel[i].m - X.mel[i - 1].m) >= 5) leap++;
    check(leap / (X.mel.length - 1) <= 0.34, `${id}.${name}: 跳躍 ${Math.round(100 * leap / (X.mel.length - 1))}%`);
  }
}
const ids = Object.keys(heads);
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const same = heads[ids[i]].filter((x, n) => x === heads[ids[j]][n]).length;
  check(same < 6 || ['atelier title'].includes(`${ids[i]} ${ids[j]}`), `${ids[i]} と ${ids[j]}: A の出だしが ${same}音同じ`);
}

for (const name of SFX) for (let v = 0; v < variants(name); v++) { const d = render(name, v); check(d.length > 0 && d.every(x => Number.isFinite(x) && Math.abs(x) <= 1.2), `sfx ${name} ${v}`); }

// 場面 → 曲
for (const [areaId, a] of Object.entries(AREAS)) {
  check(!!SONGS[songFor({ kind: 'field', areaId, theme: a.theme }).id], `${areaId}: 曲がない`);
  for (const tile of [',', '~', '=']) check(SFX.includes('step_' + stepFor({ theme: a.theme, look: a.look, tile })), `${areaId}: 足音`);
}
for (const kind of ['title', 'battle']) check(!!SONGS[songFor({ kind }).id], `${kind}: 曲がない`);

// ゲームの側が呼ぶ名前がそろっている
const src = ['src/main.js', 'src/ui.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
for (const m of src.matchAll(/\bsound\('([a-z0-9_]+)'/g)) check(SFX.includes(m[1]), `効果音 ${m[1]} がない`);
for (const m of src.matchAll(/\bjingle\('([a-z]+)'/g)) check(!!JINGLES[m[1]], `合図 ${m[1]} がない`);
const need = [...Object.values(ARTS).map(a => 'art_' + a.id), ...['fire', 'ice', 'bolt', 'wind'].flatMap(e => ['elem_' + e, 'put_' + e]), ...['staff', 'blade', 'spear', 'hammer', 'baton'].flatMap(w => ['swing_' + w, 'hit_' + w]),
  ...['bush', 'tree', 'rock', 'water'].flatMap(k => ['gather_' + k, 'gather_' + k + '_tool']), ...['burn', 'poison', 'freeze', 'para', 'sleep'].map(s => 'st_' + s), ...['attack', 'skill', 'guard', 'heal'].map(a => 'ally_' + a)];
for (const n of need) check(SFX.includes(n), `効果音 ${n} がない`);

console.log(ng ? `音の検査: ${ng}件の失敗` : `音の検査 OK(曲 ${Object.keys(SONGS).length}、合図 ${Object.keys(JINGLES).length}、効果音 ${SFX.length})`);
process.exitCode = ng ? 1 : 0;

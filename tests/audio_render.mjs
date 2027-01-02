// audio_render.mjs — 本物の鳴らす仕組み(engine.js)を Chromium の OfflineAudioContext で描き、WAV と数値表を書き出す
// node tests/audio_render.mjs <出力フォルダー> [song,jingle,sfx,scene]  (要 playwright)
import fs from 'fs'; import path from 'path'; import http from 'http'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), out = path.resolve(process.argv[2] || 'audio-out'), what = (process.argv[3] || 'song,jingle,sfx,scene').split(',');
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html>'); } try { const b = fs.readFileSync(f); r.setHeader('content-type', 'text/javascript'); r.end(b); } catch { r.statusCode = 404; r.end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
await p.evaluate(async () => {
  const [{ createEngine }, { makeZone }, { compile }, { SONGS }, { JINGLES }, S] = await Promise.all(['/src/audio/engine.js', '/src/audio/inst.js', '/src/audio/score.js', '/src/audio/songs.js', '/src/audio/jingles.js', '/src/audio/sfx.js'].map(u => import(u)));
  const SR = 44100, zc = {}, sc = {};
  const src = { zone: k => (zc[k] ||= (([i, m]) => makeZone(i, +m))(k.split(' '))), sfx: (n, v) => (sc[n + v] ||= S.render(n, v)) };
  // 耳の感じに近い重みづけの大きさ dB(十日めぐりの tests/music.mjs の loud と同じ)。左右は平均して測る
  function loud(d) { let y1 = 0, x0 = 0, h = 0, e = []; const k = Math.exp(-6.283 * 90 / SR), k2 = 1 - Math.exp(-6.283 * 1700 / SR), W = Math.floor(SR * 0.4); let s = 0, c = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y1 = k * (y1 + x - x0); x0 = x; h += (y1 - h) * k2; const z = y1 + (y1 - h) * 0.58; s += z * z; if (++c === W) { e.push(s / W); s = 0; c = 0; } } const top = Math.max(...e, 1e-12), L = e.filter(v => v > top / 316); return 10 * Math.log10(L.reduce((a, b) => a + b, 0) / Math.max(1, L.length) + 1e-12); }
  function stats(buf) {
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, M = new Float32Array(n);
    let peak = 0, over = 0, lr = 0, ll = 0, rr = 0;
    for (let i = 0; i < n; i++) { M[i] = (L[i] + R[i]) / 2; const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); peak = Math.max(peak, a); if (a > 0.7) over++; lr += L[i] * R[i]; ll += L[i] ** 2; rr += R[i] ** 2; }
    // 低(〜250Hz) 中(〜2500Hz) 高 のエネルギー比
    const k1 = 1 - Math.exp(-6.283 * 250 / SR), k2 = 1 - Math.exp(-6.283 * 2500 / SR); let a = 0, b = 0, lo = 0, mid = 0, hi = 0;
    for (let i = 0; i < n; i++) { a += (M[i] - a) * k1; b += (M[i] - b) * k2; lo += a * a; mid += (b - a) ** 2; hi += (M[i] - b) ** 2; }
    const t = lo + mid + hi + 1e-12;
    return { sec: +(n / SR).toFixed(1), loud: +loud(M).toFixed(1), peak: +peak.toFixed(3), over07pct: +(100 * over / n).toFixed(3), lrCorr: +(lr / Math.sqrt(ll * rr + 1e-12)).toFixed(2), band: [lo, mid, hi].map(v => +(v / t).toFixed(2)) };
  }
  const wav = buf => { const n = buf.length, a = new ArrayBuffer(44 + n * 4), v = new DataView(a), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) v.setInt16(44 + i * 4 + c * 2, Math.max(-32767, Math.min(32767, d[i] * 32767)), true); } let s = ''; const u = new Uint8Array(a); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  // 本番と同じように、少しずつ予約しながら描く(全部を先に予約すると、とても遅い)
  const run = async (sec, fn, { bgm = 0.6, se = 0.8 } = {}) => {
    const oc = new OfflineAudioContext(2, Math.ceil(sec * SR), SR), E = createEngine(oc, src), decks = [];
    E.setVolumes(bgm, se);
    const deck = E.deck; E.deck = (id, all, o) => { const d = deck(id, all, o); decks.push(d); return d; };
    fn(E);
    const pump = now => { for (const d of decks) d.pump(Math.min(now + 0.6, sec)); };
    pump(0);
    for (let t = 0.4; t < sec - 0.05; t += 0.4) oc.suspend(t).then(() => { pump(t); oc.resume(); });
    return oc.startRendering();
  };
  const len = (id, all) => { const C = compile(id, all); return C.length * 60 / C.song.bpm; };
  window.R = {
    songs: Object.keys(SONGS), jingles: Object.keys(JINGLES), sfx: S.SFX.flatMap(n => [...Array(S.variants(n)).keys()].map(v => [n, v])),
    async song(id, lv, all = SONGS) {
      const C = compile(id, all), sec = len(id, all) + 2;
      const buf = await run(sec, E => E.deck(id, all, { at: 0.05, lv }));
      // 声部ごとの大きさ(1つずつ描く)
      const parts = {};
      for (const pn of [...new Set(C.events.map(e => e.p))]) { const only = { [id]: { ...all[id], parts: Object.fromEntries(Object.entries(all[id].parts).map(([k, v]) => [k, k === pn ? v : { ...v, g: 0 }])) } }; const C2 = compile(id, only); const x = await run(sec, E => E.deck(id, only, { at: 0.05, lv })); parts[pn] = +loud(x.getChannelData(0).map((v, i) => (v + x.getChannelData(1)[i]) / 2)).toFixed(1); }
      const secs = C.starts.map((s, i) => { const a = Math.floor((0.05 + s.t * 60 / C.song.bpm) * SR), z = Math.floor((0.05 + (C.starts[i + 1]?.t ?? C.length) * 60 / C.song.bpm) * SR); const m = new Float32Array(z - a); for (let j = 0; j < m.length; j++) m[j] = (buf.getChannelData(0)[a + j] + buf.getChannelData(1)[a + j]) / 2; return `${s.name} ${loud(m).toFixed(1)}`; });
      return { wav: wav(buf), info: { bpm: C.song.bpm, meter: C.song.meter, form: C.song.form, loopSec: +((C.length - C.loopAt) * 60 / C.song.bpm).toFixed(1), partCount: new Set(C.events.map(e => e.p)).size, instruments: [...new Set(C.events.map(e => e.i))], errs: C.errs, ...stats(buf), parts, sections: secs } };
    },
    jingle(id) { return this.song(id, 9, JINGLES); },
    async one(name, v) {
      const d = src.sfx(name, v), buf = await run(d.length / 32000 + 0.9, E => E.play(name, { v, when: 0.4 }));
      const M = buf.getChannelData(0), w = Math.floor(SR * 0.05); let best = 0, s = 0, zc2 = 0;
      for (let i = 0; i < M.length; i++) { s += M[i] ** 2; if (i >= w) s -= M[i - w] ** 2; best = Math.max(best, s); }
      const st = stats(buf);
      return { wav: wav(buf), info: { name, v, sec: +(d.length / 32000).toFixed(2), rms50: +(10 * Math.log10(best / w + 1e-12)).toFixed(1), peak: st.peak, band: st.band, target: S.targetDb(name) } };
    },
    /** 通し: 場所→戦闘→勝利→場所 / 調合 / ボス登場 / いちばん重なる場面 */
    async scene(kind) {
      const plan = {
        flow: [26, E => { const a = E.deck('meadow', SONGS, { at: 0.05, lv: 2 }); for (const [n, t] of [['step_grass', 1], ['step_grass', 1.4], ['step_grass', 1.8], ['gather_bush_tool', 3], ['get', 3.3]]) E.play(n, { when: t }); a.fade(0.7, 8); const bt = E.deck('battle', SONGS, { at: 8.1, fadeIn: 0.05, lv: 5 }); E.play('encounter', { when: 8 }); for (const [n, t] of [['swing_blade', 10], ['hit_blade', 10.4], ['hit_blade', 10.52], ['crit', 10.45], ['swing_blade', 12], ['hit_blade', 12.4], ['elem_fire', 12.43], ['weak', 12.52], ['hurt', 13.8], ['guard', 15], ['block', 15.6], ['down', 16.6]]) E.play(n, { when: t, pan: 0.2 }); bt.fade(0.3, 17); const j = E.deck('victory', JINGLES, { at: 17.1 }); E.deck('meadow', SONGS, { at: j.end() - 0.4, fadeIn: 0.8, lv: 2 }); }],
        craft: [16, E => { E.deck('atelier', SONGS, { at: 0.05 }); for (const [n, t] of [['ok', 1], ['page', 2], ['put_fire', 3], ['put_ice', 4], ['link', 4.18], ['put_bolt', 5], ['star', 5.3], ['put_wind', 6], ['remove', 7], ['put_wind', 7.8], ['ok', 8.6], ['stir', 9], ['rise', 10.3], ['great', 12]]) E.play(n, { when: t }); E.duckFor(1.6, 0.55, 12); }],
        boss: [18, E => { E.play('boss_appear', { when: 0.2 }); E.duckFor(2.2, 0.55, 0.2); const d = E.deck('battle', SONGS, { at: 2.4, lv: 9 }); for (const [n, t] of [['art_meteors', 5], ['break', 7], ['hurt_big', 9], ['revive', 11], ['art_roar', 13.5], ['down', 15.5]]) { E.play(n, { when: t }); E.duckFor(1.1, 0.55, t); } }],
        stress: [6, E => { const d = E.deck('battle', SONGS, { at: 0.05, fromBeat: 40, lv: 9 }); for (const n of ['boss_appear', 'art_quake', 'burst', 'hurt_big', 'break', 'great']) E.play(n, { when: 2 }); }],
      }[kind];
      const buf = await run(...plan);
      return { wav: wav(buf), info: { kind, ...stats(buf) } };
    },
  };
});
const save = (name, r) => { fs.writeFileSync(path.join(out, name + '.wav'), Buffer.from(r.wav, 'base64')); return r.info; };
const report = fs.existsSync(path.join(out, 'report.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'report.json'))) : {};
if (what.includes('song')) { report.songs = {}; for (const id of await p.evaluate(() => R.songs)) for (const lv of [0, 9]) { report.songs[`${id}_lv${lv}`] = save(`song_${id}_lv${lv}`, await p.evaluate(([i, l]) => R.song(i, l), [id, lv])); console.log(id, lv, JSON.stringify(report.songs[`${id}_lv${lv}`])); } }
if (what.includes('jingle')) { report.jingles = {}; for (const id of await p.evaluate(() => R.jingles)) { const i = save(`jingle_${id}`, await p.evaluate(i => R.jingle(i), id)); report.jingles[id] = i; console.log(id, i.sec, i.loud, i.peak); } }
if (what.includes('scene')) { report.scenes = {}; for (const k of ['flow', 'craft', 'boss', 'stress']) { report.scenes[k] = save(`scene_${k}`, await p.evaluate(k => R.scene(k), k)); console.log(JSON.stringify(report.scenes[k])); } }
if (what.includes('sfx')) { report.sfx = []; for (const [n, v] of await p.evaluate(() => R.sfx)) report.sfx.push(save(`sfx_${n}_${v}`, await p.evaluate(([n, v]) => R.one(n, v), [n, v]))); const bad = report.sfx.filter(s => Math.abs(s.rms50 - s.target) > 2); console.log('sfx', report.sfx.length, 'off target', bad.length, bad.slice(0, 12).map(s => `${s.name} ${s.rms50}/${s.target}`).join(', ')); }
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report));
await b.close(); srv.close();

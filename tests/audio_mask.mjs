// audio_mask.mjs — 効果音が曲に埋もれないか。node tests/audio_mask.mjs
// 三分の一オクターブごとに、効果音のいちばん鳴る 0.19 秒と、曲の大きめの所(上から四分の一)をくらべ、
// いちばん抜ける帯の差が 6dB(足音は 3dB)に届かない音を出す。曲は響き・圧縮ぬきで混ぜる
import { SONGS } from '../src/audio/songs.js';
import { compile, voice } from '../src/audio/score.js';
import { SR, makeZone } from '../src/audio/inst.js';
import { SFX, render } from '../src/audio/sfx.js';
import { MUSIC_BASE } from '../src/audio/engine.js';

const VOL_BGM = 0.6, VOL_SE = 0.8, N = 8192;
const zones = {};
const zone = k => (zones[k] ||= (([i, m]) => makeZone(i, +m))(k.split(' ')));
function mix(id, secs = 75) {
  const C = compile(id, SONGS), S = C.song, spb = 60 / S.bpm, out = new Float32Array(Math.floor(secs * SR));
  const level = MUSIC_BASE * (S.g ?? 1) * VOL_BGM * Math.SQRT1_2; // 左右への振り分けの分
  for (const e of C.events) {
    const t = e.t * spb; if (t >= secs) break;
    const v = voice(e, S.parts[e.p] || {}, spb), z = zone(v.key), o = Math.floor(t * SR), end = Math.max(v.att, v.hold), len = Math.floor((end + v.rel) * SR);
    for (let i = 0; i < len && o + i < out.length; i++) {
      let x = i * v.rate + v.skip * SR; if (v.loop) x %= z.length; const j = Math.floor(x); if (j + 1 >= z.length) { if (!v.loop) break; continue; }
      const s = i / SR, env = s < v.att ? s / v.att : s < end ? 1 : 1 - (s - end) / v.rel;
      out[o + i] += (z[j] + (z[j + 1] - z[j]) * (x - j)) * env * v.g * level;
    }
  }
  return out;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } }
}
const ED = []; for (let f = 63; f < 12000; f *= 2 ** (1 / 3)) ED.push(f);
function bands(d, o, g = 1) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = (d[o + i] || 0) * g * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  fft(re, im);
  return ED.map(f => { let s = 0; for (let k = Math.max(1, Math.round(f / 1.122 / SR * N)); k <= f * 1.122 / SR * N; k++) s += re[k] ** 2 + im[k] ** 2; return s + 1e-9; });
}
const sfx = Object.fromEntries(SFX.map(n => { const r = render(n, 0), d = new Float32Array(r.length + N); d.set(r, N / 2); let best = -1, at = 0; for (let o = 0; o < d.length; o += N / 4) { let e = 0; for (let i = o; i < o + N; i++) e += ((d[i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (i - o) / N))) ** 2; if (e > best) { best = e; at = o; } } return [n, bands(d, at, VOL_SE)]; }));

const DUCK = /^(boss_appear|revive|great|break|done|levelup|chest|gate|obstacle|art_)/;
const FIELD = /^(gather|step|get|chest|obstacle|travel|gate|move|ok|back|deny|page|equip|idea|levelup|learn)/;
const CRAFT = /^(put|remove|link|star|stir|rise|done|great|gem|move|ok|back|deny|page|equip|buy|learn|idea|levelup)/;
const notBattle = /^(gather|step|get|chest|obstacle|travel|gate|put|remove|link|star$|stir|rise|done|great|gem|page|equip|buy|learn|idea|levelup)/;
let bad = 0;
for (const id in SONGS) {
  const d = mix(id), L = []; for (let o = SR * 8; o + N < d.length; o += SR / 4) L.push(bands(d, o));
  const M = ED.map((_, i) => { const v = L.map(b => b[i]).sort((a, b) => a - b); return v[Math.floor(v.length * 0.75)]; });
  const battle = !!SONGS[id].restart;
  const use = n => (battle ? !notBattle.test(n) : id === 'atelier' ? CRAFT.test(n) : ['title', 'ending'].includes(id) ? /^(move|ok|back|deny)/.test(n) : FIELD.test(n));
  const R = SFX.filter(use).map(n => {
    let q = Math.max(...sfx[n].map((v, i) => 10 * Math.log10(v / M[i])));
    if (DUCK.test(n)) q += 5;                                     // 曲を下げて鳴らす音
    if (battle) q += /^(ok|back|move|deny)$/.test(n) ? 3.5 : 2;   // 戦闘中は効果音を大きくする(sound.js)
    return [n, q];
  }).sort((a, b) => a[1] - b[1]);
  const low = R.filter(([n, q]) => q < (n.startsWith('step') ? 3 : 6)), median = R[R.length >> 1][1];
  const ok = low.length <= R.length * 0.1 && median >= 13; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'NG  '}${id.padEnd(8)} 中央 ${median.toFixed(0)}dB 不足 ${low.length}/${R.length} ${low.map(([n, q]) => `${n} ${q.toFixed(0)}`).join(', ')}`);
}
console.log(bad ? `埋もれの多い曲 ${bad}` : '埋もれ OK');
process.exitCode = bad ? 1 : 0;

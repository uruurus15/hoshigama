// engine.js — 鳴らす仕組み。本物の AudioContext でも OfflineAudioContext(検査の書き出し)でも同じように動く
import { SR, room } from './inst.js';
import { compile, voice } from './score.js';

/** 曲ぜんたいの大きさ。場所の曲が重みづけ −29dB あたりになる値 */
export const MUSIC_BASE = 0.82;
export const REVERB_RETURN = 0.6;

const toBuffer = (ac, d) => { const b = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return b; };

/** zone(key) と sfx(name, v) は Float32Array を返す(まだ無ければ null) */
export function createEngine(ac, { zone, sfx }) {
  const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  // 最終段: 圧縮 → 丸め。重なっても割れないように
  const clip = ac.createWaveShaper();
  const N = 2048, curve = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }
  clip.curve = curve; clip.connect(ac.destination);
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  // この圧縮器は下げたぶんを自動で持ち上げるので、元の大きさに戻す
  const trim = g(0.72, clip); comp.connect(trim);
  const musicVol = g(0, comp), duck = g(1, musicVol), seVol = g(0, comp);
  const conv = ac.createConvolver(), ir = room(ac.sampleRate), irb = ac.createBuffer(2, ir[0].length, ac.sampleRate);
  ir.forEach((d, c) => irb.getChannelData(c).set(d));
  conv.normalize = false; conv.buffer = irb;
  const wetM = g(REVERB_RETURN, duck), wetS = g(REVERB_RETURN * 0.6, seVol);
  conv.connect(wetM);
  const convS = ac.createConvolver(); convS.normalize = false; convS.buffer = irb; convS.connect(wetS);

  const buffers = new Map();
  const bufferOf = (key, make) => { let b = buffers.get(key); if (b) return b; const d = make(); if (!d) return null; b = toBuffer(ac, d); buffers.set(key, b); return b; };

  /** 曲ひとつぶんの通り道。fade で丸ごと消せる(響きに送る分も) */
  function deck(song, songs, { fromBeat = 0, at = ac.currentTime + 0.05, lv = 9, fadeIn = 0, tempo = 1 } = {}) {
    const C = compile(song, songs), S = C.song, out = g(0, duck), send = g(1, conv);
    const level = MUSIC_BASE * (S.g ?? 1);
    if (fadeIn) { out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(level, at + fadeIn); send.gain.setValueAtTime(0, at); send.gain.linearRampToValueAtTime(1, at + fadeIn); }
    else out.gain.value = level;
    const now0 = t => (fadeIn ? Math.max(0, Math.min(1, (t - at) / fadeIn)) : 1);
    const buses = {};
    const bus = pn => {
      if (buses[pn]) return buses[pn];
      const P = S.parts[pn] || {}, inp = g(1), pan = ac.createStereoPanner();
      pan.pan.value = P.pan || 0; inp.connect(pan); pan.connect(out);
      const s = g((P.rev ?? 0.25) * level, send); pan.connect(s);
      return (buses[pn] = inp);
    };
    let spb = 60 / (S.bpm * tempo), i = C.events.findIndex(e => e.t >= fromBeat - 1e-6), base = at - fromBeat * spb, dead = false, stopAt = Infinity, ended = Infinity;
    if (i < 0) i = C.events.length;
    function note(e, t) {
      const P = S.parts[e.p] || {};
      if ((P.lv || 0) > D.lv) return;
      const v = voice(e, P, spb), buf = bufferOf(v.key, () => zone(v.key));
      if (!buf) return;
      const src = ac.createBufferSource(), env = g(0);
      src.buffer = buf; src.playbackRate.value = v.rate;
      if (v.loop) { src.loop = true; src.loopStart = 0; src.loopEnd = buf.duration; }
      const end = t + v.hold;
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(v.g, t + v.att);
      env.gain.setValueAtTime(v.g, Math.max(t + v.att, end)); env.gain.linearRampToValueAtTime(0, Math.max(t + v.att, end) + v.rel);
      let head = src;
      if (v.cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = v.cut; f.Q.value = 0.4; src.connect(f); head = f; }
      head.connect(env); env.connect(bus(e.p));
      src.start(t, v.loop ? (t * 0.37) % buf.duration : v.skip); src.stop(Math.max(t + v.att, end) + v.rel + 0.02);
    }
    const D = {
      song, lv, tempo,
      /** until 秒までの音を予約する */
      pump(until) {
        if (dead) return;
        for (;;) {
          if (i >= C.events.length) {
            if (S.once) { ended = base + C.length * spb; return; }
            base += (C.length - C.loopAt) * spb;
            i = C.events.findIndex(e => e.t >= C.loopAt - 1e-6);
          }
          const e = C.events[i], t = base + (e.t + e.j) * spb;
          if (t >= until || t >= stopAt) return;
          if (t >= ac.currentTime - 0.05) note(e, Math.max(t, ac.currentTime)); // 画面が止まっていた分は飛ばす
          i++;
        }
      },
      /** いま鳴っている段の頭(戻ってきたときはここから) */
      sectionBeat(now = ac.currentTime) {
        let b = (now - base) / spb;
        if (b >= C.length) b = C.loopAt + (b - C.loopAt) % (C.length - C.loopAt);
        let s = 0; for (const x of C.starts) if (x.t <= b) s = x.t;
        return s;
      },
      end: () => (S.once ? base + C.length * spb : ended),
      setTempo(k) { D.tempo = k; const now = ac.currentTime, b = (now + 0.3 - base) / spb; spb = 60 / (S.bpm * k); base = now + 0.3 - b * spb; },
      fade(sec = 0.6, when = ac.currentTime) {
        if (when <= ac.currentTime) dead = true; else stopAt = when + sec;
        for (const x of [out, send]) { x.gain.cancelScheduledValues(when); x.gain.setValueAtTime((x === out ? level : 1) * now0(when), when); x.gain.linearRampToValueAtTime(0, when + sec); }
        return when + sec;
      },
      drop() { out.disconnect(); send.disconnect(); },
    };
    return D;
  }

  function play(name, { v = 0, when = ac.currentTime, rate = 1, gain = 1, pan = 0, rev = 0.12 } = {}) {
    const buf = bufferOf(`sfx ${name} ${v}`, () => sfx(name, v));
    if (!buf) return 0;
    const src = ac.createBufferSource(), a = g(gain);
    src.buffer = buf; src.playbackRate.value = rate;
    let head = a; src.connect(a);
    if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; a.connect(p); head = p; }
    head.connect(seVol); if (rev) head.connect(g(rev, convS));
    src.start(when);
    return buf.duration;
  }

  /** 大事な合図のあいだ、曲を少し下げる */
  const ducked = { end: 0, depth: 1 };
  function duckFor(sec, depth = 0.55, when = ac.currentTime) {
    const p = duck.gain;
    // 重なったときは、深いほう・長いほうを残す
    const end = Math.max(ducked.end, when + Math.max(0.1, sec)), d = when < ducked.end ? Math.min(depth, ducked.depth) : depth;
    ducked.end = end; ducked.depth = d;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(when); else { p.cancelScheduledValues(when); p.setValueAtTime(p.value, when); }
    p.linearRampToValueAtTime(d, when + 0.08); p.setValueAtTime(d, end); p.linearRampToValueAtTime(1, end + 0.5);
  }

  function setVolumes(bgm, se) {
    for (const [n, v] of [[musicVol, bgm], [seVol, se]]) { const p = n.gain, t = ac.currentTime; p.cancelScheduledValues(t); if (t === 0) { p.setValueAtTime(v, 0); continue; } p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + 0.02); }
  }
  const has = key => buffers.has(key);
  /** 録り音を捨てる(keep にない楽器の音。効果音は残す) */
  const evict = keep => { for (const k of buffers.keys()) if (!k.startsWith('sfx ') && !keep.has(k)) buffers.delete(k); };
  const put = (key, d) => { if (d && !buffers.has(key)) buffers.set(key, toBuffer(ac, d)); };
  return { deck, play, duckFor, setVolumes, has, put, evict };
}

// sound.js — 効果音と曲(どちらもその場で合成する)
let ac = null, seBus = null, bgmBus = null, echo = null;
const vol = { bgm: 0.6, se: 0.8 };
let muted = false, wanted = null, timer = 0, step = 0, nextT = 0, noise = null;

function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
  try {
    ac = new AudioContext();
    seBus = ac.createGain(); bgmBus = ac.createGain();
    seBus.connect(ac.destination); bgmBus.connect(ac.destination);
    // 旋律にだけ薄いこだま
    echo = ac.createDelay(1); echo.delayTime.value = 0.28;
    const fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
    fb.gain.value = 0.3; lp.frequency.value = 2200; wet.gain.value = 0.32;
    echo.connect(lp).connect(fb).connect(echo); lp.connect(wet).connect(bgmBus);
    apply();
    return true;
  } catch { return false; }
}
function apply() { if (!ac) return; seBus.gain.value = muted ? 0 : vol.se; bgmBus.gain.value = muted ? 0 : vol.bgm; }
export const setVolume = (k, v) => { vol[k] = v; apply(); };
export const getVolume = k => vol[k];
export const setMuted = m => { muted = m; apply(); };
export const isMuted = () => muted;
/** 最初の操作で音を出せるようにする(ブラウザーの決まり) */
export const unlock = () => { if (init() && wanted && !timer) start(); };

function tone(freq, at, len, type = 'sine', v = 0.12, slide = 0, out = seBus, attack = 0.01) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
  return g;
}
const se = (f, at, len, type, v, slide) => tone(f, ac.currentTime + at, len, type, v, slide);
const SOUNDS = {
  move: () => se(880, 0, 0.05, 'triangle', 0.06),
  ok: () => { se(660, 0, 0.07, 'triangle', 0.1); se(990, 0.05, 0.1, 'triangle', 0.09); },
  back: () => se(440, 0, 0.1, 'triangle', 0.09, -180),
  put: () => se(420, 0, 0.12, 'sine', 0.14, 260),
  get: () => { se(660, 0, 0.1, 'triangle'); se(990, 0.08, 0.14, 'triangle'); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => se(f, i * 0.09, 0.3, 'triangle')),
  stir: () => { for (let i = 0; i < 8; i++) se(240 + Math.random() * 300, i * 0.17, 0.12, 'sine', 0.08, 180); },
  hit: () => se(190, 0, 0.12, 'square', 0.09, -140),
  hurt: () => se(120, 0, 0.2, 'sawtooth', 0.09, -60),
  burst: () => { se(300, 0, 0.35, 'sawtooth', 0.1, -250); se(900, 0.02, 0.2, 'triangle', 0.06, -500); },
  heal: () => [784, 988, 1319].forEach((f, i) => se(f, i * 0.07, 0.22)),
  break: () => { se(1400, 0, 0.18, 'square', 0.05, -900); se(700, 0.04, 0.25, 'triangle', 0.09, 500); },
  travel: () => [392, 587, 784, 1175].forEach((f, i) => se(f, i * 0.06, 0.4, 'sine', 0.09, 60)),
  win: () => [523, 523, 659, 784, 1047].forEach((f, i) => se(f, [0, 0.12, 0.24, 0.36, 0.52][i], 0.3, 'triangle')),
  cap: () => [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => se(f, i * 0.11, 0.6, 'triangle', 0.1)),
};
export function sound(name) { if (!muted && init()) SOUNDS[name]?.(); }

// ---------- 曲 ----------
// 旋律は音階の番号(0=主音、7=1オクターブ上、null=休み)を8分音符で並べる。和音は1小節にひとつ。
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], PHRYG = [0, 1, 4, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const _ = null;
const S = (bpm, root, scale, chords, mel, opt = {}) => ({ bpm, root, scale, chords, mel, lead: 'triangle', beat: 'soft', ...opt });
const SONGS = {
  title: S(84, 62, MAJOR, [0, 4, 5, 3, 0, 4, 3, 4], [4, _, 7, _, 9, 8, 7, _, 6, _, 4, _, 6, 7, _, _, 7, _, 9, _, 11, 9, 7, _, 8, 7, 5, _, 7, _, _, _, 4, _, 7, _, 9, 11, 12, _, 11, 9, 8, _, 6, _, _, _, 5, 7, 8, _, 7, 5, 3, _, 4, _, _, _, 4, _, _, _], { lead: 'sine', beat: null }),
  meadow: S(104, 60, MAJOR, [0, 3, 0, 4, 5, 3, 4, 0], [2, 4, 7, _, 4, _, 2, 4, 5, _, 7, 5, 3, _, _, _, 2, 4, 7, _, 9, _, 7, _, 8, _, 6, 4, 6, _, _, _, 9, _, 7, 9, 10, 9, 7, _, 5, _, 7, _, 8, 7, 5, _, 6, _, 8, _, 11, _, 9, 8, 7, _, _, _, 7, _, _, _]),
  hill: S(116, 62, MAJOR, [0, 0, 3, 4, 0, 5, 3, 4], [0, 2, 4, 7, _, 4, _, 2, 4, _, 7, _, 9, 7, _, _, 10, _, 9, 7, 5, _, 7, _, 8, _, 6, _, 4, _, _, _, 7, 9, 11, _, 9, _, 7, _, 9, _, 7, 5, 9, _, _, _, 10, 9, 7, _, 5, _, 3, _, 4, 6, 8, _, 11, _, _, _]),
  forest: S(82, 57, DORIAN, [0, 6, 0, 3, 0, 6, 5, 4], [4, _, _, 7, _, 6, 4, _, 3, _, _, _, 6, _, _, _, 4, _, _, 7, _, 9, 10, _, 9, _, 7, _, _, _, _, _, 11, _, _, 9, _, 7, 9, _, 8, _, 6, _, 3, _, _, _, 5, _, 7, _, 9, _, 7, 5, 4, _, _, _, _, _, _, _], { lead: 'sine', beat: null }),
  lake: S(78, 65, LYDIAN, [0, 1, 0, 1, 5, 4, 3, 1], [7, _, 9, 11, _, _, _, _, 8, _, 10, 12, _, _, _, _, 11, _, 9, 7, _, 4, _, _, 8, _, _, 10, 8, _, _, _, 9, _, 12, _, 11, 9, _, _, 8, _, 11, _, 8, 6, _, _, 7, _, 5, _, 3, _, 7, _, 8, _, _, _, _, _, _, _], { lead: 'sine', beat: null }),
  mine: S(92, 52, MINOR, [0, 0, 5, 4, 0, 0, 3, 4], [0, _, _, 2, 3, _, 2, _, 0, _, _, _, _, _, _, _, 5, _, _, 4, 2, _, 0, _, 1, _, _, _, 4, _, _, _, 7, _, _, 9, 10, _, 9, _, 7, _, _, _, 4, _, _, _, 8, _, 7, 5, 3, _, 5, _, 4, _, _, _, 1, _, _, _], { lead: 'square', beat: 'drip' }),
  desert: S(100, 57, PHRYG, [0, 1, 0, 1, 3, 1, 6, 0], [4, _, 5, 4, 2, _, 4, _, 5, _, 4, 2, 1, _, _, _, 4, _, 5, 4, 7, _, 8, 7, 5, _, _, _, 8, _, _, _, 10, _, 9, 7, 8, _, 7, 5, 4, _, 5, _, 8, _, _, _, 6, _, 8, 6, 5, 4, 2, _, 0, _, _, _, _, _, _, _], { beat: 'hand' }),
  glass: S(88, 67, LYDIAN, [0, 4, 5, 1, 0, 4, 1, 0], [11, 9, 7, 4, 9, _, _, _, 11, 8, 6, 4, 8, _, _, _, 12, 9, 7, 5, 9, _, 7, _, 10, _, 8, _, 5, _, _, _, 7, 9, 11, 14, 11, _, _, _, 13, 11, 8, 6, 8, _, _, _, 10, 8, 5, 3, 5, _, 8, _, 7, _, _, _, _, _, _, _], { lead: 'sine', beat: null }),
  snow: S(74, 64, MINOR, [0, 5, 2, 6, 0, 5, 3, 4], [7, _, _, 4, 6, _, _, _, 5, _, _, 7, 9, _, _, _, 9, _, 8, 6, 4, _, _, _, 8, _, _, _, 6, _, _, _, 11, _, _, 9, 7, _, 9, _, 10, _, 9, 7, 5, _, _, _, 7, _, 5, _, 3, _, 5, _, 4, _, _, _, 6, _, _, _], { lead: 'sine', beat: null }),
  volcano: S(128, 50, MINOR, [0, 0, 5, 6, 0, 3, 5, 4], [0, _, 0, 2, 4, _, 2, _, 4, _, 7, _, 4, _, _, _, 5, _, 5, 7, 9, _, 7, _, 8, _, 6, _, 8, _, _, _, 7, _, 9, 11, 9, _, 7, _, 10, _, 7, _, 5, _, 3, _, 9, 7, 5, _, 7, _, 9, _, 8, _, 11, _, 8, _, _, _], { beat: 'drum' }),
  tower: S(90, 56, MINOR, [0, 5, 3, 4, 0, 5, 6, 4], [0, 4, 7, 9, 11, _, 9, _, 5, 7, 9, 12, 9, _, _, _, 3, 5, 7, 10, 12, _, 10, _, 8, _, 11, _, 8, _, _, _, 11, _, 14, _, 12, 11, 9, _, 12, _, 9, _, 7, 9, _, _, 10, _, 8, 6, 8, _, 10, _, 11, _, _, _, 8, _, _, _], { lead: 'sine' }),
  battle: S(146, 57, MINOR, [0, 0, 5, 6, 0, 0, 3, 4], [0, 4, 7, _, 6, 7, 4, _, 7, 9, 7, 6, 4, _, 2, _, 5, 7, 9, _, 10, 9, 7, _, 8, _, 6, 8, 11, _, 8, _, 7, 11, 14, _, 13, 14, 11, _, 9, 11, 9, 7, 4, _, 7, _, 10, _, 9, 7, 5, _, 3, _, 4, _, 8, _, 11, _, 8, _], { lead: 'square', beat: 'drum' }),
  boss: S(158, 55, PHRYG, [0, 1, 0, 1, 5, 3, 1, 1], [7, _, 7, 8, 7, _, 4, _, 8, _, 8, 10, 8, _, 5, _, 7, 8, 11, _, 12, 11, 8, _, 11, _, 8, _, 5, _, 4, _, 12, _, 11, 9, 12, _, 14, _, 10, _, 9, 7, 10, _, 12, _, 8, 10, 12, _, 10, 8, 5, _, 8, _, 7, 5, 4, _, 1, _], { lead: 'sawtooth', beat: 'drum' }),
};

const hz = m => 440 * 2 ** ((m - 69) / 12);
const note = (s, deg) => hz(s.root + s.scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7));
function hit(t, len, f, v, type = 'highpass') {
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noise; flt.type = type; flt.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(flt).connect(g).connect(bgmBus); src.start(t, Math.random() * 0.5, len + 0.02);
}
function play(s, i, t) {
  const e = 30 / s.bpm, bar = Math.floor(i / 8) % s.chords.length, k = i % 8, ch = s.chords[bar];
  // 低音: 1拍目と3拍目
  if (k === 0 || k === 4) tone(note(s, ch - 14), t, e * 3.6, 'triangle', 0.11, 0, bgmBus, 0.02);
  // 伴奏: 和音を分けて弾く
  const arp = [0, 2, 4, 7, 4, 2, 4, 2][k];
  if (s.beat !== null || k % 2 === 0) tone(note(s, ch + arp - 7), t, e * 1.8, 'sine', 0.045, 0, bgmBus, 0.012);
  // 和音の持続
  if (k === 0) for (const d of [0, 2, 4]) tone(note(s, ch + d), t, e * 8.4, 'sine', 0.018, 0, bgmBus, e * 2);
  const deg = s.mel[i % s.mel.length];
  if (deg !== null) {
    let len = 1; while (len < 4 && s.mel[(i + len) % s.mel.length] === null) len++;
    const v = s.lead === 'square' || s.lead === 'sawtooth' ? 0.035 : 0.085, f = note(s, deg);
    tone(f, t, e * len * 1.15, s.lead, v, 0, bgmBus, 0.015).connect(echo);
    tone(f * 2.001, t, e * len * 0.6, 'sine', v * 0.16, 0, bgmBus, 0.01);
  }
  if (s.beat === 'soft' && k % 2 === 1) hit(t, 0.04, 7000, 0.02);
  if (s.beat === 'drum') { if (k === 0 || k === 4) tone(110, t, 0.14, 'sine', 0.22, -70, bgmBus, 0.004); if (k === 2 || k === 6) hit(t, 0.12, 1800, 0.07, 'bandpass'); hit(t, 0.03, 8000, k % 2 ? 0.035 : 0.02); }
  if (s.beat === 'hand') { if (k === 0 || k === 3 || k === 6) tone(160, t, 0.12, 'sine', 0.15, -60, bgmBus, 0.004); if (k === 2 || k === 5 || k === 7) hit(t, 0.05, 3200, 0.05, 'bandpass'); }
  if (s.beat === 'drip' && (k === 3 || (k === 6 && bar % 2))) tone(1500, t, 0.12, 'sine', 0.03, 700, bgmBus, 0.004).connect(echo);
}
function start() {
  clearInterval(timer); step = 0; nextT = ac.currentTime + 0.1;
  timer = setInterval(() => {
    const s = SONGS[wanted]; if (!s) return;
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05; // 画面が止まっていた分は飛ばす
    while (nextT < ac.currentTime + 0.35) { play(s, step, nextT); step = (step + 1) % s.mel.length; nextT += 30 / s.bpm; }
  }, 90);
}
/** 曲を選ぶ。同じ曲なら続ける */
export function music(name) {
  if (wanted === name) return;
  wanted = name;
  if (!ac) return;
  const t = ac.currentTime;
  bgmBus.gain.cancelScheduledValues(t); bgmBus.gain.setValueAtTime(0.0001, t); bgmBus.gain.linearRampToValueAtTime(muted ? 0.0001 : vol.bgm, t + 0.8);
  start();
}

// sound.js — 効果音と曲の窓口。作り方は audio/ にある(音声ファイルは使わず、その場で計算して作る)
import { createEngine } from './audio/engine.js';
import { makeZone } from './audio/inst.js';
import { zoneKeys, compile, voice } from './audio/score.js';
import { SONGS } from './audio/songs.js';
import { JINGLES } from './audio/jingles.js';
import { SFX, TUNED, variants, render } from './audio/sfx.js';

let ac = null, E = null, worker = null, timer = 0;
const vol = { bgm: 0.6, se: 0.8 };
let muted = false;
let entry = 0, wanted = null, deck = null, jingleDeck = null, holdUntil = 0;
const positions = {}; // 戦闘などで離れた曲は、段の頭から続ける
const dying = [], last = new Map();
const ALL = { ...SONGS, ...JINGLES };

function init() {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return true; }
  try {
    ac = new AudioContext();
    E = createEngine(ac, { zone: key => { const [k, m] = key.split(' '); return makeZone(k, +m); }, sfx: (n, v) => render(n, v) });
    apply();
    document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
    startWorker();
    timer = setInterval(tick, 60);
    return true;
  } catch (err) { console.warn('音を用意できませんでした', err); ac = null; return false; }
}

// ---------- 下ごしらえ: 裏で少しずつ作る ----------
const jobs = []; let busy = false;
function startWorker() {
  try { worker = new Worker(new URL('./audio/worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const j = jobs.shift(); if (j) E.put(j.key, e.data.d); busy = false; next(); }; worker.onerror = () => { worker = null; busy = false; next(); }; }
  catch { worker = null; }
  for (const n of SFX) for (let v = 0; v < variants(n); v++) jobs.push({ key: `sfx ${n} ${v}`, kind: 'sfx', a: n, b: v });
  next();
}
/** いま要る曲の音を、順番のいちばん前へ */
function want(song) {
  const add = [];
  for (const key of zoneKeys(song, ALL)) { if (E.has(key)) continue; const [k, m] = key.split(' '), i = jobs.findIndex(j => j.key === key); if (i === 0 && busy) continue; if (i >= 0) jobs.splice(i, 1); add.push({ key, kind: 'zone', a: k, b: +m }); }
  jobs.splice(busy ? 1 : 0, 0, ...add);
  next();
}
function next() {
  if (busy || !jobs.length) return;
  const j = jobs[0];
  if (E.has(j.key)) { jobs.shift(); return next(); }
  busy = true;
  if (worker) worker.postMessage({ id: j.key, kind: j.kind, a: j.a, b: j.b });
  else setTimeout(() => { jobs.shift(); E.put(j.key, j.kind === 'zone' ? makeZone(j.a, j.b) : render(j.a, j.b)); busy = false; next(); }, 16);
}
/** 出だし(はじめの4小節ぶん)の音がそろえば鳴らしはじめる。残りは鳴らしながら作る */
const ready = (song, from = 0) => compile(song, ALL).events.every(e => e.t < from || e.t >= from + 16 || E.has(voice(e, {}, 1).key));

function tick() {
  if (!ac || ac.state !== 'running') return;
  const now = ac.currentTime;
  for (let i = dying.length - 1; i >= 0; i--) if (dying[i].at < now) dying.splice(i, 1)[0].d.drop();
  if (jingleDeck) { jingleDeck.pump(now + 0.4); if (now > jingleDeck.end() + 3) { jingleDeck.drop(); jingleDeck = null; } }
  // 曲の切りかえ: 次の曲の音がそろうまで、いまの曲を鳴らし続ける
  if (wanted && (!deck || deck.song !== wanted.id) && now >= holdUntil - 0.6 && ready(wanted.id, positions[wanted.id] || 0)) {
    leave(0.7);
    sweep(wanted.id);
    const S = SONGS[wanted.id], place = !S.restart;
    const from = place ? positions[wanted.id] || 0 : S.entries ? compile(wanted.id, ALL).starts.find(x => x.name === S.entries[entry++ % S.entries.length])?.t || 0 : 0;
    deck = E.deck(wanted.id, SONGS, { at: Math.max(now + 0.08, holdUntil - 0.4), lv: wanted.lv, fromBeat: from, fadeIn: place ? 0.8 : 0.05, tempo: wanted.tempo });
  }
  if (deck) { if (wanted && deck.song === wanted.id) { deck.lv = wanted.lv; if (deck.tempo !== wanted.tempo) { deck.setTempo(wanted.tempo); } } deck.pump(now + 0.4); }
}
function leave(sec) {
  if (!deck) return;
  positions[deck.song] = deck.sectionBeat();
  dying.push({ d: deck, at: deck.fade(sec) + 2.5 });
  deck = null;
}
/** いまの曲・前の曲・合図のほかの録り音を捨てる */
let recent = [];
function sweep(id) {
  recent = [id, ...recent.filter(x => x !== id)].slice(0, 2);
  E.evict(new Set([...recent, ...Object.keys(JINGLES)].flatMap(x => zoneKeys(x, ALL))));
}

// ---------- 窓口 ----------
function apply() { E?.setVolumes(muted ? 0 : vol.bgm, muted ? 0 : vol.se); }
export const setVolume = (k, v) => { vol[k] = v; apply(); };
export const getVolume = k => vol[k];
export const setMuted = m => { muted = m; apply(); };
export const isMuted = () => muted;
/** 最初の操作で音を出せるようにする(ブラウザーの決まり) */
export const unlock = () => { if (init() && wanted) want(wanted.id); };

/** 曲を選ぶ。同じ曲なら続ける(厚み lv だけ変わる) */
export function music(id, lv = 9, tempo = 1) {
  if (!SONGS[id]) return;
  const same = wanted?.id === id;
  wanted = { id, lv, tempo };
  if (ac && !same) { want(id); if (SONGS[id].restart) for (const j of ['victory', 'bossdown', 'defeat']) want(j); }
}
/** 合図の短い曲。鳴っているあいだ曲は引っこむ */
export function jingle(id) {
  if (muted || !init() || !JINGLES[id]) return;
  want(id);
  if (!zoneKeys(id, ALL).every(k => E.has(k))) { for (const key of zoneKeys(id, ALL)) if (!E.has(key)) { const [k, m] = key.split(' '); E.put(key, makeZone(k, +m)); } }
  jingleDeck?.fade(0.15);
  leave(0.3);
  jingleDeck = E.deck(id, JINGLES, { at: ac.currentTime + 0.08 });
  holdUntil = jingleDeck.end();
  jingleDeck.pump(ac.currentTime + 0.4);
}

const DUCK = { boss_appear: 2.2, revive: 1.4, great: 1.6, break: 0.7, done3: 1.4, done2: 0.9, done1: 0.7, levelup: 1.2, chest: 1, gate: 1.2, obstacle: 0.8 };
/** 効果音。o: { after: 秒後, pan, gain } */
export function sound(name, o = {}) {
  if (muted || !init()) return;
  const now = ac.currentTime, when = now + (o.after || 0);
  if (when - (last.get(name) ?? -1) < 0.04) return; // 同時に重なった分は1回
  last.set(name, when);
  const v = Math.floor(Math.random() * variants(name));
  // 高さのある音はニ長調で作ってあるので、鳴っている曲の調へ移す
  const key = SONGS[wanted?.id]?.key ?? 2, shift = ((key - 2 + 17) % 12) - 5;
  // 戦闘中は曲が大きいので効果音も上げる
  E.play(name, { v, when, pan: o.pan || 0, gain: (o.gain ?? 1) * (SONGS[wanted?.id]?.restart ? (/^(ok|back|move|deny)$/.test(name) ? 1.5 : 1.25) : 1), rate: o.semi != null ? 2 ** ((o.semi + shift) / 12) : TUNED.test(name) ? 2 ** (shift / 12) : 0.97 + Math.random() * 0.06 });
  const d = DUCK[name] ?? (name.startsWith('art_') ? 1.1 : 0);
  if (d) E.duckFor(d, 0.55, when);
}

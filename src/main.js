// main.js — 画面の切りかえ、操作、地図の移り変わり、戦闘の演出
import * as G from './game.js';
import { Field, T } from './field.js';
import { AREAS, CHAPTERS } from './world.js';
import { ENEMIES, RECIPES, CAPS, CATS } from './data.js';
import { startBattle, act, canAct, itemCost, turnOrder, CC_MAX, SKILL_COST, STATUS_NAME } from './battle.js';
import { drawHero, newHero, drawCauldron } from './hero.js';
import { iconURL } from './art.js';
import { drawEnemy, HEAD } from './foes.js';
import { drawScene } from './scene.js';
import { drawTitleBack, drawVortex, drawFloating, drawTitleFront, drawLogo, drawWorkshop } from './atelierart.js';
import { $, html, actions, toast, rateText, openMenu, openMix, openMap, openSettings, openDup, openShop, itemCard, esc } from './ui.js';
import { OBSTACLES } from './world.js';
import { RIDDLE, ORDER, GOAL_TEXT, RAFT_COST } from './gates.js';
import { drawAlly } from './companion.js';
import { STORY } from './story.js';
import { songFor, stepFor } from './audio/scene.js';
import { sound, music, jingle, unlock, setMuted, isMuted, setVolume, getVolume } from './sound.js';
import { onAction, pollPad, axis, isDown, moveFocus, press, refocus, keyName } from './input.js';
import { glow, star, oval, fill, line, grad, sin, cos, abs, min, max, lerp, PI, TAU, floor } from './draw.js';

const view = $('#view'), g = view.getContext('2d'), stage = $('#stage'), panelEl = $('#panel');
const W = 960, H = 600;
let K = 1;
function resize() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${k}) translate(-50%, -50%)`;
  K = Math.min(2.5, Math.max(1, k * devicePixelRatio));
  view.width = Math.round(W * K); view.height = Math.round(H * K);
}
addEventListener('resize', resize); resize();

let state = null;
let mode = 'title'; // title field menu battle dialog stir travel
let frame = 0, stir = null, battle = null, fade = 0, travelTo = null, banner = null, skipStir = false;

// ---------- 音 ----------
function playMusic(kind, o = {}) {
  const areaId = state ? field.area : '', s = songFor({ kind, areaId, theme: AREAS[areaId]?.theme, ...o });
  music(s.id, s.lv, s.tempo);
}
const isFinal = () => battle.enemies.some(e => e.id === 'eater');

// ---------- 記録と設定 ----------
const OPT_KEY = 'hoshigama.options';
function saveOptions() { try { localStorage.setItem(OPT_KEY, JSON.stringify({ bgm: getVolume('bgm'), se: getVolume('se'), mute: isMuted(), skipStir })); } catch { /* 保存できない環境 */ } }
try { const o = JSON.parse(localStorage.getItem(OPT_KEY)); if (o) { setVolume('bgm', o.bgm); setVolume('se', o.se); setMuted(!!o.mute); skipStir = !!o.skipStir; } } catch { /* 設定なし */ }
function save() { try { if (state) localStorage.setItem(G.SAVE_KEY, JSON.stringify(state)); } catch { toast('セーブできませんでした'); } }
const loadSave = () => {
  try {
    const text = localStorage.getItem(G.SAVE_KEY), out = G.load(text), backup = G.SAVE_KEY + '.before-v3';
    if (out && JSON.parse(text).v < 3 && !localStorage.getItem(backup)) localStorage.setItem(backup, text);
    return out;
  } catch { return null; }
};

const field = new Field({
  state: () => state,
  // 開く場面を見せるまでは、地図の上では閉じたまま
  open: () => { const o = G.openGates(state); for (const k in o) if (!k.startsWith('o:') && !state.gateShown?.[k]) o[k] = false; return o; },
  onGather(area, type, tool, spot) {
    const items = G.gather(state, area, type, tool, Math.random, spot);
    if (items.hard) toast(items.ideas.length ? '硬くて歯が立たない……。この鉱脈に合う道具の作り方を思いついた!' : '硬くて、ほとんど採れない。専用の道具が要りそう');
    if (items.blocked) toast(items.blocked + (items.blockedIdea ? '。作り方を思いついた!' : ''));
    sound(`gather_${type}${tool ? '_tool' : ''}`); sound('get', { after: 0.25 }); save(); hud(); ideaToast(items.ideas);
    return items.map(i => ({ ...i, name: G.nameOf(i.id) }));
  },
  onEnemy(ids, ent) { beginBattle(ids, ent); },
  onBoss(ent) {
    const def = ENEMIES[ent.ids[0]], done = state.cleared[ent.ids[0]];
    field.stun(ent); ent.cool = 0; toMenu();
    const root = html(`<div class="box center" style="width:440px"><h2>${def.name}</h2><p style="margin:10px 0">${done ? 'もう一度挑む? 主は前より強くなっている。' : '星のかけらを抱えた主だ。挑む? 今は戦わずに、先へ進んでもいい。'}</p><div class="row" style="justify-content:center"><button class="big main" data-act="fight">挑む</button><button class="big" data-act="close">今はやめる</button></div></div>`);
    actions(root, { fight: () => { html(''); beginBattle(ent.ids, ent); }, close: () => backToField() });
  },
  onChest(area, key) {
    const items = G.openChest(state, key, area);
    if (!items) return;
    sound('chest'); save(); toMenu(); hud();
    const root = html(`<div class="box center" style="width:460px"><h2>宝箱を開けた</h2><div class="col scroll" style="max-height:300px;margin:8px 0">${items.map(i => itemCard(state, i)).join('')}</div><button class="big main" data-act="close">しまう</button></div>`);
    actions(root, { close: () => backToField() });
    ideaToast(items.ideas);
  },
  onExit(exit) {
    goArea(exit.to, exit.entry);
  },
  onAtelier: () => openAtelier(),
  onStep: tile => { const a = AREAS[field.area]; sound(`step_${stepFor({ theme: a.theme, look: a.look, tile })}`); },
  onPillar: () => { sound('travel'); toMenu(); openMap(ctx); },
  onBlocked(key) {
    if (G.gateKind(key) === 'craft') {
      const idea = G.lookAtGate(state, key); if (idea) save();
      return talk(idea ? [...STORY.blocked[key], ['yuno', `……そうだ、「${RECIPES[key].name}」の作り方を思いついた!`]] : STORY.blocked[key], () => { if (idea) sound('idea'); backToField(); });
    }
    if (key === 'raft') return talk(STORY.blocked.raft, openRaft);
    talk(STORY.blocked[key], () => backToField());
  },
  onSign(key) {
    talk([['memo', RIDDLE[key]]], () => { backToField(); if (key === 'bell') ORDER.bell.forEach((i, n) => sound('star', { after: 0.2 + n * 0.55, semi: BELL_NOTES[i] })); });
  },
  onDevice(key, i) {
    const r = G.pressDevice(state, key, i); save();
    if (key === 'bell') sound('star', { semi: BELL_NOTES[i] });
    else if (key === 'lantern') sound(r.ok ? 'link' : 'deny');
    else { (field.pulls ||= {})[field.area + i] = (field.pulls[field.area + i] || 0) + 1; sound('obstacle'); }
    if (r.reset) { sound('deny', { after: 0.4 }); toast(key === 'bell' ? '歌がとぎれた。はじめから' : 'すべての灯が消えた。順がちがうようだ'); }
    if (r.solved) sound('great', { after: 0.5 });
  },
  pending: key => !!G.openGates(state)[key] && !state.gateShown?.[key],
  onCutscene(key, phase) {
    if (phase === 'start') { sound('rise'); sound('gate', { after: 0.6 }); hud(); $('#hud').hidden = true; }
    if (phase === 'burst') { sound('obstacle'); sound('great', { after: 0.35 }); }
    if (phase === 'done') jingle('great');
    if (phase === 'end') { (state.gateShown ||= {})[key] = true; save(); hud(); }
  },
  onObstacle(area, tile, x, y) {
    const o = OBSTACLES[tile], r = G.tryObstacle(state, area, o.tool);
    if (r.opened) { sound('obstacle'); field.ground = null; field.opening(x, y, tile); save(); toast(o.open); return; }
    save();
    talk([['yuno', `${o.name}だ。${o.why || 'このままじゃ通れない。'}`], ['yuno', `「${RECIPES[o.tool].name}」を作れば、行けそう。${r.idea ? '……作り方を思いついた!' : ''}`]], () => backToField());
  },
  onHollow() {
    if (state.opened.fairy) return goArea('f0', 'south');
    if (G.hasGood(state, 'fairybell')) { state.opened.fairy = true; save(); jingle('great'); return talk([['yuno', '呼び鈴を鳴らしたら、うろの奥が明るくなった……!'], ['yuno', '体が小さくなっていくみたい。行ってみよう!']], () => { backToField(); goArea('f0', 'south'); }); }
    const idea = G.inspire(state, 'fairybell'); save();
    const weak = state.inv.some(i => i.id === 'fairybell');
    talk([['yuno', '古い木の根元に、ぽっかり穴があいてる。奥から、小さな笑い声がする。'], ['yuno', weak ? 'この鈴じゃ、音が届かないみたい。品質300以上にしないと。' : `きれいな音で呼べば、応えてくれるかも。${idea ? '……「妖精の招き鈴」の作り方を思いついた!' : '「妖精の招き鈴」を品質300以上で作ろう。'}`]], () => backToField());
  },
  onDupPot() {
    if (state.dupPot) return;
    state.dupPot = true; save(); jingle('great');
    talk(STORY.dupPot, () => backToField());
  },
});

const BELL_NOTES = [0, 4, 7, 12];
function openRaft() {
  toMenu();
  const stock = G.raftStock(state), ready = stock.every(x => x.have >= x.need);
  const root = html(`<div class="box center" style="width:440px"><h2>筏を組む</h2><p class="sub">調合はいらない。集めた材料を結んで、湖に浮かべよう。</p>
    <div style="margin:10px 0">${stock.map(x => `<p class="${x.have >= x.need ? 'good' : 'warn'}">${CATS[x.cat]}の素材 ${Math.min(x.have, x.need)} / ${x.need}</p>`).join('')}</div>
    <p class="sub">筏は重いので、この湖に置いて使う。ほかの水辺も渡るには「水走りの舟板」。</p>
    <p class="sub">使うのは品質の低いものから。お気に入りと装備中の品は使わない。</p>
    <div class="row" style="justify-content:center;margin-top:8px"><button class="big main" data-act="build" ${ready ? '' : 'disabled'}>組んで浮かべる</button><button class="big" data-act="close">あとで</button></div></div>`);
  actions(root, { build: () => { if (G.buildRaft(state)) { sound('done2'); save(); } backToField(); }, close: () => backToField() });
}

const ctx = {
  state: () => state, save: () => { save(); hud(); }, saveOptions, sound,
  skipStir: v => (v === undefined ? skipStir : (skipStir = v)),
  close: () => { if (battle) { paused = false; html(''); battleButtons(); } else backToField(); },
  stir(item, done) {
    if (skipStir) { craftSound(item); mode = 'menu'; hud(); done(); return; }
    mode = 'stir'; stir = { t: 0, item, done, hero: newHero() }; hud(); sound('stir'); sound('rise', { after: 1.3 });
    const root = html('<div class="skipbar"><button data-act="stir">演出を省略 ▶▶</button><button class="quiet" data-act="always">これからも省略する</button></div>');
    actions(root, { stir: () => finishStir(), always: () => { skipStir = true; saveOptions(); toast('設定でいつでも戻せる'); finishStir(); } });
  },
  travel(areaId) { if (!state.visited[areaId]) return; sound('travel'); html(''); mode = 'travel'; travelTo = { area: areaId, t: 0 }; },
  title: () => { save(); showTitle(); },
};

/** 地図を移る: 暗くしてから切りかえ、名前を出す */
function goArea(areaId, entry) {
  field.stop();
  // 灯りのない洞穴に、灯りなしで入った: 最初の一度だけ、灯りの作り方を思いつく
  const dark = AREAS[areaId].dark && !G.hasGood(state, 'starlantern') && G.inspire(state, 'starlantern');
  const before = state.weather;
  field.enter(areaId, entry); fade = 1; banner = { text: AREAS[areaId].name, t: 0 }; playMusic('field'); save(); hud();
  if (dark) talk([['yuno', '真っ暗で、足もとしか見えない……。奥で何かが光ってる。目?'], ['yuno', '強い灯りがあれば歩けそう。……「星灯りのカンテラ」の作り方を思いついた!']], () => backToField());
  if (state.weather && state.weather !== before) {
    toast(`天気が${G.weatherName(state.weather)}になった`);
    // 相場が大きく動いた分類があれば1行添える
    const moved = G.MARKET_CATS.map(c => [c, G.marketRate(state, c, before), G.marketRate(state, c, state.weather)]).filter(([, a, b]) => Math.abs(b - a) >= 0.2).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1]))[0];
    if (moved) toast(`${CATS[moved[0]]}の相場が${moved[2] > moved[1] ? '上がった' : '下がった'}(×${rateText(moved[2])})`);
  }
}
const toMenu = () => { mode = 'menu'; field.stop(); };
function backToField() { mode = 'field'; field.stop(); html(''); playMusic('field'); hud(); }

/** 画面の上の目標: 関門が閉じていれば開け方、開いていれば主 */
const goalText = ch => (G.openGates(state)[ch.key] ? `${ENEMIES[ch.boss].name}を倒す(素通りもできる)` : G.gateKind(ch.key) === 'craft' ? `${G.nameOf(ch.key)} 品質${RECIPES[ch.key].need}` : GOAL_TEXT[ch.key]);

function hud() {
  const el = $('#hud');
  el.hidden = !state || mode === 'title' || mode === 'battle' || mode === 'stir';
  if (el.hidden) return;
  const st = G.heroStats(state), ch = CHAPTERS[G.goalChapter(state)];
  const capNext = state.chapter && G.capOf(state) < CAPS[state.chapter];
  el.innerHTML = `<span><b>${AREAS[field.area]?.name || ''}</b></span><span>天気 ${G.weatherName(state.weather)}</span><span>${G.cycleLabel(state)}</span><span>Lv${state.lv}</span><span class="hpbar"><i style="width:${Math.min(100, state.hp / st.maxhp * 100)}%"></i></span><span>${Math.min(state.hp, st.maxhp)}/${st.maxhp}</span>
    <span>品質上限 <b>${G.capOf(state)}</b>${capNext ? ' <span class="badge">心得で上げられる</span>' : ''}</span><span>SP <b>${state.sp}</b></span>${G.bonuses(state).dup ? `<span>ジェム <b>${state.gem}</b></span>` : ''}<span class="grow"></span>
    <span class="goal">${state.won ? '自由に調合' : '目標: ' + goalText(ch)}</span>
    <button data-act="note">ノート</button><button data-act="map">地図</button><button class="quiet" data-act="set">設定</button>`;
  actions(el, {
    note: () => { if (mode !== 'field') return; toMenu(); openMenu(ctx); },
    map: () => { if (mode !== 'field') return; toMenu(); openMap(ctx); },
    set: () => { if (mode !== 'field') return; toMenu(); openSettings(ctx); },
  });
  document.activeElement?.blur();
}

// ---------- 会話 ----------
let dialog = null;
function talk(lines, done) {
  mode = 'dialog'; field.stop(); let i = 0; const hero = newHero();
  const next = () => {
    if (i >= lines.length) { dialog = null; html(''); done(); return; }
    const [who, text] = lines[i++];
    const root = html(`<div class="box dialog" data-act="next"><canvas width="260" height="280"></canvas><div><span class="who">${who === 'yuno' ? 'ユノ' : '師匠の書き置き'}</span><p>${esc(text)}</p><span class="sub">${keyName('ok')} / クリックで進む</span></div></div>`);
    dialog = { who, cv: root.querySelector('canvas'), hero, t: 0, len: text.length, next };
    actions(root, { next });
  };
  next(); hud();
}
function drawPortrait() {
  const d = dialog, c = d.cv.getContext('2d'); d.t++;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 260, 280);
  if (d.who === 'yuno') drawHero(c, d.hero, 106, 322, { dir: 'down', scale: 9.4, f: frame, talk: d.t < d.len * 3, shadow: false });
  else drawMemo(c, 130, 150, frame);
}
/** 師匠の書き置き: 封ろうのついた古い紙 */
function drawMemo(c, x, y, f) {
  c.save(); c.translate(x, y + sin(f * 0.04) * 3); c.rotate(-0.06);
  c.fillStyle = 'rgba(20,10,40,0.3)'; c.fillRect(-72, -88, 150, 190);
  c.beginPath(); c.roundRect(-78, -96, 150, 190, 8); fill(c, grad(c, -78, -96, 72, 94, 0, '#fff6dc', 1, '#e8cf9a')); line(c, '#7a5226', 3);
  for (let i = 0; i < 8; i++) { c.beginPath(); const yy = -68 + i * 18, w = i === 7 ? 60 : 112 - (i % 3) * 10; c.moveTo(-60, yy); for (let k = 0; k < w; k += 8) c.quadraticCurveTo(-60 + k + 4, yy + ((k / 8 + i) % 2 ? -3 : 3), -60 + k + 8, yy); line(c, '#8a6a4a', 2); }
  oval(c, 40, 68, 18); fill(c, '#b83a4a'); line(c, '#6a1a2a', 2); star(c, 40, 68, 10, 0.45, 5, -PI / 2); fill(c, '#ffd878');
  c.restore();
}

// ---------- アトリエ ----------
function openAtelier() {
  toMenu(); G.rest(state); save(); hud(); sound('heal');
  const root = html(`<div class="box center"><h2>アトリエ</h2><p style="margin:6px 0 12px">ひと休みして、体力が戻った。</p><div class="col"><button class="big main" data-act="mix">調合する</button><button class="big" data-act="note">装備と心得</button>${state.dupPot ? '<button class="big" data-act="dup">複製釜</button>' : ''}<button class="big" data-act="shop">よろず屋</button><button class="big quiet" data-act="close">外に出る</button></div></div>`);
  actions(root, { mix: () => openMix(ctx), note: () => openMenu(ctx, 'equip'), dup: () => openDup(ctx), shop: () => openShop(ctx), close: () => backToField() });
}

// ---------- 戦闘 ----------
const anim = { queue: [], cur: null, t: 0, hurt: {}, down: {}, pops: [], shake: 0 };
let shownAlly = {}, battleEnt = null, battleHero = newHero(), shownHp = 0, shownEnemy = {}, finishDelay = 0, intro = 0;
function beginBattle(ids, ent) {
  mode = 'battle'; field.stop(); battleEnt = ent; battle = startBattle(state, ids); battle.target = 0;
  Object.assign(anim, { queue: [], cur: null, down: {}, hurt: {}, pops: [], shake: 0 }); battleHero = newHero();
  shownHp = battle.hero.hp; shownEnemy = Object.fromEntries(battle.enemies.map(e => [e.key, e.hp]));
  shownAlly = Object.fromEntries(battle.allies.map(a => [a.key, a.hp]));
  sync(); paused = false;
  const boss = battle.enemies.some(e => e.boss);
  intro = boss ? 130 : 40; playMusic('battle', { boss, final: isFinal() }); sound(boss ? 'boss_appear' : 'encounter'); html(''); hud();
}
const slotPos = i => { const n = battle.enemies.length; return n === 1 ? [690, 436] : [(n > 2 ? 560 : 590) + i * (280 / (n - 1)), 420 + (i % 2) * 40]; };
const HX = 230, HY = 446;
let paused = false;
const busy = () => !!(anim.cur || anim.queue.length) || !!battle.over || intro > 0;

function go(action) {
  if (!battle || busy()) return;
  const events = act(battle, { ...action, target: battle.target });
  if (!events) return;
  if (battle.over === 'run') { endBattle(); return; }
  anim.queue = [{ type: action.type, events: [] }];
  for (const ev of events) {
    if (ev.type === 'use') { anim.queue[0].item = ev.item; continue; }
    if (ev.type === 'guard') continue;
    const last = anim.queue[anim.queue.length - 1];
    // 敵の一撃は、ユノにも仲間にも同じ動きの中で当たる
    if (ev.type === 'hurt' || ev.type === 'ahurt' || ev.type === 'dodge') {
      if (last.type === 'enemy' && last.from === ev.from) last.events.push(ev);
      else anim.queue.push({ type: 'enemy', from: ev.from, events: [ev] });
      continue;
    }
    if (ev.type === 'skip') { anim.queue.push({ type: 'skip', from: ev.from, events: [ev] }); continue; }
    if (ev.type === 'ally') { anim.queue.push({ type: 'ally', from: ev.from, act: ev.act, events: [] }); continue; }
    last.events.push(ev);
  }
  battleButtons();
}

function battleButtons() {
  if (!battle) return;
  const b = battle, off = busy();
  const items = b.pouch.map((it, slot) => it ? `<button data-act="item" data-arg="${slot}" ${off || !canAct(b, { type: 'item', slot }) ? 'disabled' : ''}><img alt="" src="${iconURL(RECIPES[it.id].icon, RECIPES[it.id].color)}"><span>${RECIPES[it.id].name}<br><small>CC${itemCost(b, it)}・品質${it.q}</small></span></button>` : '').join('');
  const art = b.hero.art;
  const artButton = art ? `<button data-act="art" ${off || b.cc < art.cost ? 'disabled' : ''}>${art.name}<br><small>奥義 CC${art.cost}</small></button>` : '';
  const root = html(`<div class="actions"><button class="main" data-act="attack" ${off ? 'disabled' : ''}>撹拌打ち<br><small>CC+2</small></button><button data-act="skill" ${off || b.cc < SKILL_COST ? 'disabled' : ''}>星くず突き<br><small>CC${SKILL_COST}</small></button>${artButton}<button data-act="guard" ${off ? 'disabled' : ''}>身を守る<br><small>CC+3</small></button>${items}<button class="quiet" data-act="run" ${off || !canAct(b, { type: 'run' }) ? 'disabled' : ''}>逃げる</button></div>`);
  actions(root, { attack: () => go({ type: 'attack' }), skill: () => go({ type: 'skill' }), art: () => go({ type: 'art' }), guard: () => go({ type: 'guard' }), item: slot => go({ type: 'item', slot: +slot }), run: () => go({ type: 'run' }) });
}
function cycleTarget(d) {
  const list = battle.enemies.filter(e => e.hp > 0); if (list.length < 2) return;
  const i = max(0, list.findIndex(e => e.key === battle.target));
  battle.target = list[(i + d + list.length) % list.length].key; sound('move');
}

const DUR = { attack: 58, skill: 66, art: 74, guard: 26, item: 50, enemy: 64, ally: 40, skip: 22 };
const ALLY_POS = [[112, 388], [92, 506]];
const allyAt = key => ALLY_POS[battle.allies.findIndex(a => a.key === key)] || ALLY_POS[0];
const span = (k, a, b) => max(0, min(1, (k - a) / (b - a)));
// 画面に出す値。技が当たる瞬間まで書きかえない
let shown = null;
const sync = () => { shown = { cc: battle.cc, e: Object.fromEntries(battle.enemies.map(e => [e.key, { br: e.br, broken: e.broken, st: Object.keys(e.st) }])) }; };
const pop = (x, y, text, color, size = 26) => anim.pops.push({ x, y, t: 0, text, color, size });
function applyEvents(step) {
  let n = 0;
  if (step.type !== 'enemy' && step.type !== 'skip') sync();
  for (const ev of step.events) {
    const i = battle.enemies.findIndex(e => e.key === (ev.to ?? ev.from)), [x, y] = i >= 0 ? slotPos(i) : [HX, HY];
    if (ev.type === 'dmg') { anim.hurt[ev.to] = 20; shownEnemy[ev.to] = max(0, shownEnemy[ev.to] - ev.value); pop(x + ((n % 3) - 1) * 30 + 34, y - (ENEMIES[battle.enemies[i].id].boss || ENEMIES[battle.enemies[i].id].elite ? 96 : 48) - (n % 2) * 24, ev.value + (ev.weak ? ' 弱点' : ''), ev.dot === 'poison' ? '#c890ff' : ev.dot === 'burn' ? '#ff9a4a' : ev.crit || ev.weak ? '#ffe04a' : '#fff', ev.crit ? 34 : 26); n++; if (ev.crit) anim.shake = 8; }
    if (ev.type === 'ahurt') { const [ax, ay] = allyAt(ev.who); shownAlly[ev.who] = max(0, shownAlly[ev.who] - ev.value); anim.hurt[ev.who] = 20; pop(ax + 20, ay - 90, String(ev.value), '#ff8a7a', 22); sound('hurt'); }
    if (ev.type === 'aheal') { const [ax, ay] = allyAt(ev.who); shownAlly[ev.who] = min(battle.allies.find(a => a.key === ev.who).maxhp, shownAlly[ev.who] + ev.value); pop(ax, ay - 100, '+' + ev.value, '#9fffa8', 20); }
    if (ev.type === 'adown') anim.down[ev.who] = 1;
    if (ev.type === 'break') { pop(x, y - 140, 'ブレイク', '#8ff0ff'); anim.shake = 10; }
    if (ev.type === 'down') anim.down[ev.to] = 1;
    if (ev.type === 'status') pop(x, y - 150, STATUS_NAME[ev.st], '#e8c8ff', 20);
    if (ev.type === 'skip') pop(x, y - 120, STATUS_NAME[ev.st] + 'で動けない', '#c8e8ff', 18);
    if (ev.type === 'heal') { shownHp = min(battle.hero.maxhp, shownHp + ev.value); pop(HX, HY - 140, '+' + ev.value, '#9fffa8'); }
    if (ev.type === 'dot') { shownHp = max(0, shownHp - ev.value); pop(HX, HY - 130, STATUS_NAME[ev.st] + ' ' + ev.value, '#e8a0ff', 20); }
    if (ev.type === 'barrier') pop(HX + 40, HY - 150, '防壁 ' + ev.value, '#a8e8ff', 18);
    if (ev.type === 'dodge') pop(HX, HY - 120, 'かわした', '#c8f0ff', 22);
    if (ev.type === 'revive') { shownHp = ev.value; pop(HX, HY - 150, '立ち上がった', '#ffe58a'); }
    if (ev.type === 'cure') pop(HX, HY - 160, '状態回復', '#c8ffe0', 18);
    if (ev.type === 'hstatus') pop(HX, HY - 160, STATUS_NAME[ev.st], '#ffb0d0', 20);
    if (ev.type === 'hurt') { shownHp = max(0, shownHp - ev.value); const big = ev.big; pop(HX, HY - 120, String(ev.value), '#ff8a7a', big ? 36 : 26); anim.shake = big ? 14 : 4; }
  }
}

// ---------- 戦闘の音 ----------
/** 動きはじめ: 振る音、構える音 */
function startSound(c) {
  const h = battle.hero, w = h.wtype || 'staff';
  if (c.type === 'attack' || c.type === 'skill') { sound(`swing_${w}`, { after: 0.25 }); if (w === 'blade' && c.type === 'attack') sound(`swing_${w}`, { after: 0.4 }); }
  if (c.type === 'art') sound(`art_${h.art.id || h.art.key}`, { after: 0.15 });
  if (c.type === 'item') sound('item_use', { after: 0.15 });
  if (c.type === 'guard') sound('guard', { after: 0.1 });
  if (c.type === 'enemy') sound('enemy_attack');
  if (c.type === 'skip') sound('skip', { after: 0.1 });
  if (c.type === 'ally') sound({ attack: 'ally_attack', skill: 'ally_skill', guard: 'ally_guard', heal: 'ally_heal' }[c.act] || 'ally_attack');
}
const STATUS_SFX = { burn: 'st_burn', poison: 'st_poison', freeze: 'st_freeze', para: 'st_para', sleep: 'st_sleep' };
/** 当たった瞬間: その手で起きたことを音にする */
function impactSound(c) {
  const h = battle.hero, w = h.wtype || 'staff', ev = c.events, has = t => ev.find(e => e.type === t);
  const dmg = ev.filter(e => e.type === 'dmg' && !e.dot);
  if (dmg.length) {
    const pan = 0.25;
    if (c.type === 'attack' || c.type === 'skill') sound(`hit_${w}`, { pan });
    if (c.type === 'attack' && w === 'blade') sound(`hit_${w}`, { pan, after: 0.12 });
    if (c.type === 'skill') sound(h.welem ? `elem_${h.welem}` : 'weak', { pan, after: 0.03 });
    if (c.type === 'item') { sound('burst', { pan }); const it = RECIPES[c.item]; if (ELEM_SFX[it?.elem]) sound(`elem_${it.elem}`, { pan, after: 0.08 }); }
    if (c.type === 'ally') sound('hit_staff', { pan, gain: 0.6 });
    if (dmg.some(e => e.crit)) sound('crit', { pan, after: 0.04 });
    if (dmg.some(e => e.weak)) sound('weak', { pan, after: 0.12 });
  } else if (c.type === 'item') sound('buff');
  if (ev.some(e => e.type === 'dmg' && e.dot)) sound('dot');
  if (has('break')) sound('break', { after: 0.15 });
  if (has('down')) sound('down', { after: 0.3, pan: 0.25 });
  if (has('heal') || has('aheal')) sound('heal', { after: 0.1 });
  if (has('cure')) sound('cure', { after: 0.2 });
  if (has('barrier')) sound('block');
  if (has('buff') && c.type !== 'guard') sound('barrier', { after: 0.1 });
  if (has('dodge')) sound('dodge');
  const hurt = ev.filter(e => e.type === 'hurt' || e.type === 'ahurt');
  if (hurt.length) sound(hurt.some(e => e.big) ? 'hurt_big' : h.guard && has('hurt') ? 'block' : 'hurt', { pan: -0.3 });
  if (has('dot')) sound('dot');
  const st = has('status') || has('hstatus');
  if (st && STATUS_SFX[st.st]) sound(STATUS_SFX[st.st], { after: 0.18 });
  if (has('adown')) sound('ally_down', { after: 0.25 });
  if (has('revive')) sound('revive', { after: 0.3 });
}
const ELEM_SFX = { fire: 1, ice: 1, bolt: 1, wind: 1 };
function craftSound(item) {
  const q = item?.q || 0, n = item?.great ? 'great' : q >= 100 ? 'done3' : q >= 50 ? 'done2' : 'done1';
  sound(n);
}

function updateBattle() {
  if (intro > 0) { if (--intro === 0) battleButtons(); return; }
  if (!anim.cur && anim.queue.length) { anim.cur = anim.queue.shift(); anim.t = 0; }
  const c = anim.cur;
  if (c) {
    anim.t++;
    if (anim.t === 1) startSound(c);
    if (anim.t === floor(DUR[c.type] * (c.type === 'item' ? 0.72 : 0.52))) {
      impactSound(c);
      applyEvents(c);
      // 主の体力が半分を切ったら、曲を厚く速く
      const chief = battle.enemies.find(e => e.boss);
      if (chief && shownEnemy[chief.key] > 0 && shownEnemy[chief.key] <= chief.maxhp / 2) playMusic('battle', { boss: true, final: isFinal(), half: true });
    }
    if (anim.t >= DUR[c.type]) {
      anim.cur = null;
      if (!anim.queue.length) {
        if (battle.cc >= CC_MAX && shown.cc < CC_MAX) sound('cc_full');
        sync(); shownHp = battle.hero.hp; for (const e of battle.enemies) shownEnemy[e.key] = e.hp; for (const a of battle.allies) shownAlly[a.key] = a.hp;
        if (battle.over) finishDelay = 50;
        else if (!battle.enemies.some(e => e.key === battle.target && e.hp > 0)) battle.target = battle.enemies.find(e => e.hp > 0)?.key;
        battleButtons();
      }
    }
  }
  if (finishDelay > 0 && --finishDelay === 0) { endBattle(); return; }
  for (const k in anim.hurt) if (anim.hurt[k] > 0) anim.hurt[k]--;
  for (const k in anim.down) if (anim.down[k] < 30) anim.down[k]++;
  anim.pops = anim.pops.filter(p => ++p.t < 60);
  if (anim.shake > 0) anim.shake--;
}

/** 素材を手に入れて思いついたレシピを知らせる */
function ideaToast(ids) {
  if (!ids?.length) return;
  sound('idea');
  toast(ids.length > 2 ? `ひらめいた! 新しいレシピが${ids.length}個` : ids.map(i => `ひらめいた!「${RECIPES[i].name}」`).join(' '));
}
function endBattle() {
  const b = battle; battle = null; finishDelay = 0;
  const ids = b.enemies.map(e => e.id);
  state.hp = b.hero.hp;
  // 戦った敵を記録する(勝っても負けても逃げても)。次からは弱点が見える
  G.noteFoes(state, ids);
  if (b.over === 'run') { sound('flee'); field.stun(battleEnt); toast('うまく逃げた'); save(); backToField(); return; }
  if (b.over === 'lose') { jingle('defeat'); G.rest(state); goArea('atelier', 'pillar'); talk(STORY.lose, () => backToField()); return; }
  const wasRematch = ids.some(id => state.cleared[id] && ENEMIES[id].boss);
  const r = G.victory(state, ids);
  ideaToast(r.ideas);
  for (const u of r.bondUps || []) toast(`「${u.name}」との絆がレベル${u.level}になった! 体力・攻撃・防御が上がった`);
  for (const f of r.eliteFirst || []) toast(`初めて「${f.name}」に勝った! 初回報酬 SP+${f.sp}・ジェム+${f.gem}・「${G.nameOf(f.item.id)}」`);
  for (const f of r.eliteRematch || []) toast(`「${f.name}」再戦${f.wins}回目(${f.tierName})に勝利! SP+${f.sp}・ジェム+${f.gem}${f.extraDrops ? `・落とし物+${f.extraDrops}` : ''}${f.extraRare ? '・専用素材+1' : ''}`);
  const bossWin = ids.some(id => ENEMIES[id].boss);
  if (battleEnt?.guard != null) { const gr = G.guardDown(state, AREAS[field.area].gate, battleEnt.guard); toast(gr.solved ? '番人がすべてしずまった。風がやんでいく' : `風の番人をしずめた。あと${gr.left}組`); }
  field.remove(battleEnt); save(); jingle(bossWin ? 'bossdown' : 'victory'); playMusic('field');
  if (r.ups) sound('levelup', { after: bossWin ? 10 : 6.5 });
  mode = 'menu'; hud();
  const root = html(`<div class="box center" style="width:460px"><h2>${wasRematch ? '再戦に勝利' : '勝利'}</h2>${wasRematch ? '<p class="sub">主はさらに強くなって、また現れる。</p>' : ''}${(r.eliteRematch || []).map(f => `<p class="sub">寄り道の主・再戦${f.wins}回目「${f.tierName}」: SP+${f.sp}・ジェム+${f.gem}${f.extraDrops ? `・落とし物+${f.extraDrops}` : ''}${f.extraRare ? '・専用素材+1' : ''}。次はさらに少し強くなる。</p>`).join('')}<p>経験 +${r.exp}${r.ups ? ` <span class="good">レベルが ${state.lv} に上がった</span>` : ''}</p>
    <div class="col scroll" style="max-height:300px;margin:8px 0">${r.drops.map(i => itemCard(state, i)).join('') || '<p class="sub">落とし物はなかった</p>'}</div><button class="big main" data-act="close">つづける</button></div>`);
  actions(root, { close: () => {
    if (!r.advanced) return backToField();
    jingle('chapter');
    const next = r.advanced.end ? STORY.ending : STORY['chapter' + (r.advanced.boss + 1)];
    talk(next, () => {
      if (r.advanced.end) return showEnding();
      toMenu(); hud();
      const root2 = html(`<div class="box center" style="width:460px"><h2>大釜にかけらが戻った</h2><p style="margin:8px 0">心得に「品質上限${r.advanced.cap}」が現れた。SP で取ると上限が上がる。</p>${r.advanced.recipe ? `<p>新しいレシピ「${RECIPES[r.advanced.recipe].name}」も思いついた。</p>` : ''}${r.advanced.learned.length ? `<p class="good">仲間や強化パーツの作り方も思いついた: ${r.advanced.learned.map(i => RECIPES[i].name).join('、')}</p>` : ''}<div class="row" style="justify-content:center;margin-top:10px"><button class="big main" data-act="skill">心得を開く</button><button class="big" data-act="close">つづける</button></div></div>`);
      actions(root2, { skill: () => openMenu(ctx, 'skill'), close: () => backToField() });
    });
  } });
}

function showEnding() {
  toMenu(); hud(); playMusic('ending');
  const best = Math.max(0, ...Object.values(state.made));
  const next = (state.ngp || 0) + 2;
  const root = html(`<div class="box center" style="width:460px"><h2>おしまい — ユノと星の大釜</h2><p style="margin:10px 0">遊んでくれてありがとう。<br>Lv ${state.lv} ・ いちばん高い品質 <span class="q">${best}</span> ・ ${G.cycleLabel(state)}</p><p class="sub">このまま続けて、すべてのレシピの品質999を目指せます。</p><p style="margin-top:10px"><button class="big main" data-act="close">アトリエへ帰る</button> <button class="big" data-act="ngp">もう一周する(${next}周目)</button></p><p class="sub">もう一周すると、図鑑の記録とお気に入りだけを引き継いで、はじめから始まります。敵は少し強くなります。2周目以降にしか採れない素材もあります。</p></div>`);
  actions(root, {
    close: () => { goArea('atelier', 'pillar'); backToField(); },
    ngp: (_, el) => {
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'いまの記録は周回の引き継ぎに使われます。もう一周する?'; return; }
      state = G.startCycle(state); field.enter('atelier'); fade = 1; playMusic('field'); save();
      talk(STORY.ngp, () => backToField());
    },
  });
}

function drawBattle() {
  const b = battle, c = anim.cur, k = c ? anim.t / DUR[c.type] : 0;
  g.save();
  if (anim.shake) g.translate((frame % 2 ? 1 : -1) * anim.shake * 0.6, (frame % 3 - 1) * anim.shake * 0.4);
  drawScene(g, AREAS[field.area].theme, frame, W, H);
  // 仲間を狙って走る敵は、ユノや仲間より手前に描く(後ろに描くと隠れる)
  const front = [];
  b.enemies.forEach((e, i) => {
    const def = ENEMIES[e.id], [x, y] = slotPos(i);
    let act_ = 'idle', ak = 0, ox = 0, hopY = 0;
    if (intro > 0) {
      // 登場: 歩いて出てくる。主は立ち止まって吠える
      const u = 1 - intro / (def.boss ? 130 : 40);
      if (u < 0.55) { act_ = 'walk'; ox = (1 - u / 0.55) * 340; } else if (def.boss) { act_ = 'attack'; ak = min(0.5, (u - 0.55) * 1.3); }
    } else if (anim.down[e.key]) { act_ = 'down'; ak = anim.down[e.key] / 30; }
    else if (anim.hurt[e.key] > 0) { act_ = 'hurt'; ak = 1 - anim.hurt[e.key] / 20; }
    else if (c?.type === 'enemy' && c.from === e.key) {
      // 走りこむ → その場でなぐる → 跳んで戻る
      // 仲間だけを狙った一撃は、その仲間の所まで走る
        const prey = !c.events.some(v => v.type === 'hurt') && c.events.find(v => v.type === 'ahurt');
        const far = x - (prey ? allyAt(prey.who)[0] + 72 : HX + 130), go_ = span(k, 0, 0.34), back = span(k, 0.68, 1);
      ox = -far * (go_ - back);
        if (prey) hopY = (allyAt(prey.who)[1] - y) * -(go_ - back);
        const lift = hopY;
      if (go_ < 1) act_ = 'walk'; else if (back > 0) { act_ = 'walk'; hopY = (prey ? lift : 0) + sin(back * PI) * 50; } else { act_ = 'attack'; ak = span(k, 0.34, 0.68); }
    }
    if (act_ === 'down' && ak >= 1) return;
    const sc = def.boss || def.elite ? 5 : b.enemies.length > 2 ? 3.2 : 3.8;
    const draw1 = () => drawEnemy(g, def, x + ox, y - hopY, { f: frame + i * 40, act: act_, k: ak, scale: sc, key: 'b' + i });
    if (c?.type === 'enemy' && c.from === e.key && !c.events.some(v => v.type === 'hurt') && c.events.some(v => v.type === 'ahurt')) front.push(draw1); else draw1();
    if (intro > 0 || (e.hp <= 0 && shownEnemy[e.key] <= 0)) return;
    const top = y - (def.boss || def.elite ? 212 : max(142, (HEAD[def.sprite] || 0) * sc + 34));
    const v = shown.e[e.key];
    bar(x - 70, top, 140, shownEnemy[e.key] / e.maxhp, '#ff6a5a'); bar(x - 70, top + 12, 140, v.broken ? 1 : v.br / (e.brNeed || e.brMax), v.broken ? '#8ff0ff' : '#f2cf3f', 5);
    text(`${foeName(b, e)}${v.broken ? '(崩れ)' : ''}`, x, top - 6, 14);
    const sts = v.st.map(s => STATUS_NAME[s]).join(' ');
    // 弱点は戦ったことのある敵だけ。まだの敵は ??? のまま(弱点なしの敵も、まだなら ???)
    text(G.weakText(state, e.id) + (sts ? '  ' + sts : ''), x, top + 30, 11, '#ffe8a0');
    if (b.enemies.length > 1 && b.target === e.key && !c) { const yy = top - 36 + sin(frame * 0.15) * 4; g.beginPath(); g.moveTo(x - 10, yy); g.lineTo(x + 10, yy); g.lineTo(x, yy + 13); g.closePath(); fill(g, '#ffd35c'); line(g, '#6a3a10', 2); }
  });
  let pose = 'idle', pk = 0, ox = 0, hy = 0;
  const reach = () => slotPos(max(0, b.enemies.findIndex(e => e.key === b.target)))[0] - HX - 110;
  if (b.over === 'win' && !c && !anim.queue.length) { pose = 'win'; pk = 1 - finishDelay / 50; }
  else if (shownHp <= 0) pose = 'down';
  else if (c?.type === 'attack' || c?.type === 'skill' || c?.type === 'art') {
    const go_ = span(k, 0, 0.32), back = span(k, 0.72, 1);
    ox = (go_ - back) * reach();
    if (go_ < 1) pose = 'walk'; else if (back > 0) { pose = 'walk'; hy = sin(back * PI) * 60; } else { pose = 'attack'; pk = span(k, 0.32, 0.72); }
  }
  else if (c?.type === 'item') { pose = 'cast'; pk = k; }
  else if (c?.type === 'guard') { pose = 'guard'; pk = k; }
  else if (c?.type === 'enemy' && k > 0.55 && c.events.some(v => v.type === 'hurt')) { pose = b.hero.guard ? 'guard' : 'hurt'; pk = (k - 0.55) / 0.45; }
  b.allies.forEach((a, i) => {
    const [ax, ay] = ALLY_POS[i];
    let act_ = 'idle', ak = 0, dx = 0;
    if (anim.down[a.key]) { act_ = 'down'; ak = anim.down[a.key] / 30; }
    else if (anim.hurt[a.key] > 0) { act_ = 'hurt'; ak = 1 - anim.hurt[a.key] / 20; }
    else if (c?.type === 'ally' && c.from === a.key) {
      if (c.act === 'attack' || (c.act === 'skill' && a.role !== 'furnace' && a.role !== 'frost')) {
        const go_ = span(k, 0, 0.35), back = span(k, 0.75, 1);
        const hitTo = c.events.find(v => v.type === 'dmg')?.to ?? b.target;
        const tx = slotPos(max(0, b.enemies.findIndex(e => e.key === hitTo)))[0] - 110 - ax;
        dx = tx * (go_ - back); act_ = go_ < 1 || back > 0 ? 'walk' : c.act; ak = span(k, 0.35, 0.75);
      } else { act_ = c.act; ak = k; }
    }
    drawAlly(g, a, ax + dx, ay, { f: frame + i * 23, act: act_, k: ak, scale: 1.6 });
  });
  drawHero(g, battleHero, HX + ox, HY - hy, { dir: 'right', pose, k: pk, f: frame, scale: 4.6 });
  for (const f of front) f();
  if (b.hero.barrier > 0 || b.hero.shield > 0) { g.beginPath(); g.ellipse(HX, HY - 66, 74, 88, 0, 0, TAU); line(g, `rgba(170,230,255,${0.5 + sin(frame * 0.1) * 0.2})`, 3); }
  if (c?.type === 'item' && c.item) {
    const rec = RECIPES[c.item], ally = rec.target === 'ally';
    const targets = ally ? [[HX, HY - 60]] : (rec.target === 'all' ? b.enemies.map((_, i) => slotPos(i)) : [slotPos(max(0, b.enemies.findIndex(e => e.key === b.target)))]).map(([x, y]) => [x, y - 50]);
    if (k > 0.4 && k < 0.72) { const u = (k - 0.4) / 0.32; for (const [tx, ty] of targets) { const x = lerp(HX + 40, tx, u), y = lerp(HY - 110, ty, u) - sin(u * PI) * 120; icon(rec, x, y, 2.2, u * 7); } }
    if (k >= 0.72) { const u = (k - 0.72) / 0.28; for (const [tx, ty] of targets) burst(tx, ty, rec.color, u, ally, 1, rec.elem); }
  }
  if (c?.type === 'art' && k > 0.45 && k < 0.8) b.enemies.forEach((e, i) => { if (c.events.some(v => v.to === e.key)) { const [x, y] = slotPos(i); burst(x, y - 50, '#ffd25a', (k - 0.45) / 0.35); } });
  if (c?.type === 'skill' && k > 0.5 && k < 0.72) { const [x, y] = slotPos(max(0, b.enemies.findIndex(e => e.key === b.target))); burst(x, y - 50, '#aef2ff', (k - 0.5) / 0.22); }
  if (c?.type === 'attack' && k > 0.5 && k < 0.7) { const [x, y] = slotPos(max(0, b.enemies.findIndex(e => e.key === b.target))); burst(x - 20, y - 50, '#ffe9a0', (k - 0.5) / 0.2, false, 0.6); }
  g.restore();
  g.beginPath(); g.roundRect(16, 14, 330, 70, 14); fill(g, 'rgba(24,16,48,0.82)'); line(g, '#ffd878', 2);
  const hs = Object.keys(b.hero.st).map(s => STATUS_NAME[s]).join(' ');
  text(`ユノ  体力 ${shownHp}/${b.hero.maxhp}  ${hs}`, 30, 38, 15, '#fff', 'left'); bar(30, 47, 300, shownHp / b.hero.maxhp, '#5fd873', 10);
  for (let i = 0; i < CC_MAX; i++) { star(g, 38 + i * 24, 70, 8, 0.5); fill(g, i < shown.cc ? '#ffd35c' : '#4a3f6a'); }
  text('CC', 292, 75, 13, '#ffe08a', 'left');
  b.allies.forEach((a, i) => {
    const y = 92 + i * 34, hp = shownAlly[a.key];
    g.beginPath(); g.roundRect(16, y, 250, 30, 9); fill(g, 'rgba(24,16,48,0.78)'); line(g, '#8ab8e0', 1.4);
    text(`${a.name} ${hp}/${a.maxhp}`, 28, y + 16, 12, hp > 0 ? '#fff' : '#a898c0', 'left'); bar(28, y + 21, 226, hp / a.maxhp, '#5fc8d8', 4);
  });
  if (intro > 0 && b.enemies[0].boss) {
    const u = 1 - intro / 130, a = max(0, min(1, min(u * 5, (1 - u) * 6)));
    g.globalAlpha = a; g.fillStyle = 'rgba(20,8,36,0.75)'; g.fillRect(0, 130, W, 80); g.fillStyle = '#ffd35c'; g.fillRect(0, 132, W, 2); g.fillRect(0, 206, W, 2);
    text(ENEMIES[b.enemies[0].id].name, W / 2 + (1 - min(1, u * 3)) * 200, 184, 40, '#fff'); g.globalAlpha = 1;
  }
  hints([['ok', '決定'], ['up', 'ねらう敵'], ['pause', '設定']], W - 10, 28, 'right');
  if (intro <= 0 && !b.over) drawTurnOrder(b);
  for (const p of anim.pops) { g.globalAlpha = min(1, (60 - p.t) / 15); text(p.text, p.x, p.y - min(30, p.t * 2), p.size, p.color); g.globalAlpha = 1; }
}
/** 同じ名前の敵が並ぶときは A・B・C を付ける */
function foeName(b, e) {
  const name = ENEMIES[e.id].name, same = b.enemies.filter(x => x.id === e.id);
  return same.length > 1 ? `${name} ${'ABCDE'[same.indexOf(e)]}` : name;
}
/** いま合わせているボタンの行動(行動順の予告に使う) */
function aimedAction(b) {
  const el = document.querySelector(document.body.classList.contains('keys') ? '.actions button.focus' : '.actions button:hover');
  if (!el || el.disabled || busy()) return null;
  const type = el.dataset.act;
  return ['attack', 'skill', 'art', 'guard', 'item'].includes(type) ? { type, slot: +el.dataset.arg, target: b.target } : null;
}
const orderHero = newHero();
const STOP_NAME = { broken: '崩れ', freeze: '凍結', para: 'しびれ', sleep: '眠り' };
/** 行動順: 左がいま。右へ順に番が来る */
function drawTurnOrder(b) {
  const a = aimedAction(b), list = turnOrder(b, a, 10), x0 = 372, y = 42, w = 52, step = 57;
  g.beginPath(); g.roundRect(x0 - 10, y - 6, W - x0 - 2, 74, 12); fill(g, 'rgba(24,16,48,0.82)'); line(g, '#ffd878', 2);
  list.forEach((u, i) => {
    const x = x0 + i * step, now = i === 0, mine = u.side === 'hero', e = u.side === 'enemy' ? b.enemies.find(q => q.key === u.key) : null, m = u.side === 'ally' ? b.allies.find(q => q.key === u.key) : null;
    const ghost = !!(a && u.next);
    const lift = ghost ? sin(frame * 0.15) * 3 - 3 : 0;
    g.save(); g.beginPath(); g.roundRect(x, y + lift, w, 48, 8);
    fill(g, e ? (u.big ? '#a8283c' : '#5a2a48') : mine ? '#2c6a5a' : '#2a4a7a');
    g.save(); g.clip();
    if (u.stop) g.globalAlpha = 0.45;
    const cx = x + w / 2, by = y + lift + 46;
    if (mine) drawHero(g, orderHero, cx, by + 14, { dir: 'right', pose: 'idle', k: 0, f: 0, scale: 1.9 });
    else if (m) drawAlly(g, m, cx, by, { f: 0, act: 'idle', k: 0, scale: 0.6 });
    else { const def = ENEMIES[e.id], big = def.boss || def.elite, sc = big ? 1.35 : 1.75; drawEnemy(g, def, cx, by + (big ? 32 : 6), { f: 0, act: 'idle', k: 0, scale: sc, key: 'order' + u.key }); }
    g.restore();
    g.beginPath(); g.roundRect(x, y + lift, w, 48, 8);
    line(g, ghost ? '#fff27a' : now ? '#ffffff' : u.delayed ? '#7fe0ff' : e && e.key === b.target && b.enemies.length > 1 ? '#ffd35c' : 'rgba(255,255,255,0.35)', ghost || now ? 3 : 1.6);
    g.restore();
    if (e && b.enemies.filter(q => q.id === e.id).length > 1) text('ABCDE'[b.enemies.filter(q => q.id === e.id).indexOf(e)], x + 9, y + lift + 13, 13, '#ffe08a');
    const tag = now ? 'いま' : ghost ? '次のユノ' : u.big ? '大技!' : u.stop ? STOP_NAME[u.stop] : u.delayed ? '遅れ' : '';
    if (tag) text(tag, x + w / 2, y + 63 + lift, 11, ghost ? '#fff27a' : u.big ? '#ff9a8a' : u.stop || u.delayed ? '#9fe8ff' : '#fff');
  });
}
function bar(x, y, w, v, color, h = 8) { g.fillStyle = 'rgba(20,12,40,0.8)'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = color; g.fillRect(x, y, w * max(0, min(1, v)), h); }
function text(t, x, y, size, color = '#fff', align = 'center') { g.font = `800 ${size}px "BIZ UDPGothic","Meiryo",sans-serif`; g.textAlign = align; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#2b1638'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); g.textAlign = 'left'; }
const icons = {};
function iconImg(rec) { const key = rec.icon + rec.color; if (!icons[key]) { icons[key] = new Image(); icons[key].src = iconURL(rec.icon, rec.color); } return icons[key]; }
function icon(rec, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(iconImg(rec), -18 * s, -18 * s, 36 * s, 36 * s); g.restore(); }
/** はじける光。属性ごとに形が違う */
function burst(x, y, color, u, soft = false, size = 1, elem = null) {
  g.save();
  const blast = elem && !soft;
  // 道具が当たったときは、煙を奥に、白い閃光を先に
  if (blast) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.4, r = (16 + u * 70) * size, rr = (14 + u * 30 + (i % 3) * 7) * size; g.beginPath(); g.arc(x + cos(a) * r, y + sin(a) * r * 0.7 - u * 36, rr, 0, TAU); g.fillStyle = elem === 'fire' ? `rgba(70,46,60,${0.5 * (1 - u)})` : `rgba(236,240,255,${0.42 * (1 - u)})`; g.fill(); }
  g.globalCompositeOperation = 'lighter';
  if (blast && u < 0.35) glow(g, x, y, 150 * size, '#ffffff', 1 - u / 0.35);
  glow(g, x, y, (50 + u * 90) * size, color, 1 - u);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = min(1, (1 - u) * 1.8);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + i, r = (20 + u * (90 + (i % 3) * 30)) * size, px = x + cos(a) * r, py = y + (soft ? -u * 70 + sin(a) * r * 0.4 : sin(a) * r), s = max(0.1, (11 - u * 10) * size);
    if (elem === 'fire') { g.beginPath(); g.moveTo(px - s, py); g.quadraticCurveTo(px, py - s * 3, px + s, py); g.quadraticCurveTo(px, py + s, px - s, py); g.fillStyle = color; g.fill(); }
    else if (elem === 'ice') { g.beginPath(); g.moveTo(x + cos(a) * r * 0.5, y + sin(a) * r * 0.5); g.lineTo(px, py); line(g, color, s * 0.5); }
    else if (elem === 'bolt') { if (i % 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a + 0.3) * r * 0.5, y + sin(a + 0.3) * r * 0.5); g.lineTo(x + cos(a - 0.2) * r * 0.75, y + sin(a - 0.2) * r * 0.75); g.lineTo(px, py); line(g, color, 3 * (1 - u) + 1); } }
    else if (elem === 'wind') { g.beginPath(); g.arc(x, y, r, a + u * 4, a + u * 4 + 0.7); line(g, color, s * 0.5); }
    else { star(g, px, py, s * 1.3, 0.35, 4, a); fill(g, color); line(g, '#fff', 1.5); }
  }
  if (!soft) { g.globalAlpha = 1 - u; g.beginPath(); g.arc(x, y, (20 + u * 100) * size, 0, TAU); line(g, color, 6 * (1 - u) + 1); }
  g.restore();
}

// ---------- タイトル ----------
const titleHero = newHero();
let floaters = null;
const titleIcons = () => (floaters ||= ['neutral', 'paper', 'bomb', 'ring', 'sickle3'].filter(id => RECIPES[id]).map(id => Object.assign(new Image(), { src: iconURL(RECIPES[id].icon, RECIPES[id].color) })));
function showTitle() {
  mode = 'title'; state = null; battle = null; fade = 0; banner = null; hud(); playMusic('title');
  const has = !!loadSave();
  const root = html(`<div class="titlebox">
    <div class="col" style="align-items:center">${has ? '<button class="big main" data-act="cont">つづきから</button>' : ''}<button class="big ${has ? '' : 'main'}" data-act="new">はじめから</button></div></div>`);
  actions(root, {
    cont: () => { state = loadSave(); if (!state) return showTitle(); goArea(state.area); backToField(); },
    new: (_, el) => {
      if (has && el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'いまの記録を消して始める?'; return; }
      state = G.newGame(); field.enter('atelier'); fade = 1; playMusic('field'); save();
      talk(STORY.opening, () => backToField());
    },
  });
}
function drawTitle() {
  drawTitleBack(g, frame, W, H);
  glow(g, 358, 500, 200, '#6ff0d8', 0.5 + sin(frame * 0.04) * 0.08);
  drawVortex(g, frame);
  drawHero(g, titleHero, 200, 560, { dir: 'down', scale: 11.5, f: frame });
  drawCauldron(g, 362, 566, 10, frame);
  drawFloating(g, frame, titleIcons());
  drawTitleFront(g, frame, W, H);
  drawLogo(g, 686, 128, frame);
}

/** 調合中: 大釜をまぜ、素材の色の光が渦を巻いて、できた品が浮かび上がる */
function drawStir() {
  const t = stir.t, rec = RECIPES[stir.item.id];
  drawWorkshop(g, frame, W, H);
  const rise = max(0, min(1, (t - 92) / 26));
  glow(g, 540, 400, 260 + rise * 180, rec.color, 0.3 + sin(t * 0.1) * 0.08 + rise * 0.4);
  if (rise > 0.5) drawCauldron(g, 500, 510, 10, frame);
  drawHero(g, stir.hero, 390, 510, { dir: 'down', pose: rise > 0.5 ? 'win' : 'stir', k: max(0, rise - 0.5) * 2, f: frame, scale: 10 });
  for (let i = 0; i < 26; i++) { const u = (t * 0.011 + i / 26) % 1, a = i * 2.4 + t * 0.05; star(g, 505 + sin(a) * (30 + u * 150), 420 - u * 300, (1 - u) * 11, 0.4, 4); fill(g, i % 3 ? '#fff6b0' : rec.color); }
  if (rise > 0) { const y = 390 - rise * 170; g.save(); g.translate(640, y); g.rotate(t * 0.01); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(150 * rise, -12); g.lineTo(150 * rise, 12); g.closePath(); const ray = g.createRadialGradient(0, 0, 20, 0, 0, 150 * rise + 1); ray.addColorStop(0, `rgba(255,214,90,${0.5 * rise})`); ray.addColorStop(1, 'rgba(255,214,90,0)'); fill(g, ray); } g.restore(); glow(g, 640, y, 110, '#fff3b0', rise); icon(rec, 640, y, 1.2 + rise * 1.6, sin(t * 0.08) * 0.12); }
}
function finishStir() { const { done, item } = stir; stir = null; mode = 'menu'; craftSound(item); hud(); done(); }

// ---------- 入力 ----------
const DIRS = ['left', 'right', 'up', 'down'];
onAction((a, repeat) => {
  unlock();
  if (mode === 'field') {
    if (repeat) return;
    if (a === 'ok') field.interact();
    else if (a === 'map') { toMenu(); openMap(ctx); }
    else if (a === 'note') { toMenu(); openMenu(ctx); }
    else if (a === 'pause') { toMenu(); openSettings(ctx); }
    return;
  }
  if (mode === 'dialog') { if ((a === 'ok' || a === 'back') && !repeat) dialog?.next(); return; }
  if (mode === 'stir') { if ((a === 'ok' || a === 'back') && !repeat) finishStir(); return; }
  if (mode === 'travel') return;
  if (mode === 'battle' && paused) { /* 下の画面操作へ */ }
  else if (mode === 'battle') {
    if (a === 'pause') { paused = true; openSettings(ctx); return; }
    if (a === 'up') return cycleTarget(-1);
    if (a === 'down') return cycleTarget(1);
    if (a === 'left' || a === 'right') { moveFocus(panelEl, a); sound('move'); }
    else if (a === 'ok' && !repeat) press(panelEl);
    return;
  }
  // 画面(メニューとタイトル)
  if (DIRS.includes(a)) { moveFocus(panelEl, a); sound('move'); }
  else if (repeat) return;
  else if (a === 'ok') press(panelEl);
  else if (a === 'back' || a === 'pause' || (a === 'note' && panelEl.querySelector('.full')) || (a === 'map' && panelEl.querySelector('.worldmap'))) {
    (panelEl.querySelector('[data-act="back"]') || panelEl.querySelector('[data-act="close"]'))?.click();
  }
});
new MutationObserver(() => refocus(panelEl)).observe(panelEl, { childList: true });

view.addEventListener('pointerdown', e => {
  const r = view.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  if (mode === 'field') field.clickTile(floor((x + field.cam[0]) / T), floor((y + field.cam[1]) / T));
  if (mode === 'battle' && battle) battle.enemies.forEach((en, i) => { const [ex, ey] = slotPos(i); if (en.hp > 0 && abs(x - ex) < 90 && y > ey - 190 && y < ey + 20) battle.target = en.key; });
});
addEventListener('pointerdown', unlock);

// ---------- くり返し(60コマ/秒に固定) ----------
let last = performance.now(), acc = 0, held = false;
function tick() {
  frame++;
  if (mode === 'field') { const [ax, ay] = axis(); field.ax = ax; field.ay = ay; field.run = isDown('run'); field.update(); }
  if (mode === 'battle' && battle && !paused) updateBattle();
  if (mode === 'stir' && ++stir.t >= 140) finishStir();
  if (mode === 'travel') { travelTo.t++; if (travelTo.t === 40) { field.enter(travelTo.area, 'pillar'); banner = { text: AREAS[field.area].name, t: 0 }; playMusic('field'); save(); } if (travelTo.t >= 76) { travelTo = null; mode = 'field'; hud(); } }
  if (fade > 0) fade = max(0, fade - 0.05);
  if (banner && ++banner.t > 130) banner = null;
}
function draw() {
  g.setTransform(K, 0, 0, K, 0, 0);
  if (mode === 'title' || !state) drawTitle();
  else if (mode === 'stir') drawStir();
  else if (mode === 'battle' && battle) drawBattle();
  else {
    if (mode === 'menu' && panelEl.querySelector('.mix')) return drawWorkshop(g, frame, W, H, drawCauldron);
    field.draw(g, W, H);
    if (mode === 'field' && field.prompt) { const [x, y] = field.prompt, label = keyName('ok'); g.font = '800 14px "BIZ UDPGothic",sans-serif'; const w = g.measureText(label).width + 18; g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 24, 8); fill(g, '#fff6dc'); line(g, '#7a5226', 2); g.fillStyle = '#3a2412'; g.textAlign = 'center'; g.fillText(label, x, y + 1); g.textAlign = 'left'; }
    if (mode === 'field') hints([['ok', '調べる'], ['run', '走る'], ['map', '地図'], ['note', 'ノート'], ['pause', '設定']], 16, H - 12);
    if (mode === 'travel') drawTravel();
    if (fade > 0) { g.fillStyle = `rgba(20,14,40,${fade})`; g.fillRect(0, 0, W, H); }
    if (banner && mode === 'field') { g.globalAlpha = max(0, min(1, min(banner.t / 14, (130 - banner.t) / 24))); g.fillStyle = 'rgba(24,16,48,0.7)'; g.beginPath(); g.roundRect(W / 2 - 160, 70, 320, 46, 23); g.fill(); line(g, '#ffd878', 2); text(banner.text, W / 2, 101, 22); g.globalAlpha = 1; }
  }
  if (mode === 'dialog' && dialog) drawPortrait();
}
/** 画面のすみの操作の手引き */
function hints(list, x, y, align = 'left') {
  g.font = '800 12px "BIZ UDPGothic",sans-serif';
  const lab = a => (a === 'up' ? '↑↓' : keyName(a));
  const ws = list.map(([a, t]) => [g.measureText(lab(a)).width + 14, g.measureText(t).width]);
  let cx = align === 'right' ? x - ws.reduce((n, [a, b]) => n + a + b + 18, 0) : x;
  list.forEach(([a, t], i) => {
    const [kw, tw] = ws[i];
    g.beginPath(); g.roundRect(cx - 5, y - 15, kw + tw + 16, 22, 11); fill(g, 'rgba(24,16,48,0.62)');
    g.beginPath(); g.roundRect(cx, y - 12, kw, 16, 5); fill(g, '#fff6dc');
    g.fillStyle = '#3a2412'; g.fillText(lab(a), cx + 7, y); g.fillStyle = '#fff'; g.fillText(t, cx + kw + 5, y);
    cx += kw + tw + 24;
  });
}
/** 灯柱の移動: 光の柱に包まれて消え、行き先に現れる */
function drawTravel() {
  const t = travelTo.t, u = max(0, t < 40 ? t / 40 : (76 - t) / 36), x = field.cx * T - field.cam[0], y = field.cy * T + 14 - field.cam[1];
  const beam = g.createLinearGradient(x - 60, 0, x + 60, 0); beam.addColorStop(0, 'rgba(160,240,255,0)'); beam.addColorStop(0.5, `rgba(230,255,255,${min(1, u * 1.4)})`); beam.addColorStop(1, 'rgba(160,240,255,0)');
  g.fillStyle = beam; g.fillRect(x - 60, 0, 120, max(0, y));
  for (let i = 0; i < 24; i++) { const k = (t * 0.03 + i / 24) % 1; star(g, x + sin(i * 2.4 + t * 0.2) * 46 * (1 - k * 0.5), y - k * 260, max(0.1, 7 * (1 - k) * u), 0.35, 4); fill(g, '#ffffff'); }
  if (u > 0.55) { g.fillStyle = `rgba(230,252,255,${(u - 0.55) / 0.45})`; g.fillRect(0, 0, W, H); }
}
function loop(now) {
  acc = min(100, acc + now - last); last = now;
  let n = 0; while (acc >= 1000 / 60) { pollPad(); if (!held) tick(); acc -= 1000 / 60; n++; }
  if (n) draw();
  requestAnimationFrame(loop);
}
showTitle();
requestAnimationFrame(loop);

// 開発時の確認用
window.__hg = { get state() { return state; }, get mode() { return mode; }, get battle() { return battle; }, field, G, beginBattle, ctx, set hold(v) { held = v; }, step(n = 1) { for (let i = 0; i < n; i++) tick(); draw(); } };

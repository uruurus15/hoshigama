// game.js — 持ち物・調合の確定・心得・装備・採取・章の進行(画面に依存しない)
import { MATERIALS, RECIPES, TRAITS, TRAIT_POOLS, SIDE_TRAITS, traitEff, lvOf, SKILLS, ENEMIES, CAPS, START } from './data.js';
import { evaluate, makeItem, whyNot, defOf, toolStats } from './alchemy.js';
import { AREAS, CHAPTERS, NODE_TOOL } from './world.js';

export const SAVE_KEY = 'hoshigama.save.v1'; // 鍵の名は変えない(古い記録を読み継ぐ)
export const TOOL_FOR = NODE_TOOL;

export function newGame() {
  const s = { v: 3, chapter: 0, won: false, sp: 30, gem: 0, uid: 1, inv: [], recipes: [...START.recipes], skills: [], lv: 1, exp: 0,
    equip: { weapon: null, armor: null, charm: null }, tools: { sickle: null, axe: null, net: null }, pouch: [null, null, null, null, null, null],
    party: [null, null], parts: {}, opened: {}, traitSeen: {}, fav: {}, favR: {}, dupPot: false, hp: 0, area: 'atelier', pos: [4, 5], visited: { atelier: true }, made: {}, cleared: {}, opts: {}, seen: {}, chests: {} };
  for (const [id, q, n] of START.items) for (let i = 0; i < n; i++) s.inv.push({ uid: s.uid++, id, q: q + (i % 3) * 3, traits: i === 0 && (id === 'dew' || id === 'sunleaf') ? ['q1'] : [] });
  s.hp = heroStats(s).maxhp;
  for (const it of s.inv) s.seen[it.id] = true;
  return s;
}

export function bonuses(s) {
  const b = { uses: 0, gq: 0, gn: 0, sp: 0, make: 0, pouch: 0, slot: 0, cap: CAPS[0], rebuild: false, dup: !!s.dupPot };
  for (const id of s.skills) {
    const e = SKILLS.find(k => k.id === id)?.eff; if (!e) continue;
    for (const k of ['uses', 'gq', 'gn', 'sp', 'make', 'pouch', 'slot']) if (e[k]) b[k] += e[k];
    if (e.cap) b.cap = Math.max(b.cap, e.cap);
    if (e.rebuild) b.rebuild = true;
  }
  return b;
}
/** 品質上限 = SP で取った節の値 */
export const capOf = s => bonuses(s).cap;
export const find = (s, uid) => s.inv.find(i => i.uid === uid);
export const nameOf = id => defOf(id)?.name || id;
export const kindOf = id => (MATERIALS[id] ? 'material' : RECIPES[id]?.kind);
export const mixOpts = (s, traits) => { const b = bonuses(s); return { cap: b.cap, extraUses: b.uses, extraSlot: b.slot, traits, known: s.recipes, chapter: s.chapter }; };
export const pouchSize = s => 4 + bonuses(s).pouch;
export function isUsed(s, uid) { return Object.values(s.equip).includes(uid) || Object.values(s.tools).includes(uid) || s.pouch.includes(uid) || s.party.includes(uid) || Object.values(s.parts).some(p => Object.values(p).includes(uid)); }
/** 素材として消えたり壊されたりしない品(使っている品とお気に入り) */
export const isKept = (s, it) => isUsed(s, it.uid) || !!s.fav[it.id];

/** 装備と特性の効き目をまとめたもの p と、戦いの能力値 */
// 素早さは主のおよそ2倍を超えた分が3分の1しか効かない(そのまま足すと主がほとんど動けない)
export const SPD_SOFT = 22;
const softSpd = v => (v > SPD_SOFT ? SPD_SOFT + (v - SPD_SOFT) / 3 : v);
export function heroStats(s) {
  const st = { maxhp: 100 + s.lv * 10, atk: 9 + s.lv, def: 3 + Math.floor(s.lv / 2), spd: 10 };
  const p = {};
  const add = (k, v) => { p[k] = (p[k] || 0) + v; };
  for (const uid of Object.values(s.equip)) {
    const it = uid && find(s, uid); if (!it) continue;
    for (const [k, v] of Object.entries(it.stats || {})) add(k, v);
    for (const t of it.traits) for (const [k, v] of Object.entries(traitEff(t, lvOf(it, t)))) add(k, v);
    for (const [k, v] of Object.entries(it.grants || {})) add(k, v);
  }
  // 持ち歩く採取道具の特性と素材効果も働く(道具そのものの数値は採取のときに数える)
  for (const uid of Object.values(s.tools)) {
    const it = uid && find(s, uid); if (!it) continue;
    for (const t of it.traits) for (const [k, v] of Object.entries(traitEff(t, lvOf(it, t)))) add(k, v);
    for (const [k, v] of Object.entries(it.grants || {})) add(k, v);
  }
  st.atk += p.atk || 0; st.def += p.def || 0; st.maxhp += p.hp || 0; st.spd += (p.spd || 0) * 0.3;
  st.atk = Math.round(st.atk * (1 + (p.atkP || 0) / 100)); st.def = Math.round(st.def * (1 + (p.defP || 0) / 100));
  st.maxhp = Math.round(st.maxhp * (1 + (p.hpP || 0) / 100)); st.spd = softSpd(st.spd * (1 + (p.spdP || 0) / 100));
  st.p = p;
  return st;
}

// ---- 仲間 ----
export const PARTY_SIZE = 2;
export const PART_SLOTS = [['arm', '腕'], ['shell', '外殻'], ['heart', '心核']];
/** 役割ごとの体の作り: 体力・攻撃・防御・素早さの倍率 */
const ROLE = { guard: [1.5, 0.6, 1.4, 0.9], hammer: [1.2, 1, 1.1, 0.85], furnace: [1, 1.05, 0.9, 0.9], nurse: [0.9, 0.6, 0.9, 1.05], wind: [0.8, 0.8, 0.8, 1.35], frost: [0.8, 1.1, 0.8, 1.1] };
export const ROLE_NAME = { guard: '守り', hammer: '崩し', furnace: '火の全体', nurse: '回復', wind: 'CC支援', frost: '氷の攻め' };
/** 仲間ひとりの能力。本体と部品の数値・特性・素材効果をまとめる。hero = ユノの装備の効き目 */
export function allyStats(s, uid, hero = heroStats(s).p) {
  const it = find(s, uid); if (!it) return null;
  const rec = RECIPES[it.id], [mh, ma, md, ms] = ROLE[rec.role], k = 0.45 + it.q / 600, p = {};
  const add = (key, v) => { p[key] = (p[key] || 0) + v; };
  for (const x of [it, ...Object.values(s.parts[uid] || {}).map(u => find(s, u)).filter(Boolean)]) {
    for (const [key, v] of Object.entries(x.stats || {})) add(key, v);
    for (const [key, v] of Object.entries(x.grants || {})) add(key, v);
    for (const t of x.traits) for (const [key, v] of Object.entries(traitEff(t, lvOf(x, t)))) add(key, v);
  }
  return {
    uid, id: it.id, name: rec.name, role: rec.role, color: rec.color, p,
    maxhp: Math.round(((90 + s.lv * 9) * mh * k + (p.hp || 0)) * (1 + ((p.hpP || 0) + (hero.allyHp || 0) + (p.allyHp || 0)) / 100)),
    atk: Math.round(((10 + s.lv * 1.1) * ma * k + (p.atk || 0)) * (1 + ((p.atkP || 0) + (hero.allyUp || 0) + (hero.polUp || 0) + (p.allyUp || 0) + (p.polUp || 0)) / 100)),
    def: Math.round(((4 + s.lv * 0.5) * md * k + (p.def || 0)) * (1 + (p.defP || 0) / 100)),
    spd: softSpd((10 * ms + (p.spd || 0) * 0.3) * (1 + (p.spdP || 0) / 100)),
  };
}
export function toggleMember(s, uid) {
  const at = s.party.indexOf(uid);
  if (at >= 0) { s.party[at] = null; return true; }
  const free = s.party.indexOf(null);
  if (free < 0) return false;
  s.party[free] = uid; return true;
}
/** 部品を仲間に付ける。同じ所の古い部品と入れ替える。もう一度で外す */
export function setPart(s, ally, uid) {
  const it = find(s, uid), slot = it && RECIPES[it.id]?.slot;
  if (!slot || !find(s, ally)) return false;
  const had = s.parts[ally]?.[slot] === uid;
  for (const p of Object.values(s.parts)) for (const [k, u] of Object.entries(p)) if (u === uid) delete p[k];
  s.parts[ally] ||= {};
  if (had) delete s.parts[ally][slot]; else s.parts[ally][slot] = uid;
  return true;
}
/** 章が進むと思いつくレシピ(仲間と部品) */
export function unlock(s) {
  const got = Object.keys(RECIPES).filter(id => RECIPES[id].unlock && RECIPES[id].unlock <= s.chapter && !s.recipes.includes(id));
  s.recipes.push(...got); return got;
}

// ---- 調合 ----
/** 名前で指定される品(道具や装備を素材にするレシピがある) */
const NEEDED = new Set(Object.values(RECIPES).flatMap(r => r.rings.map(g => g.need)).filter(n => RECIPES[n]));
/** 投入できる素材: 装備・携行していない素材と中間素材、指定される品 */
export const ingredients = s => s.inv.filter(i => !isUsed(s, i.uid) && (kindOf(i.id) === 'material' || NEEDED.has(i.id)));

// ---- ひらめき: 指定素材を手に入れると、それを使うレシピを思いつく ----
export function spark(s) {
  const got = [];
  for (const [id, r] of Object.entries(RECIPES)) if (r.spark && s.seen[r.spark] && s.chapter >= r.tier && !s.recipes.includes(id)) { s.recipes.push(id); got.push(id); }
  return got;
}
/** 品を手に入れた記録。戻り値 = 新しく思いついたレシピ */
export function note(s, items) { for (const it of items) { s.seen[it.id] = true; for (const t of it.traits || []) s.traitSeen[t] = true; } return spark(s); }

export function spFor(s, recipeId, q) {
  const first = s.made[recipeId] ? 0 : 18;
  return Math.round((5 + q / 22 + RECIPES[recipeId].tier * 3 + first) * (1 + bonuses(s).sp));
}

/** 一度にできる数。中間素材だけ増える */
export function makeCount(s, recipeId, ev) {
  const rec = RECIPES[recipeId];
  return rec.kind === 'material' ? rec.make + (ev.effects.make || 0) + bonuses(s).make : 1;
}

/** placements の uid を消費して品を作る。rebuildUid を渡すと、その品を作り直す(足した分だけ消費) */
export function toggleFav(s, id, key = 'fav') { if (s[key][id]) delete s[key][id]; else s[key][id] = true; }

export function craft(s, recipeId, placements, traits, rebuildUid = null) {
  const rec = RECIPES[recipeId];
  const old = rebuildUid ? find(s, rebuildUid) : null;
  if (!old && !s.recipes.includes(recipeId)) return { ok: false, why: 'まだ覚えていないレシピ' };
  const kept = old ? old.mix.placements.length : 0;
  if (old && (!bonuses(s).rebuild || old.mix.recipe !== recipeId || placements.length <= kept)) return { ok: false, why: 'リビルドできない' };
  const added = placements.slice(kept);
  for (const p of added) {
    const it = find(s, p.item.uid);
    if (!it || isUsed(s, it.uid) || it.uid === rebuildUid) return { ok: false, why: '使えない素材がある' };
  }
  const opts = { ...mixOpts(s, traits), keep: old?.traits, keepTl: old?.tl }, done = placements.slice(0, kept);
  for (const p of added) { const why = whyNot(recipeId, done, p.ring, p.item, opts); if (why) return { ok: false, why }; done.push(p); }
  const ev = evaluate(recipeId, placements, opts);
  if (!ev.ready) return { ok: false, why: 'まだ完成しない(必須の環が空いている)' };

  const made = makeItem(recipeId, placements, opts);
  if (old && made.q < old.q) made.q = old.q;
  const usedIds = new Set(added.map(p => p.item.uid));
  s.inv = s.inv.filter(i => !usedIds.has(i.uid));
  const count = old ? 1 : makeCount(s, recipeId, ev);
  const items = [];
  for (let i = 0; i < count; i++) {
    const item = { uid: old ? old.uid : s.uid++, ...made, traits: [...made.traits], tl: { ...made.tl }, grants: { ...made.grants } };
  for (const t of item.traits) s.traitSeen[t] = true;
    // リビルドは中間素材では使わない(同じ配分を複数の品が持つため、品ごとに分ける)
    if (old) s.inv[s.inv.findIndex(x => x.uid === old.uid)] = item; else s.inv.push(item);
    items.push(item);
  }
  const gained = old ? Math.round(spFor(s, recipeId, made.q) * 0.3) : spFor(s, recipeId, made.q);
  s.sp += gained;
  s.made[recipeId] = Math.max(s.made[recipeId] || 0, made.q);
  const ideas = ev.ideas.filter(id => !s.recipes.includes(id));
  s.recipes.push(...ideas);
  ideas.push(...note(s, items));
  s.hp = Math.min(s.hp, heroStats(s).maxhp);
  return { ok: true, item: items[0], count, sp: gained, ideas, ev };
}

export const keyReady = (s, key) => s.inv.some(i => i.id === key && i.q >= RECIPES[key].need);
/** 開いている仕掛け */
export const openGates = s => Object.fromEntries([...CHAPTERS.map(c => [c.key, keyReady(s, c.key) || !!s.cleared[c.boss]]), ...Object.keys(s.opened).map(id => ['o:' + id, true])]);
export const hasItem = (s, id) => s.inv.some(i => i.id === id);
/** 障害物を調べる。道具があれば開け、なければ作り方を思いつく */
export function tryObstacle(s, areaId, tool) {
  if (hasItem(s, tool)) { s.opened[areaId] = true; return { opened: true }; }
  const idea = !s.recipes.includes(tool);
  if (idea) s.recipes.push(tool);
  return { opened: false, idea };
}

// ---- 心得 ----
export function skillState(s, k) {
  if (s.skills.includes(k.id) || (k.eff.recipe && s.recipes.includes(k.eff.recipe))) return 'got';
  if (s.chapter < k.ch) return 'locked';
  if (k.req && !s.skills.includes(k.req)) return 'need';
  return s.sp >= k.cost ? 'can' : 'poor';
}
export function learn(s, id) {
  const k = SKILLS.find(x => x.id === id);
  if (!k || skillState(s, k) !== 'can') return false;
  s.sp -= k.cost; s.skills.push(id);
  if (k.eff.recipe) s.recipes.push(k.eff.recipe);
  return true;
}

// ---- 装備と携行 ----
export function equip(s, uid) {
  const it = find(s, uid); if (!it) return false;
  const kind = kindOf(it.id);
  if (kind === 'weapon' || kind === 'armor' || kind === 'charm') s.equip[kind] = s.equip[kind] === uid ? null : uid;
  else if (kind === 'tool') { const t = RECIPES[it.id].tool; s.tools[t] = s.tools[t] === uid ? null : uid; }
  else if (kind === 'item') {
    const at = s.pouch.indexOf(uid);
    if (at >= 0) s.pouch[at] = null;
    else { const free = s.pouch.findIndex((u, i) => !u && i < pouchSize(s)); if (free < 0) return false; s.pouch[free] = uid; }
  } else if (kind === 'companion') { if (!toggleMember(s, uid)) return false; }
  else return false;
  s.hp = Math.min(s.hp, heroStats(s).maxhp);
  return true;
}

// ---- ジェム ----
export const gemValue = it => Math.floor(it.q / 50) + (RECIPES[it.id]?.tier ?? MATERIALS[it.id]?.tier ?? 0) + 1;
export const dupCost = it => gemValue(it) * 4 + 6;
export function reduce(s, uid) {
  const it = find(s, uid);
  if (!bonuses(s).dup || !it || isKept(s, it) || ['key', 'explore'].includes(kindOf(it.id))) return false;
  s.gem += gemValue(it); s.inv = s.inv.filter(i => i !== it); return true;
}
export function duplicate(s, uid) {
  const it = find(s, uid);
  if (!bonuses(s).dup || !it || ['key', 'explore'].includes(kindOf(it.id)) || s.gem < dupCost(it)) return false;
  s.gem -= dupCost(it); s.inv.push({ ...JSON.parse(JSON.stringify(it)), uid: s.uid++ }); return true;
}

// ---- 採取 ----
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
/** 素材ごとに付きうる特性は4つに決まっている(同じ素材を集めれば、同じ特性を重ねられる) */
export function traitCands(id) {
  const tier = MATERIALS[id].tier, pool = TRAIT_POOLS[Math.max(0, Math.min(tier, TRAIT_POOLS.length - 1))];
  const i = Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier).indexOf(id);
  return [0, 1, 2, 3].map(j => pool[(i * 4 + j) % pool.length]);
}
export function rollTraits(tier, rnd, bonus = 0, side = null, id = null) {
  const pool = MATERIALS[id] ? traitCands(id) : TRAIT_POOLS[Math.max(0, Math.min(tier, TRAIT_POOLS.length - 1))];
  const out = [];
  if (rnd() < 0.3 * (1 + bonus)) out.push(pick(pool, rnd));
  if (out.length && rnd() < 0.2 * (1 + bonus)) { const t = pick(pool, rnd); if (!out.includes(t)) out.push(t); }
  if (side !== null && rnd() < 0.22 * (1 + bonus)) out.push(pick(SIDE_TRAITS[side], rnd));
  return out;
}

export function gather(s, areaId, type, useTool, rnd = Math.random) {
  const area = AREAS[areaId], toolName = TOOL_FOR[type];
  const tool = useTool && s.tools[toolName] ? find(s, s.tools[toolName]) : null;
  const ts = tool ? toolStats(tool) : {};
  const table = area.nodes[type][tool ? toolName : 'none'];
  const b = bonuses(s), p = heroStats(s).p;
  const count = 2 + b.gn + (tool ? 1 + (ts.gn || 0) : 0);
  const rare = ((ts.rare || 0) + (p.rare || 0)) / 100;
  const out = [];
  for (let i = 0; i < count; i++) {
    const [lo, hi] = area.q;
    const up = 1 + b.gq + (ts.gq || 0) / 100 + (p.gq || 0) / 100;
    const q = Math.min(b.cap, Math.max(1, Math.round((lo + rnd() * (hi - lo)) * up)));
    // 珍しい素材 = 道具の表の前半(地方の全部)から
    const list = tool && rnd() < rare ? [...new Set(table)] : table;
    const id = pick(list, rnd), it = { uid: s.uid++, id, q, traits: rollTraits(area.tier, rnd, ((ts.trait || 0) + (p.trait || 0)) / 100, area.sideNo ?? null, id) };
    s.inv.push(it); out.push(it);
  }
  out.ideas = note(s, out);
  return out;
}

// ---- 宝箱: 地図ごとの行き止まりにあり、一度だけ開く ----
export function openChest(s, key, areaId, rnd = Math.random) {
  if (s.chests[key]) return null;
  s.chests[key] = true;
  const area = AREAS[areaId];
  const all = [...new Set(Object.values(area.nodes).flatMap(t => Object.values(t).flat()))];
  const special = all.filter(id => MATERIALS[id].source);
  const out = [];
  for (let i = 0; i < 3; i++) {
    const id = pick(i < 2 && special.length ? special : all, rnd), it = { uid: s.uid++, id, q: Math.min(capOf(s), Math.round(area.q[1] * (1.05 + rnd() * 0.15))), traits: rollTraits(area.tier, rnd, 2, area.sideNo ?? null, id) };
    s.inv.push(it); out.push(it);
  }
  out.ideas = note(s, out);
  return out;
}

// ---- 戦闘のあと ----
export function victory(s, ids, rnd = Math.random) {
  let exp = 0; const drops = [];
  const p = heroStats(s).p;
  for (const id of ids) {
    const e = ENEMIES[id];
    exp += Math.round(e.hp / 9) + 3;
    const n = e.boss ? 3 : e.elite ? 2 : (rnd() < 0.7 + (p.dropUp || 0) / 100 ? 1 : 0) + (rnd() < (p.dropUp || 0) / 100 ? 1 : 0);
    const [lo, hi] = AREAS[`r${e.tier}m0`].q;
    for (let i = 0; i < n; i++) {
      const id = pick(e.drops, rnd), it = { uid: s.uid++, id, q: Math.min(capOf(s), Math.round(lo + (hi - lo) * (e.boss ? 1.4 : rnd()))), traits: rollTraits(e.tier, rnd, 0, e.elite ? e.side : null, id) };
      s.inv.push(it); drops.push(it);
    }
    // その敵だけの落とし物
    if (e.boss || e.elite || rnd() < 0.3 + (p.dropUp || 0) / 200) {
      const it = { uid: s.uid++, id: e.rare, q: Math.min(capOf(s), Math.round(lo + (hi - lo) * (0.7 + rnd() * 0.6))), traits: rollTraits(e.tier, rnd, 1, e.elite ? e.side : null, e.rare) };
      s.inv.push(it); drops.push(it);
    }
  }
  s.exp += Math.round(exp * (1 + (p.expUp || 0) / 100));
  let ups = 0;
  while (s.exp >= s.lv * 30) { s.exp -= s.lv * 30; s.lv++; ups++; }
  if (ups) s.hp = heroStats(s).maxhp;
  // 章の主を倒したら次の章へ。品質上限の心得が現れる(SP で取る)
  let advanced = null;
  const ch = CHAPTERS[s.chapter];
  if (!s.won && ch && ids.includes(ch.boss)) {
    s.cleared[ch.boss] = true;
    s.sp += 30 + 15 * s.chapter;
    if (s.chapter === CHAPTERS.length - 1) { s.won = true; advanced = { end: true }; }
    else {
      s.chapter++;
      const next = CHAPTERS[s.chapter].key;
      if (!s.recipes.includes(next)) s.recipes.push(next);
      advanced = { chapter: s.chapter, cap: CAPS[s.chapter], recipe: next, learned: unlock(s) };
    }
  }
  const ideas = note(s, drops);
  return { exp, drops, ups, advanced, ideas };
}

export const rest = s => { s.hp = heroStats(s).maxhp; };

// ---- 記録 ----
/** 古い記録(章が4つ・上限が自動)を今の形に直す */
function migrate(s) {
  const old = s.chapter, chapter = [0, 1, 3, 8][old] ?? 0, cap = [100, 300, 600, 999][old] ?? 100;
  s.v = 2; s.chapter = s.won ? 8 : chapter;
  for (let i = 1; i < CAPS.length && CAPS[i] <= (s.won ? 999 : cap); i++) if (!s.skills.includes('cap' + i)) s.skills.push('cap' + i);
  for (let i = 0; i <= s.chapter; i++) {
    if (!s.recipes.includes(CHAPTERS[i].key)) s.recipes.push(CHAPTERS[i].key);
    if (i < s.chapter) s.cleared[CHAPTERS[i].boss] = true;
  }
  if (s.won) s.cleared[CHAPTERS[8].boss] = true;
  s.area = 'atelier'; s.pos = [4, 5];
  s.visited = { atelier: true };
  for (let i = 0; i < s.chapter; i++) for (const id of ['m0', 'm1', 'm2']) s.visited[`r${i}${id}`] = true;
  while (s.pouch.length < 6) s.pouch.push(null);
  s.opts = {};
  return s;
}
export function load(text) {
  try {
    const s = JSON.parse(text);
    if (!s || !Array.isArray(s.inv)) return null;
    const out = s.v === 1 ? migrate(s) : s.v === 2 || s.v === 3 ? s : null;
    if (out) {
      out.chests ||= {};
      out.party ||= [null, null]; out.parts ||= {}; out.opened ||= {}; out.fav ||= {}; out.favR ||= {};
      if (!out.traitSeen) { out.traitSeen = {}; for (const it of out.inv) for (const t of it.traits) out.traitSeen[t] = true; }
      if (!out.seen) { out.seen = {}; for (const it of out.inv) out.seen[it.id] = true; for (const id of Object.keys(out.made || {})) out.seen[id] = true; spark(out); }
      // ジェム複製の心得は廃止(複製釜を地図で見つける形にした)。使った SP は返す
      if (out.skills.includes('dup')) { out.skills = out.skills.filter(k => k !== 'dup'); out.sp += 60; }
      // 障害物ができる前に行った寄り道は、開いたままにする
      if (s.v < 3) for (const [id, a] of Object.entries(AREAS)) if (a.barrier && a.exits.some(e => e.to.startsWith('s') && out.visited?.[e.to])) out.opened[id] = true;
      unlock(out); out.v = 3;
    }
    return out;
  } catch { return null; }
}

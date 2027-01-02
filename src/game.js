// game.js — 持ち物・調合の確定・心得・装備・採取・章の進行(画面に依存しない)
import { MATERIALS, RECIPES, TRAITS, TRAIT_POOLS, SIDE_TRAITS, CYCLE_TRAITS, SECRET_TRAITS, traitEff, lvOf, meets, SKILLS, ENEMIES, ELEMS, CAPS, CATS, START } from './data.js';
import { evaluate, makeItem, whyNot, defOf, toolStats, catsOf, pointsOf, elemBonus } from './alchemy.js';
import { AREAS, CHAPTERS, NODE_TOOL } from './world.js';
import { HIDDEN_BY_ID } from './data/hidden_materials.js';
import { GATE_KIND, RAFT_COST, pressDevice, guardDown } from './gates.js';
export { pressDevice, guardDown };

/** 隠し採取ポイントの条件がそろっているか(天気・章・探索道具の所持。決定的に判定する) */
export function hiddenOpen(s, id) {
  const d = HIDDEN_BY_ID[id];
  if (!d) return false;
  return (!d.weather || (s.weather || 'sun') === d.weather) && (d.chapter == null || s.chapter >= d.chapter) && (!d.tool || hasItem(s, d.tool));
}

export const SAVE_KEY = 'hoshigama.save.v1'; // 鍵の名は変えない(古い記録を読み継ぐ)
export const TOOL_FOR = NODE_TOOL;

export function newGame() {
  const s = { v: 3, chapter: 0, won: false, sp: 30, gem: 0, uid: 1, inv: [], recipes: [...START.recipes], skills: [], lv: 1, exp: 0,
    equip: { weapon: null, armor: null, charm: null }, tools: { sickle: null, axe: null, net: null }, pouch: [null, null, null, null, null, null],
    party: [null, null], parts: {}, opened: {}, gates: {}, gateProg: {}, gateShown: {}, traitSeen: {}, fav: {}, favR: {}, dupPot: false, hp: 0, area: 'atelier', pos: [4, 5], visited: { atelier: true }, made: {}, cleared: {}, rematch: {}, bond: {}, eliteFirst: {}, eliteWins: {}, codexClaim: {}, feats: {}, featClaim: {}, foeWins: {}, foeBounty: {}, requests: { done: {} }, market: { ch: 0, counts: {} }, weather: 'sun', weatherArea: 'atelier', opts: {}, seen: {}, foeSeen: {}, chests: {}, ngp: 0 };
  for (const [id, q, n] of START.items) for (let i = 0; i < n; i++) s.inv.push({ uid: s.uid++, id, q: q + (i % 3) * 3, traits: i === 0 && (id === 'dew' || id === 'sunleaf') ? ['q1'] : [] });
  s.hp = heroStats(s).maxhp;
  for (const it of s.inv) s.seen[it.id] = true;
  return s;
}

export function bonuses(s) {
  const b = { uses: 0, gq: 0, gn: 0, sp: 0, make: 0, pouch: 0, slot: 0, shop: 0, atk: 0, def: 0, hp: 0, great: 0, cap: CAPS[0], rebuild: false, dup: !!s.dupPot };
  for (const id of s.skills) {
    const e = SKILLS.find(k => k.id === id)?.eff; if (!e) continue;
    for (const k of ['uses', 'gq', 'gn', 'sp', 'make', 'pouch', 'slot', 'shop', 'atk', 'def', 'hp', 'great']) if (e[k]) b[k] += e[k];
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
export const mixOpts = (s, traits) => { const b = bonuses(s); return { cap: b.cap, extraUses: b.uses, extraSlot: b.slot, greatCut: 30 - (b.great || 0), traits, known: s.recipes, chapter: s.chapter, protectMids: chainMidsNeeded(s) }; };
/** 看板の3品のうちまだ作っていないものに、必須の環で要る中間素材(磨き硝子・砂金の延べ・琥珀油)。
    おまかせ投入がこれらを代用品として使わないようにする。作り終えた品の分は守らないので、
    第6章以降の仲間やパーツの環で代用品として使えるようになる。 */
const SIGNBOARD = ['suncharm', 'sunstaff', 'sunmirror'];
export const chainMidsNeeded = s => [...new Set(SIGNBOARD.filter(id => !(s.made || {})[id]).flatMap(id => RECIPES[id].rings.filter(g => g.ess && RECIPES[g.need]?.kind === 'material').map(g => g.need)))];
/** 看板の3品のうち、まだ作っていない品に要る中間素材の案内(表示だけ。規則は変えない)。
    recipeId が看板の品で、ほかにまだ作っていない看板の品があるときに、その品の
    必須の環で要る中間素材を返す。need は段最大の場合の個数で、手持ちでいちばん
    品質の高いもの(なければその素材の素の属性値)での目安。have は手持ちの数。
    ほかにまだ作っていない看板の品がなければ null。 */
export const chainGuide = (s, recipeId) => {
  if (!SIGNBOARD.includes(recipeId)) return null;
  const others = SIGNBOARD.filter(id => id !== recipeId && !(s.made || {})[id]);
  if (!others.length) return null;
  const byMid = {};
  for (const id of others) {
    for (const g of RECIPES[id].rings) {
      if (!g.ess || RECIPES[g.need]?.kind !== 'material') continue;
      const best = s.inv.filter(i => i.id === g.need).sort((a, b) => b.q - a.q)[0];
      const pts = pointsOf(g, best || { id: g.need, q: 0 });
      const need = Math.max(1, Math.ceil(g.th[g.th.length - 1] / Math.max(1, pts)));
      const m = byMid[g.need] ||= { id: g.need, name: nameOf(g.need), need: 0, items: [] };
      m.need += need;
      if (!m.items.includes(id)) m.items.push(id);
    }
  }
  const mids = Object.values(byMid).map(m => { const have = s.inv.filter(i => i.id === m.id).length; return { ...m, have, short: m.need > have }; });
  return { others: others.map(id => ({ id, name: nameOf(id) })), mids };
};
/** chainGuide の案内文(表示だけ)。using はこの調合で使う中間素材の個数 {id: n}。
    order は、陽鏡がまだでいま作るのが装備のときに、陽鏡を先に作るすすめを出すかどうか。 */
export const chainGuideText = (s, recipeId, using = {}) => {
  const g = chainGuide(s, recipeId);
  if (!g) return null;
  const parts = g.mids.map(m => {
    const u = using[m.id] || 0, left = m.have - u;
    return `${m.name}があと${m.need}個(手持ち${m.have}個${u ? `・この調合で${u}個使うと残り${left}個` : ''})`;
  });
  const short = g.mids.some(m => m.need > m.have - (using[m.id] || 0));
  return {
    main: `まだの看板「${g.others.map(o => o.name).join('」「')}」には、${parts.join('・')}要る(段最大の場合の目安)。${short ? '足りない分は中間素材を調合すれば補える。' : ''}`,
    short,
    order: recipeId !== 'sunmirror' && g.others.some(o => o.id === 'sunmirror'),
  };
};
export const pouchSize = s => 4 + bonuses(s).pouch;
export function isUsed(s, uid) { return Object.values(s.equip).includes(uid) || Object.values(s.tools).includes(uid) || s.pouch.includes(uid) || s.party.includes(uid) || Object.values(s.parts).some(p => Object.values(p).includes(uid)); }
/** 素材として消えたり壊されたりしない品(使っている品とお気に入り) */
export const isKept = (s, it) => isUsed(s, it.uid) || !!s.fav[it.id];

/** 装備と特性の効き目をまとめたもの p と、戦いの能力値 */
// 素早さは主のおよそ2倍を超えた分が3分の1しか効かない(そのまま足すと主がほとんど動けない)
export const SPD_SOFT = 22;
const softSpd = v => (v > SPD_SOFT ? SPD_SOFT + (v - SPD_SOFT) / 3 : v);
export function heroStats(s) {
  const b = bonuses(s);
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
  // 杖と服の型
  const gearOf = kind => { const it = s.equip[kind] && find(s, s.equip[kind]); return it ? RECIPES[it.id] : null; };
  const weapon = gearOf('weapon'), armor = gearOf('armor');
  st.wtype = weapon?.gtype || null; st.welem = s.equip.weapon && find(s, s.equip.weapon)?.elem || weapon?.gelem || null;
  st.art = weapon?.art || null; st.wrank = weapon ? elemBonus(find(s, s.equip.weapon).q) : 0; st.atype = armor?.gtype || null;
  if (st.atype === 'robe') add('ccStart', 2);
  if (st.atype === 'work') add('healUp', 25);
  st.atk += p.atk || 0; st.def += p.def || 0; st.maxhp += p.hp || 0; st.spd += (p.spd || 0) * 0.3;
  // 戦いの心得: 研いだ技は攻撃、鍛えた体は体力・防御を上げる(装備の%加算の前に足す)
  st.atk += b.atk || 0; st.def += b.def || 0; st.maxhp += b.hp || 0;
  st.atk = Math.round(st.atk * (1 + (p.atkP || 0) / 100)); st.def = Math.round(st.def * (1 + (p.defP || 0) / 100));
  st.maxhp = Math.round(st.maxhp * (1 + (p.hpP || 0) / 100)); st.spd = softSpd(st.spd * (1 + (p.spdP || 0) / 100)) * (st.atype === 'heavy' ? 0.9 : 1);
  // 槍はもともと防御を無視するので、「防御を無視」の分は会心の傷になる
  if (st.wtype === 'spear' && p.pierceE) p.critDmg = (p.critDmg || 0) + p.pierceE;
  st.p = p;
  return st;
}

// ---- 仲間 ----
// ---- 仲間との絆: いっしょに戦った回数で、種類ごとに深まる ----
// 絆レベル 0〜5 のしきい値(勝利した戦闘の参加回数)。レベルが上がると体力・攻撃・防御が少し上がる
export const BOND_THRESHOLDS = [0, 3, 8, 15, 25, 40];
/** 絆レベルごとの能力ボーナス(+2%/レベル)。+4%では自動プレイの第7章が手数下限を割ったため弱めた */
export const BOND_BONUS = 0.02;
export const bondPts = (s, id) => (s.bond || {})[id] || 0;
export function bondLevel(s, id) {
  const p = bondPts(s, id);
  let lv = 0;
  for (let i = 1; i < BOND_THRESHOLDS.length; i++) if (p >= BOND_THRESHOLDS[i]) lv = i;
  return lv;
}
/** 次のレベルまであと何戦か。最高レベルなら null */
export const bondToNext = (s, id) => {
  const lv = bondLevel(s, id);
  return lv >= BOND_THRESHOLDS.length - 1 ? null : BOND_THRESHOLDS[lv + 1] - bondPts(s, id);
};
/** 仲間の絆レベルを★で表す(♥はレベル分、♡は残り) */
export const bondStars = (s, id) => '♥'.repeat(bondLevel(s, id)) + '♡'.repeat(BOND_THRESHOLDS.length - 1 - bondLevel(s, id));
/** 絆レベル5の特典(役割ごと)。守り・回復は戦闘の始まりに働くので battle.js で見る */
export const BOND_PERK_TEXT = {
  guard: '開幕に障壁を張る',
  hammer: '崩し値+30%',
  furnace: '火の威力+15%',
  nurse: '一度だけ復活する(体力30%)',
  wind: '開幕のCC+2',
  frost: '氷の威力+15%',
};
/** 絆レベル5に達していれば、その仲間の役割を返す。まだなら null */
export const bondPerk = (s, id) => bondLevel(s, id) >= 5 ? RECIPES[id]?.role || null : null;
/** 同じ系列のパーツを3つ付けているか。系列 = パーツの段(tier)。
    樫の(3段)・鋼の(5段)・星銀の(7段)・天の(8段)の4系列 */
export function partSet(s, uid) {
  const ps = Object.values(s.parts?.[uid] || {}).map(u => find(s, u)).filter(Boolean);
  if (ps.length < 3) return false;
  return new Set(ps.map(x => RECIPES[x.id]?.tier)).size === 1;
}

export const PARTY_SIZE = 2;
export const PART_SLOTS = [['arm', '腕'], ['shell', '外殻'], ['heart', '心核']];
/** 役割ごとの体の作り: 体力・攻撃・防御・素早さの倍率 */
const ROLE = { guard: [1.5, 0.6, 1.4, 0.9], hammer: [1.2, 1, 1.1, 0.85], furnace: [1, 1.05, 0.9, 0.9], nurse: [0.9, 0.6, 0.9, 1.05], wind: [0.8, 0.8, 0.8, 1.35], frost: [0.8, 1.1, 0.8, 1.1] };
export const ROLE_NAME = { guard: '守り', hammer: '崩し', furnace: '火の全体', nurse: '回復', wind: 'CC支援', frost: '氷の攻め' };
/** 仲間ひとりの能力。本体と部品の数値・特性・素材効果をまとめる。hero = ユノの装備の効き目 */
export function allyStats(s, uid, hero = heroStats(s).p) {
  const it = find(s, uid); if (!it) return null;
  const rec = RECIPES[it.id], [mh, ma, md, ms] = ROLE[rec.role], k = 0.45 + it.q / 600, p = {};
  // 絆ボーナス: 体力・攻撃・防御がレベルごとに +2%(最大レベル5で+10%)。素早さは変えない
  const bm = 1 + BOND_BONUS * bondLevel(s, it.id);
  const add = (key, v) => { p[key] = (p[key] || 0) + v; };
  for (const x of [it, ...Object.values(s.parts[uid] || {}).map(u => find(s, u)).filter(Boolean)]) {
    for (const [key, v] of Object.entries(x.stats || {})) add(key, v);
    for (const [key, v] of Object.entries(x.grants || {})) add(key, v);
    for (const t of x.traits) for (const [key, v] of Object.entries(traitEff(t, lvOf(x, t)))) add(key, v);
  }
  // 絆レベル5の特典(役割ごと)。守り・回復は戦闘の始まりに働くので battle.js で見る
  if (bondLevel(s, it.id) >= 5) {
    if (rec.role === 'hammer') p.brkE = (p.brkE || 0) + 30;
    if (rec.role === 'furnace') p.upFire = (p.upFire || 0) + 15;
    if (rec.role === 'frost') p.upIce = (p.upIce || 0) + 15;
    if (rec.role === 'wind') p.ccStart = (p.ccStart || 0) + 2;
  }
  // 同じ系列のパーツ3つで、体力・攻撃・防御がさらに+5%
  const setOn = partSet(s, uid), setMul = setOn ? 1.05 : 1;
  return {
    uid, id: it.id, name: rec.name, role: rec.role, color: rec.color, p, set: setOn, perk: bondPerk(s, it.id),
    maxhp: Math.round(((90 + s.lv * 9) * mh * k + (p.hp || 0)) * (1 + ((p.hpP || 0) + (hero.allyHp || 0) + (p.allyHp || 0)) / 100) * bm * setMul),
    atk: Math.round(((10 + s.lv * 1.1) * ma * k + (p.atk || 0)) * (1 + ((p.atkP || 0) + (hero.allyUp || 0) + (hero.polUp || 0) + (p.allyUp || 0) + (p.polUp || 0)) / 100) * bm * setMul),
    def: Math.round(((4 + s.lv * 0.5) * md * k + (p.def || 0)) * (1 + (p.defP || 0) / 100) * bm * setMul),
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
/** どこまで来たか。主を倒していなくても、先の地方へ行けば、その地方の作り方を覚えられる */
export const reach = s => Math.max(s.chapter, ...Object.keys(s.visited || {}).map(id => (/^r\d/.test(id) ? +id[1] : 0)));
/** いま目指している章(まだ倒していない主のうち、いちばん手前) */
export const goalChapter = s => { const i = CHAPTERS.findIndex(c => !s.cleared[c.boss]); return i < 0 ? CHAPTERS.length - 1 : i; };
/** 章が進むと思いつくレシピ(仲間と部品) */
export function unlock(s) {
  const got = Object.keys(RECIPES).filter(id => RECIPES[id].unlock && RECIPES[id].unlock <= reach(s) && !s.recipes.includes(id));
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
  for (const [id, r] of Object.entries(RECIPES)) if (r.spark && s.seen[r.spark] && (r.anytime || reach(s) >= r.tier) && (s.ngp || 0) >= (r.cycle || 0) && !s.recipes.includes(id)) { s.recipes.push(id); got.push(id); }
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
  const opts = { ...mixOpts(s, traits), keep: old?.traits, keepTl: old?.tl, minQuality: old?.q }, done = placements.slice(0, kept);
  for (const p of added) { const why = whyNot(recipeId, done, p.ring, p.item, opts); if (why) return { ok: false, why }; done.push(p); }
  const ev = evaluate(recipeId, placements, opts);
  if (!ev.ready) return { ok: false, why: 'まだ完成しない(必須の環が空いている)' };

  const made = makeItem(recipeId, placements, opts);
  const usedIds = new Set(added.map(p => p.item.uid));
  s.inv = s.inv.filter(i => !usedIds.has(i.uid));
  // 大成功: 中間素材はもう1個、それ以外は SP が1.5倍(リビルドは対象外)
  const great = !old && ev.great;
  const count = old ? 1 : makeCount(s, recipeId, ev) + (great && rec.kind === 'material' ? 1 : 0);
  const items = [];
  for (let i = 0; i < count; i++) {
    const item = { uid: old ? old.uid : s.uid++, ...made, traits: [...made.traits], tl: { ...made.tl }, grants: { ...made.grants } };
  for (const t of item.traits) s.traitSeen[t] = true;
    // リビルドは中間素材では使わない(同じ配分を複数の品が持つため、品ごとに分ける)
    if (old) s.inv[s.inv.findIndex(x => x.uid === old.uid)] = item; else s.inv.push(item);
    items.push(item);
  }
  let gained = old ? Math.round(spFor(s, recipeId, made.q) * 0.3) : spFor(s, recipeId, made.q);
  if (great && rec.kind !== 'material') gained = Math.round(gained * 1.5);
  s.sp += gained;
  s.made[recipeId] = Math.max(s.made[recipeId] || 0, made.q);
  // 功績の数え: 調合の回数(リビルドも1回に数える)。受け取りはノートの目標タブでする
  s.feats ||= {}; s.feats.craft = (s.feats.craft || 0) + 1;
  const ideas = ev.ideas.filter(id => !s.recipes.includes(id));
  s.recipes.push(...ideas);
  ideas.push(...note(s, items));
  s.hp = Math.min(s.hp, heroStats(s).maxhp);
  return { ok: true, item: items[0], count, sp: gained, ideas, ev, great };
}

export const keyReady = (s, key) => s.inv.some(i => i.id === key && i.q >= RECIPES[key].need);
/** 開いている仕掛け */
export const openGates = s => Object.fromEntries([...CHAPTERS.map(c => [c.key, keyReady(s, c.key) || !!s.gates?.[c.key] || !!s.cleared[c.boss]]), ...Object.keys(s.opened).map(id => ['o:' + id, true]),
  // 地形をどこでも渡れる力(path.js の terrainOf)
  ...[['water', keyReady(s, 'raft')], ['lava', keyReady(s, 'boots')], ['air', hasItem(s, 'feather_key')]].filter(([, v]) => v).map(([k]) => ['o:+' + k, true])]);
export const hasItem = (s, id) => s.inv.some(i => i.id === id);
/** 調合の関門を調べたら、その品の作り方を思いつく。戻り値 = 今回思いついたか */
export function lookAtGate(s, key) {
  if (s.recipes.includes(key)) return false;
  s.recipes.push(key); return true;
}
/** 筏の材料として出せる品(分類ごと。使っている品とお気に入りは出さない)。低い品質から使う */
export function raftStock(s) {
  const used = new Set();
  return RAFT_COST.map(([cat, n]) => {
    const have = s.inv.filter(i => !used.has(i.uid) && !isKept(s, i) && MATERIALS[i.id]?.cats.includes(cat)).sort((a, b) => a.q - b.q);
    const take = have.slice(0, n); for (const i of take) used.add(i.uid);
    return { cat, need: n, have: have.length, take };
  });
}
export function buildRaft(s) {
  const stock = raftStock(s);
  if (stock.some(x => x.take.length < x.need)) return false;
  const used = new Set(stock.flatMap(x => x.take.map(i => i.uid)));
  s.inv = s.inv.filter(i => !used.has(i.uid));
  s.gates ||= {}; s.gates.raft = true;
  return true;
}
export const gateKind = key => GATE_KIND[key];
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
  // 品質上限は主を倒した数で、作り方と心得は行った先の地方でも現れる
  if ((k.eff.cap ? s.chapter : reach(s)) < k.ch) return 'locked';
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

// ---- 図鑑のコンプリート報酬: 見た品の数で SP がもらえる ----
export const codexTotal = () => Object.keys(MATERIALS).length + Object.keys(RECIPES).length;
export const traitTotal = () => Object.keys(TRAITS).length;
export const codexSeen = s => Object.keys(s.seen || {}).length;
// ---- 見た敵: 戦ったことのある敵の id の記録。弱点の表示と図鑑の敵の一覧に使う ----
// 戦闘が終わったとき(endBattle)に記録する。戦闘の始まりに記録すると、初めて会う敵の弱点が
// その場で見えてしまうため。勝っても負けても逃げても「戦った」ことになる
export const foeTotal = () => Object.keys(ENEMIES).length;
export const foeSeenCount = s => Object.keys(s.foeSeen || {}).length;
/** 戦った敵を記録する。数値には触れない */
export function noteFoes(s, ids) {
  s.foeSeen ||= {};
  for (const id of ids) if (ENEMIES[id]) s.foeSeen[id] = true;
}
/** 敵の弱点の表示。見た敵だけ属性名か「弱点なし」、まだ戦ったことのない敵は ??? */
export const weakText = (s, id) => {
  const e = ENEMIES[id];
  if (!e || !(s.foeSeen || {})[id]) return '弱点:???';
  return e.weak ? `弱点:${ELEMS.find(x => x.id === e.weak).name}` : '弱点なし';
};

// ---- 敵の討伐の報奨: 同じ敵を何度も倒すと、SP・ジェムがもらえる ----
// 討伐回数(foeWins)は数えるようになったが、図鑑の表示だけだった。功績(FEATS)は戦いの
// 合計回数しか数えないので、敵ごとの回数へのごほうびは重ならない。受け取りは図鑑の
// 敵の一覧の詳細でする(自動プレイは受け取らないので、戦闘の手数や SP の流れは変わらない)。
// 段階は2つ: 3回で SP+20・ジェム+1、10回で SP+60・ジェム+2。主・寄り道の主も同じ規則。
// 受け取りの記録(s.foeBounty)は周回で数え直す(foeWins と同じ扱い。周回ではまた初回から)。
export const FOE_BOUNTY_TIERS = [
  { wins: 3, sp: 20, gem: 1 },
  { wins: 10, sp: 60, gem: 2 },
];
/** その敵の報奨を何段階受け取ったか(0〜2) */
export const foeBountyClaimed = (s, id) => (s.foeBounty || {})[id] || 0;
/** 次に受け取れる段階。もう全部受け取っていたら null */
export const foeBountyNext = (s, id) => FOE_BOUNTY_TIERS[foeBountyClaimed(s, id)] || null;
/** 次の段階の受け取り条件を満たしているか */
export const foeBountyReady = (s, id) => { const t = foeBountyNext(s, id); return !!t && ((s.foeWins || {})[id] || 0) >= t.wins; };
/** 討伐の報奨を受け取る。次の段階の条件を満たしていれば SP・ジェムを渡し、受け取った段階を返す。だめなら false */
export function claimFoeBounty(s, id) {
  if (!ENEMIES[id]) return false;
  const tier = foeBountyNext(s, id);
  if (!tier || ((s.foeWins || {})[id] || 0) < tier.wins) return false;
  s.foeBounty ||= {}; s.foeBounty[id] = foeBountyClaimed(s, id) + 1;
  s.sp += tier.sp; s.gem += tier.gem;
  return tier;
}
/** 報奨を受け取った段階の合計(目標タブのまとめ用) */
export const foeBountyClaimedCount = s => Object.values(s.foeBounty || {}).reduce((a, b) => a + b, 0);
/** 報奨の段階の合計。全部で敵の数×段階数 */
export const foeBountyTotal = () => Object.keys(ENEMIES).length * FOE_BOUNTY_TIERS.length;

export const CODEX_MILESTONES = [
  { id: 'c100', need: 100, sp: 50 },
  { id: 'c250', need: 250, sp: 150 },
  { id: 'c400', need: 400, sp: 300 },
  { id: 'c550', need: 550, sp: 500 },
  { id: 'c700', need: 700, sp: 800 },
  { id: 'cAll', need: codexTotal(), sp: 1200 },
];
/** 図鑑のごほうびを受け取る。もらえたら true */
export function claimCodex(s, id) {
  const m = CODEX_MILESTONES.find(x => x.id === id);
  if (!m || s.codexClaim[id]) return false;
  if (codexSeen(s) < m.need) return false;
  s.codexClaim[id] = true; s.sp += m.sp; return true;
}

// ---- 旅の功績: 調合・採取・戦い・納品などの積み重ねのごほうび ----
// 図鑑のごほうび(見た品の数)とは別で、日々の積み重ねを数える。受け取りはノートの
// 目標タブでする(自動プレイは受け取らないので、戦闘の手数や SP の流れは変わらない)。
// 進み具合はその場で計算するもの(倒した主の数・最高品質・絆の合計・寄り道の主の
// 初回勝利数・周回数)と、数えてためるもの(調合・採取・勝利・納品・購入・複製)がある。
// 受け取り済みは周回に引き継ぐ(図鑑のごほうびと同じ)。回数の数えは周回ごとに数え直す。
const featCount = (s, k) => (s.feats || {})[k] || 0;
export const FEATS = [
  { id: 'craft10', title: '見習いの調合', text: '調合を10回する', goal: 10, sp: 20, cur: s => featCount(s, 'craft') },
  { id: 'craft50', title: '手慣れた調合', text: '調合を50回する', goal: 50, sp: 60, cur: s => featCount(s, 'craft') },
  { id: 'craft150', title: '名人の調合', text: '調合を150回する', goal: 150, sp: 150, cur: s => featCount(s, 'craft') },
  { id: 'gather50', title: '採取の駆け出し', text: '素材を50個採る', goal: 50, sp: 20, cur: s => featCount(s, 'gather') },
  { id: 'gather200', title: '採取の名人', text: '素材を200個採る', goal: 200, sp: 60, cur: s => featCount(s, 'gather') },
  { id: 'gather500', title: '山野の達人', text: '素材を500個採る', goal: 500, sp: 150, cur: s => featCount(s, 'gather') },
  { id: 'win10', title: '初陣の勝利', text: '戦いに10回勝つ', goal: 10, sp: 30, cur: s => featCount(s, 'wins') },
  { id: 'win30', title: '歴戦の勇者', text: '戦いに30回勝つ', goal: 30, sp: 90, cur: s => featCount(s, 'wins') },
  { id: 'win80', title: '百戦錬磨', text: '戦いに80回勝つ', goal: 80, sp: 200, cur: s => featCount(s, 'wins') },
  { id: 'boss3', title: '主を越えて', text: '章の主を3体倒す', goal: 3, sp: 80, cur: s => Object.keys(s.cleared || {}).length },
  { id: 'boss6', title: '六つの主', text: '章の主を6体倒す', goal: 6, sp: 150, cur: s => Object.keys(s.cleared || {}).length },
  { id: 'boss9', title: '星喰いを越えて', text: '章の主を9体すべて倒す', goal: 9, sp: 300, cur: s => Object.keys(s.cleared || {}).length },
  { id: 'deliver5', title: '頼れる運び手', text: '依頼を5件納める', goal: 5, sp: 40, cur: s => featCount(s, 'deliver') },
  { id: 'deliver20', title: '村の御用達', text: '依頼を20件納める', goal: 20, sp: 120, cur: s => featCount(s, 'deliver') },
  { id: 'deliver50', title: '誰もが頼る人', text: '依頼を50件納める', goal: 50, sp: 250, cur: s => featCount(s, 'deliver') },
  { id: 'shop5', title: 'よろず屋の常連', text: 'よろず屋で5個買う', goal: 5, sp: 30, cur: s => featCount(s, 'shop') },
  { id: 'shop20', title: 'よろず屋の顔なじみ', text: 'よろず屋で20個買う', goal: 20, sp: 90, cur: s => featCount(s, 'shop') },
  { id: 'shop50', title: 'よろず屋の上客', text: 'よろず屋で50個買う', goal: 50, sp: 200, cur: s => featCount(s, 'shop') },
  { id: 'dup5', title: '複製の手習い', text: '複製釜で5回複製する', goal: 5, sp: 40, cur: s => featCount(s, 'dup') },
  { id: 'dup20', title: '複製の名人', text: '複製釜で20回複製する', goal: 20, sp: 120, cur: s => featCount(s, 'dup') },
  { id: 'best500', title: '品質500の品', text: '品質500以上の品を作る', goal: 500, sp: 80, cur: s => Math.max(0, ...Object.values(s.made || {})) },
  { id: 'best800', title: '品質800の品', text: '品質800以上の品を作る', goal: 800, sp: 150, cur: s => Math.max(0, ...Object.values(s.made || {})) },
  { id: 'best999', title: '品質999の品', text: '品質999の品を作る', goal: 999, sp: 300, cur: s => Math.max(0, ...Object.values(s.made || {})) },
  { id: 'bond20', title: '仲間との絆', text: '仲間との絆を合計20ためる', goal: 20, sp: 50, cur: s => Object.values(s.bond || {}).reduce((a, b) => a + b, 0) },
  { id: 'bond50', title: '深まる絆', text: '仲間との絆を合計50ためる', goal: 50, sp: 120, cur: s => Object.values(s.bond || {}).reduce((a, b) => a + b, 0) },
  { id: 'bond100', title: '固い絆', text: '仲間との絆を合計100ためる', goal: 100, sp: 250, cur: s => Object.values(s.bond || {}).reduce((a, b) => a + b, 0) },
  { id: 'elite4', title: '寄り道の主を4体', text: '寄り道の主に初めて4体勝つ', goal: 4, sp: 100, cur: s => Object.keys(s.eliteFirst || {}).length },
  { id: 'elite8', title: '寄り道の主を8体', text: '寄り道の主に初めて8体すべて勝つ', goal: 8, sp: 250, cur: s => Object.keys(s.eliteFirst || {}).length },
  { id: 'cycle2', title: 'もう一周の旅', text: '2周目を始める', goal: 1, sp: 150, cur: s => s.ngp || 0 },
  { id: 'cycle3', title: '三度目の旅', text: '3周目を始める', goal: 2, sp: 300, cur: s => s.ngp || 0 },
];
/** 功績のごほうびを受け取る。もらえたら true */
export function claimFeat(s, id) {
  const f = FEATS.find(x => x.id === id);
  if (!f || (s.featClaim || {})[id]) return false;
  if (f.cur(s) < f.goal) return false;
  s.featClaim ||= {}; s.featClaim[id] = true; s.sp += f.sp; return true;
}

// ---- 依頼ボード: 村の人からの納品の頼み。連鎖ごとに前の頼みを終えると次が出る ----
// 品は「その章までに作れるもの」だけ。item は心得で覚えられるレシピか、はじめから覚えているものに限る
// (key / explore は物語の品なので頼みには出さない)。周回限定レシピの品は例外で、めぐりの素材を手に入れたときのひらめきで覚える。q はその章の品質上限の内側に収める
export const REQUEST_CHAINS = [
  { id: 'mill', giver: 'ミル', title: '丘のパン屋', desc: '風見の丘のふもとでパンを焼くミルからの頼み。日々の暮らしに要る品々。' },
  { id: 'forge', giver: 'ガン', title: '鉱山の鍛冶職人', desc: '灯らずの鉱山で鉄を打つガンからの頼み。だんだん固く、だんだん熱い品を求めてくる。' },
  { id: 'stargazer', giver: 'ノア', title: '星見の見習い', desc: '星見の塔で星を読む見習いノアからの頼み。澄んだ品ほど、星の声がよく聞こえるという。' },
  { id: 'cycle', giver: 'ルウ', title: '巡りの行商人', desc: 'あちこちを巡る行商人ルウからの頼み。めぐりの素材を求めている。2周目以降にしか現れない。' },
  { id: 'herb', giver: 'セラ', title: '森の薬師', desc: '森の奥で薬草を摘む薬師セラからの頼み。傷や疲れを癒やす品々。' },
  { id: 'forest', giver: 'ヒノ', title: '露の森の木こり', desc: '露の森で木を切る木こりヒノからの頼み。森の素材でできた中間素材を求めてくる。' },
  { id: 'hunt', giver: 'ハル', title: '風見の丘の狩人', desc: '風見の丘で魔物を狩る狩人ハルからの頼み。狩りのための、よく効く攻撃の道具を求めてくる。' },
  { id: 'lake', giver: 'ナギ', title: '鏡ヶ湖の漁師', desc: '鏡ヶ湖の岸辺で網を打つ漁師ナギからの頼み。湖の素材でできた中間素材を求めてくる。' },
  { id: 'tool', giver: 'カイ', title: '見習いの採取人', desc: '野山を歩く見習いの採取人カイからの頼み。もっと奥の場所へ行くための、切れ味のいい探索の道具。' },
  { id: 'guard', giver: 'バル', title: '街道の護衛', desc: '街道を行き来する護衛バルからの頼み。街道の安全を守るための、丈夫な杖と鎧。' },
  { id: 'weather', giver: 'ソラ', title: '天気読み', desc: '天気を読みながら旅するソラからの頼み。雨の日・霧の日・星降りの夜に役立つ品を求めてくる。' },
  { id: 'snow', giver: 'ユキ', title: '白雪の峰の山小屋', desc: '白雪の峰のふもとで山小屋を守るユキからの頼み。峰の寒さに耐える品と、峰の素材でできた品を求めてくる。' },
  { id: 'dup', giver: 'リラ', title: '蜃気楼の骨董商', desc: '蜃気楼の市跡で古い品を集める骨董商リラからの頼み。複製釜で増やした同じ品を二つそろえて飾りたいという。' },
  { id: 'sand', giver: 'ザム', title: 'からくれ砂丘の隊商', desc: 'からくれ砂丘を行く隊商の頭ザムからの頼み。砂丘の素材でできた品と、砂嵐を瓶に閉じ込めた品を求めてくる。' },
  { id: 'glass', giver: 'エマ', title: '硝子の庭の硝子職人', desc: '硝子の庭で硝子を吹く職人エマからの頼み。庭の硝子は音をため込み、鏡は光をそっと返す。庭の品は、作るほどに音色が冴えてくるという。' },
  { id: 'fire', giver: 'カガリ', title: '赤火の山の竜飼い', desc: '赤火の山で竜を飼うカガリからの頼み。竜の世話に要る品と、竜の訓練のための品を求めてくる。' },
  { id: 'tower', giver: 'テル', title: '星の塔の番人', desc: '星の塔のてっぺんで灯りを守る番人テルからの頼み。塔の素材でできた品と、塔のてっぺんにふさわしい杖を求めてくる。' },
  { id: 'guide', giver: 'ミチル', title: '星の塔の道先案内人', desc: '星の塔への道を案内するミチルからの頼み。塔への道のりに要る品と、塔のてっぺんにふさわしい品を求めてくる。' },
  { id: 'windmill', giver: 'フウタ', title: '風見の丘の風車守', desc: '風見の丘の大風車を守るフウタからの頼み。丘の暮らしに要る中間素材を求めてくる。' },
  { id: 'mine', giver: 'ドウ', title: '灯らずの鉱山の坑夫', desc: '灯らずの鉱山で岩を掘る坑夫ドウからの頼み。坑道の仕事に要る素材と道具を求めてくる。' },
  { id: 'wood', giver: 'タケ', title: '村の木工職人', desc: 'アトリエの村で木の品を集める木工職人タケからの頼み。木でできた品を求めてくる。' },
  { id: 'fiber', giver: 'ツムギ', title: '星降り草原の機織り職人', desc: '星降り草原で機を織るツムギからの頼み。繊維でできた品を求めてくる。' },
  { id: 'fossil', giver: 'ガク', title: '化石の谷の化石掘り', desc: '化石の谷で化石を掘るガクからの頼み。石や鉱石でできた品を求めてくる。' },
  { id: 'wreck', giver: 'シズク', title: '朽ち船の入り江の漂着物集め', desc: '朽ち船の入り江で漂着物を集めるシズクからの頼み。魔物の素材でできた品を求めてくる。' },
  { id: 'onsen', giver: 'ユラ', title: '湯けむりの隠れ里の湯守', desc: '湯けむりの隠れ里で湯を守るユラからの頼み。湯治に要る品を求めてくる。' },
  { id: 'root', giver: 'ネム', title: '地底の大樹の樹守', desc: '地底の大樹の根元を守るネムからの頼み。地底の仕事に要る品を求めてくる。' },
  { id: 'appraise', giver: 'リン', title: '特性の鑑定士', desc: 'あちこちを旅して特性のついた品を集める鑑定士リンからの頼み。品に付いた特性の組み合わせを見分ける目を持つという。' },
  { id: 'master', giver: 'ゲン', title: '特性の目利き', desc: '特性の目利きゲンからの頼み。鑑定士リンの師匠で、さらに上の特性を持つ品を求めてくる。' },
  { id: 'lore', giver: 'ミオ', title: '特性の語り部', desc: 'あちこちを旅して特性の話を集める語り部ミオからの頼み。強い特性の宿った品を、物語の種に集めているという。' },
  { id: 'seeker', giver: 'レイ', title: '特性の求道者', desc: '上位の特性を持つ品を求める求道者レイからの頼み。特性どうしを掛け合わせて生まれる、さらに上の特性を宿した品を集めているという。' },
  { id: 'tempo', giver: 'コウ', title: '手数の研究家', desc: '手数を極める研究家コウからの頼み。道具を次々と繰り出す手数の妙を宿した品と、まだどの連鎖でも使われていない強い特性の品を集めているという。' },
  { id: 'detour', giver: 'シン', title: '寄り道の蒐集家', desc: 'あちこちの寄り道を巡って特性を集める蒐集家シンからの頼み。寄り道の先でしか生まれない特性を親に持つ上位の特性と、まだどの連鎖でも使われていない最上位の特性の品を集めているという。' },
  { id: 'meguri', giver: 'セイ', title: '巡りの品の収集家', desc: 'あちこちを巡って品を集める収集家セイからの頼み。2周目以降にしか作れない、めぐりの素材でできた品を求めている。2周目以降にしか現れない。' },
];
export const REQUESTS = [
  // パン屋ミル(第1〜4章)
  { id: 'a1', chain: 'mill', item: 'salve', n: 2, q: 30, ch: 0, title: 'かすり傷の手当て', text: '粉をこねる手が、よくかすり傷だらけになるんだ。ひだまり軟膏を二つ、できればきれいなのを分けてくれないかい。', reward: { sp: 40 } },
  { id: 'a2', chain: 'mill', item: 'neutral', n: 3, q: 40, ch: 0, title: '生地をふっくらと', text: '中和しずくを生地に少し混ぜると、パンがふっくら焼けるんだ。師匠の書き置きにもあった気がするよ。', reward: { sp: 50 } },
  { id: 'a3', chain: 'mill', item: 'herbtea', n: 2, q: 60, ch: 1, title: '朝の薬草茶', text: '露の森の朝は冷えるからね。温かい薬草茶が二つあれば、焼き上がりまで体がもつんだ。', reward: { sp: 80, give: [['moondew', 2, 60]] } },
  { id: 'a4', chain: 'mill', item: 'cloth', n: 2, q: 100, ch: 2, title: 'パンを包む布', text: '焼きたてを包む布がすり切れちまった。そよ織り布なら、香りも逃げないだろう。', reward: { sp: 120, gem: 5 } },
  { id: 'a5', chain: 'mill', item: 'tonicbase', n: 2, q: 150, ch: 3, title: '仕込みの滋養', text: '大きな注文が入ってね。夜通し働くための滋養の素が要るんだ。濃いめだと助かるね。', reward: { sp: 180, gem: 10, recipe: 'tonic' } },
  // 鍛冶職人ガン(第2〜6章)
  { id: 'b1', chain: 'forge', item: 'lumber', n: 3, q: 50, ch: 1, title: '炉の脇の棚板', text: '道具を置く棚が焼けて崩れちまった。組み板を三枚、反りのないのを頼む。', reward: { sp: 60 } },
  { id: 'b2', chain: 'forge', item: 'brick', n: 3, q: 80, ch: 2, title: '炉床の焼き石', text: '炉の床石が割れた。焼き石で直すから、三つほど分けてくれ。', reward: { sp: 90, gem: 3 } },
  { id: 'b3', chain: 'forge', item: 'ingot', n: 2, q: 120, ch: 3, title: '試しの合金', text: '新しい合金を試したい。鍛え合金を二つ、硬いやつをな。', reward: { sp: 140, gem: 8 } },
  { id: 'b4', chain: 'forge', item: 'goldingot', n: 2, q: 180, ch: 4, title: '砂金の延べ板', text: '砂金の延べが二枚あれば、特別な注文の飾り金具が打てる。', reward: { sp: 200, gem: 12 } },
  { id: 'b5', chain: 'forge', item: 'mithrilplate', n: 2, q: 250, ch: 5, title: '白銀の板', text: 'とうとう白銀板だ。これが打てれば、俺の腕も一人前ってもんだ。頼んだぞ、ユノ。', reward: { sp: 300, gem: 20, recipe: 'elixir' } },
  // 星見の見習いノア(第5〜9章)
  { id: 'c1', chain: 'stargazer', item: 'perfume', n: 2, q: 100, ch: 4, title: '星読みの香り水', text: '星を読む夜は、香り水を少しだけ。澄んだ香りほど、星の瞬きが見えやすくなるんだ。', reward: { sp: 120 } },
  { id: 'c2', chain: 'stargazer', item: 'essence2', n: 2, q: 180, ch: 5, title: '鏡の精髄', text: '鏡の精髄があれば、遠くの星の光を写し取れる。硝子の庭の奥で、ひと晩かけて読むんだ。', reward: { sp: 200, gem: 10, give: [['moondew', 3, 150]] } },
  { id: 'c3', chain: 'stargazer', item: 'frostcloth', n: 2, q: 250, ch: 6, title: '霜織りの帳', text: '峰の寒さに望遠鏡が曇る。霜織りで帳を作れば、星の光がにごらない。', reward: { sp: 280, gem: 15 } },
  { id: 'c4', chain: 'stargazer', item: 'essence3', n: 1, q: 300, ch: 7, title: '灼熱の精髄', text: '赤火の山の精髄は、星の生まれた頃の火に近いという。熱が冷めないうちに、ひとつ届けてほしい。', reward: { sp: 400, gem: 25, recipe: 'ambrosia' } },
  { id: 'c5', chain: 'stargazer', item: 'starcore', n: 1, q: 400, ch: 8, title: '星の核', text: '星の核がひとつあれば、塔のてっぺんで本物の星図が描ける。これが最後のお願いだよ。', reward: { sp: 600, gem: 40 } },
  // 巡りの行商人ルウ(2周目以降)。めぐりの素材を納める連鎖。cycle = 要る周回数(1 = 2周目以降)
  { id: 'd1', chain: 'cycle', item: 'y0_0', n: 2, q: 30, ch: 0, cycle: 1, title: 'めぐり草の香り', text: 'めぐり草の香りは、旅の疲れをほぐすんだ。同じ道をもう一度歩いた者だけが持つ香りさ。', reward: { sp: 80, gem: 3 } },
  { id: 'd2', chain: 'cycle', item: 'y1_0', n: 2, q: 50, ch: 1, cycle: 1, title: '雨のめぐりの露', text: '雨の日にしか採れないめぐりの露は、行商の道すがら喉を潤すのにちょうどいい。', reward: { sp: 120, gem: 5 } },
  { id: 'd3', chain: 'cycle', item: 'y2_0', n: 2, q: 80, ch: 2, cycle: 1, title: 'めぐり貝の欠片', text: 'めぐり貝は、巡るたびに少しずつ模様が増えるんだ。集めた分だけ、旅の話が増える。', reward: { sp: 160, gem: 7 } },
  { id: 'd4', chain: 'cycle', item: 'y3_0', n: 2, q: 100, ch: 3, cycle: 1, title: 'めぐり鉱の重さ', text: 'めぐり鉱は見た目よりずっと重い。旅の荷物にはなるが、値打ちは確かだ。', reward: { sp: 200, gem: 9 } },
  { id: 'd5', chain: 'cycle', item: 'y4_0', n: 2, q: 120, ch: 4, cycle: 1, title: '霧のめぐり砂', text: '霧の日にしか採れないめぐり砂は、砂時計に入れると時を刻む音が少しだけ優しくなる。', reward: { sp: 240, gem: 11 } },
  { id: 'd6', chain: 'cycle', item: 'y5_0', n: 1, q: 150, ch: 5, cycle: 1, title: '星降りのめぐり硝子', text: '星降りの夜のめぐり硝子は、星の光をため込む。ランプに仕立てれば、夜道も明るい。', reward: { sp: 280, gem: 13 } },
  { id: 'd7', chain: 'cycle', item: 'y6_0', n: 1, q: 180, ch: 6, cycle: 1, title: 'めぐりの氷水', text: 'めぐりの氷水は、夏でも冷たいまま。行商の水筒にはもったいないくらいだ。', reward: { sp: 320, gem: 15 } },
  { id: 'd8', chain: 'cycle', item: 'y7_0', n: 1, q: 220, ch: 7, cycle: 1, title: 'めぐり火種の火', text: 'めぐり火種の火は、風に吹かれても消えない。旅の焚き火には、いちばん頼れる火だ。', reward: { sp: 360, gem: 18 } },
  { id: 'd9', chain: 'cycle', item: 'y8_0', n: 1, q: 260, ch: 8, cycle: 1, title: 'めぐり星屑のきらめき', text: '締めくくりは、めぐり星屑だ。そのきらめきは、巡りの旅の証そのもの。ユノ、あんたの旅はまだ続くんだね。', reward: { sp: 400, gem: 22 } },
  // 薬師セラ(第2〜9章)
  { id: 'e1', chain: 'herb', item: 'herbtea', n: 2, q: 60, ch: 1, title: '朝露の薬草茶', text: '森の朝露で淹れた薬草茶は、けがの治りが早いんだ。温かいのを二つ、頼めるかい。', reward: { sp: 90, gem: 3 } },
  { id: 'e2', chain: 'herb', item: 'warcry', n: 2, q: 100, ch: 2, title: '勇み香の薫り', text: '峠を越える旅人に、勇み香を分けてやりたい。香りが立つうちに、二つほど。', reward: { sp: 130, gem: 5 } },
  { id: 'e3', chain: 'herb', item: 'ironward', n: 2, q: 150, ch: 3, title: '鉄壁の札', text: '山の奥へ薬草を採りに行くんだ。鉄壁の札が二つあれば、魔物に襲われても安心さ。', reward: { sp: 180, gem: 8 } },
  { id: 'e4', chain: 'herb', item: 'mirrorveil', n: 1, q: 220, ch: 5, title: '鏡の衣', text: '鏡の衣は、瘴気の濃い谷でも薬草を摘める優れもの。ひとつだけ、仕立ててくれないかい。', reward: { sp: 280, gem: 15, give: [['moondew', 3, 150]] } },
  { id: 'e5', chain: 'herb', item: 'warmstone', n: 1, q: 280, ch: 6, title: '懐炉石の温もり', text: '雪の峰の薬草は、懐炉石の温もりがないと手がかじかんで摘めないんだ。ひとつ頼むよ。', reward: { sp: 360, gem: 20 } },
  { id: 'e6', chain: 'herb', item: 'ambrosia', n: 1, q: 400, ch: 8, title: '天の甘露', text: '天の甘露がひとつあれば、どんな病も癒やせる薬が作れる。長いこと頼ってしまったね。これで最後だよ。', reward: { sp: 600, gem: 40 } },
  // 見習いの採取人カイ(第7〜9章)。探索の道具を求める連鎖。道具は装備中のものは納められないので、予備をひとつ作ることになる
  { id: 'f1', chain: 'tool', item: 'axe2', n: 1, q: 250, ch: 6, title: '鋼の斧', text: '山の奥の硬い木は、いまの斧じゃ歯が立たないんだ。鋼の斧がひとつあれば、もっと奥まで行ける。', reward: { sp: 300, gem: 15 } },
  { id: 'f2', chain: 'tool', item: 'sickle2', n: 1, q: 300, ch: 6, title: '鋼の鎌', text: '斧のおかげで奥まで行けたよ。こんどは丈の高い草を刈る鋼の鎌を頼む。刃はしっかり研いでおいてくれ。', reward: { sp: 350, gem: 18 } },
  { id: 'f3', chain: 'tool', item: 'net2', n: 1, q: 350, ch: 7, title: '水晶糸の網', text: '川の早瀬にすばしこい魚がいるんだ。水晶糸の網なら、逃がさずすくえるはず。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'f4', chain: 'tool', item: 'axe3', n: 1, q: 450, ch: 8, title: '星割りの斧', text: '星の降る夜にだけ見える、鉄より硬い木があるんだ。星割りの斧があれば、きっと切れる。', reward: { sp: 450, gem: 25 } },
  { id: 'f5', chain: 'tool', item: 'net3', n: 1, q: 550, ch: 8, title: '天の投網', text: '雲の上の淵に、光る魚がいるって聞いたんだ。天の投網があれば、届くかもしれない。', reward: { sp: 500, gem: 30 } },
  { id: 'f6', chain: 'tool', item: 'sickle3', n: 1, q: 650, ch: 8, title: '星刈りの鎌', text: '星刈りの鎌がひとつあれば、どんな野山でも刈り開ける。道具の頼みは、これで打ち止めだ。', reward: { sp: 600, gem: 40 } },
  // 街道の護衛バル(第8〜9章)。武器と防具を求める連鎖。装備中の品は納められないので、予備をひとつ作ることになる
  { id: 'g1', chain: 'guard', item: 'froststaff', n: 1, q: 350, ch: 7, title: '霜柱の杖', text: '雪の峰の街道は、魔物の出る回数が増えてきた。霜柱の杖がひとつあれば、見回りの者にも分けられる。', reward: { sp: 300, gem: 15 } },
  { id: 'g2', chain: 'guard', item: 'frostmantle', n: 1, q: 400, ch: 7, title: '霜の外套', text: '杖のおかげで峰の見回りが楽になったよ。こんどは寒さをしのぐ霜の外套を頼む。厚手だとありがたい。', reward: { sp: 350, gem: 18 } },
  { id: 'g3', chain: 'guard', item: 'drakestaff', n: 1, q: 450, ch: 7, title: '竜角の杖', text: '峰の奥に竜の気配がするんだ。竜角の杖があれば、見回りの者も心強い。なるべく強い杖を頼みたい。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'g4', chain: 'guard', item: 'drakemail', n: 1, q: 550, ch: 8, title: '竜革の鎧', text: '竜の気配は本物だった。竜革の鎧がひとつあれば、正面から受け止められる。任せたい。', reward: { sp: 450, gem: 25 } },
  { id: 'g5', chain: 'guard', item: 'staff3', n: 1, q: 650, ch: 8, title: '暁の星杖', text: '街道の灯りが、夜になるとよく消えるんだ。暁の星杖の明かりがあれば、夜の見回りも安心だ。', reward: { sp: 500, gem: 30 } },
  { id: 'g6', chain: 'guard', item: 'coat4', n: 1, q: 750, ch: 8, title: '天の羽衣', text: '天の羽衣がひとつあれば、どんな街道でも守り通せる。最後にもう一度だけ、力を貸してくれ。', reward: { sp: 600, gem: 40 } },
  // 天気読みソラ(第8〜9章)。雨・霧・星降りの日に役立つ品を求める連鎖。天候そのものを条件にはせず、品の選び方と文言で天候をテーマにする
  { id: 'h1', chain: 'weather', item: 'tidebomb', n: 1, q: 350, ch: 7, title: '雨の日の潮鳴り壺', text: '雨の日の潮の香りは、遠くの天気を読む手がかりになるんだ。潮鳴り壺がひとつあれば、明日の空が読める。', reward: { sp: 300, gem: 15 } },
  { id: 'h2', chain: 'weather', item: 'avalanche', n: 1, q: 400, ch: 7, title: '吹雪の日の雪崩筒', text: '吹雪の日は雪崩が怖い。雪崩筒で小さな雪崩をわざと起こしておけば、旅人も安心して峠を越えられる。', reward: { sp: 350, gem: 18 } },
  { id: 'h3', chain: 'weather', item: 'wraithfire', n: 1, q: 450, ch: 7, title: '霧の日の影火', text: '霧の日は、明かりがあっても先が見えない。影火のゆらめきは、霧の向こうの気配を教えてくれるんだ。', reward: { sp: 400, gem: 22 } },
  { id: 'h4', chain: 'weather', item: 'chimebomb', n: 1, q: 550, ch: 8, title: '霧の日の鳴鐘玉', text: '霧の日に道に迷ったら、鳴鐘玉の音を頼りに戻る。音が届くうちは、まだ帰れるってことさ。', reward: { sp: 450, gem: 25, give: [['moondew', 2, 150]] } },
  { id: 'h5', chain: 'weather', item: 'aurora', n: 1, q: 650, ch: 8, title: '星降りの夜の極光の帳', text: '星降りの夜は、空がいつもと違う色になる。極光の帳があれば、その色をそのまま写し取れるんだ。', reward: { sp: 500, gem: 30 } },
  { id: 'h6', chain: 'weather', item: 'nova', n: 1, q: 750, ch: 8, title: '星降りの夜の大花火', text: '締めは星降りの夜の大花火。ひとつあれば、空の星と地上の光がひとつになるんだ。', reward: { sp: 600, gem: 40 } },
  // 白雪の峰の山小屋の主人ユキ(第8〜9章)。峰の素材でできた中間素材と、峰の品を求める連鎖
  { id: 'i1', chain: 'snow', item: 'snowsteel', n: 2, q: 350, ch: 7, title: '峰の戸口の金具', text: '山小屋の戸口の金具が、雪の重みで曲がっちまった。霜鍛え鋼が二つあれば、冬のあいだも戸が開く。', reward: { sp: 300, gem: 15 } },
  { id: 'i2', chain: 'snow', item: 'warmoil', n: 2, q: 400, ch: 7, title: '小屋の灯りの油', text: '峰の夜は長いからね。ぬくもり油が二つあれば、灯りも暖もひと冬もつんだ。', reward: { sp: 350, gem: 18 } },
  { id: 'i3', chain: 'snow', item: 'icecore', n: 1, q: 450, ch: 7, title: '氷の核のつらら', text: '小屋の屋根に氷の核でつららを作ると、雪崩が来る前にきしむ音で知らせてくれるんだ。ひとつだけ頼むよ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'i4', chain: 'snow', item: 'rainbowbrick', n: 2, q: 550, ch: 8, title: '虹焼き石の囲炉裏', text: '囲炉裏の石が割れたんだ。虹焼き石なら、火を入れると七色に光って、泊まる旅人も喜ぶだろう。', reward: { sp: 450, gem: 25 } },
  { id: 'i5', chain: 'snow', item: 'icelance', n: 1, q: 650, ch: 8, title: '氷槍の雪かき', text: '峰の雪は硬くて、ふつうの道具じゃ歯が立たない。氷槍がひとつあれば、凍った雪も突き崩せる。', reward: { sp: 500, gem: 30 } },
  { id: 'i6', chain: 'snow', item: 'blizzard', n: 1, q: 750, ch: 8, title: '吹雪の箱の見張り', text: '吹雪の箱がひとつあれば、吹雪の夜でも峰の様子が見張れる。これで小屋の冬支度は万全だよ。', reward: { sp: 600, gem: 40 } },
  // 蜃気楼の骨董商リラ(第8〜9章)。複製釜で増やせる「同じ品を二つ」を求める連鎖。装飾品は身に着けているものは納められないので、予備をひとつ作る(複製する)ことになる
  { id: 'j1', chain: 'dup', item: 'shellcharm', n: 2, q: 350, ch: 7, title: '貝合わせの二つ貝', text: '貝合わせは、二つそろって初めて遊べるんだ。ひとつ作って、複製釜でもうひとつ増やしてくれればいい。きれいに仕上がったやつがいいな。', reward: { sp: 300, gem: 15 } },
  { id: 'j2', chain: 'dup', item: 'mirrorcharm', n: 2, q: 400, ch: 7, title: '向かい合う写し鏡', text: '写し鏡は、向かい合わせに置くと奥行きが無限に見えるのさ。同じ鏡を二つ、頼めるかい。', reward: { sp: 350, gem: 18 } },
  { id: 'j3', chain: 'dup', item: 'resocharm', n: 2, q: 450, ch: 7, title: '重なる共鳴の腕輪', text: '共鳴の腕輪は、二つそろえると音が重なって響くんだ。同じ腕輪を二つ、頼むよ。', reward: { sp: 400, gem: 22 } },
  { id: 'j4', chain: 'dup', item: 'snowcharm', n: 2, q: 550, ch: 8, title: '左右でひとつの雪華', text: '雪華の髪飾りは、左右でひとつの模様になるんだ。同じ飾りを二つ、涼しげな色合いだとうれしいよ。', reward: { sp: 450, gem: 25, give: [['moondew', 2, 150]] } },
  { id: 'j5', chain: 'dup', item: 'dragoncharm', n: 2, q: 650, ch: 8, title: '見つめ合う竜眼', text: '竜眼の首飾りは、対にして飾ると竜の目がこっちを見ている気がするんだ。同じ首飾りを二つ、頼んだよ。', reward: { sp: 500, gem: 30 } },
  { id: 'j6', chain: 'dup', item: 'starcharm', n: 2, q: 750, ch: 8, title: '星巡りの環の対', text: '星巡りの環を二つそろえれば、市跡の棚もようやく完成さ。長い付き合いになったね。', reward: { sp: 600, gem: 40 } },
  // からくれ砂丘の隊商の頭ザム(第8〜9章)。砂丘の素材でできた中間素材と、砂丘の品を求める連鎖
  { id: 'k1', chain: 'sand', item: 'amberoil', n: 2, q: 350, ch: 7, title: '隊商の灯りに琥珀油', text: '砂丘の夜は真っ暗でね。琥珀油が二つあれば、隊商の灯りがひと晩もつんだ。澄んだ油だと煤が出なくていい。', reward: { sp: 300, gem: 15 } },
  { id: 'k2', chain: 'sand', item: 'drybalm', n: 2, q: 400, ch: 7, title: '乾き薬種の携行薬', text: '砂丘の乾きは、喉だけじゃなく体の中まで乾かすんだ。乾き薬種が二つあれば、隊商の者も安心して歩ける。', reward: { sp: 350, gem: 18 } },
  { id: 'k3', chain: 'sand', item: 'firesalt', n: 2, q: 450, ch: 7, title: '爆ぜ塩の狼煙', text: '砂嵐の夜は、仲間とはぐれちまう。爆ぜ塩を燃やすとパチパチと音を立てて、遠くからでも居場所がわかるんだ。音は大きいほどいい。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'k4', chain: 'sand', item: 'starpaper', n: 2, q: 550, ch: 8, title: '星写し紙の古地図', text: '砂に埋もれた街道は、地図がなきゃ歩けない。星写し紙が二枚あれば、星の位置から古い道を写し取れるんだ。頼りにしてるぞ。', reward: { sp: 450, gem: 25 } },
  { id: 'k5', chain: 'sand', item: 'hardwood', n: 2, q: 650, ch: 8, title: '鉄木の板の荷台', text: '砂丘の荷車は、ふつうの板じゃすぐに割れちまう。鉄木の板が二枚あれば、遺跡の石材だって運べる。', reward: { sp: 500, gem: 30 } },
  { id: 'k6', chain: 'sand', item: 'sandstorm', n: 1, q: 750, ch: 8, title: '砂嵐の瓶の道しるべ', text: '隊商からの締めの注文だ。砂嵐の瓶がひとつあれば、嵐の夜でも砂丘の道が読める。瓶の中の嵐が、進むべき方角を教えてくれる。', reward: { sp: 600, gem: 40 } },
  // 硝子の庭の硝子職人エマ(第8〜9章)。庭の硝子・音・鏡にまつわる中間素材と品を求める連鎖
  { id: 'l1', chain: 'glass', item: 'crystalthread', n: 2, q: 350, ch: 7, title: '庭の垣根の水晶糸', text: '庭の垣根に絡ませる蔦を、水晶糸で結び直したいんだ。糸が澄んでいるほど、風の通る音がきれいに響くんだよ。', reward: { sp: 300, gem: 15 } },
  { id: 'l2', chain: 'glass', item: 'resonator', n: 2, q: 400, ch: 7, title: '温室の風鈴の響き核', text: '温室の天井に吊るす風鈴の芯にするんだ。響き核が二つあれば、硝子の花が風に揺れるたびに音が重なって聞こえるのさ。', reward: { sp: 350, gem: 18 } },
  { id: 'l3', chain: 'glass', item: 'moonsalt', n: 2, q: 450, ch: 7, title: '月夜の硝子の塩', text: '月夜にだけ吹く硝子には、月の塩が要るんだ。月の塩が二つあれば、ひと月分の硝子が吹ける。塩をまぶすと、硝子の表面が月の光を受けてほのかに光るのさ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'l4', chain: 'glass', item: 'prismshot', n: 1, q: 550, ch: 8, title: '虹の映る虹光筒', text: '温室の奥に虹が映る仕掛けを作りたいんだ。虹光筒がひとつあれば、晴れた昼に天井いっぱいの虹が見られる。楽しみにしてるよ。', reward: { sp: 450, gem: 25 } },
  { id: 'l5', chain: 'glass', item: 'lullaby', n: 1, q: 650, ch: 8, title: '庭の眠りに子守の鈴', text: '夜になると、庭の硝子の花がぽつぽつと音を立てて眠るんだ。子守の鈴の音色があれば、花たちもすやすや眠れるのさ。', reward: { sp: 500, gem: 30 } },
  { id: 'l6', chain: 'glass', item: 'chimestaff', n: 1, q: 750, ch: 8, title: '庭の調べに鈴鳴りの杖', text: '鈴鳴りの杖がひとつあれば、庭じゅうの硝子がひとつの調べで鳴り出すのさ。最後の仕上げを手伝っておくれ。', reward: { sp: 600, gem: 40 } },
  // 赤火の山の竜飼いカガリ(第8〜9章)。山の素材でできた中間素材と、竜の訓練の品を求める連鎖
  { id: 'm1', chain: 'fire', item: 'drakeleather', n: 2, q: 350, ch: 7, title: '竜の首輪の竜革', text: '竜の首輪がすり切れちまった。竜革が二つあれば、新しい首輪が作れるんだ。丈夫な革がいい。', reward: { sp: 300, gem: 15 } },
  { id: 'm2', chain: 'fire', item: 'hellingot', n: 2, q: 400, ch: 7, title: '爪とぎ台の灼鉄', text: '竜の爪とぎ台の金具が、山の熱で曲がっちまった。灼鉄が二つあれば、また固い台が作れる。熱いうちに打ちたいんだ。', reward: { sp: 350, gem: 18 } },
  { id: 'm3', chain: 'fire', item: 'firecore', n: 1, q: 450, ch: 7, title: '寝床の火の炎の核', text: '竜の寝床の火が弱まってきた。炎の核がひとつあれば、冬のあいだも寝床が暖かいままなんだ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'm4', chain: 'fire', item: 'spiritoil', n: 2, q: 550, ch: 8, title: '鱗磨きの霊木の油', text: '竜の鱗は、霊木の油で磨くとつやが出るんだ。油が二つあれば、鱗も爪もぴかぴかさ。', reward: { sp: 450, gem: 25 } },
  { id: 'm5', chain: 'fire', item: 'meltbomb', n: 1, q: 650, ch: 8, title: '訓練の的の灼熱弾', text: '竜の訓練に灼熱弾を使うんだ。弾がひとつあれば、竜も本気で火を吐く練習ができる。', reward: { sp: 500, gem: 30 } },
  { id: 'm6', chain: 'fire', item: 'dragonfang', n: 1, q: 750, ch: 8, title: '竜を繋ぐ竜牙杭', text: '竜牙杭がひとつあれば、竜を繋ぐ杭がようやく完成する。世話になったな。これが最後の注文だ。', reward: { sp: 600, gem: 40 } },
  // 星の塔の番人テル(第9章)。塔の中間素材と、塔のてっぺんにふさわしい杖を求める連鎖。6件とも第9章(tier 8 の品は第9章からしか心得で覚えられないため)。装備中の杖は納められないので、予備をひとつ作ることになる
  { id: 'n1', chain: 'tower', item: 'stardust', n: 2, q: 550, ch: 8, title: '塔の壁の星屑錬り', text: '塔の壁に星屑錬りを塗ると、星明かりをため込んで夜もほのかに光るんだ。二つあれば、てっぺんの部屋ひとつ分になる。', reward: { sp: 300, gem: 15 } },
  { id: 'n2', chain: 'tower', item: 'skycloth', n: 2, q: 600, ch: 8, title: '塔の帳に天の羽衣地', text: '塔の窓に掛ける帳は、天の羽衣地でないと星の光を通さないんだ。二つあれば、てっぺんの部屋の窓が全部おおえる。', reward: { sp: 350, gem: 18 } },
  { id: 'n3', chain: 'tower', item: 'starsteel', n: 2, q: 650, ch: 8, title: '塔の階段の星鋼', text: '階段の手すりを星鋼で打ち直したいんだ。二つあれば、てっぺんまでまっすぐ上れる。頑丈な鋼がいい。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'n4', chain: 'tower', item: 'essence4', n: 2, q: 700, ch: 8, title: '塔の祈りの暁の精髄', text: '暁の精髄は、夜明けの塔に灯る光そのものさ。番人の祈りの灯に、二つほど分けてくれないかい。', reward: { sp: 450, gem: 25 } },
  { id: 'n5', chain: 'tower', item: 'dawnglass', n: 2, q: 750, ch: 8, title: '塔の窓の暁の硝子', text: '塔の窓ガラスが、星降りの夜に割れちまった。暁の硝子が二つあれば、朝日の色をそのまま写す窓になる。', reward: { sp: 500, gem: 30 } },
  { id: 'n6', chain: 'tower', item: 'staff4', n: 1, q: 800, ch: 8, title: '塔の番人の杖', text: '天頂の星杖がひとつあれば、わしも一人前の番人を名乗れる。最後の頼み、聞いてくれるか。', reward: { sp: 600, gem: 40 } },
  // 星の塔の道先案内人ミチル(第8〜9章)。塔への道のりに要る品と、塔のてっぺんにふさわしい品を求める連鎖。
  // 塔に絡む品は残り少ないため、第8章の3件は塔のレシピの環に入る素材でできた品(火の鳥の羽箒・地鳴り槌)と
  // 星の名を持つ品(星しずくの秘薬)、第9章の3件は残りの tier 8 の品(箒星・星織りの衣)と星の名を持つ杖(青鉄の星杖)で補った。
  // 銀河瓶はひらめき品(心得がない)で、火渡りの護符は物語の品(key)なので、どちらも頼みには出せない
  { id: 'o1', chain: 'guide', item: 'phoenix', n: 1, q: 350, ch: 7, title: '塔への道に火の鳥の羽箒', text: '塔への道のりは長くてね。火の鳥の羽箒がひとつあれば、道すがらの傷も癒やせるんだ。効き目が強いと心強いな。', reward: { sp: 300, gem: 15 } },
  { id: 'o2', chain: 'guide', item: 'quake', n: 1, q: 400, ch: 7, title: '落石砕きの地鳴り槌', text: '塔への道は、落石でふさがれちまうことがあるんだ。地鳴り槌がひとつあれば、道をふさいだ岩も砕ける。', reward: { sp: 350, gem: 18 } },
  { id: 'o3', chain: 'guide', item: 'tonic', n: 1, q: 450, ch: 7, title: '道中の星しずくの秘薬', text: '塔への道のりは、夜になるとぐっと冷えるんだ。星しずくの秘薬がひとつあれば、道案内の者も安心して歩ける。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'o4', chain: 'guide', item: 'staff2', n: 1, q: 550, ch: 8, title: '夜道の青鉄の星杖', text: '塔への道は、星の位置で方角を読むんだ。青鉄の星杖がひとつあれば、夜道でも道を見失わない。', reward: { sp: 450, gem: 25 } },
  { id: 'o5', chain: 'guide', item: 'broomstar', n: 1, q: 650, ch: 8, title: 'てっぺんの箒星', text: '塔のてっぺんは、星屑が積もってね。箒星がひとつあれば、星屑を掃き清められるんだ。', reward: { sp: 500, gem: 30 } },
  { id: 'o6', chain: 'guide', item: 'coat3', n: 1, q: 750, ch: 8, title: 'てっぺんの星織りの衣', text: '案内の締めくくりは、星織りの衣。ひとつあれば、塔のてっぺんの寒さも星の光も、まとうだけでしのげるんだ。', reward: { sp: 600, gem: 40 } },
  // 鏡ヶ湖の漁師ナギ(第3〜5章)。湖の素材でできた中間素材を求める連鎖。実測の結果、tier 2 で未使用かつ
  // 心得レシピありの中間素材は水硝子・魚醤・水蜘蛛の糸・真珠粉・絹わた・かため炭のちょうど6種だった。
  // いずれも tier 2 なので第3章(ch 2)から心得で覚えられ、第3章から開く。品質は章の上限の内側に収めた。
  // 報酬は開始章に合わせた額(SP 100→350・ジェム 5→20)。3件目にお礼に月露2個・品質150。
  { id: 'p1', chain: 'lake', item: 'glass', n: 2, q: 100, ch: 2, title: '湖の窓の水硝子', text: '湖の小屋の窓が割れちまった。水硝子が二つあれば、湖の色をそのまま写す窓になる。', reward: { sp: 100, gem: 5 } },
  { id: 'p2', chain: 'lake', item: 'pickle', n: 2, q: 150, ch: 2, title: '舟の上の魚醤', text: '湖の魚を漬ける魚醤が切れちまった。魚醤が二つあれば、舟の上の飯もひと味ちがうんだ。香りが立つやつだと、なおいい。', reward: { sp: 140, gem: 8 } },
  { id: 'p3', chain: 'lake', item: 'twine', n: 2, q: 200, ch: 3, title: '網の繕いの水蜘蛛の糸', text: '網がほつれて魚が逃げちまうんだ。水蜘蛛の糸が二つあれば、網の目もきっちり繕える。切れにくい糸を頼む。', reward: { sp: 180, gem: 10, give: [['moondew', 2, 150]] } },
  { id: 'p4', chain: 'lake', item: 'pearlpowder', n: 2, q: 250, ch: 3, title: '舟の灯りの真珠粉', text: '夜の湖は真っ暗でね。真珠粉を灯りに混ぜると、ほのかに光って魚も寄ってくるんだ。二つほど分けてくれないかい。', reward: { sp: 230, gem: 13 } },
  { id: 'p5', chain: 'lake', item: 'silkfloss', n: 2, q: 300, ch: 4, title: '浮きの絹わた', text: '浮きの芯には絹わたがちょうどいいんだ。絹わたが二つあれば、湖のさざ波にも浮きが沈まない。軽いほど浮きがいいんだ。', reward: { sp: 280, gem: 16 } },
  { id: 'p6', chain: 'lake', item: 'charcoal', n: 2, q: 350, ch: 4, title: '湖畔のかまどのかため炭', text: '漁の相談はこれで仕舞いだ。かため炭が二つあれば、湖畔のかまどもひと冬もつ。獲れたての魚を焼く煙も、湖の朝にぴったりさ。', reward: { sp: 350, gem: 20 } },
  // 露の森の木こりヒノ(第2〜4章)。森の素材でできた中間素材を求める連鎖。実測の結果、tier 1 で未使用かつ
  // 心得レシピありの中間素材はなめし革・にかわ・若葉の精髄・草の染め水・貝の粉のちょうど5種だった。
  // 6件目は、なめし革を環に使う革の胴着で補った(防具なので1個納め、身に着けたものは納められない)。
  // いずれも tier 1 なので第2章(ch 1)から心得で覚えられ、第2章から開く。品質は章の上限の内側に収めた。
  // 報酬は開始章に合わせた額(SP 80→320・ジェム 4→18)。3件目にお礼に月露2個・品質150。
  { id: 'q1', chain: 'forest', item: 'leather', n: 2, q: 100, ch: 1, title: '森仕事のなめし革', text: '森の仕事は、服も道具もすぐボロボロになるんだ。なめし革が二つあれば、手袋も腰当ても直せる。厚くて丈夫なのがありがたい。', reward: { sp: 80, gem: 4 } },
  { id: 'q2', chain: 'forest', item: 'glue', n: 2, q: 150, ch: 1, title: 'ゆるんだ柄ににかわ', text: '斧の柄がゆるんできたんだ。にかわが二つあれば、柄も刃もがっちり留まる。', reward: { sp: 120, gem: 6 } },
  { id: 'q3', chain: 'forest', item: 'essence1', n: 2, q: 200, ch: 2, title: '若芽に若葉の精髄', text: '切った木の切り株から、春には若芽が出るんだ。若葉の精髄が二つあれば、森の芽吹きも早まる気がするよ。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 'q4', chain: 'forest', item: 'dyewater', n: 2, q: 250, ch: 2, title: '目印に草の染め水', text: '切る木には目印を付けるんだ。草の染め水が二つあれば、霧の森でも目印が見える。色が濃いほど見つけやすい。', reward: { sp: 200, gem: 11 } },
  { id: 'q5', chain: 'forest', item: 'bonemeal', n: 2, q: 300, ch: 3, title: '土に返す貝の粉', text: '木を切ったあとの土には、貝の粉をまくんだ。土がやわらかくなって、若木がよく育つ。', reward: { sp: 260, gem: 14 } },
  { id: 'q6', chain: 'forest', item: 'leathercoat', n: 1, q: 350, ch: 3, title: '森仕事に革の胴着', text: '締めに革の胴着を頼みたい。ひとつあれば、棘だらけの薮も平気で分け入れる。ユノのおかげで、森の仕事がずいぶん楽になった。ありがとう。', reward: { sp: 320, gem: 18 } },
  // 風見の丘の狩人ハル(第2〜4章)。攻撃の道具を求める連鎖。実測の結果、未使用かつ心得レシピありの
  // 攻撃の道具(kind=item・target one/all)は13種あり、そのうち tier 0〜3 の6種を章に沿って選んだ。
  // 回復の品では elixir ただ1種しか未使用の心得レシピがなく、6件連鎖が組めなかったため、攻撃の道具に
  // テーマを変えた(バッチ56の担当の実測)。いずれも tier <= 章で、第2章(ch 1)から開く。
  // 品質は章の上限の内側に収めた。報酬は開始章に合わせた額(SP 80→320・ジェム 4→18)。
  // 3件目にお礼に月露2個・品質150。
  { id: 'r1', chain: 'hunt', item: 'bomb', n: 2, q: 100, ch: 1, title: '狩りの口火にぱちぱち爆弾', text: '丘の魔物は、音と光に驚いて怯むんだ。ぱちぱち爆弾が二つあれば、狩りの出だしがぐっと楽になる。', reward: { sp: 80, gem: 4 } },
  { id: 'r2', chain: 'hunt', item: 'stoneshot', n: 2, q: 150, ch: 1, title: '遠当てのつぶて袋', text: 'つぶて袋は、遠くの魔物に当てるのにちょうどいいんだ。二つあれば、罠にかけるまでの時間が稼げる。', reward: { sp: 120, gem: 6 } },
  { id: 'r3', chain: 'hunt', item: 'frost', n: 2, q: 200, ch: 2, title: '寒い夜のこおり玉', text: '寒い夜の狩りには、こおり玉が欠かせないんだ。凍った魔物は足が止まるからね。きんと冷えたのを二つ頼む。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 'r4', chain: 'hunt', item: 'gale', n: 2, q: 250, ch: 2, title: '群れを散らすつむじ扇', text: 'つむじ扇は、群れを散らすのに使うんだ。二つあれば、囲まれる前に道が開ける。', reward: { sp: 200, gem: 11 } },
  { id: 'r5', chain: 'hunt', item: 'zap', n: 2, q: 300, ch: 3, title: '鎧通しのいなずま筒', text: 'いなずま筒は、鎧を着た魔物にも通じるんだ。痺れの強いやつを二つ頼む。', reward: { sp: 260, gem: 14 } },
  { id: 'r6', chain: 'hunt', item: 'flare', n: 2, q: 350, ch: 3, title: '洞窟の明かりの坑道花火', text: '狩りの頼みはこれで最後だ。坑道花火が二つあれば、洞窟の奥での狩りも、夜の丘の見張りも明るくなる。ユノのおかげで、丘の狩りがずいぶん楽になった。ありがとう。', reward: { sp: 320, gem: 18 } },
  // 風見の丘の風車守フウタ(第2〜4章)。丘の暮らしに要る中間素材を求める連鎖。実測の結果、tier 0 で未使用かつ
  // 心得レシピありの中間素材は草すき紙・木の実油・より糸・煎じ薬種・はぜ粉・松やに玉のちょうど6種だった。
  // 草すき紙だけは心得ではなくはじめから覚えているレシピ(START_RECIPES)で、バッチ50の実測の「tier 0 は5種」
  // は心得だけを数えたもの。残りの5種はいずれも第1章(ch 0)の心得で覚えられる。いずれも tier 0 なので
  // 第1章から作れるが、第1章の品質上限は100のため品質100→350の並びは第1章開始では果たせない。
  // そこで開始を第2章(ch 1)にずらし、forest・hunt 連鎖と同じ並び(章 [1,1,2,2,3,3]、品質 100→350、
  // 報酬 SP 80→320・ジェム 4→18)とした。3件目にお礼に月露2個・品質150。
  { id: 's1', chain: 'windmill', item: 'paper', n: 2, q: 100, ch: 1, title: '風向きの記録の草すき紙', text: '風車の羽の向きは、風向きを書き留めておかないと狂っちまうんだ。草すき紙が二つあれば、ひと月分の記録が取れる。', reward: { sp: 80, gem: 4 } },
  { id: 's2', chain: 'windmill', item: 'oil', n: 2, q: 150, ch: 1, title: '歯車の木の実油', text: '風車の歯車が、油が切れてきしみ始めたんだ。木の実油が二つあれば、またすいすい回る。', reward: { sp: 120, gem: 6 } },
  { id: 's3', chain: 'windmill', item: 'cordage', n: 2, q: 200, ch: 2, title: '帆の繕いのより糸', text: '風車の帆がほつれてきたんだ。より糸が二つあれば、帆の目もきっちり繕える。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 's4', chain: 'windmill', item: 'medicine', n: 2, q: 250, ch: 2, title: '膝の痛みの煎じ薬種', text: '風車の階段を上り下りするうちに、膝が痛むようになっちまった。煎じ薬種が二つあれば、朝の見回りも楽になるんだ。よく効くと助かるんだがね。', reward: { sp: 200, gem: 11 } },
  { id: 's5', chain: 'windmill', item: 'blackpowder', n: 2, q: 300, ch: 3, title: '鳥追いのはぜ粉', text: '麦畑に鳥が集まって、実をついばんじまうんだ。はぜ粉が二つあれば、パチパチと音を立てて鳥も逃げる。', reward: { sp: 260, gem: 14 } },
  { id: 's6', chain: 'windmill', item: 'pineball', n: 2, q: 350, ch: 3, title: '風車小屋の目張りに松やに玉', text: 'これが最後のお願いだ。松やに玉が二つあれば、風車小屋の板の隙間もぴったりふさがる。雨の日も風の日も、もう安心さ。', reward: { sp: 320, gem: 18 } },
  // 灯らずの鉱山の坑夫ドウ(第4〜6章)。鉱山の素材でできた中間素材と、坑道の道具を求める連鎖。
  // 実測の結果、tier 3 で未使用かつ心得レシピありの中間素材は鉄糸の織物・岩の核・磨き硝子・
  // 銅の針金の4種で、いずれも第4章(ch 3)の心得で覚えられる。磨き硝子だけは使わない。
  // 磨き硝子は第5章の看板の品・陽鏡の必須の環で要る中間素材で、バッチ58・60でおまかせ投入の
  // 代用品から守り、図鑑の案内でも「陽鏡に要る」と数えている。連鎖が第4章から開いて
  // 陽鏡の直前に磨き硝子2個の納品を求めると、「取っておくもの」と「納めるもの」がぶつかる。
  // 磨き硝子は作り直せるので詰みにはならないが、案内とぶつかる摩擦は避けたい。補いの候補の
  // うち磁石独楽と歯車の護符もレシピに磨き硝子の環(必須ではない)があるので避け、磨き硝子を
  // 環に使わない穿ち錐・つるはし杖・鎖編みの胴で補った。鎖編みの胴は必須の環で鉄糸の織物を
  // 要るので、t1 の品を編んで仕立てる流れになる。つるはし杖はユノの杖、鎖編みの胴は鎧なので
  // 装備中のものは納められず、予備をひとつ作ることになる。章は [3,3,4,4,5,5]、品質は
  // lake・forest・hunt・windmill と同じ 100→350 の並び(各章の値はどれも先行する連鎖に
  // 前例がある)。報酬は forest(第2章開始 SP 80→320・ジェム 4→18)と lake(第3章開始
  // SP 100→350・ジェム 5→20)の伸び(+20/+30、ジェム +1/+2)を第4章開始に延ばして
  // SP 120→380・ジェム 6→22。3件目にお礼に月露2個・品質150。
  { id: 't1', chain: 'mine', item: 'steelcloth', n: 2, q: 100, ch: 3, title: '坑道の天井の鉄糸の織物', text: '坑道の天井を支える布が、ほころんできたんだ。鉄糸の織物が二つあれば、落盤も怖くない。破れにくいやつを頼む。', reward: { sp: 120, gem: 6 } },
  { id: 't2', chain: 'mine', item: 'core1', n: 2, q: 150, ch: 3, title: '坑道の灯りの岩の核', text: '掘り当てた岩の核は、坑道の灯りの芯になるんだ。二つあれば、深い坑道の奥まで明るくなる。', reward: { sp: 160, gem: 10 } },
  { id: 't3', chain: 'mine', item: 'copperwire', n: 2, q: 200, ch: 4, title: 'トロッコの線路の銅の針金', text: 'トロッコの線路の継ぎ目が、ゆるんできたんだ。銅の針金が二つあれば、線路もぴったりつながる。', reward: { sp: 200, gem: 12, give: [['moondew', 2, 150]] } },
  { id: 't4', chain: 'mine', item: 'drill', n: 2, q: 250, ch: 4, title: '岩盤掘りの穿ち錐', text: '硬い岩盤に穴を開けるには、穿ち錐が要るんだ。二つあれば、交代で使って掘り進められる。', reward: { sp: 260, gem: 15 } },
  { id: 't5', chain: 'mine', item: 'pickstaff', n: 1, q: 300, ch: 5, title: '奥の岩砕きのつるはし杖', text: '坑道の奥の岩は、つるはしでも歯が立たないんだ。つるはし杖がひとつあれば、岩も砕ける。ユノの杖の予備でもいいから、頼んだぞ。', reward: { sp: 300, gem: 18 } },
  { id: 't6', chain: 'mine', item: 'chainmail', n: 1, q: 350, ch: 5, title: '落石よけの鎖編みの胴', text: '坑道の守りの総仕上げだ。鎖編みの胴がひとつあれば、落石から身を守れる。鉄糸の織物で編んだ胴着なら、坑道の仕事も安心さ。', reward: { sp: 380, gem: 22 } },
  // アトリエの村の木工職人タケ(第2〜4章)。木でできた品を求める連鎖。実測の結果、未使用かつ
  // 心得レシピありで分類が木材の品は風車玉・樫の星杖・鳴子の鈴・蛍の杖・銛撃ち・水鳴りの杖の
  // ちょうど6種だった。いずれも tier 0〜2 なので第2章(ch 1)から心得で覚えられ、第2章から開く。
  // 品質は forest・hunt・windmill と同じ 100→350 の並び。報酬も forest と同じ
  // SP 80→320・ジェム 4→18。3件目にお礼に月露2個・品質150。攻撃の道具は2個納め、
  // 杖と装飾品は1個納める(装備中のものは納められないので、予備をひとつ作ることになる)。
  { id: 'u1', chain: 'wood', item: 'pinwheel', n: 2, q: 100, ch: 1, title: '丘の風車の風車玉', text: '風車玉は、木の実の殻をくり抜いて作るんだ。二つあれば、風車の羽の飾りになる。軽いとよく回るんだ。', reward: { sp: 80, gem: 4 } },
  { id: 'u2', chain: 'wood', item: 'staff1', n: 1, q: 150, ch: 1, title: '村の樫の星杖', text: '樫の星杖は、村の樫の木から作るんだ。ひとつあれば、村の子らに星の読み方を教えられる。', reward: { sp: 120, gem: 6 } },
  { id: 'u3', chain: 'wood', item: 'bellcharm', n: 1, q: 200, ch: 2, title: '木の実の鳴子の鈴', text: '鳴子の鈴は、木の実をくり抜いて作るんだ。ひとつあれば、村の祭りの拍子が取れる。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 'u4', chain: 'wood', item: 'glowstaff', n: 1, q: 250, ch: 2, title: '夜の蛍の杖', text: '蛍の杖は、夜の村道を照らすのにちょうどいいんだ。ひとつあれば、夜の見回りも明るくなる。', reward: { sp: 200, gem: 11 } },
  { id: 'u5', chain: 'wood', item: 'hook', n: 2, q: 300, ch: 3, title: '湖の銛撃ち', text: '銛撃ちは、湖の魚を突くのに使うんだ。二つあれば、村の者にも分けられる。', reward: { sp: 260, gem: 14 } },
  { id: 'u6', chain: 'wood', item: 'staff_water', n: 1, q: 350, ch: 3, title: '水辺の水鳴りの杖', text: '水鳴りの杖がひとつあれば、村の泉の水音がよく聞こえる。おかげで村がにぎやかになったよ。', reward: { sp: 320, gem: 18 } },
  // 星降り草原の機織り職人ツムギ(第2〜4章)。繊維でできた品を求める連鎖。実測の結果、
  // 未使用かつ心得レシピありで分類が繊維の品は9種あり、そのうち tier 0〜2 の6種
  // (作業まえかけ・すくい網・胞子袋・そよかぜ外套・銛杖・水はじきの蓑)を章に沿って選んだ。
  // 残りの3種(岩織りの衣・砂よけの長衣・水晶の衣)は tier 3〜5 のため、別の連鎖で使う。
  // 品質は forest・hunt・windmill と同じ 100→350 の並び。報酬も forest と同じ
  // SP 80→320・ジェム 4→18。3件目にお礼に月露2個・品質150。攻撃の道具は2個納め、
  // 防具と道具と杖は1個納める(装備中のものは納められないので、予備をひとつ作ることになる)。
  { id: 'v1', chain: 'fiber', item: 'apron', n: 1, q: 100, ch: 1, title: '機織りの作業まえかけ', text: '作業まえかけは、機を織るときに身を守るんだ。ひとつあれば、糸くずも埃も気にならない。', reward: { sp: 80, gem: 4 } },
  { id: 'v2', chain: 'fiber', item: 'net', n: 1, q: 150, ch: 1, title: '草原のすくい網', text: 'すくい網は、草原の小川で糸を洗うときに使うんだ。ひとつあれば、糸もすくえるし魚もすくえる。目が細かいほうがいいわ。', reward: { sp: 120, gem: 6 } },
  { id: 'v3', chain: 'fiber', item: 'sporebag', n: 2, q: 200, ch: 2, title: '染め物の胞子袋', text: '胞子袋は、糸を染めるときの色のもとになるんだ。二つあれば、ひと月分の糸が染められる。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 'v4', chain: 'fiber', item: 'coat1', n: 1, q: 250, ch: 2, title: '草原のそよかぜ外套', text: 'そよかぜ外套は、草原の風をしのぐのにちょうどいいんだ。ひとつあれば、夜の機織りも寒くない。', reward: { sp: 200, gem: 11 } },
  { id: 'v5', chain: 'fiber', item: 'harpoon', n: 1, q: 300, ch: 3, title: '川の銛杖', text: '銛杖は、草原の川で大きな魚を突くのに使うんだ。ひとつあれば、祭りのごちそうもまかなえる。', reward: { sp: 260, gem: 14 } },
  { id: 'v6', chain: 'fiber', item: 'raincoat', n: 1, q: 350, ch: 3, title: '雨の日の水はじきの蓑', text: '水はじきの蓑がひとつあれば、雨の日でも機が織れるわ。今まで本当にありがとう。', reward: { sp: 320, gem: 18 } },
  // 化石の谷の化石掘りガク(第2〜4章)。石や鉱石でできた品を求める連鎖。実測の結果、
  // 未使用かつ心得レシピありで分類が石材・鉱石の品は手斧・きらめき守り・草刈り鎌・
  // 石頭の槌杖・歯車の護符・磁石独楽・鏡刃の杖の7種あり、そのうち tier 0〜3 の6種を
  // 章に沿って選んだ。鏡刃の杖だけ tier 5 のため、別の連鎖で使う。
  // 品質は forest・hunt・windmill と同じ 100→350 の並び。報酬も forest と同じ
  // SP 80→320・ジェム 4→18。3件目にお礼に月露2個・品質150。攻撃の道具は2個納め、
  // 道具と装飾品と杖は1個納める(装備中のものは納められないので、予備をひとつ作ることになる)。
  { id: 'w1', chain: 'fossil', item: 'axe', n: 1, q: 100, ch: 1, title: '谷の手斧', text: '化石を掘り出すには、手斧が要るんだ。ひとつあれば、岩の割れ目もこじ開けられる。', reward: { sp: 80, gem: 4 } },
  { id: 'w2', chain: 'fossil', item: 'charm', n: 1, q: 150, ch: 1, title: '谷のきらめき守り', text: 'きらめき守りは、谷で掘り出した石を磨いて作るんだ。ひとつあれば、化石掘りのお守りになる。', reward: { sp: 120, gem: 6 } },
  { id: 'w3', chain: 'fossil', item: 'sickle', n: 1, q: 200, ch: 2, title: '谷道の草刈り鎌', text: '谷への道は草が生い茂ってね。草刈り鎌がひとつあれば、化石のある岩場までまっすぐ行ける。', reward: { sp: 160, gem: 8, give: [['moondew', 2, 150]] } },
  { id: 'w4', chain: 'fossil', item: 'staff1b', n: 1, q: 250, ch: 2, title: '岩場の石頭の槌杖', text: '石頭の槌杖は、岩を叩いて化石を探すのに使うんだ。ひとつあれば、固い岩も叩き割れる。ずっしり重いのがいい。', reward: { sp: 200, gem: 11 } },
  { id: 'w5', chain: 'fossil', item: 'gearcharm', n: 1, q: 300, ch: 3, title: '掘り出し物の歯車の護符', text: '歯車の護符は、谷の奥で見つけた古い歯車を磨いたものさ。ひとつあれば、掘り出し物もよく見つかる。', reward: { sp: 260, gem: 14 } },
  { id: 'w6', chain: 'fossil', item: 'magnet', n: 2, q: 350, ch: 3, title: '砂鉄集めの磁石独楽', text: '掘り出しの締めくくりだ。磁石独楽が二つあれば、谷の砂から砂鉄も集められる。', reward: { sp: 320, gem: 18 } },
  // 朽ち船の入り江の漂着物集めシズク(第3〜5章)。魔物の素材でできた品を求める連鎖。
  // 実測の結果、未使用かつ心得レシピありで分類が魔物の素材の品は風切りの羽根・
  // 吸い蛭の壺・砂刃の杖の3種だけだった。6件にするために、同じ分類の品で既存の連鎖の
  // 品からなめし革・にかわ・乾き薬種の3種を足した(薬草茶が mill と herb の2連鎖で
  // 使われている前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。
  // なめし革・にかわ・乾き薬種はいずれも分類が魔物の素材の中間素材で、標本の棚の
  // 材料になる。章は lake と同じ [2,2,3,3,4,4]、品質は 100→350 の並び。
  // 報酬は lake と同じ SP 100→350・ジェム 5→20。3件目にお礼に月露2個・品質150。
  // 中間素材は2個納め、装飾品と杖は1個納める。攻撃の道具は2個納める。
  { id: 'x1', chain: 'wreck', item: 'leather', n: 2, q: 100, ch: 2, title: '漂着物のなめし革', text: '沈船のあたりに流れ着く魔物の素材のなかで、なめし革は一番の上物なんだ。二つあれば、標本の棚も立派になる。', reward: { sp: 100, gem: 5 } },
  { id: 'x2', chain: 'wreck', item: 'glue', n: 2, q: 150, ch: 2, title: '標本のにかわ', text: '標本を台紙に留めるには、にかわが要るんだ。二つあれば、集めた漂着物もきれいに並べられる。', reward: { sp: 140, gem: 8 } },
  { id: 'x3', chain: 'wreck', item: 'feathercharm', n: 1, q: 200, ch: 3, title: '漂着物の風切りの羽根', text: '風切りの羽根は、沈船の甲板に舞い降りた魔物のものさ。ひとつあれば、標本の棚の目玉になる。', reward: { sp: 180, gem: 10, give: [['moondew', 2, 150]] } },
  { id: 'x4', chain: 'wreck', item: 'leechjar', n: 2, q: 250, ch: 3, title: '入り江の吸い蛭の壺', text: '吸い蛭の壺は、入り江の浅瀬で捕れる魔物の蛭を入れるんだ。二つあれば、標本の棚もにぎやかになる。壺は割れにくいのがいいな。', reward: { sp: 230, gem: 13 } },
  { id: 'x5', chain: 'wreck', item: 'drybalm', n: 2, q: 300, ch: 4, title: '船乗りの乾き薬種', text: '乾き薬種は、船乗りが喉の渇きをしのぐのに使うんだ。二つあれば、入り江を行く舟の者にも分けられる。', reward: { sp: 280, gem: 16 } },
  { id: 'x6', chain: 'wreck', item: 'sandblade', n: 1, q: 350, ch: 4, title: '沈船の砂刃の杖', text: 'これで最後にするね。砂刃の杖がひとつあれば、沈船の甲板に残る魔物の気配も払えるの。', reward: { sp: 350, gem: 20 } },
  // 湯けむりの隠れ里の湯守ユラ(第4〜7章)。湯治に要る品を求める連鎖。実測の結果、
  // 未使用かつ心得レシピありの品のうち湯治に合うのは岩織りの衣・激辛爆弾・霊薬の3種
  // だけだった。6件にするために、湯治に合う既存の連鎖の品から煎じ薬種・滋養の素・
  // 懐炉石の3種を足した(薬草茶が mill と herb の2連鎖で使われている前例と同じく、
  // 品の再利用は連鎖の切り口が別なら許されている)。章は [3,3,4,4,5,6]で、最後の
  // 懐炉石が tier 6 のため第7章(ch 6)まで伸びる。品質は 100→350 の並び。
  // 報酬は mine(第4章開始)と同じ SP 120→380・ジェム 6→22。3件目にお礼に
  // 月露2個・品質150。中間素材と攻撃の道具は2個納め、防具と回復の品と懐炉石は1個納める。
  { id: 'y1', chain: 'onsen', item: 'medicine', n: 2, q: 100, ch: 3, title: '湯治の煎じ薬種', text: '湯治に来る人には、煎じ薬種を分けてやるんだ。二つあれば、ひと月分の湯治の薬になる。', reward: { sp: 120, gem: 6 } },
  { id: 'y2', chain: 'onsen', item: 'coat2', n: 1, q: 150, ch: 3, title: '岩場の湯の岩織りの衣', text: '湯の里の岩場は、湯気で滑るんだ。岩織りの衣がひとつあれば、湯守の仕事着も長もちする。', reward: { sp: 160, gem: 10 } },
  { id: 'y3', chain: 'onsen', item: 'tonicbase', n: 2, q: 200, ch: 4, title: '湯上がりの滋養の素', text: '湯上がりには滋養の素が欠かせないんだ。二つあれば、湯治の客にも振る舞える。濃いめが喜ばれるんだよ。', reward: { sp: 200, gem: 12, give: [['moondew', 2, 150]] } },
  { id: 'y4', chain: 'onsen', item: 'chili', n: 2, q: 250, ch: 4, title: '冬祭りの激辛爆弾', text: '湯の里の冬祭りでは、激辛爆弾を打ち上げるんだ。二つあれば、祭りの夜もぱっと明るくなる。どかんと景気よく頼むよ。', reward: { sp: 260, gem: 15 } },
  { id: 'y5', chain: 'onsen', item: 'elixir', n: 1, q: 300, ch: 5, title: '湯治の仕上げの霊薬', text: '湯治の仕上げには、霊薬がひとつあればいい。湯の効き目も、薬の効き目も、体にしみわたるんだ。', reward: { sp: 300, gem: 18 } },
  { id: 'y6', chain: 'onsen', item: 'warmstone', n: 1, q: 350, ch: 6, title: '湯上がりの懐炉石', text: '湯の里からの締めの注文だよ。懐炉石がひとつあれば、湯上がりの体も湯の里の夜も、ぽかぽかのままさ。', reward: { sp: 380, gem: 22 } },
  // 地底の大樹の樹守ネム(第5〜7章)。地底の仕事に要る品を求める連鎖。実測の結果、
  // 未使用かつ心得レシピありの品のうち地底の仕事に合うのは砂よけの長衣・水晶の衣・
  // 鏡刃の杖の3種だけだった。6件にするために、地底の仕事に合う既存の連鎖の品から
  // 岩の核・虹焼き石・氷の核の3種を足した(薬草茶が mill と herb の2連鎖で使われて
  // いる前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。
  // 章は [4,4,5,5,6,6]、品質は 100→350 の並び。報酬は forest(第2章開始
  // SP 80→320・ジェム 4→18)と lake(第3章開始 SP 100→350・ジェム 5→20)と
  // mine(第4章開始 SP 120→380・ジェム 6→22)の伸び(+20/+30、ジェム +1/+2)を
  // 第5章開始に延ばして SP 140→410・ジェム 7→24。3件目にお礼に月露2個・品質150。
  // 中間素材は2個納め(氷の核だけ snow 連鎖と同じく1個納め)、防具と杖は1個納める。
  { id: 'z1', chain: 'root', item: 'core1', n: 2, q: 100, ch: 4, title: '大樹の根の岩の核', text: '大樹の根元を支える岩の核は、地底の岩のいちばん固いところなんだ。二つあれば、根元の支えもまた固くなる。', reward: { sp: 140, gem: 7 } },
  { id: 'z2', chain: 'root', item: 'dunerobe', n: 1, q: 150, ch: 4, title: '地底の砂よけの長衣', text: '地底は砂ぼこりが舞うんだ。砂よけの長衣がひとつあれば、大樹の根元を巡るのも楽になる。', reward: { sp: 180, gem: 11 } },
  { id: 'z3', chain: 'root', item: 'crystalrobe', n: 1, q: 200, ch: 5, title: '空洞の水晶の衣', text: '大樹の空洞には水晶が光るんだ。水晶の衣がひとつあれば、空洞の寒さも光も、まとうだけでしのげる。', reward: { sp: 220, gem: 13, give: [['moondew', 2, 150]] } },
  { id: 'z4', chain: 'root', item: 'mirrorblade', n: 1, q: 250, ch: 5, title: '光を映す鏡刃の杖', text: '大樹の空洞に差す光は、鏡刃の杖に映すと根元まで届くんだ。ひとつあれば、暗い根元も明るくなる。', reward: { sp: 280, gem: 16 } },
  { id: 'z5', chain: 'root', item: 'rainbowbrick', n: 2, q: 300, ch: 6, title: '根元の虹焼き石', text: '大樹の根元に虹焼き石を並べると、火を入れたときに七色に光るんだ。二つあれば、根元の囲いも立派になる。', reward: { sp: 330, gem: 19 } },
  { id: 'z6', chain: 'root', item: 'icecore', n: 1, q: 350, ch: 6, title: '地底の氷の核', text: '大樹の世話も仕上げの時だ。氷の核がひとつあれば、大樹の根元の水も一年じゅう冷たいままでいられる。', reward: { sp: 410, gem: 24 } },
  // 特性の鑑定士リン(第3〜5章)。特定の特性を持つ品を納める連鎖。依頼の定義に
  // trait 欄があり、その特性を持つ品だけが納品の対象になる(基本の特性は同じ系統の
  // 上の段階でもよい)。未使用の心得レシピ品は使い切ったため、品は既存の連鎖の
  // 再利用で補った(薬草茶が mill と herb の2連鎖で使われている前例と同じく、
  // 品の再利用は連鎖の切り口が別なら許されている)。特性の切り口が別なので、
  // 同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
  // 特性は、その章までに現実に付けられるものだけを選んだ。実測の方法は、
  // 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
  // さらに親の特性を環に入れる具体的な経路まで確かめた。第3章の2件は採取で付く基本特性で、
  // ひだまり軟膏には回復の特性「やさしい」、ぱちぱち爆弾には道具の威力の特性
  // 「はじける」。第4章の2件は第3章までに解ける合成特性で、樫の星杖には
  // 「攻防の心得」(力の芽+かたい殻)、作業まえかけには「癒し手の体」
  // (すこやか+やさしい)。第5章の2件は第5章の素材で解ける合成特性で、
  // 磁石独楽には「黄金の鼻」(拾い上手+珍し好き)、鍛え合金には「火と氷の調べ」
  // (火の香り+氷の香り)。特性付きの品は1個ずつ納める(特性付きを2個そろえる
  // のは手間が大きいため)。章は lake と同じ [2,2,3,3,4,4]、品質は 100→350 の
  // 並び。報酬も lake と同じ SP 100→350・ジェム 5→20。3件目にお礼に月露2個・品質150。
  // 依頼の id は a〜z を使い切ったため aa1〜aa6 を使う(繰り返し依頼の id も
  // 2文字以上のため、id の長さをあてにする仕組みはない)。
  { id: 'aa1', chain: 'appraise', item: 'salve', n: 1, q: 100, ch: 2, trait: 'c1', title: '「やさしい」軟膏', text: 'ひだまり軟膏に「やさしい」の特性が付いたものを、見せてもらえる？ 特性は調合のときに素材から引き継げるの。「やさしい」の付いた素材を入れてみて。', reward: { sp: 100, gem: 5 } },
  { id: 'aa2', chain: 'appraise', item: 'bomb', n: 1, q: 150, ch: 2, trait: 'b1', title: '「はじける」爆弾', text: '次は「はじける」の付いたぱちぱち爆弾。同じ特性を持つ素材を入れれば、爆弾の勢いも増すはずよ。', reward: { sp: 140, gem: 8 } },
  { id: 'aa3', chain: 'appraise', item: 'staff1', n: 1, q: 200, ch: 3, trait: 'f01', title: '「攻防の心得」の星杖', text: '「攻防の心得」が付いた樫の星杖を鑑定してみたいの。これは合成特性で、力の芽とかたい殻の両方を杖に入れると生まれるわ。', reward: { sp: 180, gem: 10, give: [['moondew', 2, 150]] } },
  { id: 'aa4', chain: 'appraise', item: 'apron', n: 1, q: 250, ch: 3, trait: 'f02', title: '「癒し手の体」のまえかけ', text: '作業まえかけに「癒し手の体」を付けられる？ すこやかとやさしいを合わせるのがこつ。身を守るものに、癒しの力を込めてみて。', reward: { sp: 230, gem: 13 } },
  { id: 'aa5', chain: 'appraise', item: 'magnet', n: 1, q: 300, ch: 4, trait: 'f23', title: '「黄金の鼻」の磁石独楽', text: '磁石独楽に「黄金の鼻」。拾い上手と珍し好きを合わせると出る特性よ。独楽が掘り出し物に吸い寄せられるはず。', reward: { sp: 280, gem: 16 } },
  { id: 'aa6', chain: 'appraise', item: 'ingot', n: 1, q: 350, ch: 4, trait: 'f09', title: '「火と氷の調べ」の合金', text: '鑑定の総まとめは、「火と氷の調べ」の鍛え合金。火の香りと氷の香りを合わせてね。火で鍛えて氷で締めた合金なら、きっと調べが聞こえるわ。', reward: { sp: 350, gem: 20 } },
  // 特性の目利きゲン(第6〜8章)。第2の特性連鎖で、appraise と同じ trait の仕組みを使う。
  // 未使用の心得レシピ品は使い切ったため、品は既存の連鎖の再利用で補った(薬草茶が
  // mill と herb の2連鎖で使われている前例と同じく、品の再利用は連鎖の切り口が
  // 別なら許されている)。特性の切り口が別なので、同じ品でも別の頼みになる。
  // 連鎖の中では品も特性も重ならない。特性付きの品は1個ずつ納める。
  // 特性は、その章までに現実に付けられるものだけを選んだ。実測の方法は、
  // 環に入る素材の traitCands の和に fuse(章)を掛けて付けられる特性を求め、
  // さらに親の特性を環に入れる具体的な経路まで確かめた。どの特性も、その章で
  // 初めて付けられるものになっている。親を運ぶ素材は次のとおり。
  // 第6章の2件は第6章の素材で解ける合成特性で、白銀板には「名工の手」
  // (極上は第4章の青くろがねなど、目利きの目は第6章の針金つる・花蜜玉など)、
  // 鎖編みの胴には「城塞」(身構えは第2章の樫の芯など、厚い鋼は第6章の虹の欠片・
  // こだま木など)。第7章の2件は第7章の素材で解ける合成特性で、砂刃の杖には
  // 「必殺の刃」(力の実は第5章の砂漠の硝子砂など、急所読みは第7章の霜の松・
  // 雪の下草など)、鉄壁の札には「鉄のいばら」(鉄の殻は第4章の青くろがねなど、
  // 針山は第7章の霜の松・雪の下草など)。第8章の2件は第8章の素材で解ける
  // 合成特性で、灼熱弾には「大爆炎」(とどろくは第6章の硝子の花など、火の心は
  // 第8章の火の泉・火ぼたるなど)、竜角の杖には同じ系統の下の段と上の段を
  // 掛け合わせる「勇将の心得」(力の実は第5章の砂漠の硝子砂など、力の大樹は
  // 第7章の冬いちご・透き魚など)。章は [5,5,6,6,7,7]、品質は guard と同じ
  // 350→750 の並び(品質 350, 400, 450, 550, 650, 750)。報酬も guard と同じ
  // SP 300→600・ジェム 15→40。3件目にお礼に月露2個・品質150。
  // 依頼の id は a〜z・aa を使い切ったため ab1〜ab6 を使う。
  { id: 'ab1', chain: 'master', item: 'mithrilplate', n: 1, q: 350, ch: 5, trait: 'f24', title: '「名工の手」の白銀板', text: 'リンの師匠のゲンだ。白銀板に「名工の手」を付けてみせろ。極上と目利きの目を合わせれば出る。この手が込もった板なら、どんな品もよく仕上がる。', reward: { sp: 300, gem: 15 } },
  { id: 'ab2', chain: 'master', item: 'chainmail', n: 1, q: 400, ch: 5, trait: 'f26', title: '「城塞」の鎖編みの胴', text: '次は「城塞」の鎖編みの胴だ。身構えと厚い鋼を合わせろ。城塞のように固い胴着なら、どんな仕事も安心できる。', reward: { sp: 350, gem: 18 } },
  { id: 'ab3', chain: 'master', item: 'sandblade', n: 1, q: 450, ch: 6, trait: 'f13', title: '「必殺の刃」の砂刃の杖', text: '砂刃の杖に「必殺の刃」。力の実と急所読みを両方込めれば生まれる。ひと突きで決まる刃になるはずだ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'ab4', chain: 'master', item: 'ironward', n: 1, q: 550, ch: 6, trait: 'f18', title: '「鉄のいばら」の鉄壁の札', text: '鉄壁の札に「鉄のいばら」を仕込めるか。材料は鉄の殻と針山だ。敵の手をいばらで返す札になる。', reward: { sp: 450, gem: 25 } },
  { id: 'ab5', chain: 'master', item: 'meltbomb', n: 1, q: 650, ch: 7, trait: 'f14', title: '「大爆炎」の灼熱弾', text: '灼熱弾の「大爆炎」が見たい。とどろくと火の心を合わせるんだ。弾の勢いと火の勢いがひとつになる。', reward: { sp: 500, gem: 30 } },
  { id: 'ab6', chain: 'master', item: 'drakestaff', n: 1, q: 750, ch: 7, trait: 'm_p_2', title: '「勇将の心得」の竜角の杖', text: '仕上げの課題だ。竜角の杖に「勇将の心得」を付けろ。力の実と力の大樹、同じ系統の弱い特性と強い特性を掛け合わせると出る。どんな竜も怯む杖になる。', reward: { sp: 600, gem: 40 } },
  // 特性の語り部ミオ(第6〜8章)。第3の特性連鎖で、appraise と同じ trait の仕組みを使う。
  // f28・f32 は第6章の素材で初めて付けられる合成特性で、将来の連鎖用に残してあったもの。
  { id: 'ad1', chain: 'lore', item: 'elixir', n: 1, q: 350, ch: 5, trait: 'f28', title: '「聖なる手当て」の霊薬', text: '語り部のミオだよ。霊薬に「聖なる手当て」が付いたら、見せてくれないかな。いたわると湧く癒しを合わせると生まれるんだって。そんな霊薬があれば、どんな物語も生き生きする。', reward: { sp: 300, gem: 15 } },
  { id: 'ad2', chain: 'lore', item: 'mirrorblade', n: 1, q: 400, ch: 5, trait: 'f32', title: '「攻防一体」の鏡刃の杖', text: '物語の主人公には「攻防一体」の鏡刃の杖を持たせたいんだ。冴える刃と厚い鋼を合わせてみて。攻めも守りもこなせる杖だよ。', reward: { sp: 350, gem: 18 } },
  { id: 'ad3', chain: 'lore', item: 'frostcloth', n: 1, q: 450, ch: 6, trait: 'f15', title: '「大吹雪」の霜織り', text: '雪の峰の話をするのに、「大吹雪」の霜織りが欲しいな。とどろくと氷の心で生まれるそうだよ。吹雪の冷たさを織り込んだ布があれば、話も鮮やかになる。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'ad4', chain: 'lore', item: 'zap', n: 1, q: 550, ch: 6, trait: 'f16', title: '「大雷鳴」のいなずま筒', text: '嵐の夜の場面には「大雷鳴」のいなずま筒。とどろくと雷の心を合わせるんだって。筒に雷鳴がこもれば、迫力が違うよ。', reward: { sp: 450, gem: 25 } },
  { id: 'ad5', chain: 'lore', item: 'drakemail', n: 1, q: 650, ch: 7, trait: 'm_d_2', title: '「要塞の心得」の竜革の鎧', text: '城の話に使いたいのは、「要塞の心得」が付いた竜革の鎧。鉄の殻と金剛の殻、同じ系統の弱いほうと強いほうを合わせると出るんだ。これで城の話にも重みが出る。', reward: { sp: 500, gem: 30 } },
  { id: 'ad6', chain: 'lore', item: 'phoenix', n: 1, q: 750, ch: 7, trait: 'm_h_2', title: '「霊峰の生気」の羽箒', text: '物語の結びには、「霊峰の生気」の火の鳥の羽箒を見せてほしいな。みなぎると満ちあふれるを合わせると生まれるよ。これがあれば、どんな空の話も軽やかになる。', reward: { sp: 600, gem: 40 } },
  // 特性の求道者レイ(第7〜9章)。appraise・master・lore に続く第4の特性連鎖で、u 系の上位合成特性を求める。
  // u 系は第6章(ch 6)から解けるため、章は [6,6,7,7,8,8]、品質は master・lore の並びを1段ずらして [400,450,550,650,750,850]。
  // u03 は第6章では2段階の経路が見つからず第7章から付けられるため、3件目に置く。品は既存の連鎖の再利用。
  { id: 'ae1', chain: 'seeker', item: 'froststaff', n: 1, q: 400, ch: 6, trait: 'u01', title: '「勇者の器」の霜柱の杖', text: '求道者のレイという。霜柱の杖に「勇者の器」を宿してほしい。攻防の心得と頑丈な体、二つの合成特性を重ねた先にある力だ。どんな道も切り開けよう。', reward: { sp: 300, gem: 15 } },
  { id: 'ae2', chain: 'seeker', item: 'icelance', n: 1, q: 450, ch: 6, trait: 'u02', title: '「星喰らいの刃」の氷槍', text: '次の求めは、「星喰らいの刃」を持つ氷槍。必殺の刃と王の首を重ねれば届く。どんな敵も貫く槍となる。', reward: { sp: 350, gem: 18 } },
  { id: 'ae3', chain: 'seeker', item: 'quake', n: 1, q: 550, ch: 7, trait: 'u03', title: '「相克の大釜」の地鳴り槌', text: '地鳴り槌に「相克の大釜」を。大爆炎と大吹雪がひとつの釜で向き合うとき生まれる力だ。岩という岩を砕くだろう。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'ae4', chain: 'seeker', item: 'sandstorm', n: 1, q: 650, ch: 7, trait: 'u04', title: '「天変地異」の砂嵐の瓶', text: '「天変地異」の砂嵐の瓶を見たい。大雷鳴と大竜巻を重ねよ。瓶の中で雷と風が渦巻けば、どんな嵐も読み解ける。', reward: { sp: 450, gem: 25 } },
  { id: 'ae5', chain: 'seeker', item: 'starsteel', n: 1, q: 750, ch: 8, trait: 'u05', title: '「金剛不壊」の星鋼', text: '星鋼に「金剛不壊」。鉄のいばらと城塞を重ねた先の力だ。その鋼なら、塔さえ支えられる。', reward: { sp: 500, gem: 30 } },
  { id: 'ae6', chain: 'seeker', item: 'phoenix', n: 1, q: 850, ch: 8, trait: 'u06', title: '「不死鳥」の羽箒', text: '求道の果てに見たいのは、「不死鳥」を宿した火の鳥の羽箒。不屈の命と聖なる手当てを重ねてほしい。どんな旅も何度だって続けられる。', reward: { sp: 600, gem: 40 } },
  // 手数の研究家コウ(第7〜9章)。appraise・master・lore・seeker に続く第5の特性連鎖で、u10 を使う。
  // u10(無限の手数)は寄り道・周回特性を親に要らない u 系のうち seeker で使われなかった最後の1種で、第6章(ch 5)では2段階の経路が見つからず第7章(ch 6)から付けられる。f17・f19・f25 は第6章から付けられる f 系のうち連鎖で使われていなかった残りで、m_b_2・m_c_2 は第8章(ch 7)から付けられる m_*_2 の残り。章は [6,6,7,7,8,8]、品質は seeker と同じ [400,450,550,650,750,850]。品は既存の連鎖の再利用。
  { id: 'af1', chain: 'tempo', item: 'blizzard', n: 1, q: 400, ch: 6, trait: 'f17', title: '「大竜巻」の吹雪の箱', text: '手数の研究家のコウです。吹雪の箱に「大竜巻」を付けた試料を作ってください。条件は、とどろくと風の心の合成。どんな嵐も手玉に取れるはずです。', reward: { sp: 300, gem: 15 } },
  { id: 'af2', chain: 'tempo', item: 'frostmantle', n: 1, q: 450, ch: 6, trait: 'f19', title: '「不屈の命」の霜の外套', text: '次の試料は「不屈の命」の霜の外套。みなぎるとゆるい癒しで合成できます。吹雪を跳ね返せるか、確かめたいんです。', reward: { sp: 350, gem: 18 } },
  { id: 'af3', chain: 'tempo', item: 'dragonfang', n: 1, q: 550, ch: 7, trait: 'f25', title: '「一点突破」の竜牙杭', text: '仮説では、鋭い先と突き達人を合わせると「一点突破」になります。竜牙杭で実証してください。堅い殻も貫けるはずです。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'af4', chain: 'tempo', item: 'drakestaff', n: 1, q: 650, ch: 7, trait: 'u10', title: '「無限の手数」の竜角の杖', text: '本命の実験です。竜角の杖に「無限の手数」を。段取り上手と狙いすました爆ぜ、どちらも合成特性で、そこからさらに上の特性が生まれます。道具をいくらでも繰り出せるでしょう。', reward: { sp: 450, gem: 25 } },
  { id: 'af5', chain: 'tempo', item: 'meltbomb', n: 1, q: 750, ch: 8, trait: 'm_b_2', title: '「爆ぜの名匠」の灼熱弾', text: '灼熱弾で「爆ぜの名匠」を検証します。とどろくと天をつく、同じ系統の下位と上位の掛け合わせです。どんな標的も砕けるか、記録させてください。', reward: { sp: 500, gem: 30 } },
  { id: 'af6', chain: 'tempo', item: 'phoenix', n: 1, q: 850, ch: 8, trait: 'm_c_2', title: '「癒しの奥義」の羽箒', text: '研究の締めは、「癒しの奥義」の火の鳥の羽箒。いたわると慈しむを掛け合わせてください。どんな疲れも癒やせる、という結論になれば完璧です。', reward: { sp: 600, gem: 40 } },
  // 寄り道の蒐集家シン(第7〜9章)。appraise・master・lore・seeker・tempo に続く第6の特性連鎖で、m_s_2・z02・z03 を軸にする。
  // z 系は4種しかなく6件の連鎖にはならないため、残りの3件は親に寄り道特性を要る u 系(u12・u11・u07)で補う。u13 は周回特性を親に要るため使えない。
  // u07 は第7章では親の x_sap を運ぶ素材がそろわず(寄り道6番の素材は全て tier 7)、第8章から付けられる。章は [6,6,7,7,8,8]、品質は seeker と同じ [400,450,550,650,750,850]。品は既存の連鎖の再利用。
  { id: 'ag1', chain: 'detour', item: 'avalanche', n: 1, q: 400, ch: 6, trait: 'u12', title: '「山崩し」の雪崩筒', text: '寄り道の蒐集家のシンだよ。「山崩し」の雪崩筒って知ってる？ 岩砕きと大熊の腕で生まれるんだ。岩砕きは合成特性、大熊の腕は湯けむりの隠れ里の寄り道でしか付かないよ。', reward: { sp: 300, gem: 15 } },
  { id: 'ag2', chain: 'detour', item: 'snowsteel', n: 1, q: 450, ch: 6, trait: 'u11', title: '「天穿ち」の霜鍛え鋼', text: '次に集めたいのは「天穿ち」の霜鍛え鋼。一点突破と王獣の牙の組み合わせさ。一点突破は合成で作って、王獣の牙は化石の谷の寄り道で探してね。', reward: { sp: 350, gem: 18 } },
  { id: 'ag3', chain: 'detour', item: 'quake', n: 1, q: 550, ch: 7, trait: 'u07', title: '「家族の絆」の地鳴り槌', text: '「家族の絆」の地鳴り槌も棚に並べたいな。固い絆と命の樹液で生まれる。固い絆は合成特性、命の樹液は地底の大樹の寄り道にしかないんだ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'ag4', chain: 'detour', item: 'drakemail', n: 1, q: 650, ch: 7, trait: 'm_s_2', title: '「嵐の歩み」の竜革の鎧', text: '竜革の鎧の「嵐の歩み」、見たことないんだよね。はやて足と稲妻足、同じ系統の弱いのと強いのを合わせると出るらしいよ。', reward: { sp: 450, gem: 25 } },
  { id: 'ag5', chain: 'detour', item: 'nova', n: 1, q: 750, ch: 8, trait: 'z02', title: '「四元の王」の大花火', text: 'いよいよ大物。「四元の王」の星くず大花火だ。相克の大釜と天変地異を合わせた最上位の特性で、火も氷も雷も風も、ひとつの空に咲くんだって。', reward: { sp: 500, gem: 30 } },
  { id: 'ag6', chain: 'detour', item: 'starsteel', n: 1, q: 850, ch: 8, trait: 'z03', title: '「不滅の刃」の星鋼', text: '蒐集の最後を飾るのは、「不滅の刃」の星鋼。星喰らいの刃と金剛不壊を合わせた最上位の特性だ。どんな戦いでも折れない鋼、この目で見せてよ。', reward: { sp: 600, gem: 40 } },
  // 巡りの品の収集家セイ(第8〜9章・2周目以降)。周回限定レシピ6種の品を納める連鎖。cycle = 要る周回数(1 = 2周目以降)
  // 品は tier の順に並べる(癒やし雫2・焼き石4・硝子杖5・氷衣6・花火7・守り環8)。杖・氷衣・守り環は身につけているものは納められないので、予備をひとつ作ることになる
  { id: 'ac1', chain: 'meguri', item: 'cyc_drops', n: 1, q: 350, ch: 7, cycle: 1, title: '巡りの雫の手当て', text: '集めた品を並べる棚に、巡りの癒やし雫を飾りたいんだ。めぐり貝の力を込めた雫は、見ているだけでも心が落ち着く。きれいなものをひとつ頼むよ。', reward: { sp: 300, gem: 15 } },
  { id: 'ac2', chain: 'meguri', item: 'cyc_brick', n: 2, q: 400, ch: 7, cycle: 1, title: '巡り砂の焼き石の土台', text: '棚の土台に、巡り砂の焼き石を使いたいんだ。霧の日にしか採れないめぐり砂で焼いた石なら、棚も長持ちするはず。二つほど頼むよ。', reward: { sp: 350, gem: 18 } },
  { id: 'ac3', chain: 'meguri', item: 'cyc_staff', n: 1, q: 450, ch: 7, cycle: 1, title: '巡りの硝子杖の展示', text: '星降りの夜のめぐり硝子でできた杖は、棚のいちばん目立つ場所に飾るんだ。手持ちの杖とは別に、飾るためのひとつを頼むよ。', reward: { sp: 400, gem: 22, give: [['moondew', 2, 150]] } },
  { id: 'ac4', chain: 'meguri', item: 'cyc_coat', n: 1, q: 550, ch: 8, cycle: 1, title: '巡りの氷衣の仕立て', text: 'めぐりの氷水で仕立てた氷衣は、夏でも冷たいままなんだ。着ているものとは別に、飾るためのひとつを頼むよ。', reward: { sp: 450, gem: 25 } },
  { id: 'ac5', chain: 'meguri', item: 'cyc_firework', n: 1, q: 650, ch: 8, cycle: 1, title: '巡りの花火の彩り', text: 'めぐり火種の花火は、風に吹かれても消えない火を上げるんだ。棚の前でひとつ打ち上げれば、集めた品もいっそう輝くだろう。', reward: { sp: 500, gem: 30 } },
  { id: 'ac6', chain: 'meguri', item: 'cyc_charm', n: 1, q: 750, ch: 8, cycle: 1, title: '巡りの守り環の宝', text: '蒐集の締めくくりだ。めぐり星屑の守り環がひとつあれば、巡りの品の棚もようやく完成さ。身につけているものとは別に、飾るためのひとつを頼むよ。', reward: { sp: 600, gem: 40 } },
];
export const requestById = id => REQUESTS.find(r => r.id === id);
const requestsDone = s => s.requests?.done || {};
const chainOf = r => REQUESTS.filter(x => x.chain === r.chain);
const prevOf = r => chainOf(r)[chainOf(r).indexOf(r) - 1];
/** 依頼の状態: done(終えた) / open(受けられる) / wait(前の依頼が残っている) / locked(章が足りない) / cycle(周回数が足りない) */
export function requestState(s, r) {
  const done = requestsDone(s);
  if (done[r.id]) return 'done';
  if ((r.cycle || 0) > (s.ngp || 0)) return 'cycle';
  if (s.chapter < r.ch) return 'locked';
  const prev = prevOf(r);
  if (prev && !done[prev.id]) return 'wait';
  return 'open';
}
/** いま受けられる(納品できる)依頼 */
export const availableRequests = s => REQUESTS.filter(r => requestState(s, r) === 'open');
/** 納品に使える品: 指定の品で品質が足り、使っている・お気に入りでないもの。trait 付きの依頼は、その特性を持つ品だけ(基本の特性は上の段階でもよい) */
export const deliverable = (s, r) => s.inv.filter(i => i.id === r.item && i.q >= r.q && !isKept(s, i) && (!r.trait || meets(i.traits || [], r.trait))).sort((a, b) => a.q - b.q);
export const deliverableCount = (s, r) => deliverable(s, r).length;
export const canDeliver = (s, r) => requestState(s, r) === 'open' && deliverableCount(s, r) >= r.n;
/** 品を納めて報酬を受け取る。品質の低いものから消費する。戻り値は納めた依頼・報酬・次に出た依頼 */
export function deliver(s, id) {
  const r = requestById(id);
  if (!r) return { ok: false, why: 'そんな依頼はない' };
  if (requestState(s, r) !== 'open') return { ok: false, why: 'まだ受けられない依頼' };
  const use = deliverable(s, r);
  if (use.length < r.n) return { ok: false, why: `「${nameOf(r.item)}」が足りない(品質 ${r.q} 以上${r.trait ? `・特性「${TRAITS[r.trait].name}」付き` : ''}が ${r.n - use.length} 個要る)` };
  const take = new Set(use.slice(0, r.n).map(i => i.uid));
  s.inv = s.inv.filter(i => !take.has(i.uid));
  // 相場: その品の分類の倍率を SP・ジェムの報酬に掛ける(レシピ・素材のお礼は対象外)
  const rate = marketRate(s, marketCatOf(r.item));
  const rw = r.reward;
  s.sp += Math.round((rw.sp || 0) * rate); s.gem += Math.round((rw.gem || 0) * rate);
  let recipe = null;
  if (rw.recipe && !s.recipes.includes(rw.recipe)) { s.recipes.push(rw.recipe); recipe = rw.recipe; }
  const given = [];
  for (const [gid, n, q] of rw.give || []) for (let i = 0; i < n; i++) { const it = { uid: s.uid++, id: gid, q, traits: [] }; s.inv.push(it); given.push(it); }
  if (given.length) note(s, given);
  s.requests ||= { done: {} }; s.requests.done ||= {};
  s.requests.done[r.id] = true;
  s.feats ||= {}; s.feats.deliver = (s.feats.deliver || 0) + 1;
  recordMarket(s, marketCatOf(r.item));
  const next = chainOf(r)[chainOf(r).indexOf(r) + 1] || null;
  return { ok: true, req: r, reward: { sp: Math.round((rw.sp || 0) * rate), gem: Math.round((rw.gem || 0) * rate), recipe, given, rate }, next: next && requestState(s, next) === 'open' ? next : null };
}

// ---- 繰り返し依頼: 相場が高い(旬の)分類の品を納める頼み。章と周回数から決定的に作る ----
// 固定の依頼とは別で、納めるたびにまた受けられる。連鎖の進行はない
/** その章で相場が旬の分類(MARKET_PRIME の旬がその章を含むもの)。第1章は旬の分類がない */
export const primeCatsOf = ch => MARKET_CATS.filter(c => { const [lo, hi] = MARKET_PRIME[c]; return lo <= ch && ch <= hi; });
/** 繰り返し依頼の候補: その章までに心得で覚えられるレシピか、はじめから覚えているもの。
    固定依頼と同じ制約(key / explore は出さない)。旬の分類の品に限る */
export const repeatPool = s => {
  const prime = primeCatsOf(s.chapter);
  if (!prime.length) return [];
  return Object.keys(RECIPES).filter(id => {
    const rec = RECIPES[id];
    if (!rec || ['key', 'explore'].includes(rec.kind)) return false;
    if (rec.tier > s.chapter) return false;
    if ((rec.cycle || 0) > (s.ngp || 0)) return false;
    if (!START.recipes.includes(id) && !SKILLS.some(k => k.id === 'r_' + id)) return false;
    return prime.includes(marketCatOf(id));
  }).sort();
};
/** その章の繰り返し依頼(3件)。章・周回数・スロット番号から決定的に選ぶ(乱数なし)。
    候補を id 順に並べ、章と周回数で決まる開始位置から、3分の1ずつずらして取る */
export function repeatRequests(s) {
  const pool = repeatPool(s);
  const ch = s.chapter, ngp = s.ngp || 0, n = Math.min(3, pool.length);
  if (!n) return [];
  const step = pool.length >= 3 ? Math.max(1, Math.floor(pool.length / 3)) : 1;
  const start = (ch * 7 + ngp * 13) % pool.length;
  const frac = [0.3, 0.5, 0.7];
  const out = [];
  for (let slot = 0; slot < n; slot++) {
    const id = pool[(start + slot * step) % pool.length];
    const rec = RECIPES[id], cat = marketCatOf(id);
    const q = Math.max(10, Math.min(CAPS[ch], Math.round(CAPS[ch] * frac[(ch + slot) % 3] / 10) * 10));
    const tier = rec.tier;
    out.push({
      id: `rp${ch}c${ngp}s${slot}`, repeat: true, chain: 'repeat', giver: '村の人たち', item: id,
      n: 1 + ((ch + ngp + slot * 2) % 3), q, ch,
      title: `${nameOf(id)}の納品`,
      text: `いま旬の${CATS[cat]}の品を求めている人がいる。「${nameOf(id)}」を品質${q}以上で納めてほしい。`,
      reward: { sp: 20 + tier * 20, gem: tier < 2 ? 0 : tier < 4 ? 1 : tier < 6 ? 2 : 3 },
    });
  }
  return out;
}
/** 繰り返し依頼を納める。何度でも受けられる。報酬は SP とジェムだけで、相場の倍率を掛ける。
    納めるたびに飽和を数えるので、同じ分類を繰り返し納めると相場が下がって報酬も減る */
export function deliverRepeat(s, id) {
  const r = repeatRequests(s).find(x => x.id === id);
  if (!r) return { ok: false, why: 'そんな依頼はない' };
  const use = deliverable(s, r);
  if (use.length < r.n) return { ok: false, why: `「${nameOf(r.item)}」が足りない(品質 ${r.q} 以上が ${r.n - use.length} 個要る)` };
  const take = new Set(use.slice(0, r.n).map(i => i.uid));
  s.inv = s.inv.filter(i => !take.has(i.uid));
  const rate = marketRate(s, marketCatOf(r.item));
  const sp = Math.round(r.reward.sp * rate), gem = Math.round(r.reward.gem * rate);
  s.sp += sp; s.gem += gem;
  s.feats ||= {}; s.feats.deliver = (s.feats.deliver || 0) + 1;
  recordMarket(s, marketCatOf(r.item));
  return { ok: true, req: r, reward: { sp, gem, rate } };
}

// ---- ジェム: 還元は相場で少し増える。複製のコストは相場では変わらない ----
/** 相場を掛ける前の還元額 */
export const gemBaseValue = it => Math.floor(it.q / 50) + (RECIPES[it.id]?.tier ?? MATERIALS[it.id]?.tier ?? 0) + 1;
/** ジェムに還したときの額。セーブを渡さないと相場なしの額になる */
export const gemValue = (it, s) => s ? Math.max(1, Math.floor(gemBaseValue(it) * gemRate(s, it))) : gemBaseValue(it);
export const dupCost = it => gemBaseValue(it) * 4 + 6;
export function reduce(s, uid) {
  const it = find(s, uid);
  if (!bonuses(s).dup || !it || isKept(s, it) || ['key', 'explore'].includes(kindOf(it.id))) return false;
  s.gem += gemValue(it, s); s.inv = s.inv.filter(i => i !== it);
  recordMarket(s, marketCatOf(it.id));
  return true;
}
export function duplicate(s, uid) {
  const it = find(s, uid);
  if (!bonuses(s).dup || !it || ['key', 'explore'].includes(kindOf(it.id)) || s.gem < dupCost(it)) return false;
  s.gem -= dupCost(it); s.inv.push({ ...JSON.parse(JSON.stringify(it)), uid: s.uid++ });
  s.feats ||= {}; s.feats.dup = (s.feats.dup || 0) + 1;
  return true;
}

// ---- 天気: 地図に入るたびに変わり、採取に効く ----
/** 晴れ6:雨2:霧1.2:星降り0.8 */
export function rollWeather(rnd = Math.random) {
  const r = rnd();
  return r < 0.6 ? 'sun' : r < 0.8 ? 'rain' : r < 0.92 ? 'fog' : 'stars';
}
export const WEATHER_NAME = { sun: '晴れ', rain: '雨', fog: '霧', stars: '星降り' };
export const weatherName = w => WEATHER_NAME[w] || '晴れ';

// ---- 相場: 分類ごとの倍率。章の地合い×天候×納品の飽和から決定的に計算する(乱数なし) ----
// 店も通貨もないため、相場は「依頼の報酬」と「ジェム還元」に掛ける倍率として表す。図鑑のごほうび・心得の価格・複製のコストは固定のまま
/** 相場の単位は採取の12分類 */
export const MARKET_CATS = ['water', 'plant', 'nut', 'wood', 'stone', 'ore', 'fiber', 'powder', 'fish', 'bug', 'gem', 'part'];
/** 分類ごとの旬の章(両端を含む)。第1章から旬が始まるため、第1章のうちは地合いの変動がない */
export const MARKET_PRIME = { water: [1, 3], plant: [1, 3], nut: [2, 4], wood: [2, 4], stone: [3, 5], fiber: [3, 5], powder: [4, 6], fish: [4, 6], bug: [5, 7], ore: [6, 8], part: [6, 8], gem: [7, 8] };
/** 天候による相場の動き(雨は水ものが高く火種が安い、霧は珍しい品が高い) */
const MARKET_WEATHER = { rain: { water: 1.3, fish: 1.3, powder: 0.8 }, fog: { gem: 1.3, part: 1.3 }, stars: {}, sun: {} };
/** 品の相場を見る分類。素材・中間素材は自分の分類、分類を持たない品(道具など)は環で最初に要る採取の分類で見る。どれもなければ null(相場なし) */
export function marketCatOf(id) {
  const hit = catsOf(id).find(c => MARKET_CATS.includes(c));
  if (hit) return hit;
  const rec = RECIPES[id];
  if (rec) for (const g of rec.rings) {
    if (MARKET_CATS.includes(g.need)) return g.need;
    const via = catsOf(g.need).find(c => MARKET_CATS.includes(c));
    if (via) return via;
  }
  return null;
}
/** この章でその分類を納め・還した回数。章が進むと数え直す */
export function marketCounts(s) {
  const m = s.market;
  if (!m || m.ch !== s.chapter) return {};
  return m.counts || {};
}
/** 納品・還元の飽和: 同じ章で同じ分類を納め・還すたびに-5%(下限×0.85) */
export const marketSaturation = (s, cat) => Math.max(0.85, 1 - 0.05 * (marketCounts(s)[cat] || 0));
function recordMarket(s, cat) {
  if (!cat) return;
  s.market ||= { ch: s.chapter, counts: {} };
  if (s.market.ch !== s.chapter) { s.market.ch = s.chapter; s.market.counts = {}; }
  s.market.counts[cat] = (s.market.counts[cat] || 0) + 1;
}
/** 分類の相場倍率(0.7〜1.5)。weather を渡すと、その天気での倍率になる。周回を重ねると基準が少しずつ上がる(+5%/周回、上限+20%) */
export function marketRate(s, cat, weather = s.weather || 'sun') {
  if (!MARKET_CATS.includes(cat)) return 1;
  const [lo, hi] = MARKET_PRIME[cat];
  const ground = s.chapter < lo ? 1 : s.chapter <= hi ? 1.2 : 0.9;
  const w = (MARKET_WEATHER[weather] || {})[cat] || 1;
  const cyc = 1 + Math.min(0.2, 0.05 * (s.ngp || 0));
  return Math.round(Math.min(1.5, Math.max(0.7, ground * w * marketSaturation(s, cat) * cyc)) * 100) / 100;
}
/** ジェム還元の倍率。相場の動きを半分に弱め、0.8〜1.2に収める。星降りの夜に特性付きの品を還すと、さらに1.3倍(上限1.3) */
export function gemRate(s, it) {
  const cat = marketCatOf(it.id);
  let r = 1 + ((cat ? marketRate(s, cat) : 1) - 1) * 0.5;
  if ((s.weather || 'sun') === 'stars' && (it.traits || []).length) r *= 1.3;
  return Math.round(Math.min(1.3, Math.max(0.8, r)) * 100) / 100;
}
/** 相場が上がっている・下がっている理由を1行で */
export function marketReason(s, cat) {
  const [lo, hi] = MARKET_PRIME[cat];
  const bits = [];
  if (s.chapter >= lo && s.chapter <= hi) bits.push('旬の章');
  else if (s.chapter > hi) bits.push('旬を過ぎた');
  const w = s.weather || 'sun';
  if (w === 'rain' && (cat === 'water' || cat === 'fish')) bits.push('雨のため需要が高い');
  if (w === 'rain' && cat === 'powder') bits.push('雨のため需要が低い');
  if (w === 'fog' && (cat === 'gem' || cat === 'part')) bits.push('霧のため珍しい品の需要が高い');
  const n = marketCounts(s)[cat] || 0;
  if (n) bits.push(`この章で${n}回納め・還した`);
  if (s.ngp) bits.push('周回で少し高い');
  return bits.join('・') || 'ふつうの相場';
}

// ---- よろず屋: 買うだけの店。売る側はない ----
// 品揃えは章・周回・天気からその場で決まるため、セーブへの追加項目はない(在庫は無制限)
/** 基準価格: (tier + 1) × 10 + floor(品質 / 10)。tier は採取素材・中間素材のどちらからも取る */
export function shopBasePrice(id, q) {
  const tier = MATERIALS[id]?.tier ?? RECIPES[id]?.tier;
  return (tier + 1) * 10 + Math.floor(q / 10);
}
/** 店に並ぶ品の品質: 章の上限と、tier に応じた目安の小さい方 */
export const shopQuality = (s, tier) => Math.min(CAPS[s.chapter], 30 + 40 * tier);
/** 買値: 基準価格 × 相場 × 値引き(心得「値切り上手」1段につき10%引き)。中間素材は手間賃で2倍。相場のない品は倍率 1.0 */
export function shopPrice(s, id, q) {
  const cat = marketCatOf(id);
  const disc = 1 - (bonuses(s).shop || 0);
  const mid = RECIPES[id]?.kind === 'material' ? 2 : 1;
  return Math.max(1, Math.round(shopBasePrice(id, q) * (cat ? marketRate(s, cat) : 1) * disc * mid));
}
/** 品揃え: その章までに採れる素材のうち、敵の専用素材を除いたものに、その章までに作れる中間素材を足したもの。
    周回限定の「めぐり」素材は2周目以降だけ並ぶ(天候条件は問わない)。ひらめき品・周回限定レシピの中間素材は並ばない。
    看板3品の必須の中間素材(砂金の延べ・琥珀油・磨き硝子)は第5章までは並ばず、第6章から並ぶ(陽鏡の連鎖を守るため。作り終えた品の分は並ぶ)。
    tier 順・id 順。決定的(乱数なし) */
export function shopStock(s) {
  const cyc = (s.ngp || 0) >= 1;
  const protect = s.chapter < 5 ? new Set(chainMidsNeeded(s)) : new Set();
  const mats = Object.entries(MATERIALS)
    .filter(([, m]) => m.tier <= s.chapter && m.source !== 'rare' && m.source !== 'hidden' && m.source !== 'secret' && !(m.hard && s.chapter <= m.tier) && (m.source !== 'cycle' || cyc))
    .map(([id, m]) => ({ id, tier: m.tier, mid: false }));
  const mids = Object.entries(RECIPES)
    .filter(([id, r]) => r.kind === 'material' && !r.spark && !r.unlock && !r.cycle && r.tier <= s.chapter && !protect.has(id))
    .map(([id, r]) => ({ id, tier: r.tier, mid: true }));
  return [...mats, ...mids]
    .sort((a, b) => a.tier - b.tier || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(({ id, tier, mid }) => { const q = shopQuality(s, tier); return { id, q, price: shopPrice(s, id, q), mid }; });
}

/** 品を1個買う。品揃えにない品・SP不足なら失敗し、なにも変わらない */
export function buyFromShop(s, id) {
  const entry = shopStock(s).find(x => x.id === id);
  if (!entry) return { ok: false, why: '店にない品' };
  if (s.sp < entry.price) return { ok: false, why: 'SPが足りない' };
  s.sp -= entry.price;
  const item = { uid: s.uid++, id, q: entry.q, traits: [] };
  s.inv.push(item);
  s.feats ||= {}; s.feats.shop = (s.feats.shop || 0) + 1;
  note(s, [item]);
  return { ok: true, item, price: entry.price };
}

// ---- 採取 ----
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
/** 素材ごとに付きうる特性は4つに決まっている(同じ素材を集めれば、同じ特性を重ねられる) */
export function traitCands(id) {
  const m = MATERIALS[id];
  const tier = m.tier, pool = TRAIT_POOLS[Math.max(0, Math.min(tier, TRAIT_POOLS.length - 1))];
  if (m.source === 'cycle') {
    // 周回限定の特性を二つと、その地方の特性を二つ(周回限定の素材にしか付かない)
    const c = [CYCLE_TRAITS[tier % CYCLE_TRAITS.length], CYCLE_TRAITS[(tier + 2) % CYCLE_TRAITS.length]];
    return [...c, pool[(tier * 4 + 2) % pool.length], pool[(tier * 4 + 3) % pool.length]];
  }
  // 秘境の素材は、その秘境の特性が二つと、章の特性が二つ
  if (m.source === 'secret') return [...SECRET_TRAITS[m.secret], pool[tier % pool.length], pool[(tier + 3) % pool.length]];
  // 周回限定・隠し採取ポイントの素材は数えない(後から足される敵の専用素材の候補がずれないように)。
  // 隠し素材自身は、数えない側の末尾に続く番号で特性を決める
  const base = Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier && MATERIALS[k].source !== 'cycle' && MATERIALS[k].source !== 'hidden' && MATERIALS[k].source !== 'secret');
  let i = base.indexOf(id);
  if (i < 0) i = base.length + Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === tier && MATERIALS[k].source === 'hidden').indexOf(id);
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

/** 秘境の品は、決まった品質に届いているものだけが働く */
export const hasGood = (s, id) => s.inv.some(i => i.id === id && i.q >= RECIPES[id].need);
/** 入口や岩を調べて、作り方を思いつく。戻り値 = 新しく覚えたか */
export function inspire(s, ...ids) { const got = ids.filter(id => !s.recipes.includes(id)); s.recipes.push(...got); return got.length > 0; }

/** spot = 天井から光の差す採取点(洞穴の奥)。ふつうの道具でも掘れる */
export function gather(s, areaId, type, useTool, rnd = Math.random, spot = false) {
  const area = AREAS[areaId], toolName = TOOL_FOR[type];
  const tool = useTool && s.tools[toolName] ? find(s, s.tools[toolName]) : null;
  const ts = tool ? toolStats(tool) : {};
  // 硬い素材(MATERIALS の hard)は、段が足りる道具を持つときだけ採れる
  const hardHere = [...new Set(area.nodes[type][toolName])].filter(id => MATERIALS[id].hard);
  const can = id => !MATERIALS[id].hard || !!(tool && RECIPES[tool.id].tier >= MATERIALS[id].hard.tier);
  const table = area.nodes[type][tool ? toolName : 'none'];
  const b = bonuses(s), p = heroStats(s).p, w = s.weather || 'sun';
  // 2周目以降は、その地方の「めぐり」の素材が採れることがある。天気が合うものだけ
  const cyc = (s.ngp || 0) >= 1 ? (area.nodes[type].cycle || []).filter(id => { const need = MATERIALS[id].weather; return !need || need === w; }) : [];
  // 寄り道の奥の地図の隠し採取ポイント: 条件(天気・章・探索道具の所持)がそろった日にだけ現れる
  const hid = (area.nodes[type].hidden || []).filter(id => hiddenOpen(s, id));
  // 灯りのない洞穴の鉱脈は硬い。深淵の道具がないと、ほとんど何も採れない(光の差す所だけは別)
  const deepTool = !!(tool && RECIPES[tool.id].deep);
  if (area.deep && !deepTool && !(spot && tool)) {
    const out = [];
    if (rnd() < 0.25) { const it = { uid: s.uid++, id: 'pebble', q: 20 + Math.floor(rnd() * 20), traits: [] }; s.inv.push(it); out.push(it); }
    out.hard = true; out.ideas = note(s, out);
    if (inspire(s, 'deepsickle', 'deeppick', 'deepnet')) out.ideas.push('deepsickle', 'deeppick', 'deepnet');
    return out;
  }
  // 雨は水場で多く採れて品質が上がり、霧は珍しい素材が出やすく、星降りは特性が付きやすい
  // 道具の型: 大漁は数、厳選は品質、珍品狙い・特性狙いは出やすさ、天気読みは晴れでない日に強い
  const kind = tool ? RECIPES[tool.id].gtype : null, sky = kind === 'weather' && w !== 'sun';
  const count = area.deep && !deepTool ? 2 : Math.max(1, 2 + b.gn + (tool ? 1 + (ts.gn || 0) : 0) + (w === 'rain' && type === 'water' ? 1 : 0) + (kind === 'haul' ? 2 : kind === 'select' ? -1 : 0) + (sky ? 1 : 0));
  const qMul = kind === 'haul' ? 0.9 : kind === 'select' ? 1.25 : sky ? 1.15 : 1;
  const rare = ((ts.rare || 0) + (p.rare || 0) + (w === 'fog' ? 15 : 0) + (kind === 'hunter' ? 25 : 0)) / 100;
  const out = [];
  for (let i = 0; i < count; i++) {
    const [lo, hi] = area.q;
    const up = 1 + b.gq + (ts.gq || 0) / 100 + (p.gq || 0) / 100 + (w === 'rain' && type === 'water' ? 0.1 : 0) + (w === 'stars' ? 0.05 : 0);
    const q = Math.min(999, Math.max(1, Math.round((lo + rnd() * (hi - lo)) * up * qMul)));
    // 珍しい素材 = 道具の表の前半(地方の全部)から。2周目以降は、ときどき「めぐり」の素材が出る。隠しポイントが開いていれば、そちらが先に出る
    const list = tool && rnd() < rare ? [...new Set(table)] : table;
    const id = hid.length && rnd() < 0.12 ? pick(hid, rnd) : cyc.length && rnd() < 0.12 ? pick(cyc, rnd) : pick(list, rnd);
    if (!can(id)) continue; // 掘り出せなかった分は、手に入らない
    const it = { uid: s.uid++, id, q, traits: rollTraits(area.tier, rnd, ((ts.trait || 0) + (p.trait || 0)) / 100 + (w === 'stars' ? 0.5 : 0) + (kind === 'seeker' ? 0.8 : 0), area.sideNo ?? null, id) };
    s.inv.push(it); out.push(it);
  }
  // 足りる道具なら、ほかの素材と同じように混ざって採れる。足りないなら、あることを知らせて道具を思いつく
  for (const h of hardHere) {
    if (can(h)) continue;
    const m = MATERIALS[h].hard, idea = inspire(s, m.idea);
    if (idea || !s.seen[h]) { out.blocked = `${m.seen}。${m.need}が要る`; out.blockedIdea = idea ? m.idea : null; }
  }
  // 功績の数え: 採った素材の個数
  s.feats ||= {}; s.feats.gather = (s.feats.gather || 0) + out.length;
  out.ideas = note(s, out);
  if (out.blockedIdea) out.ideas.push(out.blockedIdea);
  return out;
}

// ---- 宝箱: 地図ごとの行き止まりにあり、一度だけ開く ----
export function openChest(s, key, areaId, rnd = Math.random) {
  if (s.chests[key]) return null;
  s.chests[key] = true;
  const area = AREAS[areaId];
  // 1周目の宝箱から「めぐり」の素材は出ない。隠し採取ポイントの素材は宝箱からは出ない
  // 洞穴の手前の宝箱は、章末の地方の素材(深淵の素材は奥の箱だけ)
  const pool = area.chestTier != null ? Object.keys(MATERIALS).filter(k => MATERIALS[k].tier === area.chestTier && !MATERIALS[k].source) : Object.values(area.nodes).flatMap(t => Object.values(t).flat());
  const all = [...new Set(pool)].filter(id => !MATERIALS[id].hard && MATERIALS[id].source !== 'hidden' && ((s.ngp || 0) >= 1 || MATERIALS[id].source !== 'cycle'));
  const special = all.filter(id => MATERIALS[id].source);
  const out = [];
  for (let i = 0; i < 3; i++) {
    const id = pick(i < 2 && special.length ? special : all, rnd), it = { uid: s.uid++, id, q: Math.min(999, Math.round(area.q[1] * (1.05 + rnd() * 0.15))), traits: rollTraits(area.tier, rnd, 2, area.sideNo ?? null, id) };
    s.inv.push(it); out.push(it);
  }
  out.ideas = note(s, out);
  return out;
}

// ---- 寄り道の主の初回勝利の報酬 ----
export const ELITE_FIRST_SP = 100;
export const ELITE_FIRST_GEM = 5;

// ---- 寄り道の主の再戦: 勝つほど段階が上がり、報酬も増える(上限付き) ----
// 段階はこれまでの勝利回数で決まる(初回勝利は段階0で、初回報酬だけが出る)。
// 段階1(再戦1〜2回目): SP・ジェムの小額ボーナス / 段階2(再戦3〜4回目): さらに落とし物+1
// 段階3(再戦5回目以降): さらに専用素材+1。これ以上は増えない(頭打ち)。
// SP の上限は 60/勝で、心得の総額 12,231 SP に対して繰り返し取得しても際限なく増えすぎない。
export const ELITE_TIER_NAMES = ['初回', '手練れ', '歴戦', '極み'];
export const ELITE_TIER_BONUS = [
  { sp: 0, gem: 0, drops: 0, rare: 0 },
  { sp: 20, gem: 1, drops: 0, rare: 0 },
  { sp: 40, gem: 2, drops: 1, rare: 0 },
  { sp: 60, gem: 3, drops: 1, rare: 1 },
];
/** これまでの勝利回数から再戦の段階(0〜3)を返す。5回目以降は段階3で頭打ち */
export const eliteTierOf = wins => wins <= 0 ? 0 : wins <= 2 ? 1 : wins <= 4 ? 2 : 3;
export const eliteTierName = wins => ELITE_TIER_NAMES[eliteTierOf(wins)];
/** 目標タブに載せる説明(ui.js の「寄り道の主」の段に使う) */
export const ELITE_TIER_TEXT = '寄り道の地方の主は何度でも戦える。初めて勝つと、SP+100・ジェム+5と、その主だけの落とし物がもう1個もらえる。再戦するたびに少し強くなり、勝つほど報酬も増える。再戦1〜2回目はSP+20・ジェム+1、再戦3〜4回目はさらにSP+40・ジェム+2と落とし物+1、再戦5回目以降はSP+60・ジェム+3と落とし物+1・専用素材+1になるが、それ以上は増えない。';

// ---- 戦闘のあと ----
export function victory(s, ids, rnd = Math.random) {
  let exp = 0; const drops = [], eliteFirst = [], eliteRematch = [];
  const p = heroStats(s).p;
  // 功績の数え: 戦闘の勝利は1戦で1回。敵ごとの討伐回数も数える(図鑑の敵の一覧に表示する)
  s.feats ||= {}; s.feats.wins = (s.feats.wins || 0) + 1;
  s.foeWins ||= {};
  for (const id of ids) {
    const e = ENEMIES[id];
    s.foeWins[id] = (s.foeWins[id] || 0) + 1;
    exp += Math.round(e.hp / 9) + 3;
    const n = e.boss ? 3 : e.elite ? 2 : (rnd() < 0.7 + (p.dropUp || 0) / 100 ? 1 : 0) + (rnd() < (p.dropUp || 0) / 100 ? 1 : 0);
    const [lo, hi] = AREAS[`r${e.tier}m0`].q;
    for (let i = 0; i < n; i++) {
      const id = pick(e.drops, rnd), it = { uid: s.uid++, id, q: Math.min(999, Math.round(lo + (hi - lo) * (e.boss ? 1.4 : rnd()))), traits: rollTraits(e.tier, rnd, 0, e.elite ? e.side : null, id) };
      s.inv.push(it); drops.push(it);
    }
    // その敵だけの落とし物
    if (e.boss || e.elite || rnd() < 0.3 + (p.dropUp || 0) / 200) {
      const it = { uid: s.uid++, id: e.rare, q: Math.min(999, Math.round(lo + (hi - lo) * (0.7 + rnd() * 0.6))), traits: rollTraits(e.tier, rnd, 1, e.elite ? e.side : null, e.rare) };
      s.inv.push(it); drops.push(it);
    }
    // 寄り道の主の初回勝利: SP・ジェムと、その主だけの落とし物をもう1個。再戦では出ない
    s.eliteFirst ||= {};
    if (e.elite && !s.eliteFirst[id]) {
      s.eliteFirst[id] = true;
      s.sp += ELITE_FIRST_SP; s.gem += ELITE_FIRST_GEM;
      const it = { uid: s.uid++, id: e.rare, q: Math.min(999, Math.round(lo + (hi - lo) * (0.7 + rnd() * 0.6))), traits: rollTraits(e.tier, rnd, 1, e.side, e.rare) };
      s.inv.push(it); drops.push(it);
      eliteFirst.push({ id, name: e.name, sp: ELITE_FIRST_SP, gem: ELITE_FIRST_GEM, item: it });
    }
    // 寄り道の主の再戦: 勝った回数で段階が上がり、報酬が増える(段階3で頭打ち)。
    // 段階はこの勝利の「前」の勝利回数で決め、勝ったあとに数える
    if (e.elite) {
      s.eliteWins ||= {};
      const wins = s.eliteWins[id] || 0, tier = eliteTierOf(wins), b = ELITE_TIER_BONUS[tier];
      if (tier > 0) {
        s.sp += b.sp; s.gem += b.gem;
        for (let i = 0; i < b.drops; i++) {
          const did = pick(e.drops, rnd), it = { uid: s.uid++, id: did, q: Math.min(999, Math.round(lo + (hi - lo) * rnd())), traits: rollTraits(e.tier, rnd, 0, e.side, did) };
          s.inv.push(it); drops.push(it);
        }
        let extraRare = null;
        if (b.rare) {
          extraRare = { uid: s.uid++, id: e.rare, q: Math.min(999, Math.round(lo + (hi - lo) * (0.7 + rnd() * 0.6))), traits: rollTraits(e.tier, rnd, 1, e.side, e.rare) };
          s.inv.push(extraRare); drops.push(extraRare);
        }
        eliteRematch.push({ id, name: e.name, wins: wins + 1, tier, tierName: ELITE_TIER_NAMES[tier], sp: b.sp, gem: b.gem, extraDrops: b.drops, extraRare: !!extraRare });
      }
      s.eliteWins[id] = wins + 1;
    }
  }
  s.exp += Math.round(exp * (1 + (p.expUp || 0) / 100));
  let ups = 0;
  while (s.exp >= s.lv * 30) { s.exp -= s.lv * 30; s.lv++; ups++; }
  if (ups) s.hp = heroStats(s).maxhp;
  // 章の主を倒したら次の章へ。品質上限の心得が現れる(SP で取る)
  let advanced = null;
  // すでに倒した主との再戦は、勝つたびに数えて強くする(章は進まない)
  for (const id of ids) if (ENEMIES[id]?.boss && s.cleared[id]) { s.rematch ||= {}; s.rematch[id] = (s.rematch[id] || 0) + 1; }
  // 主はどの順で倒してもよい。倒した数だけ、品質上限の心得が現れる
  const idx = CHAPTERS.findIndex(c => ids.includes(c.boss) && !s.cleared[c.boss]);
  if (idx >= 0) {
    s.cleared[CHAPTERS[idx].boss] = true;
    s.sp += 30 + 15 * idx;
    if (idx === CHAPTERS.length - 1) { s.won = true; advanced = { end: true }; }
    else {
      s.chapter = Math.min(CHAPTERS.length - 1, s.chapter + 1);
      const next = CHAPTERS[goalChapter(s)].key;
      if (gateKind(next) === 'craft' && !s.recipes.includes(next)) s.recipes.push(next);
      advanced = { chapter: s.chapter, boss: idx, cap: CAPS[s.chapter], recipe: s.recipes.includes(next) ? next : null, learned: unlock(s) };
    }
  }
  // 勝利に参加した仲間との絆が深まる(種類ごと。同じ種類が二人いても1戦で+1)。敗北・逃走では増えない
  const bondUps = [];
  s.bond ||= {};
  for (const id of [...new Set(s.party.filter(Boolean).map(uid => find(s, uid)?.id).filter(Boolean))]) {
    const before = bondLevel(s, id);
    s.bond[id] = (s.bond[id] || 0) + 1;
    const after = bondLevel(s, id);
    if (after > before) bondUps.push({ id, name: nameOf(id), level: after });
  }
  const ideas = note(s, drops);
  return { exp, drops, ups, advanced, ideas, bondUps, eliteFirst, eliteRematch };
}

export const rest = s => { s.hp = heroStats(s).maxhp; };

// ---- ニューゲーム＋: 結末のあと、図鑑の知識だけを持ち越してもう一周 ----
/** いま何周目か(初回は1周目) */
export const cycleLabel = s => `${(s.ngp || 0) + 1}周目`;
/** 周回のごほうび SP: 100 × 新しい周回数(初回は 30 + 100 = 130 から始まる) */
export const cycleBonusSp = ngp => 100 * ngp;
/** 新しい周回を始める。図鑑の記録・見た特性・見た敵・最高品質・ごほうびの受け取り済み・お気に入りだけ引き継ぐ。
    絆は引き継がない(newGame() で空になる)。仲間自体が初期化されるので、周回ごとに育て直す。
    寄り道の主の勝利回数(eliteWins)・初回報酬(eliteFirst)・敵の討伐回数(foeWins)・討伐の報奨の受け取り(foeBounty)・章の主の再戦回数(rematch)も引き継がず、
    新しい周回ではまた初回から数え直す(再戦の段階も初回に戻る)。功績の受け取り済み(featClaim)だけ、図鑑のごほうびと同じく引き継ぐ(回数の数えは数え直す)。 */
export function startCycle(s) {
  const next = newGame();
  next.ngp = (s.ngp || 0) + 1;
  next.seen = { ...s.seen };
  next.traitSeen = { ...s.traitSeen };
  next.foeSeen = { ...(s.foeSeen || {}) };
  next.made = { ...s.made };
  next.codexClaim = { ...s.codexClaim };
  next.featClaim = { ...s.featClaim };
  next.fav = { ...s.fav };
  next.favR = { ...s.favR };
  next.sp = 30 + cycleBonusSp(next.ngp);
  return next;
}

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
      out.ngp ||= 0;
      out.feats ||= {}; out.featClaim ||= {}; out.foeWins ||= {}; out.foeBounty ||= {};
      out.market ||= { ch: out.chapter, counts: {} };
      out.party ||= [null, null]; out.parts ||= {}; out.opened ||= {}; out.fav ||= {}; out.favR ||= {}; out.rematch ||= {}; out.bond ||= {}; out.eliteFirst ||= {}; out.eliteWins ||= {}; out.codexClaim ||= {}; out.requests ||= { done: {} }; out.requests.done ||= {}; out.weather ||= 'sun'; out.weatherArea ||= ''; out.foeSeen ||= {};
      if (!out.traitSeen) { out.traitSeen = {}; for (const it of out.inv) for (const t of it.traits) out.traitSeen[t] = true; }
      if (!out.seen) { out.seen = {}; for (const it of out.inv) out.seen[it.id] = true; for (const id of Object.keys(out.made || {})) out.seen[id] = true; spark(out); }
      // ジェム複製の心得は廃止(複製釜を地図で見つける形にした)。使った SP は返す
      if (out.skills.includes('dup')) { out.skills = out.skills.filter(k => k !== 'dup'); out.sp += 60; }
      // 障害物ができる前に行った寄り道は、開いたままにする
      if (s.v < 3) for (const [id, a] of Object.entries(AREAS)) if (a.barrier && a.exits.some(e => e.to.startsWith('s') && out.visited?.[e.to])) out.opened[id] = true;
      // 仕掛けの記録がない古い記録: もう開いている関門は、開く場面を出さない
      out.gates ||= {}; out.gateProg ||= {};
      if (!out.gateShown) out.gateShown = Object.fromEntries(Object.entries(openGates(out)).filter(([k, v]) => v && !k.startsWith('o:')));
      unlock(out); out.v = 3;
    }
    return out;
  } catch { return null; }
}

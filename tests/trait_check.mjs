// tests/trait_check.mjs — 特性付きの品を求める検証器の共有ヘルパー
// test72/test74 の検証器(環に入る素材の traitCands の和に fuse(章)を掛け、
// 親の特性を環に入れる具体的な経路まで確かめるもの)を、u 系の上位合成特性
// まで扱えるよう拡張したもの。ゲーム本体の規則(src/)は変えない。
//
// 仕組み(実測。推測ではない):
// - 採取素材の traitCands は基本特性(と周回・寄り道の特性)だけで、融合特性は
//   決して付かない。だから融合特性を環に直接入れることはできない。
// - 融合特性を環に入れるには、その特性を付けて作った中間素材が要る。
//   中間素材に融合特性を付けるときは、その中間素材の調合で親の特性を環に
//   入れ、evaluate の候補(pool)に融合特性が出て選べることを確かめてから
//   makeItem で実際に作る(第1段階)。親がさらに融合特性なら同じ手順を繰り返す。
// - できた中間素材を最終品の環に入れると、evaluate の pool に上位の合成特性
//   が出て選べる(第2段階)。fuse は推移的に働くので、u の親の f がそろえばよい。
// - 基本特性の運び手に中間素材を使う場合も、実際に作って確かめる fallback
//   がある。環にその基本特性を運べる採取素材が入らなければ、その特性を付け
//   た中間素材を craftWithTrait で実際に作り、作れたものだけを運び手にする
//   (例: 鎖編みの胴に f18 を付けるのに、鉄糸の織物[d2]・鍛え合金[t2]を
//   作って環に入れる。旧来の検証器は「環に運び手の原料が入る」だけで想定
//   していた)。基本特性を付ける中間素材の調合では、運び手の中間素材を
//   さらに使う連鎖もありうる(鉄糸の織物[d2]を作るのに縄[d2]を使うなど)。
//   循環は防ぎ(作成中のものは使わない)、作れたものだけを経路にする。
//   循環防止で途切れた試行の null は、別の経路では作れるかもしれないので
//   覚えない。
// - opts.noSpark が真のときは、ひらめき品を中間素材に使わない。test76_requests
//   の連鎖は、要求品だけでなく親の運搬にもひらめき品を使わない決まりなので、
//   その検証では noSpark を付ける。
// - ただし、融合特性を中間素材に付けるとき(第1段階)は、親の基本特性は
//   採取素材で直接入れるだけにする。ここで fallback を使うと、融合特性の
//   中間素材を作るために基本特性の中間素材の連鎖が要るようになり、経路が
//   深くなって読めなくなるため。第1段階は原料だけで作る、という test76 の
//   決まりを守る。
// - 限界: 基本特性の運び手が中間素材しかない品でも、作れる組み合わせが
//   見つからなければ経路は見つからない。最初に見つかった作れる中間素材を
//   使うので、別の組み合わせなら作れるのに見つからないこともある。
//   また、祖父母の基本特性を最終品の環に直接入れる行き方(例: 鎖編みの胴に
//   u05 を付けるのに鉄糸の織物[d2]・鍛え合金[t2]・岩の核[gu1]・木の実油
//   [df2]を入れる)は、fallback を入れてもこのヘルパーは探さない。
//   2段階の行き方(中間素材に融合特性を付ける)は、親が増えるほど祖父母が
//   増える行き方より環が少なくて済み、z 系(親が u どうし)にも同じ手順で伸びる。
// - 寄り道特性(x_・side)も運べる。寄り道特性は採取素材の traitCands には
//   決して出ないが、寄り道の地方で採取した素材には付くことがある
//   (src/game.js の rollTraits の side の分岐: その地方の寄り道の
//   抽選で、確率 0.22*(1+bonus) で SIDE_TRAITS[side] のどちらか1つが付く)。
//   だから寄り道特性の運び手は、その地方の採取表にある素材で、環に入るもの。
//   採取表は src/world.js の AREAS[`s${k}m0`/`s${k}m1`].nodes から読む
//   (道具あり・なしの表。cycle・hidden の欄は除く)。寄り道の地方へは
//   入口の障害物を開ける道具が要るが、開けたあとはその地方の素材を
//   採取できる。寄り道特性は traitCands に出ない分、同じ特性を重ねる
//   には寄り道で繰り返し採取するしかない(基本特性と同じく抽選)。
//   寄り道特性の運び手は採取素材そのものなので、融合特性を付ける第1段階
//   (rawOnly)でも使える。
// - 周回特性は旧来どおり使わない。
import * as G from '../src/game.js';
import { RECIPES, MATERIALS, TRAITS, meets } from '../src/data.js';
import { AREAS } from '../src/world.js';
import { evaluate, fits, makeItem } from '../src/alchemy.js';

const matIds = Object.entries(MATERIALS).filter(([, m]) => !['cycle', 'hidden'].includes(m.source));
const midIds = Object.values(RECIPES).filter(r => r.kind === 'material');
const noSparkMids = midIds.filter(m => !m.spark); // ひらめき品を除いた中間素材
/** opts.noSpark が真のときは、ひらめき品を中間素材に使わない */
const midsFor = opts => (opts.noSpark ? noSparkMids : midIds);
export { matIds, midIds };

/** 基本特性(系統+段1〜3)。同じ系統の上の段階でもよい */
export const isBasic = t => /^[a-z]+[1-3]$/.test(t);
/** 合成特性(親が二人いるもの。f・u・z と心得 m_* が当たる) */
export const isFusion = t => !!TRAITS[t]?.from;
/** 寄り道特性(x_・side)。TRAITS[t].side は寄り道の番号(0〜7) */
export const isSide = t => TRAITS[t]?.side !== undefined;

/** 寄り道 k の地方(s{k}m0・s{k}m1)で採取できる素材 id の集合。道具あり・なしの表から読む(cycle・hidden の欄は除く)。隠し採取ポイントの素材は含まない */
const sideMatsCache = new Map();
export function sideMats(k) {
  if (sideMatsCache.has(k)) return sideMatsCache.get(k);
  const out = new Set();
  for (const m of [`s${k}m0`, `s${k}m1`]) {
    for (const t of Object.values(AREAS[m].nodes)) {
      for (const [key, list] of Object.entries(t)) {
        if (key === 'cycle' || key === 'hidden') continue;
        for (const id of list) out.add(id);
      }
    }
  }
  sideMatsCache.set(k, out);
  return out;
}
/** その素材が寄り道 k の地方で採取できるか(寄り道特性を運べるかの判定に使う) */
export const sideCarries = (id, need) => isSide(need) && sideMats(TRAITS[need].side).has(id);

/** 採取素材がその基本特性を運べるか(traitCands に同じ系統の同じ段以上がある) */
export const carries = (id, need, ch) => {
  const m = MATERIALS[id];
  return !!m && m.tier <= ch && G.traitCands(id).some(t => meets([t], need));
};

/** その環にその品を足すときの埋め草(特性なしの原料か中間素材)。q は配置の品質に揃える */
export const fillerFor = (ring, ch, q = 100, opts = {}) => {
  const mat = matIds.find(([id, m]) => m.tier <= ch && fits(ring, id));
  if (mat) return { id: mat[0], q, traits: [] };
  const mid = midsFor(opts).find(m => m.tier <= ch && fits(ring, m.out));
  if (mid) return { id: mid.out, q, traits: [] };
  return null;
};

const craftCache = new Map(); // midId|trait|ch|q -> 作った結果か null
const crafting = new Set(); // 作成中の midId|trait(循環防止)
let guardHits = 0; // 循環防止で途切れた試行の回数(null の覚え書きの判定に使う)
/**
 * 中間素材に特性を付けて実際に作る(第1段階)。作れなければ null。
 * 中間素材は最終品と同じ章で作るものとし、原料はその章までに採れるものを使う。
 * 親が融合特性なら、その親を付けた中間素材を環に入れて作る(再帰)。
 * 融合特性を付けるときは、親の基本特性は採取素材で直接入れる(rawOnly)。
 * そうでないと基本特性の中間素材の連鎖が要るようになり、経路が深くなって
 * 読めなくなる。基本特性を付けるときは、運び手の中間素材も実際に作って
 * 確かめる fallback を使う(下の carrierFor)。
 * 返すのは { item, midId, trait, craftCh, placements, steps, evaluate }。
 * steps はこの調合のために先に作った中間素材の列(作った順)。
 * 親が基本特性だけなら空(第1段階は原料だけで作る)。
 * opts.noSpark が真のときは、ひらめき品を中間素材に使わない。
 */
export function craftWithTrait(midId, trait, ch, q = 100, opts = {}) {
  const key = `${midId}|${trait}|${ch}|${q}${opts.noSpark ? '|nospark' : ''}`;
  if (craftCache.has(key)) return craftCache.get(key);
  const guard = `${midId}|${trait}`;
  if (crafting.has(guard)) { guardHits++; return null; }
  const mid = RECIPES[midId];
  let result = null;
  if (mid && mid.kind === 'material' && mid.tier <= ch && (TRAITS[trait]?.ch ?? 0) <= ch) {
    crafting.add(guard);
    const hitsBefore = guardHits;
    try {
      const built = buildPlacements(midId, trait, ch, q, isFusion(trait), opts);
      if (built) {
        const ev = evaluate(midId, built.placements, { cap: 999, chapter: ch, traits: [trait] });
        if (ev.ready && ev.pool.includes(trait) && ev.traits.includes(trait) && ev.slots >= 1) {
          const made = makeItem(midId, built.placements, { cap: 999, chapter: ch, traits: [trait] });
          result = { item: made, midId, trait, craftCh: ch, placements: built.placements, steps: built.steps, evaluate: ev };
        }
      }
    } finally { crafting.delete(guard); }
    // 循環防止で途切れた試行の null は、別の経路では作れるかもしれないので覚えない
    if (result === null && guardHits > hitsBefore) return null;
  }
  craftCache.set(key, result);
  return result;
}

/**
 * 環に入れる品を探す。基本特性なら運べる採取素材だけ。寄り道特性なら、その地方で
 * 採取できる素材(寄り道の抽選で付く)。融合特性なら、その特性を付けて作った
 * 中間素材(第1段階で作る)。周回特性は扱わない(null)。
 * 基本特性は、採取素材が環に入らなければ、その特性を付けた中間素材を実際に
 * 作って確かめる fallback も使う。ただし rawOnly(融合特性を付ける第1段階)
 * では fallback は使わず、採取素材だけで入れる。寄り道特性の運び手は採取素材
 * そのものなので、rawOnly でも使える。
 * 返すのは { id, q, traits, tl?, crafted? }。crafted があるときは第1段階で
 * 作った中間素材の結果。opts.noSpark が真のときは、ひらめき品を中間素材に使わない。
 */
export function carrierFor(ring, need, ch, q = 100, rawOnly = false, opts = {}) {
  if (isSide(need)) {
    const mat = matIds.find(([id, m]) => m.tier <= ch && fits(ring, id) && sideCarries(id, need));
    if (!mat) return null;
    return { id: mat[0], q, traits: [need], crafted: null };
  }
  if (isBasic(need)) {
    const mat = matIds.find(([id]) => fits(ring, id) && carries(id, need, ch));
    if (mat) return { id: mat[0], q, traits: [need], crafted: null };
    if (rawOnly) return null;
    // fallback: 採取素材が環に入らなければ、その基本特性を付けた中間素材を
    // 実際に作って確かめる(旧来の検証器は「環に運び手の原料が入る」だけで
    // 想定していたが、ここでは作れるものだけを運び手にする)。
    const mid = midsFor(opts).find(m => fits(ring, m.out) && craftWithTrait(m.out, need, ch, q, opts));
    if (!mid) return null;
    const made = craftWithTrait(mid.out, need, ch, q, opts);
    return { id: made.item.id, q: made.item.q, traits: [...made.item.traits], tl: made.item.tl, crafted: made };
  }
  if (!isFusion(need)) return null;
  const mid = midsFor(opts).find(m => fits(ring, m.out) && craftWithTrait(m.out, need, ch, q, opts));
  if (!mid) return null;
  const made = craftWithTrait(mid.out, need, ch, q, opts);
  return { id: made.item.id, q: made.item.q, traits: [...made.item.traits], tl: made.item.tl, crafted: made };
}

/**
 * 品に特性を付ける配置を作る。必須の環を埋めてから、残りの親を空きの環に入れる。
 * 親が融合特性なら、その特性を付けた中間素材を環に入れる(2段階)。
 * rawOnly が真のときは、基本特性の運び手に中間素材の fallback を使わない
 * (融合特性を付ける第1段階。親の基本特性は採取素材だけで入れる)。
 * 作れなければ null。返すのは { placements, steps }。steps は第1段階で作った
 * 中間素材の列(作った順。親が基本特性だけなら空)。
 * opts.noSpark が真のときは、ひらめき品を中間素材に使わない。
 */
export function buildPlacements(item, trait, ch, q = 100, rawOnly = false, opts = {}) {
  const rec = RECIPES[item];
  if (!rec) return null;
  const needs = TRAITS[trait]?.from ? [...TRAITS[trait].from] : [trait];
  const used = new Set();
  const placements = [];
  const steps = [];
  let uid = 200;
  const place = (i, pick) => {
    placements.push({ ring: i, item: { uid: uid++, id: pick.id, q: pick.q ?? q, traits: pick.traits, ...(pick.tl ? { tl: pick.tl } : {}) } });
    if (pick.crafted) steps.push(...pick.crafted.steps, pick.crafted);
  };
  for (let i = 0; i < rec.rings.length; i++) {
    if (!rec.rings[i].ess) continue;
    let pick = null;
    for (const need of needs) {
      if (used.has(need)) continue;
      const c = carrierFor(rec.rings[i], need, ch, q, rawOnly, opts);
      if (c) { pick = c; used.add(need); break; }
    }
    if (!pick) pick = fillerFor(rec.rings[i], ch, q, opts);
    if (!pick) return null;
    place(i, pick);
  }
  for (let i = 0; i < rec.rings.length && used.size < needs.length; i++) {
    if (rec.rings[i].ess || placements.some(p => p.ring === i)) continue;
    if (placements.length >= rec.uses) break;
    for (const need of needs) {
      if (used.has(need)) continue;
      const c = carrierFor(rec.rings[i], need, ch, q, rawOnly, opts);
      if (c) { place(i, c); used.add(need); break; }
    }
  }
  if (used.size < needs.length) return null;
  return { placements, steps };
}

/** 配置を作って実調合で確かめる。作れなければ null。ok なら特性が候補に出て選べる */
export function checkTrait(item, trait, ch, q = 100, cap = 999, opts = {}) {
  const built = buildPlacements(item, trait, ch, q, false, opts);
  if (!built) return null;
  const ev = evaluate(item, built.placements, { cap, chapter: ch, traits: [trait] });
  return { ...built, evaluate: ev, ok: ev.ready && ev.pool.includes(trait) && ev.traits.includes(trait) && ev.slots >= 1 };
}

/** 配置を作って特性付きの品を実際に作る。作れなければ null */
export function makeWithTrait(item, trait, ch, q = 100, cap = 999, opts = {}) {
  const checked = checkTrait(item, trait, ch, q, cap, opts);
  if (!checked || !checked.ok) return null;
  return { ...checked, made: makeItem(item, checked.placements, { cap, chapter: ch, traits: [trait] }) };
}

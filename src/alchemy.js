// alchemy.js — 調合の計算(画面に依存しない)。
// 品質 = min(上限, 投入した品の品質の平均(四捨五入) + 最高の品の上乗せ + 環と特性の加算)
import { MATERIALS, RECIPES, TRAITS, EFFECTS, fuse, traitEff, levelsFrom } from './data.js';

export const defOf = id => MATERIALS[id] || RECIPES[id];
export const catsOf = id => (MATERIALS[id] ? MATERIALS[id].cats : RECIPES[id]?.cats) || [];
export const elemsOf = id => (MATERIALS[id] ? MATERIALS[id].e : RECIPES[id]?.e) || {};

/** 環に入れられる品か(分類名か、素材idの指定) */
export function fits(ring, itemId) { return ring.need === itemId || catsOf(itemId).includes(ring.need); }

/** 品質ランク [下限の品質, 名前]。アトリエシリーズのように、ランクが1つ上がるごとに属性値が+1(持っている属性だけ) */
export const RANKS = [[0, 'D'], [150, 'C'], [250, 'B'], [350, 'A'], [600, 'S'], [850, 'SS']];
export const elemBonus = q => RANKS.filter(([min]) => q >= min).length - 1;
export const rankOf = q => RANKS[elemBonus(q)][1];
/** 次のランク [下限の品質, 名前]。最高ランクなら null */
export const nextRank = q => RANKS[elemBonus(q) + 1] || null;
export const itemElems = it => Object.fromEntries(Object.entries(elemsOf(it.id)).map(([e, v]) => [e, v + elemBonus(it.q)]));
export function pointsOf(ring, item) { const v = elemsOf(item.id)[ring.elem]; return v ? v + elemBonus(item.q) : 0; }

// ---- 素材効果: 中間素材が持ち、装備などに練りこむと働く ----
export const GRANT_SLOTS = 3;

// ---- 効き目の頭打ち: 戦闘や採取で使い切れない分は、数値に載せない(battle.js・game.js の上限と合わせる) ----
const LIMITS = { noBurn: 100, noPoison: 100, noFreeze: 100, noPara: 100, rare: 100, resFire: 80, resIce: 80, resBolt: 80, resWind: 80, guardUp: 50, itemUp: 50 };
/** 属性の道具の伸びは、ユノは+50%で頭打ち。仲間は自分の属性攻撃に上限なく使うので、仲間と部品では切らない */
const HERO_LIMITS = { upFire: 50, upIce: 50, upBolt: 50, upWind: 50 };
export function limit(k, v, kind) {
  const max = LIMITS[k] ?? (['weapon', 'armor', 'charm', 'tool'].includes(kind) ? HERO_LIMITS[k] : undefined);
  return max === undefined ? v : Math.min(max, v);
}
/** その品そのものが持つ素材効果 [効き目, 値]。中間素材でなければ null */
export function grantOf(item) {
  const g = RECIPES[item.id]?.grant;
  return g ? [g.k, limit(g.k, Math.max(1, Math.round(g.v * qScale(item.q))))] : null;
}
/** 投入した中間素材から引き継ぐ素材効果。同じ効き目は大きい方だけ */
export function grantsFrom(placements, kind) {
  const best = {};
  for (const p of placements) { const g = grantOf(p.item); if (!g) continue; const v = limit(g[0], g[1], kind); if (!(best[g[0]] >= v)) best[g[0]] = v; }
  return Object.fromEntries(Object.entries(best).sort((a, b) => b[1] / (EFFECTS[b[0]]?.base[0] || 1) - a[1] / (EFFECTS[a[0]]?.base[0] || 1)).slice(0, GRANT_SLOTS));
}
const takesGrant = kind => ['weapon', 'armor', 'charm', 'tool', 'companion', 'part'].includes(kind);

export const MATERIAL_CAP = 1.2;
const tierOf = (ring, pts) => ring.th.filter(t => pts >= t).length;

/**
 * placements: [{ ring: 環の番号, item: {uid,id,q,traits} }]
 * opts: { cap, extraUses, traits: [選んだ特性id] }
 */
export function evaluate(recipeId, placements, opts = {}) {
  const rec = RECIPES[recipeId];
  const skillCap = opts.cap ?? 100;
  const points = rec.rings.map(() => 0);
  const filled = rec.rings.map(() => 0);
  for (const p of placements) { points[p.ring] += pointsOf(rec.rings[p.ring], p.item); filled[p.ring]++; }
  const unlocked = rec.rings.map(() => false);
  for (let i = 0; i < rec.rings.length; i++) {
    const l = rec.rings[i].link;
    unlocked[i] = !l || (unlocked[l[0]] && points[l[0]] >= l[1]);
  }
  const tiers = rec.rings.map((r, i) => (unlocked[i] ? tierOf(r, points[i]) : 0));
  const effects = {};
  const ideas = [];
  rec.rings.forEach((r, i) => {
    if (!tiers[i]) return;
    const v = r.v[tiers[i] - 1];
    if (r.k === 'idea') { ideas.push(r.v[0]); return; }
    effects[r.k] = (effects[r.k] || 0) + v;
  });

  const usesMax = rec.uses + (opts.extraUses || 0) + (effects.uses || 0);
  const uses = placements.length;

  const avg = uses ? Math.round(placements.reduce((s, p) => s + p.item.q, 0) / uses) : 0;
  // 品質の継承: 環に入れた品のうち最も品質の高いものを、平均にもう半個分数える。
  // 平均だけだと高品質の品1個の輝きがほかの低品質の品に薄められてしまう
  // (実測: 6個投入で1個だけq900にしても+133、品質差800の16.6%しか反映されない)。
  // 全員が同じ品質なら上乗せは0で、平均そのものは変わらない。
  // はじめはもう1個分(上乗せ96)にしたが、中間素材の品質が上がって装備や仲間の
  // 品質まで上がり、章6の主が5手で倒れて手数バンドの下限6を割った(実測: seed 2・
  // 1周目・章6)ため、半個分(上乗せ48)に弱めた。できあがりの品質へのごほうびは残る。
  const best = uses ? Math.max(...placements.map(p => p.item.q)) : 0;
  const bestBonus = uses ? Math.round((best - avg) / (uses + 1) / 2) : 0;
  const pool = fuse(placements.flatMap(p => p.item.traits || []), opts.chapter); // 二つがそろえば合成特性も並ぶ
  const tl = levelsFrom(placements.map(p => p.item));
  // 作り直す品がもともと持つ特性は、章の制限や素材に関係なく残せる
  for (const t of opts.keep || []) { if (!pool.includes(t)) pool.push(t); tl[t] = Math.max(tl[t] || 1, opts.keepTl?.[t] || 1); }
  const grants = takesGrant(rec.kind) ? grantsFrom(placements, rec.kind) : {};
  const slots = Math.min(3, 1 + (effects.slot || 0) + (opts.extraSlot || 0));
  const traits = (opts.traits || []).filter(t => pool.includes(t)).slice(0, slots);
  const ringQual = effects.qual || 0;
  const traitQual = traits.reduce((s, t) => s + (traitEff(t, tl[t]).qual || 0), 0);
  const raw = uses ? avg + bestBonus + ringQual + traitQual : 0;
  // 上限は心得で取った値。ただし、先の土地で採った良い素材を使えば、素材の平均の1.2倍まではそれを超えて作れる
  const cap = Math.max(skillCap, Math.min(999, Math.floor(avg * MATERIAL_CAP)));
  const quality = Math.min(cap, Math.max(uses ? 1 : 0, raw));

  const missing = rec.rings.map((r, i) => (r.ess && !filled[i] ? i : -1)).filter(i => i >= 0);
  // 大成功: 品質が上限を30以上あふれた調合(上限で切る前の値で見る)。心得「仕上げの技」で要るあふれが10ずつ少なくなる
  const cut = Math.max(0, raw - cap);
  const over = Math.max(0, raw - skillCap); // 大成功は心得の上限からのあふれで見る
  return { points, filled, unlocked, tiers, effects, ideas, uses, usesMax, avg, best, bestBonus, ringQual, traitQual, raw, quality, cap, skillCap, over, cut, great: uses > 0 && over >= (opts.greatCut ?? 30), pool, tl, slots, traits, grants, missing, ready: uses > 0 && !missing.length && uses <= usesMax };
}

/** この環にこの品を足せるか。できない理由を返す(できるなら null) */
export function whyNot(recipeId, placements, ringIdx, item, opts = {}) {
  const ring = RECIPES[recipeId].rings[ringIdx];
  const ev = evaluate(recipeId, placements, opts);
  if (!ev.unlocked[ringIdx]) return 'この環はまだつながっていない';
  if (!fits(ring, item.id)) return 'この環には入らない';
  if (placements.some(p => p.item.uid === item.uid)) return 'もう投入している';
  if (ev.uses >= ev.usesMax) return '投入回数が残っていない';
  return null;
}

/** 効果の値を品質で伸ばす倍率。品質100で1.0 */
export const qScale = q => 0.5 + q / 200;
const SCALED = Object.keys(EFFECTS).filter(k => EFFECTS[k].q);

/**
 * 装備の数値の内訳。素材がまだ足りない効果も、そのレシピで付けられるものは並べる。
 * base = いま発動している段の基礎値(品質100のときの値)、now = できあがりの品質での値、
 * min = 段1つの小さい方の基礎値、max = 全部の環を最大段にしたときの基礎値
 */
export function statRows(recipeId, ev) {
  const rows = new Map();
  for (const r of RECIPES[recipeId].rings) {
    if (['qual', 'uses', 'slot', 'make', 'idea'].includes(r.k)) continue;
    const row = rows.get(r.k) || { k: r.k, min: r.v[0], max: 0 };
    row.min = Math.min(row.min, r.v[0]); row.max += r.v[r.v.length - 1];
    rows.set(r.k, row);
  }
  const kind = RECIPES[recipeId].kind;
  return [...rows.values()].map(row => {
    const base = ev?.effects[row.k] || 0;
    return { ...row, min: limit(row.k, row.min, kind), max: limit(row.k, row.max, kind), base: limit(row.k, base, kind), now: limit(row.k, SCALED.includes(row.k) ? Math.round(base * qScale(ev?.quality || 0)) : base, kind), scaled: SCALED.includes(row.k) };
  });
}

/** 採取道具の数値は、道具の品質で伸びる(品質100で1.0倍、999で2倍)。作った後でも効くよう、使うときに掛ける */
export function toolStats(it) {
  const q = it.q, m = q < 100 ? 0.8 + 0.2 * q / 100 : 1 + (q - 100) / 899, out = { ...it.stats };
  if (out.gq) out.gq = Math.round(out.gq * m);
  for (const k of ['rare', 'trait']) if (out[k]) out[k] = Math.min(100, Math.round(out[k] * m));
  out.gn = (out.gn || 0) + (q >= 350 ? 1 : 0) + (q >= 700 ? 1 : 0);
  if (!out.gn) delete out.gn;
  return out;
}

/** 出来上がりの品(uid は呼び出し側でつける)。opts.minQuality はリビルド前の品質(下がらない。数値もこの品質で計算する) */
export function makeItem(recipeId, placements, opts = {}) {
  const rec = RECIPES[recipeId];
  const ev = evaluate(recipeId, placements, opts);
  const q = Math.max(ev.quality, opts.minQuality || 0);
  const stats = {};
  for (const [k, v] of Object.entries(ev.effects)) {
    if (k === 'qual' || k === 'uses' || k === 'slot' || k === 'make') continue;
    stats[k] = limit(k, SCALED.includes(k) ? Math.round(v * qScale(q)) : v, rec.kind);
  }
  // 杖の星くず突きの属性は、投入した素材でいちばん強い属性(同点ならレシピの属性を優先)
  let elem;
  if (rec.kind === 'weapon') {
    const sum = {};
    for (const p of placements) for (const [e, v] of Object.entries(itemElems(p.item))) sum[e] = (sum[e] || 0) + v;
    elem = Object.keys(sum).sort((a, b) => sum[b] - sum[a] || (b === rec.gelem) - (a === rec.gelem))[0] || rec.gelem;
  }
  return {
    ...(elem ? { elem } : {}),
    id: rec.out, q, traits: ev.traits, tl: Object.fromEntries(ev.traits.filter(t => ev.tl[t] > 1).map(t => [t, ev.tl[t]])), stats, grants: ev.grants,
    mix: { recipe: recipeId, placements: placements.map(p => ({ ring: p.ring, item: { uid: p.item.uid, id: p.item.id, q: p.item.q, traits: p.item.traits || [], tl: p.item.tl } })) },
  };
}

/** 中間素材を分類の代用品として使うときの減点。同じ環に入る安い代わりがあるなら、高い中間素材を使わない */
const MID_SUB_PENALTY = 200;
/** 中間素材か(ほかのレシピの産物である品)。原料(採取素材)は false */
export const isMid = id => RECIPES[id]?.kind === 'material';
/** その品を材料として使うときの「手間」。原料(採取素材)=0、中間素材=章+1、ほかの品は対象外 */
const costOf = item => MATERIALS[item.id] ? 0 : RECIPES[item.id]?.kind === 'material' ? RECIPES[item.id].tier + 1 : Infinity;

/** おまかせ投入で同じ中間素材の重ね入れに制限を掛けるレシピ。第5章の看板の3品だけ。 */
const STACK_CAP_RECIPES = new Set(['suncharm', 'sunstaff', 'sunmirror']);
/** 看板の3品の必須の環で指定される中間素材(磨き硝子・砂金の延べ・琥珀油)。ほかの品の環に代用品として使われると連鎖が崩れる。 */
const CHAIN_MIDS = new Set(['lens', 'goldingot', 'amberoil']);
/** おまかせ投入: 必須の環を埋めてから、段が上がるか品質が上がるものを順に足す。goal='quality' は品質を優先 */
export function autoPlace(recipeId, items, opts = {}, goal = 'balance', start = []) {
  const rec = RECIPES[recipeId];
  const pool = items.slice().sort((a, b) => b.q - a.q);
  const picks = pl => { const tl = levelsFrom(pl.map(p => p.item)); return [...new Set([...(opts.keep || []), ...fuse(pl.flatMap(p => p.item.traits || []), opts.chapter)])].sort((a, b) => (traitEff(b, tl[b]).qual || 0) - (traitEff(a, tl[a]).qual || 0) || TRAITS[b].rank - TRAITS[a].rank || (tl[b] || 1) - (tl[a] || 1)); };
  // 環ごとに入る品のうち、いちばん安いものの手間。まだ使われていない持ち物と、
  // すでに入っているものを見る(中間素材は作る手間がかかるため、原料や下の段の
  // 中間素材で代わりがきく分類の代用品には、上の段の中間素材を使わない。
  // 原料を使い切ったあとに中間素材を同じ環へ重ね入れするのも、同じく避ける)
  let minCost = [];
  const out = start.slice();
  // まだ作っていない看板の品に要る中間素材だけを守る。opts.protectMids がなければ3種とも守る。
  const protect = opts.protectMids ? new Set(opts.protectMids) : CHAIN_MIDS;
  const refreshMinCost = () => {
    const used = new Set(out.map(p => p.item.uid));
    minCost = rec.rings.map((r, i) => {
      let m = Infinity;
      for (const p of out) if (p.ring === i) m = Math.min(m, costOf(p.item));
      for (const it of pool) if (!used.has(it.uid) && fits(r, it.id)) m = Math.min(m, costOf(it));
      return m;
    });
  };
  const score = pl => {
    const ev = evaluate(recipeId, pl, { ...opts, traits: picks(pl) });
    // balance は「効果の段 × 品質の伸び」で比べる(品質が上がるほど数値が伸びるため)
    // 段の伸びに掛ける品質は、最高の品の上乗せ(bestBonus)を抜いたものにする。
    // 上乗せをそのまま掛けると、品質の高い素材を優先して環の段が下がり、装備の
    // 攻撃などの段が弱くなった(実測: seed 2・章3の主が9手→31手、2周目で詰まった)。
    // 上乗せはできあがりの品質へのごほうびで、環の段の選び方を変えるものではない。
    // できあがりの品質自体(ev.quality)は上乗せ付きのままで、表示・性能には効く。
    const baseQual = ev.avg + ev.ringQual + ev.traitQual;
    let eff = 0;
    rec.rings.forEach((r, i) => { if (ev.tiers[i] && SCALED.includes(r.k)) eff += r.v[ev.tiers[i] - 1] / r.v[r.v.length - 1]; });
    let s = goal === 'quality' ? ev.quality * 3 : (1 + eff) * qScale(baseQual) * 100;
    rec.rings.forEach((r, i) => {
      const t = ev.tiers[i];
      s += t * 4;
      if (t && r.k === 'idea' && opts.known && !opts.known.includes(r.v[0])) s += 80;
      const next = r.th[t];
      if (ev.unlocked[i] && next) s += Math.min(1, ev.points[i] / next) * (goal === 'quality' ? 2 : 10);
      if (r.ess && ev.filled[i]) s += 10000;
    });
    // 中間素材を分類だけの代用品として使うとき、同じ環に入る安い代わりがあるなら減点する。
    // 環がその品そのものを指定している場合(need === id)は減点しない。
    // 必須の環も、入れる品の選び方だけが変わる(環自体は必ず埋まる)ので対象にする。
    for (const p of pl) {
      const r = rec.rings[p.ring];
      if (r.need !== p.item.id && isMid(p.item.id) && costOf(p.item) > minCost[p.ring]) s -= MID_SUB_PENALTY;
    }
    return s;
  };
  refreshMinCost();
  let cur = score(out);
  for (;;) {
    let best = null;
    const tried = new Set();
    // いまの段。同じ中間素材の重ね入れは、段が最大になった環では止める(下の判定で使う)。
    const tiersNow = evaluate(recipeId, out, opts).tiers;
    for (const item of pool) {
      for (let ring = 0; ring < rec.rings.length; ring++) {
        const key = ring + ':' + item.id + ':' + item.q + ':' + (item.traits || []).join() + JSON.stringify(item.tl || 0);
        if (tried.has(key) || whyNot(recipeId, out, ring, item, opts)) continue;
        tried.add(key);
        // 安い代わりがある分類の環へ、看板の連鎖に要る中間素材を代用品として入れない。
        // 減点(MID_SUB_PENALTY)だけでは、品質の差が大きいと代用品の方が
        // 勝ってしまい、陽鏡の連鎖に要る中間素材が消費されていた(実測:
        // 磨き硝子q900が輝石q100に勝って鉄腕ゴーレムの環5に入り、砂金の
        // 延べq900も鍛え合金q100に勝って環0に入った)。環がその品そのもの
        // を指定している場合(need === id)は対象外。安い代わりが使い切れ
        // れば minCost が上がり、ふたたび使えるようになる(代わりがない
        // ときはこれまでどおり使える)。
        // 対象は看板の3品の必須の環で指定される中間素材(磨き硝子・砂金の
        // 延べ・琥珀油)だけにする。全部の中間素材に広げると、第1〜3章の
        // 装備まで弱くなり、自動プレイで章3が15周かかるようになったため。
        // それ以外の中間素材は従来の減点だけが働く。
        // 守るのはまだ作っていない看板の品に要るものだけ(opts.protectMids、
        // ふつうは mixOpts が s.made から決める)。作り終えた品の分は守ら
        // ないので、第6章以降の仲間やパーツの環で代用品として使えるように
        // なる。章だけで区切ると、第6章以降に陽鏡をまだ作っていない場合に
        // 守れなくなるため、作ったかどうかで見る。opts に protectMids が
        // ない呼び出しでは3種とも守る(安全側の既定値)。
        // 同じ中間素材を、段が最大になった環へ重ねて入れない。段が最大なら
        // 重ねても効果は増えず、平均の品質を少し上げるだけなのに、後で要る
        // 中間素材を1個まるごと使ってしまうため(琥珀の耳飾りの環に金の延べが
        // 6個入って陽鏡の分が残らなくなったのが実例)。段がまだ上がるうちは
        // 重ねてよく、段を上げるのに何個要るかは品の属性値しだいなので、
        // 個数ではなく段で見る。手動の調合はこの制限を受けない。
        // 対象は第5章の看板の3品(琥珀の耳飾り・陽炎の杖・陽鏡)だけにする。
        // 段4以上のレシピ全体に広げると、仲間やほかの道具の調合まで変わって
        // 自動プレイの装備がずれ、seed 6・第6章が下限6手を割った(5手)ため。
        // 金の延べの連鎖が崩れるのはこの3品の環(金の延べ・琥珀油・硝子を
        // その品そのものとして要る環)である。
        if (STACK_CAP_RECIPES.has(recipeId) && isMid(item.id) && tiersNow[ring] >= rec.rings[ring].th.length &&
            out.some(p => p.ring === ring && p.item.id === item.id)) continue;
        if (protect.has(item.id) && rec.rings[ring].need !== item.id && costOf(item) > minCost[ring]) continue;
        const v = score([...out, { ring, item }]);
        if (!best || v > best.v) best = { v, ring, item };
      }
    }
    if (!best || best.v <= cur) break;
    out.push({ ring: best.ring, item: best.item }); cur = best.v;
    refreshMinCost();
  }
  return { placements: out, traits: picks(out).slice(0, evaluate(recipeId, out, opts).slots) };
}

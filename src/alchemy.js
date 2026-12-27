// alchemy.js — 調合の計算(画面に依存しない)。
// 品質 = min(上限, 投入した品の品質の平均(四捨五入) + 環と特性の加算)
import { MATERIALS, RECIPES, TRAITS, EFFECTS, fuse, traitEff, levelsFrom } from './data.js';

export const defOf = id => MATERIALS[id] || RECIPES[id];
export const catsOf = id => (MATERIALS[id] ? MATERIALS[id].cats : RECIPES[id]?.cats) || [];
export const elemsOf = id => (MATERIALS[id] ? MATERIALS[id].e : RECIPES[id]?.e) || {};

/** 環に入れられる品か(分類名か、素材idの指定) */
export function fits(ring, itemId) { return ring.need === itemId || catsOf(itemId).includes(ring.need); }

/** 品質が高いほど属性値が増える(持っている属性だけ) */
export const elemBonus = q => [150, 350, 600, 850].filter(t => q >= t).length;
export const itemElems = it => Object.fromEntries(Object.entries(elemsOf(it.id)).map(([e, v]) => [e, v + elemBonus(it.q)]));
export function pointsOf(ring, item) { const v = elemsOf(item.id)[ring.elem]; return v ? v + elemBonus(item.q) : 0; }

// ---- 素材効果: 中間素材が持ち、装備などに練りこむと働く ----
export const GRANT_SLOTS = 3;
/** その品そのものが持つ素材効果 [効き目, 値]。中間素材でなければ null */
export function grantOf(item) {
  const g = RECIPES[item.id]?.grant;
  return g ? [g.k, Math.max(1, Math.round(g.v * qScale(item.q)))] : null;
}
/** 投入した中間素材から引き継ぐ素材効果。同じ効き目は大きい方だけ */
export function grantsFrom(placements) {
  const best = {};
  for (const p of placements) { const g = grantOf(p.item); if (g && !(best[g[0]] >= g[1])) best[g[0]] = g[1]; }
  return Object.fromEntries(Object.entries(best).sort((a, b) => b[1] / (EFFECTS[b[0]]?.base[0] || 1) - a[1] / (EFFECTS[a[0]]?.base[0] || 1)).slice(0, GRANT_SLOTS));
}
const takesGrant = kind => ['weapon', 'armor', 'charm', 'tool', 'companion', 'part'].includes(kind);

const tierOf = (ring, pts) => ring.th.filter(t => pts >= t).length;

/**
 * placements: [{ ring: 環の番号, item: {uid,id,q,traits} }]
 * opts: { cap, extraUses, traits: [選んだ特性id] }
 */
export function evaluate(recipeId, placements, opts = {}) {
  const rec = RECIPES[recipeId];
  const cap = opts.cap ?? 100;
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
  const pool = fuse(placements.flatMap(p => p.item.traits || []), opts.chapter); // 二つがそろえば合成特性も並ぶ
  const tl = levelsFrom(placements.map(p => p.item));
  // 作り直す品がもともと持つ特性は、章の制限や素材に関係なく残せる
  for (const t of opts.keep || []) { if (!pool.includes(t)) pool.push(t); tl[t] = Math.max(tl[t] || 1, opts.keepTl?.[t] || 1); }
  const grants = takesGrant(rec.kind) ? grantsFrom(placements) : {};
  const slots = Math.min(3, 1 + (effects.slot || 0) + (opts.extraSlot || 0));
  const traits = (opts.traits || []).filter(t => pool.includes(t)).slice(0, slots);
  const ringQual = effects.qual || 0;
  const traitQual = traits.reduce((s, t) => s + (traitEff(t, tl[t]).qual || 0), 0);
  const raw = uses ? avg + ringQual + traitQual : 0;
  const quality = Math.min(cap, Math.max(uses ? 1 : 0, raw));

  const missing = rec.rings.map((r, i) => (r.ess && !filled[i] ? i : -1)).filter(i => i >= 0);
  return { points, filled, unlocked, tiers, effects, ideas, uses, usesMax, avg, ringQual, traitQual, raw, quality, cap, cut: Math.max(0, raw - cap), pool, tl, slots, traits, grants, missing, ready: uses > 0 && !missing.length && uses <= usesMax };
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

/** 採取道具の数値は、道具の品質で伸びる(品質100で1.0倍、999で2倍)。作った後でも効くよう、使うときに掛ける */
export function toolStats(it) {
  const q = it.q, m = q < 100 ? 0.8 + 0.2 * q / 100 : 1 + (q - 100) / 899, out = { ...it.stats };
  if (out.gq) out.gq = Math.round(out.gq * m);
  for (const k of ['rare', 'trait']) if (out[k]) out[k] = Math.min(100, Math.round(out[k] * m));
  out.gn = (out.gn || 0) + (q >= 350 ? 1 : 0) + (q >= 700 ? 1 : 0);
  if (!out.gn) delete out.gn;
  return out;
}

/** 出来上がりの品(uid は呼び出し側でつける) */
export function makeItem(recipeId, placements, opts = {}) {
  const rec = RECIPES[recipeId];
  const ev = evaluate(recipeId, placements, opts);
  const stats = {};
  for (const [k, v] of Object.entries(ev.effects)) {
    if (k === 'qual' || k === 'uses' || k === 'slot' || k === 'make') continue;
    stats[k] = SCALED.includes(k) ? Math.round(v * qScale(ev.quality)) : v;
  }
  return {
    id: rec.out, q: ev.quality, traits: ev.traits, tl: Object.fromEntries(ev.traits.filter(t => ev.tl[t] > 1).map(t => [t, ev.tl[t]])), stats, grants: ev.grants,
    mix: { recipe: recipeId, placements: placements.map(p => ({ ring: p.ring, item: { uid: p.item.uid, id: p.item.id, q: p.item.q, traits: p.item.traits || [], tl: p.item.tl } })) },
  };
}

/** おまかせ投入: 必須の環を埋めてから、段が上がるか品質が上がるものを順に足す。goal='quality' は品質を優先 */
export function autoPlace(recipeId, items, opts = {}, goal = 'balance', start = []) {
  const rec = RECIPES[recipeId];
  const pool = items.slice().sort((a, b) => b.q - a.q);
  const picks = pl => { const tl = levelsFrom(pl.map(p => p.item)); return [...new Set([...(opts.keep || []), ...fuse(pl.flatMap(p => p.item.traits || []), opts.chapter)])].sort((a, b) => (traitEff(b, tl[b]).qual || 0) - (traitEff(a, tl[a]).qual || 0) || TRAITS[b].rank - TRAITS[a].rank || (tl[b] || 1) - (tl[a] || 1)); };
  const score = pl => {
    const ev = evaluate(recipeId, pl, { ...opts, traits: picks(pl) });
    // balance は「効果の段 × 品質の伸び」で比べる(品質が上がるほど数値が伸びるため)
    let eff = 0;
    rec.rings.forEach((r, i) => { if (ev.tiers[i] && SCALED.includes(r.k)) eff += r.v[ev.tiers[i] - 1] / r.v[r.v.length - 1]; });
    let s = goal === 'quality' ? ev.quality * 3 : (1 + eff) * qScale(ev.quality) * 100;
    rec.rings.forEach((r, i) => {
      const t = ev.tiers[i];
      s += t * 4;
      if (t && r.k === 'idea' && opts.known && !opts.known.includes(r.v[0])) s += 80;
      const next = r.th[t];
      if (ev.unlocked[i] && next) s += Math.min(1, ev.points[i] / next) * (goal === 'quality' ? 2 : 10);
      if (r.ess && ev.filled[i]) s += 10000;
    });
    return s;
  };
  const out = start.slice();
  let cur = score(out);
  for (;;) {
    let best = null;
    const tried = new Set();
    for (const item of pool) {
      for (let ring = 0; ring < rec.rings.length; ring++) {
        const key = ring + ':' + item.id + ':' + item.q + ':' + (item.traits || []).join() + JSON.stringify(item.tl || 0);
        if (tried.has(key) || whyNot(recipeId, out, ring, item, opts)) continue;
        tried.add(key);
        const v = score([...out, { ring, item }]);
        if (!best || v > best.v) best = { v, ring, item };
      }
    }
    if (!best || best.v <= cur) break;
    out.push({ ring: best.ring, item: best.item }); cur = best.v;
  }
  return { placements: out, traits: picks(out).slice(0, evaluate(recipeId, out, opts).slots) };
}

// codex.js — 図鑑: 手に入れたことのある品を、名前や分類で探し、どこの何から手に入るかを見る
import { MATERIALS, RECIPES, CATS, ENEMIES, ELEMS, TRAITS, TRAIT_POOLS, CYCLE_TRAITS } from './data.js';
import { AREAS, REGIONS } from './world.js';
import { defOf, elemsOf, catsOf } from './alchemy.js';
import * as G from './game.js';
import { iconURL } from './art.js';

const NODE_NAME = { bush: ['草むら', '鎌'], tree: ['木', '斧'], rock: ['岩', '斧'], water: ['水場', '網'] };
/** 隠し採取ポイントの条件の文言。天気は wcond と別に出す */
const hiddenCond = h => `${h.tool ? `・「${RECIPES[h.tool]?.name || h.tool}」を持っているときだけ` : ''}${h.chapter != null ? `・第${h.chapter + 1}章以降` : ''}`;
const KIND_LABEL = { material: '素材', item: '道具', weapon: '杖', armor: '服', charm: '装飾', tool: '採取道具', key: '大事な品', companion: '仲間', part: '強化パーツ', explore: '探索道具' };
/** かなの違いを無視して探す */
export const fold = t => String(t).toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s/g, '');
export const needLabel = n => CATS[n] || defOf(n)?.name || n;

// ---- 特性の一覧 ----
// 見た特性は s.traitSeen(品を手に入れたとき・調合したときに記録され、周回にも引き継がれる)で分かる。
// 新しいセーブ項目は要らない。分類は特性の定義から決まる: 寄り道(x_・side)・周回(y_・cycle)・合成(from)・それ以外が基本。
export const TRAIT_IDS = Object.keys(TRAITS);
export const traitCat = t => TRAITS[t].cycle ? 'cycle' : TRAITS[t].side !== undefined ? 'side' : TRAITS[t].secret ? 'secret' : TRAITS[t].from ? 'fusion' : 'basic';
export const TRAIT_CAT_LABEL = { basic: '基本の特性', side: '寄り道の特性', secret: '秘境の特性', cycle: '周回の特性', fusion: '合成の特性' };
const TRAIT_CAT_ORDER = { basic: 0, side: 1, secret: 1.5, cycle: 2, fusion: 3 };
// その特性が付きうる素材(素材ごとの候補4つから逆引き)。見た特性の「付く品の系統」に出す
const matsWithCache = new Map();
const matsWith = t => {
  if (!matsWithCache.has(t)) matsWithCache.set(t, Object.keys(MATERIALS).filter(id => G.traitCands(id).includes(t)));
  return matsWithCache.get(t);
};
/** その特性がどう付くか。見た特性の詳細に出す。章の数は第N章(1〜9)でそろえる */
export function traitOrigin(s, t) {
  const cat = traitCat(t);
  if (cat === 'basic') {
    const chs = TRAIT_POOLS.map((p, i) => p.includes(t) ? i + 1 : null).filter(Boolean);
    const mats = matsWith(t);
    const cats = [...new Set(mats.flatMap(id => MATERIALS[id].cats))].map(c => CATS[c]);
    return [
      { kind: '付きやすい章', text: `第${chs.join('・第')}章ごろの地方の素材に付きやすい` },
      { kind: '付く素材', text: `「${cats.join('・')}」の素材に付く（${mats.length}種）` },
    ];
  }
  if (cat === 'side') {
    // 寄り道の地方は REGIONS の 10 番目から side の順(k=0〜7)に並ぶ
    const region = REGIONS[10 + TRAITS[t].side];
    const seen = region.maps.some(a => s.visited[a]);
    return [{ kind: '付き方', text: seen ? `寄り道の地方「${region.name}」の素材に付く` : '寄り道の地方の素材に付く' }];
  }
  if (cat === 'secret') return [{ kind: '付き方', text: '地図のどこかにある秘境の素材に付く' }];
  if (cat === 'cycle') {
    const chs = [];
    for (let tier = 0; tier < 9; tier++) { const c = [CYCLE_TRAITS[tier % 5], CYCLE_TRAITS[(tier + 2) % 5]]; if (c.includes(t)) chs.push(tier + 1); }
    return [{ kind: '付き方', text: `2周目以降に採れる「めぐり」の素材に付く（第${chs.join('・第')}章ごろ）` }];
  }
  // 合成: 親は見たことがあるものだけ名前で、まだのものは ???。解ける章は ch(0始まり)+1 章
  const [a, b] = TRAITS[t].from;
  const nameOf = x => (s.traitSeen || {})[x] ? TRAITS[x].name : '???';
  return [{ kind: '合成', text: `「${nameOf(a)}」+「${nameOf(b)}」で生まれる（第${TRAITS[t].ch + 1}章から）` }];
}
/** 見た特性の詳細。名前・ランク・効果と、付く品の系統 */
export function traitDetail(s, t) {
  const tr = TRAITS[t], rows = traitOrigin(s, t);
  return `<div class="row"><div><h3>${tr.name}</h3><span class="sub">${TRAIT_CAT_LABEL[traitCat(t)]} ・ ランク${tr.rank}</span></div></div>
    <p>${tr.desc}</p>
    ${rows.length ? `<h4>付く品の系統</h4><ul class="src">${rows.map(x => `<li><span class="tag">${x.kind}</span> ${x.text}</li>`).join('')}</ul>` : ''}`;
}
/** まだ見ていない特性の詳細。名前と効果は出さず、分類だけ分かる */
export function unseenTraitDetail(t) {
  const qmark = size => `<span style="display:inline-block;width:${size}px;height:${size}px;line-height:${size}px;text-align:center;font-size:${Math.round(size * 0.6)}px;font-weight:bold;color:#8a7a5a;border:2px dashed #c9a878;border-radius:10px;background:#fff;flex:none;margin-right:8px">?</span>`;
  return `<div class="row">${qmark(56)}<div><h3>???</h3><span class="sub">${TRAIT_CAT_LABEL[traitCat(t)]} ・ まだ見ていない特性</span></div></div>
    <p class="sub">見たことがある品に付いていたら、ここに載る。</p>`;
}

const ALL = [...Object.keys(MATERIALS), ...Object.keys(RECIPES)];
const img = (id, cls = '') => { const d = defOf(id); return `<img alt="" class="${cls}" src="${iconURL(d.icon, d.color)}">`; };

// ---- 敵の一覧 ----
// 見た敵は名前・弱点・落とし物、まだ戦ったことのない敵は ??? で章の目安だけ。
// 敵の記録は s.foeSeen(戦闘が終わったときに記録され、周回にも引き継がれる)。
export const ENEMY_IDS = Object.keys(ENEMIES);
const foeAreas = id => Object.entries(AREAS).filter(([, a]) => a.boss === id || a.elite === id || a.enemies.some(g => g.includes(id))).map(([aid]) => aid);
/** その敵に会いそうな、いちばん早い章(1〜9)。出る地図から決める */
export const foeChapter = id => {
  const as = foeAreas(id);
  return as.length ? Math.min(...as.map(a => AREAS[a].tier)) + 1 : ENEMIES[id].tier + 1;
};
const foeSorted = [...ENEMY_IDS].sort((a, b) => foeChapter(a) - foeChapter(b));
/** 見た敵の詳細。名前・弱点と、落とし物(見たことのある品だけ名前で、まだの品は ???)、討伐の報奨 */
export function enemyDetail(s, id) {
  const e = ENEMIES[id];
  const dropName = d => (s.seen || {})[d] ? defOf(d).name : '???';
  const drops = [...e.drops, ...(e.rare ? [e.rare] : [])];
  return `<div class="row"><div><h3>${e.name}</h3><span class="sub">${e.boss ? '主' : e.elite ? '寄り道の主' : ''}第${foeChapter(id)}章ごろの地方</span></div></div>
    <p>${G.weakText(s, id)} ・ 倒した回数 <b>${(s.foeWins || {})[id] || 0}回</b></p>
    ${foeBountyHtml(s, id)}
    <h4>落とし物</h4><p>${drops.map(dropName).join('、')}</p>`;
}
/** 討伐の報奨の行。次の段階の条件と、受け取れる場合はボタン、全部受け取っていたらその旨。
    まだ戦ったことのない敵の詳細には出さない(enemyDetail からのみ呼ぶ) */
export function foeBountyHtml(s, id) {
  const wins = (s.foeWins || {})[id] || 0;
  const got = G.foeBountyClaimed(s, id), next = G.foeBountyNext(s, id);
  if (!next) return `<p class="good">討伐の報奨: 全部受け取った(${wins}回倒した)</p>`;
  const ready = wins >= next.wins;
  return `<p>討伐の報奨: ${wins}回倒した${ready ? ` — <button data-act="claimBounty" data-arg="${id}">受け取る(SP+${next.sp}・ジェム+${next.gem})</button>` : ` — あと${next.wins - wins}回倒すと SP+${next.sp}・ジェム+${next.gem}がもらえる`}${got ? '（1段階受け取り済み）' : ''}</p>`;
}
/** まだ戦ったことのない敵の詳細。名前も弱点も出さず、章の目安だけ出す */
export function unseenEnemyDetail(id) {
  const qmark = size => `<span style="display:inline-block;width:${size}px;height:${size}px;line-height:${size}px;text-align:center;font-size:${Math.round(size * 0.6)}px;font-weight:bold;color:#8a7a5a;border:2px dashed #c9a878;border-radius:10px;background:#fff;flex:none;margin-right:8px">?</span>`;
  return `<div class="row">${qmark(56)}<div><h3>???</h3><span class="sub">まだ戦ったことのない敵</span></div></div>
    <p class="sub">戦ったことがある敵だけ、ここに載る。</p>
    <h4>会いそうな所</h4><p>第${foeChapter(id)}章ごろの地方</p>`;
}

/** その品を手に入れる方法。行った地図と出会った相手は名前で、まだの所は ??? で出す */
export function sources(s, id) {
  const out = [], place = a => (s.visited[a] ? `${REGIONS[AREAS[a].region].name} ・ ${AREAS[a].name}` : 'まだ行っていない場所');
  for (const [aid, a] of Object.entries(AREAS)) {
    for (const [type, t] of Object.entries(a.nodes)) {
      const [node, tool] = NODE_NAME[type], free = t.none.includes(id), withTool = Object.entries(t).some(([k, l]) => k !== 'none' && k !== 'cycle' && k !== 'hidden' && l.includes(id));
      const cyc = t.cycle?.includes(id);
      const hid = t.hidden?.includes(id);
      // めぐりの素材は天気が合う日にだけ採れる(雨・霧・星降り)
      const wcond = MATERIALS[id]?.weather ? `・${G.weatherName(MATERIALS[id].weather)}のときだけ` : '';
      if (free || withTool || cyc || hid) out.push({ kind: '採取', where: place(aid), how: `${node}${cyc ? '(2周目以降)' : hid ? `(隠し${hiddenCond(MATERIALS[id].hidden || {})})` : MATERIALS[id]?.hard ? `(${MATERIALS[id].hard.need}が要る)` : free ? '' : `(${tool}が要る)`}${wcond}` });
    }
  }
  const meet = eid => Object.entries(AREAS).filter(([, a]) => a.boss === eid || a.elite === eid || a.enemies.some(g => g.includes(eid))).map(([aid]) => aid);
  // 敵の落とし物は、まだ行っていない地方でも地方名だけは出す(地図の名前と敵の名前は ??? のまま)
  const regionHint = a => `${REGIONS[AREAS[a].region].name}の地方(まだ行っていない場所)`;
  for (const [eid, e] of Object.entries(ENEMIES)) {
    const rare = e.rare === id;
    if (!rare && !e.drops.includes(id)) continue;
    const where = meet(eid), seen = where.some(a => s.visited[a]);
    out.push({ kind: rare ? '専用の落とし物' : '落とし物', who: seen ? e.name : '???', where: [...new Set(where.map(a => s.visited[a] ? place(a) : regionHint(a)))].slice(0, 4).join(' / '), how: rare ? (e.boss || e.elite ? '倒すと必ず' : 'まれに落とす') : '倒すと落とす' });
  }
  // 行っていない所だけの入手先は、何か所あるか分からないように1行にまとめる
  const known = out.filter(x => x.where.split(' / ').some(w => w !== 'まだ行っていない場所'));
  if (known.length < out.length) known.push({ kind: 'ほか', how: 'まだ行っていない場所でも手に入りそうだ', where: '' });
  return known;
}

// ---- まだ見ていない品のヒント ----
// 行った所は sources() と同じ詳しさで、まだの所は章の目安だけ出す。
// 行ごとに ch(第何章ごろか、1〜9)を付ける。名前・絵は出さない。
export function hints(s, id) {
  const m = MATERIALS[id], r = RECIPES[id], rows = [];
  if (m) {
    const tiers = new Set();
    for (const [aid, a] of Object.entries(AREAS)) {
      for (const [type, t] of Object.entries(a.nodes)) {
        const [node, tool] = NODE_NAME[type], free = t.none.includes(id), withTool = Object.entries(t).some(([k, l]) => k !== 'none' && k !== 'cycle' && k !== 'hidden' && l.includes(id));
        const cyc = t.cycle?.includes(id);
        const hid = t.hidden?.includes(id);
        if (!free && !withTool && !cyc && !hid) continue;
        if (s.visited[aid]) {
          const wcond = m.weather ? `・${G.weatherName(m.weather)}のときだけ` : '';
          rows.push({ kind: '採取', where: `${REGIONS[AREAS[aid].region].name} ・ ${AREAS[aid].name}`, how: `${node}${cyc ? '(2周目以降)' : hid ? `(隠し${hiddenCond(m.hidden || {})})` : m.hard ? `(${m.hard.need}が要る)` : free ? '' : `(${tool}が要る)`}${wcond}`, ch: AREAS[aid].tier + 1 });
        } else tiers.add(AREAS[aid].tier);
      }
    }
    if (tiers.size) {
      const ch = Math.min(...tiers) + 1;
      const wcond = m.weather ? `・${G.weatherName(m.weather)}のときだけ` : '';
      rows.push({ kind: '採取', where: '', how: `第${ch}章ごろの地方で採れる${wcond}${m.source === 'cycle' ? '(2周目以降)' : ''}${m.source === 'hidden' ? `(隠し${hiddenCond(m.hidden || {})})` : ''}`, ch });
    }
    const meet = eid => Object.entries(AREAS).filter(([, a]) => a.boss === eid || a.elite === eid || a.enemies.some(g => g.includes(eid))).map(([aid]) => aid);
    for (const [eid, e] of Object.entries(ENEMIES)) {
      const rare = e.rare === id;
      if (!rare && !e.drops.includes(id)) continue;
      const where = meet(eid), seen = where.some(a => s.visited[a]);
      if (seen) {
        rows.push({ kind: rare ? '専用の落とし物' : '落とし物', who: e.name, where: [...new Set(where.map(a => s.visited[a] ? `${REGIONS[AREAS[a].region].name} ・ ${AREAS[a].name}` : `${REGIONS[AREAS[a].region].name}の地方(まだ行っていない場所)`))].slice(0, 4).join(' / '), how: rare ? (e.boss || e.elite ? '倒すと必ず' : 'まれに落とす') : '倒すと落とす', ch: Math.min(...where.map(a => AREAS[a].tier)) + 1 });
      } else {
        const ch = Math.min(...where.map(a => AREAS[a].tier)) + 1;
        rows.push({ kind: rare ? '専用の落とし物' : '落とし物', where: '', how: `第${ch}章ごろの地方の敵が${rare ? '落とすことがある' : '落とす'}`, ch });
      }
    }
    if (!rows.length) rows.push({ kind: 'ほか', where: '', how: `第${m.tier + 1}章ごろの地方で手に入る`, ch: m.tier + 1 });
  }
  if (r) {
    if (r.spark && s.seen[r.spark]) rows.push({ kind: '調合', where: '', how: `「${defOf(r.spark).name}」を手に入れるとひらめく${r.cycle ? '（2周目以降）' : ''}`, ch: r.tier + 1 });
    else rows.push({ kind: '調合', where: '', how: `第${r.tier + 1}章ごろにひらめく品${r.cycle ? '（2周目以降）' : ''}`, ch: r.tier + 1 });
  }
  return rows;
}
/** その品を手に入れられそうな、いちばん早い章(1〜9) */
export const hintChapter = (s, id) => Math.min(...hints(s, id).map(x => x.ch));

// ---- 看板の3品の連鎖の案内(図鑑用。表示だけ) ----
// まだ作っていない看板の品に要る中間素材を、段最大の場合の個数と手持ちの数で出す。
// chainGuide(s, recipeId) の計算をそのまま使い、作り終えた品の分は案内から外れる。
// 品の名前はレシピを知っているものだけ出し、まだのものは「第N章ごろにひらめく品」でまとめる
// (未入手の品のヒントの流儀と同じ)。陽鏡を先に作るすすめは、陽鏡のレシピを知っているときだけ出す。
export function chainGuideHint(s, recipeId) {
  const g = G.chainGuide(s, recipeId);
  if (!g) return null;
  const named = g.others.filter(o => s.recipes.includes(o.id));
  const anon = {};
  for (const o of g.others) if (!s.recipes.includes(o.id)) { const ch = RECIPES[o.id].tier + 1; anon[ch] = (anon[ch] || 0) + 1; }
  const anonText = Object.entries(anon).map(([ch, n]) => `第${ch}章ごろにひらめく品が${n}品`).join('・');
  const parts = g.mids.map(m => `${m.name}があと${m.need}個(手持ち${m.have}個)`).join('・');
  const short = g.mids.some(m => m.short);
  const tail = `${short ? '足りない分は中間素材を調合すれば補える。' : ''}`;
  const text = named.length === g.others.length
    ? `まだの看板「${named.map(o => o.name).join('」「')}」には、${parts}要る(段最大の場合の目安)。${tail}`
    : `まだの看板の品には、${parts}要る(段最大の場合の目安)。${tail}${named.length ? `（「${named.map(o => o.name).join('」「')}」のほか、${anonText}ある）` : `（${anonText}ある）`}`;
  return { text, short, order: recipeId !== 'sunmirror' && named.some(o => o.id === 'sunmirror') };
}
/** 看板の3品の連鎖の案内の HTML(図鑑の詳細用)。なければ '' */
export const chainGuideHtml = (s, recipeId) => {
  const t = chainGuideHint(s, recipeId);
  if (!t) return '';
  return `<h4>看板の3品の連鎖</h4><p class="${t.short ? 'warn' : 'sub'}">${t.text}</p>${t.order ? '<p class="sub">陽鏡は戦いの道具で、主との戦いで要る。先に装備を作ると砂金の延べを使い切って陽鏡の段が上がらなくなることがあるので、陽鏡を先に作るのがおすすめ。</p>' : ''}`;
};
/** 看板の3品の連鎖の案内の短い行(図鑑の一覧の ???カード用)。中間素材の名前とあと○個だけ。
    手持ちの数・不足の文言・順序のすすめ・ほかの品の名前は出さない。看板以外・3品とも作り終えたら null */
export function chainGuideCard(s, recipeId) {
  const g = G.chainGuide(s, recipeId);
  if (!g) return null;
  return `看板の連鎖: ${g.mids.map(m => `${m.name}があと${m.need}個`).join('・')}`;
}

/** まだ見ていない品の詳細。名前と絵は出さず、ヒントだけ出す */
export function unseenDetail(s, id) {
  const m = MATERIALS[id], r = RECIPES[id], hs = hints(s, id);
  const qmark = size => `<span style="display:inline-block;width:${size}px;height:${size}px;line-height:${size}px;text-align:center;font-size:${Math.round(size * 0.6)}px;font-weight:bold;color:#8a7a5a;border:2px dashed #c9a878;border-radius:10px;background:#fff;flex:none;margin-right:8px">?</span>`;
  return `<div class="row">${qmark(56)}<div><h3>???</h3><span class="sub">${m ? '素材' : KIND_LABEL[r.kind]} ・ まだ見ていない品</span></div></div>
    <p class="sub">手に入れたことがない品。名前は手に入れてから分かる。</p>
    ${hs.length ? `<h4>手に入りそうな所</h4><ul class="src">${hs.map(x => `<li><span class="tag">${x.kind}</span> ${x.who ? `<b>${x.who}</b> ` : ''}${x.how}${x.where ? `<br><span class="sub">${x.where}</span>` : ''}</li>`).join('')}</ul>` : ''}
    ${chainGuideHtml(s, id)}`;
}

export function detail(s, id) {
  const m = MATERIALS[id], r = RECIPES[id], src = sources(s, id);
  const els = Object.entries(elemsOf(id)).map(([e, v]) => `<span class="tag ${e}">${ELEMS.find(x => x.id === e).name}${v}</span>`).join('');
  const cats = catsOf(id).map(c => CATS[c]).join('・');
  const have = s.inv.filter(i => i.id === id), best = have.length ? Math.max(...have.map(i => i.q)) : null;
  const made = r ? `<h4>調合で作る</h4><p>${s.recipes.includes(id) ? r.rings.filter(g => g.ess).map(g => needLabel(g.need)).join(' + ') + ' ほか' : 'まだ覚えていない'}${r.spark ? `<br><span class="sub">「${needLabel(r.spark)}」を手に入れるとひらめく${r.cycle ? '（2周目以降）' : ''}</span>` : ''}</p>` : '';
  const uses = Object.entries(RECIPES).filter(([, x]) => x.rings.some(g => g.need === id));
  const known = uses.filter(([k]) => s.recipes.includes(k)), sparks = uses.filter(([k, x]) => x.spark === id && !s.recipes.includes(k));
  return `<div class="row">${img(id, 'big')}<button class="fav ${s.fav[id] ? 'on' : ''}" data-act="fav" data-arg="${id}">★</button><div><h3>${defOf(id).name}</h3><span class="sub">${m ? cats : KIND_LABEL[r.kind]}</span><br>${els}</div></div>
    <p class="sub">持っている数 ${have.length}${best !== null ? ` ・ いちばん高い品質 <span class="q">${best}</span>` : ''}</p>
    ${src.length ? `<h4>手に入る所</h4><ul class="src">${src.map(x => `<li><span class="tag">${x.kind}</span> ${x.who ? `<b>${x.who}</b> ` : ''}${x.how}<br><span class="sub">${x.where}</span></li>`).join('')}</ul>` : ''}
    ${m?.source === 'gather' || m?.source === 'side' ? '<p class="sub">その地図の宝箱からも出る。</p>' : ''}${made}
    ${chainGuideHtml(s, id)}
    ${known.length ? `<h4>これを使うレシピ</h4><p>${known.map(([, x]) => x.name).join('、')}</p>` : ''}
    ${sparks.length ? `<h4>ひらめきを待つレシピ</h4><p class="sub">${sparks.map(([, x]) => (x.tier <= s.chapter ? `「${x.name}」` : 'まだ見ぬ品')).join('、')}</p>` : ''}
    ${catsOf(id).length ? `<p class="sub">「${cats}」の欄にはどのレシピでも入る。</p>` : ''}`;
}

/** 未入手一覧の検索語に足す、レシピの環で要る品とひらめき品の名前。品自身の名前は入れない
    (「砂金の延べ」で砂金の延べそのものの ???カードが当たらないようにする)。素材には環がないので [] */
export const ringSearchWords = id => {
  const r = RECIPES[id];
  if (!r) return [];
  return [...r.rings.map(g => needLabel(g.need)), ...(r.spark ? [needLabel(r.spark)] : [])];
};

const FILTERS = [['all', 'すべて'], ['material', '素材'], ['made', '作った品'], ['rare', '敵の専用品'], ['side', '寄り道の品'], ['cycle', '周回の品'], ['fav', '★お気に入り'], ['unseen', 'まだ見ていない品']];
/** 絞り込みの条件。'fav' は見た品のうちお気に入り、'unseen' はまだ見ていない品 */
const matchCat = (s, id, cat) => {
  const m = MATERIALS[id];
  if (cat === 'material') return !!m;
  if (cat === 'made') return !m;
  if (cat === 'fav') return !!s.fav[id];
  if (cat === 'rare') return m?.source === 'rare';
  if (cat === 'side') return m?.source === 'side';
  if (cat === 'cycle') return m?.source === 'cycle';
  if (cat === 'unseen') return !s.seen[id];
  return true;
};
/** 絞り込みごとの分母。お気に入りと未入手には分母がない */
const catTotal = cat => {
  if (cat === 'all') return ALL.length;
  if (cat === 'material') return Object.keys(MATERIALS).length;
  if (cat === 'made') return Object.keys(RECIPES).length;
  if (cat === 'rare' || cat === 'side' || cat === 'cycle') return Object.values(MATERIALS).filter(m => m.source === cat).length;
  return null;
};
const TRAIT_FILTERS = [['all', 'すべて'], ['basic', '基本の特性'], ['side', '寄り道の特性'], ['secret', '秘境の特性'], ['cycle', '周回の特性'], ['fusion', '合成の特性'], ['unseen', 'まだ見ていない特性']];
/** 絞り込みごとの分母。未入手には分母がない */
const traitTotal = cat => cat === 'all' ? TRAIT_IDS.length : cat === 'unseen' ? null : TRAIT_IDS.filter(t => traitCat(t) === cat).length;
export function codexView(s, view) {
  view.cat ||= 'all'; view.q ||= ''; view.tmode ||= 'item'; view.tcat ||= 'all'; view.trank ||= ''; view.ecat ||= 'all';
  const got = ALL.filter(id => s.seen[id]);
  const seenT = s.traitSeen || {};
  const traitSeenCount = Object.keys(seenT).length;
  const foeSeen = s.foeSeen || {};
  const foeSeenCount = Object.keys(foeSeen).length;
  const isTrait = view.tmode === 'trait';
  const isEnemy = view.tmode === 'enemy';
  const hintCache = new Map();
  const hintOf = id => { if (!hintCache.has(id)) hintCache.set(id, hints(s, id)); return hintCache.get(id); };
  const hintCh = id => Math.min(...hintOf(id).map(x => x.ch));
  const qmark = `<span style="display:inline-block;width:36px;height:36px;line-height:36px;text-align:center;font-size:22px;font-weight:bold;color:#8a7a5a;border:2px dashed #c9a878;border-radius:10px;background:#fff;flex:none">?</span>`;
  const list = () => {
    const q = fold(view.q);
    if (isTrait) return traitList(q);
    if (isEnemy) return enemyList(q);
    if (view.cat === 'unseen') {
      const hit = ALL.map((id, i) => ({ id, i })).filter(({ id }) => !s.seen[id] && (!q || fold([(MATERIALS[id] ? '素材' : KIND_LABEL[RECIPES[id].kind]), ...hintOf(id).flatMap(x => [x.kind, x.who || '', x.how, x.where]), ...ringSearchWords(id)].join(' ')).includes(q)));
      hit.sort((a, b) => hintCh(a.id) - hintCh(b.id) || a.i - b.i);
      return hit.map(({ id }) => { const card = chainGuideCard(s, id); return `<div class="card ${view.pick === id ? 'on' : ''}" data-act="book" data-arg="${id}">${qmark}<div><b>???</b><br><span class="sub">第${hintCh(id)}章ごろ</span>${card ? `<br><span class="sub">${card}</span>` : ''}</div></div>`; }).join('') || (q ? '<p class="sub">見つからない。ヒントの言葉（第○章ごろ・採れる・落とす）や要る素材の名前で探してみる。</p>' : '<p class="sub">まだ見ていない品はない。全部そろえた。</p>');
    }
    const hit = got.filter(id => {
      if (!matchCat(s, id, view.cat)) return false;
      // 名前・分類・落とす敵・手に入る地図の名前で引ける
      return !q || fold([defOf(id).name, ...catsOf(id).map(c => CATS[c]), ...sources(s, id).map(x => (x.who || '') + x.where)].join(' ')).includes(q);
    });
    return hit.map(id => `<div class="card ${view.pick === id ? 'on' : ''}" data-act="book" data-arg="${id}">${img(id)}<div><b>${defOf(id).name}</b></div></div>`).join('') || '<p class="sub">見つからない。手に入れたことのある品だけが載る。</p>';
  };
  // ---- 特性の一覧: 見た特性は名前・ランク・効果、まだの特性は ??? で分類だけ ----
  const traitCount = cat => cat === 'unseen' ? TRAIT_IDS.length - traitSeenCount : TRAIT_IDS.filter(t => seenT[t] && (cat === 'all' || traitCat(t) === cat)).length;
  const rankCount = r => TRAIT_IDS.filter(t => seenT[t] && TRAITS[t].rank === r).length;
  const traitList = q => {
    const hit = TRAIT_IDS.filter(t => {
      const isSeen = !!seenT[t];
      if (view.tcat === 'unseen') { if (isSeen) return false; }
      else {
        if (!isSeen) return false;
        if (view.tcat !== 'all' && traitCat(t) !== view.tcat) return false;
        if (view.trank && String(TRAITS[t].rank) !== view.trank) return false;
      }
      if (!q) return true;
      // 見た特性は名前・効果・分類・付く品の系統で、まだの特性は分類だけで引ける
      const words = isSeen ? [TRAITS[t].name, TRAITS[t].desc, TRAIT_CAT_LABEL[traitCat(t)], ...traitOrigin(s, t).map(x => x.kind + x.text)] : [TRAIT_CAT_LABEL[traitCat(t)]];
      return fold(words.join(' ')).includes(q);
    });
    hit.sort((a, b) => TRAIT_CAT_ORDER[traitCat(a)] - TRAIT_CAT_ORDER[traitCat(b)] || TRAITS[a].rank - TRAITS[b].rank || TRAITS[a].name.localeCompare(TRAITS[b].name, 'ja'));
    return hit.map(t => seenT[t]
      ? `<div class="card ${view.pick === t ? 'on' : ''}" data-act="book" data-arg="${t}"><div><b>${TRAITS[t].name}</b> <span class="sub">ランク${TRAITS[t].rank}</span><br><span class="sub">${TRAITS[t].desc}</span></div></div>`
      : `<div class="card ${view.pick === t ? 'on' : ''}" data-act="book" data-arg="${t}">${qmark}<div><b>???</b><br><span class="sub">${TRAIT_CAT_LABEL[traitCat(t)]}</span></div></div>`).join('')
      || (q ? '<p class="sub">見つからない。名前・効果・分類で探してみる。</p>' : view.tcat === 'unseen' ? '<p class="sub">まだ見ていない特性はない。全部そろえた。</p>' : '<p class="sub">見つからない。見たことがある特性だけが載る。</p>');
  };
  const catCount = cat => cat === 'unseen' ? ALL.length - got.length : got.filter(id => matchCat(s, id, cat)).length;
  // ---- 敵の一覧: 見た敵は名前・弱点、まだの敵は ??? で章の目安だけ ----
  const ENEMY_FILTERS = [['all', 'すべて'], ['seen', '見た敵'], ['unseen', 'まだ見ていない敵']];
  /** 絞り込みごとの分母。未入手には分母がない */
  const enemyTotal = cat => cat === 'unseen' ? null : ENEMY_IDS.length;
  const enemyCount = cat => cat === 'unseen' ? ENEMY_IDS.length - foeSeenCount : foeSeenCount;
  const enemyList = q => {
    const hit = foeSorted.filter(id => {
      const isSeen = !!foeSeen[id];
      if (view.ecat === 'seen' && !isSeen) return false;
      if (view.ecat === 'unseen' && isSeen) return false;
      if (view.ecat === 'all' && !isSeen) return false;
      if (!q) return true;
      // 見た敵は名前・弱点・落とし物・章の目安で、まだの敵は章の目安だけで引ける
      const e = ENEMIES[id];
      const words = isSeen ? [e.name, G.weakText(s, id), ...e.drops.map(d => (s.seen || {})[d] ? defOf(d).name : ''), `第${foeChapter(id)}章ごろ`] : [`第${foeChapter(id)}章ごろ`];
      return fold(words.join(' ')).includes(q);
    });
    return hit.map(id => foeSeen[id]
      ? `<div class="card ${view.pick === id ? 'on' : ''}" data-act="book" data-arg="${id}"><div><b>${ENEMIES[id].name}</b><br><span class="sub">${G.weakText(s, id)} ・ 第${foeChapter(id)}章ごろ${G.foeBountyReady(s, id) ? ' ・ <b>報奨あり</b>' : ''}</span></div></div>`
      : `<div class="card ${view.pick === id ? 'on' : ''}" data-act="book" data-arg="${id}">${qmark}<div><b>???</b><br><span class="sub">第${foeChapter(id)}章ごろ</span></div></div>`).join('')
      || (q ? '<p class="sub">見つからない。名前・弱点・章の目安で探してみる。</p>' : view.ecat === 'unseen' ? '<p class="sub">まだ戦っていない敵はない。全部の敵と戦った。</p>' : '<p class="sub">見つからない。戦ったことのある敵だけが載る。</p>');
  };
  const traitDetailHtml = view.pick ? (ENEMIES[view.pick] ? (foeSeen[view.pick] ? enemyDetail(s, view.pick) : unseenEnemyDetail(view.pick)) : TRAITS[view.pick] ? (seenT[view.pick] ? traitDetail(s, view.pick) : unseenTraitDetail(view.pick)) : (s.seen[view.pick] ? detail(s, view.pick) : unseenDetail(s, view.pick))) : null;
  return {
    list,
    html: `<div class="row"><input type="search" class="find" data-act="search" placeholder="${isTrait ? '名前・効果・分類で探す' : isEnemy ? '名前・弱点・章の目安で探す' : view.cat === 'unseen' ? '名前・分類・敵・場所・要る素材で探す' : '名前・分類・敵・場所で探す'}" value="${view.q.replace(/"/g, '&quot;')}"><div class="grow"></div><span class="sub">手に入れた品 <b class="q">${got.length}</b>/${G.codexTotal()} ・ 特性 <b class="q">${traitSeenCount}</b>/${G.traitTotal()} ・ 敵 <b class="q">${foeSeenCount}</b>/${G.foeTotal()} ・ レシピ ${s.recipes.length}</span></div>
      <div class="row"><div class="gauge" style="flex:1"><i class="avg" style="width:${Math.min(100, (isTrait ? traitSeenCount / G.traitTotal() : isEnemy ? foeSeenCount / G.foeTotal() : got.length / G.codexTotal()) * 100)}%"></i></div></div>
      <div class="row wrap chips"><button class="${!isTrait && !isEnemy ? 'main' : 'quiet'}" data-act="tmode" data-arg="item">品</button><button class="${isTrait ? 'main' : 'quiet'}" data-act="tmode" data-arg="trait">特性 ${traitSeenCount}/${G.traitTotal()}</button><button class="${isEnemy ? 'main' : 'quiet'}" data-act="tmode" data-arg="enemy">敵 ${foeSeenCount}/${G.foeTotal()}</button></div>
      ${isTrait || isEnemy ? '' : `<div class="row wrap"><span class="sub">図鑑のごほうび:</span>${G.CODEX_MILESTONES.map(m => { const has = !!s.codexClaim[m.id], can = !has && got.length >= m.need; return `<button class="small ${can ? 'main' : 'quiet'}" data-act="claim" data-arg="${m.id}" ${can ? '' : 'disabled'}>${m.id === 'cAll' ? '全部そろえた' : `${m.need}品`} ${has ? '受取済み' : `SP+${m.sp}`}</button>`; }).join('')}</div>`}
      ${isTrait
        ? `<div class="row wrap chips">${TRAIT_FILTERS.map(([k, n]) => { const total = traitTotal(k); return `<button class="${view.tcat === k ? 'main' : 'quiet'}" data-act="tcat" data-arg="${k}">${n} ${traitCount(k)}${total === null ? '' : `/${total}`}</button>`; }).join('')}</div>
      <div class="row wrap chips">${[['', 'ランクすべて'], ...[1, 2, 3, 4, 5, 6].map(r => [String(r), `ランク${r}`])].map(([k, n]) => `<button class="${view.trank === k ? 'main' : 'quiet'}" data-act="trank" data-arg="${k}">${n}${k === '' ? '' : ` ${rankCount(+k)}/${TRAIT_IDS.filter(t => TRAITS[t].rank === +k).length}`}</button>`).join('')}</div>`
        : isEnemy
        ? `<div class="row wrap chips">${ENEMY_FILTERS.map(([k, n]) => { const total = enemyTotal(k); return `<button class="${view.ecat === k ? 'main' : 'quiet'}" data-act="ecat" data-arg="${k}">${n} ${enemyCount(k)}${total === null ? '' : `/${total}`}</button>`; }).join('')}</div>`
        : `<div class="row wrap chips">${FILTERS.map(([k, n]) => { const total = catTotal(k); return `<button class="${view.cat === k ? 'main' : 'quiet'}" data-act="cat" data-arg="${k}">${n} ${catCount(k)}${total === null ? '' : `/${total}`}</button>`; }).join('')}</div>`}
      <div class="row grow" style="align-items:stretch"><div class="grow scroll grid two found">${list()}</div><div class="col scroll detail book">${traitDetailHtml || `<p class="sub">${isTrait ? '特性を選ぶと、効果と付く品の系統が見られる。' : isEnemy ? '戦ったことのある敵を選ぶと、弱点と落とし物が見られる。' : '品を選ぶと、どこの何から手に入るかが見られる。'}</p>`}</div></div>`,
  };
}

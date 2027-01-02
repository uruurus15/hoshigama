// ui.js — 画面の部品と、持ち物・装備・心得・調合・地図・設定の画面
import { MATERIALS, RECIPES, TRAITS, ENEMIES, levelable, lvOf, traitDesc, SKILLS, ELEMS, CATS, CAPS, FUSIONS, meets, effText } from './data.js';
import { evaluate, toolStats, autoPlace, whyNot, fits, pointsOf, defOf, elemsOf, itemElems, grantOf, catsOf, qScale, makeItem, statRows, RANKS, rankOf, nextRank } from './alchemy.js';
import { CHAPTERS, REGIONS, AREAS } from './world.js';
import * as G from './game.js';
import { GOAL_TEXT } from './gates.js';
import { iconURL } from './art.js';
import { sound, setVolume, getVolume, setMuted, isMuted } from './sound.js';
import { keyName, focusOn } from './input.js';
import { EFFECTS } from './data/effects.js';
import { codexView, fold } from './codex.js';
import { worldMapImage, SPOT } from './worldmap.js';
import { ringSVG, gauge } from './mixview.js';
import { gearTag, WEAPON_TYPES, ARMOR_TYPES, TOOL_TYPES, ARTS, GEAR_ELEM } from './data/gear.js';
/** 杖の品の、星くず突きの属性 */
const elemNote = it => (RECIPES[it.id]?.kind === 'weapon' ? `<p class="sub">この杖の星くず突き: ${GEAR_ELEM[it.elem || RECIPES[it.id].gelem]}属性</p>` : '');

export const $ = s => document.querySelector(s);
export const panel = () => $('#panel');
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function toast(text) { const d = document.createElement('div'); d.textContent = text; $('#toast').append(d); setTimeout(() => d.remove(), 3200); }
/** 相場倍率の表示。計算は小数第2位までなので、末尾の0だけ落として表示と計算を一致させる(×1.2 / ×1.17 / ×0.96) */
export const rateText = r => { const s = r.toFixed(2); return s.endsWith('0') ? s.slice(0, -1) : s; };
export function html(h) { panel().innerHTML = h; return panel(); }
/** data-act を持つ要素のクリックをまとめて受ける */
export function actions(root, map) {
  root.onclick = e => {
    const t = e.target.closest('[data-act]'); if (!t || t.disabled || !root.contains(t)) return;
    const fn = map[t.dataset.act]; if (!fn) return;
    // 自分の音を持つ操作(投入・取り出し・装備・購入・習得)は、ここでは鳴らさない
    const a = t.dataset.act;
    if (!['put', 'unput', 'next', 'stir', 'equip', 'buy', 'learn'].includes(a)) sound(a === 'close' || a === 'back' ? 'back' : a === 'cat' || a === 'psort' ? 'page' : 'ok');
    fn(t.dataset.arg, t);
  };
}
/** 描き直しても、一覧のスクロール位置を保つ */
function keep(root, render) {
  const pos = [...root.querySelectorAll('.scroll')].map(e => e.scrollTop);
  const next = render();
  [...next.querySelectorAll('.scroll')].forEach((e, i) => { e.scrollTop = pos[i] || 0; });
  return next;
}

const img = id => { const d = defOf(id); return `<img alt="" src="${iconURL(d.icon, d.color)}">`; };
const rankTag = q => { const n = nextRank(q), bonus = RANKS.findIndex(r => r[1] === rankOf(q)); return `<span class="tag later" title="${n ? `品質${n[0]}でランク${n[1]}になり、属性値がさらに+1` : '最高ランク'}">ランク${rankOf(q)}${bonus ? ` 属性+${bonus}` : ''}</span>`; };
/** 投入の音: いちばん強い属性で音色を変え、環がつながる・★が増えたら重ねる */
function putSound(it, was, now) {
  const el = Object.entries(itemElems(it)).sort((a, b) => b[1] - a[1])[0]?.[0] || 'wind';
  sound(`put_${el}`);
  const n = ev => ev.unlocked.filter(Boolean).length, t = ev => ev.tiers.reduce((a, b) => a + b, 0);
  if (n(now) > n(was)) sound('link', { after: 0.18 });
  if (t(now) > t(was)) sound('star', { after: 0.32 });
  if (now.great && !was.great) sound('gem', { after: 0.45 });
}
const elemTags = it => Object.entries(itemElems(it)).map(([e, v]) => `<span class="tag ${e}">${ELEMS.find(x => x.id === e).name}${v}</span>`).join('') + rankTag(it.q);
/** 装備の種類。調合のときに数値の内訳を出す */
const GEAR_KINDS = ['weapon', 'armor', 'charm'];
/** レシピの一覧に出す基礎値の幅(品質100のときの値) */
const baseRange = id => (GEAR_KINDS.includes(RECIPES[id].kind) ? `<br><span class="sub">基礎値 ${statRows(id).map(r => `${effText(r.k, r.min)}${r.max > r.min ? `〜${r.max}` : ''}`).join(' ・ ')}</span>` : '');
/** その品で起こせる効果の名前(品質や回数の環は除く) */
const fxNames = id => { const list = [...new Set(RECIPES[id].rings.map(r => r.k).filter(k => !['qual', 'uses', 'slot', 'make', 'idea'].includes(k)))]; return list.length ? `<br><span class="fx">${list.map(k => EFFECTS[k].name).join('・')}</span>` : ''; };
/** 中間素材の札: いつも持つ属性は実線、調合のしかたで付くもの(品質の上乗せ・素材効果)は点線 */
const madeTags = id => {
  const r = RECIPES[id];
  if (r.kind !== 'material') return '';
  const els = Object.entries(elemsOf(r.out)).map(([e, v]) => `<span class="tag ${e}">${ELEMS.find(x => x.id === e).name}${v}</span>`).join('');
  const g = RECIPES[r.out]?.grant;
  return `<br>${els}<span class="tag later" title="調合した品の品質ランクが上がるたびに、属性値が+1(${RANKS.slice(1).map(([q, n]) => `${n}=${q}`).join('・')})">品質ランクで属性+1〜+${RANKS.length - 1}</span>${g ? `<span class="tag later" title="この素材を装備などに練りこむと付く">素材効果: ${EFFECTS[g.k].name}</span>` : ''}`;
};
const lvText = (lv, t) => (lv > 1 && levelable(t) ? ` Lv${lv}` : '');
const traitTags = it => (it.traits || []).filter(t => TRAITS[t]).map(t => `<span class="tag ${TRAITS[t].rank >= 4 ? 'fused' : ''}" title="${traitDesc(t, lvOf(it, t))}">${TRAITS[t].name}${lvText(lvOf(it, t), t)}</span>`).join('');
/** 品の数値。採取道具は品質で伸びた値を出す */
const statsOf = it => (G.kindOf(it.id) === 'tool' ? toolStats(it) : it.stats);
/** 素材効果: 中間素材は自分の分、装備などは練りこまれた分 */
const grantList = it => { const own = grantOf(it); return own ? [own] : Object.entries(it.grants || {}); };
const grantTags = it => grantList(it).map(([k, v]) => `<span class="tag grant">${effText(k, v)}</span>`).join('');
const star = (s, id, key = 'fav') => `<button class="fav ${s[key][id] ? 'on' : ''}" data-act="${key}" data-arg="${id}" title="お気に入り">★</button>`;
const catText = id => catsOf(id).map(c => CATS[c]).join('・');
export const statText = st => Object.entries(st || {}).map(([k, v]) => effText(k, v)).join(' / ');
const KIND_NAME = { material: '素材', item: '道具', weapon: '杖', armor: '服', charm: '装飾', tool: '採取道具', companion: '仲間', part: '強化パーツ', explore: '探索道具', key: '大事な品' };
const KINDS = ['key', 'explore', 'material', 'item', 'weapon', 'armor', 'charm', 'tool', 'companion', 'part'];
const WORN = ['item', 'weapon', 'armor', 'charm', 'tool'];
const needName = n => CATS[n] || MATERIALS[n]?.name || RECIPES[n]?.name || n;

/** 同じ品(名前・品質・特性が同じ)をまとめる */
function stacks(list) {
  const m = new Map();
  for (const it of list) { const k = it.id + '|' + it.q + '|' + [...it.traits].sort().join() + JSON.stringify(it.tl || 0) + '|' + JSON.stringify(it.stats || 0) + JSON.stringify(it.grants || 0); (m.get(k) || m.set(k, []).get(k)).push(it); }
  return [...m.values()];
}
export function itemCard(s, it, extra = '', cls = '', count = 1) {
  const kind = G.kindOf(it.id);
  const rec = RECIPES[it.id];
  const sub = kind === 'material' ? `${elemTags(it)} <span class="sub">${catText(it.id)}</span>` : `<span class="sub">${kind === 'companion' ? `役割: ${G.ROLE_NAME[rec.role]}` : kind === 'part' ? `${G.PART_SLOTS.find(x => x[0] === rec.slot)[1]} ・ ${statText(statsOf(it))}` : statText(statsOf(it)) || KIND_NAME[kind]}</span>`;
  return `<div class="card ${cls}" ${extra}>${img(it.id)}<div><b>${esc(G.nameOf(it.id))}</b> <span class="q">${it.q}</span>${count > 1 ? ` <span class="count">×${count}</span>` : ''}${G.isUsed(s, it.uid) ? ' <span class="tag used">使用中</span>' : ''}${s.fav[it.id] ? ' <span class="favmark">★</span>' : ''}<br>${sub}<br>${grantTags(it)}${traitTags(it)}</div></div>`;
}

const head = (title, extra = '') => `<div class="row head"><h2>${title}</h2><div class="grow"></div>${extra}<button class="quiet" data-act="close">閉じる</button></div>`;
const chips = (act, list, cur) => `<div class="row wrap chips">${list.map(([id, n]) => `<button class="${cur === id ? 'main' : 'quiet'}" data-act="${act}" data-arg="${id}">${n}</button>`).join('')}</div>`;
const tabs = (cur, party) => `<div class="row tabs">${[['bag', '持ち物'], ['equip', '装備'], ...(party ? [['party', '仲間']] : []), ['skill', '錬金の心得'], ['request', '依頼'], ['market', '相場'], ['book', '図鑑'], ['goal', '目標']].map(([id, n]) => `<button class="${cur === id ? 'main' : 'quiet'}" data-act="tab" data-arg="${id}">${n}</button>`).join('')}</div>`;

// ---------- 持ち物・装備・心得・目標 ----------
export function openMenu(ctx, tab = 'bag') {
  const s = ctx.state();
  const view = { filter: 'all', sort: 'name', sel: null, slot: 'all', ch: Math.max(0, s.chapter), group: 'all', ally: null };
  const hasParty = () => s.recipes.some(id => RECIPES[id].kind === 'companion') || s.inv.some(i => G.kindOf(i.id) === 'companion');
  let root = panel();
  const bag = () => {
    const list = s.inv.filter(i => view.filter === 'all' || (view.filter === 'fav' ? s.fav[i.id] : G.kindOf(i.id) === view.filter));
    const groups = stacks(list).sort((a, b) => view.sort === 'q' ? b[0].q - a[0].q : KINDS.indexOf(G.kindOf(a[0].id)) - KINDS.indexOf(G.kindOf(b[0].id)) || G.nameOf(a[0].id).localeCompare(G.nameOf(b[0].id), 'ja') || b[0].q - a[0].q);
    const it = G.find(s, view.sel), b = G.bonuses(s);
    const detail = it ? `<h3>${esc(G.nameOf(it.id))} <span class="q">品質${it.q}</span></h3><p class="sub">${esc(RECIPES[it.id]?.desc || catText(it.id))}</p>${elemNote(it)}${G.kindOf(it.id) === 'material' ? `<p>${elemTags(it)}</p>` : `<p>${statText(statsOf(it))}</p>`}${grantList(it).length ? `<p><span class="sub">素材効果</span> ${grantTags(it)}</p>` : ''}<p>${(it.traits || []).map(t => `<span class="tag">${TRAITS[t].name}${lvText(lvOf(it, t), t)}</span> <span class="sub">${traitDesc(t, lvOf(it, t))}</span>`).join('<br>')}</p>
      <p>${star(s, it.id)} <span class="sub">お気に入りの品は、おまかせ投入とジェム還元に使われない。</span></p>
      ${b.dup ? '<p class="sub">アトリエの複製釜で、ジェムに還したり複製したりできる。</p>' : ''}` : '<p class="sub">品を選ぶと詳しく見られる。</p>';
    return `${chips('filter', [['all', 'すべて'], ['fav', '★お気に入り'], ...KINDS.map(k => [k, KIND_NAME[k]])], view.filter)}
      <div class="row"><span class="sub">${list.length}個</span><div class="grow"></div><button class="quiet" data-act="sort">並び: ${view.sort === 'q' ? '品質の高い順' : '種類と名前'}</button></div>
      <div class="row grow" style="align-items:stretch"><div class="grow scroll grid">${groups.map(g => itemCard(s, g[0], `data-act="sel" data-arg="${g[0].uid}"`, g.some(i => i.uid === view.sel) ? 'on' : '', g.length)).join('') || '<p class="sub">この種類はまだ持っていない。</p>'}</div><div class="col scroll detail">${detail}</div></div>`;
  };
  const equip = () => {
    const st = G.heroStats(s), slots = [['all', 'すべて'], ['weapon', '杖'], ['armor', '服'], ['charm', '装飾'], ['item', `戦いの道具 ${s.pouch.filter(Boolean).length}/${G.pouchSize(s)}`], ['tool', '採取道具']];
    const list = s.inv.filter(i => (view.slot === 'all' ? WORN.includes(G.kindOf(i.id)) : G.kindOf(i.id) === view.slot)).sort((a, b) => WORN.indexOf(G.kindOf(a.id)) - WORN.indexOf(G.kindOf(b.id)) || b.q - a.q);
    const worn = view.slot === 'all' ? [...Object.values(s.equip), ...s.pouch, ...Object.values(s.tools)] : view.slot === 'item' ? s.pouch : view.slot === 'tool' ? Object.values(s.tools) : [s.equip[view.slot]];
    const passive = Object.entries(st.p).filter(([k]) => !['atk', 'def', 'hp', 'spd'].includes(k) && EFFECTS[k]).map(([k, v]) => effText(k, v));
    return `<p>Lv ${s.lv} ・ 体力 <b>${st.maxhp}</b> ・ 攻撃 <b>${st.atk}</b> ・ 防御 <b>${st.def}</b> ・ 素早さ <b>${Math.round(st.spd)}</b></p>
      <p class="sub">${passive.join(' / ') || '装備の特別な効果はまだない'}</p>
      ${chips('slot', slots, view.slot)}
      <div class="row worn">${worn.filter(Boolean).map(u => G.find(s, u)).filter(Boolean).map(i => `<span class="tag">${img(i.id)}${G.nameOf(i.id)} ${i.q}</span>`).join('') || '<span class="sub">何も付けていない</span>'}</div>
      <div class="scroll grow grid">${list.length ? stacks(list).map(g => { const i = g.find(x => worn.includes(x.uid)) || g[0]; return itemCard(s, i, `data-act="equip" data-arg="${i.uid}"`, worn.includes(i.uid) ? 'on' : '', g.length); }).join('') : '<p class="sub">まだ持っていない。調合で作ろう。</p>'}</div>
      <p class="sub">品を選ぶと付け外し。戦いの道具は使っても減らない。</p>`;
  };
  const skillCard = k => {
    const state = G.skillState(s, k);
    const label = { got: '習得済み', can: `SP ${k.cost}`, poor: `SP ${k.cost}(不足)`, need: `先に「${SKILLS.find(x => x.id === k.req)?.name}」`, locked: `第${k.ch + 1}章から` }[state];
    const d = k.eff.recipe ? RECIPES[k.eff.recipe] : null;
    return `<div class="card ${state === 'got' ? 'on' : state === 'can' ? '' : 'off'}" data-act="learn" data-arg="${k.id}">${d ? img(k.eff.recipe) : ''}<div><b>${k.name}</b><br><span class="sub">${d ? d.desc : k.desc}</span>${d ? fxNames(k.eff.recipe) : ''}<br><span class="tag">${label}</span></div></div>`;
  };
  const skill = () => {
    const caps = SKILLS.filter(k => k.group === 'cap' && k.ch <= s.chapter);
    const chain = `<div class="chain"><div class="node got"><b>${CAPS[0]}</b><small>はじめ</small></div>${caps.map(k => { const st = G.skillState(s, k); return `<i class="${st === 'got' ? 'got' : ''}"></i><div class="node ${st}" data-act="learn" data-arg="${k.id}"><b>${k.eff.cap}</b><small>${st === 'got' ? '取得' : st === 'locked' ? `第${k.ch + 1}章` : `SP${k.cost}`}</small></div>`; }).join('')}</div>`;
    const groups = [['all', 'すべて'], ['item', '道具'], ['material', '中間素材'], ['weapon', '杖'], ['armor', '服'], ['charm', '装飾'], ['tool', '採取道具'], ['art', '術']];
    const inGroup = (k, id) => (id === 'all' ? k.group !== 'cap' : k.group === id);
    const list = SKILLS.filter(k => inGroup(k, view.group)).sort((a, b) => a.ch - b.ch || a.cost - b.cost);
    return `<div class="row"><p>SP <b class="q">${s.sp}</b> <span class="sub">調合するとたまる。章が進むと取れる心得が増える。</span></p></div>
      <h3>品質の上限 — いま ${G.capOf(s)}</h3>${chain}
      ${chips('group', groups.map(([id, n]) => { const can = SKILLS.filter(k => inGroup(k, id) && G.skillState(s, k) === 'can').length; return [id, can ? `${n} <span class="badge">${can}</span>` : n]; }), view.group)}
      <div class="scroll grow grid">${list.filter(k => G.skillState(s, k) !== 'locked').map(skillCard).join('')}</div>`;
  };
  const request = () => {
    const rewardText = r => {
      const rate = G.marketRate(s, G.marketCatOf(r.item));
      return [`SP+${Math.round((r.reward.sp || 0) * rate)}`, r.reward.gem ? `ジェム+${Math.round(r.reward.gem * rate)}` : '', r.reward.recipe ? `レシピ「${RECIPES[r.reward.recipe].name}」のひらめき` : '', ...(r.reward.give || []).map(([id, n, q]) => `${G.nameOf(id)}×${n}(品質${q})`)].filter(Boolean).join(' / ');
    };
    const card = r => {
      const st = G.requestState(s, r), have = G.deliverableCount(s, r), giver = G.REQUEST_CHAINS.find(c => c.id === r.chain);
      const rate = G.marketRate(s, G.marketCatOf(r.item));
      const stateTag = { done: '<span class="tag">終えた</span>', open: '<span class="tag">受付中</span>', wait: '<span class="tag">前の依頼が残っている</span>', locked: `<span class="tag">第${r.ch + 1}章から</span>`, cycle: '<span class="tag">2周目から</span>' }[st];
      const rateTag = rate === 1 ? '' : `<span class="tag">${rate >= 1.2 ? '高騰中 ' : ''}相場 ×${rateText(rate)}</span>`;
      return `<div class="card ${st === 'done' ? 'on' : st === 'open' ? '' : 'off'}"><div><b>${r.title}</b> ${stateTag} ${rateTag}<br><span class="sub">${giver.giver}(${giver.title}) — ${r.text}</span><br><span>納める品: <b>${G.nameOf(r.item)}</b> 品質${r.q}以上 ×${r.n}${r.trait ? ` 特性「${TRAITS[r.trait].name}」付き` : ''} <span class="sub">(手持ちで納められるのは ${have} 個)</span></span><br><span class="sub">報酬: ${rewardText(r)}</span><br>${st === 'open' ? (have >= r.n ? `<button class="main" data-act="deliver" data-arg="${r.id}">納品する</button>` : '<span class="sub">まだ数が足りない。調合するか集めてこよう。</span>') : ''}</div></div>`;
    };
    const open = G.availableRequests(s);
    const done = G.REQUESTS.filter(r => G.requestState(s, r) === 'done');
    const rest = G.REQUESTS.filter(r => !open.includes(r) && !done.includes(r));
    const reps = G.repeatRequests(s);
    const repeatCard = r => {
      const have = G.deliverableCount(s, r);
      const rate = G.marketRate(s, G.marketCatOf(r.item));
      const rateTag = rate === 1 ? '' : `<span class="tag">${rate >= 1.2 ? '高騰中 ' : ''}相場 ×${rateText(rate)}</span>`;
      return `<div class="card"><div><b>${r.title}</b> <span class="tag">受付中</span> ${rateTag}<br><span class="sub">${r.giver} — ${r.text}</span><br><span>納める品: <b>${G.nameOf(r.item)}</b> 品質${r.q}以上 ×${r.n} <span class="sub">(手持ちで納められるのは ${have} 個)</span></span><br><span class="sub">報酬: ${rewardText(r)}</span><br>${have >= r.n ? `<button class="main" data-act="deliverRepeat" data-arg="${r.id}">納品する</button>` : '<span class="sub">まだ数が足りない。調合するか集めてこよう。</span>'}</div></div>`;
    };
    return `<p>村の人たちからの頼みごと。品を納めると SP やジェムがもらえ、終えるたびに次の頼みが届く。繰り返しの依頼は、旬の分類の品を何度でも納められる。<span class="sub">お気に入りや使用中の品は納められない。</span></p>
      ${G.REQUEST_CHAINS.map(c => `<p class="sub">${c.giver}(${c.title}) — ${c.desc}</p>`).join('')}
      <div class="scroll grow"><h3>受付中 (${open.length})</h3><div class="col">${open.map(card).join('') || '<p class="sub">いま受けられる依頼はない。物語を進めるか、前の依頼を終えよう。</p>'}</div>
      <h3>繰り返しの依頼 (${reps.length})</h3><div class="col">${reps.map(repeatCard).join('') || '<p class="sub">第1章は旬の分類がないので、繰り返しの依頼はまだない。第2章から出る。</p>'}</div>
      ${rest.length ? `<h3>まだ先の依頼 (${rest.length})</h3><div class="col">${rest.map(card).join('')}</div>` : ''}
      ${done.length ? `<h3>終えた依頼 (${done.length})</h3><div class="col">${done.map(card).join('')}</div>` : ''}</div>`;
  };
  const market = () => {
    const rows = G.MARKET_CATS.map(c => {
      const rate = G.marketRate(s, c);
      const arrow = rate >= 1.2 ? '↑' : rate > 1 ? '↗' : rate <= 0.8 ? '↓' : rate < 1 ? '↘' : '→';
      return `<tr><td>${CATS[c]}</td><td><b>×${rateText(rate)}</b></td><td>${arrow}</td><td class="sub">${G.marketReason(s, c)}</td></tr>`;
    }).join('');
    return `<p>いまの相場。第${s.chapter + 1}章の旬と${G.weatherName(s.weather)}の天気で決まる。同じ分類を納めたり還したりすると、この章のあいだ少し下がる。</p>
      <p class="sub">相場が高い分類の品を依頼で納めると、SP・ジェムの報酬が増える。相場が高い分類の品をジェムに還すと、少し多くもらえる。星降りの夜は、特性付きの品の還元がさらに増える。複製のコストと図鑑のごほうび、心得の価格は相場では変わらない。</p>
      <div class="scroll grow"><table class="keys"><tr><th>分類</th><th>倍率</th><th></th><th>理由</th></tr>${rows}</table></div>`;
  };
  const goal = () => {
    const ch = CHAPTERS[G.goalChapter(s)], next = SKILLS.find(k => k.group === 'cap' && !s.skills.includes(k.id) && k.ch <= s.chapter);
    return `<div class="scroll grow"><h3>${s.won ? 'すべての章を終えた' : ch.title}</h3><p>${s.won ? '品質999の道を、心ゆくまで極めよう。' : (G.gateKind(ch.key) === 'craft' ? `${ch.goal} — 品質 ${RECIPES[ch.key].need} 以上の「${RECIPES[ch.key].name}」を作る` : `${ch.goal} — ${GOAL_TEXT[ch.key]}`)}</p><p>いまの品質の上限: <b class="q">${G.capOf(s)}</b>${(s.ngp || 0) ? ` ・ いまは<b>${G.cycleLabel(s)}</b>。敵は周回ごとに少し強くなる(体力+25%/周回、攻撃・防御+10%/周回)。` : ''}</p>
      ${next ? `<p class="good">心得で上限 ${next.eff.cap} を取れる(SP ${next.cost})。</p>` : ''}
      ${['suncharm', 'sunstaff', 'sunmirror'].some(id => s.recipes.includes(id)) ? '<h3>第5章の看板の3品</h3><p>琥珀の耳飾り・陽炎の杖・陽鏡は、どれも砂金の延べを必須の環で使う。陽鏡は磨き硝子、陽炎の杖は琥珀油も要る。1品に砂金の延べをたくさん使うと、残りの品の段が上がらなくなる。陽鏡は戦いの道具で主との戦いで必要になるので、陽鏡を先に作るのがおすすめ。砂金の延べは1回の調合で2個できる。調合画面では、まだの看板の品に要る数と手持ちの数が見られる。</p>' : ''}
      <h3>先へ進む</h3><p>章の主は、話しかけるまで戦いにならない。倒さずに素通りして、先の地方へ行ける。行った地方の作り方や心得は覚えられる。品質の上限の心得は、倒した主の数だけ現れる。</p><p>身を守る品は、持っているだけでどこでも使える。水走りの舟板なら水辺、熱よけの靴なら溶岩、風渡りの羽なら裂け目と雲の上を渡れる。急流だけは舟でも渡れないので、凍らせる。</p><p>関門には、品を調合して開ける所と、その場の仕掛け(灯籠・筏・番人・鳴り石・水門)で開ける所がある。</p>
      <h3>品質のしくみ</h3><p>品質 = 投入した品の品質の<b>平均</b> + 調合の環の加算 + 引き継いだ特性の加算。上限を超えた分は切り捨て。<br>ただし<b>素材の平均の1.2倍</b>までは、心得の上限を超えて作れる。先の地方で良い素材を採ってくるほど、強い品になる。<br>作った中間素材をもう一度入れると、平均そのものが上がる。<br>品質が上限を30以上あふれると「<b>大成功</b>」になる。中間素材はもう1個でき、ほかの品はSPが1.5倍になる。心得「仕上げの技」を取ると、大成功に要るあふれが10ずつ(最大20)少なくなる。</p>
      <h3>戦いの心得</h3><p>心得には戦いのものもある。「研いだ技」はユノの攻撃を、「鍛えた体」はユノの体力と防御を上げる。装備や仲間とは別に、ユノそのものが強くなる。</p>
      <h3>杖・服・道具の型</h3><p>同じくらいの数値でも、型で戦い方や集め方が変わる。型は品の説明の【 】で分かる。</p>
      ${[['杖', WEAPON_TYPES], ['服', ARMOR_TYPES], ['採取道具', TOOL_TYPES]].map(([n, types]) => `<p><b>${n}</b><br>${Object.values(types).map(t => `${t.name}: ${t.desc}`).join('<br>')}</p>`).join('')}
      <p>杖の星くず突きの属性は、調合で入れた素材のうち、いちばん強い属性になる。敵の弱点に合わせて素材を選ぶと、傷が増えて崩しやすい。</p>
      <p><b>奥義を持つ杖</b>(戦いに4つ目の技が増える。品質ランクが高いほど強い)<br>${Object.entries(ARTS).map(([n, a]) => `${n} — ${a.name}(CC ${a.cost}): ${a.desc}`).join('<br>')}</p>
      <h3>依頼ボード</h3><p>ノートの「依頼」には、村や旅先の人たちからの頼みごとが並ぶ。品を納めると SP やジェムがもらえ、頼みを終えるたびに次の頼みが届く。章が進むと依頼主が増え、2周目以降にだけ現れる依頼主もいる。</p><p>第2章からは、旬の分類の品を納める繰り返しの依頼も並ぶ。何度でも納められるが、同じ分類を納め続けると、その章のあいだ相場が下がって報酬も減る。</p>
      <h3>相場</h3><p>分類ごとに相場があり、第何章かと天気で変わる。相場が高い分類の品を依頼で納めると SP・ジェムが増え、ジェムに還すときも少し多くもらえる。同じ分類を納めたり還したりし続けると、この章のあいだ少し下がる。周回を重ねると、相場の基準が少しずつ上がる。ノートの「相場」でいまの倍率が見られる。</p>
      <h3>よろず屋</h3><p>アトリエの休憩メニューから「よろず屋」に入れる。SPで素材を買える。価格は相場で変わる。売ることはできない。心得「値切り上手」を取ると、値段が10%ずつ(最大20%)安くなる。中間素材も並ぶ(手間賃で2倍)。看板の品に要る中間素材(砂金の延べ・琥珀油・磨き硝子)は第6章から並ぶ。</p>
      <h3>品質ランクと属性値</h3><p>品質でランクが決まり、ランクが上がるごとに素材の属性値が+1される: ${RANKS.map(([q, n], i) => `${n}(${q ? `${q}以上` : `${RANKS[1][0]}未満`}) +${i}`).join(' / ')}。</p>
      <h3>天気</h3><p>地図に入るたびに天気が変わる。雨の日は水場で多く採れて品質も上がり、霧の日は珍しい素材が出やすく、星降りの夜は特性が付きやすい。天気は画面の上に表示される。</p>
      <h3>仲間との絆</h3><p>仲間をパーティに入れて戦いに勝つと、その種類の仲間との絆が深まる。絆レベルが上がると体力・攻撃・防御が少しずつ上がる(レベル1ごとに+2%、最大レベル5で+10%)。レベル5になると役割ごとの特典が付く(守りは開幕に障壁、崩しは崩し値アップ、火の全体は火の威力アップ、回復は一度だけの復活、CC支援は開幕のCCアップ、氷の攻めは氷の威力アップ)。同じ系列(樫の・鋼の・星銀の・天の)のパーツを3つ付けると、さらに体力・攻撃・防御が+5%になる。仲間を作り直しても絆は消えない。周回を始めると、絆ははじめから育て直す。</p>
      <h3>寄り道の主</h3><p>${G.ELITE_TIER_TEXT}</p>
      <h3>討伐の報奨</h3><p>同じ敵を3回倒すと SP+20・ジェム+1、10回倒すとさらに SP+60・ジェム+2がもらえる。図鑑の「敵」で、戦ったことのある敵を選ぶと受け取れる。${G.foeBountyClaimedCount(s)}/${G.foeBountyTotal()}段階受け取り済み。周回を始めると、倒した回数も受け取りも数え直しになる。</p>
      <h3>周回限定の素材</h3><p>2周目以降は、訪れた地方で「めぐり」の素材が採れることがある。雨の日だけ、霧の日だけ、星降りの夜だけ採れるものもある。めぐりの素材には、2周目以降にしか付かない特性が付くことがあり、それを使うレシピもひらめく。</p>
      <h3>旅の功績</h3><p>調合や採取、戦い、依頼の納品、よろず屋での買い物、複製などを重ねると、功績がたまる。達成した功績はここで受け取ると SP がもらえる。${G.FEATS.filter(f => (s.featClaim || {})[f.id]).length}/${G.FEATS.length}件受け取り済み。</p>
      ${G.FEATS.map(f => { const cur = f.cur(s), done = cur >= f.goal, got = !!(s.featClaim || {})[f.id]; return `<p>${got ? '★' : done ? '☆' : '・'} ${f.title} — ${f.text} (${Math.min(cur, f.goal)}/${f.goal})${got ? ' 受け取り済み' : done ? ` <button data-act="claimFeat" data-arg="${f.id}">受け取る(SP ${f.sp})</button>` : ''}</p>`; }).join('')}
      <h3>操作</h3><table class="keys"><tr><td>歩く</td><td>矢印 / WASD / 左スティック(クリックでも歩ける)</td></tr><tr><td>走る</td><td>${keyName('run')} を押しながら</td></tr><tr><td>調べる・決定</td><td>${keyName('ok')}</td></tr><tr><td>全体地図</td><td>${keyName('map')}</td></tr><tr><td>ノート</td><td>${keyName('note')}</td></tr><tr><td>設定・戻る</td><td>${keyName('pause')} / ${keyName('back')}</td></tr></table></div>`;
  };
  const party = () => {
    const mine = s.inv.filter(i => G.kindOf(i.id) === 'companion').sort((a, b) => s.party.includes(b.uid) - s.party.includes(a.uid) || b.q - a.q);
    if (!G.find(s, view.ally)) view.ally = mine[0]?.uid ?? null;
    const it = G.find(s, view.ally), st = it && G.allyStats(s, it.uid);
    const parts = s.inv.filter(i => G.kindOf(i.id) === 'part').sort((a, b) => b.q - a.q);
    const effects = st ? Object.entries(st.p).filter(([k]) => !['atk', 'def', 'hp', 'spd'].includes(k) && EFFECTS[k]).map(([k, v]) => effText(k, v)) : [];
    const detail = it ? `<h3>${G.nameOf(it.id)} <span class="q">品質${it.q}</span></h3><p class="sub">${RECIPES[it.id].desc}</p>${elemNote(it)}
      <p>体力 <b>${st.maxhp}</b> ・ 攻撃 <b>${st.atk}</b> ・ 防御 <b>${st.def}</b> ・ 素早さ <b>${Math.round(st.spd)}</b></p><p class="sub">${effects.join(' / ') || '特別な効果はまだない'}</p>
      <p>絆 ${G.bondStars(s, it.id)} レベル<b>${G.bondLevel(s, it.id)}</b> <span class="sub">(いっしょに${G.bondPts(s, it.id)}回戦った${G.bondToNext(s, it.id) === null ? '・最高レベル' : `・次のレベルまであと${G.bondToNext(s, it.id)}戦`})</span></p>
      ${st.perk ? `<p class="good">絆の特典(レベル5): ${G.BOND_PERK_TEXT[st.perk]}</p>` : ''}
      ${st.set ? `<p class="good">同じ系列のパーツ3つ: 体力・攻撃・防御+5%</p>` : ''}
      <button class="main" data-act="member" data-arg="${it.uid}">${s.party.includes(it.uid) ? 'パーティから外す' : 'パーティに入れる'}</button>
      ${G.PART_SLOTS.map(([slot, label]) => { const own = G.find(s, s.parts[it.uid]?.[slot]); const list = parts.filter(i => RECIPES[i.id].slot === slot); return `<h4>${label} — ${own ? `${G.nameOf(own.id)} ${own.q}` : '未装着'}</h4><div class="col">${list.map(i => { const by = Object.entries(s.parts).find(([, m]) => Object.values(m).includes(i.uid))?.[0]; return itemCard(s, i, `data-act="part" data-arg="${i.uid}"`, own?.uid === i.uid ? 'on' : by ? 'off' : ''); }).join('') || '<p class="sub">まだ持っていない。</p>'}</div>`; }).join('')}` : '<p class="sub">調合で「仲間」を作ると、ここで編成できる。</p>';
    return `<p>パーティ ユノ + ${s.party.filter(Boolean).length}/${G.PARTY_SIZE} <span class="sub">仲間は役割に合わせて自分で動く。</span></p>
      <div class="row grow" style="align-items:stretch"><div class="col scroll" style="width:340px">${mine.map(i => `<div>${itemCard(s, i, `data-act="ally" data-arg="${i.uid}"`, i.uid === view.ally ? 'on' : '')}<p class="sub" style="margin:2px 4px 8px">絆 ${G.bondStars(s, i.id)} Lv${G.bondLevel(s, i.id)}${G.bondToNext(s, i.id) === null ? '' : ` ・ あと${G.bondToNext(s, i.id)}戦`}</p></div>`).join('') || '<p class="sub">まだ仲間はいない。</p>'}</div><div class="col scroll grow detail">${detail}</div></div>`;
  };
  let codex = null;
  const book = () => { codex = codexView(s, view); return codex.html; };
  const render = () => {
    const body = { bag, equip, party, skill, request, market, book, goal }[tab]();
    root = keep(root, () => html(`<div class="box full">${head('ノート', tabs(tab, hasParty()))}${body}</div>`));
    actions(root, {
      search: (_, el) => el.focus(), cat: id => { view.cat = id; render(); }, tmode: id => { view.tmode = id; view.pick = null; render(); }, tcat: id => { view.tcat = id; render(); }, trank: id => { view.trank = id; render(); }, ecat: id => { view.ecat = id; render(); }, book: id => { view.pick = id; render(); },
      close: () => ctx.close(), tab: id => { tab = id; view.sel = null; render(); }, filter: id => { view.filter = id; render(); }, sort: () => { view.sort = view.sort === 'q' ? 'name' : 'q'; render(); }, sel: uid => { view.sel = +uid; render(); }, slot: id => { view.slot = id; render(); }, group: id => { view.group = id; render(); },
      equip: uid => { const ok = G.equip(s, +uid); sound(ok ? 'equip' : 'deny'); if (!ok) toast(`戦いの道具は${G.pouchSize(s)}個まで。どれかを外そう`); ctx.save(); render(); },
      learn: id => { const k = SKILLS.find(x => x.id === id), st = G.skillState(s, k); if (G.learn(s, id)) { sound('learn'); toast(k.eff.cap ? `品質の上限が ${k.eff.cap} になった` : `心得「${k.name}」を習得した`); if (k.eff.cap) sound('levelup'); ctx.save(); } else if (st !== 'got') toast({ poor: 'SPが足りない', need: '前の心得が先に要る', locked: '物語を進めると取れる' }[st]); render(); },
      fav: id => { G.toggleFav(s, id); ctx.save(); render(); },
      deliver: id => {
        const r = G.deliver(s, id);
        if (!r.ok) { toast(r.why); return render(); }
        const rw = r.reward;
        toast(`「${r.req.title}」を納めた! SP+${rw.sp}${rw.gem ? ` ジェム+${rw.gem}` : ''}${rw.rate && rw.rate !== 1 ? ` 相場 ×${rateText(rw.rate)}` : ''}${rw.recipe ? ` レシピ「${RECIPES[rw.recipe].name}」をひらめいた!` : ''}${r.next ? ` 新しい依頼「${r.next.title}」が届いた` : ''}`);
        ctx.save(); render();
      },
      deliverRepeat: id => {
        const r = G.deliverRepeat(s, id);
        if (!r.ok) { toast(r.why); return render(); }
        const rw = r.reward;
        toast(`「${r.req.title}」を納めた! SP+${rw.sp}${rw.gem ? ` ジェム+${rw.gem}` : ''}${rw.rate && rw.rate !== 1 ? ` 相場 ×${rateText(rw.rate)}` : ''}`);
        ctx.save(); render();
      },
      claim: id => { const m = G.CODEX_MILESTONES.find(x => x.id === id); if (G.claimCodex(s, id)) { toast(`図鑑のごほうび: SP+${m.sp}を受け取った`); ctx.save(); } render(); },
      claimFeat: id => { const f = G.FEATS.find(x => x.id === id); if (G.claimFeat(s, id)) { toast(`功績「${f.title}」: SP+${f.sp}を受け取った`); ctx.save(); } render(); },
      claimBounty: id => { const t = G.claimFoeBounty(s, id); if (t) { toast(`「${ENEMIES[id].name}」の討伐の報奨: SP+${t.sp}・ジェム+${t.gem}を受け取った`); ctx.save(); } render(); },
      ally: uid => { view.ally = +uid; render(); },
      member: uid => { if (!G.toggleMember(s, +uid)) toast('仲間は二人まで。誰かを外そう'); ctx.save(); render(); },
      part: uid => { G.setPart(s, view.ally, +uid); ctx.save(); render(); },
    });
    // 打つたびに一覧だけを差し替える(入力欄は作り直さない)
    const find = root.querySelector('.find');
    if (find) find.oninput = () => { view.q = find.value; root.querySelector('.found').innerHTML = codex.list(); };
  };
  render();
}

// ---------- 調合 ----------
/** 素材を選ぶ画面の並び。[ボタンの名前, 環を受けて比べる関数を返す] */
const topRank = it => Math.max(0, ...(it.traits || []).map(t => TRAITS[t].rank));
const PICK_SORTS = {
  ring: ['属性値順', ring => (a, b) => pointsOf(ring, b.id) - pointsOf(ring, a.id) || b.q - a.q],
  q: ['品質順', () => (a, b) => b.q - a.q],
  name: ['名前順', () => (a, b) => G.nameOf(a.id).localeCompare(G.nameOf(b.id), 'ja') || b.q - a.q],
  trait: ['特性順', () => (a, b) => topRank(b) - topRank(a) || (b.traits || []).length - (a.traits || []).length || b.q - a.q],
};
/** 環に出す効果の文字。長い名前は略す */
const ringText = (r, tier) => (r.k === 'idea' ? 'ひらめき' : effText(r.k, r.v[Math.max(0, tier - 1)]));
/** 看板の3品の連鎖の案内。まだ作っていない看板の品に要る中間素材と手持ちの数を出す(表示だけ)。
    この調合で使う分を引いた残りも出し、足りなければ調合で補えることを添える */
const chainNote = (s, rid, placements, kept) => {
  const using = {};
  for (const p of placements.slice(kept)) using[p.item.id] = (using[p.item.id] || 0) + 1;
  const t = G.chainGuideText(s, rid, using);
  if (!t) return '';
  // 品質の内訳と同じ濃い箱に入れる(調合画面は地色がなく、裸の <p> だとフィールドの絵の上に直接出て読みにくいため)
  return `<div class="breakdown chainnote"><p class="${t.short ? 'warn' : 'sub'}">${t.main}</p>${t.order ? '<p class="sub">陽鏡は戦いの道具で、主との戦いで必要になる。先に装備を作ると砂金の延べを使い切って陽鏡の段が上がらなくなることがあるので、陽鏡を先に作るのがおすすめ。</p>' : ''}</div>`;
};

export function openMix(ctx, recipeId = null, rebuild = null) {
  const s = ctx.state();
  let rec = null, rid = null, placements = [], traits = [], sel = 0, kept = 0, kind = 'all', cat = 'all', query = '', pq = '', pqRing = 0, psort = 'ring', root = panel();
  const opts = () => ({ ...G.mixOpts(s, traits), keep: rebuild?.traits, keepTl: rebuild?.tl, minQuality: rebuild?.q });
  const have = id => s.inv.filter(i => i.id === id).length;
  /** そのレシピで作れる品の分類(中和剤・合金など) */
  const made2 = id => catsOf(RECIPES[id].out);
  const makers = c => s.recipes.filter(id => made2(id).includes(c));

  const list = () => {
    const made = s.inv.filter(i => i.mix && !G.isUsed(s, i.uid) && G.bonuses(s).rebuild && G.kindOf(i.id) !== 'material' && i.mix.placements.length < evaluate(i.mix.recipe, i.mix.placements, G.mixOpts(s)).usesMax);
    const ch = CHAPTERS[G.goalChapter(s)];
    if (!s.won && G.gateKind(ch.key) === 'craft' && s.recipes.includes(ch.key) && !G.openGates(s)[ch.key] && !list.seen) { kind = 'key'; }
    const inKind = id => (kind === 'all' ? true : kind === 'fav' ? !!s.favR[id] : RECIPES[id].kind === kind);
    const first = !list.seen; list.seen = true;
    const match = () => {
      const q = fold(query);
      // 探す言葉があるときは全部の分類から、品の名前・できる品の分類・要る素材の名前で引く。その分類を作るレシピを先に並べる
      const byCat = id => (q && made2(id).some(c => fold(CATS[c]).includes(q)) ? 1 : 0);
      return s.recipes.filter(id => (q ? byCat(id) || fold([RECIPES[id].name, ...RECIPES[id].rings.map(g => needName(g.need))].join(' ')).includes(q) : inKind(id) && (kind !== 'material' || cat === 'all' || made2(id).includes(cat))))
        .sort((a, b) => byCat(b) - byCat(a) || !!s.favR[b] - !!s.favR[a] || RECIPES[b].tier - RECIPES[a].tier);
    };
    const count = k => s.recipes.filter(id => RECIPES[id].kind === k).length;
    const cards = () => match().map(id => { const r = RECIPES[id]; return `<div class="card recipe k-${r.kind}" data-act="pick" data-arg="${id}">${img(id)}<div><b>${r.name}</b> ${gearTag(r) ? `<span class="tag">${gearTag(r)}</span>` : ''} ${star(s, id, 'favR')} ${!s.won && ch.key === id ? '<span class="tag">目標</span>' : ''}${have(id) ? `<span class="count">所持${have(id)}</span>` : ''}<br>${made2(id).map(c => `<span class="tag">${CATS[c]}</span>`).join('')}${madeTags(id)}<br><span class="sub">${r.desc}</span>${GEAR_KINDS.includes(r.kind) ? baseRange(id) : fxNames(id)}<br><span class="sub">${r.rings.filter(g => g.ess).map(g => needName(g.need)).join(' + ')}${s.made[id] ? ` ・ 最高 ${s.made[id]}` : ''}</span></div></div>`; }).join('') || `<p class="sub">${kind === 'fav' ? 'レシピの ★ を押すと、ここに並ぶ。' : 'この種類のレシピはまだない。心得で覚えるか、素材を手に入れてひらめこう。'}</p>`;
    root = keep(root, () => html(`<div class="box full mix list">${head('調合 — 何を作る?', `<input type="search" class="find" data-act="search" placeholder="品・素材の名前や分類で探す" value="${esc(query)}"><span>品質の上限 <span class="q">${G.capOf(s)}</span></span>`)}
      ${chips('kind', [['all', `すべて ${s.recipes.length}`], ['fav', '★お気に入り'], ...KINDS.filter(count).map(k => [k, `${KIND_NAME[k]} ${count(k)}`]), ...(G.bonuses(s).rebuild ? [['rebuild', `リビルド ${made.length}`]] : [])], kind)}
      ${kind === 'material' ? chips('cat', [['all', 'すべての分類'], ...Object.entries(CATS).filter(([c]) => makers(c).length).map(([c, n]) => [c, `${n} ${makers(c).length}`])], cat) : ''}
      <div class="grow scroll"><div class="grid">${kind === 'rebuild' ? made.map(i => itemCard(s, i, `data-act="rebuild" data-arg="${i.uid}"`)).join('') || '<p class="sub">回数の残っている品がない。</p>'
        : cards()}</div></div></div>`));
    actions(root, { search: (_, el) => el.focus(), close: () => ctx.close(), favR: id => { G.toggleFav(s, id, 'favR'); ctx.save(); list(); }, cat: c => { cat = c; query = ''; root.querySelector('.find').value = ''; root.querySelector('.scroll').scrollTop = 0; list(); }, kind: k => { kind = k; cat = 'all'; query = ''; root.querySelector('.find').value = ''; root.querySelector('.scroll').scrollTop = 0; list(); }, pick: id => start(id), rebuild: uid => start(G.find(s, +uid).mix.recipe, G.find(s, +uid)) });
    const find = root.querySelector('.find');
    find.oninput = () => { query = find.value; root.querySelector('.grid').innerHTML = cards(); };
    if (first) focusOn(root, '.card'); // 開いた直後は決定を押すだけで作り始められるように
  };

  const start = (id, item = null) => {
    rid = id; rec = RECIPES[id]; rebuild = item; traits = item ? item.traits.slice() : [];
    placements = item ? item.mix.placements.map(p => ({ ring: p.ring, item: p.item })) : [];
    pq = ''; pqRing = 0;
    kept = placements.length; sel = 0; render();
  };

  /** 片方だけそろっている合成特性のうち、相手を見たことがあるもの */
  const fuseHints = pool => {
    const near = [];
    for (const [c, a, b] of FUSIONS) {
      if (TRAITS[c].ch > s.chapter) continue;
      if (pool.includes(c)) continue;
      const has = x => (TRAITS[c].exact ? (pool.includes(x) ? x : null) : meets(pool, x)), ma = has(a), mb = has(b), have = ma || mb, other = ma ? b : a;
      if (have && (s.traitSeen[other] || TRAITS[other].from)) near.push(`${TRAITS[have].name} + ${TRAITS[other].name} → <b>${TRAITS[c].name}</b>`);
    }
    return near.length ? `<p class="sub">合成の手がかり: ${near.slice(0, 3).join(' ・ ')}</p>` : '';
  };

  const render = () => {
    const ev = evaluate(rid, placements, opts());
    const ring = rec.rings[sel];
    const usedIds = new Set(placements.map(p => p.item.uid));
    const cands = G.ingredients(s).filter(i => !usedIds.has(i.uid) && fits(ring, i.id) && (!rebuild || i.uid !== rebuild.uid)).sort(PICK_SORTS[psort][1](ring));
    if (pqRing !== sel) { pqRing = sel; pq = ''; } // 環を移ったら探す言葉は消す
    const why = !ev.unlocked[sel] ? `この環は、ひとつ前の環の属性値が ${ring.link[1]} 以上になるとつながる。` : ev.uses >= ev.usesMax ? (ev.ready ? '投入回数を使い切った。' : '投入回数を使い切った。★の環が空いているので、どれかを ✕ で外そう。') : '';
    const inRing = placements.map((p, i) => ({ p, i })).filter(x => x.p.ring === sel);
    const count = !rebuild ? G.makeCount(s, rid, ev) : 1;
    // 名前・分類・属性・特性・素材効果のどれかで探す
    const textOf = it => fold([G.nameOf(it.id), catText(it.id), ...Object.keys(itemElems(it)).map(e => ELEMS.find(x => x.id === e).name), ...(it.traits || []).map(t => TRAITS[t].name), ...grantList(it).map(([k, v]) => effText(k, v))].join(' '));
    const pickCards = () => {
      if (!cands.length) return why ? '' : `<p class="sub">入れられる素材がない(${needName(ring.need)})。${RECIPES[ring.need] || CATS[ring.need] ? '採取するか、中間素材を調合しよう。' : '採取しよう。'}</p>`;
      const words = fold(pq).split(/\s+/).filter(Boolean);
      const hit = words.length ? cands.filter(i => { const t = textOf(i); return words.every(w => t.includes(w)); }) : cands;
      return stacks(hit).map(g => itemCard(s, g[0], `data-act="put" data-arg="${g[0].uid}"`, why ? 'off' : '', g.length)).join('') || '<p class="sub">その言葉に合う素材はない。</p>';
    };
    root = keep(root, () => html(`<div class="box full mix pot">${head(`${rec.name}${rebuild ? '(リビルド)' : ''}`, `<span>投入 <b>${ev.uses}</b>/${ev.usesMax}</span>${count > 1 ? `<span>できる数 <b>${count}</b></span>` : ''}`)}
      <div class="row grow" style="align-items:stretch">
        <div class="col" style="width:400px"><div class="grow rings">${ringSVG(rec, ev, sel, { need: needName, text: ringText, icons: k => placements.filter(p => p.ring === k).map(p => { const d = defOf(p.item.id); return iconURL(d.icon, d.color); }) })}</div>
          <div class="breakdown">品質 <span class="total">${Math.max(ev.quality, rebuild?.q || 0)}</span> / 上限 ${ev.cap}${ev.cap > ev.skillCap ? ` <span class="sub">(素材が良いので心得の上限${ev.skillCap}を超える)</span>` : ''}${rebuild && ev.quality < rebuild.q ? ' <span class="sub">(元の品質を保つ)</span>' : ''}${gauge(ev)}<span class="key avg">平均 ${ev.avg}</span>${ev.bestBonus ? ` + <span class="key best">最高 +${ev.bestBonus}</span>` : ''} + <span class="key rq">環 ${ev.ringQual}</span> + <span class="key tq">特性 ${ev.traitQual}</span>${ev.cut ? ` <span class="warn">(上限で ${ev.cut} 切り捨て)</span>` : ''}${ev.great ? ' <span class="good">大成功!</span>' : ''}${rec.kind === 'key' ? ` <span class="${ev.quality >= rec.need ? 'good' : 'warn'}">必要 ${rec.need}</span>` : ''}${rec.kind === 'material' ? '' : GEAR_KINDS.includes(rec.kind) ? gearTable(ev) : `<br><span class="sub">${previewStats(ev)}</span>`}</div>
          ${chainNote(s, rid, placements, kept)}</div>
        <div class="col grow parch">
          <h3>${needName(ring.need)} の環 ${ring.ess ? '(★必須)' : ''} ・ ${ELEMS.find(e => e.id === ring.elem).name}属性</h3>
          ${EFFECTS[ring.k]?.q ? '<p class="sub">下の数値は品質100のときの基礎値。できあがりの品質で伸びる。</p>' : ''}
          <div class="steps">${ring.th.map((t, i) => `<span class="${ev.tiers[sel] > i ? 'on' : ''}">${t}で ${ringText(ring, i + 1)}</span>`).join('')}</div>
          ${inRing.length ? `<div class="row wrap">${inRing.map(x => `<button class="quiet small" data-act="unput" data-arg="${x.i}" ${x.i < kept ? 'disabled' : ''}>${G.nameOf(x.p.item.id)} ${x.p.item.q} ${x.i < kept ? '' : '✕'}</button>`).join('')}</div>` : ''}
          ${why ? `<p class="warn">${why}</p>` : ''}
          <div class="row wrap picktools"><input type="search" class="find pickfind" data-act="search" placeholder="名前・属性・特性で探す" value="${esc(pq)}">${Object.entries(PICK_SORTS).map(([k, [n]]) => `<button class="small ${psort === k ? 'main' : 'quiet'}" data-act="psort" data-arg="${k}">${n}</button>`).join('')}</div>
          ${makers(ring.need).length ? `<div class="row"><button class="quiet small" data-act="recipes">「${CATS[ring.need]}」を作るレシピを見る(${makers(ring.need).length})</button></div>` : ''}
          <div class="grow scroll grid two picks">${pickCards()}</div>
          <div class="traits"><h3>引き継ぐ特性 ${ev.traits.length}/${ev.slots}</h3>${ev.pool.length ? [...ev.pool].sort((a, b) => ev.traits.includes(b) - ev.traits.includes(a) || TRAITS[b].rank - TRAITS[a].rank).map(t => `<button class="small ${ev.traits.includes(t) ? 'main' : 'quiet'} ${TRAITS[t].rank >= 4 ? 'fused' : ''}" data-act="trait" data-arg="${t}">${TRAITS[t].from ? '◆' : ''}${TRAITS[t].name}${lvText(ev.tl[t] || 1, t)} <small>${traitDesc(t, ev.tl[t] || 1)}</small></button>`).join('') : '<span class="sub">投入した素材の特性がここに並ぶ</span>'}${fuseHints(ev.pool)}</div>
          ${Object.keys(ev.grants).length ? `<div class="traits"><h3>素材効果(中間素材から)</h3>${grantTags({ id: rid, grants: ev.grants })}</div>` : ''}
        </div>
      </div>
      <div class="row foot"><button class="quiet" data-act="back">← レシピ一覧</button><div class="grow"></div>
        <button data-act="auto" data-arg="balance">おまかせ投入</button><button data-act="auto" data-arg="quality">品質重視</button><button class="quiet" data-act="clear">入れ直す</button>
        <button class="big main" data-act="done" ${ev.ready && placements.length > kept ? '' : 'disabled'}>調合する</button></div></div>`));
    const pick = root.querySelector('.pickfind');
    pick.oninput = () => { pq = pick.value; const g = root.querySelector('.picks'); g.innerHTML = pickCards(); g.scrollTop = 0; };
    actions(root, {
      search: (_, el) => el.focus(), psort: k => { psort = k; render(); root.querySelector('.picks').scrollTop = 0; },
      close: () => ctx.close(), back: list, recipes: () => { list.seen = true; kind = 'material'; cat = ring.need; query = ''; list(); }, ring: i => { sel = +i; render(); if (document.body.classList.contains('keys')) focusOn(root, '[data-act="put"]'); },
      put: uid => {
        const it = G.find(s, +uid), reason = whyNot(rid, placements, sel, it, opts());
        if (reason) { sound('deny'); return toast(reason); }
        const was = evaluate(rid, placements, opts());
        placements.push({ ring: sel, item: it });
        putSound(it, was, evaluate(rid, placements, opts()));
        // 残りの回数が空いた★の環の数まで減ったら、次の★の環へ移す(使い切って詰まらないように)
        const e = evaluate(rid, placements, opts()), empty = RECIPES[rid].rings.map((r, i) => i).filter(i => RECIPES[rid].rings[i].ess && !placements.some(p => p.ring === i));
        const left = G.ingredients(s).some(i => !placements.some(p => p.item.uid === i.uid) && fits(RECIPES[rid].rings[sel], i.id));
        if (!rebuild && empty.length && !empty.includes(sel) && (!left || e.usesMax - e.uses <= empty.length)) { const to = empty.find(i => e.unlocked[i]); if (to !== undefined) { sel = to; toast('★の環がまだ空いている'); } }
        render();
        root.querySelector(`.ring[data-arg="${placements[placements.length - 1].ring}"]`)?.classList.add('flash');
        if (document.body.classList.contains('keys')) focusOn(root, root.querySelector('[data-act="put"]:not(.off)') ? '[data-act="put"]:not(.off)' : '[data-act="done"]');
      },
      unput: i => {
        sound('remove'); placements.splice(+i, 1);
        // つながりが切れた環の中身は戻す
        for (;;) { const e = evaluate(rid, placements, opts()); const bad = placements.findIndex((p, j) => j >= kept && !e.unlocked[p.ring]); if (bad < 0) break; placements.splice(bad, 1); }
        render();
      },
      trait: t => { const e = evaluate(rid, placements, opts()); traits = e.traits.includes(t) ? e.traits.filter(x => x !== t) : e.traits.length < e.slots ? [...e.traits, t] : [...e.traits.slice(1), t]; render(); },
      auto: goal => {
        const base = placements.slice(0, kept);
        const a = autoPlace(rid, G.ingredients(s).filter(i => !s.fav[i.id] && (!rebuild || i.uid !== rebuild.uid)), opts(), goal, base);
        placements = a.placements; traits = a.traits; render();
        if (!evaluate(rid, placements, opts()).ready) toast('必須の素材が足りない');
      },
      clear: () => { placements = placements.slice(0, kept); traits = rebuild ? rebuild.traits.slice() : []; render(); },
      done: () => {
        const before = G.capOf(s);
        const r = G.craft(s, rid, placements, traits, rebuild?.uid);
        if (!r.ok) { sound('deny'); return toast(r.why); }
        const great = evaluate(rid, placements, opts()).great;
        ctx.save();
        ctx.stir({ ...r.item, great }, () => result(r, before));
      },
    });
  };

  /** 装備の数値の表。基礎値・できあがり・装備中の品と、身につけたときのユノの能力 */
  const gearTable = ev => {
    const worn = s.equip[rec.kind] && G.find(s, s.equip[rec.kind]);
    const cell = (k, v) => (v ? EFFECTS[k].fmt(v) : '—');
    const made = makeItem(rid, placements, opts()), uid = -1;
    const rows = statRows(rid, { ...ev, quality: made.q }).map(r => {
      const old = worn?.stats?.[r.k] || 0, diff = r.now - old;
      return `<tr><th>${EFFECTS[r.k].name}${r.scaled ? '<i title="品質で伸びる">*</i>' : ''}</th><td>${cell(r.k, r.base)}<small> / ${r.max}</small></td><td><b>${cell(r.k, r.now)}</b></td><td>${cell(r.k, old)}${ev.uses && diff ? ` <span class="${diff > 0 ? 'good' : 'warn'}">${diff > 0 ? '▲' : '▼'}${Math.abs(diff)}</span>` : ''}</td></tr>`;
    }).join('');
    const now = G.heroStats(s), after = G.heroStats({ ...s, inv: [...s.inv.filter(i => i.uid !== rebuild?.uid), { ...made, uid }], equip: { ...s.equip, [rec.kind]: uid } });
    const hero = [['maxhp', '体力'], ['atk', '攻撃'], ['def', '防御'], ['spd', '素早さ']].map(([k, n]) => `${n} ${Math.round(now[k])}${ev.uses && Math.round(after[k]) !== Math.round(now[k]) ? `→<b class="${after[k] > now[k] ? 'good' : 'warn'}">${Math.round(after[k])}</b>` : ''}`).join(' ・ ');
    const other = worn && RECIPES[worn.id].desc !== rec.desc ? `<br><span class="sub">装備中: ${RECIPES[worn.id].desc}</span>` : '';
    const elemLine = made.elem && ev.uses ? `<br><b>星くず突き: ${GEAR_ELEM[made.elem]}属性</b>` : '';
    return `<p>${rec.desc}${elemLine}${other}</p><table class="gearstats"><tr><th></th><th>基礎値/最大</th><th>できあがり</th><th>装備中</th></tr>${rows}</table>
      <span class="sub">* は品質で伸びる(いま ×${ev.uses ? qScale(made.q).toFixed(2) : '—'}。品質100で×1.00)<br>ユノ: ${hero}</span>`;
  };

  const previewStats = ev => {
    const { stats, q } = makeItem(rid, placements, opts());
    return statText(rec.kind === 'tool' ? toolStats({ q, stats }) : stats) || '効果はまだない';
  };

  const result = (r, cap) => {
    const it = r.item, k = G.kindOf(it.id), def = RECIPES[it.id];
    if (k === 'key' && it.q >= def.need && !r.heard) { r.heard = true; sound('gate', { after: 0.9 }); }
    const gate = k === 'key' ? (it.q >= def.need ? `<p class="good">品質 ${def.need} 以上! これで道が開ける。</p>` : `<p class="warn">品質が ${def.need} に届いていない。もっと良い素材で作り直そう。</p>`) : '';
    const canEquip = WORN.includes(k) || (k === 'companion' && s.party.includes(null));
    const on = G.isUsed(s, it.uid);
    root = html(`<div class="box center result mix done" style="width:460px"><div class="burst"><i></i>${img(it.id)}</div><h2>${r.great ? '大成功!' : it.q >= cap ? '上限品質!' : '調合成功'}</h2>
      <div class="qline"><span class="total">${it.q}</span> / 上限 ${cap}<div class="gauge"><i class="avg" style="width:${Math.min(100, it.q / cap * 100)}%"></i></div></div><div style="margin:8px 0">${itemCard(s, it, '', '', r.count)}</div><p>SP +${r.sp}</p>${r.great ? `<p class="good">大成功! ${k === 'material' ? '中間素材がもう1個できた' : 'SPが1.5倍になった'}</p>` : ''}${gate}
      ${r.ideas.map(id => `<p class="good">ひらめいた! 新しいレシピ「${RECIPES[id].name}」</p>`).join('')}
      <div class="row wrap" style="justify-content:center;margin-top:10px">${canEquip && !on ? `<button class="main" data-act="equip">${k === 'companion' ? 'パーティに入れる' : '身につける'}</button>` : ''}<button class="${canEquip && !on ? '' : 'main'}" data-act="again">もう一度作る</button><button data-act="back">レシピ一覧へ</button><button class="quiet" data-act="close">閉じる</button></div></div>`);
    actions(root, {
      equip: () => {
        // 同じ道具の古い方は入れ替える
        if (k === 'item') { const old = s.pouch.findIndex(u => u && G.find(s, u)?.id === it.id); if (old >= 0) s.pouch[old] = null; }
        if (!G.equip(s, it.uid)) { sound('deny'); return toast(`戦いの道具は${G.pouchSize(s)}個まで。ノートの装備で外そう`); }
        sound('equip');
        ctx.save(); toast(k === 'companion' ? '仲間に加わった' : '身につけた'); result(r, cap);
      },
      again: () => start(rid), back: list, close: () => ctx.close(),
    });
  };

  if (recipeId) start(recipeId); else list();
}

// ---------- 全体地図(旅の灯柱) ----------
const LAND = ['#8fc963', '#a9cf68', '#4e8c66', '#5ab6e0', '#8a706a', '#e2c27e', '#9fd0c8', '#c4d8ec', '#b8605a', '#6a68b0'];
const MARK = [
  '<path d="M-9 6V-2L0-10 9-2V6Z" fill="#fff1d0"/><path d="M-12-1L0-13 12-1Z" fill="#4a5ab0"/>',
  '<circle cx="0" cy="3" r="3" fill="#8a5a30"/><path d="M0-2L-11-9M0-2L11-9M0-2L-9 6M0-2L9 6" stroke="#fff6e0" stroke-width="3"/>',
  '<path d="M-10 8L-4-10 2 8Z M-1 8L6-6 12 8Z" fill="#1f5c4c"/>',
  '<path d="M-12 0q6-6 12 0t12 0M-10 7q5-5 10 0t10 0" stroke="#fff" stroke-width="2.6" fill="none"/>',
  '<path d="M-12 8L-3-9 3 0 6-5 13 8Z" fill="#453840"/>',
  '<path d="M-12 8L0-10 12 8Z" fill="#c8964a"/><path d="M0-10L12 8 2 8Z" fill="#a87a38"/>',
  '<path d="M-8 8L-4-8 0 8Z M0 8L5-11 10 8Z" fill="#f4ffff" stroke="#4a7a90"/>',
  '<path d="M-13 8L-2-11 13 8Z" fill="#7a92b0"/><path d="M-6-4L-2-11 3-4 0-2-2-5Z" fill="#fff"/>',
  '<path d="M-13 8L-4-6H4L13 8Z" fill="#4a3038"/><path d="M-3-6Q0-16 3-6Z" fill="#ffb040"/>',
  '<path d="M-5 10V-8L0-13 5-8V10Z" fill="#d8d0f4"/><circle cx="0" cy="-5" r="2.4" fill="#ffd35c"/>',
];
export function openMap(ctx) {
  const s = ctx.state(), here = AREAS[s.area];
  let sel = here.region;
  const open = REGIONS.map(r => r.maps.some(id => s.visited[id]));
  // 見せるのは、行った地方と、いま目指している次の地方だけ
  const next = s.won ? -1 : G.reach(s) + 2;
  const shown = new Set(REGIONS.map((_, i) => i).filter(i => open[i] || i === next));
  let root = panel();
  const render = () => {
    const reg = REGIONS[sel];
    const sides = REGIONS.map((r, i) => [i, r.host]).filter(([i]) => REGIONS[i].side && open[i]);
    const svg = `<svg viewBox="0 0 620 400" class="worldmap"><image width="620" height="400" href="${worldMapImage(shown, sides)}"/>
      ${REGIONS.map((r, i) => { const [x, y] = SPOT[i]; return !shown.has(i) ? '' : `<g transform="translate(${x} ${y})" ${open[i] ? `class="spot" data-act="region" data-arg="${i}"` : 'class="spot closed"'}>
        <ellipse cy="${r.side ? 6 : 9}" rx="${r.side ? 18 : 24}" ry="${r.side ? 14 : 19}" fill="#14203a" opacity="0.28"/><circle r="${r.side ? 17 : 22}" fill="${open[i] ? LAND[i] || '#c87ab0' : '#a8a0a8'}" stroke="${sel === i ? '#7a3fc0' : '#fff'}" stroke-width="${sel === i ? 6 : 3}"/>${open[i] ? MARK[i] || '<path d="M0-11L3-3 11-3 5 2 7 10 0 5-7 10-5 2-11-3-3-3Z" fill="#fff4b0"/>' : '<text y="7" text-anchor="middle" style="font-size:20px">?</text>'}
        ${open[i] ? `<text y="${r.side ? 32 : 38}" text-anchor="middle">${r.name}</text>` : ''}${here.region === i ? '<path class="you" d="M0-30L-8-44H8Z" fill="#ff5a7a" stroke="#fff" stroke-width="2"/>' : ''}</g>`; }).join('')}</svg>`;
    const maps = reg.maps.map(id => {
      const a = AREAS[id], seen = s.visited[id];
      if (!seen) return `<div class="card off"><div><b>まだ行っていない場所</b></div></div>`;
      const mats = [...new Set(Object.values(a.nodes).flatMap(t => Object.values(t).flat()))].filter(m => (s.ngp || 0) >= 1 || MATERIALS[m].source !== 'cycle');
      const boss = a.boss ? (s.cleared[a.boss] ? '主の再戦ができる' : '主がいる') : '';
      return `<div class="card ${id === s.area ? 'on' : ''}" data-act="go" data-arg="${id}"><div><b>${a.name}</b> ${id === s.area ? '<span class="tag">いまここ</span>' : ''}${boss ? `<span class="tag">${boss}</span>` : ''}<br><span class="sub">品質 ${a.q[0]}〜${a.q[1]}</span><br><span class="mats">${mats.slice(0, 10).map(m => `<img alt="${MATERIALS[m].name}" title="${MATERIALS[m].name}" src="${iconURL(MATERIALS[m].icon, MATERIALS[m].color)}">`).join('')}</span></div></div>`;
    }).join('');
    root = keep(root, () => html(`<div class="box full">${head('全体地図 — 行き先を選ぶ')}<div class="row grow" style="align-items:stretch"><div class="col" style="width:600px;justify-content:center">${svg}</div><div class="col grow scroll"><h3>${reg.name}</h3>${maps}</div></div><p class="sub">行ったことのある場所へは、いつでも飛べる。</p></div>`));
    actions(root, { close: () => ctx.close(), region: i => { sel = +i; render(); }, go: id => ctx.travel(id) });
  };
  render();
}

// ---------- 複製釜 ----------
export function openDup(ctx) {
  const s = ctx.state();
  const view = { kind: 'all', sel: null };
  let root = panel();
  const render = () => {
    const usable = s.inv.filter(i => !['key', 'explore'].includes(G.kindOf(i.id)) && (view.kind === 'all' || (view.kind === 'fav' ? s.fav[i.id] : G.kindOf(i.id) === view.kind)));
    const it = G.find(s, view.sel);
    const detail = it ? `<h3>${G.nameOf(it.id)} <span class="q">品質${it.q}</span></h3><p>${grantTags(it)}${traitTags(it)}</p>
      <button class="main" data-act="dup" ${s.gem < G.dupCost(it) ? 'disabled' : ''}>複製する(ジェム ${G.dupCost(it)})</button>
      <button data-act="reduce" ${G.isKept(s, it) ? 'disabled' : ''}>ジェムに還す(+${G.gemValue(it, s)})</button>
      ${G.gemRate(s, it) !== 1 ? `<span class="sub">相場 ×${rateText(G.gemRate(s, it))}</span>` : ''}
      ${G.isKept(s, it) ? '<p class="sub">使用中やお気に入りの品は還せない。</p>' : ''}` : '<p class="sub">品を選ぼう。品質も特性もそのまま複製できる。</p>';
    root = keep(root, () => html(`<div class="box full">${head('複製釜', `<span>ジェム <b class="q">${s.gem}</b></span>`)}
      ${chips('kind', [['all', 'すべて'], ['fav', '★お気に入り'], ...KINDS.filter(k => k !== 'key' && k !== 'explore').map(k => [k, KIND_NAME[k]])], view.kind)}
      <div class="row grow" style="align-items:stretch"><div class="grow scroll grid">${stacks(usable).map(g => itemCard(s, g.find(i => i.uid === view.sel) || g.find(i => !G.isUsed(s, i.uid)) || g[0], `data-act="sel" data-arg="${(g.find(i => !G.isUsed(s, i.uid)) || g[0]).uid}"`, g.some(i => i.uid === view.sel) ? 'on' : '', g.length)).join('') || '<p class="sub">この種類は持っていない。</p>'}</div><div class="col scroll detail">${detail}</div></div></div>`));
    actions(root, { close: () => ctx.close(), kind: k => { view.kind = k; view.sel = null; render(); }, sel: u => { view.sel = +u; render(); }, dup: () => { if (G.duplicate(s, view.sel)) toast('複製した'); ctx.save(); render(); }, reduce: () => { G.reduce(s, view.sel); view.sel = null; ctx.save(); render(); } });
  };
  render();
}

// ---------- よろず屋(買うだけの店。売る側はない) ----------
export function openShop(ctx) {
  const s = ctx.state();
  const view = { cat: 'all', sel: null };
  let root = panel();
  const render = () => {
    const stock = G.shopStock(s);
    const list = stock.filter(x => view.cat === 'all' || G.marketCatOf(x.id) === view.cat);
    const entry = stock.find(x => x.id === view.sel);
    const rateOf = x => { const c = G.marketCatOf(x.id); return c ? G.marketRate(s, c) : 1; };
    const rateTag = x => { const r = rateOf(x); return r >= 1.2 ? `<span class="tag">高騰中 相場 ×${rateText(r)}</span>` : ''; };
    const cycleTag = x => MATERIALS[x.id]?.source === 'cycle' ? '<span class="tag">2周目以降</span>' : '';
    const midTag = x => x.mid ? '<span class="tag">中間素材</span>' : '';
    const card = x => {
      const it = { id: x.id, q: x.q, traits: [] };
      const base = itemCard(s, it, `data-act="sel" data-arg="${x.id}"`, x.id === view.sel ? 'on' : '');
      return base.replace('</div></div>', `<br><span>SP <b>${x.price}</b></span> ${rateTag(x)}${cycleTag(x)}${midTag(x)}</div></div>`);
    };
    const detail = entry ? (() => {
      const cat = G.marketCatOf(entry.id), rate = rateOf(entry);
      return `<h3>${esc(G.nameOf(entry.id))} <span class="q">品質${entry.q}</span></h3><p class="sub">${cat ? `${CATS[cat]} ・ ${G.marketReason(s, cat)}` : ''}</p>
      <p>${itemCard(s, { id: entry.id, q: entry.q, traits: [] })}</p>
      ${cat && rate !== 1 ? `<p>相場 <b>×${rateText(rate)}</b>${rate >= 1.2 ? ' <span class="tag">高騰中</span>' : ''}</p>` : ''}
      ${G.bonuses(s).shop ? `<p>値切り上手で <b>${Math.round(G.bonuses(s).shop * 100)}%引き</b></p>` : ''}
      ${entry.mid ? '<p>中間素材は手間賃で2倍の値段になる。</p>' : ''}
      <button class="main" data-act="buy" data-arg="${entry.id}" ${s.sp < entry.price ? 'disabled' : ''}>買う(SP ${entry.price})</button>
      ${s.sp < entry.price ? '<p class="sub">SPが足りない。</p>' : ''}
      <p class="sub">買った品に特性は付かない。図鑑に記録される。</p>`;
    })() : '<p class="sub">品を選ぼう。SPで素材を買える。</p>';
    root = keep(root, () => html(`<div class="box full">${head('よろず屋', `<span>SP <b class="q">${s.sp}</b></span>`)}
      <p class="sub">SPで素材を買える。価格は相場で変わる。売ることはできない。中間素材も並ぶ(手間賃で2倍)。品揃えは第${s.chapter + 1}章までに採れる素材と、その章までに作れる中間素材(${stock.length}品)。${(s.ngp || 0) >= 1 ? '2周目以降は、めぐりの素材も並ぶ。' : ''}${G.bonuses(s).shop ? `値切り上手で${Math.round(G.bonuses(s).shop * 100)}%引き。` : ''}</p>
      ${chips('cat', [['all', `すべて ${stock.length}`], ...G.MARKET_CATS.map(c => [c, `${CATS[c]} ${stock.filter(x => G.marketCatOf(x.id) === c).length}`])], view.cat)}
      <div class="row grow" style="align-items:stretch"><div class="grow scroll grid">${list.map(card).join('') || '<p class="sub">この分類の品はまだ並んでいない。</p>'}</div><div class="col scroll detail">${detail}</div></div></div>`));
    actions(root, {
      close: () => ctx.close(), cat: c => { view.cat = c; view.sel = null; render(); }, sel: id => { view.sel = id; render(); },
      buy: id => {
        const before = s.recipes.length;
        const r = G.buyFromShop(s, id);
        if (!r.ok) { sound('deny'); toast(r.why); return render(); }
        sound('buy');
        const ideas = s.recipes.slice(before);
        toast(`「${G.nameOf(id)}」を買った(SP ${r.price})${ideas.map(x => ` ひらめいた!「${RECIPES[x].name}」`).join('')}`);
        ctx.save(); render();
      },
    });
  };
  render();
}

// ---------- 設定 ----------
export function openSettings(ctx) {
  let root = panel();
  const bar = k => Array.from({ length: 10 }, (_, i) => `<i class="${getVolume(k) * 10 > i + 0.5 ? 'on' : ''}"></i>`).join('');
  const render = () => {
    root = html(`<div class="box center settings" style="width:460px"><h2>ひと休み</h2>
      ${[['bgm', '曲の大きさ'], ['se', '効果音の大きさ']].map(([k, n]) => `<div class="row"><span class="label">${n}</span><button data-act="down" data-arg="${k}">−</button><span class="meter">${bar(k)}</span><button data-act="up" data-arg="${k}">＋</button></div>`).join('')}
      <div class="col" style="margin-top:12px"><button data-act="mute">${isMuted() ? '音を出す' : '音を消す'}</button><button data-act="full">${document.fullscreenElement ? '全画面をやめる' : '全画面にする'}</button><button data-act="skip">調合の演出: ${ctx.skipStir() ? '常に省略' : '毎回見る'}</button><button data-act="help">操作のしかた</button><button data-act="title">タイトルへ戻る</button><button class="big main" data-act="close">つづける</button></div></div>`);
    const vol = (k, d) => { setVolume(k, Math.max(0, Math.min(1, Math.round((getVolume(k) + d) * 10) / 10))); ctx.saveOptions(); render(); };
    actions(root, { down: k => vol(k, -0.1), up: k => vol(k, 0.1), mute: () => { setMuted(!isMuted()); ctx.saveOptions(); render(); }, full: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(render, () => toast('全画面にできなかった')); }, skip: () => { ctx.skipStir(!ctx.skipStir()); ctx.saveOptions(); render(); }, help: () => openMenu(ctx, 'goal'), title: () => ctx.title(), close: () => ctx.close() });
  };
  render();
}

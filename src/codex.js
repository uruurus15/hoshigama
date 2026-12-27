// codex.js — 図鑑: 手に入れたことのある品を、名前や分類で探し、どこの何から手に入るかを見る
import { MATERIALS, RECIPES, CATS, ENEMIES, ELEMS } from './data.js';
import { AREAS, REGIONS } from './world.js';
import { defOf, elemsOf, catsOf } from './alchemy.js';
import * as G from './game.js';
import { iconURL } from './art.js';

const NODE_NAME = { bush: ['草むら', '鎌'], tree: ['木', '斧'], rock: ['岩', '斧'], water: ['水場', '網'] };
const KIND_LABEL = { material: '素材', item: '道具', weapon: '杖', armor: '服', charm: '装飾', tool: '採取道具', key: '大事な品', companion: '仲間', part: '強化パーツ', explore: '探索道具' };
/** かなの違いを無視して探す */
export const fold = t => String(t).toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s/g, '');
export const needLabel = n => CATS[n] || defOf(n)?.name || n;

const ALL = [...Object.keys(MATERIALS), ...Object.keys(RECIPES)];
const img = (id, cls = '') => { const d = defOf(id); return `<img alt="" class="${cls}" src="${iconURL(d.icon, d.color)}">`; };

/** その品を手に入れる方法。行った地図と出会った相手は名前で、まだの所は ??? で出す */
export function sources(s, id) {
  const out = [], place = a => (s.visited[a] ? `${REGIONS[AREAS[a].region].name} ・ ${AREAS[a].name}` : 'まだ行っていない場所');
  for (const [aid, a] of Object.entries(AREAS)) {
    for (const [type, t] of Object.entries(a.nodes)) {
      const [node, tool] = NODE_NAME[type], free = t.none.includes(id), withTool = Object.entries(t).some(([k, l]) => k !== 'none' && l.includes(id));
      if (free || withTool) out.push({ kind: '採取', where: place(aid), how: `${node}${free ? '' : `(${tool}が要る)`}` });
    }
  }
  const meet = eid => Object.entries(AREAS).filter(([, a]) => a.boss === eid || a.elite === eid || a.enemies.some(g => g.includes(eid))).map(([aid]) => aid);
  for (const [eid, e] of Object.entries(ENEMIES)) {
    const rare = e.rare === id;
    if (!rare && !e.drops.includes(id)) continue;
    const where = meet(eid), seen = where.some(a => s.visited[a]);
    out.push({ kind: rare ? '専用の落とし物' : '落とし物', who: seen ? e.name : '???', where: [...new Set(where.map(place))].slice(0, 4).join(' / '), how: rare ? (e.boss || e.elite ? '倒すと必ず' : 'まれに落とす') : '倒すと落とす' });
  }
  // 行っていない所だけの入手先は、何か所あるか分からないように1行にまとめる
  const known = out.filter(x => x.where.split(' / ').some(w => w !== 'まだ行っていない場所'));
  if (known.length < out.length) known.push({ kind: 'ほか', how: 'まだ行っていない所でも手に入りそうだ', where: '' });
  return known;
}

export function detail(s, id) {
  const m = MATERIALS[id], r = RECIPES[id], src = sources(s, id);
  const els = Object.entries(elemsOf(id)).map(([e, v]) => `<span class="tag ${e}">${ELEMS.find(x => x.id === e).name}${v}</span>`).join('');
  const cats = catsOf(id).map(c => CATS[c]).join('・');
  const have = s.inv.filter(i => i.id === id), best = have.length ? Math.max(...have.map(i => i.q)) : null;
  const made = r ? `<h4>調合で作る</h4><p>${s.recipes.includes(id) ? r.rings.filter(g => g.ess).map(g => needLabel(g.need)).join(' + ') + ' ほか' : 'まだ覚えていない'}${r.spark ? `<br><span class="sub">「${needLabel(r.spark)}」を手に入れるとひらめく</span>` : ''}</p>` : '';
  const uses = Object.entries(RECIPES).filter(([, x]) => x.rings.some(g => g.need === id));
  const known = uses.filter(([k]) => s.recipes.includes(k)), sparks = uses.filter(([k, x]) => x.spark === id && !s.recipes.includes(k));
  return `<div class="row">${img(id, 'big')}<button class="fav ${s.fav[id] ? 'on' : ''}" data-act="fav" data-arg="${id}">★</button><div><h3>${defOf(id).name}</h3><span class="sub">${m ? cats : KIND_LABEL[r.kind]}</span><br>${els}</div></div>
    <p class="sub">持っている数 ${have.length}${best !== null ? ` ・ いちばん高い品質 <span class="q">${best}</span>` : ''}</p>
    ${src.length ? `<h4>手に入る所</h4><ul class="src">${src.map(x => `<li><span class="tag">${x.kind}</span> ${x.who ? `<b>${x.who}</b> ` : ''}${x.how}<br><span class="sub">${x.where}</span></li>`).join('')}</ul>` : ''}
    ${m?.source === 'gather' || m?.source === 'side' ? '<p class="sub">その地図の宝箱からも出る。</p>' : ''}${made}
    ${known.length ? `<h4>これを使うレシピ</h4><p>${known.map(([, x]) => x.name).join('、')}</p>` : ''}
    ${sparks.length ? `<h4>ひらめきを待つレシピ</h4><p class="sub">${sparks.map(([, x]) => (x.tier <= s.chapter ? `「${x.name}」` : 'まだ見ぬ品')).join('、')}</p>` : ''}
    ${catsOf(id).length ? `<p class="sub">「${cats}」の欄にはどのレシピでも入る。</p>` : ''}`;
}

const FILTERS = [['all', 'すべて'], ['material', '素材'], ['made', '作った品'], ['rare', '敵の専用品'], ['side', '寄り道の品'], ['fav', '★お気に入り']];
export function codexView(s, view) {
  view.cat ||= 'all'; view.q ||= '';
  const got = ALL.filter(id => s.seen[id]);
  const list = () => {
    const q = fold(view.q);
    const hit = got.filter(id => {
      const m = MATERIALS[id];
      if (view.cat === 'material' && !m) return false;
      if (view.cat === 'made' && m) return false;
      if (view.cat === 'fav' && !s.fav[id]) return false;
      if (view.cat === 'rare' && m?.source !== 'rare') return false;
      if (view.cat === 'side' && m?.source !== 'side') return false;
      // 名前・分類・落とす敵・手に入る地図の名前で引ける
      return !q || fold([defOf(id).name, ...catsOf(id).map(c => CATS[c]), ...sources(s, id).map(x => (x.who || '') + x.where)].join(' ')).includes(q);
    });
    return hit.map(id => `<div class="card ${view.pick === id ? 'on' : ''}" data-act="book" data-arg="${id}">${img(id)}<div><b>${defOf(id).name}</b></div></div>`).join('') || '<p class="sub">見つからない。手に入れたことのある品だけが載る。</p>';
  };
  return {
    list,
    html: `<div class="row"><input type="search" class="find" data-act="search" placeholder="名前・分類・敵・場所で探す" value="${view.q.replace(/"/g, '&quot;')}"><div class="grow"></div><span class="sub">手に入れた品 <b class="q">${got.length}</b> ・ レシピ ${s.recipes.length}</span></div>
      <div class="row wrap chips">${FILTERS.map(([k, n]) => `<button class="${view.cat === k ? 'main' : 'quiet'}" data-act="cat" data-arg="${k}">${n}</button>`).join('')}</div>
      <div class="row grow" style="align-items:stretch"><div class="grow scroll grid two found">${list()}</div><div class="col scroll detail book">${view.pick && s.seen[view.pick] ? detail(s, view.pick) : '<p class="sub">品を選ぶと、どこの何から手に入るかが見られる。</p>'}</div></div>`,
  };
}

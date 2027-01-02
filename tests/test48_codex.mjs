// バッチ48: 図鑑に「特性」の一覧を追加。
// - 見た特性は名前・ランク・効果と付く品の系統、まだの特性は ??? で分類だけ(数も分かる)
// - 絞り込みは分類(基本/寄り道/周回/合成/まだ見ていない)とランク、検索は名前・効果・分類・付く品の系統
// - 見た特性の記録は既存の s.traitSeen を使い、セーブ項目の追加なし(周回にも引き継がれる)
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { codexView, traitCat, traitOrigin, traitDetail, unseenTraitDetail, TRAIT_IDS } from '../src/codex.js';
import { MATERIALS, RECIPES, TRAITS } from '../src/data.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
const seenCount = s => Object.keys(s.traitSeen || {}).length;
const cards = html => (html.match(/data-act="book"/g) || []).length;

test('特性は全部で211種で、分類の内訳は基本114・寄り道16・秘境4・周回5・合成72', () => {
  assert.equal(G.traitTotal(), 211);
  assert.equal(TRAIT_IDS.length, 211);
  const byCat = {};
  for (const t of TRAIT_IDS) byCat[traitCat(t)] = (byCat[traitCat(t)] || 0) + 1;
  assert.deepEqual(byCat, { basic: 114, side: 16, secret: 4, cycle: 5, fusion: 72 });
  const byRank = {};
  for (const t of TRAIT_IDS) byRank[TRAITS[t].rank] = (byRank[TRAITS[t].rank] || 0) + 1;
  assert.deepEqual(byRank, { 1: 38, 2: 44, 3: 57, 4: 41, 5: 21, 6: 10 });
  assert.equal(traitCat('q1'), 'basic');
  assert.equal(traitCat('x_star'), 'side');
  assert.equal(traitCat('y_star'), 'cycle');
  assert.equal(traitCat('f01'), 'fusion');
  assert.equal(traitCat('m_p_1'), 'fusion');
});

test('特性の id と品の id は重ならない(図鑑の選択が品と特性を取り違えない)', () => {
  const items = new Set([...Object.keys(MATERIALS), ...Object.keys(RECIPES)]);
  assert.deepEqual(TRAIT_IDS.filter(t => items.has(t)), []);
});

test('品を手に入れると特性が見たことになり、周回にも引き継がれる', () => {
  const s = fresh();
  const before = seenCount(s);
  G.note(s, [{ id: 'dew', q: 30, traits: ['q1', 'p2'] }]);
  assert.equal(seenCount(s), before + 2);
  assert.ok(s.traitSeen.q1 && s.traitSeen.p2);
  const next = G.startCycle(s);
  assert.ok(next.traitSeen.q1 && next.traitSeen.p2, '周回に引き継がれる');
  assert.equal(next.ngp, 1);
});

test('traitSeen がない古い記録でも図鑑の特性一覧は開ける(load で持ち物から復元される)', () => {
  const s = fresh();
  s.inv.push({ uid: s.uid++, id: 'dew', q: 30, traits: ['q1'] });
  delete s.traitSeen;
  const o = G.load(JSON.stringify(s));
  assert.ok(o.traitSeen.q1, '持ち物の特性から復元される');
  const v = codexView(o, { tmode: 'trait', tcat: 'all', trank: '', q: '' });
  assert.ok(v.html.includes('上質'), '復元した特性が見える');
  const bare = { ...fresh(), traitSeen: undefined };
  const v2 = codexView(bare, { tmode: 'trait', tcat: 'all', trank: '', q: '' });
  assert.ok(v2.html.includes('特性 0/211'), 'traitSeen がなくても落ちない');
});

test('特性の一覧は見た特性に名前・ランク・効果が出て、まだの特性は ??? で分類だけ', () => {
  const s = fresh();
  G.note(s, [{ id: 'dew', q: 30, traits: ['q1', 'p2'] }]);
  const seen = Object.keys(s.traitSeen);
  const list = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '' }).list();
  assert.equal(cards(list), seen.length, '「すべて」は見た特性だけが並ぶ(品の図鑑と同じ流儀)');
  for (const t of seen) assert.ok(list.includes(TRAITS[t].name), `見た特性 ${t} の名前が出る`);
  assert.ok(list.includes('ランク'), 'ランクが出る');
  const unseenName = TRAIT_IDS.find(t => !s.traitSeen[t]);
  assert.ok(unseenName, 'まだ見ていない特性がある');
  assert.equal(list.includes(TRAITS[unseenName].name), false, 'まだの特性の名前は出ない');
  assert.equal(list.includes('???'), false, '「すべて」に ??? は出ない');
  const unseenList = codexView(s, { tmode: 'trait', tcat: 'unseen', trank: '', q: '' }).list();
  assert.equal(cards(unseenList), 211 - seen.length, 'まだ見ていない特性の数だけ並ぶ');
  assert.ok(unseenList.includes('???'), 'まだの特性は ???');
  assert.equal(cards(list) + cards(unseenList), 211, '見た特性とまだの特性を合わせると全部');
});

test('分類ごとの数がチップに出て、分母は変わらない', () => {
  const s = fresh();
  const html = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '' }).html;
  const byCat = {};
  for (const t of Object.keys(s.traitSeen)) byCat[traitCat(t)] = (byCat[traitCat(t)] || 0) + 1;
  assert.ok(html.includes(`基本の特性 ${byCat.basic || 0}/114`), '基本の数が分母付きで出る');
  assert.ok(html.includes(`寄り道の特性 ${byCat.side || 0}/16`), '寄り道の数が分母付きで出る');
  assert.ok(html.includes(`周回の特性 ${byCat.cycle || 0}/5`), '周回の数が分母付きで出る');
  assert.ok(html.includes(`合成の特性 ${byCat.fusion || 0}/72`), '合成の数が分母付きで出る');
  assert.ok(html.includes(`まだ見ていない特性 ${211 - seenCount(s)}`), '未入手の数が分かる');
  assert.ok(html.includes(`すべて ${seenCount(s)}/211`), 'すべての数が分母付きで出る');
  assert.ok(html.includes(`特性 ${seenCount(s)}/${G.traitTotal()}`), '見出しにも特性の数が残る');
  assert.equal(G.codexTotal(), 818, '図鑑の分母はバッチ62で隠し素材4種が増えた仕様変更への追従(792 → 818)');
});

test('分類とランクの絞り込みが効く', () => {
  const s = fresh();
  // 見た特性が全分類に行き渡るよう、1つずつ見たことにする
  for (const t of ['q1', 'x_star', 'y_star', 'f01']) s.traitSeen[t] = true;
  const basic = codexView(s, { tmode: 'trait', tcat: 'basic', trank: '', q: '' }).list();
  assert.ok(basic.includes('上質'), '基本の特性が出る');
  assert.equal(basic.includes('星降りの加護'), false, '寄り道の特性は出ない');
  const side = codexView(s, { tmode: 'trait', tcat: 'side', trank: '', q: '' }).list();
  assert.ok(side.includes('星降りの加護'), '寄り道の特性が出る');
  const rank1 = codexView(s, { tmode: 'trait', tcat: 'all', trank: '1', q: '' }).list();
  const rank1Names = TRAIT_IDS.filter(t => s.traitSeen[t] && TRAITS[t].rank === 1).map(t => TRAITS[t].name);
  assert.ok(rank1Names.length > 0);
  for (const name of rank1Names) assert.ok(rank1.includes(name), `ランク1の ${name} が出る`);
  assert.equal(rank1.includes('極上'), false, 'ランク2は出ない');
  const rank6 = codexView(s, { tmode: 'trait', tcat: 'all', trank: '6', q: '' }).list();
  assert.equal(rank6.includes('星の大釜の加護'), false, 'まだ見ていないランク6は出ない');
  // 未入手の一覧ではランクの絞り込みは効かず、全部の ??? が並ぶ
  const unseen = codexView(s, { tmode: 'trait', tcat: 'unseen', trank: '6', q: '' }).list();
  assert.equal(cards(unseen), 211 - seenCount(s), '未入手はランクで絞らない');
});

test('特性の検索は名前・効果・分類・付く品の系統で引ける', () => {
  const s = fresh();
  s.traitSeen.q1 = true;
  const byName = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '上質' }).list();
  assert.ok(byName.includes('上質'), '名前で引ける');
  assert.equal(byName.includes('極上'), false, '違う名前は出ない');
  const byEffect = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '品質' }).list();
  assert.ok(byEffect.includes('上質'), '効果の言葉で引ける');
  const byCat = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '寄り道' }).list();
  assert.ok(byCat.includes('星降りの加護') || cards(byCat) === 0, '分類の言葉で引ける(見た寄り道の特性がなければ0件)');
  s.traitSeen.x_star = true;
  const byCat2 = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '寄り道' }).list();
  assert.ok(byCat2.includes('星降りの加護'), '見た寄り道の特性は分類の言葉で引ける');
  const unseenByName = codexView(s, { tmode: 'trait', tcat: 'unseen', trank: '', q: '星降りの加護' }).list();
  assert.equal(unseenByName.includes('???'), false, '未入手の一覧は名前では引けない');
  const unseenByCat = codexView(s, { tmode: 'trait', tcat: 'unseen', trank: '', q: '寄り道' }).list();
  assert.ok(unseenByCat.includes('???'), '未入手の一覧は分類の言葉で引ける');
  const none = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '存在しない言葉xyz' }).list();
  assert.ok(none.includes('見つからない'), '一致なしの文言が出る');
});

test('基本の特性の詳細に、付きやすい章と付く素材の分類が出る', () => {
  const s = fresh();
  s.traitSeen.q1 = true;
  const d = traitDetail(s, 'q1');
  assert.ok(d.includes('上質'), '名前が出る');
  assert.ok(d.includes('ランク1'), 'ランクが出る');
  assert.ok(d.includes('品質+8'), '効果が出る');
  assert.ok(d.includes('基本の特性'), '分類が出る');
  const rows = traitOrigin(s, 'q1');
  assert.ok(rows.some(r => r.text.includes('章ごろの地方の素材に付きやすい')), `章の目安: ${JSON.stringify(rows)}`);
  assert.ok(rows.some(r => r.text.includes('の素材に付く')), '付く素材の分類が出る');
  // かなの違いを無視する検索: カタカナでひらがなの名前が引ける(既存の品検索と同じ fold)
  s.traitSeen.h1 = true;
  const hit = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: 'スコヤカ' }).list();
  assert.ok(hit.includes('すこやか'), 'カタカナでも引ける');
});

test('寄り道・周回・合成の特性の詳細に、それぞれの付き方が出る', () => {
  const s = fresh();
  for (const t of ['x_star', 'y_star', 'f01']) s.traitSeen[t] = true;
  // 寄り道: 行っていない地方では地方名が出ず、行けば出る
  const sideRows = traitOrigin(s, 'x_star');
  assert.ok(sideRows[0].text.includes('寄り道の地方の素材に付く'), `寄り道: ${sideRows[0].text}`);
  assert.equal(sideRows[0].text.includes('星降り草原'), false, 'まだ行っていない地方の名前は出ない');
  s.visited = { ...s.visited, s0m0: true };
  assert.ok(traitOrigin(s, 'x_star')[0].text.includes('星降り草原'), '行った地方の名前が出る');
  // 周回: 2周目以降と章の目安が出る
  const cycRows = traitOrigin(s, 'y_star');
  assert.ok(cycRows[0].text.includes('2周目以降'), `周回: ${cycRows[0].text}`);
  assert.ok(cycRows[0].text.includes('めぐり'), 'めぐりの素材に付く');
  // 合成: 親の名前と解ける章が出る。親をまだ見ていない場合は ???
  const fusRows = traitOrigin(s, 'f01');
  assert.ok(fusRows[0].text.includes('で生まれる'), `合成: ${fusRows[0].text}`);
  assert.ok(fusRows[0].text.includes('第3章から'), '解ける章が出る(f01 は ch 2 → 第3章)');
  assert.ok(fusRows[0].text.includes('???'), 'まだ見ていない親は ???');
  s.traitSeen.p1 = true; s.traitSeen.d1 = true;
  assert.ok(traitOrigin(s, 'f01')[0].text.includes('力の芽'), '見た親の名前が出る');
  assert.ok(traitOrigin(s, 'f01')[0].text.includes('かたい殻'), 'もう一方の親の名前も出る');
  assert.ok(traitDetail(s, 'f01').includes('攻防の心得'), '合成の特性の名前と効果が出る');
});

test('まだ見ていない特性の詳細は ??? で、名前も効果も出ない', () => {
  const s = fresh();
  const t = TRAIT_IDS.find(x => !s.traitSeen[x]);
  const d = unseenTraitDetail(t);
  assert.ok(d.includes('???'), '名前は ???');
  assert.equal(d.includes(TRAITS[t].name), false, '名前は出ない');
  assert.equal(d.includes(TRAITS[t].desc), false, '効果は出ない');
  assert.ok(d.includes('まだ見ていない特性'), '未入手だと分かる');
  const html = codexView(s, { tmode: 'trait', tcat: 'unseen', trank: '', q: '', pick: t }).html;
  assert.ok(html.includes('???'), '詳細パネルも ???');
  assert.equal(html.includes(TRAITS[t].name), false, '詳細パネルにも名前は出ない');
});

test('品の図鑑は従来どおりで、特性モードと品モードを行き来できる', () => {
  const s = fresh();
  const itemHtml = codexView(s, { tmode: 'item', cat: 'all', q: '' }).html;
  assert.ok(itemHtml.includes('図鑑のごほうび'), '品モードにはごほうびの行がある');
  assert.ok(itemHtml.includes('すべて '), '品モードのチップがある');
  const traitHtml = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '' }).html;
  assert.ok(traitHtml.includes('特性 0/211') || traitHtml.includes(`特性 ${seenCount(s)}/211`), '特性モードの見出しがある');
  assert.equal(traitHtml.includes('図鑑のごほうび'), false, '特性モードにはごほうびの行がない');
  assert.ok(traitHtml.includes('基本の特性'), '特性モードのチップがある');
  assert.ok(traitHtml.includes('ランク1'), 'ランクのチップがある');
  // 品を選ぶと従来の詳細、特性を選ぶと特性の詳細
  const seenId = Object.keys(s.seen)[0];
  assert.ok(codexView(s, { tmode: 'item', cat: 'all', q: '', pick: seenId }).html.includes('手に入る所'), '見た品は従来の詳細が出る');
  G.note(s, [{ id: 'dew', q: 30, traits: ['q1'] }]);
  const seenTrait = Object.keys(s.traitSeen)[0];
  assert.ok(codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '', pick: seenTrait }).html.includes('付く品の系統'), '見た特性は特性の詳細が出る');
});

console.log(n + ' tests OK');

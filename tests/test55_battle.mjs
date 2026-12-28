// バッチ55: 戦闘画面に見た敵の弱点を表示。
// - 敵を見た記録 s.foeSeen を新設する(戦闘が終わったときに記録。勝っても負けても逃げても戦ったことになる)
// - 戦闘画面の弱点表示は、見た敵だけ。まだの敵は ??? のまま(弱点なしの敵も、まだなら ???)
// - 戦闘の始まりに記録すると初めて会う敵の弱点がその場で見えてしまうため、始まりでは記録しない
// - 図鑑タブに敵の一覧も追加する(見た敵だけ名前・弱点、まだの敵は ??? で章の目安だけ)
// - 記録は NG+ にも引き継ぐ(図鑑の知識なので)。旧セーブは load() で foeSeen: {} を補完する
// - 表示だけの変更で、戦闘の数値・規則は変えない
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { startBattle } from '../src/battle.js';
import { codexView, enemyDetail, unseenEnemyDetail, foeChapter, ENEMY_IDS } from '../src/codex.js';
import { MATERIALS, RECIPES, TRAITS, ENEMIES } from '../src/data.js';

// Node には document がないため、iconURL 用に canvas の代わりを置く(絵の中身は見ない)
const fakeCtx = new Proxy({}, { get: () => (...args) => fakeCtx, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:,' }) };

let n = 0;
const test = (name, fn) => { fn(); n++; };
const fresh = () => G.newGame();
const cards = html => (html.match(/data-act="book"/g) || []).length;

test('敵は全部で53種で、弱点の内訳は火17・氷16・雷12・風7・なし1(星喰い)', () => {
  assert.equal(G.foeTotal(), 53);
  assert.equal(ENEMY_IDS.length, 53);
  const byWeak = {};
  for (const id of ENEMY_IDS) byWeak[ENEMIES[id].weak || 'null'] = (byWeak[ENEMIES[id].weak || 'null'] || 0) + 1;
  assert.deepEqual(byWeak, { fire: 17, ice: 16, bolt: 12, wind: 7, null: 1 });
  assert.equal(ENEMIES.eater.weak, null, '星喰いだけ弱点なし');
  assert.equal(ENEMIES.puyo.weak, 'bolt', 'つゆぷよの弱点は雷');
  assert.equal(ENEMIES.salam.weak, 'ice', '火とかげの弱点は氷');
});

test('敵の id と品・特性の id は重ならない(図鑑の選択が品や特性と取り違えない)', () => {
  const items = new Set([...Object.keys(MATERIALS), ...Object.keys(RECIPES)]);
  const traits = new Set(Object.keys(TRAITS));
  assert.deepEqual(ENEMY_IDS.filter(id => items.has(id)), []);
  assert.deepEqual(ENEMY_IDS.filter(id => traits.has(id)), []);
});

test('weakText は見た敵だけ弱点を出し、まだの敵は ???、弱点なしの敵は「弱点なし」', () => {
  const s = fresh();
  assert.equal(G.weakText(s, 'puyo'), '弱点:???', 'まだ戦っていない敵は ???');
  assert.equal(G.weakText(s, 'eater'), '弱点:???', '弱点なしの敵でも、まだなら ???');
  assert.equal(G.weakText(s, 'no-such-enemy'), '弱点:???', '知らない id も ???');
  G.noteFoes(s, ['puyo', 'salam', 'eater']);
  assert.equal(G.weakText(s, 'puyo'), '弱点:雷');
  assert.equal(G.weakText(s, 'salam'), '弱点:氷');
  assert.equal(G.weakText(s, 'eater'), '弱点なし', '見た弱点なしの敵は「弱点なし」');
  assert.equal(G.weakText(s, 'moth'), '弱点:???', '記録していない敵は ??? のまま');
});

test('noteFoes は戦った敵だけを記録し、知らない id は入れず、繰り返しても同じ', () => {
  const s = fresh();
  assert.deepEqual(s.foeSeen, {}, 'はじめは空');
  G.noteFoes(s, ['puyo', 'moth']);
  assert.deepEqual(s.foeSeen, { puyo: true, moth: true });
  G.noteFoes(s, ['puyo', 'no-such-enemy']);
  assert.deepEqual(s.foeSeen, { puyo: true, moth: true }, '知らない id は入らない');
  assert.equal(G.foeSeenCount(s), 2);
  assert.equal(s.sp, 30, '記録で SP は変わらない');
});

test('戦闘の始まりでは記録しない(初めての戦闘では弱点が ??? のまま)', () => {
  const s = fresh();
  const b = startBattle(s, ['puyo', 'moth']);
  assert.deepEqual(s.foeSeen, {}, '始まっただけでは見たことにならない');
  assert.equal(G.weakText(s, 'puyo'), '弱点:???');
  // 戦闘の数値は変わっていない(表示のための記録が戦闘に触れていない)
  assert.equal(b.enemies.length, 2);
  for (const e of b.enemies) {
    assert.equal(e.hp, ENEMIES[e.id].hp, `${e.id} の体力は定義どおり`);
    assert.equal(e.atk, ENEMIES[e.id].atk, `${e.id} の攻撃は定義どおり`);
    assert.equal(e.def, ENEMIES[e.id].def, `${e.id} の防御は定義どおり`);
    assert.equal(e.weak, ENEMIES[e.id].weak, `${e.id} の弱点は定義どおり`);
  }
});

test('foeSeen がない古い記録でも load で補完され、weakText・図鑑が落ちない', () => {
  const s = fresh();
  delete s.foeSeen;
  const o = G.load(JSON.stringify(s));
  assert.deepEqual(o.foeSeen, {}, 'load で空の記録が付く');
  assert.equal(G.weakText(o, 'puyo'), '弱点:???');
  assert.equal(G.foeSeenCount(o), 0);
  const bare = { ...fresh(), foeSeen: undefined };
  const v = codexView(bare, { tmode: 'enemy', ecat: 'all', q: '' });
  assert.ok(v.html.includes('敵 0/53'), 'foeSeen がなくても図鑑の敵タブが開く');
  assert.ok(v.html.includes('戦ったことのある敵だけが載る'), '見た敵がないときの文言が出る');
});

test('見た敵の記録は NG+ に引き継がれる(絆は引き継がれない)', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo', 'toad']);
  s.bond.toad = 5;
  const next = G.startCycle(s);
  assert.equal(next.ngp, 1);
  assert.deepEqual(next.foeSeen, { puyo: true, toad: true }, '見た敵は引き継がれる');
  assert.equal(G.weakText(next, 'puyo'), '弱点:雷', '次の周回でも弱点が見える');
  assert.deepEqual(next.bond, {}, '絆は引き継がれない(従来どおり)');
  // foeSeen のない古い記録からの周回でも落ちない
  const old = fresh();
  delete old.foeSeen;
  assert.deepEqual(G.startCycle(old).foeSeen, {}, '古い記録の周回でも空の記録が付く');
});

test('図鑑の敵の一覧は見た敵に名前・弱点が出て、まだの敵は ??? で章の目安だけ', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo', 'salam']);
  const list = codexView(s, { tmode: 'enemy', ecat: 'all', q: '' }).list();
  assert.equal(cards(list), 2, '「すべて」は見た敵だけが並ぶ(品・特性の図鑑と同じ流儀)');
  assert.ok(list.includes('つゆぷよ'), '見た敵の名前が出る');
  assert.ok(list.includes('弱点:雷'), '見た敵の弱点が出る');
  assert.ok(list.includes('火とかげ') && list.includes('弱点:氷'), 'もう一方の見た敵も出る');
  assert.equal(list.includes('はねもぐら'), false, 'まだの敵の名前は出ない');
  assert.equal(list.includes('???'), false, '「すべて」に ??? は出ない');
  const unseenList = codexView(s, { tmode: 'enemy', ecat: 'unseen', q: '' }).list();
  assert.equal(cards(unseenList), 53 - 2, 'まだ見ていない敵の数だけ並ぶ');
  assert.ok(unseenList.includes('???'), 'まだの敵は ???');
  assert.ok(unseenList.includes('第1章ごろ'), '章の目安が出る');
  assert.equal(unseenList.includes('はねもぐら'), false, 'まだの敵の名前は ??? の一覧にも出ない');
  assert.equal(cards(list) + cards(unseenList), 53, '見た敵とまだの敵を合わせると全部');
  // 並びは章の目安の早い順
  const chs = [...unseenList.matchAll(/第(\d+)章ごろ/g)].map(m => +m[1]);
  assert.ok(chs.every((v, i) => i === 0 || v >= chs[i - 1]), '章の目安の早い順に並ぶ');
});

test('図鑑の敵のチップの数が合う', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo', 'salam', 'toad']);
  const html = codexView(s, { tmode: 'enemy', ecat: 'all', q: '' }).html;
  assert.ok(html.includes('敵 3/53'), '見出しに敵の数が分母付きで出る');
  assert.ok(html.includes('すべて 3/53'), '「すべて」は見た敵の数');
  assert.ok(html.includes('見た敵 3/53'), '「見た敵」は見た敵の数');
  assert.ok(html.includes('まだ見ていない敵 50'), '「まだ見ていない敵」は残りの数');
  assert.equal(html.includes('図鑑のごほうび'), false, '敵モードにはごほうびの行がない(特性モードと同じ)');
  assert.ok(html.includes('名前・弱点・章の目安で探す'), '敵モードの検索の案内が出る');
});

test('見た敵の詳細に弱点と落とし物が出て、まだ見ていない落とし物は ???', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo']);
  const d = enemyDetail(s, 'puyo');
  assert.ok(d.includes('つゆぷよ'), '名前が出る');
  assert.ok(d.includes('弱点:雷'), '弱点が出る');
  assert.ok(d.includes('第1章ごろ'), '章の目安が出る');
  assert.ok(d.includes('落とし物'), '落とし物が出る');
  assert.ok(d.includes('丘の清水'), '見たことのある落とし物は名前で出る(はじめの持ち物にある露)');
  assert.ok(d.includes('???'), 'まだ見ていない落とし物は ???');
  assert.ok(codexView(s, { tmode: 'enemy', ecat: 'all', q: '', pick: 'puyo' }).html.includes('弱点:雷'), '詳細パネルにも弱点が出る');
});

test('まだ戦っていない敵の詳細は ??? で、名前も弱点も出ない', () => {
  const s = fresh();
  const d = unseenEnemyDetail('moth');
  assert.ok(d.includes('???'), '名前は ???');
  assert.equal(d.includes('はねもぐら'), false, '名前は出ない');
  assert.equal(d.includes('弱点'), false, '弱点は出ない');
  assert.ok(d.includes('第1章ごろ'), '章の目安だけ出る');
  assert.ok(d.includes('まだ戦ったことのない敵'), '未入手だと分かる');
  const html = codexView(s, { tmode: 'enemy', ecat: 'unseen', q: '', pick: 'moth' }).html;
  assert.ok(html.includes('???'), '詳細パネルも ???');
  assert.equal(html.includes('はねもぐら'), false, '詳細パネルにも名前は出ない');
});

test('敵の検索は名前・弱点・章の目安で引ける。まだの敵は名前では引けない', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo', 'salam']);
  const byName = codexView(s, { tmode: 'enemy', ecat: 'all', q: 'つゆぷよ' }).list();
  assert.ok(byName.includes('つゆぷよ'), '名前で引ける');
  assert.equal(byName.includes('火とかげ'), false, '違う名前は出ない');
  const byWeak = codexView(s, { tmode: 'enemy', ecat: 'all', q: '弱点:雷' }).list();
  assert.ok(byWeak.includes('つゆぷよ'), '弱点の言葉で引ける');
  assert.equal(byWeak.includes('火とかげ'), false, '違う弱点は出ない');
  const byChapter = codexView(s, { tmode: 'enemy', ecat: 'all', q: '第1章ごろ' }).list();
  assert.ok(byChapter.includes('つゆぷよ'), '章の目安で引ける');
  const unseenByName = codexView(s, { tmode: 'enemy', ecat: 'unseen', q: 'はねもぐら' }).list();
  assert.equal(unseenByName.includes('???'), false, '未入手の一覧は名前では引けない');
  const unseenByChapter = codexView(s, { tmode: 'enemy', ecat: 'unseen', q: '第1章ごろ' }).list();
  assert.ok(unseenByChapter.includes('???'), '未入手の一覧は章の目安で引ける');
  const none = codexView(s, { tmode: 'enemy', ecat: 'all', q: '存在しない言葉xyz' }).list();
  assert.ok(none.includes('見つからない'), '一致なしの文言が出る');
});

test('敵に会う章の目安は地図から決まる', () => {
  assert.equal(foeChapter('puyo'), 1, 'つゆぷよは第1章');
  assert.equal(foeChapter('bear'), 1, 'どんぐり大将は第1章');
  assert.equal(foeChapter('toad'), 2, '霧の主は第2章');
  assert.equal(foeChapter('eater'), 9, '星喰いは第9章');
  assert.equal(foeChapter('e_star'), 2, '星呑み狼は第2章ごろの寄り道');
  const perChapter = {};
  for (const id of ENEMY_IDS) perChapter[foeChapter(id)] = (perChapter[foeChapter(id)] || 0) + 1;
  assert.deepEqual(perChapter, { 1: 6, 2: 6, 3: 6, 4: 6, 5: 6, 6: 6, 7: 6, 8: 6, 9: 5 }, '章ごとの敵の数');
});

test('品・特性の図鑑は従来どおりで、敵モードと行き来できる', () => {
  const s = fresh();
  G.noteFoes(s, ['puyo']);
  const itemHtml = codexView(s, { tmode: 'item', cat: 'all', q: '' }).html;
  assert.ok(itemHtml.includes('図鑑のごほうび'), '品モードにはごほうびの行がある');
  assert.ok(itemHtml.includes('敵 1/53'), '品モードの見出しにも敵の数が出る');
  const traitHtml = codexView(s, { tmode: 'trait', tcat: 'all', trank: '', q: '' }).html;
  assert.ok(traitHtml.includes('敵 1/53'), '特性モードの見出しにも敵の数が出る');
  const enemyHtml = codexView(s, { tmode: 'enemy', ecat: 'all', q: '' }).html;
  assert.ok(enemyHtml.includes('敵 1/53'), '敵モードの見出しに数が残る');
  assert.ok(enemyHtml.includes('つゆぷよ'), '敵モードに一覧が出る');
});

console.log(n + ' tests OK');

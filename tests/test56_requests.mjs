// tests/test56_requests.mjs — 風見の丘の狩人ハルの依頼の連鎖
// 攻撃の道具を求める6件の連鎖(r1〜r6)。第2章から開く。
// 実測の結果、未使用かつ心得レシピありの「回復の品」は elixir ただ1種のみで、
// 回復テーマの6件連鎖は組めなかった(バッチ56の担当の実測)。そのためテーマを
// 攻撃の道具に変えた。未使用・心得ありの攻撃の道具(kind=item・target one/all)は
// 13種あり、そのうち tier 0〜3 の6種を章に沿って選んだ。
// いずれも tier <= 章で、第2章(ch 1)から心得で覚えられ、連鎖も第2章から始まる。
// 報酬は開始章に合わせた額(SP 80→320・ジェム 4→18)。3件目にお礼に月露2個・品質150。
// 要求品はすべて心得レシピで、既存の17連鎖の品と第5章の看板3品と重ならない。
// 攻撃の道具は消耗品で2個納め、ポーチに入れたものは納められない。
// 開始章を第2章にしたため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に r1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test56_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'hunt');

test('新連鎖 hunt は6件で、品はすべて攻撃の道具の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'hunt');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ハル');
  assert.deepEqual(chain.map(r => r.id), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.equal(rec.kind, 'item', r.id + ' は攻撃の道具ではない(kind ' + rec.kind + ')');
    assert.ok(rec.target === 'one' || rec.target === 'all', r.id + ' は攻撃の道具ではない(target ' + rec.target + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
  // 6件とも消耗品で2個納め
  assert.deepEqual(chain.map(r => RECIPES[r.item].kind), ['item', 'item', 'item', 'item', 'item', 'item']);
  assert.deepEqual(chain.map(r => r.n), [2, 2, 2, 2, 2, 2]);
  // 第2章の2件は第2章から、第3章の2件は第3章から、第4章の2件は第4章から
  assert.deepEqual(chain.map(r => r.ch), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(chain.map(r => r.item), ['bomb', 'stoneshot', 'frost', 'gale', 'zap', 'flare']);
  assert.deepEqual(chain.map(r => RECIPES[r.item].tier), [0, 0, 1, 1, 2, 3]);
});

test('新連鎖の品は既存の17連鎖の品と重ならない', () => {
  // appraise・lore は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(いなずま筒を ad4 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'hunt' && r.chain !== 'appraise' && r.chain !== 'lore').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  // 回復の品(霊薬)は使っていない。回復テーマでは elixir ただ1種しか未使用の心得レシピがなかった
  assert.ok(!chain.some(r => r.item === 'elixir'), '回復の品 elixir を要求している');
  // ほかの未使用の攻撃の道具(つぶて袋以外の tier 0〜4)は使っていない
  for (const id of ['pinwheel', 'sporebag', 'hook', 'leechjar', 'drill', 'magnet', 'chili']) assert.ok(!chain.some(r => r.item === id), 'ほかの攻撃の道具 ' + id + ' を要求している');
});

test('第1章までは出ず、第2章から開く', () => {
  const s = G.newGame();
  const r1 = G.REQUESTS.find(r => r.id === 'r1');
  assert.equal(G.requestState(s, r1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  assert.equal(G.requestState(s, r1), 'open', '第2章から開く');
  // 第3章の2件は第2章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'r3')), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'r3')), 'wait', '第3章でも前の依頼が残れば次は出ない');
});

test('風見の丘の狩人ハルの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 1;
  const r1 = G.REQUESTS.find(r => r.id === 'r1');
  assert.equal(G.deliver(s, 'r1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'bomb', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, r1), 0);
  s.inv.push({ uid: s.uid++, id: 'bomb', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'bomb', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, r1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('bomb'));
  const r = G.deliver(s, 'r1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(80 * rate));
  assert.equal(r.reward.gem, Math.round(4 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'r2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 1;
  for (const id of ['r1', 'r2']) s.requests.done[id] = true;
  const r3 = G.REQUESTS.find(r => r.id === 'r3');
  assert.equal(G.requestState(s, r3), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, r3), 'open');
  s.inv.push({ uid: s.uid++, id: 'frost', q: 250, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'frost', q: 220, traits: [] });
  const r = G.deliver(s, 'r3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'r4', '同じ第3章の次の依頼が出る');
  s.inv.push({ uid: s.uid++, id: 'gale', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'gale', q: 280, traits: [] });
  const r2 = G.deliver(s, 'r4');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '次の依頼は第4章のものなので、第3章のいまはまだ出ない');
  s.chapter = 3;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'r5')), 'open', '第4章になると次の依頼が開く');
});

test('お気に入りとポーチの攻撃の道具は納められない', () => {
  const s = G.newGame(); s.chapter = 1;
  const r1 = G.REQUESTS.find(r => r.id === 'r1');
  const b1 = { uid: s.uid++, id: 'bomb', q: 150, traits: [] };
  const b2 = { uid: s.uid++, id: 'bomb', q: 120, traits: [] };
  s.inv.push(b1, b2);
  assert.equal(G.deliverableCount(s, r1), 2);
  s.fav.bomb = true;
  assert.equal(G.deliverableCount(s, r1), 0, 'お気に入りは納められない');
  delete s.fav.bomb;
  assert.equal(G.deliverableCount(s, r1), 2);
  s.pouch[0] = b1.uid;
  assert.equal(G.deliverableCount(s, r1), 1, 'ポーチに入れたものは納められない');
  s.pouch[0] = null;
  assert.equal(G.deliverableCount(s, r1), 2);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['r1', 'r2', 'r3', 'r4', 'r5']) s.requests.done[id] = true;
  const r6 = G.REQUESTS.find(r => r.id === 'r6');
  assert.equal(G.requestState(s, r6), 'open');
  s.inv.push({ uid: s.uid++, id: 'flare', q: 400, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'flare', q: 380, traits: [] });
  assert.equal(G.deliverableCount(s, r6), 2);
  const rate = G.marketRate(s, G.marketCatOf('flare')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'r6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(320 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test56_requests: ${n} tests passed`);

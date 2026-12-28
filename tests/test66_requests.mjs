// tests/test66_requests.mjs — 風見の丘の風車守フウタの依頼の連鎖
// 丘の暮らしに要る中間素材を求める6件の連鎖(s1〜s6)。第2章から開く。
// 実測の結果、tier 0 で未使用かつ心得レシピありの中間素材は草すき紙・木の実油・より糸・
// 煎じ薬種・はぜ粉・松やに玉のちょうど6種だった。草すき紙だけは心得ではなくはじめから
// 覚えているレシピ(START_RECIPES)で、バッチ50の実測の「tier 0 は5種」は心得だけを
// 数えたもの。残りの5種はいずれも第1章(ch 0)の心得で覚えられる。
// いずれも tier 0 なので第1章から作れるが、第1章の品質上限は100のため品質100→350の
// 並びは第1章開始では果たせない。そこで開始を第2章(ch 1)にずらし、forest・hunt 連鎖と
// 同じ並び(章 [1,1,2,2,3,3]、品質 100→350、報酬 SP 80→320・ジェム 4→18)とした。
// 3件目にお礼に月露2個・品質150。
// 要求品はすべて心得レシピかはじめから覚えているレシピで、既存の18連鎖の品と
// 第5章の看板3品と重ならない。中間素材は装備できないので、納められない場合の確認は
// お気に入りで行う。
// 開始章を第2章にしたため、tests/test.mjs と tests/test36_requests.mjs の
// 受付中一覧の期待値に s1 が加わる(仕様変更への追従で、期待値を弱める変更ではない)。
// node tests/test66_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'windmill');

test('新連鎖 windmill は6件で、品はすべて丘の tier 0 中間素材の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'windmill');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'フウタ');
  assert.deepEqual(chain.map(r => r.id), ['s1', 's2', 's3', 's4', 's5', 's6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.equal(rec.kind, 'material', r.id + ' は中間素材ではない');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.equal(rec.tier, 0, r.id + ' は tier 0 の中間素材ではない(tier ' + rec.tier + ')');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.equal(r.n, 2, r.id + ' は2個納める頼みではない');
  }
  // 草すき紙だけはじめから覚えているレシピで、残りの5種は第1章の心得
  assert.ok(START_RECIPES.includes('paper'), '草すき紙ははじめから覚えているレシピではない');
  for (const id of ['oil', 'cordage', 'medicine', 'blackpowder', 'pineball']) {
    assert.ok(SKILLS.some(k => k.id === 'r_' + id && k.ch === 0), id + ' の心得は第1章から覚えられるものではない');
  }
  // 第2章の2件は第2章から、第3章の2件は第3章から、第4章の2件は第4章から
  assert.deepEqual(chain.map(r => r.ch), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(chain.map(r => r.item), ['paper', 'oil', 'cordage', 'medicine', 'blackpowder', 'pineball']);
  // 品質は 100→350 で、第1章の上限100を超える並びのため第2章開始にしている
  assert.deepEqual(chain.map(r => r.q), [100, 150, 200, 250, 300, 350]);
  assert.ok(chain.some(r => r.q > CAPS[0]), '第1章開始なら品質100→350の並びは果たせないはず');
});

test('新連鎖の品は onsen 連鎖の再利用1種を除いて既存の18連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'windmill').map(r => r.item));
  // 煎じ薬種だけは、湯けむりの隠れ里の湯守ユラの連鎖(onsen)で再利用されている
  // (未使用の品27種に対して6連鎖×6件=36枠のため、9枠は再利用で補った仕様変更)。
  // 再利用されるのはこの1種だけで、ほかの品の重なりは許さない
  for (const r of chain) {
    if (!old.has(r.item)) continue;
    assert.ok(r.item === 'medicine' && G.requestById('y1').item === 'medicine', r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  }
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  // tier 3 の未使用品(鉄糸の織物・岩の核・磨き硝子・銅の針金)を使っていない
  for (const id of ['steelcloth', 'core1', 'lens', 'copperwire']) assert.ok(!chain.some(r => r.item === id), 'tier 3 の品 ' + id + ' を要求している');
});

test('第1章までは出ず、第2章から開く', () => {
  const s = G.newGame();
  const s1 = G.REQUESTS.find(r => r.id === 's1');
  assert.equal(G.requestState(s, s1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 1;
  assert.equal(G.requestState(s, s1), 'open', '第2章から開く');
  // 第3章の2件は第2章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 's3')), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 's3')), 'wait', '第3章でも前の依頼が残れば次は出ない');
});

test('風見の丘の風車守フウタの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 1;
  const s1 = G.REQUESTS.find(r => r.id === 's1');
  assert.equal(G.deliver(s, 's1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'paper', q: 90, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, s1), 0);
  s.inv.push({ uid: s.uid++, id: 'paper', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'paper', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, s1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('paper'));
  const r = G.deliver(s, 's1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(80 * rate));
  assert.equal(r.reward.gem, Math.round(4 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 's2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 1;
  for (const id of ['s1', 's2']) s.requests.done[id] = true;
  const s3 = G.REQUESTS.find(r => r.id === 's3');
  assert.equal(G.requestState(s, s3), 'locked', '第3章の依頼は第2章ではまだ出ない');
  s.chapter = 2;
  assert.equal(G.requestState(s, s3), 'open');
  s.inv.push({ uid: s.uid++, id: 'cordage', q: 250, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'cordage', q: 220, traits: [] });
  const r = G.deliver(s, 's3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 's4', '同じ第3章の次の依頼が出る');
  s.inv.push({ uid: s.uid++, id: 'medicine', q: 300, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'medicine', q: 280, traits: [] });
  const r2 = G.deliver(s, 's4');
  assert.ok(r2.ok, r2.why);
  assert.equal(r2.next, null, '次の依頼は第4章のものなので、第3章のいまはまだ出ない');
  s.chapter = 3;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 's5')), 'open', '第4章になると次の依頼が開く');
});

test('お気に入りの中間素材は納められない', () => {
  const s = G.newGame(); s.chapter = 1;
  const s1 = G.REQUESTS.find(r => r.id === 's1');
  s.inv.push({ uid: s.uid++, id: 'paper', q: 150, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'paper', q: 120, traits: [] });
  assert.equal(G.deliverableCount(s, s1), 2);
  s.fav.paper = true;
  assert.equal(G.deliverableCount(s, s1), 0, 'お気に入りは納められない');
  delete s.fav.paper;
  assert.equal(G.deliverableCount(s, s1), 2);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 3;
  for (const id of ['s1', 's2', 's3', 's4', 's5']) s.requests.done[id] = true;
  const s6 = G.REQUESTS.find(r => r.id === 's6');
  assert.equal(G.requestState(s, s6), 'open');
  s.inv.push({ uid: s.uid++, id: 'pineball', q: 400, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'pineball', q: 380, traits: [] });
  assert.equal(G.deliverableCount(s, s6), 2);
  const rate = G.marketRate(s, G.marketCatOf('pineball')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 's6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(320 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test66_requests: ${n} tests passed`);

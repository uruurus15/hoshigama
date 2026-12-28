// tests/test47_requests.mjs — 星の塔の道先案内人ミチルの依頼の連鎖
// 塔への道のりに要る品と、塔のてっぺんにふさわしい品を求める6件の連鎖(o1〜o6)。
// 実測の結果、tier 8 で未使用かつ心得レシピありの品は箒星・星織りの衣の2品だけだった。
// 銀河瓶はひらめき品(陽の鏡ならぬ星くず大花火からのひらめきで、心得がない)で、天の甘露は薬師の e6 で使用済み。
// 塔のレシピの環に入る素材(竜革・灼鉄・炎の核)でできた未使用の品も、火の鳥の羽箒・地鳴り槌の2品だけ。
// 火渡りの護符は環に3種とも入るが物語の品(key)で頼みには出せない。彗星虫は採取品で、品質350は地図の品質範囲では果たせない。
// そのため残り2件は星の名を持つ品(星しずくの秘薬・青鉄の星杖)で補った。どちらも心得レシピで、tier は章以下。
// 第8章の3件は第8章(ch 7)から、第9章の3件は第9章(ch 8)から開く。
// 要求品はすべて心得レシピで、既存の14連鎖の品と重ならない。
// node tests/test47_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'guide');

test('新連鎖 guide は6件で、品はすべて心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'guide');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'ミチル');
  assert.deepEqual(chain.map(r => r.id), ['o1', 'o2', 'o3', 'o4', 'o5', 'o6']);
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(['material', 'item', 'weapon', 'armor', 'charm', 'tool'].includes(rec.kind), r.id + ' は頼める種類の品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!r.item.startsWith('x_'), r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
  // 第8章の3件は第8章から、第9章の3件は第9章から
  assert.deepEqual(chain.slice(0, 3).map(r => r.ch), [7, 7, 7]);
  assert.deepEqual(chain.slice(3).map(r => r.ch), [8, 8, 8]);
  // tier 8 の品は第9章の3件のうち2件(箒星・星織りの衣)。残りの1件は星の名を持つ杖
  assert.deepEqual(chain.slice(3).map(r => r.item), ['staff2', 'broomstar', 'coat3']);
  assert.equal(RECIPES['broomstar'].tier, 8);
  assert.equal(RECIPES['coat3'].tier, 8);
});

test('新連鎖の品は既存の14連鎖の品と重ならない', () => {
  // lore・seeker・tempo・detour は後の連鎖で、品を特性の切り口で再利用しているため「既存」から除く(火の鳥の羽箒を ad6、地鳴り槌を ae3・火の鳥の羽箒を ae6、火の鳥の羽箒を af6、地鳴り槌を ag3 で再利用している)
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'guide' && r.chain !== 'lore' && r.chain !== 'seeker' && r.chain !== 'tempo' && r.chain !== 'detour').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  // 第5章の看板3品と、使えない tier 8 の品(ひらめき品の銀河瓶・薬師の天の甘露)を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'galaxy', 'ambrosia']) assert.ok(!chain.some(r => r.item === id), '使えない品 ' + id + ' を要求している');
  // 塔の連鎖(n1〜n6)と赤火の山の連鎖(m1〜m6)の品とも重ならない
  for (const id of ['stardust', 'skycloth', 'starsteel', 'essence4', 'dawnglass', 'staff4', 'drakeleather', 'hellingot', 'firecore', 'spiritoil', 'meltbomb', 'dragonfang']) assert.ok(!chain.some(r => r.item === id), '塔・赤火の山の連鎖の品 ' + id + ' と重なる');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const o1 = G.REQUESTS.find(r => r.id === 'o1');
  assert.equal(G.requestState(s, o1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, o1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'o1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, o1), 'open', '第8章から開く');
  // 第9章の3件は第8章ではまだ出ない
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'o4')), 'locked', '第9章の依頼は第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'o4')), 'wait', '第9章でも前の依頼が残れば次は出ない');
});

test('星の塔の道先案内人ミチルの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const o1 = G.REQUESTS.find(r => r.id === 'o1');
  assert.equal(G.deliver(s, 'o1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'phoenix', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, o1), 0);
  s.inv.push({ uid: s.uid++, id: 'phoenix', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, o1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('phoenix'));
  const r = G.deliver(s, 'o1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'o2', '次の依頼が出る');
});

test('連鎖の途中でお礼に月露がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['o1', 'o2']) s.requests.done[id] = true;
  const o3 = G.REQUESTS.find(r => r.id === 'o3');
  assert.equal(G.requestState(s, o3), 'open');
  s.inv.push({ uid: s.uid++, id: 'tonic', q: 500, traits: [] });
  const r = G.deliver(s, 'o3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(it => it.id === 'moondew' && it.q === 150), '月露は品質150');
  assert.equal(r.next, null, '次の依頼は第9章のものなので、第8章のいまはまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'o4')), 'open', '第9章になると次の依頼が開く');
});

test('装備中の杖は納められない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['o1', 'o2', 'o3']) s.requests.done[id] = true;
  const o4 = G.REQUESTS.find(r => r.id === 'o4');
  const it = { uid: s.uid++, id: 'staff2', q: 600, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, o4), 1);
  assert.ok(G.equip(s, it.uid), '杖を装備できる');
  assert.equal(G.deliverableCount(s, o4), 0, '装備中は納められない');
  assert.ok(G.equip(s, it.uid), '杖を外せる');
  assert.equal(G.deliverableCount(s, o4), 1);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['o1', 'o2', 'o3', 'o4', 'o5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'o6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'coat3', q: 800, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('coat3')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'o6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test47_requests: ${n} tests passed`);

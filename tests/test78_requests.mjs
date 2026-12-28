// tests/test78_requests.mjs — 新しい依頼主1人の連鎖(af1〜af6)
// 手数の研究家コウからの頼み。appraise・master・lore・seeker に続く第5の
// 特性連鎖で、u10 を使う6件の連鎖。依頼の定義の trait 欄(バッチ77)を
// そのまま使う。特定の特性を持つ品を納める6件の連鎖。
// 品は既存の連鎖の再利用で補う(薬草茶が mill と herb の2連鎖で使われている
// 前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。特性の
// 切り口が別なので、同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは第7章開始の seeker 連鎖の手本どおり
// (章 [6,6,7,7,8,8]、品質 400→850、SP 300→600・ジェム 15→40)。3件目に
// お礼に月露2個・品質150。u10(無限の手数)は寄り道・周回特性を親に要らない
// u 系のうち seeker で使われなかった最後の1種で、第6章(ch 5)では2段階の
// 経路が見つからず第7章(ch 6)から付けられる。f17・f19・f25 は第6章から
// 付けられる f 系のうち連鎖で使われていなかった残りで、m_b_2・m_c_2 は
// 第8章(ch 7)から付けられる m_*_2 の残り。特性は、その章までに現実に
// 付けられるものだけを選んだ。実測の方法は、環に入る素材の traitCands の
// 和に fuse(章)を掛けて付けられる特性を求め、さらに tests/trait_check.mjs
// の検証器で、親の融合特性を付けた中間素材を環に入れる2段階の経路まで
// 実調合で確かめたもの。実調合でのできあがり品質は q=999 の素材で作って
// blizzard 700・frostmantle 700・dragonfang 850・drakestaff 850・
// meltbomb 999・phoenix 999 で、要求する品質 400・450・550・650・750・
// 850 をすべて満たす。実測のスクリプトと出力は
// ~/workspace/goals/goal-3/hidden_files/ の measure-traits-r28.mjs・
// traits-out-r28.txt・probe-quality-r28.mjs・probe-quality-out-r28.txt・
// probe-ch5-r28.mjs・probe-m2-r28.mjs。要求品はすべて心得レシピで、
// key / explore 種とひらめき品は使わない。第5章の看板3品と磨き硝子も
// 使わない。特性付きの品は1個ずつ納める。開始章が第7章のため、
// tests/test36_requests.mjs と tests/test70_requests.mjs の受付中一覧の
// 期待値に af1 が加わり、連鎖数の期待値も 31本から32本になる(仕様変更への
// 追従で、期待値を弱める変更ではない)。特性連鎖の品を再利用しているため、
// tests/test39_requests.mjs・test41_requests.mjs・test45_requests.mjs・
// test47_requests.mjs・test70_requests.mjs の「既存」からも tempo を除く。
// node tests/test78_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { TRAITS, SKILLS, START_RECIPES, CAPS, MATERIALS, meets } from '../src/data.js';
import { checkTrait, makeWithTrait } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('特性付きの依頼は、その特性を持つ品だけが納品の対象になる', () => {
  const s = G.newGame();
  const r = { item: 'blizzard', q: 30, n: 1, trait: 'f17' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'blizzard', 400, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'blizzard', 400, ['f19'])); // ちがう特性
  assert.equal(G.deliverableCount(s, r), 0, 'ちがう特性の品は納められない');
  s.inv.push(it(s.uid++, 'blizzard', 400, ['f17']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('上位の合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'drakestaff', q: 30, n: 1, trait: 'u10' };
  s.inv.push(it(s.uid++, 'drakestaff', 600, ['f27', 'f03'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは上位の合成特性にならない');
  s.inv.push(it(s.uid++, 'drakestaff', 600, ['u10']));
  assert.equal(G.deliverableCount(s, r), 1);
});

const chain = G.REQUESTS.filter(r => r.chain === 'tempo');
const EXPECT = {
  ids: ['af1', 'af2', 'af3', 'af4', 'af5', 'af6'],
  items: ['blizzard', 'frostmantle', 'dragonfang', 'drakestaff', 'meltbomb', 'phoenix'],
  traits: ['f17', 'f19', 'f25', 'u10', 'm_b_2', 'm_c_2'],
  ch: [6, 6, 7, 7, 8, 8], q: [400, 450, 550, 650, 750, 850], n: [1, 1, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 tempo は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'tempo');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'コウ', '依頼主がちがう');
  assert.deepEqual(chain.map(r => r.id), EXPECT.ids, '依頼の並びがちがう');
  assert.deepEqual(chain.map(r => r.item), EXPECT.items, '品がちがう');
  assert.deepEqual(chain.map(r => r.trait), EXPECT.traits, '特性がちがう');
  assert.deepEqual(chain.map(r => r.ch), EXPECT.ch, '章がちがう');
  assert.deepEqual(chain.map(r => r.q), EXPECT.q, '品質がちがう');
  assert.deepEqual(chain.map(r => r.n), EXPECT.n, '数がちがう');
  assert.deepEqual(chain.map(r => r.reward.sp), EXPECT.sp, 'SP がちがう');
  assert.deepEqual(chain.map(r => r.reward.gem), EXPECT.gem, 'ジェムがちがう');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(!rec.spark, r.id + ' はひらめき品');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.ok(TRAITS[r.trait], r.id + ' の特性がない');
  }
  // 第5章の看板3品と磨き硝子を使っていない
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'tempo が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z・aa・ab・ac・ad・ae を使い切ったため af1〜af6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'tempo').map(r => r.item));
  const reused = { blizzard: 'i6', frostmantle: 'g2', dragonfang: 'm6', drakestaff: 'g3', meltbomb: 'm5', phoenix: 'o1' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第6章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('af1')), 'locked', 'af1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('af1')), 'locked', 'af1 が第6章で出ている');
  s.chapter = 6;
  assert.equal(G.requestState(s, G.requestById('af1')), 'open', 'af1 が第7章で開かない');
  assert.equal(G.requestState(s, G.requestById('af2')), 'wait', 'af2 は第7章でも前の依頼が残れば出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.requestById('af6')), 'wait', 'af6 は第9章でも前の依頼が残れば出ない');
  // 第9章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'af1'), '第9章で af1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 6;
  const af1 = G.requestById('af1');
  assert.equal(G.deliver(s, 'af1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'blizzard', 400, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, af1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'af1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'blizzard', 400, ['f17']));
  assert.equal(G.deliverableCount(s, af1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('blizzard'));
  const r = G.deliver(s, 'af1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'af2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'blizzard' && i.traits.length === 0), '特性なしの品は残る');
});

test('3件目は月露のお礼がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['af1', 'af2']) s.requests.done[id] = true;
  const af3 = G.requestById('af3');
  assert.equal(G.requestState(s, af3), 'open');
  s.inv.push(it(s.uid++, 'dragonfang', 600, ['f25']));
  const r = G.deliver(s, 'af3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'af4', '次の依頼が出る');
});

test('上位の合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['af1', 'af2', 'af3']) s.requests.done[id] = true;
  const af4 = G.requestById('af4');
  assert.equal(G.requestState(s, af4), 'open');
  s.inv.push(it(s.uid++, 'drakestaff', 700, ['f27', 'f03'])); // 親だけ
  assert.equal(G.deliverableCount(s, af4), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'af4').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'drakestaff', 700, ['u10']));
  const r = G.deliver(s, 'af4');
  assert.ok(r.ok, r.why);
  assert.equal(r.next, null, '次の依頼は第9章からなので、第8章ではまだ出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.requestById('af5')), 'open', '第9章になると次の依頼が開く');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['af1', 'af2', 'af3', 'af4', 'af5']) s.requests.done[id] = true;
  const af6 = G.requestById('af6');
  assert.equal(G.requestState(s, af6), 'open');
  s.inv.push(it(s.uid++, 'phoenix', 900, ['m_c_2']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('phoenix'));
  const r = G.deliver(s, 'af6');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(600 * rate));
  assert.equal(r.reward.gem, Math.round(40 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next, null, '連鎖の最後に次はない');
});

// ---- 実調合で特性が付くこと: 依頼の章までに、求める特性を品に付けられる ----
// f17・f19・f25・m_b_2・m_c_2 の親は基本特性で、u10 の親は融合特性どうし
// なので、u10 だけ親の特性を付けた中間素材を環に入れる2段階の経路が要る。
// tests/trait_check.mjs の検証器が、第1段階で中間素材に融合特性を付けて
// 実際に作り、第2段階でその中間素材を最終品の環に入れて evaluate で確かめる。
// 寄り道特性・周回特性は使わない。
// 合成特性の親をたどり、基本特性だけから作れるか
const basicOnly = (id, seen = new Set()) => {
  if (seen.has(id)) return false;
  seen.add(id);
  if (/^[a-z]+[1-3]$/.test(id)) return true;
  const t = TRAITS[id];
  if (!t || !t.from) return false;
  return t.from.every(p => basicOnly(p, new Set(seen)));
};
const isBasic = t => /^[a-z]+[1-3]$/.test(t);

test('求める特性は、その章までの調合で実際に付けられる', () => {
  for (const r of chain) {
    // 合成特性はその章までに解けていること
    assert.ok((TRAITS[r.trait].ch ?? 0) <= r.ch, r.id + ' の特性 ' + r.trait + ' は第' + (r.ch + 1) + '章までに解けない');
    // 親は2人で、基本特性だけから作れる(寄り道・周回特性は要らない)
    const parents = TRAITS[r.trait].from || [];
    assert.equal(parents.length, 2, r.id + ' の特性 ' + r.trait + ' の親が2人ではない');
    for (const p of parents) {
      assert.ok(basicOnly(p), r.id + ' の親 ' + p + ' は基本特性だけから作れない');
      // 親が融合特性なら、その親も基本特性だけから作れる
      if (TRAITS[p]?.from) assert.ok(TRAITS[p].from.every(q => isBasic(q) || basicOnly(q)), r.id + ' の親 ' + p + ' の親が基本特性ではない');
    }
    const checked = checkTrait(r.item, r.trait, r.ch);
    assert.ok(checked, r.id + ' の ' + r.trait + ' を付ける経路が見つからない');
    assert.ok(checked.ok, r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
  }
});

test('u10 は第6章では付けられず、第7章から付けられる', () => {
  // u10 の親 f27・f03 は第6章の素材で付けられるが、2段階の経路では
  // 第6章の環に親を運ぶ中間素材がそろわない。実測で第6章は0品、第7章は105品
  // (吹雪の箱は tier 6 なので第7章から作れる品で確かめる)
  assert.ok(!checkTrait('blizzard', 'u10', 5)?.ok, 'u10 が第6章で付いてしまう');
  assert.ok(checkTrait('blizzard', 'u10', 6)?.ok, 'u10 が第7章で付かない');
});

test('f17 は第6章から付けられる', () => {
  // f17・f19・f25 は第6章から付けられる f 系の残りで、連鎖では第7章から使う
  // (ひだまり軟膏は tier 0 なので第6章から作れる品で確かめる)
  assert.ok(checkTrait('salve', 'f17', 5)?.ok, 'f17 が第6章で付かない');
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる。
  // できあがりの品質は、q=999 の素材で作ったときの実測値
  // (blizzard 700・frostmantle 700・dragonfang 850・drakestaff 850・
  // meltbomb 999・phoenix 999)が要求する品質を満たす。
  const s = G.newGame();
  for (const r of chain) {
    s.chapter = r.ch;
    const made = makeWithTrait(r.item, r.trait, r.ch, 999, CAPS[r.ch]);
    assert.ok(made?.made, r.id + ' の ' + r.item + ' が作れない');
    assert.ok(made.made.traits.includes(r.trait), r.id + ' の作った品に特性 ' + r.trait + ' が付かない');
    assert.ok(made.made.q >= r.q, r.id + ' の作った品の品質が足りない: ' + made.made.q + ' < ' + r.q);
    made.made.uid = s.uid++;
    s.inv.push(made.made);
    assert.equal(G.deliverableCount(s, G.requestById(r.id)), 1, r.id + ' の作った特性付きの品が納められない');
    const res = G.deliver(s, r.id);
    assert.ok(res.ok, r.id + ' の作った特性付きの品が納められない: ' + res.why);
  }
  // 連鎖の最後まで納めたので次はない
  assert.equal(G.deliver(s, 'af6').ok, false, '終えた連鎖がもう一度納められる');
});

console.log(`test78_requests: ${n} tests passed`);

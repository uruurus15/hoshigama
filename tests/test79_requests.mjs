// tests/test79_requests.mjs — 新しい依頼主1人の連鎖(ag1〜ag6)
// 寄り道の蒐集家シンからの頼み。appraise・master・lore・seeker・tempo に続く第6の
// 特性連鎖で、m_s_2・z02・z03 を軸にする6件の連鎖。依頼の定義の trait 欄(バッチ77)を
// そのまま使う。特定の特性を持つ品を納める6件の連鎖。
// 品は既存の連鎖の再利用で補う(薬草茶が mill と herb の2連鎖で使われている
// 前例と同じく、品の再利用は連鎖の切り口が別なら許されている)。特性の
// 切り口が別なので、同じ品でも別の頼みになる。連鎖の中では品も特性も重ならない。
// 章・品質・報酬の並びは第7章開始の seeker 連鎖の手本どおり
// (章 [6,6,7,7,8,8]、品質 400→850、SP 300→600・ジェム 15→40)。3件目に
// お礼に月露2個・品質150。z 系は4種(z01〜z04)しかなく、6件の連鎖には
// ならない。z02・z03 は親が基本特性だけの z 系で、m_s_2 も基本特性だけから
// 作れる。残りの3件は、親に寄り道特性を要る u 系(u12・u11・u07)で補う。
// u13 は周回特性を親に要るため使えない。u07 は第7章では親の x_sap を運ぶ
// 素材がそろわず(寄り道6番の素材は全て tier 7)、第8章から付けられる。
// この連鎖は、これまでの5連鎖とちがい、親に寄り道特性を要る特性を使う。
// 親の決まりは「基本特性か寄り道特性だけで、周回特性は要らない」になる。
// 寄り道特性は採取素材の traitCands には出ないが、寄り道の地方で採取した
// 素材には付くことがある(src/game.js の rollTraits の side の分岐)。
// u12・u11・u07 の経路は2段階で、合成特性を付けた中間素材と、寄り道特性の
// 付いた素材を最終品の環に入れる。z02・z03 の経路は3段階で、f 系の中間素材
// から u 系の中間素材を作り、最終品の環に入れる。特性は、その章までに現実に
// 付けられるものだけを選んだ。実測の方法は、環に入る素材の traitCands の
// 和に fuse(章)を掛けて付けられる特性を求め、さらに tests/trait_check.mjs
// の検証器で、親の特性を付けた中間素材を環に入れる経路まで実調合で確かめた
// もの。実調合でのできあがり品質は q=999 の素材で作って雪崩筒 700・
// 霜鍛え鋼 700・地鳴り槌 850・竜革の鎧 850・星くず大花火 999・星鋼 999 で、
// 要求する品質 400・450・550・650・750・850 をすべて満たす。実測のスクリプト
// と出力は ~/workspace/goals/goal-3/hidden_files/ の measure-traits-r29.mjs・
// traits-out-r29.txt・probe-quality-r29.mjs・probe-quality-out-r29.txt。
// 要求品はすべて心得レシピで、key / explore 種とひらめき品は使わない。
// 第5章の看板3品と磨き硝子も使わない。特性付きの品は1個ずつ納める。
// 開始章が第7章のため、tests/test36_requests.mjs と tests/test70_requests.mjs
// の受付中一覧の期待値に ag1 が加わり、連鎖数の期待値も 32本から33本になる
// (仕様変更への追従で、期待値を弱める変更ではない)。特性連鎖の品を再利用
// しているため、tests/test39_requests.mjs・test40_requests.mjs・
// test41_requests.mjs・test46_requests.mjs・test47_requests.mjs・
// test70_requests.mjs の「既存」からも detour を除く。
// node tests/test79_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { TRAITS, SKILLS, START_RECIPES, CAPS, MATERIALS, SIDE_TRAITS, meets } from '../src/data.js';
import { checkTrait, makeWithTrait, buildPlacements, sideMats } from './trait_check.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });

test('特性付きの依頼は、その特性を持つ品だけが納品の対象になる', () => {
  const s = G.newGame();
  const r = { item: 'avalanche', q: 30, n: 1, trait: 'u12' };
  assert.equal(G.deliverableCount(s, r), 0, '品がないと0');
  s.inv.push(it(s.uid++, 'avalanche', 400, [])); // 特性なし
  assert.equal(G.deliverableCount(s, r), 0, '特性なしの品は納められない');
  s.inv.push(it(s.uid++, 'avalanche', 400, ['u11'])); // ちがう特性
  assert.equal(G.deliverableCount(s, r), 0, 'ちがう特性の品は納められない');
  s.inv.push(it(s.uid++, 'avalanche', 400, ['u12']));
  assert.equal(G.deliverableCount(s, r), 1, '特性付きの品だけ数える');
});

test('最上位の合成特性は、ちょうどその特性を持つ品だけが対象になる', () => {
  const s = G.newGame();
  const r = { item: 'nova', q: 30, n: 1, trait: 'z02' };
  s.inv.push(it(s.uid++, 'nova', 800, ['u03', 'u04'])); // 親だけではだめ
  assert.equal(G.deliverableCount(s, r), 0, '親の特性だけでは最上位の合成特性にならない');
  s.inv.push(it(s.uid++, 'nova', 800, ['z02']));
  assert.equal(G.deliverableCount(s, r), 1);
});

const chain = G.REQUESTS.filter(r => r.chain === 'detour');
const EXPECT = {
  ids: ['ag1', 'ag2', 'ag3', 'ag4', 'ag5', 'ag6'],
  items: ['avalanche', 'snowsteel', 'quake', 'drakemail', 'nova', 'starsteel'],
  traits: ['u12', 'u11', 'u07', 'm_s_2', 'z02', 'z03'],
  ch: [6, 6, 7, 7, 8, 8], q: [400, 450, 550, 650, 750, 850], n: [1, 1, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 detour は6件で、品・特性・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'detour');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'シン', '依頼主がちがう');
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
  for (const id of ['suncharm', 'sunmirror', 'sunstaff', 'lens']) assert.ok(!chain.some(r => r.item === id), 'detour が ' + id + ' を要求している');
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない(a〜z・aa〜af を使い切ったため ag1〜ag6)
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('連鎖の中では品も特性も重ならず、品の再利用は既存の連鎖の品だけ', () => {
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  assert.equal(new Set(chain.map(r => r.trait)).size, 6, '連鎖の中で特性が重なる');
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'detour').map(r => r.item));
  const reused = { avalanche: 'h2', snowsteel: 'i1', quake: 'o2', drakemail: 'g4', nova: 'h6', starsteel: 'n3' };
  for (const r of chain) {
    assert.ok(old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖の品ではない');
    assert.equal(G.requestById(reused[r.item]).item, r.item, r.item + ' のもとの依頼がちがう');
  }
});

test('第6章までは出ず、開始章から開く', () => {
  const s = G.newGame();
  assert.equal(G.requestState(s, G.requestById('ag1')), 'locked', 'ag1 が第1章で出ている');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 5;
  assert.equal(G.requestState(s, G.requestById('ag1')), 'locked', 'ag1 が第6章で出ている');
  s.chapter = 6;
  assert.equal(G.requestState(s, G.requestById('ag1')), 'open', 'ag1 が第7章で開かない');
  assert.equal(G.requestState(s, G.requestById('ag2')), 'wait', 'ag2 は第7章でも前の依頼が残れば出ない');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.requestById('ag6')), 'wait', 'ag6 は第9章でも前の依頼が残れば出ない');
  // 第9章では新しい連鎖の最初の依頼も開いている
  assert.ok(G.availableRequests(s).some(r => r.id === 'ag1'), '第9章で ag1 が開かない');
});

test('特性付きの品で納品でき、特性なしの品では納品できない', () => {
  const s = G.newGame(); s.chapter = 6;
  const ag1 = G.requestById('ag1');
  assert.equal(G.deliver(s, 'ag1').ok, false, '品がないと納められない');
  s.inv.push(it(s.uid++, 'avalanche', 400, [])); // 品質は足りるが特性なし
  assert.equal(G.deliverableCount(s, ag1), 0, '特性なしの品は数に入らない');
  assert.equal(G.deliver(s, 'ag1').ok, false, '特性なしの品では納められない');
  s.inv.push(it(s.uid++, 'avalanche', 400, ['u12']));
  assert.equal(G.deliverableCount(s, ag1), 1);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('avalanche'));
  const r = G.deliver(s, 'ag1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'ag2', '次の依頼が出る');
  assert.ok(s.inv.some(i => i.id === 'avalanche' && i.traits.length === 0), '特性なしの品は残る');
});

test('3件目は月露のお礼がもらえる', () => {
  const s = G.newGame(); s.chapter = 7;
  for (const id of ['ag1', 'ag2']) s.requests.done[id] = true;
  const ag3 = G.requestById('ag3');
  assert.equal(G.requestState(s, ag3), 'open');
  s.inv.push(it(s.uid++, 'quake', 600, ['u07']));
  const r = G.deliver(s, 'ag3');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.given.length, 2, '月露が2個もらえる');
  assert.ok(r.reward.given.every(x => x.id === 'moondew' && x.q === 150), '月露は品質150');
  assert.equal(r.next?.id, 'ag4', '次の依頼が出る');
});

test('最上位の合成特性の依頼は、親の特性だけでは納められない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['ag1', 'ag2', 'ag3', 'ag4']) s.requests.done[id] = true;
  const ag5 = G.requestById('ag5');
  assert.equal(G.requestState(s, ag5), 'open');
  s.inv.push(it(s.uid++, 'nova', 800, ['u03', 'u04'])); // 親だけ
  assert.equal(G.deliverableCount(s, ag5), 0, '親の特性だけではだめ');
  assert.equal(G.deliver(s, 'ag5').ok, false, '親の特性だけでは納められない');
  s.inv.push(it(s.uid++, 'nova', 800, ['z02']));
  const r = G.deliver(s, 'ag5');
  assert.ok(r.ok, r.why);
  assert.equal(r.next?.id, 'ag6', '次の依頼が出る(6件目も第9章からなので)');
});

test('連鎖の最後まで納めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['ag1', 'ag2', 'ag3', 'ag4', 'ag5']) s.requests.done[id] = true;
  const ag6 = G.requestById('ag6');
  assert.equal(G.requestState(s, ag6), 'open');
  s.inv.push(it(s.uid++, 'starsteel', 900, ['z03']));
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('starsteel'));
  const r = G.deliver(s, 'ag6');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(600 * rate));
  assert.equal(r.reward.gem, Math.round(40 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next, null, '連鎖の最後に次はない');
});

// ---- 寄り道特性を親に持つ上位の特性 ----
// u12・u11・u07 の親は、合成特性と寄り道特性の組み合わせ。寄り道特性は
// 採取素材の traitCands には決して出ないが、寄り道の地方で採取した素材には
// 付くことがある。u12 の x_ape は寄り道5番(湯けむりの隠れ里)、u11 の
// x_fang は寄り道2番(化石の谷)、u07 の x_sap は寄り道6番(地底の大樹)。
test('u12・u11・u07 の親は合成特性と寄り道特性', () => {
  assert.deepEqual(TRAITS.u12.from, ['f11', 'x_ape']);
  assert.deepEqual(TRAITS.u11.from, ['f25', 'x_fang']);
  assert.deepEqual(TRAITS.u07.from, ['f22', 'x_sap']);
  assert.equal(TRAITS.x_ape.side, 5, 'x_ape は寄り道5番');
  assert.equal(TRAITS.x_fang.side, 2, 'x_fang は寄り道2番');
  assert.equal(TRAITS.x_sap.side, 6, 'x_sap は寄り道6番');
  assert.deepEqual(SIDE_TRAITS[5], ['x_spring', 'x_ape']);
  assert.deepEqual(SIDE_TRAITS[2], ['x_amber', 'x_fang']);
  assert.deepEqual(SIDE_TRAITS[6], ['x_root', 'x_sap']);
  for (const x of ['x_ape', 'x_fang', 'x_sap']) {
    assert.ok(!Object.keys(MATERIALS).some(id => G.traitCands(id).includes(x)), x + ' が traitCands に出る');
  }
  // 寄り道の地方の採取表に、運び手の素材がある
  assert.ok(sideMats(5).has('beastfur'), '湯けむりの隠れ里の採取表に獣毛がない');
  assert.ok(sideMats(2).has('golemshard'), '化石の谷の採取表にゴーレムの欠片がない');
  assert.ok(sideMats(6).has('drakehorn'), '地底の大樹の採取表に竜の角がない');
});

test('寄り道の抽選で、寄り道の地方の素材に寄り道特性が付く(src/game.js の rollTraits)', () => {
  // 決まった乱数列で rollTraits を呼ぶ。基本特性の抽選(0.99)は外れ、寄り道の
  // 抽選(0.1 < 0.22)は当たり、2つのうち後ろ(0.9)を選ぶ。
  const seq = [0.99, 0.1, 0.9];
  let i = 0;
  const rnd = () => seq[i++ % seq.length];
  assert.deepEqual(G.rollTraits(6, rnd, 0, 5, 'beastfur'), ['x_ape'], '湯けむりの隠れ里で獣毛に x_ape が付かない');
  i = 0;
  assert.deepEqual(G.rollTraits(3, rnd, 0, 2, 'golemshard'), ['x_fang'], '化石の谷でゴーレムの欠片に x_fang が付かない');
  i = 0;
  assert.deepEqual(G.rollTraits(7, rnd, 0, 6, 'drakehorn'), ['x_sap'], '地底の大樹で竜の角に x_sap が付かない');
  // 寄り道でなければ、同じ乱数列でも寄り道特性は付かない
  i = 0;
  assert.ok(!G.rollTraits(6, rnd, 0, null, 'beastfur').includes('x_ape'), '寄り道でないのに x_ape が付く');
});

// 2段階の経路: 合成特性を付けた中間素材1つと、寄り道特性の付いた素材を
// 最終品の環に入れる。第1段階はその合成特性だけ。
test('u12・u11・u07 は合成特性の中間素材と寄り道の素材の2段階で付けられる', () => {
  const cases = [
    ['avalanche', 'u12', 6, 'f11', 'x_ape'],
    ['snowsteel', 'u11', 6, 'f25', 'x_fang'],
    ['quake', 'u07', 7, 'f22', 'x_sap'],
  ];
  for (const [item, trait, ch, f, x] of cases) {
    const built = buildPlacements(item, trait, ch);
    assert.ok(built, item + ' に ' + trait + ' の経路が見つからない');
    assert.equal(built.steps.length, 1, item + ' の第1段階が1つではない');
    assert.equal(built.steps[0].trait, f, item + ' の第1段階が ' + f + ' ではない');
    assert.equal(built.steps[0].steps.length, 0, item + ' の第1段階が原料だけではない');
    const side = built.placements.find(p => p.item.traits.includes(x));
    assert.ok(side, item + ' の環に ' + x + ' の素材がない');
    assert.ok(sideMats(TRAITS[x].side).has(side.item.id), item + ' の ' + x + ' の運び手 ' + side.item.id + ' が寄り道の採取表にない');
    const checked = checkTrait(item, trait, ch);
    assert.ok(checked?.ok, item + ' に ' + trait + ' が付けられない');
    assert.ok(checked.evaluate.pool.includes(trait), trait + ' が調合の候補に出ない');
    assert.ok(checked.evaluate.traits.includes(trait), trait + ' が選べない');
  }
});

test('u07 は第7章では付けられず、第8章から付けられる', () => {
  // u07 の親 x_sap を運ぶ素材は寄り道6番(地底の大樹)のもので、全て tier 7。
  // 第7章(ch 6)では環に入る運び手がなく、第8章(ch 7)から付けられる。
  // 実測で第7章は0品、第8章は86品
  assert.ok(!checkTrait('quake', 'u07', 6)?.ok, 'u07 が第7章で付いてしまう');
  assert.ok(checkTrait('quake', 'u07', 7)?.ok, 'u07 が第8章で付かない');
});

test('z02・z03 は第8章では付けられず、第9章から付けられる', () => {
  // z02・z03 は第9章から解ける最上位の合成特性。u03・u04・u02・u05 は
  // 第8章でも作れるが、z02・z03 は第9章からでないと候補に出ない
  assert.ok(!checkTrait('nova', 'z02', 7)?.ok, 'z02 が第8章で付いてしまう');
  assert.ok(checkTrait('nova', 'z02', 8)?.ok, 'z02 が第9章で付かない');
  assert.ok(!checkTrait('starsteel', 'z03', 7)?.ok, 'z03 が第8章で付いてしまう');
  assert.ok(checkTrait('starsteel', 'z03', 8)?.ok, 'z03 が第9章で付かない');
  // 3段階の経路: f 系の中間素材から u 系の中間素材を作り、最終品の環に入れる
  for (const [item, z, us] of [['nova', 'z02', ['u03', 'u04']], ['starsteel', 'z03', ['u02', 'u05']]]) {
    const built = buildPlacements(item, z, 8);
    assert.ok(built, item + ' に ' + z + ' の経路が見つからない');
    assert.equal(built.steps.length, 6, item + ' の第1・第2段階が6つではない');
    for (const u of us) assert.ok(built.steps.some(s => s.trait === u), item + ' の経路に ' + u + ' の中間素材がない');
  }
});

// ---- 実調合で特性が付くこと: 依頼の章までに、求める特性を品に付けられる ----
// 親の決まりは「基本特性か寄り道特性だけで、周回特性は要らない」。
// これまでの5連鎖は基本特性だけだったが、この連鎖は寄り道特性を親に持つ
// u 系を使うため、決まりを広げる。周回特性(y_)を親に要る u13 は使わない。
// 合成特性の親をたどり、基本特性か寄り道特性だけから作れるか
const basicOrSideOnly = (id, seen = new Set()) => {
  if (seen.has(id)) return false;
  seen.add(id);
  if (/^[a-z]+[1-3]$/.test(id)) return true;
  if (TRAITS[id]?.side !== undefined) return true;
  const t = TRAITS[id];
  if (!t || !t.from) return false;
  return t.from.every(p => basicOrSideOnly(p, new Set(seen)));
};

test('求める特性は、その章までの調合で実際に付けられる', () => {
  for (const r of chain) {
    // 合成特性はその章までに解けていること
    assert.ok((TRAITS[r.trait].ch ?? 0) <= r.ch, r.id + ' の特性 ' + r.trait + ' は第' + (r.ch + 1) + '章までに解けない');
    // 親は2人で、基本特性か寄り道特性だけから作れる(周回特性は要らない)
    const parents = TRAITS[r.trait].from || [];
    assert.equal(parents.length, 2, r.id + ' の特性 ' + r.trait + ' の親が2人ではない');
    for (const p of parents) {
      assert.ok(basicOrSideOnly(p), r.id + ' の親 ' + p + ' は基本特性か寄り道特性だけから作れない');
    }
    const checked = checkTrait(r.item, r.trait, r.ch);
    assert.ok(checked, r.id + ' の ' + r.trait + ' を付ける経路が見つからない');
    assert.ok(checked.ok, r.id + ' の特性 ' + r.trait + ' が調合の候補に出ない: ' + checked.evaluate.pool.join(','));
    assert.ok(checked.evaluate.traits.includes(r.trait), r.id + ' の特性 ' + r.trait + ' が選べない');
    assert.ok(checked.evaluate.slots >= 1, r.id + ' の特性の枠がない');
  }
});

test('特性付きの品は、実際に作ったものとして納められる', () => {
  // 調合で作った品(makeItem)にも特性が付き、そのまま納品できる。
  // できあがりの品質は、q=999 の素材で作ったときの実測値
  // (雪崩筒 700・霜鍛え鋼 700・地鳴り槌 850・竜革の鎧 850・
  // 星くず大花火 999・星鋼 999)が要求する品質を満たす。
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
  assert.equal(G.deliver(s, 'ag6').ok, false, '終えた連鎖がもう一度納められる');
});

console.log(`test79_requests: ${n} tests passed`);

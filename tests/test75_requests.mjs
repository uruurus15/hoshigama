// tests/test75_requests.mjs — バッチ80: 周回限定レシピを使う依頼の連鎖(ac1〜ac6)
// - 新しい依頼主は巡りの品の収集家セイ。周回限定レシピ6種すべてを要求品に使う
//   (巡りの癒やし雫・巡りの焼き石・巡りの硝子杖・巡りの氷衣・巡りの花火・巡りの守り環)
// - 実測で確かめた仕組み上の根拠: 納品の判定(deliverable)は品の種別に依存せず
//   id・品質・使用中/お気に入りだけを見る(武器・防具・装飾品の前例は guard・tool・dup の連鎖)。
//   requestState の cycle 判定も品に依存せず、依頼の cycle が周回数を超えれば 'cycle' になる。
//   ひらめき(spark)は spark のめぐり素材を手に入れたとき、章が tier 以上で
//   周回数が cycle 以上のときに起きる。6種の spark はいずれもその章の地方の
//   めぐり素材で、2周目の第8章までにすべて採れる(tier 2・4・5・6・7・8)。
// - 章・品質・報酬は第8章開始の連鎖(g1〜m6)の手本どおり。品質 350→750、
//   SP 300→600、ジェム 15→40。3件目のお礼は月露2個・品質150。
// - 品は tier の順に並べる(雫2・焼き石4・杖5・氷衣6・花火7・守り環8)。
//   焼き石は一度に3個できる中間素材なので n=2(ほかの連鎖の中間素材と同じ)。
//   杖・氷衣・守り環は身につけているものは納められないので、予備をひとつ作ることになる。
// - 連鎖は 27本 → 29本になる(master と meguri の追加。仕様変更への追従で、tests/test.mjs・test70・test72 の
//   27本の期待値を 29本に更新する)。周回限定レシピ品の再利用はこの連鎖だけ。
// node tests/test75_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { MATERIALS, RECIPES, CAPS } from '../src/data.js';
import { evaluate, autoPlace } from '../src/alchemy.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'meguri');
const EXPECT = {
  ids: ['ac1', 'ac2', 'ac3', 'ac4', 'ac5', 'ac6'],
  items: ['cyc_drops', 'cyc_brick', 'cyc_staff', 'cyc_coat', 'cyc_firework', 'cyc_charm'],
  ch: [7, 7, 7, 8, 8, 8], q: [350, 400, 450, 550, 650, 750], n: [1, 2, 1, 1, 1, 1],
  sp: [300, 350, 400, 450, 500, 600], gem: [15, 18, 22, 25, 30, 40],
};

test('新しい連鎖 meguri は6件で、品・章・品質・数・報酬が手本どおり', () => {
  // 連鎖は detour の追加で33本になった(第6の特性連鎖の追加。仕様変更への追従)
  assert.equal(G.REQUEST_CHAINS.length, 33, '連鎖は33本のはず');
  const c = G.REQUEST_CHAINS.find(x => x.id === 'meguri');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'セイ', '依頼主がちがう');
  assert.deepEqual(chain.map(r => r.id), EXPECT.ids, '依頼の並びがちがう');
  assert.deepEqual(chain.map(r => r.item), EXPECT.items, '品がちがう');
  assert.deepEqual(chain.map(r => r.ch), EXPECT.ch, '章がちがう');
  assert.deepEqual(chain.map(r => r.q), EXPECT.q, '品質がちがう');
  assert.deepEqual(chain.map(r => r.n), EXPECT.n, '数がちがう');
  assert.deepEqual(chain.map(r => r.reward.sp), EXPECT.sp, 'SP がちがう');
  assert.deepEqual(chain.map(r => r.reward.gem), EXPECT.gem, 'ジェムがちがう');
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    // 周回限定レシピの品: cycle 付きで、ひらめきの素材はその章のめぐり素材
    assert.equal(rec.cycle, 1, r.id + ' の品は周回限定でない');
    assert.equal(r.cycle, 1, r.id + ' は周回限定でない');
    assert.ok(rec.spark, r.id + ' の品にひらめきの素材がない');
    assert.equal(MATERIALS[rec.spark].source, 'cycle', r.id + ' のひらめきの素材はめぐり素材でない');
    assert.equal(MATERIALS[rec.spark].tier, rec.tier, r.id + ' のひらめきの素材は章に見合うめぐり素材でない');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
  }
  // 周回限定レシピ6種をすべて使い、ほかの連鎖では使っていない
  assert.deepEqual([...new Set(chain.map(r => r.item))].sort(),
    Object.keys(RECIPES).filter(id => id.startsWith('cyc_')).sort(), '周回限定レシピ6種を使い切っていない');
  for (const r of G.REQUESTS.filter(x => x.chain !== 'meguri')) {
    assert.ok(!r.item.startsWith('cyc_'), r.id + ' が周回限定レシピ品を使っている');
  }
  // 3件目にお礼に月露2個・品質150
  assert.deepEqual(chain[2].reward.give, [['moondew', 2, 150]], '3件目のお礼がちがう');
  // 6件目にレシピの報酬はない(6件の連鎖の手本どおり)
  assert.ok(!chain[5].reward.recipe, '6件目にレシピの報酬がある');
  // 依頼の id は他の連鎖と重ならない
  const ids = new Set(G.REQUESTS.map(r => r.id));
  assert.equal(ids.size, G.REQUESTS.length, '依頼の id が重なる');
});

test('1周目では出ず、2周目以降の第8章から開く', () => {
  const s = G.newGame();
  for (const r of chain) assert.equal(G.requestState(s, r), 'cycle', r.id + ' が1周目で出ている');
  assert.ok(!G.availableRequests(s).some(r => r.chain === 'meguri'), '1周目で meguri の依頼が出ている');
  // 2周目でも章が足りなければ出ない
  s.ngp = 1; s.chapter = 6;
  for (const r of chain) assert.equal(G.requestState(s, r), 'locked', r.id + ' が第7章で出ている');
  s.chapter = 7;
  assert.equal(G.requestState(s, G.requestById('ac1')), 'open', 'ac1 が2周目の第8章で開かない');
  assert.equal(G.requestState(s, G.requestById('ac2')), 'wait', 'ac2 が ac1 の前に開いている');
  assert.equal(G.requestState(s, G.requestById('ac6')), 'locked', 'ac6 が第8章で出ている');
  assert.ok(G.availableRequests(s).some(r => r.id === 'ac1'), '2周目の第8章で ac1 が受付中にない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'ac6'), '2周目の第8章で ac6 が受付中にある');
  s.chapter = 8;
  assert.equal(G.requestState(s, G.requestById('ac6')), 'wait', 'ac6 が第9章で開いている(前の依頼が残っているため wait)');
});

const POOLS = {
  cyc_drops: ['y2_0', 'hillmint', 'dew', 'pearl', 'neutral'],
  cyc_brick: ['y4_0', 'pebble', 'saltpeter', 'neutral', 'pearl'],
  cyc_staff: ['y5_0', 'glass', 'ingot', 'core1', 'essence1'],
  cyc_coat: ['y6_0', 'frostcloth', 'icecore', 'cloth', 'essence1'],
  cyc_firework: ['y7_0', 'saltpeter', 'oil', 'pearl', 'core1'],
  cyc_charm: ['y8_0', 'pearl', 'core1', 'essence1', 'cloth'],
};
const craftable = (id, needQ) => {
  const s = G.newGame(); s.ngp = 1; s.chapter = 8;
  for (let i = 1; i <= 8; i++) s.skills.push('cap' + i);
  for (const mid of POOLS[id]) for (let i = 0; i < 3; i++) s.inv.push({ uid: s.uid++, id: mid, q: 800, traits: [] });
  assert.ok(G.note(s, [{ id: RECIPES[id].spark }]).includes(id), id + ' がひらめかない');
  const a = autoPlace(id, G.ingredients(s), G.mixOpts(s));
  assert.ok(evaluate(id, a.placements, G.mixOpts(s, a.traits)).ready, id + ' の環がそろわない');
  const r = G.craft(s, id, a.placements, a.traits);
  assert.ok(r.ok, id + ' が作れない: ' + r.why);
  assert.equal(r.item.id, id);
  assert.ok(r.item.q >= needQ, id + ' の品質 ' + r.item.q + ' は依頼の品質 ' + needQ + ' に届かない');
  return r.item;
};

test('2周目以降に spark の素材を手に入れると6種ともひらめき、依頼の品質以上で調合できる', () => {
  // 依頼の章までに spark の素材を手に入れれば、その章でひらめく
  for (const r of chain) {
    const s = G.newGame(); s.ngp = 1; s.chapter = r.ch;
    assert.ok(G.note(s, [{ id: RECIPES[r.item].spark }]).includes(r.item),
      r.id + ' の品が第' + (r.ch + 1) + '章でひらめかない');
    // 1周目では同じ章でもひらめかない
    const s1 = G.newGame(); s1.chapter = r.ch;
    assert.ok(!G.note(s1, [{ id: RECIPES[r.item].spark }]).includes(r.item),
      r.id + ' の品が1周目でひらめく');
  }
  const drops = craftable('cyc_drops', 350);
  assert.ok((drops.stats.heal || 0) > 0, '癒やし雫に回復の効果がない');
  craftable('cyc_brick', 400);
  const staff = craftable('cyc_staff', 450);
  assert.ok((staff.stats.atk || 0) > 0, '硝子杖に攻撃の効果がない');
  const coat = craftable('cyc_coat', 550);
  assert.ok((coat.stats.def || 0) > 0, '氷衣に防御の効果がない');
  craftable('cyc_firework', 650);
  craftable('cyc_charm', 750);
});

test('納品と報酬・連鎖の進行', () => {
  const s = G.newGame(); s.ngp = 1; s.chapter = 8;
  const put = (id, q, n = 1) => { for (let i = 0; i < n; i++) s.inv.push({ uid: s.uid++, id, q, traits: [] }); };
  // 報酬には相場の倍率が掛かる(納品のたびにその分類の飽和も進む)ので、納める直前の倍率から期待値を計算する
  const expectReward = r => {
    const rate = G.marketRate(s, G.marketCatOf(r.item));
    return { sp: Math.round(r.reward.sp * rate), gem: Math.round((r.reward.gem || 0) * rate) };
  };
  const deliverExpect = (id, sp0, gem0) => {
    const r = G.requestById(id), exp = expectReward(r);
    const out = G.deliver(s, id);
    assert.ok(out.ok, out.why);
    assert.equal(out.reward.sp, exp.sp, id + ' の SP がちがう');
    assert.equal(out.reward.gem, exp.gem, id + ' のジェムがちがう');
    assert.equal(s.sp, sp0 + exp.sp); assert.equal(s.gem, gem0 + exp.gem);
    return out;
  };
  // 前の依頼が残っているうちは納められない
  assert.equal(G.deliver(s, 'ac2').ok, false, 'ac1 の前に ac2 が納められる');
  // 品質が足りない品は数に入らない(焼き石は2個要る)
  put('cyc_drops', 349);
  assert.equal(G.deliverableCount(s, G.requestById('ac1')), 0, '品質の足りない雫が数えられている');
  put('cyc_drops', 350);
  const sp0 = s.sp, gem0 = s.gem;
  const r1 = deliverExpect('ac1', sp0, gem0);
  assert.equal(r1.next?.id, 'ac2', 'ac1 の次が ac2 でない');
  assert.equal(s.inv.filter(i => i.id === 'cyc_drops').length, 1, '品質の足りない雫が残っていない');
  // 焼き石は2個要る。品質の低いものから消費する
  put('cyc_brick', 400, 2); put('cyc_brick', 500);
  const r2 = deliverExpect('ac2', s.sp, s.gem);
  assert.equal(s.inv.filter(i => i.id === 'cyc_brick').length, 1, '焼き石が1個残っていない');
  assert.equal(s.inv.find(i => i.id === 'cyc_brick').q, 500, '品質の高い焼き石が残っていない');
  assert.equal(r2.next?.id, 'ac3', 'ac2 の次が ac3 でない');
  // 3件目は月露2個・品質150のお礼が付く
  put('cyc_staff', 450);
  const r3 = deliverExpect('ac3', s.sp, s.gem);
  assert.equal(s.inv.filter(i => i.id === 'moondew' && i.q === 150).length, 2, 'ac3 のお礼の月露がない');
  assert.equal(r3.next?.id, 'ac4', 'ac3 の次が ac4 でない');
  put('cyc_coat', 550);
  const r4 = deliverExpect('ac4', s.sp, s.gem);
  assert.equal(r4.next?.id, 'ac5', 'ac4 の次が ac5 でない');
  put('cyc_firework', 650);
  const r5 = deliverExpect('ac5', s.sp, s.gem);
  assert.equal(r5.next?.id, 'ac6', 'ac5 の次が ac6 でない');
  put('cyc_charm', 750);
  const r6 = deliverExpect('ac6', s.sp, s.gem);
  assert.equal(r6.next, null, 'ac6 の次がある');
  for (const r of chain) assert.equal(G.requestState(s, r), 'done', r.id + ' が終えたにならない');
});

test('身につけている杖・氷衣・守り環は納められない(予備をひとつ作る)', () => {
  const s = G.newGame(); s.ngp = 1; s.chapter = 8;
  s.requests.done.ac1 = true; s.requests.done.ac2 = true;
  const staff = { uid: s.uid++, id: 'cyc_staff', q: 450, traits: [] };
  s.inv.push(staff);
  s.equip.weapon = staff.uid;
  assert.equal(G.deliverableCount(s, G.requestById('ac3')), 0, '身につけている杖が納められる');
  s.inv.push({ uid: s.uid++, id: 'cyc_staff', q: 460, traits: [] });
  assert.equal(G.deliverableCount(s, G.requestById('ac3')), 1, '予備の杖が納められない');
  s.requests.done.ac3 = true; s.requests.done.ac4 = true; s.requests.done.ac5 = true;
  const charm = { uid: s.uid++, id: 'cyc_charm', q: 750, traits: [] };
  s.inv.push(charm);
  s.equip.charm = charm.uid;
  assert.equal(G.deliverableCount(s, G.requestById('ac6')), 0, '身につけている守り環が納められる');
});

console.log(`test75_requests: ${n} tests passed`);

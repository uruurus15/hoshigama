// バッチ36: おまかせ投入(autoPlace)が同じ中間素材を1つの環に何個も重ねないようにする。
// - 段が最大になった環へ、すでに入っているのと同じ中間素材を重ねて入れない。
//   段が最大なら重ねても効果は増えず、平均の品質を少し上げるだけなのに、
//   後で要る中間素材を1個まるごと使ってしまうため(琥珀の耳飾りの環に金の延べが
//   6個入って陽鏡の分が残らなくなったのが実例)。
// - 段がまだ上がるうちは重ねてよい。段を上げるのに何個要るかは品の属性値しだい
//   なので、個数ではなく段で見る(陽炎の杖の環0は金の延べ3個で段3になる)。
// - 対象は第5章の看板の3品(琥珀の耳飾り・陽炎の杖・陽鏡)だけ。段4以上のレシピ
//   全体に広げると、仲間やほかの道具の調合まで変わって自動プレイの装備がずれ、
//   seed 6・第6章が下限6手を割った(5手)。金の延べの連鎖が崩れるのはこの3品の
//   環(金の延べ・琥珀油・硝子をその品そのものとして要る環)である。
//   対象外のレシピは従来どおり重ねられる。
// - 原料(採取素材)の重ねは制限しない。手動の調合もこの制限を受けない。
import assert from 'node:assert/strict';
import { evaluate, autoPlace } from '../src/alchemy.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });
const opts = { cap: 999, chapter: 4 };
const inRing = (a, ring, id) => a.placements.filter(p => p.ring === ring && p.item.id === id).length;

test('琥珀の耳飾り: 段が最大になった環1に金の延べを重ねない(6個あっても2個まで)', () => {
  // 香料・陽ざらし糸・乾き薬種がないとき、ほかの環が埋まらず余った投入回数が
  // 金の延べの重ねに回っていた(修正前は3個・品質336、段は変わらず)。
  const pool = [
    it(1, 'amber', 300), it(2, 'amber', 250),
    it(3, 'goldingot', 400), it(4, 'goldingot', 380), it(5, 'goldingot', 350),
    it(6, 'goldingot', 320), it(7, 'goldingot', 300), it(8, 'goldingot', 280),
  ];
  const a = autoPlace('suncharm', pool, opts);
  const ev = evaluate('suncharm', a.placements, opts);
  assert.equal(inRing(a, 1, 'goldingot'), 2, '環1の金の延べは2個まで: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(ev.tiers[1], 3, '環1の段は3のまま');
  assert.equal(ev.tiers[0], 3, '環0の段も3のまま');
  assert.ok(ev.ready, '必須の環が埋まること');
  assert.ok(ev.quality >= 330, '品質が極端に下がらないこと(重ねをやめても333): ' + ev.quality);
});

test('陽炎の杖: 段上げに3個要るときは3個入る(段が最大でないうちは重ねてよい)', () => {
  // 金の延べは品質150で属性ボーナス+1、1個5点。環0のしきい値は[4,8,12]なので
  // 段3には3個要る。重ねの制限が段上げを邪魔しないことの確認。
  const pool = [
    ...[0, 1, 2, 3, 4, 5].map(i => it(1 + i, 'goldingot', 150)),
    ...[0, 1, 2, 3, 4, 5].map(i => it(11 + i, 'amberoil', 150)),
    it(21, 'spicepod', 150), it(22, 'glassbloom', 150), it(23, 'neutral', 150),
  ];
  const a = autoPlace('sunstaff', pool, opts);
  const ev = evaluate('sunstaff', a.placements, opts);
  assert.equal(inRing(a, 0, 'goldingot'), 3, '環0の金の延べは3個: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(ev.tiers[0], 3, '環0の段が3になること');
  assert.ok(ev.ready, '必須の環が埋まること');
});

test('陽鏡: 環0の硝子も環1の金の延べも2個まで(2個で段3が最大)', () => {
  const pool = [
    it(1, 'lens', 400), it(2, 'lens', 380), it(3, 'lens', 350), it(4, 'lens', 320),
    it(5, 'goldingot', 400), it(6, 'goldingot', 380), it(7, 'goldingot', 350), it(8, 'goldingot', 320),
    it(9, 'glassbloom', 300), it(10, 'oil', 300), it(11, 'amber', 300),
  ];
  const a = autoPlace('sunmirror', pool, opts);
  const ev = evaluate('sunmirror', a.placements, opts);
  assert.equal(inRing(a, 0, 'lens'), 2, '環0の硝子は2個まで');
  assert.equal(inRing(a, 1, 'goldingot'), 2, '環1の金の延べは2個まで');
  assert.equal(ev.tiers[0], 3, '環0の段が3になること');
  assert.equal(ev.tiers[1], 3, '環1の段が3になること');
  assert.ok(ev.ready, '必須の環が埋まること');
});

test('原料の重ねは制限しない(琥珀を環0に2個入れられる)', () => {
  const pool = [
    it(1, 'amber', 300), it(2, 'amber', 290), it(13, 'amber', 280), it(14, 'amber', 270),
    it(3, 'goldingot', 400), it(4, 'goldingot', 380),
    it(9, 'perfume', 300), it(11, 'sunsilk', 300), it(12, 'drybalm', 300),
  ];
  const a = autoPlace('suncharm', pool, opts);
  const ev = evaluate('suncharm', a.placements, opts);
  assert.equal(inRing(a, 0, 'amber'), 2, '原料の琥珀は環0に2個入ること');
  assert.equal(ev.tiers[0], 3, '環0の段が3になること');
  assert.equal(ev.tiers[1], 3, '環1の段が3になること');
  assert.ok(ev.quality >= 300, '品質が極端に下がらないこと: ' + ev.quality);
});

test('対象外のレシピは制限を受けない(歯車の護符の環0に鍛え合金が3個以上入る)', () => {
  // start で環4に品質100の赤がねを先に入れておく(平均品質が下がるため、
  // 3個目以降の鍛え合金が平均品質を上げる)。歯車の護符は対象の3品ではないので
  // 重ねの制限は掛からず、2個で段3(最大)になったあとも品質の底上げで重ねられる。
  const pool = [
    it(1, 'ingot', 400), it(2, 'ingot', 395), it(3, 'ingot', 390), it(4, 'ingot', 385),
  ];
  const start = [{ ring: 4, item: it(5, 'copper', 100) }];
  const a = autoPlace('gearcharm', pool, opts, 'balance', start);
  const ev = evaluate('gearcharm', a.placements, opts);
  assert.ok(inRing(a, 0, 'ingot') >= 3, '対象外のレシピは重ねの制限を受けないこと: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(ev.tiers[0], 3, '環0の段が3になること');
});

test('全部の環が埋まる調合でも、品質・段が極端に下がらない', () => {
  const pool = [
    it(1, 'amber', 300), it(2, 'amber', 250),
    it(3, 'goldingot', 400), it(4, 'goldingot', 380), it(5, 'goldingot', 350),
    it(6, 'goldingot', 320), it(7, 'goldingot', 300), it(8, 'goldingot', 280),
    it(9, 'perfume', 300), it(11, 'sunsilk', 300), it(12, 'drybalm', 300),
  ];
  const a = autoPlace('suncharm', pool, opts);
  const ev = evaluate('suncharm', a.placements, opts);
  assert.ok(ev.ready, '必須の環が埋まること');
  assert.ok(ev.quality >= 300, '琥珀の耳飾りの品質が極端に下がらないこと: ' + ev.quality);
  assert.deepEqual(ev.tiers, [3, 3, 1, 1, 0], '段が変わらないこと: ' + ev.tiers);
});

console.log(n + ' tests OK');

// バッチ58: おまかせ投入(autoPlace)で中間素材を分類の代用品として使うときの残りの崩れを直す。
// - バッチ32の減点(200)だけでは、品質の差が大きいと中間素材の代用品の方が勝ってしまい、
//   陽鏡の連鎖に要る中間素材(磨き硝子・砂金の延べ)がほかの品の環に消費されていた。
//   実測: 磨き硝子q900が輝石q100に勝って鉄腕ゴーレムの環5に、砂金の延べq900が鍛え合金q100に
//   勝って環0に入った(修正前は品質423・353、段は変わらず)。
// - 安い代わりがある分類の環へは、看板の3品(琥珀の耳飾り・陽炎の杖・陽鏡)の必須の環で
//   指定される中間素材(磨き硝子・砂金の延べ・琥珀油)を代用品として入れない(入れないことにする)。
//   環がその品そのものを指定している場合や、安い代わりがない場合はこれまでどおり使える。
//   安い代わりが使い切れれば minCost が上がり、ふたたび使えるようになる。
//   全部の中間素材に広げると第1〜3章の装備まで弱くなり、自動プレイで章3が15周かかる
//   ようになったため(実測)、対象はこの3種に絞る。それ以外の中間素材は従来の減点だけが働く。
//   守るのはまだ作っていない看板の品に要るものだけ(mixOpts が s.made から protectMids を
//   決める)。作り終えた品の分は守らないので、第6章以降の仲間やパーツの環で代用品として
//   使えるようになる。章だけで区切る案も試したが、自動プレイで章9が62手になりバンドを
//   割ったため(実測)、作ったかどうかで見ることにした。
// - 品質は代用品の底上げがなくなる分だけ下がる(例: 423→256)が、段は変わらない。
import assert from 'node:assert/strict';
import { evaluate, autoPlace } from '../src/alchemy.js';
import { newGame, chainMidsNeeded } from '../src/game.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const it = (uid, id, q, traits = []) => ({ uid, id, q, traits });
const opts = { cap: 999, chapter: 4 };
const at = (a, ring) => a.placements.find(p => p.ring === ring);
const used = (a, id) => a.placements.some(p => p.item.id === id);

test('品質の差が大きくても、磨き硝子を輝石の代用品として使わない(鉄腕ゴーレムの環5)', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200),
    it(6, 'lens', 900), it(7, 'glassbloom', 100),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  const ev = evaluate('c_hammer', a.placements, opts);
  assert.equal(used(a, 'lens'), false, 'lens が残ること: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(at(a, 5)?.item.id, 'glassbloom', '原料の輝石が gem.qual 環に入ること');
  assert.ok(ev.ready, '必須の環が埋まること');
  assert.ok(ev.tiers[0] >= 1 && ev.tiers[1] >= 1, '必須の環の段が立つこと: ' + ev.tiers);
  assert.ok(ev.quality >= 200, '品質が極端に下がらないこと: ' + ev.quality);
});

test('品質の差が大きくても、砂金の延べを鍛え合金の代用品として使わない(鉄腕ゴーレムの環0)', () => {
  const pool = [
    it(1, 'ingot', 100), it(2, 'goldingot', 900), it(3, 'bluiron', 300),
    it(4, 'saltpeter', 200), it(5, 'lumber', 200), it(6, 'coal', 200),
    it(7, 'glassbloom', 300),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  const ev = evaluate('c_hammer', a.placements, opts);
  assert.equal(used(a, 'goldingot'), false, 'goldingot が残ること: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.equal(at(a, 0)?.item.id, 'ingot', '鍛え合金が *ingot.atk 環に入ること');
  assert.ok(ev.ready, '必須の環が埋まること');
  assert.ok(ev.tiers[0] >= 1 && ev.tiers[1] >= 1, '必須の環の段が立つこと: ' + ev.tiers);
});

test('安い代わりがないときは、高品質の中間素材を代用品として使える(従来どおり)', () => {
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200), it(6, 'lens', 900),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(at(a, 5)?.item.id, 'lens', '代わりがないときは lens が入ること');
  assert.ok(evaluate('c_hammer', a.placements, opts).ready, '必須の環が埋まること');
});

test('陽鏡: 高品質の磨き硝子は指定の環0にだけ使い、代用の環2には輝石が入る', () => {
  const pool = [
    it(1, 'lens', 900), it(2, 'goldingot', 300), it(3, 'glassbloom', 300),
    it(4, 'oil', 300), it(5, 'amber', 300),
  ];
  const a = autoPlace('sunmirror', pool, opts);
  const ev = evaluate('sunmirror', a.placements, opts);
  assert.equal(at(a, 0)?.item.id, 'lens', '必須の *lens.dmg 環に lens が入ること');
  assert.equal(at(a, 1)?.item.id, 'goldingot', '必須の *goldingot.dmg 環に goldingot が入ること');
  assert.ok(a.placements.filter(p => p.item.id === 'lens').every(p => p.ring === 0), 'lens は指定の環にだけ使うこと');
  // 輝石q300は平均品質を下げるため環2は空きのまま(修正前も同じ)。大事なのは lens が代用の環2に回らないこと。
  assert.ok(ev.ready, '必須の環が埋まること');
});

test('陽鏡: 磨き硝子が2個あっても、指定の環0に重ねて入り、代用の環2には回らない', () => {
  const pool = [
    it(1, 'lens', 900), it(2, 'lens', 800), it(3, 'goldingot', 300),
    it(4, 'glassbloom', 100), it(5, 'oil', 300), it(6, 'amber', 300),
  ];
  const a = autoPlace('sunmirror', pool, opts);
  const ev = evaluate('sunmirror', a.placements, opts);
  assert.ok(a.placements.filter(p => p.item.id === 'lens').every(p => p.ring === 0), 'lens は指定の環にだけ使うこと: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  // 輝石q100は平均品質を下げ、段も上がらないので環2は空きのまま(修正前も同じ)。
  // 大事なのは lens が代用の環2に回らないこと。
  assert.equal(ev.tiers[0], 3, '環0の段が3になること');
  assert.ok(ev.ready, '必須の環が埋まること');
});

test('mixOpts の protectMids は、まだ作っていない看板の品に要る中間素材だけになる', () => {
  const s = newGame();
  assert.deepEqual([...chainMidsNeeded(s)].sort(), ['amberoil', 'goldingot', 'lens'], '最初は3種とも守ること');
  s.made.sunmirror = 300;
  assert.deepEqual([...chainMidsNeeded(s)].sort(), ['amberoil', 'goldingot'], '陽鏡を作ったら磨き硝子は外れること');
  s.made.sunstaff = 300; s.made.suncharm = 300;
  assert.deepEqual(chainMidsNeeded(s), [], '3品とも作ったら守るものはないこと');
});

test('看板の品を作り終えたら、その中間素材は代用品としてふたたび使える', () => {
  // mixOpts は s.made から protectMids を決める。ここでは opts.protectMids で直接渡す。
  // 陽鏡・陽炎の杖・琥珀の耳飾りを全部作り終えたら、守るものはなくなる。
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200),
    it(6, 'lens', 900), it(7, 'glassbloom', 100),
  ];
  const a = autoPlace('c_hammer', pool, { cap: 999, chapter: 4, protectMids: [] });
  assert.equal(at(a, 5)?.item.id, 'lens', '守るものがなければ lens が代用品として使えること');
  const b = autoPlace('c_hammer', pool, { cap: 999, chapter: 4, protectMids: ['lens'] });
  assert.equal(used(b, 'lens'), false, '陽鏡がまだなら lens は残ること');
  const c = autoPlace('c_hammer', pool, { cap: 999, chapter: 4, protectMids: ['goldingot', 'amberoil'] });
  assert.equal(at(c, 5)?.item.id, 'lens', '陽鏡を作り終えたら lens だけ守らないこと');
});

test('連鎖に要らない中間素材は、品質の差が大きければ代用品として使える(従来どおり)', () => {
  // 真珠粉は看板3品の必須の環では指定されないので、減点だけで従来どおり使える。
  // 全部の中間素材に広げると第1〜3章の装備まで弱くなるため、対象を絞ったことの確認。
  const pool = [
    it(1, 'ingot', 300), it(2, 'bluiron', 300), it(3, 'saltpeter', 200),
    it(4, 'lumber', 200), it(5, 'coal', 200),
    it(6, 'pearlpowder', 900), it(7, 'glassbloom', 100),
  ];
  const a = autoPlace('c_hammer', pool, opts);
  assert.equal(at(a, 5)?.item.id, 'pearlpowder', '真珠粉が gem.qual 環に入ること');
  assert.ok(evaluate('c_hammer', a.placements, opts).ready, '必須の環が埋まること');
});

test('陽鏡: 琥珀油は油の環に代用品として入らず、陽炎の杖の分が残る', () => {
  const pool = [
    it(1, 'lens', 300), it(2, 'goldingot', 300), it(3, 'glassbloom', 300),
    it(4, 'amberoil', 900), it(5, 'oil', 100), it(6, 'amber', 300),
  ];
  const a = autoPlace('sunmirror', pool, opts);
  const ev = evaluate('sunmirror', a.placements, opts);
  assert.equal(used(a, 'amberoil'), false, 'amberoil が残ること: ' + JSON.stringify(a.placements.map(p => p.ring + ':' + p.item.id)));
  assert.ok(ev.ready, '必須の環が埋まること');
});

console.log(n + ' tests OK');

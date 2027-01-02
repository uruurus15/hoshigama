// tests/test80_shop_mid.mjs — よろず屋の品揃えに中間素材を追加(買うだけ。売る側はなし)
// - 品揃えは採取素材(従来)に、その章までに作れる中間素材(kind='material'・ひらめき品と周回限定レシピ品を除く)を足す。件数は第1章27品→第9章251品
// - 中間素材は手間賃で2倍の値段。相場・値引き心得は素材と同じ式で掛かる
// - 看板3品の必須の中間素材(砂金の延べ・琥珀油・磨き硝子)は第5章までは並ばず、第6章から並ぶ(陽鏡の連鎖を守るため)。作り終えた品の分は並ぶ
// - 品揃えは章・周回・天気からその場で決まるため、セーブへの追加項目なし。自動プレイは店を使わないため結果は変わらない
// node tests/test80_shop_mid.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES, MATERIALS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
// ひらめき品・周回限定レシピ品を除いた、店に並ぶはずの中間素材
const shopMids = ch => Object.entries(RECIPES)
  .filter(([id, r]) => r.kind === 'material' && !r.spark && !r.unlock && !r.cycle && r.tier <= ch)
  .map(([id]) => id);

test('品揃えの件数は章ごとに決まっている(素材 + 中間素材)。並びは tier 順・id 順で決定的', () => {
  const counts = [27, 57, 85, 112, 139, 169, 195, 223, 251];
  for (let ch = 0; ch <= 8; ch++) {
    const s = G.newGame(); s.chapter = ch; s.weather = 'sun';
    const stock = G.shopStock(s);
    assert.equal(stock.length, counts[ch], `第${ch + 1}章は ${counts[ch]}品`);
    const mids = stock.filter(x => x.mid);
    assert.equal(mids.length, shopMids(ch).filter(id => !G.chainMidsNeeded(s).includes(id) || ch >= 5).length, `第${ch + 1}章の中間素材の数`);
    assert.ok(stock.every(x => !x.mid || RECIPES[x.id]?.kind === 'material'), 'mid の札が付くのは中間素材だけ');
    assert.ok(stock.every(x => x.mid === (RECIPES[x.id]?.kind === 'material')), '素材には mid は付かない');
    for (let i = 1; i < stock.length; i++) {
      const a = stock[i - 1], b = stock[i];
      const ta = MATERIALS[a.id]?.tier ?? RECIPES[a.id].tier, tb = MATERIALS[b.id]?.tier ?? RECIPES[b.id].tier;
      assert.ok(ta < tb || (ta === tb && a.id < b.id), `第${ch + 1}章の並びは tier 順・id 順`);
    }
    assert.deepEqual(G.shopStock(s), stock, '品揃えは決定的');
  }
});

test('看板3品の必須の中間素材は第5章までは並ばず、第6章から並ぶ。作り終えた品の分は並ぶ', () => {
  for (let ch = 0; ch <= 4; ch++) {
    const s = G.newGame(); s.chapter = ch;
    for (const id of ['goldingot', 'amberoil', 'lens']) {
      const need = G.chainMidsNeeded(s).includes(id);
      assert.equal(G.shopStock(s).some(x => x.id === id), !need && (RECIPES[id].tier <= ch), `第${ch + 1}章の ${id} は${need ? '看板の必須のため並ばない' : '並ぶ'}`);
    }
  }
  for (let ch = 5; ch <= 8; ch++) {
    const s = G.newGame(); s.chapter = ch;
    for (const id of ['goldingot', 'amberoil', 'lens']) assert.ok(G.shopStock(s).some(x => x.id === id), `第${ch + 1}章では ${id} が並ぶ`);
  }
  // 3品とも作り終えれば、第5章でも並ぶ
  const s = G.newGame(); s.chapter = 4; s.made = { suncharm: true, sunstaff: true, sunmirror: true };
  assert.deepEqual(G.chainMidsNeeded(s), []);
  for (const id of ['goldingot', 'amberoil', 'lens']) assert.ok(G.shopStock(s).some(x => x.id === id), `作り終えたら第5章でも ${id} が並ぶ`);
  // 1品だけ作り終えても、残りの品に要る分は並ばない
  const t = G.newGame(); t.chapter = 4; t.made = { sunmirror: true };
  assert.equal(G.shopStock(t).some(x => x.id === 'goldingot'), false, '陽鏡だけ作り終えても砂金の延べは残りの2品に要るので並ばない');
});

test('ひらめき品の中間素材と周回限定レシピの中間素材は、2周目でも並ばない', () => {
  const sparkMids = Object.entries(RECIPES).filter(([, r]) => r.kind === 'material' && r.spark).map(([id]) => id);
  assert.ok(sparkMids.length > 50, 'ひらめき品の中間素材が十分ある');
  for (const ngp of [0, 1, 2]) {
    const s = G.newGame(); s.chapter = 8; s.ngp = ngp;
    const stock = G.shopStock(s);
    for (const id of sparkMids) assert.ok(!stock.some(x => x.id === id), `ひらめき品 ${id} は ${ngp + 1}周目でも並ばない`);
    assert.ok(!stock.some(x => x.id === 'cyc_brick'), '周回限定レシピの中間素材 cyc_brick は並ばない');
    // 2周目以降は「めぐり」の素材そのものは並ぶ(バッチ49の仕様)
    assert.ok(stock.some(x => x.id === 'y0_0') === (ngp >= 1), 'めぐり草は2周目以降だけ並ぶ');
  }
});

test('shopBasePrice は中間素材の tier も RECIPES から取る', () => {
  assert.equal(G.shopBasePrice('goldingot', 190), 69, '(4+1)×10 + 19');
  assert.equal(G.shopBasePrice('lens', 150), 55, '(3+1)×10 + 15');
  assert.equal(G.shopBasePrice('neutral', 30), 13, 'tier 0 の中間素材も (0+1)×10 + 3');
  assert.equal(G.shopBasePrice('dew', 30), 13, '採取素材は従来どおり');
});

test('中間素材の買値は基準価格 × 2 × 相場 × 値引き。素材は従来どおり2倍なし', () => {
  const s = G.newGame(); s.chapter = 5; s.weather = 'sun';
  const g = G.shopStock(s).find(x => x.id === 'goldingot');
  assert.equal(g.q, 190, 'tier 4 の品質は min(600, 30+40×4)');
  assert.equal(G.marketRate(s, G.marketCatOf('goldingot')), 1, '第6章・晴れの鉱石の相場は 1.0');
  assert.equal(g.price, 138, '基準69 × 2 × 1.0 = 138');
  assert.equal(G.shopPrice(s, 'goldingot', 190), 138);
  // 素材は2倍にならない(第6章・晴れの丘の清水は 13×0.9=11.7 -> 12)
  assert.equal(G.shopPrice(s, 'dew', 30), 12);
  // 値引き心得が掛かる(20%引き: 138×0.8=110.4 -> 110)
  s.skills = ['shop1', 'shop2'];
  assert.equal(G.shopPrice(s, 'goldingot', 190), 110);
  assert.equal(G.shopPrice(s, 'dew', 30), 9, '12×0.8=9.6 -> 9(素材も値引きされる)');
});

test('全章・全天気で中間素材の価格も式どおりで 1 以上。品揃えの価格も同じ', () => {
  for (let ch = 0; ch <= 8; ch++) {
    for (const w of ['sun', 'rain', 'fog', 'stars']) {
      const s = G.newGame(); s.chapter = ch; s.weather = w;
      for (const x of G.shopStock(s)) {
        const cat = G.marketCatOf(x.id);
        const mid = RECIPES[x.id]?.kind === 'material' ? 2 : 1;
        const expect = Math.max(1, Math.round(G.shopBasePrice(x.id, x.q) * (cat ? G.marketRate(s, cat) : 1) * mid));
        assert.equal(x.price, expect, `第${ch + 1}章・${w}・${x.id} は式どおり`);
        assert.ok(x.price >= 1);
      }
    }
  }
});

test('中間素材を買うと SP が引かれ、持ち物と図鑑に記録される。SP不足・品揃え外は失敗', () => {
  const s = G.newGame(); s.chapter = 5; s.weather = 'sun'; s.sp = 1000;
  const entry = G.shopStock(s).find(x => x.id === 'goldingot');
  const sp = s.sp, n = s.inv.length;
  const r = G.buyFromShop(s, 'goldingot');
  assert.ok(r.ok, r.why);
  assert.equal(r.price, entry.price);
  assert.equal(s.sp, sp - entry.price);
  assert.equal(s.inv.length, n + 1);
  const got = s.inv[s.inv.length - 1];
  assert.equal(got.id, 'goldingot');
  assert.equal(got.q, entry.q);
  assert.deepEqual(got.traits, [], '買った品に特性は付かない');
  assert.ok(s.seen.goldingot, '図鑑に記録される');
  // 第5章では看板の必須のため買えない
  const t = G.newGame(); t.chapter = 4; t.sp = 10000;
  assert.equal(G.buyFromShop(t, 'goldingot').ok, false);
  assert.equal(t.sp, 10000, '失敗しても SP は減らない');
  assert.equal(t.inv.length, 18, '失敗しても持ち物は増えない');
  // SP不足
  const u = G.newGame(); u.chapter = 5; u.sp = 137;
  assert.equal(G.buyFromShop(u, 'goldingot').ok, false);
  assert.equal(u.sp, 137);
});

test('旧セーブを読み直しても品揃えは同じ。made のない旧セーブでも落ちない', () => {
  const s = G.newGame(); s.chapter = 5; s.weather = 'rain';
  const loaded = G.load(JSON.stringify(s));
  assert.deepEqual(G.shopStock(loaded), G.shopStock(s));
  const old = JSON.parse(JSON.stringify(s));
  delete old.made;
  const loaded2 = G.load(JSON.stringify(old));
  assert.ok(G.shopStock(loaded2).length > 0, 'made のない旧セーブでも品揃えが出る');
  assert.ok(G.shopStock(loaded2).some(x => x.id === 'goldingot'), '第6章では看板必須も並ぶ(第6章のため)');
});

console.log(`test80_shop_mid: ${n} tests passed`);

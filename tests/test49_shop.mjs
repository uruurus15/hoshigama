// tests/test49_shop.mjs — バッチ49: よろず屋の2周目以降の品揃えにめぐり素材を追加
// - 1周目ではめぐり素材は並ばない(周回限定の意味を保つ)
// - 2周目以降で tier<=章のめぐり素材が並ぶ。天候条件は問わない(店の流儀どおり価格だけが天気で変わる)
// - 価格・品質は既存の式(shopBasePrice・shopQuality・shopPrice・相場倍率)どおり
// - 購入できる。決定的。ngp のない旧セーブでも動く
// node tests/test49_shop.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { MATERIALS, RECIPES } from '../src/data.js';
import { cycleId } from '../src/data/cycle_materials.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const cycleIds = Array.from({ length: 9 }, (_, t) => cycleId(t));

test('1周目ではどの章でもめぐり素材は並ばず、品揃えの件数は従来どおり', () => {
  const s = G.newGame(); // ngp 0
  const counts = [];
  for (let ch = 0; ch <= 8; ch++) {
    s.chapter = ch;
    const stock = G.shopStock(s);
    counts.push(stock.length);
    assert.ok(!stock.some(x => MATERIALS[x.id]?.source === 'cycle'), `第${ch + 1}章でめぐり素材が並んでいる`);
    assert.ok(!stock.some(x => x.id === 'y0_0'), 'めぐり草は出ない');
  }
  // バッチ93で中間素材が品揃えに加わったため、件数は 18/41/63/86/108/130/152/174/195 → 27/57/85/112/139/169/195/223/251 になった(仕様変更への追従)
  assert.deepEqual(counts, [27, 57, 85, 112, 139, 169, 195, 223, 251]);
});

test('2周目以降は tier<=章のめぐり素材が並ぶ(章が進むほど増える)', () => {
  const s = G.newGame();
  s.ngp = 1;
  const counts = [];
  for (let ch = 0; ch <= 8; ch++) {
    s.chapter = ch;
    const stock = G.shopStock(s);
    counts.push(stock.length);
    const cyc = stock.filter(x => MATERIALS[x.id]?.source === 'cycle');
    assert.deepEqual(cyc.map(x => x.id), cycleIds.slice(0, ch + 1), `第${ch + 1}章のめぐり素材`);
    assert.ok(cyc.every(x => MATERIALS[x.id].tier <= ch));
  }
  // バッチ93で中間素材が加わったため、件数は 19/43/66/90/112/136/159/182/205 → 28/59/88/116/144/175/202/231/260 になった(仕様変更への追従)
  assert.deepEqual(counts, [28, 59, 88, 116, 144, 175, 202, 231, 260], '従来の件数 + tier<=章のめぐり素材 + 中間素材');
  // 3周目以降も同じ品揃え(周回数で増えはしない)
  s.ngp = 3; s.chapter = 8;
  assert.equal(G.shopStock(s).length, 260);
  assert.deepEqual(G.shopStock(s).filter(x => MATERIALS[x.id]?.source === 'cycle').map(x => x.id), cycleIds);
});

test('めぐり素材は天候条件を問わず並ぶ(雨・霧・星降りの条件付きのものも晴れで並ぶ)', () => {
  const s = G.newGame();
  s.ngp = 1; s.chapter = 8; s.weather = 'sun';
  for (const id of ['y1_0', 'y4_0', 'y5_0']) {
    assert.ok(G.shopStock(s).some(x => x.id === id), `${id} は晴れでも並ぶ(採取は ${MATERIALS[id].weather} のときだけ)`);
  }
});

test('めぐり素材の品質・価格は既存の式どおり(shopQuality・shopBasePrice×相場)', () => {
  const s = G.newGame();
  s.ngp = 1; s.chapter = 0; s.weather = 'sun';
  const y0 = G.shopStock(s).find(x => x.id === 'y0_0');
  assert.ok(y0);
  assert.equal(y0.q, 30, 'tier 0 の品質は 30');
  assert.equal(y0.price, 14, '基準13 × 相場1.05(周回+5%) = 13.65 -> 14');
  assert.equal(y0.price, G.shopPrice(s, 'y0_0', y0.q));
  // 第9章・晴れでは全9種が式どおり
  s.chapter = 8;
  for (const id of cycleIds) {
    const x = G.shopStock(s).find(e => e.id === id);
    assert.equal(x.q, G.shopQuality(s, MATERIALS[id].tier), `${id} の品質`);
    assert.equal(x.price, G.shopPrice(s, id, x.q), `${id} の価格は shopPrice どおり`);
    assert.equal(x.price, Math.round(G.shopBasePrice(id, x.q) * G.marketRate(s, G.marketCatOf(id))), `${id} の価格は基準価格×相場`);
    assert.ok(x.price >= 1, `${id} の価格は1以上`);
  }
  assert.equal(G.shopStock(s).find(x => x.id === 'y3_0').price, 69, 'めぐり鉱は 55×1.26=69.3 -> 69');
  assert.equal(G.shopStock(s).find(x => x.id === 'y8_0').price, 158, 'めぐり星屑は 125×1.26=157.5 -> 158');
  // 天気で価格だけが変わる(品揃えは変わらない)
  s.weather = 'rain';
  assert.equal(G.shopStock(s).length, 260);
  assert.equal(G.shopStock(s).find(x => x.id === 'y1_0').price, 33, '雨のめぐりの露は高くなる');
});

test('めぐり素材も tier 順・id 順に並び、品揃えは決定的', () => {
  const s = G.newGame();
  s.ngp = 2; s.chapter = 5; s.weather = 'rain';
  const stock = G.shopStock(s);
  const keys = stock.map(x => [MATERIALS[x.id]?.tier ?? RECIPES[x.id].tier, x.id]);
  assert.deepEqual(keys, [...keys].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)));
  assert.deepEqual(G.shopStock(s), G.shopStock(s));
  // 読み直しても同じ品揃え(セーブへの追加項目なし)
  assert.deepEqual(G.shopStock(G.load(JSON.stringify(s))), G.shopStock(s));
  // 敵の専用素材は2周目でも並ばない
  assert.ok(stock.every(x => MATERIALS[x.id]?.source !== 'rare'));
});

test('2周目以降はめぐり素材を買える。1周目では買えない', () => {
  const s = G.newGame();
  assert.equal(G.buyFromShop(s, 'y0_0').ok, false, '1周目では店にない');
  assert.equal(G.buyFromShop(s, 'y0_0').why, '店にない品');
  s.ngp = 1;
  s.sp = 500;
  assert.equal(s.seen.y0_0, undefined, 'めぐり草はまだ見ていない');
  const entry = G.shopStock(s).find(x => x.id === 'y0_0');
  const sp = s.sp, n = s.inv.length, uid = s.uid;
  const r = G.buyFromShop(s, 'y0_0');
  assert.ok(r.ok, r.why);
  assert.equal(r.price, entry.price);
  assert.equal(r.item.id, 'y0_0');
  assert.equal(r.item.q, entry.q, '買った品の品質は品揃えの品質と一致する');
  assert.equal(r.item.uid, uid);
  assert.deepEqual(r.item.traits, []);
  assert.equal(s.sp, sp - entry.price);
  assert.equal(s.inv.length, n + 1);
  assert.ok(s.seen.y0_0, '図鑑に記録される');
});

test('ngp のない旧セーブでもめぐり素材は並ばず、落ちない', () => {
  const s = G.newGame();
  s.chapter = 8;
  const raw = JSON.parse(JSON.stringify(s));
  delete raw.ngp; // 旧セーブには ngp がない
  const loaded = G.load(JSON.stringify(raw));
  assert.equal(loaded.ngp, 0, 'load() で 0 に補完される');
  const stock = G.shopStock(loaded);
  assert.equal(stock.length, 251);
  assert.ok(!stock.some(x => MATERIALS[x.id]?.source === 'cycle'));
  assert.ok(G.buyFromShop(loaded, 'y0_0').ok === false);
});

console.log(`test49_shop: ${n} tests passed`);

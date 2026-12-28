// tests/test79_shop.mjs — 新しい心得「値切り上手」(よろず屋の値引き)
// - util の心得を2段追加(shop1: SP80・第3章から、shop2: SP200・第6章から・shop1 が前提)。1段につき値段が10%引き、最大20%引き
// - 買値 = 基準価格 × 相場 × (1 - 値引き)。相場のない品は倍率 1.0 のまま。価格は 1 以上
// - 心得は SKILLS 駆動の画面にそのまま出る(術の組)。セーブへの追加項目なし。旧セーブは値引きなしの従来の価格のまま
// - 自動プレイは心得を固定のリストでしか買わず、店も使わないため結果は変わらない(絞り込み自動プレイで diff 確認)
// node tests/test79_shop.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { SKILLS, MATERIALS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

test('心得の定義: shop1・shop2 は術の組で、段ごとに10%引き', () => {
  const s1 = SKILLS.find(k => k.id === 'shop1'), s2 = SKILLS.find(k => k.id === 'shop2');
  assert.ok(s1 && s2);
  assert.equal(s1.name, '値切り上手');
  assert.equal(s1.cost, 80); assert.equal(s1.ch, 2); assert.equal(s1.req, null); assert.equal(s1.group, 'art');
  assert.deepEqual(s1.eff, { shop: 0.1 });
  assert.equal(s2.name, '値切り上手 2');
  assert.equal(s2.cost, 200); assert.equal(s2.ch, 5); assert.equal(s2.req, 'shop1'); assert.equal(s2.group, 'art');
  assert.deepEqual(s2.eff, { shop: 0.1 });
  // 心得の総額は 12,231 + 280(値切り上手) = 12,511 SP だったが、バッチ92で戦いの心得(研いだ技 500 + 鍛えた体 260)が増えて 13,271 SP、バッチ94で仕上げの技(70 + 200)が増えて 13,541 SP になった(仕様変更への追従)
  assert.equal(SKILLS.reduce((a, k) => a + k.cost, 0), 13541);
});

test('bonuses.shop は段ごとに 0.1 ずつ増える。習得の門(章・前提・SP)は既存の learn の仕組みどおり', () => {
  const s = G.newGame();
  assert.equal(G.bonuses(s).shop, 0, 'はじめは値引きなし');
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'shop1')), 'locked', '第1章ではまだ取れない');
  assert.equal(G.learn(s, 'shop1'), false, '取れない章では習得できない');
  s.chapter = 2; s.sp = 1000;
  assert.equal(G.skillState(s, SKILLS.find(k => k.id === 'shop1')), 'can');
  assert.equal(G.learn(s, 'shop1'), true);
  assert.equal(s.sp, 920, 'SP 80 を使う');
  assert.equal(G.bonuses(s).shop, 0.1);
  assert.equal(G.learn(s, 'shop1'), false, '二度取りはできない');
  const s2 = SKILLS.find(k => k.id === 'shop2');
  assert.equal(G.skillState(s, s2), 'locked', '第3章では shop2 はまだ取れない');
  s.chapter = 5;
  assert.equal(G.skillState(s, s2), 'can', '第6章から取れる');
  assert.equal(G.learn(s, 'shop2'), true);
  assert.equal(s.sp, 720, 'さらに SP 200 を使う');
  assert.equal(G.bonuses(s).shop, 0.2, '2段で20%引き');
  // 前提なしでは shop2 は取れない
  const t = G.newGame(); t.chapter = 5; t.sp = 1000;
  assert.equal(G.skillState(t, s2), 'need');
  assert.equal(G.learn(t, 'shop2'), false);
  assert.equal(G.bonuses(t).shop, 0);
  // SP が足りなければ取れない
  const u = G.newGame(); u.chapter = 2; u.sp = 79;
  assert.equal(G.skillState(u, SKILLS.find(k => k.id === 'shop1')), 'poor');
  assert.equal(G.learn(u, 'shop1'), false);
});

test('買値は基準価格 × 相場 × (1 - 値引き)。丸めは四捨五入', () => {
  const s = G.newGame(); s.chapter = 2; s.weather = 'sun';
  // 丘の清水(dew): tier 0・水の分類。基準13、相場は旬1.2(第3章は水の旬)。13×1.2=15.6 -> 16
  assert.equal(G.shopBasePrice('dew', 30), 13);
  assert.equal(G.marketRate(s, 'water'), 1.2);
  assert.equal(G.shopPrice(s, 'dew', 30), 16);
  s.sp = 1000; G.learn(s, 'shop1');
  assert.equal(G.shopPrice(s, 'dew', 30), 14, '15.6×0.9=14.04 -> 14');
  // 第6章では水は旬を過ぎて相場0.9。13×0.9×0.8=9.36 -> 9
  s.chapter = 5; G.learn(s, 'shop2');
  assert.equal(G.marketRate(s, 'water'), 0.9);
  assert.equal(G.shopPrice(s, 'dew', 30), 9);
});

test('雨の日は相場の上限1.5まで上がり、そこから値引きが掛かる', () => {
  const s = G.newGame(); s.chapter = 2; s.weather = 'rain'; s.sp = 1000;
  // 水は旬1.2 × 雨1.3 = 1.56 -> 上限1.5。13×1.5=19.5 -> 20
  assert.equal(G.marketRate(s, 'water'), 1.5);
  assert.equal(G.shopPrice(s, 'dew', 30), 20);
  G.learn(s, 'shop1');
  assert.equal(G.shopPrice(s, 'dew', 30), 18, '19.5×0.9=17.55 -> 18');
  // 第6章・雨: 旬過ぎ0.9 × 雨1.3 = 1.17。13×1.17×0.8=12.168 -> 12
  s.chapter = 5; G.learn(s, 'shop2');
  assert.equal(G.marketRate(s, 'water'), 1.17);
  assert.equal(G.shopPrice(s, 'dew', 30), 12);
});

test('全章・全天気で価格は shopPrice の式どおりで 1 以上。品揃えの価格も同じ', () => {
  for (let ch = 0; ch <= 8; ch++) {
    for (const w of ['sun', 'rain', 'fog', 'stars']) {
      const s = G.newGame(); s.chapter = ch; s.weather = w; s.skills = ['shop1']; // 習得の門は別テストで検証済み。ここは価格の式の検証が目的
      // 20%引きの方は習得の門を迂回して技能だけ付ける(価格の式の検証が目的)
      const v = G.newGame(); v.chapter = ch; v.weather = w; v.skills = ['shop1', 'shop2'];
      assert.equal(G.bonuses(v).shop, 0.2);
      for (const x of G.shopStock(s)) {
        const cat = G.marketCatOf(x.id);
        // バッチ93で中間素材は手間賃で2倍になった(仕様変更への追従)
        const mid = x.mid ? 2 : 1;
        const expect = Math.max(1, Math.round(G.shopBasePrice(x.id, x.q) * (cat ? G.marketRate(s, cat) : 1) * 0.9 * mid));
        assert.equal(x.price, expect, `第${ch + 1}章・${w}・${x.id} は10%引きの式どおり`);
        assert.equal(x.price, G.shopPrice(s, x.id, x.q));
        assert.ok(x.price >= 1);
        const expect2 = Math.max(1, Math.round(G.shopBasePrice(x.id, x.q) * (cat ? G.marketRate(v, cat) : 1) * 0.8 * mid));
        assert.equal(G.shopPrice(v, x.id, x.q), expect2, `第${ch + 1}章・${w}・${x.id} は20%引きの式どおり`);
        assert.ok(G.shopPrice(v, x.id, x.q) >= 1);
      }
      assert.deepEqual(G.shopStock(s), G.shopStock(s), '品揃えは決定的');
    }
  }
});

test('買うときは値引き後の価格が引かれる。SP不足の判定も値引き後の価格で決まる', () => {
  const s = G.newGame(); s.chapter = 5; s.weather = 'sun'; s.sp = 1000;
  G.learn(s, 'shop1'); G.learn(s, 'shop2'); // SP 1000-80-200=720
  const entry = G.shopStock(s).find(x => x.id === 'dew');
  assert.equal(entry.price, 9, '第6章・晴れの丘の清水は 13×0.9×0.8=9.36 -> 9');
  const sp = s.sp, n = s.inv.length;
  const r = G.buyFromShop(s, 'dew');
  assert.ok(r.ok, r.why);
  assert.equal(r.price, entry.price);
  assert.equal(s.sp, sp - entry.price);
  assert.equal(s.inv.length, n + 1);
  // 値引き後の価格ちょうどで買える
  const t = G.newGame(); t.chapter = 2; t.weather = 'sun'; t.sp = 1000;
  G.learn(t, 'shop1'); // SP 920
  t.sp = 14;
  const r2 = G.buyFromShop(t, 'dew');
  assert.ok(r2.ok, '値引き後の 14 SP ちょうどで買える');
  assert.equal(t.sp, 0);
  // 13 SP では買えない
  const u = G.newGame(); u.chapter = 2; u.weather = 'sun'; u.sp = 1000;
  G.learn(u, 'shop1'); u.sp = 13;
  assert.equal(G.buyFromShop(u, 'dew').ok, false);
  assert.equal(u.sp, 13, '失敗しても SP は減らない');
});

test('旧セーブ(値切り上手を持たない)を読み直しても価格は従来どおり', () => {
  const s = G.newGame(); s.chapter = 2; s.weather = 'sun';
  const loaded = G.load(JSON.stringify(s));
  assert.equal(G.bonuses(loaded).shop, 0);
  assert.equal(G.shopPrice(loaded, 'dew', 30), 16, '値引きなしの従来の価格');
  assert.deepEqual(G.shopStock(loaded), G.shopStock(s));
});

console.log(`test79_shop: ${n} tests passed`);

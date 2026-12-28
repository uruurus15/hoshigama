// tests/test42_requests.mjs — 蜃気楼の骨董商リラの依頼の連鎖
// 複製釜で増やせる「同じ品を二つ」を求める6件の連鎖(j1〜j6)。第8章から開く。
// 要求品はすべて charm の心得レシピで、既存の9連鎖の品と重ならない。
// 複製釜は第5章(からくれ砂丘の寄り道「甘露の泉」)から使えるので、第8章開始は解放条件と整合する。
// node tests/test42_requests.mjs で直接実行できる。
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { RECIPES } from '../src/data/recipes.js';
import { SKILLS, START_RECIPES, CAPS } from '../src/data.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };
const chain = G.REQUESTS.filter(r => r.chain === 'dup');

test('新連鎖 dup は6件で、品はすべて装飾品の心得レシピ', () => {
  const c = G.REQUEST_CHAINS.find(c => c.id === 'dup');
  assert.ok(c, '連鎖がない');
  assert.equal(c.giver, 'リラ');
  assert.deepEqual(chain.map(r => r.id), ['j1', 'j2', 'j3', 'j4', 'j5', 'j6']);
  for (const r of chain) {
    const rec = RECIPES[r.item];
    assert.ok(rec, r.id + ' の品がない');
    assert.equal(rec.kind, 'charm', r.id + ' は装飾品ではない');
    assert.ok(!['key', 'explore'].includes(rec.kind), r.id + ' は物語の品');
    assert.ok(rec.tier <= r.ch, r.id + ' は第' + (r.ch + 1) + '章までに作れない(tier ' + rec.tier + ')');
    assert.ok(START_RECIPES.includes(r.item) || SKILLS.some(k => k.id === 'r_' + r.item), r.id + ' は心得で覚えられない');
    assert.ok(r.q <= CAPS[r.ch], r.id + ' の品質 ' + r.q + ' は第' + (r.ch + 1) + '章の上限 ' + CAPS[r.ch] + ' を超える');
    assert.equal(r.n, 2, r.id + ' は同じ品を二つ求める依頼ではない');
  }
});

test('新連鎖の品は既存の9連鎖の品と重ならない', () => {
  const old = new Set(G.REQUESTS.filter(r => r.chain !== 'dup').map(r => r.item));
  for (const r of chain) assert.ok(!old.has(r.item), r.id + ' の品 ' + r.item + ' は既存の連鎖と重なる');
  assert.equal(new Set(chain.map(r => r.item)).size, 6, '連鎖の中で品が重なる');
  for (const id of ['suncharm', 'sunmirror', 'sunstaff']) assert.ok(!chain.some(r => r.item === id), '第5章の看板の品 ' + id + ' を要求している');
});

test('第7章までは出ず、第8章から開く', () => {
  const s = G.newGame();
  const j1 = G.REQUESTS.find(r => r.id === 'j1');
  assert.equal(G.requestState(s, j1), 'locked', '第1章ではまだ出ない');
  assert.deepEqual(G.availableRequests(s).map(r => r.id), ['a1'], 'はじめはパン屋の最初の依頼だけ');
  s.chapter = 6;
  assert.equal(G.requestState(s, j1), 'locked', '第7章でもまだ出ない');
  assert.ok(!G.availableRequests(s).some(r => r.id === 'j1'));
  s.chapter = 7;
  assert.equal(G.requestState(s, j1), 'open', '第8章から開く');
});

test('骨董商リラの依頼は納品で報酬と次の依頼が出る', () => {
  const s = G.newGame(); s.chapter = 7;
  const j1 = G.REQUESTS.find(r => r.id === 'j1');
  assert.equal(G.deliver(s, 'j1').ok, false, '品がないと納められない');
  s.inv.push({ uid: s.uid++, id: 'shellcharm', q: 300, traits: [] }); // 品質が足りない
  assert.equal(G.deliverableCount(s, j1), 0);
  s.inv.push({ uid: s.uid++, id: 'shellcharm', q: 400, traits: [] });
  assert.equal(G.deliverableCount(s, j1), 1, '二つ要るのでひとつだけでは足りない');
  s.inv.push({ uid: s.uid++, id: 'shellcharm', q: 360, traits: [] });
  assert.equal(G.deliverableCount(s, j1), 2);
  const sp = s.sp, gem = s.gem;
  const rate = G.marketRate(s, G.marketCatOf('shellcharm'));
  const r = G.deliver(s, 'j1');
  assert.ok(r.ok, r.why);
  assert.equal(r.reward.sp, Math.round(300 * rate));
  assert.equal(r.reward.gem, Math.round(15 * rate));
  assert.equal(s.sp, sp + r.reward.sp);
  assert.equal(s.gem, gem + r.reward.gem);
  assert.equal(r.next?.id, 'j2', '次の依頼が出る');
});

test('複製釜でひとつを二つに増やして納められる', () => {
  const s = G.newGame(); s.chapter = 7; s.dupPot = true; s.gem = 100;
  const j1 = G.REQUESTS.find(r => r.id === 'j1');
  const it = { uid: s.uid++, id: 'shellcharm', q: 400, traits: [] }; s.inv.push(it);
  assert.equal(G.deliverableCount(s, j1), 1, '複製前はひとつだけ');
  assert.ok(G.duplicate(s, it.uid), '複製釜で増やせる');
  assert.equal(G.deliverableCount(s, j1), 2, '複製で二つそろった');
  assert.ok(G.deliver(s, 'j1').ok, '二つそろえば納められる');
});

test('身に着けている装飾品は納められない', () => {
  const s = G.newGame(); s.chapter = 7;
  const j1 = G.REQUESTS.find(r => r.id === 'j1');
  const a = { uid: s.uid++, id: 'shellcharm', q: 400, traits: [] };
  const b = { uid: s.uid++, id: 'shellcharm', q: 400, traits: [] };
  s.inv.push(a, b);
  assert.equal(G.deliverableCount(s, j1), 2);
  assert.ok(G.equip(s, a.uid), '装飾品を身に着けられる');
  assert.equal(G.deliverableCount(s, j1), 1, '身に着けている分は納められない');
  assert.ok(G.equip(s, a.uid), '装飾品を外せる');
  assert.equal(G.deliverableCount(s, j1), 2);
});

test('連鎖の最後まで進めると次はない', () => {
  const s = G.newGame(); s.chapter = 8;
  for (const id of ['j1', 'j2', 'j3', 'j4', 'j5']) s.requests.done[id] = true;
  assert.equal(G.requestState(s, G.REQUESTS.find(r => r.id === 'j6')), 'open');
  s.inv.push({ uid: s.uid++, id: 'starcharm', q: 800, traits: [] });
  s.inv.push({ uid: s.uid++, id: 'starcharm', q: 760, traits: [] });
  const rate = G.marketRate(s, G.marketCatOf('starcharm')); // 納品で相場が下がるので、納める前に取る
  const last = G.deliver(s, 'j6');
  assert.ok(last.ok, last.why);
  assert.equal(last.reward.sp, Math.round(600 * rate));
  assert.equal(last.next, null, '連鎖の最後に次はない');
});

console.log(`test42_requests: ${n} tests passed`);

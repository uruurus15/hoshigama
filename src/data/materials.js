// materials.js — 採れる素材。行 = 'id 名 分類 属性 形 色'。属性は f火 i氷 b雷 w風 と数
export const CATS = { water: '水', plant: '草花', nut: '木の実', wood: '木材', stone: '石材', ore: '鉱石', fiber: '繊維', powder: '火種', fish: '水の幸', bug: '虫', gem: '輝石', part: '魔物の素材',
  neutral: '中和剤', cloth: '布', ingot: '合金', lumber: '板材', paper: '紙', glass: '硝子', oil: '油', medic: '薬種', spice: '香料', cord: '糸束', leather: '革', brick: '石細工', core: '核', essence: '精髄', glue: '糊' };

import { GATHER, RARE, SIDE } from './extra_materials.js';
import { CYCLE, cycleId } from './cycle_materials.js';
import { HIDDEN, hiddenId } from './hidden_materials.js';
import { SECRET } from './secret_materials.js';

const EL = { f: 'fire', i: 'ice', b: 'bolt', w: 'wind' };
const parse = (tier, text) => text.trim().split('\n').map(line => {
  const [id, name, cats, el, icon, color] = line.trim().split(/\s+/);
  const e = {}; for (const m of el.matchAll(/([fibw])(\d)/g)) e[EL[m[1]]] = +m[2];
  return [id, { name, cats: cats.split('+'), e, icon, color, tier, kind: 'material' }];
});

// 章(0〜8)ごと = 地方ごと
const BY_TIER = [
  `dew 丘の清水 water i1 drop #8fd6f5
   sunleaf 陽だまり草 plant w1 leaf #7fc95a
   twig こだちの枝 wood w1 log #b98a55
   redberry あかまる実 nut f1 berry #e8584a
   pebble まるい小石 stone b1 rock #b9b4aa
   flint 火打ち石 ore+powder f1b1 rock #8d6e63
   cotton わたげ花 fiber+plant w2 fluff #f4efe2
   shrimp 小川のえび fish i1 fish #f29b7a
   ladybug てんとう豆虫 bug f1 bug #e8584a
   hillmint 丘はっか medic+plant i1w1 leaf #a8e6c0
   puyojelly つゆの核 part+water i1 drop #6fd0e8
   batfur もぐら毛 part+fiber w1 fluff #b58be0`,
  `moondew 月の露 water i2 drop #b6c7ff
   mistcap 霧かさ茸 plant+medic i1f1 shroom #c79bd8
   oakheart 樫の芯 wood w2 log #8b5e34
   silkvine みどり糸 fiber w2b1 thread #86d9a2
   sparkbug ぴかり虫 bug b2 bug #ffd94a
   saltpeter 古い硝石 powder+stone f2 rock #e3d3c0
   nightnut 夜どんぐり nut f1w1 berry #a86b3c
   mosstone こけ石 stone w1b1 rock #8aa878
   glowfish 灯り小魚 fish i1b1 fish #9ff0ff
   frogoil がま油 part+medic i2 drop #8fbf5a
   embertail 火の尾 part+powder f2 feather #ff9a5a
   resin 森やに wood+nut f2 drop #e0a040`,
  `lakewater 湖心の水 water i2w1 drop #5ac8f0
   reed あしの茎 fiber+plant w2 thread #c8d878
   driftwood 流れ木 wood i2 log #a8957a
   waterlily 水すいれん plant+medic i2 flower #ffc0e0
   shell 淡水の貝 fish+stone i2b1 rock #e8dcd0
   carp 銀うろこ鯉 fish i2 fish #c8d8f0
   dragonfly 糸とんぼ bug w2 bug #60d8c0
   claystone 水底の粘土 stone i1w1 rock #b08870
   pearl 川真珠 gem i2b1 orb #f0f0ff
   scale 大魚のうろこ part i2 crystal #80b8d0
   sapnut 水ぐるみ nut w2 berry #c8a070`,
  `bluiron 青くろがね ore b2i1 ore #5f86b8
   emberstone 熔け火石 powder+ore f3 ore #f26b2e
   icicle 氷の結晶 gem+water i3 crystal #a8e6ff
   rockwool 岩わた fiber+stone b2w1 fluff #c9c2d4
   deepwater 地底の水 water i2b1 drop #4fa7c9
   cavefish 目なし魚 fish i2 fish #e9dde4
   coal 黒炭 powder f2b1 rock #3a3440
   copper 赤がね ore f2b1 ore #e08850
   cavemoss ひかり苔 plant+medic b2 leaf #c0f060
   golemshard 人形のかけら part+stone b3 rock #8f93a8
   lizardskin とかげ皮 part+fiber f2w1 cloth #f2663a
   crystalbug 水晶虫 bug i2b1 bug #d0f0ff`,
  `sandglass 砂漠の硝子砂 stone+powder f2b2 rock #f0d890
   cactus まる針草 plant+medic f2w1 leaf #70b060
   oasis 泉の甘露 water i3w1 drop #70e0d0
   spicepod 辛子のさや nut f3 berry #e04030
   sunsilk 陽ざらし糸 fiber f2w2 thread #ffd070
   scorpion 砂さそり bug+part f3 bug #c87840
   amber 琥珀 gem f2w2 orb #ffb030
   dryroot 枯れ根 wood f2 log #9a7050
   goldsand 金砂 ore b3f1 rock #ffd850
   sandfish 砂泳ぎ fish f2i1 fish #e0c090
   wormhide 砂虫の皮 part w3 cloth #d0a878`,
  `glassbloom 硝子の花 plant+gem i2b2 flower #c0f0ff
   chimestone 鳴り石 stone b3w1 rock #d0c0f0
   prism 虹の欠片 gem i2f2 crystal #ffd0f0
   vinewire 針金つる fiber b3 thread #a0a8c0
   mirrorwater 鏡の水 water i4 drop #e0f0ff
   echowood こだま木 wood w3b1 log #a890c0
   honeydew 花蜜玉 nut+medic w3f1 berry #ffc860
   silverfly 銀ばね蝶 bug w3 bug #e8e8ff
   mythril 白銀鉱 ore b3i2 ore #e0e8f8
   wraithash 影の灰 part+powder f2i2 fluff #706088
   gardenfish 硝子金魚 fish i3 fish #ff90a0`,
  `snowdew 雪解けの水 water i4w1 drop #d0f0ff
   frostpine 霜の松 wood i3w2 log #709088
   snowcotton 雪綿花 fiber+plant i2w3 fluff #ffffff
   winterberry 冬いちご nut i3f2 berry #ff5070
   permafrost 万年氷 gem+stone i4 crystal #90d0ff
   whiteore 霜鉄鉱 ore i3b2 ore #b0c8e0
   iceherb 雪の下草 medic+plant i3f1 leaf #a0e0d0
   snowmoth 雪虫 bug i3w2 bug #f0f8ff
   icefish 透き魚 fish i4 fish #c0e8ff
   beastfur 雪獣の毛 part+fiber i3w3 fluff #d8d8e8
   glaciersalt 氷河の塩 powder i3b2 rock #e8f8ff`,
  `lavadrop 火の泉 water f4i1 drop #ff7030
   obsidian 黒曜石 stone f3b2 rock #302838
   firebloom 火咲き草 plant+medic f4 flower #ff5030
   ashwood 灰の木 wood f3w2 log #706060
   ruby 紅玉 gem f4b1 crystal #ff3060
   magmaore 溶岩鉄 ore f4b3 ore #c04020
   sulfur 硫黄の花 powder f5 rock #f0e040
   firefly 火ぼたる bug f3b2 bug #ffb040
   asbestos 火鼠の綿 fiber f3w3 fluff #e8c8b0
   drakehorn 竜の角 part f4w2 log #e0d0a0
   charnut 焼け実 nut f4 berry #804030`,
  `starsand 星の砂 gem+powder b4 crystal #ffe58a
   skyfeather 天つ風の羽 fiber w4 feather #cdeeff
   moonbloom 月光花 plant+medic i4 flower #d9ccff
   sunseed 陽の種 nut+powder f4 berry #ffb13b
   silversap 銀の樹液 water+wood w3i3 drop #dfe7ee
   stariron 星鉄 ore b4f2 ore #d8b8ff
   meteor 隕石片 stone b4f3 rock #9080c0
   astralfish 星泳ぎ fish i3b3 fish #b0a0ff
   comet 彗星虫 bug f3w3 bug #ffd0a0
   voidshell 空の抜け殻 part w4i2 orb #8070c0
   dawnwood 暁の枝 wood w3f3 log #ffc0a0`,
];
/** 寄り道の地方の章(並びは world.js の寄り道と同じ) */
export const SIDE_TIER = [1, 2, 3, 4, 5, 6, 7, 8];
const row = (id, tier, line, source) => { const [name, cats, el, icon, color] = line.trim().split(/\s+/); return parse(tier, `${id} ${name} ${cats} ${el} ${icon} ${color}`).map(([k, m]) => [k, { ...m, source }])[0]; };
const lines = t => t.trim().split('\n');
export const MATERIALS = Object.fromEntries([
  ...BY_TIER.flatMap((t, i) => parse(i, t)),
  ...GATHER.flatMap((t, i) => lines(t).map((l, n) => row(`g${i}_${n}`, i, l, 'gather'))),
  ...SIDE.flatMap((t, k) => lines(t).map((l, n) => row(`s${k}_${n}`, SIDE_TIER[k], l, 'side'))),
  // 2周目以降にしか採れない素材。採取表の cycle の欄に入り、1周目には出ない
  ...CYCLE.map(c => { const [k, m] = row(cycleId(c.tier), c.tier, c.line, 'cycle'); return [k, { ...m, node: c.node, weather: c.weather }]; }),
  // 寄り道の奥の地図の隠し採取ポイントでだけ採れる素材。条件は hidden に持つ。
  // いちばん後ろに足す(同じ章の素材の特性の並びがずれないように)
  ...HIDDEN.map(c => { const [k, m] = row(hiddenId(c.side), SIDE_TIER[c.side], c.line, 'hidden'); return [k, { ...m, node: c.node, weather: c.weather, hidden: { weather: c.weather, chapter: c.chapter, tool: c.tool } }]; }),
  // 秘境の素材も末尾に足す(ほかの素材の特性の並びがずれないように)
  ...SECRET.map(([id, name, tier, cats, el, icon, color, secret]) => { const [k, m] = parse(+tier, `${id} ${name} ${cats} ${el} ${icon} ${color}`)[0]; return [k, { ...m, source: 'secret', secret }]; }),
]);
// 本編の足止め: 鍵の品に要る素材のうち2つは、決まった段より上の道具でないと採れない(店・宝箱・敵からも先には出ない)
Object.assign(MATERIALS.emberstone, { hard: { tool: 'axe', tier: 3, idea: 'axe2', need: '鋼の斧より上の斧', seen: '岩の奥で熔け火石が赤く光っている。……この道具では掘り出せない' } });
Object.assign(MATERIALS.icefish, { hard: { tool: 'net', tier: 5, idea: 'net2', need: '水晶糸の網より上の網', seen: '氷の下の深みに透き魚の影がある。……この道具では届かない' } });
// 敵だけが落とす素材。章は敵の側で決める(enemies.js)
export const RARE_LINES = Object.fromEntries(lines(RARE).map(l => { const [enemy, ...rest] = l.trim().split(/\s+/); return [enemy, rest.join(' ')]; }));
export function addRare(enemyId, tier) { const [k, m] = row('d_' + enemyId, tier, RARE_LINES[enemyId], 'rare'); MATERIALS[k] = { ...m, from: enemyId }; return k; }

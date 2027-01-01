// enemies.js — 敵。行 = 'id 名 絵 色 弱点 攻撃の属性 状態異常 型(体力/攻撃/防御/速さ の倍率) 落とし物'
import { addRare } from './materials.js';

const EL = { f: 'fire', i: 'ice', b: 'bolt', w: 'wind', '-': null };
// 章ごとの基準: 体力, 攻撃, 防御, 素早さ[, ブレイク中の被ダメージ倍率(主のみ、省略時1.5)]
const BASE = [[40, 10, 3, 9], [130, 30, 12, 10], [260, 52, 22, 10], [470, 85, 40, 10], [680, 112, 55, 11], [920, 138, 70, 11], [1200, 162, 84, 12], [1500, 185, 100, 12], [1800, 205, 115, 13]];
// 砂の王(第5章)のみブレイク中の倍率1.0: 高品質の道具(弱点×ブレイク×特効)が重なり5手で倒れてしまうため。
// 体力だけでは2倍超の強化が必要になるので、ブレイク中の倍率をなくして戦いを延ばす
// 星喰い(第9章)の体力は54000: 育った英雄(攻撃2387・主への傷+58%)と仲間の総力で4手で倒れてしまったため、
// 36000から1.5倍にして最終決戦らしく長くした。他の章の主は7〜11手なので、1.5倍でもバンド内に入る
// 採取品を心得の上限で切らなくなり(素材の平均の1.2倍まで作れる)、5手で倒れる種が出たので 62000 にした
// バッチ30: 砂の王の体力 14500→9500。陽鏡なしだと潮汐爆弾＋殴りだけで34〜37手かかっていたため、
// なしでも20手台前半で終わる長さにした。陽鏡ありは13〜24手→9〜16手の見込みで、下限6手を割らない。
// 陽鏡の連鎖が崩れる仕組みも実測済み: lens は作れるが、仲間・部品の作り直し(formParty)が
// lens を輝石の分類の代用品として消費してしまい、陽鏡が作れなくなる。体力を下げることで、
// 連鎖が崩れた種でもほどよい長さで戦えるようにした。
const BOSS = [[560, 21, 8, 9], [500, 40, 22, 10], [1500, 72, 34, 11], [3000, 124, 58, 10], [9500, 230, 70, 11, 1.0], [14500, 300, 80, 12], [23000, 400, 95, 12], [28000, 500, 105, 13], [62000, 500, 118, 13]];

const ROWS = [
  `puyo つゆぷよ puyo #6fd0e8 b - - 0.9/0.9/0.6/0.9 dew,puyojelly
   moth はねもぐら bat #b58be0 f - - 1.1/1.1/1.2/1.2 cotton,batfur
   acorn どんぐり兵 acorn #c98f4f f - - 1.4/1.2/1.9/0.8 twig,redberry,flint
   ladyb てんとう虫兵 beetle #e86050 i - - 1.2/1.0/2.2/0.9 ladybug,pebble`,
  `frog 霧がえる frog #5fbf7a b i - 1.1/1.0/1.0/0.9 moondew,frogoil
   wisp まよい火 wisp #ff9a5a i f burn 0.9/1.2/0.7/1.4 sparkbug,embertail
   treant 歩く切り株 stump #8b6a42 f - - 1.6/1.1/1.7/0.6 oakheart,silkvine,resin
   shroomk 胞子茸 shroom #c890d8 f - poison 1.2/1.0/0.8/0.8 mistcap,nightnut`,
  `crab 湖畔がに crab #e87858 b - - 1.0/1.0/1.9/0.8 shell,claystone
   eel 水蛇 serpent #50b8c0 b i - 1.1/1.2/0.8/1.3 scale,carp
   kappa 藻かぶり frog #4a9a70 w i freeze 1.3/1.0/1.1/0.9 waterlily,reed,sapnut
   dfly 大とんぼ bat #60d8c0 f w - 0.8/1.1/0.8/1.6 dragonfly,lakewater`,
  `golem 石くれ人形 golem #8f93a8 w - - 1.3/1.0/1.4/0.7 golemshard,rockwool,bluiron
   salam 火とかげ lizard #f2663a i f burn 1.0/1.2/0.8/1.2 emberstone,lizardskin,coal
   icebat 氷こうもり bat #7fc8ff f i freeze 0.8/1.1/0.8/1.6 icicle,deepwater
   orebug 鉱喰い虫 beetle #c0a060 w b - 1.1/1.0/1.3/0.9 copper,crystalbug,cavemoss`,
  `scorp 砂さそり scorpion #c87840 i - poison 1.0/1.2/1.1/1.1 scorpion,sunsilk
   cacti 針まる草 cactus #70b060 f w - 1.2/1.0/1.3/0.8 cactus,dryroot,spicepod
   sworm 砂くぐり serpent #d8b070 i b para 1.3/1.1/0.9/1.0 wormhide,sandglass
   mirage 陽炎 wisp #ffc870 i f burn 0.8/1.2/0.6/1.5 amber,goldsand`,
  `shard 硝子の番兵 crystal #a0e0ff b b - 1.2/1.0/1.6/0.8 prism,chimestone
   bloomer 硝子喰い花 flower #ff90c0 f i poison 1.3/1.1/0.9/0.9 glassbloom,honeydew
   echo こだま霊 ghost #c0b0ff b w para 0.9/1.2/0.7/1.4 vinewire,echowood
   mknight 鏡の騎士 knight #d0e0ff w b - 1.4/1.1/1.4/1.0 mythril,mirrorwater`,
  `wolf 雪狼 wolf #d8e8f8 f i freeze 1.0/1.2/0.9/1.5 beastfur,winterberry
   yeti 雪だるま武者 golem #e8f4ff f i - 1.6/1.1/1.2/0.6 permafrost,snowdew,glaciersalt
   frostmoth 霜の蛾 bat #c0d8ff f i freeze 0.9/1.0/0.8/1.4 snowmoth,snowcotton
   pinewood 凍て木 stump #709088 f w - 1.4/1.0/1.5/0.7 frostpine,iceherb,whiteore`,
  `imp 火の子鬼 acorn #e85030 i f burn 0.9/1.1/0.9/1.4 sulfur,charnut
   magmag 溶岩亀 turtle #a04830 i f burn 1.6/1.1/1.8/0.6 obsidian,magmaore,lavadrop
   fbat 炎こうもり bat #ff7040 i f burn 0.8/1.1/0.8/1.7 firefly,asbestos
   drake 子竜 lizard #c83850 i f - 1.4/1.3/1.1/1.1 drakehorn,ruby,firebloom`,
  `knight 星のから鎧 knight #b7a9ff b b - 1.1/1.0/1.2/0.9 stariron,starsand
   sylph 風の抜けがら ghost #9ff0d0 i w - 0.8/1.0/0.7/1.4 skyfeather,silversap
   lotus 月喰い花 flower #e59aff f i poison 1.2/0.9/0.9/0.7 moonbloom,sunseed
   meteorg 隕石の番人 golem #9080c0 w f burn 1.4/1.1/1.3/0.7 meteor,dawnwood`,
];
const BOSSES = [
  'bear どんぐり大将 bear #a86b3c f - - flint,cotton,twig',
  'toad 霧の主 frog #8a6fd1 b i poison moondew,silkvine,sparkbug',
  'serpent 湖の主 serpent #3878b0 b i freeze pearl,scale,driftwood',
  'beetle 岩よろい大虫 beetle #c7863d w b para emberstone,bluiron,icicle',
  'sphinx 砂の王 scorpion #e0a030 i f burn amber,goldsand,scorpion',
  'queen 硝子の女王 flower #80e0f0 b b para prism,mythril,glassbloom',
  'mammoth 雪原の大獣 wolf #a8c8f0 f i freeze permafrost,beastfur,whiteore',
  'wyrm 火口の竜 lizard #e02828 i f burn drakehorn,ruby,magmaore',
  'eater 星喰い eater #4a3a8a - - - starsand,meteor,astralfish',
];
// 寄り道の地方の主。何度でも戦える(逃げられる)。並びは寄り道の地方と同じ
const ELITES = [
  'e_star 星呑み狼 wolf #fff0a0 i b -', 'e_wreck 沈船の番 knight #60a0a8 b i freeze', 'e_fossil 化石の王獣 golem #c8b088 w f -', 'e_mirage 蜃気楼の商王 ghost #ffb8d8 i f burn',
  'e_bamboo 月影の大狼 wolf #c8f0a0 f w -', 'e_onsen 湯守りの大熊 bear #e8a070 i f burn', 'e_root 大樹の根喰い serpent #90c060 f w poison', 'e_cloud 雲海の主 bat #e0f0ff b w para',
];
// 残りの素材(魚・虫など)は採取で手に入る
export const REGION_ENEMIES = [];
export const BOSS_IDS = [];
export const ENEMIES = {};
export const ELITE_IDS = [];
ROWS.forEach((block, tier) => {
  REGION_ENEMIES[tier] = block.trim().split('\n').map(line => {
    const [id, name, sprite, color, weak, atkElem, status, mul, drops] = line.trim().split(/\s+/);
    const m = mul.split('/').map(Number), b = BASE[tier];
    ENEMIES[id] = { name, sprite, color, tier, weak: EL[weak], elem: EL[atkElem], inflict: status === '-' ? null : status, hp: Math.round(b[0] * m[0]), atk: Math.round(b[1] * m[1]), def: Math.round(b[2] * m[2]), spd: Math.round(b[3] * m[3]), drops: drops.split(',') };
    return id;
  });
});
BOSSES.forEach((line, tier) => {
  const [id, name, sprite, color, weak, atkElem, status, drops] = line.split(/\s+/), b = BOSS[tier];
  BOSS_IDS[tier] = id;
  ENEMIES[id] = { name, sprite, color, tier, weak: EL[weak], elem: EL[atkElem], inflict: status === '-' ? null : status, hp: b[0], atk: b[1], def: b[2], spd: b[3], brokenMul: b[4] || 1.5, drops: drops.split(','), boss: true, final: tier === 8 };
});
ELITES.forEach((line, k) => {
  const [id, name, sprite, color, weak, atkElem, status] = line.split(/\s+/), tier = k + 1, b = BASE[tier];
  ELITE_IDS[k] = id;
  ENEMIES[id] = { name, sprite, color, tier, weak: EL[weak], elem: EL[atkElem], inflict: status === '-' ? null : status, hp: Math.round(b[0] * (tier >= 3 ? 8 : 3)), atk: Math.round(b[1] * 0.95), def: b[2], spd: b[3], drops: [0, 1, 2, 3].map(n => `s${k}_${n}`), elite: true, side: k };
});
// 敵ごとの、その敵だけが落とす素材
for (const [id, e] of Object.entries(ENEMIES)) e.id = id; // 絵の描き分けに使う
for (const [id, e] of Object.entries(ENEMIES)) e.rare = e.elite ? `s${e.side}_4` : addRare(id, e.tier);

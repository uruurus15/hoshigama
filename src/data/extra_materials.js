// extra_materials.js — 追加の素材。行 = '名 分類 属性 形 色'(属性は f火 i氷 b雷 w風 と数)
// gather: その章の地方の、決まった1枚の地図でだけ採れる / rare: その敵だけがまれに落とす / side: 寄り道の地方だけ

export const GATHER = [
  `風鈴草 plant w2 flower #a8d8ff
   丘いちじく nut w1f1 berry #9a5a80
   白墨石 stone i1 rock #f4f0e8
   麦わら fiber w1 thread #e8d070
   朝露の玉 water i2 drop #c0f0ff
   みつ集め蜂 bug w2 bug #ffc83c`,
  `ふくろう苔 plant+medic i2 leaf #88b060
   黒い樹皮 wood f1w1 log #4a3428
   夢見茸 plant+medic b1i1 shroom #9a8ae0
   樹液溜まり water f2 drop #c89030
   蜘蛛の巣糸 fiber i2w1 thread #e8e8f0
   しずく石 stone+gem i1b1 crystal #b0e0d0`,
  `湖底の砂鉄 ore+powder b1f1 rock #607080
   浮き草の綿 fiber+plant i1w1 fluff #d0f0c0
   水晶貝 fish+gem i3 rock #d8f8ff
   沈み木の芯 wood i2b1 log #6a5a48
   藻の胞子 medic i2 fluff #80c8a0
   青い川えび fish i2 fish #60a0e8`,
  `歯車石 stone+ore b2 rock #a09070
   銀の鉱脈片 ore b2i1 ore #d0d8e0
   坑内の硫気 powder f3 fluff #d8d060
   根を張る鉱石草 plant b1w1 leaf #90b0a0
   地下泉の水 water i2w1 drop #70d0d0
   蛍石 gem b3 crystal #80ffc0`,
  `砂漠の薔薇石 stone+gem f2b1 flower #e8a080
   駱駝草の繊維 fiber w2f1 thread #c8b060
   干し果実 nut f2w1 berry #c06030
   熱砂の結晶 powder+gem f3 crystal #ffb060
   蜃気楼の花 plant f2w2 flower #ffd8c0
   古代の陶片 stone f1w2 rock #c07850`,
  `七色の硝子片 gem i2f1 crystal #ffe0f8
   音叉の枝 wood b2w1 log #b0b8e0
   結晶の蔓 fiber b2i1 thread #90e0f0
   硝子蜜 nut+water i2 drop #f0d8ff
   透ける葉 plant+medic w2i1 leaf #d0ffe8
   磨き石 stone b3 rock #e0e8f0`,
  `霜の結晶花 plant i3w1 flower #e0f4ff
   氷下の泥炭 powder i1f3 rock #5a4a40
   白樺の皮 wood i2w2 log #e8e4dc
   吹雪の羽 fiber w3i1 feather #f8fcff
   凍り蜜柑 nut i3 berry #ffa040
   雪の下の鉄塊 ore i3b2 ore #8090a8`,
  `噴煙の灰 powder f3w1 fluff #807070
   熔岩の涙 gem+stone f4 orb #ff5820
   焦げ蔦 fiber f3b1 thread #604030
   赤い鉱塩 powder f3i1 rock #e06050
   耐火の苔 medic+plant f2w2 leaf #a0a040
   温泉の湯の花 water f3i2 drop #f8f0b0`,
  `夜空の欠片 gem b4i2 crystal #5060c0
   星雲の綿 fiber w4b2 fluff #c0a0ff
   天球の歯車 ore b4w2 ore #c8b060
   古書の紙片 wood w2f2 cloth #e8d8b0
   月の雫 water i4w2 drop #fff8d0
   流星の種 nut f3b3 berry #ffd070`,
];

// 敵の id と、その敵だけが落とす素材
export const RARE = `
puyo ぷよの芯珠 part+gem i2 orb #60e0f0
moth もぐらの爪 part w2 feather #a080c0
acorn どんぐりの帽子 nut+part w1f1 berry #b07838
ladyb 七つ星の甲 part+stone b2 rock #ff5040
frog 霧の喉袋 part+water i2w1 orb #90d890
wisp 迷い火の芯 part+powder f3 orb #ffb070
treant 年輪の心材 wood+part w3 log #a87850
shroomk 眠り胞子 part+medic b2w1 fluff #e0b0f0
crab 大ばさみ part+ore b2i1 ore #e06848
eel 水蛇の牙 part i3 crystal #90e8e8
kappa 皿の水 water+part i3 drop #80e0b0
dfly 透き翅 part+fiber w3 feather #a0f0e0
golem 人形の心石 part+gem b3 orb #b0a0d0
salam 火とかげの尾 part+powder f3 log #ff7040
icebat 氷の超音核 part+gem i3w1 crystal #a0d8ff
orebug 鉱喰いの顎 part+ore b3 ore #d8b060
scorp 王さそりの毒腺 part+medic f2b2 drop #a0c040
cacti 針の花冠 plant+part f3w1 flower #ff80a0
sworm 砂くぐりの鱗 part+stone f2b2 crystal #e0c080
mirage 陽炎の欠片 part+gem f4 orb #ffd8a0
shard 番兵の核硝子 part+gem b4 crystal #80f0ff
bloomer 喰い花の大顎 plant+part i3f1 leaf #ff60a0
echo こだまの抜け声 part+powder w4 fluff #e0d0ff
mknight 鏡の剣片 part+ore b4i2 ore #e8f4ff
wolf 雪狼の銀牙 part i4 crystal #d0e8ff
yeti 万年氷の兜 part+stone i4b1 rock #b0d8f0
frostmoth 霜の鱗粉 part+powder i3w3 fluff #e0e8ff
pinewood 凍て木の琥珀 wood+gem i3f2 orb #c0a860
imp 小鬼の角 part+powder f4 log #c83020
magmag 溶岩亀の甲 part+stone f4b2 rock #702818
fbat 炎翼の膜 part+fiber f4w2 cloth #ff6840
drake 子竜の逆鱗 part+gem f5 crystal #ff2850
knight 星鎧の紋章 part+ore b5 ore #c0b0ff
sylph 風の心臓 part+gem w5 orb #b0ffe0
lotus 月喰いの蜜 medic+part i5 drop #f0a0ff
meteorg 番人の星核 part+gem b4f4 orb #d0a0ff
bear 大将の勲章どんぐり nut+part w2f1 berry #d89030
toad 主の霧袋 part+water i3 orb #b090f0
serpent 湖主の蒼鱗 part+gem i4 crystal #3090e0
beetle 岩よろいの大角 part+ore b4 log #e09840
sphinx 砂王の尾針 part+medic f4 log #ffb820
queen 女王の硝子冠 part+gem i4b4 crystal #c0ffff
mammoth 大獣の長牙 part i5 log #f0f4ff
wyrm 火竜の宝玉 part+gem f6 orb #ff1808
eater 星喰いの胃石 part+gem b6i4 orb #8060e0
`;

// 寄り道の地方: 採れる素材4つと、その地方の主だけが落とす素材(最後の1行)
export const SIDE = [
  `流れ星の花 plant+gem b1w2 flower #fff0a0
   夜露の草糸 fiber w2i1 thread #b0e0ff
   星見の小石 stone+gem b2 rock #c0c8ff
   星くず蛍 bug b2f1 bug #ffe880
   迷子の星珠 part+gem b3 orb #fff4c0`,
  `沈船の古材 wood i2w1 log #5a6870
   錆びた船金具 ore b2i1 ore #a06848
   潮だまりの塩 powder i3 rock #f0f8f8
   夜光くらげ fish i2b1 fish #a0e8ff
   船長の羅針珠 part+gem i3b2 orb #60c0c0`,
  `琥珀の虫入り石 gem+stone f2w1 orb #e8a020
   古代骨 stone+part b2 log #e0d8c0
   化石しだ plant b2w1 leaf #a09870
   地層の油 water+powder f3 drop #504030
   王獣の頭骨 part+stone b4 rock #f0e8d0`,
  `蜃気楼の絹 fiber f2w3 cloth #ffe0f0
   古銭の山 ore b3f2 ore #e8c040
   香木のかけら wood+medic f3w2 log #a85830
   幻の果実 nut f3i2 berry #c050c0
   商王の秤石 part+gem f3b3 orb #ffd860`,
  `月影の若竹 wood w3i2 log #90c870
   竹の露 water i3w2 drop #d8ffe0
   笹の葉虫 bug w3 bug #b0e060
   影の筍 nut+plant i2w2 berry #a89060
   月兎の玉杵 part+gem w4i3 orb #fff8e8`,
  `湯けむり石 stone f3i3 rock #d8c8c0
   温泉の藻 plant+medic f2i2 leaf #70d0a0
   湯の里の米 nut w2f2 berry #fff8e0
   山猿の毛 fiber+part f3w2 fluff #c09070
   湯守りの宝瓢 part+water f4i4 orb #ffc880`,
  `地底樹の根 wood f3b3 log #806040
   大樹の琥珀蜜 nut+water f4w2 drop #ffb828
   暗がり花 plant+medic b4f2 flower #b060ff
   根食い虫 bug f3b3 bug #c07050
   大樹の種核 part+gem w5f4 orb #80f080`,
  `雲の綿菓子 fiber w5i3 fluff #ffffff
   虹のしずく water i4w4 drop #ffc0ff
   浮き石 stone w4b3 rock #c8e0ff
   天の果実 nut f4w4 berry #ffe060
   雲主の冠羽 part+fiber w6b4 feather #f0f8ff`,
];

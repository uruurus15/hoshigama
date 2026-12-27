// extra_recipes.js — 追加のレシピ。'+' は素材欄。分類名(木材など)ならどれでもよく、品の名前ならその品でないと入らない。
// 中間素材の行 = '名 章 分類 個数 色 素材欄 効果' / ほか = '名 章 色 素材欄 効果' / 採取道具 = '名 章 種類 色 素材欄 効果'

export const MIDS = `
野花の香油 0 oil+spice 3 #ffd8a0 草花+風鈴草+木の実 uses
石灰もち 0 brick 3 #f0ece0 白墨石+水+石材 slot
麦なわ 0 cord+fiber 3 #e0c870 麦わら+繊維 make
いちじく煮詰め 0 medic 3 #a06080 丘いちじく+水 qual
露の澄まし水 0 water+neutral 3 #c8f4ff 朝露の玉+草花 uses
蜜ろう 0 oil+glue 3 #ffd050 みつ集め蜂+木の実 slot
丸太束 0 wood+lumber 2 #b08850 木材+こだちの枝+繊維 qual
ぷよ寒天 0 neutral+glue 3 #80e8f8 ぷよの芯珠+水 make
苔の煎じ液 1 medic+neutral 3 #90b868 ふくろう苔+水 qual
黒皮なめし 1 leather 2 #5a4030 黒い樹皮+魔物の素材+油 slot
夢見の粉 1 powder+spice 3 #b0a0f0 夢見茸+火種 uses
樹液の飴 1 oil+spice 3 #d8a040 樹液溜まり+木の実 make
蜘蛛糸の束 1 cord 2 #f0f0f8 蜘蛛の巣糸+中和剤 qual
しずく硝子 1 glass+gem 2 #c0f0e0 しずく石+水 uses
年輪の合板 1 lumber 2 #b88860 年輪の心材+にかわ slot
迷い火の油 1 oil 2 #ffb060 迷い火の芯+木の実油 uses
砂鉄の地金 2 ingot+ore 2 #708090 湖底の砂鉄+火種+中和剤 qual
浮き草の布 2 cloth 2 #d8f8d0 浮き草の綿+糸束 slot
貝の螺鈿 2 gem+brick 2 #e0ffff 水晶貝+中和剤 uses
沈香の板 2 lumber+spice 2 #7a6a58 沈み木の芯+油 qual
藻の薬糊 2 medic+glue 3 #90d0a8 藻の胞子+薬種 make
青えびの塩辛 2 spice 2 #70b0e8 青い川えび+火種 uses
蛇牙の針 2 ingot+part 2 #a0f0f0 水蛇の牙+鉱石 slot
大ばさみの留め具 2 ingot 2 #e87858 大ばさみ+合金 make
歯車仕掛け 3 core 1 #b0a080 歯車石+鉱石+合金 uses
白銀の糸 3 cord 2 #e0e8f0 銀の鉱脈片+繊維+油 qual
爆ぜ硫黄 3 powder 3 #e0e060 坑内の硫気+火種 make
鉱花の薬 3 medic 3 #a0c0b0 根を張る鉱石草+水 qual
地下水の精製 3 water+neutral 3 #80e0e0 地下泉の水+中和剤 uses
蛍石の灯心 3 gem+core 2 #90ffd0 蛍石+油 slot
心石の台座 3 brick+core 1 #c0b0e0 人形の心石+石細工 slot
火尾の炭 3 powder+oil 2 #ff8050 火とかげの尾+黒炭 uses
砂薔薇の細工 4 brick+gem 2 #f0b090 砂漠の薔薇石+中和剤 slot
駱駝織り 4 cloth 2 #d0b868 駱駝草の繊維+糸束+中和剤 qual
干し果実の蜜漬け 4 spice+medic 3 #d07040 干し果実+泉の甘露 make
熱砂の焼結玉 4 glass+core 2 #ffc070 熱砂の結晶+硝子 uses
蜃気楼の香 4 spice+essence 2 #ffe0d0 蜃気楼の花+香料 qual
陶片の継ぎ石 4 brick 3 #d08860 古代の陶片+にかわ slot
王毒の抽出液 4 medic+oil 2 #b0d050 王さそりの毒腺+油 uses
砂鱗の板金 4 ingot 2 #e8c888 砂くぐりの鱗+合金 qual
七色硝子 5 glass 2 #ffe8f8 七色の硝子片+硝子 qual
音叉板 5 lumber+core 2 #c0c8f0 音叉の枝+油 uses
結晶蔓の綱 5 cord 2 #a0f0ff 結晶の蔓+糸束 slot
硝子蜜の精油 5 oil+spice 2 #f8e0ff 硝子蜜+油 make
透き葉の霊薬種 5 medic 3 #d8fff0 透ける葉+中和剤 qual
研磨の宝珠 5 gem+core 2 #f0f8ff 磨き石+輝石 uses
核硝子の目 5 core 1 #90f8ff 番兵の核硝子+磨き硝子 slot
鏡片の合金 5 ingot 2 #f0f8ff 鏡の剣片+白銀板 qual
霜花の香水 6 spice+essence 2 #e8f8ff 霜の結晶花+香り水 uses
泥炭の燃料 6 powder+oil 3 #6a5a50 氷下の泥炭+火種 make
白樺の漉き紙 6 paper 3 #f4f0e8 白樺の皮+水 slot
吹雪羽の織物 6 cloth 2 #ffffff 吹雪の羽+糸束+布 qual
凍り蜜柑の氷菓 6 medic+spice 3 #ffb050 凍り蜜柑+水 make
雪鉄の鍛え板 6 ingot 2 #90a0b8 雪の下の鉄塊+合金+油 qual
銀牙の刃金 6 ingot+core 2 #e0f0ff 雪狼の銀牙+霜鍛え鋼 slot
永氷の結晶核 6 core 1 #b8e0f8 万年氷の兜+氷の核 uses
灰の焼き固め 7 brick 3 #908080 噴煙の灰+水 slot
熔涙の宝珠 7 gem+core 2 #ff6830 熔岩の涙+輝石 qual
焦げ蔦の鋼線 7 cord+ingot 2 #705038 焦げ蔦+合金 uses
赤塩の爆薬 7 powder 3 #e87060 赤い鉱塩+火種 make
耐火の膏薬 7 medic+glue 2 #b0b050 耐火の苔+油 qual
湯の花結晶 7 spice+powder 3 #fff8c0 温泉の湯の花+中和剤 make
逆鱗の延べ板 7 ingot+part 2 #ff3858 子竜の逆鱗+灼鉄 slot
炎翼の革 7 leather 2 #ff7848 炎翼の膜+油+中和剤 qual
夜空硝子 8 glass+essence 2 #6070d0 夜空の欠片+暁の硝子 qual
星雲織り 8 cloth 2 #c8a8ff 星雲の綿+天の羽衣地 uses
天球仕掛け 8 core 1 #d0b868 天球の歯車+星鋼 slot
古書の秘紙 8 paper+essence 2 #f0e0c0 古書の紙片+星写し紙 qual
月雫の霊水 8 water+essence 3 #fffae0 月の雫+精髄 make
流星の丸薬 8 medic+essence 2 #ffd880 流星の種+薬種 uses
胃石の凝核 8 core+essence 1 #9070e8 星喰いの胃石+星の核 slot
風心の宝糸 8 cord 2 #c0ffe8 風の心臓+水晶糸 qual
`;

export const ITEMS = `
花びら膏 0 #ffc8d8 草花+風鈴草 heal,cure
丘いちじくパイ 0 #c07090 丘いちじく+木の実 healPct,atkUp
白墨つぶて 0 #f4f0e8 白墨石+石材 dmg,brk
麦わら人形 0 #e8d070 麦わら+草花 counter,barrier
露しずく弾 0 #a8e8ff 朝露の玉+水 dmg,slow
蜂の巣玉 0 #ffc040 みつ集め蜂+火種 dmg,multi
森のおべんとう 0 #c8e890 水の幸+あかまる実+草花 heal,regen
ぷよぷよ弾 0 #70d8f0 ぷよの芯珠+水 dmg,sleep
てんとう星玉 0 #ff6048 七つ星の甲+火種 dmg,crit
どんぐり鉄砲 0 #c08848 どんぐりの帽子+木材 dmg,pierce
もぐら爪手裏剣 0 #b090d0 もぐらの爪+石材 dmg,multi
大将の号令旗 0 #e0a040 大将の勲章どんぐり+繊維 atkUp,ccGain
ふくろうの目薬 1 #a0c880 ふくろう苔+水 cure,critUp
樹皮の煙幕 1 #4a3a30 黒い樹皮+火種 weaken,dmg
夢見の香炉 1 #a898e8 夢見茸+草花 sleep,weaken
樹液の蜜玉 1 #d89838 樹液溜まり+木の実 regen,heal
蜘蛛網の投げ玉 1 #e8e8f0 蜘蛛の巣糸+虫 slow,push
しずく石の飛礫 1 #a8e0d0 しずく石+石材 dmg,sunder
毒胞子の壺 1 #a0d060 眠り胞子+薬種 poison,sleep
がま喉の笛 1 #88d888 霧の喉袋+繊維 para,push
鬼火ちょうちん 1 #ffa860 迷い火の芯+紙 burn,dmg
年輪の大盾 1 #a87848 年輪の心材+組み板 barrier,defUp
霧主の煙玉 1 #a890e8 主の霧袋+はぜ粉 weaken,poison
砂鉄の嵐筒 2 #687888 湖底の砂鉄+鉱石+火種 dmg,para
綿雲の守り 2 #d8f0d0 浮き草の綿+布 guardS,barrier
水晶貝の鈴 2 #d0ffff 水晶貝+中和剤 sleep,dmg
沈木の護摩 2 #706050 沈み木の芯+薬種 echo,healPct
藻の回復湯 2 #80c8a0 藻の胞子+水+草花 heal,cure
青えびの串焼き 2 #5898e0 青い川えび+火種 atkUp,healPct
大ばさみ投げ 2 #e06848 大ばさみ+合金 dmg,execute
水蛇の毒牙矢 2 #90e8e8 水蛇の牙+繊維 poison,pierce
河童の膏薬 2 #80d8a8 皿の水+薬種 healPct,revive
蜻蛉の風車 2 #a0f0e0 透き翅+紙 haste,dmg
蒼鱗の水鏡 2 #3888d8 湖主の蒼鱗+硝子 counter,barrier
歯車爆弾 3 #a89878 歯車石+はぜ粉+火種 dmg,multi
銀片の手裏剣 3 #d8e0e8 銀の鉱脈片+合金 dmg,crit
硫気の煙管 3 #d0d060 坑内の硫気+火種 poison,weaken
鉱花の回復香 3 #98c0a8 根を張る鉱石草+香料 regen,cure
地泉の滴 3 #70d8d8 地下泉の水+中和剤 healPct,guardS
蛍石の閃光玉 3 #88ffc8 蛍石+硝子 para,weaken
心石の自爆人形 3 #b8a8d8 人形の心石+火種+石材 dmg,brk
火尾の松明 3 #ff7848 火とかげの尾+油 burn,dmg
氷音の呼び子 3 #a8d8ff 氷の超音核+合金 freeze,slow
顎の大錐 3 #d0b060 鉱喰いの顎+合金 pierce,dmg
大角の突貫杭 3 #d89048 岩よろいの大角+木材 brk,dmg
砂薔薇の目くらまし 4 #e89878 砂漠の薔薇石+火種 sunder,sleep
駱駝の水袋 4 #c8a860 駱駝草の繊維+水 heal,ccGain
干し果の行軍食 4 #c86838 干し果実+草花+水の幸 healPct,atkUp
熱砂の火炎壺 4 #ffa858 熱砂の結晶+油 burn,dmg
蜃気楼の分身香 4 #ffd0c0 蜃気楼の花+香り水 counter,echo
古代の土器爆弾 4 #c07050 古代の陶片+爆ぜ塩 dmg,brk
王毒の吹き矢 4 #a8c848 王さそりの毒腺+繊維 poison,execute
花冠の癒し輪 4 #ff88a8 針の花冠+薬種 regen,revive
砂鱗の砂嵐 4 #d8b878 砂くぐりの鱗+布 slow,dmg
陽炎のゆらぎ瓶 4 #ffc890 陽炎の欠片+硝子 haste,critUp
尾針の一刺し 4 #ffb020 砂王の尾針+合金 dmg,bossDmg
七色花火 5 #ffd8f8 七色の硝子片+爆ぜ塩+火種 dmg,weakDmg
音叉の共鳴弾 5 #b8c0e8 音叉の枝+響き核 dmg,para
結晶蔓の拘束具 5 #90e8f8 結晶の蔓+合金 push,slow
硝子蜜の雫 5 #f0d0ff 硝子蜜+薬種 healPct,atkUp
透き葉の秘薬 5 #c8ffe8 透ける葉+霊薬 cure,revive
磨き石の鏡弾 5 #e0e8f0 磨き石+磨き硝子 dmg,pierce
核硝子の光線 5 #88f0ff 番兵の核硝子+鏡の精髄 dmg,crit
大顎の罠 5 #ff58a0 喰い花の大顎+糸束 brk,execute
こだまの叫び瓶 5 #d8c8ff こだまの抜け声+硝子 weaken,sunder
鏡剣の舞 5 #e8f0ff 鏡の剣片+白銀板 multi,dmg
女王の硝子雨 5 #b8ffff 女王の硝子冠+虹焼き石 dmg,freeze
霜花の眠り香 6 #e0f0ff 霜の結晶花+香り水 sleep,freeze
泥炭の火柱 6 #504038 氷下の泥炭+爆ぜ塩 burn,dmg
白樺の護符束 6 #f0ece0 白樺の皮+紙+中和剤 guardS,defUp
吹雪羽の大扇 6 #f8fcff 吹雪の羽+霜織り freeze,dmg
凍り蜜柑の力水 6 #ff9830 凍り蜜柑+水 ccGain,atkUp
鉄塊の落とし槌 6 #8090a0 雪の下の鉄塊+霜鍛え鋼 brk,brokenDmg
銀牙の氷刃弾 6 #d0e8ff 雪狼の銀牙+氷の結晶 dmg,crit
兜割りの氷塊 6 #a8d0f0 万年氷の兜+万年氷 dmg,sunder
霜鱗の吹き粉 6 #d8e0ff 霜の鱗粉+はぜ粉 slow,freeze
琥珀氷の守り玉 6 #c8b068 凍て木の琥珀+琥珀油 barrier,regen
大獣の牙笛 6 #f0f4ff 大獣の長牙+糸束 atkUp,haste
噴煙の目潰し 7 #807070 噴煙の灰+火種 weaken,sunder
熔涙の爆核 7 #ff5828 熔岩の涙+炎の核 dmg,burn
焦げ蔦の鞭 7 #583828 焦げ蔦+灼鉄 multi,drain
赤塩の大筒 7 #e05848 赤い鉱塩+爆ぜ塩+合金 dmg,brk
耐火の救急膏 7 #a8a848 耐火の苔+中和剤 healPct,guardS
湯の花の癒し湯 7 #fff0b0 温泉の湯の花+水+薬種 heal,regen
小鬼の火矢 7 #c84028 小鬼の角+木材 burn,pierce
亀甲の大盾札 7 #783020 溶岩亀の甲+紙 barrier,counter
逆鱗の怒り火 7 #ff3050 子竜の逆鱗+灼熱の精髄 dmg,execute
火竜の吐息瓶 7 #ff2000 火竜の宝玉+硝子 burn,bossDmg
夜空の帳薬 8 #4858b0 夜空の欠片+精髄 sleep,guardS
星雲の抱擁布 8 #b898ff 星雲の綿+布 barrier,healPct
天球の時計爆弾 8 #c8a850 天球の歯車+星の核 dmg,bossDmg
古書の封印頁 8 #e8d0a8 古書の紙片+星写し紙+紙 sunder,weaken
月雫の蘇生酒 8 #fff4d0 月の雫+霊薬 revive,healPct
流星の号砲 8 #ffc860 流星の種+星屑錬り dmg,multi
星鎧の突撃槍 8 #b8a8f8 星鎧の紋章+星鋼 dmg,brokenDmg
風心の嵐呼び 8 #a8ffd8 風の心臓+天の羽衣地 multi,push
月喰いの毒蜜 8 #e898ff 月喰いの蜜+薬種 poison,drain
星核の重力玉 8 #c898ff 番人の星核+核 slow,dmg
星喰いの虚ろ瓶 8 #7050d0 星喰いの胃石+硝子 execute,dmg
`;

export const WEAPONS = `
花咲く枝杖 0 #ffb0c0 風鈴草+木材 spd,upWind
いちじく杖 0 #a06080 丘いちじく+木材 leech,atk
白墨の教鞭 0 #f0ece0 白墨石+こだちの枝 skillUp,critE
蜂針の杖 0 #ffc030 みつ集め蜂+木材 critE,pierceE
爪とぎ杖 0 #a888c8 もぐらの爪+石材 pierceE,brkE
将の指揮杖 0 #d89830 大将の勲章どんぐり+樫の星杖 ccStart,atk
苔むし杖 1 #80a858 ふくろう苔+樫の芯 leech,atk
黒樹の棍 1 #3a2820 黒い樹皮+組み板 brkE,atk
夢見の燭台杖 1 #9888d8 夢見茸+木材 ccHit,upBolt
蜘蛛糸の弓杖 1 #e0e0e8 蜘蛛の巣糸+樫の芯 spd,pierceE
年輪の大杖 1 #987048 年輪の心材+にかわ atk,brkE
鬼火の提灯杖 1 #ff9850 迷い火の芯+蛍の杖 upFire,critE
霧主の呪杖 1 #9880d8 主の霧袋+木材 ccStart,upBolt
砂鉄の重杖 2 #586878 湖底の砂鉄+鉱石 brkE,atk
沈香の霊杖 2 #685848 沈み木の芯+水鳴りの杖 allyUp,skillUp
蛇牙の細剣 2 #80d8d8 水蛇の牙+合金 critE,leech
大ばさみの鉾 2 #d85838 大ばさみ+銛杖 pierceE,atk
蜻蛉羽の刃 2 #90e0d0 透き翅+鉱石 spd,ccHit
蒼鱗の三叉槍 2 #2878c8 湖主の蒼鱗+銛杖 upIce,atk
歯車の打杖 3 #988868 歯車石+合金 ccHit,brkE
銀脈の星杖 3 #c8d0e0 銀の鉱脈片+青鉄の星杖 atk,skillUp
硫火の火槌 3 #c8c848 坑内の硫気+つるはし杖 upFire,brkE
蛍石の灯杖 3 #70f0b8 蛍石+鍛え合金 upBolt,ccStart
心石の巨腕杖 3 #a898c8 人形の心石+石頭の槌杖 atk,brkE
氷音の叉杖 3 #90c8f0 氷の超音核+鍛え合金 upIce,ccHit
大角の戦斧杖 3 #c88038 岩よろいの大角+つるはし杖 atk,pierceE
砂薔薇の細杖 4 #e08868 砂漠の薔薇石+砂金の延べ critE,upWind
陶片の古杖 4 #b86040 古代の陶片+陽炎の杖 skillUp,allyUp
王毒の短剣杖 4 #98b838 王さそりの毒腺+砂刃の杖 leech,critE
花冠の舞杖 4 #ff7898 針の花冠+合金 spd,ccHit
陽炎の曲刀 4 #ffb870 陽炎の欠片+砂刃の杖 critE,upFire
尾針の長槍 4 #e8a010 砂王の尾針+砂金の延べ pierceE,atk
虹片の指揮杖 5 #ffc8f0 七色の硝子片+鈴鳴りの杖 skillUp,upWind
音叉の星杖 5 #a8b0d8 音叉の枝+響き核 ccStart,upBolt
研ぎ澄ましの刃 5 #d8e0e8 磨き石+白銀板 critE,pierceE
番兵の光槍 5 #78e0f0 番兵の核硝子+鏡刃の杖 pierceE,upIce
鏡騎士の大剣 5 #d8e8ff 鏡の剣片+鏡刃の杖 atk,leech
女王の硝子杖 5 #a8f8ff 女王の硝子冠+鈴鳴りの杖 allyUp,skillUp
霜花の指揮棒 6 #d8f0ff 霜の結晶花+霜柱の杖 upIce,ccHit
雪鉄の戦槌 6 #708898 雪の下の鉄塊+霜鍛え鋼 brkE,atk
銀牙の双刃杖 6 #c0d8f8 雪狼の銀牙+霜柱の杖 critE,spd
兜角の氷斧 6 #98c0e8 万年氷の兜+霜鍛え鋼 atk,brkE
大獣の牙杖 6 #e8ecf8 大獣の長牙+霜柱の杖 atk,skillUp
熔涙の焔杖 7 #ff5020 熔岩の涙+竜角の杖 upFire,atk
焦げ蔦の鞭杖 7 #503020 焦げ蔦+灼鉄 leech,spd
小鬼の金棒 7 #b83820 小鬼の角+灼鉄 brkE,atk
逆鱗の竜槍 7 #ff2848 子竜の逆鱗+竜角の杖 pierceE,critE
火竜の宝杖 7 #ff1000 火竜の宝玉+竜角の杖 upFire,skillUp
夜空の魔杖 8 #4050a8 夜空の欠片+暁の星杖 ccStart,upBolt
天球の観測杖 8 #c0a048 天球の歯車+星鋼 critE,ccHit
星鎧の聖剣 8 #a898f0 星鎧の紋章+暁の星杖 atk,pierceE
風心の羽杖 8 #98f8c8 風の心臓+暁の星杖 spd,upWind
月喰いの鎌杖 8 #d888f8 月喰いの蜜+星鋼 leech,atk
番人の星槌 8 #b888f8 番人の星核+星鋼 brkE,skillUp
星喰いの牙杖 8 #6040c0 星喰いの胃石+天頂の星杖 atk,skillUp
`;

export const ARMORS = `
花かざりの上着 0 #ffc0d0 風鈴草+繊維 resWind,hp
麦わら帽子と蓑 0 #e0c860 麦わら+草花 def,resFire
綿毛の胴着 0 #d0b0e8 もぐら毛+繊維 hp,def
てんとう甲の胸当て 0 #f05848 七つ星の甲+石材 def,thorns
露はじきの前掛け 0 #b0e0f0 朝露の玉+繊維 resIce,spd
どんぐりの鎧 0 #b07840 どんぐりの帽子+木材 def,guardUp
樹皮の胴 1 #4a3020 黒い樹皮+糸束 def,hp
蜘蛛絹の羽織 1 #e8e8f0 蜘蛛の巣糸+そよ織り布 spd,noPara
夢見の寝間衣 1 #b0a0e8 夢見茸+布 regenE,noPoison
なめし革の探検服 1 #986838 なめし革+草花 hp,spd
年輪の胸甲 1 #a07850 年輪の心材+革 def,thorns
湯通し苔の外套 1 #78a060 ふくろう苔+布 noPoison,hp
浮き草の水衣 2 #c0f0c0 浮き草の綿+布 resIce,spd
螺鈿の胸飾り鎧 2 #d0f8ff 水晶貝+革 resBolt,def
蟹甲の鎧 2 #d86848 大ばさみ+石材 def,guardUp
河童の蓑 2 #70c898 皿の水+水はじきの蓑 regenE,noPara
蒼鱗の胴鎧 2 #3080c0 湖主の蒼鱗+革 def,resIce
人形の石鎧 3 #9890b8 人形の心石+岩織りの衣 def,hp
銀糸の上衣 3 #d0d8e8 銀の鉱脈片+布 spd,resBolt
火尾革の外套 3 #e87048 火とかげの尾+革 resFire,noBurn
大角の岩鎧 3 #b87038 岩よろいの大角+鎖編みの胴 def,thorns
鉱花の作業服 3 #90b8a0 根を張る鉱石草+布 noPoison,hp
駱駝織りの旅装 4 #c8b070 駱駝草の繊維+布+革 hp,resFire
陶片の小札鎧 4 #b87050 古代の陶片+合金 def,guardUp
砂鱗の軽鎧 4 #d8b878 砂くぐりの鱗+革 spd,def
陽炎の薄衣 4 #ffd0a0 陽炎の欠片+布 resFire,spd
王の墓守装束 4 #e0b030 砂王の尾針+砂よけの長衣 thorns,hp
虹硝子の舞衣 5 #ffd0f8 七色の硝子片+布 resWind,spd
結晶蔓の鎖衣 5 #98e8f0 結晶の蔓+水晶の衣 def,noFreeze
番兵の硝子鎧 5 #80d8e8 番兵の核硝子+合金 def,resBolt
こだまの薄羽織 5 #d0c0f8 こだまの抜け声+布 noPara,hp
女王の硝子礼装 5 #c8f8ff 女王の硝子冠+水晶の衣 regenE,guardUp
吹雪羽の外套 6 #f4f8ff 吹雪の羽+霜の外套 resIce,noFreeze
白樺の胸当て 6 #e8e4d8 白樺の皮+革 def,hp
霜鱗の翅衣 6 #d0d8f8 霜の鱗粉+布 spd,resWind
氷兜の重鎧 6 #a0c8e8 万年氷の兜+合金 def,guardUp
大獣の毛皮鎧 6 #d8dce8 大獣の長牙+雪獣の毛 hp,thorns
耐火苔の法衣 7 #a0a040 耐火の苔+火鼠の綿 noBurn,resFire
亀甲の大鎧 7 #682818 溶岩亀の甲+竜革の鎧 def,thorns
炎翼の戦装束 7 #e85838 炎翼の膜+革 spd,resFire
焦げ蔦の胴締め 7 #503828 焦げ蔦+竜革 hp,guardUp
火竜の鱗鎧 7 #d81810 火竜の宝玉+竜革の鎧 def,resFire
星雲の天衣 8 #b8a0f8 星雲の綿+天の羽衣 regenE,hp
夜空の外套 8 #404890 夜空の欠片+星織りの衣 resBolt,spd
星鎧の胸甲 8 #a898e8 星鎧の紋章+合金+星鋼 def,guardUp
風心の羽衣 8 #b0ffe0 風の心臓+天の羽衣 spd,resWind
番人の隕鉄鎧 8 #9070c0 番人の星核+星鋼 def,thorns
古書の呪紋衣 8 #d8c090 古書の紙片+天の羽衣地 noPara,noPoison
流星の軽装 8 #ffd880 流星の種+布 spd,hp
星喰いの黒衣 8 #302060 星喰いの胃石+天の羽衣 regenE,def
`;

export const CHARMS = `
風鈴の耳飾り 0 #b0e0ff 風鈴草+繊維 spd,walk
いちじくの根付 0 #a86088 丘いちじく+木の実 hp,healUp
白墨の学び札 0 #f0f0e8 白墨石+石材 expUp,critE
麦の穂の腕輪 0 #e8c858 麦わら+木の実 dropUp,hp
蜜蜂のブローチ 0 #ffc838 みつ集め蜂+石材 atk,allyUp
ぷよ珠の首飾り 0 #60d0e8 ぷよの芯珠+糸束 healUp,hp
大将の勲章 0 #d89028 大将の勲章どんぐり+木材 atk,def
ふくろうの片眼鏡 1 #98b870 ふくろう苔+石材 expUp,critE
樹液琥珀の指輪 1 #d09030 樹液溜まり+輝石 hp,healUp
しずく石の首飾り 1 #a0e0d0 しずく石+糸束 spd,ccStart
がま口のお守り 1 #80d080 霧の喉袋+繊維 dropUp,walk
迷い火の耳環 1 #ffa060 迷い火の芯+鉱石 atk,itemUp
霧主の水鏡符 1 #a088e0 主の霧袋+紙 costDown,itemUp
藻玉の数珠 2 #88d0a8 藻の胞子+木の実の数珠 healUp,hp
青えび根付 2 #5090d8 青い川えび+木材 atk,walk
蛇牙の首輪 2 #78d0d0 水蛇の牙+糸束 critE,atk
蜻蛉の髪留め 2 #88d8c8 透き翅+鉱石 spd,walk
河童の水守り 2 #68c090 皿の水+貝合わせ healUp,hp
蒼鱗の護符 2 #2870b8 湖主の蒼鱗+中和剤 def,itemUp
歯車の懐時計 3 #908060 歯車石+歯車の護符 costDown,spd
蛍石の指輪 3 #60e8b0 蛍石+合金 itemUp,ccStart
心石の護り人形 3 #a090c0 人形の心石+布 def,hp
氷音の耳栓飾り 3 #80c0e8 氷の超音核+糸束 spd,critE
鉱喰いの歯飾り 3 #c0a050 鉱喰いの顎+鉱石 atk,dropUp
大角の力帯 3 #b87028 岩よろいの大角+革 atk,hp
薔薇石の指輪 4 #e07858 砂漠の薔薇石+合金 healUp,itemUp
花冠の髪飾り 4 #ff7090 針の花冠+琥珀の耳飾り allyUp,healUp
古代の金印 4 #b05838 古代の陶片+砂金の延べ expUp,dropUp
陽炎の耳飾り 4 #ffb060 陽炎の欠片+琥珀 critE,spd
砂王の冠章 4 #d89800 砂王の尾針+砂金の延べ atk,itemUp
音叉の護り鈴 5 #98a0c8 音叉の枝+鳴子の鈴 ccStart,allyUp
硝子蜜の小瓶飾り 5 #e8c8ff 硝子蜜+磨き硝子 healUp,costDown
磨き玉の眼鏡 5 #d0d8e0 磨き石+写し鏡 critE,itemUp
こだまの首飾り 5 #c0b0f0 こだまの抜け声+合金 allyUp,expUp
大顎の腕輪 5 #f05098 喰い花の大顎+合金 atk,dropUp
女王の額冠 5 #b8f0f8 女王の硝子冠+共鳴の腕輪 itemUp,costDown
霜花の胸飾り 6 #d0e8f8 霜の結晶花+雪華の髪飾り healUp,hp
吹雪羽の耳飾り 6 #e8f0ff 吹雪の羽+合金 spd,walk
凍て琥珀の指輪 6 #b8a058 凍て木の琥珀+合金 atk,def
霜鱗のおしろい守り 6 #c8d0f0 霜の鱗粉+香料 critE,expUp
大獣の牙の首飾り 6 #e0e4f0 大獣の長牙+糸束 atk,hp
熔涙の指輪 7 #ff4818 熔岩の涙+竜眼の首飾り atk,itemUp
湯の花の匂い袋 7 #f0e8a0 温泉の湯の花+布 healUp,hp
小鬼の鈴 7 #b03018 小鬼の角+合金 allyUp,ccStart
炎翼の羽根飾り 7 #e04828 炎翼の膜+風切りの羽根 spd,critE
火竜の眼 7 #d00800 火竜の宝玉+竜眼の首飾り atk,costDown
夜空の星座盤 8 #384890 夜空の欠片+星巡りの環 expUp,dropUp
天球儀の指輪 8 #b89840 天球の歯車+合金 costDown,itemUp
月雫の耳飾り 8 #fff0c8 月の雫+星巡りの環 healUp,hp
流星の願い札 8 #ffd070 流星の種+紙 dropUp,walk
月喰いの蜜飾り 8 #c878e8 月喰いの蜜+合金 healUp,allyUp
番人の紋章 8 #a878e8 番人の星核+星鋼 def,atk
星喰いの環 8 #5030b0 星喰いの胃石+星巡りの環 atk,itemUp
`;

export const TOOLS = `
麦刈りの小鎌 0 sickle #e0c868 麦わら+石材 gn,gq
蜂よけの手斧 0 axe #e8b838 みつ集め蜂+木材 gq,rare
露すくいの網 0 net #b0e8f8 朝露の玉+繊維 rare,gq
苔はがしの鎌 1 sickle #90b070 ふくろう苔+こだちの枝 trait,gn
蜘蛛糸の網 1 net #e8e8f0 蜘蛛の巣糸+木材 gn,rare
心材の大斧 1 axe #a87848 年輪の心材+石材 rare,trait
螺鈿柄の鎌 2 sickle #c8f0f8 水晶貝+合金 rare,gq
砂鉄の鋼斧 3 axe #788898 湖底の砂鉄+合金 gq,gn
歯車じかけの網 3 net #a09070 歯車石+糸束 gn,trait
蛍石の照らし鎌 3 sickle #70e8b0 蛍石+合金 rare,trait
陶片の古鎌 4 sickle #b87050 古代の陶片+合金 rare,gn
駱駝織りの投網 4 net #c8b068 駱駝草の繊維+木材 gq,trait
音叉の響き斧 5 axe #a0a8d0 音叉の枝+合金 trait,rare
銀牙の霜鎌 6 sickle #c8e0f8 雪狼の銀牙+霜鍛え鋼 gq,rare
吹雪羽の網 6 net #f0f8ff 吹雪の羽+霜織り gn,gq
焦げ蔦の剛斧 7 axe #604030 焦げ蔦+灼鉄 gn,rare
星雲の天網 8 net #c0a8f8 星雲の綿+水晶糸の網 rare,trait
天球の大鎌 8 sickle #c8b058 天球の歯車+星鋼 gq,gn
番人の星斧 8 axe #a880e0 番人の星核+星鋼 rare,trait
`;

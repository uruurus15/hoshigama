// recipes.js — レシピ。環は '必須は* 分類.効果' で並べ、属性・必要値・段の値は章から決める
import { applyGear } from './gear.js';
import { MATERIALS, CATS } from './materials.js';
import { EFFECTS } from './effects.js';
import { MIDS, ITEMS, WEAPONS, ARMORS, CHARMS, TOOLS } from './extra_recipes.js';
import './enemies.js';
import { addGrants } from './grants.js';

export const RECIPES = {};
export const MISSING = [];
/** 章ごとに覚えられるようになる。need = 物語の品に要る品質 */
export const KEY_NEED = [70, 140, 220, 300, 390, 470, 550, 680, 820];

// ---- 中間素材: 行 = 'id 名 章 個数 分類 属性 形 色 | 環…' ----
const EL = { f: 'fire', i: 'ice', b: 'bolt', w: 'wind' };
const mids = `
neutral 中和しずく 0 3 neutral+water i2w1 bottle #9fe3d6 | *water.qual *plant.qual water.uses plant.qual water.make
paper 草すき紙 0 3 paper w2 cloth #f8f0d8 | *plant.qual *water.qual fiber.slot wood.qual plant.make
lumber 組み板 0 2 lumber+wood w2b1 log #d0a070 | *wood.qual *stone.qual wood.uses nut.slot wood.make
brick 焼き石 0 3 brick+stone b2f1 rock #c87860 | *stone.qual *water.qual powder.qual stone.slot stone.make
oil 木の実油 0 3 oil f2 bottle #f0c050 | *nut.qual *plant.qual nut.uses fish.slot nut.make
cordage より糸 0 3 cord+fiber w3 thread #e8d8b0 | *fiber.qual *water.qual fiber.uses bug.slot fiber.make
medicine 煎じ薬種 0 3 medic i2w1 jar #b8e890 | *medic.qual *water.qual plant.uses nut.slot medic.make
blackpowder はぜ粉 0 3 powder f3 jar #605060 | *powder.qual *nut.qual powder.uses stone.slot powder.make
cloth そよ織り布 1 2 cloth+fiber w3 cloth #f1e2b8 | *fiber.qual *water.qual plant.slot cord.qual fiber.make neutral.uses
leather なめし革 1 2 leather w2f2 cloth #b07848 | *part.qual *oil.qual neutral.uses medic.slot part.make
perfume 香り水 1 2 spice+water i2w2 bottle #ffc8e8 | *medic.qual *neutral.qual plant.uses water.slot plant.make
glue にかわ 1 3 oil+neutral i2f1 jar #d8c890 | *part.qual *water.qual wood.uses bug.slot part.make
essence1 若葉の精髄 1 1 essence w4 orb #90e890 | *neutral.qual *plant.qual medic.slot bug.uses spice.qual
glass 水硝子 2 3 glass i3b1 crystal #c8f0ff | *stone.qual *water.qual gem.slot powder.uses stone.make
pickle 魚醤 2 2 spice i3 jar #a86840 | *fish.qual *neutral.qual medic.uses plant.slot fish.make
twine 水蜘蛛の糸 2 2 cord+fiber w3i2 thread #d0f0f0 | *cord.qual *bug.qual glue.uses water.slot cord.make
pearlpowder 真珠粉 2 2 powder+gem i3b2 jar #f0f0ff | *gem.qual *powder.qual neutral.uses shell.slot gem.make
ingot 鍛え合金 3 2 ingot+ore b3f2 ingot #b9c6d6 | *ore.qual *powder.qual neutral.uses ore.qual stone.slot ore.make
steelcloth 鉄糸の織物 3 2 cloth+fiber w3b3 cloth #b8c0d8 | *cord.qual *ingot.qual fiber.uses oil.slot cloth.make
core1 岩の核 3 1 core+stone b5 orb #a0a0c8 | *part.qual *brick.qual ingot.slot gem.uses neutral.qual
lens 磨き硝子 3 2 glass+gem i4b2 orb #e0ffff | *glass.qual *gem.qual neutral.uses oil.slot glass.make
amberoil 琥珀油 4 2 oil f4w2 bottle #ffb840 | *oil.qual *gem.qual spice.uses part.slot oil.make
goldingot 砂金の延べ 4 2 ingot b4f3 ingot #ffd850 | *ore.qual *ingot.qual powder.uses amberoil.slot ore.make
drybalm 乾き薬種 4 3 medic f3w3 jar #e0c080 | *medic.qual *spice.qual oil.uses part.slot medic.make
firesalt 爆ぜ塩 4 3 powder f5b1 jar #ff8850 | *powder.qual *nut.qual blackpowder.uses bug.slot powder.make
crystalthread 水晶糸 5 2 cord+fiber i4w4 thread #d8d0ff | *cord.qual *glass.qual gem.uses bug.slot cord.make
mithrilplate 白銀板 5 2 ingot+ore b5i3 ingot #e8f0ff | *ore.qual *ingot.qual lens.uses core.slot ingot.make
resonator 響き核 5 1 core b4w4 orb #c8a8ff | *gem.qual *part.qual lens.slot wood.uses core.qual
essence2 鏡の精髄 5 1 essence i5w4 orb #c0e8ff | *essence.qual *water.qual glass.slot spice.uses core.qual
frostcloth 霜織り 6 2 cloth+fiber i5w4 cloth #e0f0ff | *cloth.qual *fiber.qual crystalthread.uses leather.slot cloth.make
icecore 氷の核 6 1 core+gem i6 crystal #80c8ff | *gem.qual *part.qual water.slot resonator.uses core.qual
warmoil ぬくもり油 6 3 oil f4i3 bottle #ff9878 | *oil.qual *nut.qual amberoil.uses medic.slot oil.make
snowsteel 霜鍛え鋼 6 2 ingot i5b4 ingot #a8c0f0 | *ore.qual *ingot.qual powder.uses core.slot ore.make
drakeleather 竜革 7 2 leather f5w4 cloth #c85040 | *part.qual *oil.qual spice.uses essence.slot part.make
hellingot 灼鉄 7 2 ingot f6b5 ingot #ff7048 | *ore.qual *ingot.qual powder.uses core.slot ingot.make
firecore 炎の核 7 1 core f7 orb #ff5020 | *gem.qual *part.qual powder.slot icecore.uses core.qual
essence3 灼熱の精髄 7 1 essence f6b5 orb #ffa060 | *essence.qual *medic.qual core.slot firecore.uses spice.qual
stardust 星屑錬り 8 2 powder+gem b6f4 jar #fff0a0 | *gem.qual *powder.qual essence.uses core.slot gem.make
skycloth 天の羽衣地 8 2 cloth+fiber w7i4 cloth #e0f8ff | *fiber.qual *cloth.qual drakeleather.uses essence.slot cloth.make
starsteel 星鋼 8 2 ingot b7f5 ingot #e8c8ff | *ore.qual *ingot.qual stardust.uses core.slot ingot.make
starcore 星の核 8 1 core b7w6 orb #fff4c0 | *core.qual *essence.qual stardust.slot gem.uses core.qual
essence4 暁の精髄 8 1 essence w7i6 orb #ffd8f8 | *essence.qual *core.qual stardust.slot medic.uses essence.qual
pineball 松やに玉 0 3 oil+glue w1f2 orb #e0a840 | *wood.qual *nut.qual wood.uses bug.slot oil.make
dyewater 草の染め水 1 3 neutral+spice w2i2 bottle #80c870 | *plant.qual *water.qual medic.uses fiber.slot neutral.make
bonemeal 貝の粉 1 3 powder i2b2 jar #e8e4d8 | *stone.qual *fish.qual stone.uses nut.slot powder.make
silkfloss 絹わた 2 3 fiber w4 thread #fff0e0 | *fiber.qual *bug.qual plant.uses water.slot fiber.make
charcoal かため炭 2 3 powder+stone f3b2 rock #484050 | *wood.qual *stone.qual oil.uses nut.slot powder.make
copperwire 銅の針金 3 3 ingot b3w2 thread #e09060 | *ore.qual *oil.qual powder.uses cord.slot ingot.make
tonicbase 滋養の素 3 3 medic i3f3 bottle #a8e070 | *medic.qual *fish.qual spice.uses bug.slot medic.make
starpaper 星写し紙 4 3 paper w4i3 cloth #e8e8ff | *paper.qual *glue.qual essence.uses gem.slot paper.make
hardwood 鉄木の板 4 2 lumber+wood w3b4 log #905c40 | *wood.qual *ingot.qual oil.uses glue.slot lumber.make
moonsalt 月の塩 5 3 spice+powder i5f3 jar #f0f8ff | *powder.qual *spice.qual pickle.uses essence.slot spice.make
rainbowbrick 虹焼き石 6 2 brick+stone b5f4 rock #d890c0 | *brick.qual *gem.qual oil.uses core.slot brick.make
spiritoil 霊木の油 7 3 oil f5w5 bottle #c8ff90 | *oil.qual *essence.qual amberoil.uses core.slot oil.make
dawnglass 暁の硝子 8 2 glass i7b5 crystal #ffd0f0 | *glass.qual *core.qual essence.uses stardust.slot glass.make
`;

// ---- 戦闘の道具: 'id 名 章 CC 対象 属性 形 色 | 環…' ----
const items = `
salve ひだまり軟膏 0 3 ally - jar #ffd28a | *plant.heal *water.heal nut.qual neutral.regen medic.healPct fish.qual
bomb ぱちぱち爆弾 0 4 all f bomb #ff7a4a | *powder.dmg *nut.dmg stone.brk wood.qual oil.burn
stoneshot つぶて袋 0 3 one b rock #c0b8a8 | *stone.dmg *fiber.dmg cord.multi brick.brk plant.qual
mintdrop はっか飴 0 2 ally - orb #a8f0d0 | *medic.cure *water.heal nut.qual neutral.guardS medic.ccGain
pinwheel 風車玉 0 3 all w fan #90e0a0 | *paper.dmg *wood.dmg plant.push cord.haste nut.qual
dewbomb つゆ玉 0 3 one i orb #90d8f8 | *water.dmg *part.dmg neutral.slow plant.qual water.weakDmg
frost こおり玉 1 4 one i orb #7fd3ff | *water.dmg *neutral.dmg medic.slow fish.qual neutral.freeze
gale つむじ扇 1 4 all w fan #67d68a | *fiber.dmg *wood.dmg plant.haste cloth.qual paper.push
sporebag 胞子袋 1 4 all - jar #c890d8 | *medic.poison *fiber.dmg spice.weaken neutral.qual part.sleep
herbtea 薬草茶 1 3 ally - bottle #c8e890 | *medic.heal *water.regen spice.ccGain nut.qual medic.cure
glowbug 蛍火かご 1 4 all b lamp #ffe870 | *bug.dmg *cord.para paper.crit glue.qual bug.multi
warcry 勇み香 1 3 ally - jar #ff9878 | *spice.atkUp *nut.ccGain oil.critUp medic.qual spice.haste
zap いなずま筒 2 5 one b tube #f2cf3f | *ore.dmg *bug.brk glass.pierce neutral.qual stone.uses powder.para
bubble 泡の盾 2 3 ally - orb #b0e8ff | *glass.barrier *water.barrier fish.defUp pearlpowder.qual neutral.guardS
tidebomb 潮鳴り壺 2 5 all i jar #60a8e0 | *water.dmg *glass.dmg fish.weakDmg claystone.slow shell.brk
hook 銛撃ち 2 4 one w sickle #a0c8c0 | *driftwood.dmg *twine.pierce fish.execute part.brokenDmg reed.qual
leechjar 吸い蛭の壺 2 4 one - jar #986080 | *part.dmg *medic.drain fish.poison pickle.qual bug.drain
pearlcure 真珠の雫 2 4 ally - drop #f0e8ff | *gem.healPct *medic.cure pearlpowder.heal neutral.qual water.regen
flare 坑道花火 3 5 all f bomb #ffb050 | *powder.dmg *ingot.dmg oil.burn lens.crit brick.brk
drill 穿ち錐 3 5 one b key #c0c8e0 | *ingot.dmg *core.pierce ore.brk oil.qual ingot.bossDmg
ironward 鉄壁の札 3 4 ally - charm #b0b8d0 | *brick.defUp *ingot.barrier paper.guardS cloth.counter core.qual
magnet 磁石独楽 3 4 all b orb #a8a0e0 | *ore.dmg *core.para copper.push lens.sunder golemshard.qual
smoke 黒煙玉 3 3 all - bomb #605868 | *coal.weaken *powder.dmg paper.sleep spice.poison cavemoss.qual
tonic 星しずくの秘薬 3 6 ally - bottle #ff9ecb | *neutral.heal *medic.heal fish.regen water.qual gem.cure essence.revive
sandstorm 砂嵐の瓶 4 5 all w bottle #e8c888 | *sandglass.dmg *fiber.dmg amberoil.sunder spice.multi wormhide.weaken
chili 激辛爆弾 4 5 all f bomb #e83820 | *firesalt.dmg *nut.burn spice.weaken oil.qual powder.execute
scorpionneedle 毒針筒 4 4 one - tube #a8c040 | *scorpion.poison *ingot.dmg drybalm.sunder glue.qual part.pierce
sunmirror 陽鏡 4 5 one f charm #ffd060 | *lens.dmg *goldingot.dmg gem.brokenDmg oil.crit amber.ccGain
nectar 砂漠の甘露 4 4 ally - drop #80f0c0 | *oasis.healPct *drybalm.regen nut.ccGain neutral.qual spice.revive
chimebomb 鳴鐘玉 5 6 all b orb #d0b8ff | *chimestone.dmg *resonator.para crystalthread.multi glass.brk core.echo
prismshot 虹光筒 5 6 one i tube #e0d0ff | *prism.dmg *lens.crit mithrilplate.pierce gem.weakDmg essence.bossDmg
mirrorveil 鏡の衣 5 4 ally - cloth #e0f0ff | *mirrorwater.counter *crystalthread.barrier glass.guardS essence.defUp paper.qual
lullaby 子守の鈴 5 5 all w charm #c8f0d0 | *echowood.sleep *resonator.weaken honeydew.drain spice.qual bug.dmg
wraithfire 影火 5 6 all f lamp #9070c0 | *wraithash.burn *powder.dmg spice.poison essence.echo core.dmg
elixir 霊薬 5 7 ally - bottle #ffd0f0 | *essence.healPct *medic.cure honeydew.atkUp gem.revive neutral.qual
avalanche 雪崩筒 6 6 all i tube #c0e8ff | *permafrost.dmg *snowsteel.brk icecore.freeze warmoil.qual whiteore.push
icelance 氷槍 6 6 one i staff #90d0f8 | *icecore.dmg *snowsteel.pierce frostpine.brokenDmg glaciersalt.crit core.execute
warmstone 懐炉石 6 4 ally - rock #ff9060 | *warmoil.regen *brick.guardS iceherb.cure winterberry.atkUp core.barrier
blizzard 吹雪の箱 6 7 all w jar #d8f0ff | *frostcloth.dmg *icecore.slow snowmoth.multi core.freeze essence.sunder
snowwine 雪見酒 6 4 ally - bottle #f0d8ff | *winterberry.ccGain *iceherb.heal warmoil.haste essence.critUp spice.echo
meltbomb 灼熱弾 7 7 all f bomb #ff6030 | *firecore.dmg *hellingot.brk sulfur.burn essence.weakDmg drakehorn.bossDmg
dragonfang 竜牙杭 7 7 one w key #e8d8a8 | *drakehorn.dmg *hellingot.pierce obsidian.execute core.brokenDmg essence.drain
phoenix 火の鳥の羽箒 7 7 ally - feather #ff8040 | *firecore.healPct *essence.revive drakeleather.barrier firebloom.regen spice.atkUp
quake 地鳴り槌 7 6 all b axe #b08060 | *hellingot.dmg *core.brk obsidian.sunder magmaore.para powder.multi
nova 星くず大花火 8 8 all f bomb #ffd25a | *powder.dmg *gem.dmg ingot.brk neutral.qual stardust.multi starcore.bossDmg
broomstar 箒星 8 8 one b feather #c0c0ff | *starsteel.dmg *starcore.pierce stardust.crit essence.execute comet.brokenDmg
galaxy 銀河瓶 8 9 all w bottle #a890f0 | *starcore.dmg *essence.echo skycloth.sleep voidshell.freeze stardust.burn
aurora 極光の帳 8 7 ally - cloth #a0ffe0 | *skycloth.barrier *essence.guardS starcore.defUp moonbloom.healPct stardust.counter
ambrosia 天の甘露 8 9 ally - drop #fff0c0 | *essence.healPct *starcore.revive medic.cure sunseed.ccGain stardust.atkUp
`;

// ---- 装備と採取道具: 'id 名 章 形 色 | 環…' ----
const weapons = `
staff1 樫の星杖 0 #c9955a | *wood.atk *stone.atk fiber.spd neutral.qual nut.slot oil.ccStart
rakestaff 草取りの杖 0 #90b060 | *wood.atk *plant.leech cord.spd medic.qual part.slot
staff1b 石頭の槌杖 1 #a89888 | *brick.atk *lumber.brkE part.critE glue.qual stone.slot
glowstaff 蛍の杖 1 #e8e070 | *lumber.atk *bug.ccHit paper.spd essence.upBolt neutral.qual
staff_water 水鳴りの杖 2 #70c0e8 | *driftwood.atk *glass.skillUp fish.upIce twine.spd neutral.qual
harpoon 銛杖 2 #a0b8c8 | *reed.atk *pearlpowder.pierceE shell.critE pickle.qual cord.slot
staff2 青鉄の星杖 3 #7fa8d8 | *ingot.atk *wood.atk gem.spd powder.critE neutral.slot water.qual
pickstaff つるはし杖 3 #b0a090 | *ingot.atk *core.brkE golemshard.pierceE oil.qual ore.slot
sunstaff 陽炎の杖 4 #ffb040 | *goldingot.atk *amberoil.upFire spice.ccStart gem.critE neutral.qual
sandblade 砂刃の杖 4 #e0c080 | *goldingot.atk *wormhide.leech scorpion.critE drybalm.qual part.slot
chimestaff 鈴鳴りの杖 5 #c8b0f8 | *mithrilplate.atk *resonator.allyUp crystalthread.spd prism.skillUp essence.qual
mirrorblade 鏡刃の杖 5 #d8e8ff | *mithrilplate.atk *lens.pierceE mirrorwater.upIce prism.critE core.slot
froststaff 霜柱の杖 6 #a0d0f8 | *snowsteel.atk *icecore.upIce frostpine.brkE winterberry.leech essence.qual
drakestaff 竜角の杖 7 #e8b060 | *hellingot.atk *drakehorn.skillUp firecore.upFire core.critE essence.ccHit
staff3 暁の星杖 8 #ffd25a | *starsteel.atk *ingot.atk gem.atk skycloth.spd neutral.slot starcore.qual
staff4 天頂の星杖 8 #fff0c0 | *starcore.atk *starsteel.skillUp essence.pierceE stardust.critE comet.ccHit core.qual
`;
const armors = `
apron 作業まえかけ 0 #c8b890 | *fiber.def *plant.hp paper.qual water.slot cord.resWind
coat1 そよかぜ外套 1 #9fd1b0 | *cloth.def *fiber.hp plant.spd neutral.qual bug.slot paper.resWind
leathercoat 革の胴着 1 #b88860 | *leather.def *cord.hp medic.noPoison oil.guardUp part.slot
raincoat 水はじきの蓑 2 #80b8c8 | *reed.def *glue.hp twine.resIce fish.noPara shell.thorns
coat2 岩織りの衣 3 #b9a7d8 | *cloth.def *rockwool.hp ingot.def gem.resFire neutral.slot water.qual
chainmail 鎖編みの胴 3 #a0a8b8 | *steelcloth.def *ingot.hp core.thorns lizardskin.resFire oil.qual
dunerobe 砂よけの長衣 4 #e8d098 | *sunsilk.def *leather.hp cactus.thorns drybalm.noBurn amber.resBolt
crystalrobe 水晶の衣 5 #d0c8ff | *crystalthread.def *mithrilplate.hp prism.resBolt essence.regenE mirrorwater.noFreeze
frostmantle 霜の外套 6 #c8e8ff | *frostcloth.def *beastfur.hp warmoil.noFreeze icecore.resIce essence.guardUp
drakemail 竜革の鎧 7 #c86050 | *drakeleather.def *hellingot.hp firecore.resFire obsidian.thorns essence.noBurn
coat3 星織りの衣 8 #8fa8ff | *skyfeather.def *cloth.hp plant.hp gem.resBolt neutral.slot water.qual
coat4 天の羽衣 8 #d8f0ff | *skycloth.def *starsteel.hp starcore.regenE essence.guardUp voidshell.resWind stardust.noPara
`;
const charms = `
charm きらめき守り 0 #ffd25a | *stone.atk *fiber.def fish.hp nut.qual bug.slot part.atk
beads 木の実の数珠 0 #c87850 | *nut.hp *cord.expUp medic.healUp wood.qual bug.dropUp
bellcharm 鳴子の鈴 1 #e8c860 | *lumber.spd *cord.ccStart bug.critE part.allyUp glue.qual
feathercharm 風切りの羽根 1 #a8e0c0 | *part.spd *paper.walk perfume.upWind cloth.qual plant.noPoison
shellcharm 貝合わせ 2 #f0c8d0 | *shell.def *pearlpowder.healUp fish.resIce perfume.regenE pearl.dropUp
gearcharm 歯車の護符 3 #b0b0c8 | *ingot.atk *core.costDown lens.itemUp oil.brkE copper.upBolt
suncharm 琥珀の耳飾り 4 #ffb840 | *amber.atk *goldingot.itemUp spice.upFire sunsilk.critE drybalm.noBurn
mirrorcharm 写し鏡 5 #e0e8ff | *lens.spd *mirrorwater.costDown prism.ccStart essence.itemUp glass.guardUp
resocharm 共鳴の腕輪 5 #c0a0f0 | *resonator.atk *mithrilplate.ccHit crystalthread.allyUp echowood.expUp gem.slot
snowcharm 雪華の髪飾り 6 #e8f8ff | *icecore.def *snowsteel.hp glaciersalt.upIce snowcotton.walk iceherb.healUp
dragoncharm 竜眼の首飾り 7 #ff7050 | *drakehorn.atk *ruby.itemUp firecore.upFire essence.leech asbestos.noBurn
starcharm 星巡りの環 8 #fff0a0 | *starcore.atk *essence.def stardust.itemUp skycloth.costDown comet.dropUp meteor.expUp
`;
const tools = `
sickle 草刈り鎌 0 sickle #c8d4de | *stone.gq *wood.gq fiber.gn nut.rare plant.trait
axe 手斧 0 axe #d8a46a | *ore.gq *wood.gq stone.gn oil.rare nut.trait
net すくい網 0 net #8fd6b8 | *fiber.gq *wood.gq plant.gn bug.rare water.trait
sickle2 鋼の鎌 3 sickle #b0c0e0 | *ingot.gq *lumber.gq cord.gn core.rare medic.trait
axe2 鋼の斧 3 axe #a0b0d8 | *ingot.gq *wood.gq ore.gn gem.rare oil.trait
net2 水晶糸の網 5 net #d0c8ff | *crystalthread.gq *wood.gq cord.gn prism.rare bug.trait
sickle3 星刈りの鎌 8 sickle #ffe890 | *starsteel.gq *dawnwood.gq stardust.gn essence.rare starcore.trait
axe3 星割りの斧 8 axe #ffc870 | *starsteel.gq *meteor.gq stardust.gn starcore.rare essence.trait
net3 天の投網 8 net #c0f8ff | *skycloth.gq *dawnwood.gq stardust.gn essence.rare starcore.trait
`;
// ---- 物語の品(章の順) ----
const keys = `
plank 橋の継ぎ板 0 log #c98f57 | *wood.qual *stone.qual neutral.qual plant.qual cord.qual
lantern 霧払いの灯 1 lamp #ffe08a | *bug.qual *paper.qual neutral.qual powder.qual cloth.qual
raft 水走りの舟板 2 log #70b8d8 | *lumber.qual *glue.qual twine.qual neutral.qual pearl.qual
boots 熱よけの靴 3 boot #e0704a | *cloth.qual *ingot.qual *emberstone.qual neutral.qual leather.qual
veil 日よけの天幕 4 cloth #f0d890 | *sunsilk.qual *amberoil.qual neutral.qual cloth.qual goldingot.qual
bell 開き鐘 5 charm #c8b8ff | *resonator.qual *mithrilplate.qual essence.qual neutral.qual crystalthread.qual
ember 消えない熾火 6 lamp #ff8858 | *warmoil.qual *snowsteel.qual *icefish.qual neutral.qual essence.qual
charmfire 火渡りの護符 7 charm #ff5838 | *drakeleather.qual *firecore.qual essence.qual hellingot.qual neutral.qual
starkey 星の鍵 8 key #ffe78a | *starsteel.qual *starcore.qual essence.qual stardust.qual neutral.qual plant.qual
`;

const POS = [[0, 0], [1, 0], [0, 1], [1, -1], [-1, 1], [-1, 0], [0, -1], [2, -1]];
const PARENT = [null, null, 0, 1, 0, 0, 0, 1];
const rows = t => t.trim().split('\n').map(l => { const [head, rings] = l.split('|'); return [head.trim().split(/\s+/), rings.trim().split(/\s+/)]; });
const parseE = s => { const e = {}; for (const m of s.matchAll(/([fibw])(\d)/g)) e[EL[m[1]]] = +m[2]; return e; };

/** その章までに手に入る品のうち、環に合うもの */
function candidates(need, tier) {
  if (MATERIALS[need]) return [MATERIALS[need]];
  const own = !CATS[need] && RECIPES[need]; if (own) return [own]; // 分類名と同じ id の中間素材は、分類として扱う
  // 周回限定・隠し採取ポイントの素材は、分類の候補には入れない(1周目の環のしきい値が変わらないように)
  return [...Object.values(MATERIALS), ...Object.values(RECIPES).filter(r => r.kind === 'material')].filter(x => x.cats.includes(need) && x.tier <= tier && x.source !== 'cycle' && x.source !== 'hidden' && x.source !== 'secret');
}
function buildRings(id, tier, list) {
  return list.map((text, i) => {
    const ess = text[0] === '*', [need, k] = text.replace('*', '').split('.');
    const cand = candidates(need, tier);
    if (!cand.length) { MISSING.push(`${id}:${need}@${tier}`); cand.push({ e: { fire: 1 } }); }
    // 属性 = 候補がいちばん多く持つもの(環ごとに散らす)
    const sum = {}; for (const c of cand) for (const [el, v] of Object.entries(c.e)) sum[el] = (sum[el] || 0) + v;
    const order = Object.keys(sum).sort((a, b) => sum[b] - sum[a]);
    const elem = order[i % 3 === 2 && order.length > 1 ? 1 : 0];
    const pts = cand.map(c => c.e[elem] || 0).filter(v => v).sort((a, b) => b - a);
    const unit = Math.max(1, pts[Math.floor(pts.length / 3)] || 1);
    const th = ess ? [unit, unit * 2, unit * 3] : [unit, unit * 2];
    const f = EFFECTS[k]; if (!f) throw new Error(`${id}: 効果 ${k} がない`);
    const vals = (ess ? f.base : f.base.slice(1)).map(v => Math.round(v * (1 + f.g * tier)));
    const r = { x: POS[i][0], y: POS[i][1], need, elem, th, k, v: vals, ess };
    if (i >= 2) r.link = [PARENT[i], unit];
    return r;
  });
}
function add(id, def, ringList) {
  RECIPES[id] = { out: id, ...def, rings: buildRings(id, def.tier, ringList) };
}
for (const [[id, name, tier, make, cats, e, icon, color], rings] of rows(mids))
  add(id, { name, kind: 'material', tier: +tier, make: +make, cats: cats.split('+'), e: parseE(e), icon, color, uses: 4 + Math.floor(+tier / 3), desc: `ほかの調合に入れる中間素材。一度に${make}個できる。` }, rings);
const USE_DESC = { one: '敵ひとりに使う。', all: '敵全体に使う。', ally: '自分に使う。' };
for (const [[id, name, tier, cost, target, el, icon, color], rings] of rows(items))
  add(id, { name, kind: 'item', tier: +tier, cost: +cost, target, elem: EL[el], icon, color, uses: 4 + Math.floor(+tier / 2), desc: USE_DESC[target] }, rings);
for (const [[id, name, tier, color], rings] of rows(weapons)) add(id, { name, kind: 'weapon', tier: +tier, icon: 'staff', color, uses: 5 + Math.floor(+tier / 3), desc: 'ユノの杖。攻撃の要。' }, rings);
for (const [[id, name, tier, color], rings] of rows(armors)) add(id, { name, kind: 'armor', tier: +tier, icon: 'coat', color, uses: 5 + Math.floor(+tier / 3), desc: '身を守る服。' }, rings);
for (const [[id, name, tier, color], rings] of rows(charms)) add(id, { name, kind: 'charm', tier: +tier, icon: 'charm', color, uses: 5 + Math.floor(+tier / 3), desc: '身につける飾り。' }, rings);
for (const [[id, name, tier, icon, color], rings] of rows(tools)) add(id, { name, kind: 'tool', tool: icon, tier: +tier, icon, color, uses: 4 + Math.floor(+tier / 2), desc: '採取道具。同じ種類は一つだけ持てる。' }, rings);
/** 鍵の品が何をするか。関門の絵と開き方は、この説明のとおりにする(field.js / gateart.js) */
const KEY_USE = {
  plank: '落ちた橋に架ける板。', lantern: '掲げると濃い霧が晴れる灯。', raft: '乗れば、急流でない水辺はどこでも渡れる板。', boots: '履けば、どこの溶岩の上も歩ける靴。', veil: 'かざすと砂嵐の中を歩ける天幕。',
  bell: '鳴らすと音の封じが解ける鐘。', ember: '厚い氷を融かす、消えない火。', charmfire: '身につけると火の中をくぐれる護符。', starkey: '星の塔の扉を開ける鍵。',
};
for (const [[id, name, tier, icon, color], rings] of rows(keys)) add(id, { name, kind: 'key', tier: +tier, need: KEY_NEED[+tier], icon, color, uses: 5 + Math.floor(+tier / 2), desc: `${KEY_USE[id]}品質${KEY_NEED[+tier]}以上が要る。` }, rings);

// ---- 追加のレシピ(指定素材つき) ----
const hashOf = s => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
const catId = Object.fromEntries(Object.entries(CATS).map(([k, v]) => [v, k]));
const nameIds = Object.fromEntries([...Object.entries(MATERIALS), ...Object.entries(RECIPES)].map(([k, x]) => [x.name, k]));
const POOL = {
  material: ['uses', 'slot', 'make', 'qual'], item: ['dmg', 'brk', 'crit', 'pierce', 'qual', 'slot'], ally: ['heal', 'regen', 'barrier', 'ccGain', 'qual', 'slot'],
  weapon: ['atk', 'critE', 'pierceE', 'brkE', 'ccHit', 'spd', 'skillUp', 'qual'], armor: ['def', 'hp', 'guardUp', 'resFire', 'resIce', 'resBolt', 'resWind', 'qual'],
  charm: ['atk', 'def', 'hp', 'spd', 'expUp', 'dropUp', 'itemUp', 'qual'], tool: ['gq', 'gn', 'rare', 'trait'],
};
const ALLY = new Set(['heal', 'healPct', 'regen', 'cure', 'guardS', 'barrier', 'atkUp', 'defUp', 'haste', 'critUp', 'ccGain', 'revive', 'echo', 'counter']);
const FILL = ['neutral', 'water', 'plant', 'nut', 'wood', 'stone', 'fiber', 'bug', 'fish', 'part', 'powder', 'ore', 'gem', 'oil', 'medic', 'spice'];
const MID_CATS = ['ingot', 'cloth', 'leather', 'lumber', 'brick', 'glass', 'cord'];
function extra(kind, name, tier, slotText, effects, icon, color, more) {
  const id = `x_${kind[0]}${hashOf(name).toString(36)}`;
  if (RECIPES[id] || nameIds[name]) throw new Error('名前が重なる: ' + name);
  const tokens = slotText.split('+'), named = [];
  const needs = tokens.map(t => catId[t] || nameIds[t] || (() => { throw new Error(`${name}: 素材「${t}」がない`); })());
  needs.forEach((n, i) => { if (!catId[tokens[i]]) named.push(n); });
  for (const n of needs) { const x = MATERIALS[n] || RECIPES[n]; if (x) tier = Math.max(tier, x.tier); }
  const h = hashOf(name), pool = POOL[kind === 'item' && ALLY.has(effects[0]) ? 'ally' : kind];
  const eff = kind === 'material' ? ['qual', 'qual', ...effects] : [...effects];
  // 杖には攻撃、服には防御が必ずつく(要の環)
  const base = { weapon: 'atk', armor: 'def' }[kind];
  if (base) { const i = eff.indexOf(base); if (i < 0) eff.splice(1, 0, base); else if (i > 1) eff.splice(1, 0, ...eff.splice(i, 1)); }
  const total = Math.min(6, 4 + (tier >= 4 ? 1 : 0));
  for (let i = 0; eff.length < total; i++) { const k = pool[(h + i * 5) % pool.length]; if (!eff.includes(k) || i > 20) eff.push(k); else if (i > 8) eff.push('qual'); }
  const fill = FILL.filter(c => !needs.includes(c) && candidates(c, tier).some(x => Object.keys(x.e || {}).length));
  while (needs.length < total) needs.push(fill[(h + needs.length * 7) % fill.length]);
  // 装備には、中間素材(素材効果を持つ)の入る環を一つは用意する
  if (['weapon', 'armor', 'charm', 'tool'].includes(kind) && !needs.some(n => MID_CATS.includes(n) || RECIPES[n]?.kind === 'material')) {
    const mids = MID_CATS.filter(c => candidates(c, tier).some(x => Object.keys(x.e || {}).length));
    if (mids.length) needs[needs.length - 1] = mids[h % mids.length];
  }
  const list = needs.map((n, i) => `${i < 2 ? '*' : ''}${n}.${eff[i]}`);
  const spark = named[0] || null;
  // 指定素材に使う品は、属性を持たないと環が進まない
  add(id, { name, kind, tier, icon, color, spark, ...more(tier, h, needs) }, list);
  const r = RECIPES[id];
  if (!r.e) r.e = { [r.rings[0].elem]: 2, ...(r.rings[1] && r.rings[1].elem !== r.rings[0].elem ? { [r.rings[1].elem]: 1 } : {}) };
  nameIds[name] = id;
}
// 指定素材になる元の道具や杖にも属性を持たせる
for (const r of Object.values(RECIPES)) if (!r.e) r.e = { [r.rings[0].elem]: 2, ...(r.rings[1] && r.rings[1].elem !== r.rings[0].elem ? { [r.rings[1].elem]: 1 } : {}) };
const exRows = t => t.trim().split('\n').map(l => l.trim().split(/\s+/));
const CAT_ICON = { water: 'drop', neutral: 'bottle', oil: 'bottle', medic: 'jar', spice: 'jar', powder: 'jar', cloth: 'cloth', leather: 'cloth', paper: 'cloth', cord: 'thread', ingot: 'ingot', ore: 'ingot', lumber: 'log', wood: 'log', brick: 'rock', glass: 'crystal', gem: 'crystal', core: 'orb', essence: 'orb', glue: 'jar' };
const pickBy = (a, h) => a[h % a.length];
for (const [name, tier, cats, make, color, slots, effects] of exRows(MIDS)) {
  const c = cats.split('+');
  extra('material', name, +tier, slots, effects.split(','), CAT_ICON[c[0]] || 'orb', color, (t, h, needs) => {
    const sum = {}; for (const n of needs) for (const x of candidates(n, t)) for (const [el, v] of Object.entries(x.e)) sum[el] = (sum[el] || 0) + v;
    const top = Object.keys(sum).sort((a, b) => sum[b] - sum[a]), lv = 1 + Math.floor(t / 2);
    return { make: +make, cats: c, e: { [top[0]]: lv, ...(top[1] ? { [top[1]]: Math.max(1, lv - 1) } : {}) }, uses: 4 + Math.floor(t / 3), desc: `ほかの調合に入れる中間素材。一度に${make}個できる。` };
  });
}
for (const [name, tier, color, slots, effects] of exRows(ITEMS)) {
  const eff = effects.split(','), ally = ALLY.has(eff[0]);
  const target = ally ? 'ally' : hashOf(name) % 2 ? 'all' : 'one';
  extra('item', name, +tier, slots, eff, pickBy(ally ? ['bottle', 'drop', 'jar', 'charm'] : target === 'all' ? ['bomb', 'fan', 'lamp', 'orb'] : ['rock', 'tube', 'orb', 'key'], hashOf(name) >>> 3), color,
    t => ({ target, cost: 3 + Math.floor(t / 2) + (target === 'all' ? 1 : 0), uses: 4 + Math.floor(t / 2), desc: USE_DESC[target] }));
  const r = RECIPES[nameIds[name]]; r.elem = r.rings[0].elem;
}
const GEAR = { weapon: [WEAPONS, ['staff', 'blade', 'spear', 'hammerstaff'], 'ユノの杖。攻撃の要。'], armor: [ARMORS, ['coat', 'coat', 'cloth'], '身を守る服。'], charm: [CHARMS, ['charm', 'ring', 'bell', 'feather', 'mirror', 'shell', 'box', 'pouch'], '身につける飾り。'] };
for (const [kind, [text, icons, desc]] of Object.entries(GEAR)) for (const [name, tier, color, slots, effects] of exRows(text))
  extra(kind, name, +tier, slots, effects.split(','), pickBy(icons, hashOf(name) >>> 4), color, t => ({ uses: 5 + Math.floor(t / 3), desc }));
for (const [name, tier, tool, color, slots, effects] of exRows(TOOLS))
  extra('tool', name, +tier, slots, effects.split(','), tool, color, t => ({ tool, uses: 4 + Math.floor(t / 2), desc: '採取道具。同じ種類は一つだけ持てる。' }));

// ---- 仲間(ゴーレムとホムンクルス)。unlock = この章に着くと思いつく ----
// role: guard かばう / hammer 崩し / furnace 火の全体 / nurse 回復 / wind CC / frost 氷
for (const [id, name, tier, role, icon, color, rings, desc] of [
  ['c_guard', '岩のゴーレム', 3, 'guard', 'golem', '#b0a088', ['*brick.hp', '*stone.def', 'ingot.def', 'neutral.hp', 'ore.guardUp', 'gem.qual'], '敵の注意を引きつけ、ときどきユノに盾を張る。'],
  ['c_nurse', '癒やしのホムンクルス', 3, 'nurse', 'homun', '#f0a8c0', ['*medic.hp', '*water.regenE', 'neutral.def', 'plant.hp', 'spice.spd', 'gem.qual'], '傷の深い味方を手当てする。手が空くと軽く攻撃。'],
  ['c_hammer', '鉄腕ゴーレム', 4, 'hammer', 'golem', '#8aa0c0', ['*ingot.atk', '*ore.brkE', 'stone.hp', 'lumber.def', 'powder.atk', 'gem.qual'], '大きな腕で敵の体勢を崩す。'],
  ['c_wind', '風のホムンクルス', 5, 'wind', 'homun', '#90e0b0', ['*cord.spd', '*plant.ccHit', 'cloth.def', 'bug.spd', 'paper.hp', 'gem.qual'], '手番が早く、CCを増やしてくれる。'],
  ['c_furnace', '炉心ゴーレム', 6, 'furnace', 'golem', '#e0805a', ['*ingot.atk', '*powder.upFire', 'ore.def', 'brick.hp', 'oil.atk', 'gem.qual'], 'ときどき炉の火で敵全体を焼く。'],
  ['c_frost', '氷のホムンクルス', 7, 'frost', 'homun', '#a8d8f8', ['*glass.atk', '*water.upIce', 'medic.hp', 'gem.spd', 'cloth.def', 'gem.qual'], '氷で攻め、ときどき敵を凍らせる。'],
]) add(id, { name, kind: 'companion', tier, role, unlock: tier, icon, color, uses: 7, e: { wind: 1 }, desc }, rings);
// 強化パーツ: 腕 = 攻め、外殻 = 守り、心核 = 特別な力
const PART_SLOT = {
  arm: ['腕', 'blade', [['atk', 'critE'], ['atk', 'brkE'], ['atk', 'pierceE'], ['atk', 'bossE']], ['*ore', '*ingot', '*ingot', '*core']],
  shell: ['外殻', 'coat', [['def', 'hp'], ['def', 'resFire'], ['def', 'guardUp'], ['def', 'resIce']], ['*brick', '*leather', '*lumber', '*brick']],
  heart: ['心核', 'orb', [['spd', 'regenE'], ['hp', 'ccHit'], ['spd', 'ccStart'], ['hp', 'allyUp']], ['*neutral', '*gem', '*glass', '*core']],
};
for (const [slot, [label, icon, effects, mains]] of Object.entries(PART_SLOT)) [['樫の', 3, '#c89868'], ['鋼の', 5, '#a8b8d0'], ['星銀の', 7, '#c8d0f8'], ['天の', 8, '#ffe08a']].forEach(([pre, tier, color], g) =>
  add(`p_${slot}${g + 1}`, { name: pre + label, kind: 'part', slot, tier, unlock: tier, icon, color, uses: 6, e: { bolt: 1 }, desc: `仲間の${label}に付ける強化パーツ。` },
    [`${mains[g]}.${effects[g][0]}`, `*neutral.${effects[g][1]}`, 'ingot.qual', 'cloth.hp', 'gem.slot', 'cord.def']));
// ---- 探索道具: 一度作れば、ふさがれた道をいつでも開けられる(使っても減らない) ----
for (const [id, name, tier, icon, color, rings, desc] of [
  ['bomb_key', '岩砕きの爆弾', 1, 'bomb', '#d86848', ['*powder.qual', '*stone.qual', 'neutral.uses', 'wood.qual'], 'ひびの入った大岩を吹き飛ばせる。'],
  ['boots_key', '崖のぼりの靴', 3, 'coat', '#a87848', ['*leather.qual', '*cord.qual', 'wood.uses', 'ore.qual'], 'つる草の下がった崖を登れる。'],
  ['freeze_key', '凍てつき瓶', 4, 'bottle', '#80c8f0', ['*water.qual', '*glass.qual', 'neutral.uses', 'gem.qual'], '急流を凍らせて、渡れるようにする。'],
  ['feather_key', '風渡りの羽', 6, 'feather', '#a8e8c8', ['*cloth.qual', '*plant.qual', 'bug.uses', 'gem.qual'], '風に乗って、裂け目や雲の上を渡る。'],
]) add(id, { name, kind: 'explore', tier, icon, color, uses: 5, e: { wind: 1 }, desc }, rings);

// ---- 秘境のレシピ。need = その品質以上でないと働かない。deep = 闇の鉱脈を掘れる道具 ----
// 呼び鈴・灯り・深淵の道具は、入口や岩を調べると思いつく。ほかは秘境の素材を手に入れるとひらめく(anytime = 章を待たない)
for (const [id, name, tier, need, icon, color, rings, desc] of [
  ['fairybell', '妖精の招き鈴', 4, 300, 'bell', '#ffc8f0', ['*gem.qual', '*plant.qual', 'neutral.uses', 'cord.qual'], '古木のうろで鳴らすと、妖精の里への道が開く。品質300以上が要る。'],
  ['starlantern', '星灯りのカンテラ', 7, 500, 'lamp', '#fff0a0', ['*glass.qual', '*oil.qual', 'essence.uses', 'gem.qual'], '持っていると、灯りのない洞穴でも辺りが見える。品質500以上が要る。'],
]) add(id, { name, kind: 'explore', tier, need, secret: true, icon, color, uses: 5, e: { bolt: 1 }, desc }, rings);
for (const [id, name, tool, color, rings] of [
  ['deepsickle', '深淵の鎌', 'sickle', '#8070d0', ['*ingot.gq', '*cord.gn', 'lumber.rare', 'gem.trait', 'oil.qual']],
  ['deeppick', '深淵の斧', 'axe', '#6878c0', ['*ingot.gq', '*ore.gn', 'lumber.rare', 'gem.trait', 'brick.qual']],
  ['deepnet', '深淵の投網', 'net', '#5890c8', ['*cord.gq', '*ingot.gn', 'cloth.rare', 'gem.trait', 'oil.qual']],
]) add(id, { name, kind: 'tool', tool, tier: 7, secret: true, deep: true, icon: tool, color, uses: 7, e: { bolt: 1 }, desc: '' }, rings);
const secretGear = (id, name, kind, tier, spark, icon, color, rings, more = {}) => add(id, { name, kind, tier, spark, secret: true, anytime: true, icon, color, uses: 7, e: { ...MATERIALS[spark].e }, ...more }, rings);
secretGear('fairyrobe', '妖精の翅衣', 'armor', 4, 'fa_petal', 'coat', '#ffc0f0', ['*fa_petal.def', '*fa_dew.hp', 'cloth.spd', 'fa_dust.regenE', 'gem.qual'], { desc: '身を守る服。' });
secretGear('fairywand', '花冠の指揮杖', 'weapon', 4, 'fa_nut', 'staff', '#ffe0a0', ['*fa_nut.atk', '*fa_petal.allyUp', 'fa_dust.ccHit', 'wood.allyHp', 'gem.qual'], { desc: 'ユノの杖。攻撃の要。' });
secretGear('fairycharm', '蜜露の護り', 'charm', 4, 'fa_dew', 'charm', '#ffc8e8', ['*fa_dew.healUp', '*fa_nut.hp', 'fa_petal.expUp', 'fa_dust.dropUp', 'gem.qual'], { desc: '身につける飾り。' });
secretGear('fairypowder', '妖精の粉', 'item', 4, 'fa_dust', 'jar', '#ffd8ff', ['*fa_dust.healPct', '*fa_dew.regen', 'medic.cure', 'fa_petal.barrier', 'gem.qual'], { target: 'ally', cost: 4, elem: 'wind', desc: '自分に使う。' });
secretGear('abyssblade', '闇晶の大剣', 'weapon', 8, 'ab_crystal', 'blade', '#9870ff', ['*ab_crystal.atk', '*ab_ore.critE', 'ab_bone.critDmg', 'ab_water.leech', 'ab_shroom.pierceE'], { desc: 'ユノの杖。攻撃の要。' });
secretGear('abysscoat', '深淵の外套', 'armor', 8, 'ab_shroom', 'coat', '#506088', ['*ab_shroom.def', '*ab_water.hp', 'ab_crystal.spd', 'ab_ore.guardUp', 'ab_bone.resFire'], { desc: '身を守る服。' });
secretGear('abysscharm', '古竜の首飾り', 'charm', 8, 'ab_bone', 'charm', '#e0d8c0', ['*ab_bone.atk', '*ab_crystal.hp', 'ab_ore.bossE', 'ab_water.def', 'ab_shroom.itemUp'], { desc: '身につける飾り。' });
secretGear('abyssbomb', '闇晶爆弾', 'item', 8, 'ab_ore', 'bomb', '#7050c0', ['*ab_ore.dmg', '*ab_crystal.brk', 'ab_bone.pierce', 'ab_shroom.crit', 'powder.qual'], { target: 'all', cost: 7, elem: 'bolt', desc: '敵全体に使う。' });

// ---- 周回限定のレシピ: 2周目以降にしか採れない「めぐり」の素材を使う。cycle = 要る周回数(ngp)。ひらめきは spark の素材を手に入れたとき ----
add('cyc_brick', { name: '巡り砂の焼き石', kind: 'material', tier: 4, make: 3, cats: ['brick', 'stone'], e: { fire: 2, bolt: 2 }, icon: 'rock', color: '#e8d8a0', uses: 5, cycle: 1, spark: 'y4_0', desc: 'ほかの調合に入れる中間素材。一度に3個できる。' },
  ['*y4_0.qual', '*stone.slot', 'powder.uses', 'neutral.qual', 'gem.slot']);
add('cyc_firework', { name: '巡りの花火', kind: 'item', tier: 7, cost: 7, target: 'all', elem: 'fire', e: { fire: 2 }, icon: 'bomb', color: '#ff9a60', uses: 7, cycle: 1, spark: 'y7_0', desc: '敵全体に使う。' },
  ['*y7_0.dmg', '*powder.burn', 'oil.multi', 'gem.crit', 'core.brk']);
add('cyc_charm', { name: '巡りの守り環', kind: 'charm', tier: 8, icon: 'charm', color: '#ffe89a', e: { bolt: 2 }, uses: 7, cycle: 1, spark: 'y8_0', desc: '身につける飾り。' },
  ['*y8_0.def', '*gem.hp', 'core.guardUp', 'essence.qual', 'cloth.resWind']);
add('cyc_drops', { name: '巡りの癒やし雫', kind: 'item', tier: 2, cost: 4, target: 'ally', elem: 'ice', e: { ice: 2, bolt: 1 }, icon: 'drop', color: '#e8d8f0', uses: 5, cycle: 1, spark: 'y2_0', desc: '自分に使う。' },
  ['*y2_0.heal', '*medic.regen', 'water.healPct', 'gem.qual', 'neutral.cure']);
add('cyc_staff', { name: '巡りの硝子杖', kind: 'weapon', tier: 5, icon: 'staff', color: '#d0e8ff', e: { ice: 2, bolt: 2 }, uses: 6, cycle: 1, spark: 'y5_0', desc: 'ユノの杖。攻撃の要。' },
  ['*y5_0.atk', '*glass.skillUp', 'ingot.pierceE', 'core.spd', 'essence.qual']);
add('cyc_coat', { name: '巡りの氷衣', kind: 'armor', tier: 6, icon: 'coat', color: '#c8f0ff', e: { ice: 4 }, uses: 7, cycle: 1, spark: 'y6_0', desc: '身を守る服。' },
  ['*y6_0.def', '*frostcloth.hp', 'icecore.resIce', 'cloth.guardUp', 'essence.qual']);

addGrants(RECIPES, hashOf);

// 同じ形が並ばないように、品ごとの絵を変える
for (const [icon, ids] of Object.entries({
  bell: 'lullaby bellcharm chimebomb bell', ring: 'beads resocharm starcharm dragoncharm', mirror: 'sunmirror mirrorcharm', shell: 'shellcharm suncharm', box: 'blizzard ironward', pouch: 'sporebag leechjar salve',
  hammerstaff: 'staff1b pickstaff', spear: 'harpoon icelance drakestaff', blade: 'sandblade mirrorblade', feather: 'feathercharm',
})) for (const id of ids.split(' ')) { if (!RECIPES[id]) throw new Error('絵の指定: ' + id); RECIPES[id].icon = icon; }

// ひらめき: ある品を作る途中で、次の品を思いつく
for (const [from, to] of [['salve', 'mintdrop'], ['bomb', 'dewbomb'], ['staff1', 'rakestaff'], ['charm', 'beads'], ['frost', 'bubble'], ['gale', 'glowbug'], ['herbtea', 'pearlcure'], ['flare', 'smoke'], ['tonic', 'nectar'], ['chili', 'scorpionneedle'], ['elixir', 'snowwine'], ['nova', 'galaxy']]) {
  const r = RECIPES[from].rings, last = r[r.length - 1];
  Object.assign(last, { k: 'idea', v: [to], th: [last.th[0]] });
}

// 杖・服・採取道具の型(戦い方・集め方の違い)。ひらめきの環が決まったあとに合わせる
applyGear(RECIPES);

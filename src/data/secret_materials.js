// secret_materials.js — 秘境(妖精の里・灯りのない洞穴)だけの素材。店にも、分類で選ぶ調合の候補にも出ない。
// 行 = 'id 名 章 分類 属性 形 色 秘境'
export const SECRET = `
fa_dust 妖精の鱗粉 4 powder+bug w3b2 jar #ffd0f8 fairy
fa_dew 花蜜の露 4 water+medic i4w2 drop #ffc8e8 fairy
fa_petal 虹の花びら 4 plant+fiber w3f3 flower #ffb8ff fairy
fa_nut ひかりの実 4 nut+wood f3b2 berry #fff0a0 fairy
ab_crystal 闇水晶 8 gem b7i5 crystal #9060ff abyss
ab_ore 深淵の鉱石 8 ore+stone b6f6 ore #6070c0 abyss
ab_shroom 灯らず茸 8 plant+fiber i6w6 shroom #7090b0 abyss
ab_water 底なしの雫 8 water+medic i8w4 drop #50a0d0 abyss
ab_bone 古竜の骨 8 part+wood f7w5 log #d8d0c0 abyss
`.trim().split('\n').map(l => l.split(' '));

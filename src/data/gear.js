// gear.js — 杖・服・採取道具の「型」。同じ数値でも戦い方・集め方が変わる。型は品の名前で決まる。

export const GEAR_ELEM = { fire: '火', ice: '氷', bolt: '雷', wind: '風' };

/** 杖の型。mul = 殴りの傷の倍率 */
export const WEAPON_TYPES = {
  staff: { name: '術杖', icon: 'staff', mul: 0.9, desc: '殴ると CC が1多くたまる。殴りの傷は少し低い。' },
  blade: { name: '刃', icon: 'blade', mul: 0.55, desc: '殴りが2回斬りになる。会心の確率 +10%。' },
  spear: { name: '槍', icon: 'spear', mul: 1, desc: '殴りと星くず突きが敵の防御を無視する。星くず突きは、ほかの敵も貫く(35%)。' },
  hammer: { name: '槌', icon: 'hammerstaff', mul: 1.1, desc: '殴ると大きく崩す。一撃が重いぶん、次の手番が少し遅れる。' },
  baton: { name: '指揮杖', icon: 'staff', mul: 0.85, desc: '仲間の与える傷 +20%。ユノの殴りは控えめ。' },
};
export const ARMOR_TYPES = {
  heavy: { name: '鎧', desc: '主の大技の傷を30%減らす。重いので素早さ −10%。' },
  light: { name: '羽織', desc: '主の大技でない攻撃を、15%の確率でかわす。' },
  robe: { name: '法衣', desc: '戦い始めの CC +2。身を守ると CC がさらに +1。' },
  work: { name: '作業着', desc: '回復の道具の効き +25%。' },
};
export const TOOL_TYPES = {
  haul: { name: '大漁', desc: '採れる数 +2。品質は10%下がる。' },
  select: { name: '厳選', desc: '採れる数 −1。品質は25%上がる。' },
  hunter: { name: '珍品狙い', desc: '珍しい素材がぐっと出やすい。' },
  seeker: { name: '特性狙い', desc: '特性の付いた素材がぐっと出やすい。' },
  weather: { name: '天気読み', desc: '雨・霧・星降りの日は、採れる数 +1、品質 +15%。' },
};

const TOOL_OF = {
  haul: '草刈り鎌 すくい網 心材の大斧 鋼の斧 星刈りの鎌 駱駝織りの投網',
  select: '手斧 麦刈りの小鎌 鋼の鎌 星割りの斧 水晶糸の網',
  hunter: '蜂よけの手斧 蜘蛛糸の網 螺鈿柄の鎌 銀牙の霜鎌 焦げ蔦の剛斧 天の投網',
  seeker: '苔はがしの鎌 陶片の古鎌 砂鉄の鋼斧 歯車じかけの網 星雲の天網 番人の星斧',
  weather: '露すくいの網 蛍石の照らし鎌 音叉の響き斧 吹雪羽の網 天球の大鎌',
};

export function weaponType(name) {
  if (/槌|棍|斧|金棒|重杖|打杖|つるはし/.test(name)) return 'hammer';
  if (/刃|剣|曲刀/.test(name)) return 'blade';
  if (/槍|鉾|銛|弓杖/.test(name)) return 'spear';
  if (/指揮|教鞭|燭台|提灯|灯杖|舞杖|宝杖|観測/.test(name)) return 'baton';
  return 'staff';
}
export function armorType(name) {
  if (/蓑|まえかけ|前掛け|作業|探検服|旅装/.test(name)) return 'work';
  if (/軽鎧/.test(name)) return 'light';
  if (/鎧|胸甲|胸当て|鎖|胴/.test(name)) return 'heavy';
  if (/外套|羽織|羽衣|天衣|薄衣|軽装|舞衣|翅衣/.test(name)) return 'light';
  return 'robe';
}
export function toolType(name) {
  const t = Object.keys(TOOL_OF).find(k => TOOL_OF[k].split(' ').includes(name));
  if (!t) throw new Error('道具の型がない: ' + name);
  return t;
}
/** 杖の星くず突きに乗る属性(いちばん強い属性) */
const mainElem = e => Object.keys(e).sort((a, b) => e[b] - e[a])[0];

/** レシピに型を付け、説明の頭に型を書く */
export function applyGear(recipes) {
  for (const r of Object.values(recipes)) {
    if (r.kind === 'weapon') {
      r.gtype = weaponType(r.name); r.gelem = mainElem(r.e);
      const t = WEAPON_TYPES[r.gtype];
      r.icon = t.icon;
      r.desc = `【${t.name}・${GEAR_ELEM[r.gelem]}】${t.desc}星くず突きは${GEAR_ELEM[r.gelem]}属性。`;
    } else if (r.kind === 'armor') {
      r.gtype = armorType(r.name);
      const t = ARMOR_TYPES[r.gtype];
      r.desc = `【${t.name}】${t.desc}`;
    } else if (r.kind === 'tool') {
      r.gtype = toolType(r.name);
      const t = TOOL_TYPES[r.gtype];
      r.desc = `【${t.name}】${t.desc}同じ種類は一つだけ持てる。`;
    }
  }
}
/** 一覧や見出しに添える短い札。装備と道具でなければ空 */
export function gearTag(r) {
  if (r?.kind === 'weapon') return `${WEAPON_TYPES[r.gtype].name}・${GEAR_ELEM[r.gelem]}`;
  if (r?.kind === 'armor') return ARMOR_TYPES[r.gtype].name;
  if (r?.kind === 'tool') return TOOL_TYPES[r.gtype].name;
  return '';
}

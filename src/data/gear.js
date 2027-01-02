// gear.js — 杖・服・採取道具の「型」。同じ数値でも戦い方・集め方が変わる。型は品の名前で決まる。
import { EFFECTS } from './effects.js';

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
  haul: '深淵の斧 草刈り鎌 すくい網 心材の大斧 鋼の斧 星刈りの鎌 駱駝織りの投網',
  select: '深淵の鎌 手斧 麦刈りの小鎌 鋼の鎌 星割りの斧 水晶糸の網',
  hunter: '深淵の投網 蜂よけの手斧 蜘蛛糸の網 螺鈿柄の鎌 銀牙の霜鎌 焦げ蔦の剛斧 天の投網',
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

/** 特殊な杖だけが持つ奥義(戦いの4つ目の技)。威力は品質ランクが1つ上がるごとに+8% */
export const ARTS = {
  '草取りの杖': { id: 'reap', name: '根こそぎ', cost: 4, desc: '敵ひとりに大きな傷を与え、与えた分の半分を回復する。' },
  '蛍の杖': { id: 'fireflies', name: '蛍火散らし', cost: 5, desc: '敵全体を杖の属性で攻める。' },
  '石頭の槌杖': { id: 'quake', name: '地鳴り', cost: 5, desc: '敵全体を打ち、大きく崩す。' },
  '銛杖': { id: 'harpoon', name: '銛投げ', cost: 4, desc: '敵ひとりを貫き、手番を遅らせる。' },
  '陽炎の杖': { id: 'haze', name: '陽炎の陣', cost: 6, desc: '敵全体を火で焼き、やけどを負わせる。' },
  '鈴鳴りの杖': { id: 'chorus', name: '鈴の号令', cost: 5, desc: '仲間がすぐに2回ずつ動き、ユノに盾を張る。' },
  '鏡刃の杖': { id: 'mirror', name: '鏡返し', cost: 4, desc: '盾を張り、しばらく受けた攻撃を返す。' },
  '霜柱の杖': { id: 'icebind', name: '氷縛り', cost: 5, desc: '敵ひとりを氷で打ち、凍らせる。' },
  '竜角の杖': { id: 'roar', name: '竜の咆哮', cost: 6, desc: '敵全体に傷を与え、攻撃を下げる。' },
  '天頂の星杖': { id: 'meteors', name: '流星群', cost: 7, desc: '敵に4回、星を降らせる。' },
};

/** 型ごとの持ち味の効果。この効果を持たない品は、環の1つをこれに替える */
const SIGNATURE = {
  weapon: { staff: ['skillUp', 'ccStart'], blade: ['critE', 'critDmg'], spear: ['critDmg', 'bossE'], hammer: ['brkE', 'brokenE'], baton: ['allyUp', 'allyHp'] },
  armor: { heavy: ['guardUp'], light: ['spd'], robe: ['regenE'], work: ['healUp'] },
  tool: { haul: ['gn'], hunter: ['rare'], seeker: ['trait'], select: ['gq'] },
};
/** 効果を替え、値もその効果のものに作り直す */
function setEffect(g, k, tier) {
  const f = EFFECTS[k];
  g.k = k; g.v = (g.ess ? f.base : f.base.slice(1)).map(v => Math.round(v * (1 + f.g * tier)));
}
/** 環の効果を型に合わせる(調合で型の持ち味を伸ばせるように) */
function alignRings(r) {
  // 槍はもともと防御を無視するので、その環は会心の傷にする
  if (r.gtype === 'spear' && r.kind === 'weapon') for (const g of r.rings) if (g.k === 'pierceE') setEffect(g, r.rings.some(x => x.k === 'critDmg') ? 'bossE' : 'critDmg', r.tier);
  const want = SIGNATURE[r.kind]?.[r.gtype];
  if (!want || r.rings.some(g => want.includes(g.k))) return;
  // 必須の環・ひらめきの環・品質や枠の環・耐性と防ぎの環は残す
  const keep = g => g.ess || ['idea', 'qual', 'slot', 'uses', 'atk', 'def'].includes(g.k) || /^(res|no)/.test(g.k);
  const at = r.rings.map((g, i) => (keep(g) ? -1 : i)).filter(i => i >= 0).pop()
    ?? r.rings.map((g, i) => (!g.ess && (g.k === 'qual' || g.k === 'slot') ? i : -1)).filter(i => i >= 0).pop();
  if (at !== undefined) setEffect(r.rings[at], want[0], r.tier);
}

/** レシピに型を付け、説明の頭に型を書く */
export function applyGear(recipes) {
  for (const r of Object.values(recipes)) {
    if (r.kind === 'weapon') {
      r.gtype = weaponType(r.name); r.gelem = mainElem(r.e);
      const t = WEAPON_TYPES[r.gtype];
      r.icon = t.icon; r.art = ARTS[r.name] || null;
      alignRings(r);
      r.desc = `【${t.name}】${t.desc}星くず突きの属性は、投入した素材でいちばん強い属性になる。` + (r.art ? `奥義「${r.art.name}」(CC ${r.art.cost}): ${r.art.desc}` : '');
    } else if (r.kind === 'armor') {
      r.gtype = armorType(r.name);
      const t = ARMOR_TYPES[r.gtype];
      alignRings(r);
      r.desc = `【${t.name}】${t.desc}`;
    } else if (r.kind === 'tool') {
      r.gtype = toolType(r.name);
      const t = TOOL_TYPES[r.gtype];
      alignRings(r);
      r.desc = `【${t.name}】${t.desc}${r.deep ? '灯りのない洞穴の硬い鉱脈にも歯が立つ。' : ''}同じ種類は一つだけ持てる。`;
    }
  }
}
/** 一覧や見出しに添える短い札。装備と道具でなければ空 */
export function gearTag(r) {
  if (r?.kind === 'weapon') return WEAPON_TYPES[r.gtype].name + (r.art ? '・奥義' : '');
  if (r?.kind === 'armor') return ARMOR_TYPES[r.gtype].name;
  if (r?.kind === 'tool') return TOOL_TYPES[r.gtype].name;
  return '';
}

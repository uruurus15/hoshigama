// traits.js — 特性(素材から引き継ぐ)と、二つがそろうと生まれる合成特性。名前も数値もこのゲームのもの。
export const TRAITS = {};
const up = l => v => `${l}+${v}%`, add = l => v => `${l}+${v}`, pc = l => v => `${l}${v}%`;

// ---- 基本の特性(3段階)。[id, 名前3つ, 効き目, 値3つ, 説明] ----
const BASIC = [
  ['q', ['上質', '極上', '至高'], 'qual', [8, 20, 45], add('品質')],
  ['p', ['力の芽', '力の実', '力の大樹'], 'atkP', [6, 14, 26], up('攻撃')],
  ['d', ['かたい殻', '鉄の殻', '金剛の殻'], 'defP', [6, 14, 26], up('防御')],
  ['h', ['すこやか', 'みなぎる', '満ちあふれる'], 'hpP', [8, 18, 32], up('体力')],
  ['s', ['身軽', 'はやて足', '稲妻足'], 'spdP', [8, 16, 28], up('素早さ')],
  ['b', ['はじける', 'とどろく', '天をつく'], 'itemUp', [10, 22, 40], up('道具の威力')],
  ['c', ['やさしい', 'いたわる', '慈しむ'], 'healUp', [12, 25, 45], up('回復の道具')],
  ['k', ['目ざとい', '急所読み', '必ず射る'], 'critE', [5, 12, 22], up('会心の確率')],
  ['r', ['重い一打', '響く一打', '砕く一打'], 'brkE', [20, 40, 70], up('殴りの崩し')],
  ['g', ['突き名人', '突き達人', '突き極め'], 'skillUp', [12, 25, 45], up('星くず突き')],
  ['rf', ['耐熱', '火よけ', '炎払い'], 'resFire', [12, 25, 45], pc('火の傷を減らす ')],
  ['ri', ['耐寒', '氷よけ', '吹雪払い'], 'resIce', [12, 25, 45], pc('氷の傷を減らす ')],
  ['rb', ['絶縁', '雷よけ', '雷払い'], 'resBolt', [12, 25, 45], pc('雷の傷を減らす ')],
  ['rw', ['風止め', '嵐よけ', '嵐払い'], 'resWind', [12, 25, 45], pc('風の傷を減らす ')],
  ['uf', ['火の香り', '火の心', '火の王'], 'upFire', [10, 22, 40], up('火の道具')],
  ['ui', ['氷の香り', '氷の心', '氷の王'], 'upIce', [10, 22, 40], up('氷の道具')],
  ['ub', ['雷の香り', '雷の心', '雷の王'], 'upBolt', [10, 22, 40], up('雷の道具')],
  ['uw', ['風の香り', '風の心', '風の王'], 'upWind', [10, 22, 40], up('風の道具')],
  ['l', ['ひと口', '吸いつき', '命すすり'], 'leech', [3, 6, 11], pc('殴ると回復 ')],
  ['t', ['とげ', 'いばら', '針山'], 'thorns', [8, 16, 28], pc('受けた分を返す ')],
  ['e', ['学び好き', '物知り', '賢者'], 'expUp', [10, 22, 40], up('経験')],
  ['n', ['拾い上手', '宝さがし', '大当たり'], 'dropUp', [10, 22, 40], up('落とし物')],
  ['af', ['研いだ刃', '冴える刃', '星切りの刃'], 'atk', [4, 11, 24], add('攻撃')],
  ['df', ['厚い布', '厚い鋼', '城の厚み'], 'def', [3, 9, 20], add('防御')],
  ['hf', ['丸々', 'ずっしり', '山のごとき'], 'hp', [18, 50, 110], add('体力')],
  ['st', ['早起き', '前のめり', '先手必勝'], 'ccStart', [1, 2, 3], add('戦い始めのCC')],
  ['cc', ['はずむ手', '弾む調子', '途切れぬ調子'], 'ccHit', [1, 2, 3], add('殴るとCC')],
  ['re', ['ゆるい癒し', '湧く癒し', '尽きぬ癒し'], 'regenE', [2, 3, 5], pc('手番ごとに回復 ')],
  ['pe', ['鋭い先', '貫く先', '何でも通す'], 'pierceE', [6, 14, 26], up('防御を無視')],
  ['gu', ['身構え', '鉄の構え', '不動の構え'], 'guardUp', [10, 20, 35], up('守りの固さ')],
  ['bs', ['大物狙い', '主狩り', '王殺し'], 'bossE', [8, 18, 32], up('主への傷')],
  ['br', ['追い打ち', '畳みかけ', '怒涛'], 'brokenE', [12, 26, 45], up('崩れた敵への傷')],
  ['cd', ['急所の達人', '急所の名匠', '急所の神業'], 'critDmg', [12, 25, 45], up('会心の傷')],
  ['cs', ['節約家', 'やりくり上手', '無駄なし'], 'costDown', [1, 1, 2], v => `道具のCC-${v}`],
  ['al', ['仲良し', '以心伝心', '一心同体'], 'allyUp', [10, 22, 40], up('仲間の攻撃')],
  ['av', ['かばい合い', '支え合い', '背中合わせ'], 'allyHp', [10, 22, 40], up('仲間の体力')],
  ['gq', ['目利きの手', '目利きの目', '目利きの心'], 'gq', [8, 16, 30], up('採取の品質')],
  ['ra', ['珍し好き', '掘り出し物', '奇跡の手'], 'rare', [12, 28, 50], up('珍しい素材')],
];
for (const [id, names, key, vals, fmt] of BASIC) vals.forEach((v, i) => { TRAITS[id + (i + 1)] = { name: names[i], desc: fmt(v), rank: i + 1, eff: { [key]: v } }; });

const DESC = { atk: add('攻撃'), def: add('防御'), hp: add('体力'), spd: add('素早さ'), qual: add('品質'), atkP: up('攻撃'), defP: up('防御'), hpP: up('体力'), spdP: up('素早さ'), itemUp: up('道具の威力'), healUp: up('回復の道具'), critE: up('会心の確率'), brkE: up('殴りの崩し'), skillUp: up('星くず突き'), resFire: pc('火の傷減 '), resIce: pc('氷の傷減 '), resBolt: pc('雷の傷減 '), resWind: pc('風の傷減 '), upFire: up('火の道具'), upIce: up('氷の道具'), upBolt: up('雷の道具'), upWind: up('風の道具'), leech: pc('吸収 '), thorns: pc('反射 '), expUp: up('経験'), dropUp: up('落とし物'), ccStart: add('開始CC'), ccHit: add('殴CC'), regenE: pc('手番回復 '), pierceE: up('防御無視'), guardUp: up('守り'), bossE: up('主への傷'), brokenE: up('崩れへの傷'), critDmg: up('会心の傷'), allyUp: up('仲間の攻撃'), allyHp: up('仲間の体力'), gq: up('採取の品質'), rare: up('珍しい素材'), costDown: v => `道具CC-${v}` };
const describe = eff => Object.entries(eff).map(([k, v]) => (DESC[k] ? DESC[k](v) : `${k}${v}`)).join('・');
const special = (id, name, rank, eff, more) => { TRAITS[id] = { name, rank, eff, desc: describe(eff), ...more }; };

// ---- 寄り道でしか付かない特性(地方ごとに二つ) ----
const SIDE_ONLY = [
  ['star', '星降りの加護', { expUp: 30, ccStart: 1 }], ['wish', '願い星', { dropUp: 30, rare: 20 }],
  ['tide', '潮騒の記憶', { healUp: 30, regenE: 3 }], ['anchor', '沈まぬ錨', { defP: 18, guardUp: 20 }],
  ['amber', '太古の血', { hpP: 28, atkP: 10 }], ['fang', '王獣の牙', { critE: 12, critDmg: 25 }],
  ['haze', '蜃気楼の足', { spdP: 22, costDown: 1 }], ['gold', '商王の目', { rare: 40, gq: 15 }],
  ['moon', '月影の刃', { atk: 18, pierceE: 14 }], ['reed', 'しなる竹', { thorns: 20, resWind: 30 }],
  ['spring', '秘湯の恵み', { regenE: 4, resIce: 30 }], ['ape', '大熊の腕', { brkE: 50, brokenE: 25 }],
  ['root', '大樹の根', { hp: 90, leech: 7 }], ['sap', '命の樹液', { healUp: 35, allyHp: 25 }],
  ['cloud', '雲の羽衣', { spdP: 18, itemUp: 22 }], ['sky', '天頂の光', { bossE: 28, qual: 30 }],
];
// 小さい整数の効き目は、段階でもレベルでも伸ばさない
const FIXED = ['ccStart', 'ccHit', 'costDown', 'regenE'];
SIDE_ONLY.forEach(([id, name, eff], i) => {
  const k = Math.floor(i / 2), f = 0.4 + 0.6 * k / 7;
  const scaled = Object.fromEntries(Object.entries(eff).map(([key, v]) => [key, Math.max(1, Math.round(v * f))]));
  special('x_' + id, name, k < 3 ? 2 : 3, scaled, { side: k });
});
export const SIDE_TRAITS = Array.from({ length: 8 }, (_, k) => SIDE_ONLY.slice(k * 2, k * 2 + 2).map(x => 'x_' + x[0]));

// ---- 秘境の素材にだけ付く特性 ----
const SECRET_ONLY = {
  fairy: [['whim', '妖精の気まぐれ', { dropUp: 35, rare: 35 }], ['bloom', '花の祝福', { healUp: 40, regenE: 4 }]],
  abyss: [['dark', '闇喰らい', { leech: 9, critE: 18, critDmg: 30 }], ['deep', '深淵の重み', { atkP: 30, brkE: 60 }]],
};
export const SECRET_TRAITS = {};
for (const [place, list] of Object.entries(SECRET_ONLY)) SECRET_TRAITS[place] = list.map(([id, name, eff]) => { special('z_' + id, name, 3, eff, { secret: place }); return 'z_' + id; });

// ---- 2周目以降にしか付かない特性(周回限定の素材に付く)。値は寄り道の特性と同じくらい ----
const CYCLE_ONLY = [
  ['star', '巡り星の導き', { expUp: 30, rare: 25 }],
  ['edge', '巡りの切れ味', { atkP: 20, critDmg: 25 }],
  ['guard', '巡りの守り', { defP: 20, guardUp: 25 }],
  ['life', '巡りの命', { hpP: 25, regenE: 3 }],
  ['flow', '巡りの恵み', { healUp: 30, gq: 20 }],
];
CYCLE_ONLY.forEach(([id, name, eff]) => special('y_' + id, name, 3, eff, { cycle: 1 }));
export const CYCLE_TRAITS = CYCLE_ONLY.map(x => 'y_' + x[0]);

// ---- 合成特性: 投入した素材に二つがそろうと、選べるようになる。[id, 親1, 親2, 名前, 効き目] ----
const FUSION = [
  ['f01', 'p1', 'd1', '攻防の心得', { atkP: 12, defP: 12 }], ['f02', 'h1', 'c1', '癒し手の体', { hpP: 18, healUp: 25 }],
  ['f03', 'b1', 'k1', '狙いすました爆ぜ', { itemUp: 24, critE: 10 }], ['f04', 's1', 'g1', '疾風の突き', { spdP: 14, skillUp: 30 }],
  ['f05', 'q1', 'e1', '研究熱心', { qual: 24, expUp: 22 }], ['f06', 'rf1', 'ri1', '寒暖知らず', { resFire: 30, resIce: 30 }],
  ['f07', 'rb1', 'rw1', '嵐の中でも', { resBolt: 30, resWind: 30 }], ['f08', 'l1', 't1', '血吸いいばら', { leech: 7, thorns: 18 }],
  ['f09', 'uf1', 'ui1', '火と氷の調べ', { upFire: 22, upIce: 22 }], ['f10', 'ub1', 'uw1', '雷雲の調べ', { upBolt: 22, upWind: 22 }],
  ['f11', 'r1', 'p1', '岩砕き', { brkE: 45, atk: 10 }], ['f12', 'd1', 'h1', '頑丈な体', { def: 9, hp: 55 }],
  ['f13', 'p2', 'k2', '必殺の刃', { atkP: 20, critDmg: 30 }], ['f14', 'b2', 'uf2', '大爆炎', { itemUp: 30, upFire: 32 }],
  ['f15', 'b2', 'ui2', '大吹雪', { itemUp: 30, upIce: 32 }], ['f16', 'b2', 'ub2', '大雷鳴', { itemUp: 30, upBolt: 32 }],
  ['f17', 'b2', 'uw2', '大竜巻', { itemUp: 30, upWind: 32 }], ['f18', 'd2', 't2', '鉄のいばら', { defP: 22, thorns: 28 }],
  ['f19', 'h2', 're1', '不屈の命', { hpP: 26, regenE: 4 }], ['f20', 's2', 'cc1', '止まらぬ足', { spdP: 24, ccHit: 2 }],
  ['f21', 'bs1', 'br1', '王の首', { bossE: 28, brokenE: 35 }], ['f22', 'al1', 'av1', '固い絆', { allyUp: 28, allyHp: 28 }],
  ['f23', 'n1', 'ra1', '黄金の鼻', { dropUp: 32, rare: 35 }], ['f24', 'q2', 'gq2', '名工の手', { qual: 38, gq: 22 }],
  ['f25', 'pe1', 'g2', '一点突破', { pierceE: 20, skillUp: 40 }], ['f26', 'gu1', 'df2', '城塞', { guardUp: 35, def: 18 }],
  ['f27', 'st1', 'cs1', '段取り上手', { ccStart: 2, costDown: 1 }], ['f28', 'c2', 're2', '聖なる手当て', { healUp: 45, regenE: 4 }],
  ['f29', 'e1', 'n1', '宝の探求', { expUp: 24, dropUp: 30 }], ['f30', 'gu1', 'af1', '守りの一撃', { guardUp: 25, atk: 12 }],
  ['f31', 'q2', 'x_star', '学究の眼', { qual: 38, expUp: 30 }], ['f32', 'af2', 'df2', '攻防一体', { atk: 14, def: 12 }],
  ['f33', 'r2', 'x_ape', '大岩の轟き', { brkE: 55, brokenE: 30 }], ['f34', 'k2', 'x_fang', '王獣の一閃', { critE: 15, critDmg: 32 }],
  ['f35', 'h2', 'x_root', '大樹の息吹', { hp: 70, leech: 8 }],
  // 合成どうし、合成と寄り道の特性から生まれる上位
  ['u01', 'f01', 'f12', '勇者の器', { atkP: 24, defP: 24, hpP: 20 }], ['u02', 'f13', 'f21', '星喰らいの刃', { atkP: 28, critDmg: 45, bossE: 30 }],
  ['u03', 'f14', 'f15', '相克の大釜', { itemUp: 50, upFire: 40, upIce: 40 }], ['u04', 'f16', 'f17', '天変地異', { itemUp: 50, upBolt: 40, upWind: 40 }],
  ['u05', 'f18', 'f26', '金剛不壊', { defP: 40, guardUp: 40, thorns: 35 }], ['u06', 'f19', 'f28', '不死鳥', { hpP: 40, regenE: 7, healUp: 40 }],
  ['u07', 'f22', 'x_sap', '家族の絆', { allyUp: 50, allyHp: 50, healUp: 25 }], ['u08', 'f20', 'x_haze', '時を追い越す', { spdP: 45, ccHit: 2, ccStart: 2 }],
  ['u09', 'f24', 'x_gold', '伝説の調合師', { qual: 70, rare: 40, gq: 30 }], ['u10', 'f27', 'f03', '無限の手数', { costDown: 2, ccStart: 3, critE: 18 }],
  ['u11', 'f25', 'x_fang', '天穿ち', { pierceE: 35, skillUp: 60, critE: 15 }], ['u12', 'f11', 'x_ape', '山崩し', { brkE: 90, atk: 30, brokenE: 40 }],
  ['u13', 'f24', 'y_star', '巡りの名工', { qual: 50, rare: 30, gq: 25 }],
  ['u14', 'f05', 'x_wish', '星降りの学び', { expUp: 40, dropUp: 40, qual: 35 }],
  ['u15', 'f31', 'x_gold', '黄金の学究', { qual: 55, expUp: 35, rare: 35 }],
  ['z01', 'u01', 'x_sky', '星の大釜の加護', { atkP: 35, defP: 35, hpP: 35, qual: 50 }], ['z02', 'u03', 'u04', '四元の王', { itemUp: 80, upFire: 45, upIce: 45, upBolt: 45, upWind: 45 }],
  ['z03', 'u02', 'u05', '不滅の刃', { atkP: 30, defP: 30, critDmg: 40, guardUp: 30 }],
  ['z04', 'u14', 'u15', '星降りの宝庫', { qual: 70, expUp: 55, dropUp: 55, rare: 40 }],
];
export const FUSIONS = FUSION.map(f => [f[0], f[1], f[2]]);
// 合成はこのゲーム独自の要素。章が進むと解ける: 段1どうし=2、段2を含む=4、上位=6、最上位=8
const unlockAt = (id, a, b) => (id[0] === 'z' ? 8 : id[0] === 'u' ? 6 : /[23]$/.test(a) || /[23]$/.test(b) ? 4 : 2);
for (const [id, a, b, name, eff] of FUSION) special(id, name, id[0] === 'f' ? 4 : id[0] === 'u' ? 5 : 6, eff, { from: [a, b], ch: unlockAt(id, a, b) });

// 同じ系統の下の段と上の段を掛け合わせると別の特性になり、その二つをさらに掛け合わせると最上位になる
const CHAIN = [['p', ['戦士の心得', '勇将の心得', '軍神の心得']], ['d', ['鉄壁の心得', '要塞の心得', '不落の心得']], ['h', ['大樹の生気', '霊峰の生気', '星海の生気']],
  ['b', ['爆ぜの匠', '爆ぜの名匠', '爆ぜの神業']], ['c', ['手当ての作法', '癒しの奥義', '命脈の秘伝']], ['s', ['風の歩み', '嵐の歩み', '雷光の歩み']]];
for (const [f, names] of CHAIN) {
  const [key, top] = Object.entries(TRAITS[f + 3].eff)[0];
  const parents = [[f + 1, f + 2], [f + 2, f + 3], [`m_${f}_1`, `m_${f}_2`]];
  names.forEach((name, i) => {
    const id = `m_${f}_${i + 1}`;
    special(id, name, 4 + i, { [key]: Math.round(top * [1.1, 1.7, 2.4][i]) }, { from: parents[i], ch: [4, 7, 8][i], exact: true });
    FUSIONS.push([id, ...parents[i]]);
  });
}

// ---- 特性レベル(同じ特性を持つ素材を重ねて入れると上がる) ----
export const MAX_LV = 5;
export const levelable = t => TRAITS[t].rank <= 3 && Object.keys(TRAITS[t].eff).some(k => !FIXED.includes(k));
export const lvOf = (item, t) => (levelable(t) ? item.tl?.[t] || 1 : 1);
/** レベル1が基本値、1つ上がるごとに2割増し */
export function traitEff(t, lv = 1) {
  const eff = TRAITS[t].eff;
  if (lv <= 1 || !levelable(t)) return eff;
  return Object.fromEntries(Object.entries(eff).map(([k, v]) => [k, FIXED.includes(k) ? v : Math.round(v * (1 + 0.2 * (Math.min(lv, MAX_LV) - 1)))]));
}
export const traitDesc = (t, lv = 1) => (lv > 1 && levelable(t) ? describe(traitEff(t, lv)) : TRAITS[t].desc);
/** 投入した素材のレベルを足し合わせる */
export function levelsFrom(items) {
  const out = {};
  for (const it of items) for (const t of it.traits || []) out[t] = levelable(t) ? Math.min(MAX_LV, (out[t] || 0) + lvOf(it, t)) : 1;
  return out;
}

/** 集まりの中で need を満たすもの。基本の特性は、同じ系統の上の段階でもよい */
export function meets(list, need) {
  const m = need.match(/^([a-z]+)([1-3])$/);
  if (!m) return [...list].includes(need) ? need : null;
  return [...list].find(t => { const n = t.match(/^([a-z]+)([1-3])$/); return n && n[1] === m[1] && +n[2] >= +m[2]; }) || null;
}

/** 持っている特性の集まりに、いまの章で合成できるものを足して返す。章を渡さなければ何も合成しない */
export function fuse(list, chapter = -1) {
  const out = new Set(list);
  for (let more = true; more;) { more = false; for (const [c, a, b] of FUSIONS) if (!out.has(c) && TRAITS[c].ch <= chapter && (TRAITS[c].exact ? out.has(a) && out.has(b) : meets(out, a) && meets(out, b))) { out.add(c); more = true; } }
  return [...out];
}

/** 章(素材の地方)ごとの付きやすい特性 */
export const TRAIT_POOLS = [
  ['p1', 'd1', 'h1', 'q1', 'c1', 'af1', 'df1', 'hf1'],
  ['p1', 'd1', 'h1', 'q1', 'b1', 's1', 'k1', 'e1', 'st1', 'cc1', 'gu1'],
  ['q1', 'ri1', 'uw1', 'ui1', 'c1', 'l1', 't1', 'n1', 're1', 'al1', 'av1', 'rw1'],
  ['q2', 'd2', 'r1', 'g1', 'rf1', 'rb1', 'ub1', 'b1', 'p1', 'bs1', 'br1', 'pe1', 'cs1'],
  ['q2', 'p2', 'uf1', 'rf2', 'k1', 's2', 'l1', 'n1', 'uw2', 'af2', 'ra1', 'gq1', 'cd1', 'al1'],
  ['q2', 'h2', 'b2', 'c2', 'rb2', 'ub2', 'g2', 'e2', 'r2', 'df2', 'hf2', 're2', 'av2', 'gq2'],
  ['q2', 'd2', 'ri2', 'ui2', 'k2', 't2', 'h2', 'l2', 'n2', 'st2', 'gu2', 'cd2', 'al2', 'bs2', 'p3', 'd3', 'h3', 'c3', 'k3', 's3', 'b3'],
  ['q3', 'p2', 'b2', 'uf2', 'rf3', 'g2', 'r2', 's2', 'e2', 'pe2', 'br2', 'cc2', 'af2', 'ra2', 'bs2', 'ub2', 'af3', 'df3', 'hf3', 'uf3', 'ui3', 'ub3', 'uw3', 're3', 'bs3', 'br3', 'al3', 'av3'],
  ['q3', 'p3', 'd3', 'h3', 'b3', 'c3', 'k3', 's3', 'uf3', 'ui3', 'ub3', 'uw3', 'af3', 'df3', 'hf3', 're3', 'bs3', 'br3', 'al3', 'av3', 'cd3', 'pe3',
    'r3', 'g3', 'ri3', 'rb3', 'rw2', 'rw3', 'l3', 't3', 'e3', 'n3', 'st3', 'cc3', 'gu3', 'cs2', 'cs3', 'gq3', 'ra3'],
];

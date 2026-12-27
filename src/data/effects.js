// effects.js — 調合の環で付く効果の一覧。use = 戦闘の道具、eq = 装備と採取道具。
// base = 段1〜3の値(第0章)、g = 章が1つ進むごとの伸び、q = 品質で伸びる
const F = (name, fmt, base, g = 0.12, q = false) => ({ name, fmt, base, g, q });
const pct = n => `${n}%`, num = n => `${n}`, plus = n => `+${n}`, plusP = n => `+${n}%`, turns = n => `${n}回`;

export const EFFECTS = {
  // ---- 調合そのもの ----
  qual: F('品質', plus, [6, 14, 26], 0.45), uses: F('投入回数', plus, [1, 2, 3], 0), slot: F('特性の枠', plus, [1, 1, 2], 0), make: F('できる数', plus, [1, 1, 2], 0),
  // ---- 戦闘の道具 ----
  dmg: F('威力', num, [28, 42, 64], 0.25, true), brk: F('崩し', num, [12, 22, 35], 0.08, true),
  multi: F('追加の連撃', turns, [1, 1, 2], 0), pierce: F('防御を無視', pct, [25, 45, 70], 0.03), crit: F('会心の確率', pct, [20, 35, 55], 0.03),
  execute: F('弱った敵に増', plusP, [25, 45, 80], 0.06), bossDmg: F('主に増', plusP, [15, 30, 50], 0.06), brokenDmg: F('崩れた敵に増', plusP, [30, 55, 90], 0.06), weakDmg: F('弱点にさらに増', plusP, [20, 35, 60], 0.06), drain: F('与えた分を回復', pct, [10, 20, 30], 0.05),
  burn: F('やけど', num, [8, 14, 22], 0.25, true), poison: F('毒', num, [6, 10, 16], 0.25, true), freeze: F('凍らせる', pct, [25, 40, 60], 0.04), para: F('しびれ', pct, [30, 50, 70], 0.04), sleep: F('眠らせる', pct, [20, 35, 50], 0.04),
  weaken: F('敵の攻撃を下げる', pct, [10, 18, 28], 0.04), sunder: F('敵の防御を下げる', pct, [15, 25, 40], 0.04), slow: F('敵を遅らせる', num, [1, 1, 2], 0), push: F('行動を後回しに', pct, [25, 45, 70], 0.03),
  heal: F('回復', num, [34, 52, 80], 0.25, true), healPct: F('体力の割合回復', pct, [10, 18, 28], 0.05), regen: F('毎回回復', num, [10, 16, 26], 0.25, true), cure: F('状態異常を治す', () => '', [1, 1, 1], 0), guardS: F('状態異常を防ぐ', turns, [2, 3, 5], 0.05),
  barrier: F('身代わりの盾', num, [30, 50, 80], 0.25, true), atkUp: F('攻撃を上げる', plusP, [15, 25, 40], 0.05), defUp: F('防御を上げる', plusP, [20, 35, 55], 0.05), haste: F('自分の手番を早く', num, [1, 1, 2], 0), critUp: F('会心しやすく', plusP, [15, 25, 40], 0.05),
  ccGain: F('CCを得る', plus, [1, 2, 4], 0.06), revive: F('一度だけ立ち上がる', pct, [20, 35, 55], 0.03), echo: F('次の道具を強める', plusP, [20, 35, 60], 0.05), counter: F('受けた攻撃を返す', pct, [30, 60, 100], 0.05),
  // ---- 装備 ----
  atk: F('攻撃', plus, [5, 9, 14], 0.25, true), def: F('防御', plus, [4, 7, 11], 0.1, true), hp: F('体力', plus, [20, 35, 55], 0.25, true), spd: F('素早さ', plus, [2, 4, 7], 0.12, true),
  critE: F('会心の確率', plusP, [5, 10, 16], 0.06), pierceE: F('防御を無視', plusP, [6, 12, 20], 0.05), ccStart: F('戦い始めのCC', plus, [1, 2, 3], 0.05), ccHit: F('殴るとCC', plus, [1, 1, 2], 0), leech: F('殴ると回復', pct, [4, 8, 13], 0.05), thorns: F('受けた分を返す', pct, [8, 15, 25], 0.06), regenE: F('手番ごとに回復', pct, [2, 3, 5], 0.05),
  resFire: F('火に強い', pct, [15, 28, 45], 0.05), resIce: F('氷に強い', pct, [15, 28, 45], 0.05), resBolt: F('雷に強い', pct, [15, 28, 45], 0.05), resWind: F('風に強い', pct, [15, 28, 45], 0.05),
  upFire: F('火の道具', plusP, [10, 18, 30], 0.06), upIce: F('氷の道具', plusP, [10, 18, 30], 0.06), upBolt: F('雷の道具', plusP, [10, 18, 30], 0.06), upWind: F('風の道具', plusP, [10, 18, 30], 0.06),
  brkE: F('殴りの崩し', plusP, [20, 35, 60], 0.06), skillUp: F('星くず突き', plusP, [15, 28, 45], 0.06), guardUp: F('守りを固く', plusP, [10, 18, 28], 0.04),
  noBurn: F('やけど防ぎ', pct, [40, 70, 100], 0.05), noPoison: F('毒防ぎ', pct, [40, 70, 100], 0.05), noFreeze: F('凍え防ぎ', pct, [40, 70, 100], 0.05), noPara: F('しびれ防ぎ', pct, [40, 70, 100], 0.05),
  expUp: F('経験', plusP, [10, 20, 35], 0.05), dropUp: F('落とし物が増える', pct, [15, 30, 50], 0.05), itemUp: F('道具の威力', plusP, [6, 12, 20], 0.08), healUp: F('回復の道具', plusP, [8, 15, 25], 0.08), costDown: F('道具のCC軽く', num, [1, 1, 2], 0), polUp: F('仲間の攻撃', plusP, [10, 20, 35], 0.08),
  allyUp: F('仲間の攻撃', plusP, [10, 20, 35], 0.08), allyHp: F('仲間の体力', plusP, [10, 20, 35], 0.08), bossE: F('主への傷', plusP, [8, 15, 25], 0.06), brokenE: F('崩れた敵への傷', plusP, [12, 24, 40], 0.06), critDmg: F('会心の傷', plusP, [12, 24, 40], 0.06),
  // ---- 採取道具 ----
  gq: F('採取の品質', plusP, [6, 12, 20], 0.08), gn: F('採れる数', plus, [1, 1, 2], 0), rare: F('珍しい素材', plusP, [15, 30, 50], 0.08), trait: F('特性が付きやすい', plusP, [15, 30, 50], 0.08), walk: F('歩く速さ', plusP, [8, 15, 25], 0.02),
};
export const effText = (k, v) => { const e = EFFECTS[k]; return e ? `${e.name}${e.fmt(v) ? ' ' + e.fmt(v) : ''}` : `${k} ${v}`; };

// gates.js — 地方の関門。調合で開ける所と、地図の中の仕掛けで開ける所がある(画面に依存しない)。
// 調合でない関門も、章の大事な品を作れば開く(どちらでもよい)。
export const GATE_KIND = { plank: 'craft', lantern: 'lanterns', raft: 'deliver', boots: 'craft', veil: 'guards', bell: 'chime', ember: 'craft', charmfire: 'levers', starkey: 'craft' };

/** 灯籠と鳴り石の正しい順(置いた番号) */
export const ORDER = { lantern: [2, 0, 1], bell: [1, 3, 0, 2, 3] };
/** 水門のレバー: どの火を切りかえるか。はじめは4つとも燃えていて、全部消えれば通れる */
export const LEVERS = [[0, 1], [1, 2, 3], [2], [0, 2]];
export const FLAMES = 4;
export const GUARDS = 3;
/** 筏の材料: [分類, 数] */
export const RAFT_COST = [['wood', 4], ['fiber', 3]];
export const DEVICES = { lantern: 3, bell: 4, charmfire: 4 };

/** 関門の手引き(地図の石碑・立て札) */
export const RIDDLE = {
  lantern: '灯は三つ。火は「月」「日」「星」の順にともせ。――灯籠の足もとの印を見よ。',
  bell: '庭の歌を返せ。石碑に触れると、歌が聞こえる。',
  charmfire: '四つの水門は、それぞれいくつかの火に水を引く。四つの火がすべて消える形を探せ。',
};
export const GOAL_TEXT = {
  lantern: '灯籠を正しい順にともす', raft: '筏の材料を集めて組む', veil: '風の番人を三組しずめる', bell: '鳴り石で庭の歌を返す', charmfire: '水門で火を消す',
};

/** 仕掛けを1つ動かす。戻り値 {ok: 状態が進んだ, reset: 順を間違えた, solved: 開いた} */
export function pressDevice(s, key, i) {
  s.gates ||= {}; s.gateProg ||= {};
  if (s.gates[key]) return { ok: false, solved: true };
  if (key === 'charmfire') {
    const lit = s.gateProg[key] ||= Array(FLAMES).fill(1);
    for (const f of LEVERS[i]) lit[f] ^= 1;
    if (!lit.some(Boolean)) s.gates[key] = true;
    return { ok: true, solved: !!s.gates[key] };
  }
  const done = s.gateProg[key] ||= [];
  if (ORDER[key][done.length] !== i) {
    // 間違えたら最初から。間違えた石がはじめの1つなら、それは数える
    done.length = 0;
    if (ORDER[key][0] === i) done.push(i);
    return { ok: false, reset: true };
  }
  done.push(i);
  if (done.length === ORDER[key].length) s.gates[key] = true;
  return { ok: true, solved: !!s.gates[key] };
}

/** 番人を1組しずめた */
export function guardDown(s, key, i) {
  s.gates ||= {}; s.gateProg ||= {};
  const done = s.gateProg[key] ||= [];
  if (!done.includes(i)) done.push(i);
  if (done.length >= GUARDS) s.gates[key] = true;
  return { left: Math.max(0, GUARDS - done.length), solved: !!s.gates[key] };
}

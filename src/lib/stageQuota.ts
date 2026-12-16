// ステージ型（絵巻船の大掃除など）の1日ノルマを計算する
// ステージごとにポイントが分かれていて、ほかのステージには移せないので、ノルマもステージごとに出す
// 画面（StageQuotaCalc）に関係なく動くので、テストで確かめられる（PHP でいう、計算だけの関数をまとめたファイル）
//
// 【ノルマの考え方】
//   目標 ＝ そのステージの交換札の報酬のうち、いちばん高い到達ポイント（そこまで行けば、そのステージの交換札は全部もらえる）
//   1日ノルマ ＝（目標 − 今のステージポイント）÷ そのステージの残りプレイ日数（切り上げ）
//   残りプレイ日数は「プレイする日」で選んだ日のうち、ステージの解放日から最終日まで
//   ・イベントの初日（夕方ごろ開始）と最終日（13時終了）は 0.5 日（今までのツールと同じ）
//   ・0時に解放されるステージは、解放日を 1 日として数える（正午より後に解放されるなら 0.5 日）
//   ・持っている交換札が必要な枚数に届いていたら、どのステージも「達成」（ノルマ 0）
//   ・繰り返し報酬は数えない（交換札のノルマには入れない）
//   ・目標は、ステージごとに交換札以外の到達報酬にも変えられる（初期値は交換札）
//
// 【目標を交換札以外にしたとき】
//   目標 ＝ 選んだ報酬の到達ポイント
//   1日ノルマの出し方と日数の数え方は同じ
//   交換札が足りていても、選んだ報酬に届くまではノルマを出す（届いたら「達成」）
//
// 【繰り返し報酬のセット数（無限回収したい人向け。交換札のノルマとは別枠）】
//   1セット ＝ 繰り返し報酬を1回もらうこと
//   目標 ＝ 繰り返しが始まるポイント（最後の到達報酬）＋ セット数 × 間隔
//   1日あたり ＝（目標 − 今のステージポイント）÷ そのステージの残りプレイ日数（切り上げ。数え方は交換札のノルマと同じ）
//   セット数が 0 なら出さない
import { calcDailyQuota, dayWeight, type EventDay } from "./quota";
import type { Stage, StageEvent, StageRepeatReward, StageReward } from "./events";

// "2026-12-17T00:00:00+09:00" → "2026-12-17"（日時はいつも日本時間の +09:00 の形で持っている）
const dateOf = (iso: string) => iso.slice(0, 10);
const hourOf = (iso: string) => Number(iso.slice(11, 13));

/** その日、そのステージを何日分遊べるか（解放前の日は 0） */
export function stageDayWeight(day: EventDay, days: EventDay[], openAt: string): number {
  const openDate = dateOf(openAt);
  if (day.date < openDate) return 0;
  const weight = dayWeight(day, days); // 初日・最終日は 0.5
  // 正午より後に解放される日は、遊べる時間が短いので 0.5 日
  if (day.date === openDate && hourOf(openAt) >= 12) return Math.min(weight, 0.5);
  return weight;
}

/** そのステージの残りプレイ日数（選んだ日だけ数える） */
export function calcStageRemainingDays(days: EventDay[], openAt: string): number {
  let total = 0;
  for (const day of days) {
    if (day.playable) total += stageDayWeight(day, days, openAt);
  }
  return total;
}

/** そのステージの交換札の目標（交換札の報酬のうち、いちばん高い到達ポイント）。交換札がなければ null */
export function stageTicketGoal(stage: Stage): number | null {
  const points = stage.rewards.filter((r) => r.tickets > 0).map((r) => r.requiredPoints);
  return points.length > 0 ? Math.max(...points) : null;
}

/** そのステージで、まだもらっていない交換札の枚数 */
export function ticketsLeftInStage(stage: Stage, currentPoints: number): number {
  return stage.rewards
    .filter((r) => r.tickets > 0 && currentPoints < r.requiredPoints)
    .reduce((sum, r) => sum + r.tickets, 0);
}

/** 繰り返し報酬を、今のポイントで何回もらえているか */
export function repeatSetsEarned(repeat: StageRepeatReward, currentPoints: number): number {
  if (currentPoints < repeat.startPoints || repeat.interval <= 0) return 0;
  return Math.floor((currentPoints - repeat.startPoints) / repeat.interval);
}

/** 繰り返し報酬を sets 回もらうのに必要なステージポイント */
export function repeatGoalPoints(repeat: StageRepeatReward, sets: number): number {
  return repeat.startPoints + Math.max(0, Math.floor(sets)) * repeat.interval;
}

// 繰り返し報酬のセット数の結果（交換札のノルマとは別枠で出す）
export type RepeatQuota = {
  repeat: StageRepeatReward;
  sets: number; // ほしいセット数
  goal: number; // 目標のステージポイント
  current: number; // 今のステージポイント
  rest: number; // 目標までの残り（届いていれば 0）
  remainingDays: number; // そのステージの残りプレイ日数
  dailyQuota: number; // 1日あたり（届いていれば 0）
  earned: number; // 今もらえている回数
  totalAmount: number; // セット数ぶんでもらえる合計（小判×1000 を 3 セットなら 3000）
};

/**
 * 繰り返し報酬を「何セットほしいか」から、1日あたりのステージポイントを出す
 * 繰り返し報酬がないステージや、セット数が 0（空）のときは null（今までの表示のまま）
 */
export function calcRepeatQuota(stage: Stage, sets: number, currentPoints: number, days: EventDay[]): RepeatQuota | null {
  const repeat = stage.repeat;
  const count = Math.max(0, Math.floor(sets || 0));
  if (!repeat || count === 0) return null;
  const current = Math.max(0, currentPoints);
  const goal = repeatGoalPoints(repeat, count);
  const remainingDays = calcStageRemainingDays(days, stage.openAt);
  const rest = Math.max(goal - current, 0);
  return {
    repeat,
    sets: count,
    goal,
    current,
    rest,
    remainingDays,
    dailyQuota: calcDailyQuota(goal, current, remainingDays),
    earned: repeatSetsEarned(repeat, current),
    totalAmount: count * repeat.amount,
  };
}

// ステージごとの結果
// todo：ノルマあり／done：交換札をもらい終えた（または交換札が足りている）
// preparing：報酬がまだ登録されていない（報酬は準備中）／noTicket：このステージには交換札の報酬がない
export type StageStatus = "todo" | "done" | "preparing" | "noTicket";

/** 初期値の目標の報酬（交換札の報酬のうち、いちばん高い到達ポイントのもの）。交換札がなければ null */
export function defaultStageGoalReward(stage: Stage): StageReward | null {
  let best: StageReward | null = null;
  for (const r of stage.rewards) {
    if (r.tickets > 0 && (best === null || r.requiredPoints > best.requiredPoints)) best = r;
  }
  return best;
}

/**
 * 選んだ目標の到達ポイントから、目標の報酬を決める
 * 選んでいない（null）・そのステージにない到達ポイント・初期値の交換札と同じポイントなら、初期値の交換札（custom: false）
 */
export function resolveStageGoal(stage: Stage, selected: number | null | undefined): { reward: StageReward | null; custom: boolean } {
  const def = defaultStageGoalReward(stage);
  if (selected == null) return { reward: def, custom: false };
  const picked = stage.rewards.find((r) => r.requiredPoints === selected);
  if (!picked || (def !== null && picked.requiredPoints === def.requiredPoints)) return { reward: def, custom: false };
  return { reward: picked, custom: true };
}

/**
 * 保存データや共有リンクの「ステージごとの目標」（例 ",1400,,,600"）を、ステージごとの到達ポイントにする
 * 初期値（空）や読めない値は null（初期値の交換札）
 */
export function parseStageGoals(param: string | null | undefined, stageCount: number): (number | null)[] {
  const list = (param ?? "").split(",");
  return Array.from({ length: stageCount }, (_, i) => {
    const n = Math.floor(Number((list[i] ?? "").trim()));
    return Number.isFinite(n) && n > 0 ? n : null;
  });
}

/** ステージごとの目標を保存・共有リンク用の文字にする（初期値は空。全部初期値なら空文字） */
export function formatStageGoals(goals: (number | null | undefined)[]): string {
  return goals.some((g) => g != null) ? goals.map((g) => (g != null ? String(g) : "")).join(",") : "";
}

export type StageQuota = {
  stage: Stage;
  current: number; // 今のステージポイント
  goal: number | null; // 目標のステージポイント
  goalReward: StageReward | null; // 目標の報酬（初期値は交換札）
  goalCustom: boolean; // 目標を初期値の交換札から変えたか
  rest: number; // 目標までの残り
  remainingDays: number; // 残りプレイ日数
  dailyQuota: number; // 1日ノルマ（todo のときだけ意味がある）
  ticketsLeft: number; // このステージでまだもらえる交換札
  status: StageStatus;
};

export type StageQuotaResult = {
  ticketsRequired: number; // 交換に必要な枚数
  ticketsOwned: number; // 持っている枚数
  ticketsNeeded: number; // あと何枚必要か
  ticketsObtainable: number; // 登録済みのステージで、まだもらえる枚数
  preparingCount: number; // 報酬が準備中のステージの数
  stages: StageQuota[];
};

/**
 * ステージごとの1日ノルマをまとめて計算する
 * @param points ステージごとの今のステージポイント（ステージの並び順。足りない分は 0）
 * @param ticketsOwned 持っている交換札
 * @param days プレイする日（イベント全体の日付。選んだ日だけ数える）
 * @param goals ステージごとに選んだ目標の到達ポイント（選んでいない・初期値なら null。省略すると全部初期値の交換札）
 */
export function calcStageQuotas(
  event: Pick<StageEvent, "stages" | "ticket">,
  points: number[],
  ticketsOwned: number,
  days: EventDay[],
  goals: (number | null | undefined)[] = [],
): StageQuotaResult {
  const ticketsRequired = event.ticket.required;
  const ticketsNeeded = Math.max(ticketsRequired - ticketsOwned, 0);

  const stages = event.stages.map((stage, i): StageQuota => {
    const current = Math.max(0, points[i] ?? 0);
    const { reward: goalReward, custom: goalCustom } = resolveStageGoal(stage, goals[i]);
    const goal = goalReward ? goalReward.requiredPoints : null;
    const remainingDays = calcStageRemainingDays(days, stage.openAt);
    const ticketsLeft = ticketsLeftInStage(stage, current);
    const base = { stage, current, goal, goalReward, goalCustom, remainingDays, ticketsLeft };
    if (stage.rewards.length === 0) return { ...base, rest: 0, dailyQuota: 0, status: "preparing" };
    if (goal === null) return { ...base, rest: 0, dailyQuota: 0, status: "noTicket" };
    const rest = Math.max(goal - current, 0);
    // 目標を交換札以外にしたときは、交換札が足りていても、選んだ報酬に届くまではノルマを出す
    if (goalCustom) {
      if (rest === 0) return { ...base, rest, dailyQuota: 0, status: "done" };
      return { ...base, rest, dailyQuota: calcDailyQuota(goal, current, remainingDays), status: "todo" };
    }
    // 交換札が足りている、またはこのステージの交換札をもらい終えたら達成
    if (ticketsNeeded === 0 || rest === 0) return { ...base, rest, dailyQuota: 0, status: "done" };
    return { ...base, rest, dailyQuota: calcDailyQuota(goal, current, remainingDays), status: "todo" };
  });

  return {
    ticketsRequired,
    ticketsOwned,
    ticketsNeeded,
    ticketsObtainable: stages.reduce((sum, s) => sum + s.ticketsLeft, 0),
    preparingCount: stages.filter((s) => s.status === "preparing").length,
    stages,
  };
}

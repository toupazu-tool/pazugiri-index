import { describe, expect, it } from "vitest";
import type { Stage, StageEvent } from "./events";
import { calcRepeatQuota, calcStageQuotas, calcStageRemainingDays, defaultStageGoalReward, formatStageGoals, parseStageGoals, repeatGoalPoints, repeatSetsEarned, resolveStageGoal, stageDayWeight, stageTicketGoal, ticketsLeftInStage } from "./stageQuota";
import { listEventDates } from "./sharedResult";

// 絵巻船の大掃除と同じ形（12/16 18:00〜12/30 12:59、ステージ1は初日から、ステージ4は12/17 0:00から）
const start = "2026-12-16T18:00:00+09:00";
const end = "2026-12-30T13:00:00+09:00";
const allDays = listEventDates(start, end).map((date) => ({ date, playable: true }));

const reward = (requiredPoints: number, tickets = 0) => ({ name: tickets ? "交換札" : "小判", requiredPoints, image: "/icon.png", amount: 1, tickets });
const stage1: Stage = { no: 1, name: "煤を払おう", openAt: start, rewards: [reward(80), reward(1050, 1), reward(1400)] };
const stage4: Stage = { no: 4, name: "", openAt: "2026-12-17T00:00:00+09:00", rewards: [reward(500), reward(900, 1)] };
const stage9: Stage = { no: 9, name: "", openAt: "2026-12-22T00:00:00+09:00", rewards: [] };
const event: Pick<StageEvent, "stages" | "ticket"> = {
  ticket: { name: "交換札", required: 9, goal: "五虎退(ほうき係)", image: "/icon.png" },
  stages: [stage1, stage4, stage9],
};

describe("stageDayWeight", () => {
  it("解放前の日は 0、0時解放の日は 1 日、初日と最終日は 0.5 日", () => {
    const [d16, d17] = allDays;
    const last = allDays[allDays.length - 1];
    expect(stageDayWeight(d16, allDays, stage4.openAt)).toBe(0);
    expect(stageDayWeight(d17, allDays, stage4.openAt)).toBe(1);
    expect(stageDayWeight(d16, allDays, stage1.openAt)).toBe(0.5);
    expect(stageDayWeight(last, allDays, stage4.openAt)).toBe(0.5);
  });

  it("正午より後に解放される日は 0.5 日", () => {
    expect(stageDayWeight(allDays[3], allDays, "2026-12-19T15:00:00+09:00")).toBe(0.5);
  });
});

describe("calcStageRemainingDays", () => {
  it("ステージの解放日から数える（選んでいない日は数えない）", () => {
    // 12/16〜12/30 は15日。初日0.5＋中13日＋最終日0.5＝14日
    expect(calcStageRemainingDays(allDays, stage1.openAt)).toBe(14);
    // 12/17〜：13日＋最終日0.5
    expect(calcStageRemainingDays(allDays, stage4.openAt)).toBe(13.5);
    const someDays = allDays.map((d) => ({ ...d, playable: d.date >= "2026-12-29" }));
    expect(calcStageRemainingDays(someDays, stage4.openAt)).toBe(1.5);
  });
});

describe("stageTicketGoal / ticketsLeftInStage", () => {
  it("交換札の報酬のいちばん高い到達ポイントが目標", () => {
    expect(stageTicketGoal(stage1)).toBe(1050);
    expect(stageTicketGoal(stage9)).toBeNull();
    expect(stageTicketGoal({ ...stage1, rewards: [reward(100), reward(300, 1), reward(700, 2)] })).toBe(700);
  });

  it("まだもらっていない交換札を数える", () => {
    expect(ticketsLeftInStage(stage1, 0)).toBe(1);
    expect(ticketsLeftInStage(stage1, 1050)).toBe(0);
  });
});

describe("calcStageQuotas", () => {
  it("ステージごとに（目標−今）÷残り日数を切り上げる", () => {
    const result = calcStageQuotas(event, [300, 0, 0], 0, allDays);
    expect(result.ticketsNeeded).toBe(9);
    expect(result.ticketsObtainable).toBe(2);
    expect(result.preparingCount).toBe(1);
    const [s1, s4, s9] = result.stages;
    expect(s1).toMatchObject({ status: "todo", goal: 1050, rest: 750, remainingDays: 14, dailyQuota: 54 }); // 750÷14＝53.5…
    expect(s4).toMatchObject({ status: "todo", goal: 900, rest: 900, remainingDays: 13.5, dailyQuota: 67 }); // 900÷13.5＝66.6…
    expect(s9.status).toBe("preparing");
  });

  it("交換札をもらい終えたステージは達成", () => {
    const result = calcStageQuotas(event, [1050, 0, 0], 1, allDays);
    expect(result.stages[0]).toMatchObject({ status: "done", dailyQuota: 0, ticketsLeft: 0 });
    expect(result.ticketsNeeded).toBe(8);
  });

  it("交換札が必要な枚数に届いていたら、どのステージも達成", () => {
    const result = calcStageQuotas(event, [0, 0, 0], 9, allDays);
    expect(result.ticketsNeeded).toBe(0);
    expect(result.stages.slice(0, 2).every((s) => s.status === "done")).toBe(true);
  });

  it("交換札の報酬がないステージは noTicket、入力がないステージは 0pt として扱う", () => {
    const noTicket: Stage = { no: 2, name: "", openAt: start, rewards: [reward(100)] };
    const result = calcStageQuotas({ ...event, stages: [noTicket, stage1] }, [], 0, allDays);
    expect(result.stages[0].status).toBe("noTicket");
    expect(result.stages[1]).toMatchObject({ current: 0, rest: 1050 });
  });

  it("残り日数がないときは、残りを全部ノルマにする（今までの計算と同じ）", () => {
    const none = allDays.map((d) => ({ ...d, playable: false }));
    expect(calcStageQuotas(event, [50, 0, 0], 0, none).stages[0].dailyQuota).toBe(1000);
  });
});

// 繰り返し報酬（ステージ1：1400pt のあと、730pt ごとに 小判×1000）
describe("繰り返し報酬のセット数", () => {
  const repeat = { name: "小判×1000", image: "/icon.png", amount: 1000, startPoints: 1400, interval: 730 };
  const withRepeat: Stage = { ...stage1, repeat };

  it("目標 ＝ 開始ポイント ＋ セット数 × 間隔", () => {
    expect(repeatGoalPoints(repeat, 0)).toBe(1400);
    expect(repeatGoalPoints(repeat, 3)).toBe(1400 + 3 * 730);
  });

  it("今のポイントで何回もらえているか（スクショ：1504pt はまだ 0 回、あと 626pt）", () => {
    expect(repeatSetsEarned(repeat, 1504)).toBe(0);
    expect(repeatGoalPoints(repeat, 1) - 1504).toBe(626);
    expect(repeatSetsEarned(repeat, 2130)).toBe(1);
    expect(repeatSetsEarned(repeat, 1000)).toBe(0);
  });

  it("1日あたり ＝（目標 − 今）÷ そのステージの残り日数（切り上げ）", () => {
    const rq = calcRepeatQuota(withRepeat, 3, 1504, allDays);
    // 目標 1400＋2190＝3590、残り 2086 ÷ 14日 ＝ 149
    expect(rq).toMatchObject({ sets: 3, goal: 3590, rest: 2086, remainingDays: 14, dailyQuota: 149, earned: 0, totalAmount: 3000 });
  });

  it("目標に届いていたら残り 0", () => {
    expect(calcRepeatQuota(withRepeat, 1, 2200, allDays)).toMatchObject({ rest: 0, dailyQuota: 0, earned: 1 });
  });

  it("日数の数え方はステージ型ノルマと同じ（12/17 解放なら 13.5 日）", () => {
    const later: Stage = { ...stage4, repeat };
    expect(calcRepeatQuota(later, 1, 0, allDays)?.remainingDays).toBe(13.5);
  });

  it("セット数が 0 や、繰り返し報酬がないステージは null（今までの表示のまま）", () => {
    expect(calcRepeatQuota(withRepeat, 0, 1504, allDays)).toBeNull();
    expect(calcRepeatQuota(stage1, 3, 1504, allDays)).toBeNull();
  });

  it("交換札のノルマは、繰り返し報酬があっても変わらない", () => {
    const a = calcStageQuotas(event, [300, 0, 0], 0, allDays);
    const b = calcStageQuotas({ ...event, stages: [withRepeat, stage4, stage9] }, [300, 0, 0], 0, allDays);
    expect(b.stages[0]).toMatchObject({ goal: a.stages[0].goal, dailyQuota: a.stages[0].dailyQuota });
  });
});

// ステージごとの目標の報酬を選べるようにする（2026-12-17）
describe("目標の報酬を選ぶ", () => {
  // ステージ1：80pt 小判、1050pt 交換札、1400pt 思い出
  it("初期値は交換札（交換札が複数なら、いちばん高い到達ポイントの交換札）", () => {
    expect(defaultStageGoalReward(stage1)?.requiredPoints).toBe(1050);
    const two: Stage = { ...stage1, rewards: [reward(100), reward(300, 1), reward(700, 2), reward(900)] };
    expect(defaultStageGoalReward(two)?.requiredPoints).toBe(700);
    expect(defaultStageGoalReward(stage9)).toBeNull();
  });

  it("選んでいない・交換札と同じ・そのステージにないポイントなら初期値のまま", () => {
    expect(resolveStageGoal(stage1, null)).toMatchObject({ custom: false, reward: { requiredPoints: 1050 } });
    expect(resolveStageGoal(stage1, 1050)).toMatchObject({ custom: false, reward: { requiredPoints: 1050 } });
    expect(resolveStageGoal(stage1, 999)).toMatchObject({ custom: false, reward: { requiredPoints: 1050 } });
    expect(resolveStageGoal(stage1, 1400)).toMatchObject({ custom: true, reward: { requiredPoints: 1400 } });
  });

  it("目標を省略すると、今までと同じ結果（交換札まで）", () => {
    const a = calcStageQuotas(event, [300, 0, 0], 0, allDays);
    const b = calcStageQuotas(event, [300, 0, 0], 0, allDays, [null, null, null]);
    expect(b).toEqual(a);
    expect(a.stages[0]).toMatchObject({ goal: 1050, goalCustom: false, dailyQuota: 54, status: "todo" });
  });

  it("選んだ報酬の到達ポイントを目標にして、1日の目安を出す（日数の数え方は同じ）", () => {
    // ステージ1：1400pt まで、今 300pt → 残り 1100 ÷ 14日 ＝ 78.5… → 79
    const result = calcStageQuotas(event, [300, 0, 0], 0, allDays, [1400, null, null]);
    expect(result.stages[0]).toMatchObject({ goal: 1400, goalCustom: true, rest: 1100, remainingDays: 14, dailyQuota: 79, status: "todo" });
    expect(result.stages[0].goalReward?.requiredPoints).toBe(1400);
    // 変えていないステージ4は今までどおり
    expect(result.stages[1]).toMatchObject({ goal: 900, goalCustom: false, dailyQuota: 67 });
  });

  it("交換札より手前の報酬も目標にできる", () => {
    // 80pt まで、今 0pt → 80 ÷ 14日 ＝ 5.7… → 6
    expect(calcStageQuotas(event, [0, 0, 0], 0, allDays, [80]).stages[0]).toMatchObject({ goal: 80, rest: 80, dailyQuota: 6, status: "todo" });
  });

  it("交換札をもらい終えていても、選んだ報酬に届いていなければ、その報酬までの目安を出す", () => {
    // 今 1050pt で交換札はもらえた。目標 1400pt → 残り 350 ÷ 14日 ＝ 25
    expect(calcStageQuotas(event, [1050, 0, 0], 1, allDays).stages[0].status).toBe("done");
    expect(calcStageQuotas(event, [1050, 0, 0], 1, allDays, [1400]).stages[0]).toMatchObject({ status: "todo", rest: 350, dailyQuota: 25 });
  });

  it("持っている交換札が必要な枚数に届いていても、選んだ報酬までの目安を出す（初期値のステージは今までどおり達成）", () => {
    const result = calcStageQuotas(event, [0, 0, 0], 9, allDays, [1400, null, null]);
    expect(result.stages[0]).toMatchObject({ status: "todo", goal: 1400, dailyQuota: 100 });
    expect(result.stages[1].status).toBe("done");
  });

  it("選んだ報酬に届いていれば達成", () => {
    expect(calcStageQuotas(event, [1400, 0, 0], 9, allDays, [1400]).stages[0]).toMatchObject({ status: "done", rest: 0, dailyQuota: 0 });
    expect(calcStageQuotas(event, [1500, 0, 0], 0, allDays, [1400]).stages[0]).toMatchObject({ status: "done" });
  });

  it("交換札の報酬がないステージは、報酬を選べばノルマを出す（選ばなければ今までどおり noTicket）", () => {
    const noTicket: Stage = { no: 2, name: "", openAt: start, rewards: [reward(100), reward(300)] };
    const ev = { ...event, stages: [noTicket, stage1] };
    expect(calcStageQuotas(ev, [0, 0], 0, allDays).stages[0].status).toBe("noTicket");
    // 300pt ÷ 14日 ＝ 21.4… → 22
    expect(calcStageQuotas(ev, [0, 0], 0, allDays, [300]).stages[0]).toMatchObject({ status: "todo", goal: 300, goalCustom: true, dailyQuota: 22 });
  });

  it("報酬が準備中のステージは、目標を入れても準備中のまま", () => {
    expect(calcStageQuotas(event, [0, 0, 0], 0, allDays, [null, null, 500]).stages[2].status).toBe("preparing");
  });

  it("交換札の「あと何枚」は、目標を変えても変わらない", () => {
    const a = calcStageQuotas(event, [300, 0, 0], 2, allDays);
    const b = calcStageQuotas(event, [300, 0, 0], 2, allDays, [1400, 500, null]);
    expect(b.ticketsNeeded).toBe(a.ticketsNeeded);
    expect(b.ticketsObtainable).toBe(a.ticketsObtainable);
  });

  it("保存・共有リンクの文字との行き来（初期値は空。全部初期値なら空文字）", () => {
    expect(parseStageGoals(",1400,,,500", 5)).toEqual([null, 1400, null, null, 500]);
    expect(parseStageGoals(null, 3)).toEqual([null, null, null]);
    expect(parseStageGoals("abc,-1", 2)).toEqual([null, null]);
    expect(formatStageGoals([null, 1400, null])).toBe(",1400,");
    expect(formatStageGoals([null, null])).toBe("");
  });
});

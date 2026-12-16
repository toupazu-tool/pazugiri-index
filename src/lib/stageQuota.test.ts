import { describe, expect, it } from "vitest";
import type { Stage, StageEvent } from "./events";
import { calcStageQuotas, calcStageRemainingDays, stageDayWeight, stageTicketGoal, ticketsLeftInStage } from "./stageQuota";
import { listEventDates } from "./sharedResult";

// 絵巻船の大掃除と同じ形（12/16 15:00〜12/30 12:59、ステージ1は初日から、ステージ4は12/17 0:00から）
const start = "2026-12-16T15:00:00+09:00";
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

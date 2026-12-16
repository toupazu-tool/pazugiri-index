import { describe, it, expect } from "vitest";
import {
  cumulativeToNext,
  needAtLevel,
  levelStartXp,
  validateCurrentXp,
  remainingToNext,
  progressPercent,
  remainingToTarget,
  isPredictedLevel,
  CONFIRMED_MAX_LEVEL,
  TOOL_MAX_LEVEL,
  MEASURED_LEVELS,
  levelTable,
} from "./emakiLevel";

// ゲーム画面のスクショから取った「次のレベルへの累計」
const measuredCumulative: Record<number, number> = {
  1: 105,
  2: 574,
  3: 1549,
  5: 5416,
  9: 22860,
  14: 67484,
  16: 93602,
  24: 252759,
  26: 307520,
  30: 436653,
  31: 473241,
  38: 787655,
  42: 1023402,
  46: 1311367,
  50: 1663115,
  51: 1762610,
};

describe("cumulativeToNext", () => {
  it("実測16点が1の位まで一致する", () => {
    for (const [level, expected] of Object.entries(measuredCumulative)) {
      expect(cumulativeToNext(Number(level)), `T(${level})`).toBe(expected);
    }
  });

  it("Lv29とLv30の必要量が倍率の元の数字と一致する", () => {
    expect(needAtLevel(29)).toBe(33105);
    expect(needAtLevel(30)).toBe(34803);
    expect(cumulativeToNext(30) - cumulativeToNext(29)).toBe(34803);
    expect(cumulativeToNext(29) - cumulativeToNext(28)).toBe(33105);
  });
});

describe("needAtLevel / levelStartXp", () => {
  it("Lv1の必要量は105、開始は0", () => {
    expect(needAtLevel(1)).toBe(105);
    expect(levelStartXp(1)).toBe(0);
  });

  it("必要量は累計の差と同じ", () => {
    for (const level of [2, 3, 30, 31, 38, 50]) {
      expect(needAtLevel(level)).toBe(cumulativeToNext(level) - cumulativeToNext(level - 1));
    }
  });
});

describe("validateCurrentXp", () => {
  it("レベルの範囲に入っていればOK", () => {
    expect(validateCurrentXp(3, 1283).ok).toBe(true);
    expect(validateCurrentXp(1, 0).ok).toBe(true);
    expect(validateCurrentXp(31, 473241).ok).toBe(true);
  });

  it("少なすぎるとエラー", () => {
    const result = validateCurrentXp(31, 400000);
    expect(result.ok).toBe(false);
  });

  it("多すぎるとエラー", () => {
    const result = validateCurrentXp(3, 2000);
    expect(result.ok).toBe(false);
  });
});

describe("remainingToNext / progressPercent / remainingToTarget", () => {
  it("次のレベルまでの残りを出す", () => {
    expect(remainingToNext(3, 1283)).toBe(266);
  });

  it("レベルの中での進み具合を出す", () => {
    // Lv3 は 574〜1549、必要は 975。1283 なら (1283-574)/975
    const percent = progressPercent(3, 1283);
    expect(percent).not.toBeNull();
    expect(percent!).toBeCloseTo(((1283 - 574) / 975) * 100);
  });

  it("目標レベルまでの残りを出す", () => {
    // Lv46になるには T(45) に届く必要がある
    expect(remainingToTarget(992654, 46)).toBe(cumulativeToNext(45) - 992654);
  });

  it("すでに目標に届いているときは0", () => {
    expect(remainingToTarget(1663115, 50)).toBe(0);
  });
});

describe("isPredictedLevel", () => {
  it("Lv51までは確認済み、52以上は予測", () => {
    expect(CONFIRMED_MAX_LEVEL).toBe(51);
    expect(isPredictedLevel(CONFIRMED_MAX_LEVEL)).toBe(false);
    expect(isPredictedLevel(CONFIRMED_MAX_LEVEL + 1)).toBe(true);
  });
});

describe("levelTable", () => {
  it("レベル累計はそのレベルになったときの累計で、必要経験値は次のLvまでの必要量", () => {
    const rows = levelTable();
    expect(rows).toHaveLength(TOOL_MAX_LEVEL);
    expect(rows[0]).toMatchObject({ level: 1, levelCumulative: 0, need: 105 });
    expect(rows[1]).toMatchObject({ level: 2, levelCumulative: 105, need: 469 });
    expect(rows[2]).toMatchObject({ level: 3, levelCumulative: 574, need: 975 });
    const lv50 = rows[49];
    expect(lv50).toMatchObject({
      level: 50,
      levelCumulative: 1_568_474,
      need: 94_641,
    });
    expect(lv50.levelCumulative).toBe(cumulativeToNext(49));
    expect(lv50.need).toBe(needAtLevel(50));
    const last = rows[TOOL_MAX_LEVEL - 1];
    expect(last.level).toBe(60);
    expect(last.levelCumulative).toBe(cumulativeToNext(59));
  });

  it("Lv51は実測、Lv52〜60は予測として扱う", () => {
    const rows = levelTable();
    expect(MEASURED_LEVELS.has(51)).toBe(true);
    expect(rows[50].measured).toBe(true);
    expect(rows.slice(51).every((row) => !row.measured)).toBe(true);
  });
});

describe("Lv51〜60", () => {
  // 「次のレベルへの累計」T(L)。Lv51はゲーム画面で確認済み
  const expected: Record<number, number> = {
    51: 1762610,
    52: 1867208,
    53: 1977171,
    54: 2092774,
    55: 2214307,
    56: 2342074,
    57: 2476394,
    58: 2617603,
    59: 2766055,
    60: 2922121,
  };

  it("次のレベルへの累計が期待値と一致する", () => {
    for (const [level, value] of Object.entries(expected)) {
      expect(cumulativeToNext(Number(level)), `T(${level})`).toBe(value);
    }
  });

  it("表のレベル累計はそのレベルになったときの累計", () => {
    const rows = levelTable();
    expect(rows[50]).toMatchObject({ level: 51, levelCumulative: 1663115 });
    expect(rows[59]).toMatchObject({ level: 60, levelCumulative: 2766055 });
    for (const row of rows.slice(50)) {
      expect(row.levelCumulative).toBe(cumulativeToNext(row.level - 1));
    }
  });

  it("Lv51・現在経験値1754908なら次まであと7702", () => {
    expect(validateCurrentXp(51, 1754908).ok).toBe(true);
    expect(remainingToNext(51, 1754908)).toBe(7702);
  });
});

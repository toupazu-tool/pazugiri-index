import { describe, expect, it } from "vitest";
import { FALLBACK_ICON, rowsToEvents, stageRepeatOf, type EventRow, type StageRow } from "./eventRows";

const row: EventRow = {
  id: "e3", slug: "emaki-ship-cleaning-2026-12", name: "絵巻船の大掃除", event_type: "stage", category: "大掃除",
  point_unit: "pt", start_at: "2026-12-16T18:00:00+09:00", end_at: "2026-12-30T13:00:00+09:00", reward_end_at: null,
  ticket_item_name: "交換札", ticket_icon_url: null, ticket_required: 9, ticket_goal_name: null,
};
const base = { event_id: "e3", open_at: "2026-12-16T18:00:00+09:00" };

describe("繰り返し報酬（event_stages の repeat_*）", () => {
  it("4つそろっていれば repeat になる", () => {
    const s1: StageRow = { ...base, id: "s1", stage_no: 1, name: "煤を払おう", repeat_item_name: "小判", repeat_quantity: 1000, repeat_start_points: 1400, repeat_interval: 730, repeat_icon_url: "/rewards/icons/koban.svg" };
    const [ev] = rowsToEvents([row], [], [s1]);
    if (ev.type !== "stage") throw new Error("ステージ型ではない");
    expect(ev.stages[0].repeat).toEqual({ name: "小判×1000", image: "/rewards/icons/koban.svg", amount: 1000, startPoints: 1400, interval: 730 });
  });

  it("開始ポイント 0 も使える。画像がなければ仮のアイコン", () => {
    const s: StageRow = { ...base, id: "s", stage_no: 1, name: "", repeat_item_name: "小判", repeat_quantity: 1, repeat_start_points: 0, repeat_interval: 100, repeat_icon_url: null };
    expect(stageRepeatOf(s)).toMatchObject({ name: "小判", startPoints: 0, image: FALLBACK_ICON });
  });

  it("空（列がない・途中まで）のステージには repeat を付けない", () => {
    const s3: StageRow = { ...base, id: "s3", stage_no: 3, name: "大物もやろう" };
    const half: StageRow = { ...base, id: "s4", stage_no: 4, name: "", repeat_item_name: null, repeat_quantity: 10, repeat_start_points: 1680, repeat_interval: 730 };
    const [ev] = rowsToEvents([row], [], [s3, half]);
    if (ev.type !== "stage") throw new Error("ステージ型ではない");
    expect("repeat" in ev.stages[0]).toBe(false);
    expect("repeat" in ev.stages[1]).toBe(false);
  });
});

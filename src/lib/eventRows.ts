// DB の行を、画面で使う形（events.ts と同じ EventData）に直す
// DB に関係なく動くので、テストで確かめられる
import type { EventData } from "./events";

export type EventRow = {
  id: string;
  slug: string;
  name: string;
  event_type: "exchange" | "milestone" | "stage";
  category: string;
  point_unit: string;
  start_at: string;
  end_at: string;
  reward_end_at: string | null;
  // ここから下はステージ型だけで使う（交換札）
  ticket_item_name?: string | null; // 交換札の素材名
  ticket_icon_url?: string | null; // 交換札の画像
  ticket_required?: number | null; // 交換に必要な枚数
  ticket_goal_name?: string | null; // 交換でもらえるもの
};

// ステージ型のステージ（event_stages の行）
export type StageRow = {
  id: string;
  event_id: string;
  stage_no: number;
  name: string;
  open_at: string;
  // 繰り返し報酬（0003_stage_repeat_rewards.sql。なければ空）
  repeat_item_name?: string | null; // 素材名
  repeat_quantity?: number | null; // 1回でもらえる数
  repeat_start_points?: number | null; // 繰り返しが始まるステージポイント
  repeat_interval?: number | null; // 何ポイントごとか
  repeat_icon_url?: string | null; // 画像（この報酬だけの画像、なければ素材の画像）
};

// 繰り返し報酬の行を、画面で使う形にする（4つそろっていなければ「なし」）
export function stageRepeatOf(s: StageRow) {
  if (!s.repeat_item_name || !s.repeat_quantity || s.repeat_start_points == null || !s.repeat_interval) return undefined;
  return {
    name: rewardName(s.repeat_item_name, s.repeat_quantity),
    image: s.repeat_icon_url ?? FALLBACK_ICON,
    amount: s.repeat_quantity,
    startPoints: s.repeat_start_points,
    interval: s.repeat_interval,
  };
}

export type RewardRow = {
  event_id: string;
  item_name: string;
  quantity: number;
  cost_points: number | null;
  required_points: number | null;
  max_count: number | null;
  icon_url: string | null;
  stage_id?: string | null; // ステージ型：どのステージの報酬か
  is_ticket?: boolean; // ステージ型：交換札の報酬か（素材がイベントの交換札と同じ）
};

// 画像がまだない素材に出す仮のアイコン
export const FALLBACK_ICON = "/icon.png";
// 上限なし（DB では空）は、画面では今までどおり 999 回として扱う
export const UNLIMITED_COUNT = 999;

// 「素材名 ×数」（1個なら数は付けない）。例：小判 ＋ 10000 → 小判×10000
export function rewardName(itemName: string, quantity: number): string {
  return quantity > 1 ? `${itemName}×${quantity}` : itemName;
}

export function rowsToEvents(eventRows: EventRow[], rewardRows: RewardRow[], stageRows: StageRow[] = []): EventData[] {
  return eventRows.map((e): EventData => {
    const rows = rewardRows.filter((r) => r.event_id === e.id);
    const base = {
      slug: e.slug,
      name: e.name,
      category: e.category,
      start: e.start_at,
      end: e.end_at,
      ...(e.point_unit && e.point_unit !== "pt" ? { unit: e.point_unit } : {}),
    };
    if (e.event_type === "exchange") {
      return {
        ...base,
        type: "exchange",
        exchangeEnd: e.reward_end_at ?? e.end_at,
        rewards: rows.map((r) => ({
          name: rewardName(r.item_name, r.quantity),
          costPoints: r.cost_points ?? 0,
          maxCount: r.max_count ?? UNLIMITED_COUNT,
          image: r.icon_url ?? FALLBACK_ICON,
          amount: r.quantity,
        })),
      };
    }
    if (e.event_type === "stage") {
      return {
        ...base,
        type: "stage",
        ...(e.reward_end_at ? { rewardEnd: e.reward_end_at } : {}),
        ticket: {
          name: e.ticket_item_name ?? "交換札",
          required: e.ticket_required ?? 0,
          ...(e.ticket_goal_name ? { goal: e.ticket_goal_name } : {}),
          image: e.ticket_icon_url ?? FALLBACK_ICON,
        },
        // ステージ番号の順に並べ、ステージごとの報酬は到達ポイントの少ない順
        stages: stageRows
          .filter((s) => s.event_id === e.id)
          .sort((a, b) => a.stage_no - b.stage_no)
          .map((s) => ({
            no: s.stage_no,
            name: s.name,
            openAt: s.open_at,
            rewards: rows
              .filter((r) => r.stage_id === s.id)
              .map((r) => ({
                name: rewardName(r.item_name, r.quantity),
                requiredPoints: r.required_points ?? 0,
                image: r.icon_url ?? FALLBACK_ICON,
                amount: r.quantity,
                tickets: r.is_ticket ? r.quantity : 0, // 交換札×2 なら 2 枚
              }))
              .sort((a, b) => a.requiredPoints - b.requiredPoints),
            ...(stageRepeatOf(s) ? { repeat: stageRepeatOf(s) } : {}),
          })),
      };
    }
    return {
      ...base,
      type: "milestone",
      ...(e.reward_end_at ? { rewardEnd: e.reward_end_at } : {}),
      milestones: rows.map((r) => ({
        name: rewardName(r.item_name, r.quantity),
        requiredPoints: r.required_points ?? 0,
        image: r.icon_url ?? FALLBACK_ICON,
        amount: r.quantity,
      })),
    };
  });
}

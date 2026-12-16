// イベントのデータをどこから読むか（PHP でいう「DB から読む関数」をまとめたファイル）
// 環境変数 EVENTS_SOURCE が "db" のときは Neon の DB から、それ以外は今までどおり events.ts から読む
// DB を読むのはページを作るときだけ。結果は "use cache" で保存しておき、利用者が開くたびには DB に聞かない
import { cacheLife, cacheTag } from "next/cache";
import { events as fileEvents, type EventData } from "./events";
import { sampleEvents } from "./sampleEvents";
import { rowsToEvents, type EventRow, type RewardRow, type StageRow } from "./eventRows";

export async function getEvents(): Promise<EventData[]> {
  "use cache";
  cacheLife("max");
  cacheTag("events"); // 管理画面で保存したら、この名前で作り直す
  if (process.env.EVENTS_SOURCE !== "db") return fileEvents;
  return loadFromDb({ published: true });
}

// slug からイベントを探す。開発中（npm run dev）だけ、画面確認用の仮イベントも探す
export async function getEventBySlug(slug: string): Promise<EventData | undefined> {
  const list = await getEvents();
  const all = process.env.NODE_ENV === "development" ? [...list, ...sampleEvents] : list;
  return all.find((event) => event.slug === slug);
}

/**
 * 管理画面のプレビュー用：下書きも含めて、id で1つだけ読む（キャッシュしない）
 * ログインの確認は呼び出す側（src/app/preview/[id]/page.tsx）で必ず行う
 */
export async function getEventForPreview(id: string): Promise<EventData | undefined> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined; // uuid の形でなければ探さない
  const list = await loadFromDb({ id });
  return list[0];
}

// published：公開中のイベントだけ／id：その id のイベントだけ（下書きも含む）
async function loadFromDb(filter: { published: true } | { id: string }): Promise<EventData[]> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("EVENTS_SOURCE=db なのに DATABASE_URL がありません");
  const { neonSql } = await import("./neonClient");
  const sql = neonSql(url);
  // 絞り込みの条件（PHP でいう WHERE 句と、プレースホルダに入れる値）
  const where = "published" in filter ? "e.status = 'published'" : "e.id = $1";
  const params = "published" in filter ? [] : [filter.id];
  // 日時は、今までの events.ts と同じ「2026-11-04T18:00:00+09:00」（日本時間）の形で受け取る
  const jst = (col: string) => `to_char(${col} at time zone 'Asia/Tokyo', 'YYYY-MM-DD"T"HH24:MI:SS"+09:00"')`;
  const eventRows = (await sql.query(
    `select e.id, e.slug, e.name, e.event_type, e.category, e.point_unit,
            ${jst("e.start_at")} as start_at, ${jst("e.end_at")} as end_at,
            case when e.reward_end_at is null then null else ${jst("e.reward_end_at")} end as reward_end_at,
            t.name as ticket_item_name, t.icon_url as ticket_icon_url, e.ticket_required, e.ticket_goal_name
       from events e
       left join items t on t.id = e.ticket_item_id
      where ${where}
      order by e.start_at desc`,
    params,
  )) as EventRow[];
  const rewardRows = (await sql.query(
    `select r.event_id, r.stage_id, i.name as item_name, r.quantity, r.cost_points, r.required_points, r.max_count,
            coalesce(r.icon_url, i.icon_url) as icon_url,
            (e.ticket_item_id is not null and r.item_id = e.ticket_item_id) as is_ticket
       from event_rewards r
       join items i on i.id = r.item_id
       join events e on e.id = r.event_id
      where ${where}
      order by r.event_id, r.sort_order`,
    params,
  )) as RewardRow[];
  const stageRows = (await sql.query(
    `select s.id, s.event_id, s.stage_no, s.name, ${jst("s.open_at")} as open_at,
            ri.name as repeat_item_name, s.repeat_quantity, s.repeat_start_points, s.repeat_interval,
            coalesce(s.repeat_icon_url, ri.icon_url) as repeat_icon_url
       from event_stages s
       join events e on e.id = s.event_id
       left join items ri on ri.id = s.repeat_item_id
      where ${where}
      order by s.event_id, s.stage_no`,
    params,
  )) as StageRow[];
  return rowsToEvents(eventRows, rewardRows, stageRows);
}

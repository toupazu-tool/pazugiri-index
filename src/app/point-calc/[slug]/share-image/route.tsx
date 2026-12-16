// 結果入りの共有カード画像（1200×630）
// /point-calc/地獄めぐりのslug/share-image?current=…&counts=…&days=… を開くと、その人のノルマを描いた PNG を返す
// ステージ型は ?tickets=…&stages=…&days=… で、交換札の残りとステージごとの1日の目安を描く
// （PHP でいう、GD で画像を作って header('Content-Type: image/png') で返すファイル）
import { getEventBySlug } from "@/lib/eventSource";
import { createResultOgImage, createStageResultOgImage } from "@/lib/ogImage";
import { calcSharedResult, listEventDates } from "@/lib/sharedResult";
import { stageLabel, unitOf } from "@/lib/events";
import { calcStageQuotas, parseStageGoals } from "@/lib/stageQuota";

const toCount = (value: string | null) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return new Response("Not Found", { status: 404 });
  const query = new URL(request.url).searchParams;

  let image: Response;
  if (event.type === "stage") {
    const unit = unitOf(event);
    const points = (query.get("stages") ?? "").split(",").map((v) => toCount(v));
    const daysParam = query.get("days");
    const days = listEventDates(event.start, event.end).map((date, i) => ({
      date,
      playable: daysParam ? daysParam[i] === "1" : true,
    }));
    // ステージごとに選んだ目標（リンクに goals があるときだけ。なければ初期値の交換札）
    const goals = parseStageGoals(query.get("goals"), event.stages.length);
    const result = calcStageQuotas(event, points, toCount(query.get("tickets")), days, goals);
    image = await createStageResultOgImage({
      eventName: event.name,
      unit,
      ticketName: event.ticket.name,
      ticketsNeeded: result.ticketsNeeded,
      ticketsOwned: result.ticketsOwned,
      ticketsRequired: result.ticketsRequired,
      stages: result.stages.map((s) => ({
        no: s.stage.no,
        name: stageLabel(s.stage),
        label:
          s.status === "todo" ? `1日${s.dailyQuota.toLocaleString("ja-JP")}${unit}`
          : s.status === "done" ? "達成"
          : s.status === "preparing" ? "準備中"
          : `${event.ticket.name}なし`,
      })),
    });
  } else {
    image = await createResultOgImage(calcSharedResult(event, query));
  }
  // 同じ URL なら結果も同じなので、1日はブラウザや Vercel に覚えておいてもらう
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}

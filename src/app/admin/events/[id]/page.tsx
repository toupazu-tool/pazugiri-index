// イベントの編集：基本の情報、公開・下書きの切り替え、報酬の足す・直す・消す
// ステージ型は、ステージをタブで切り替えて、ステージごとに報酬を足す・直す・消す
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { getEvent, listItems, listRewards, listStages, type AdminEvent, type AdminItem, type AdminReward, type AdminStage } from "@/lib/adminData";
import { addReward, addStage, clearStageRepeat, deleteReward, deleteStage, saveStageRepeat, setEventStatus, updateEvent, updateReward, updateStage } from "../../actions";
import { EventForm } from "../../EventForm";
import { Field, KIND_LABELS, Notice, TYPE_LABELS, buttonClass, dangerButtonClass, inputClass, subButtonClass } from "../../ui";

function ItemSelect({ items, value, name = "item_id" }: { items: AdminItem[]; value?: string; name?: string }) {
  return (
    <select name={name} required defaultValue={value ?? ""} className={inputClass}>
      <option value="" disabled>素材を選ぶ</option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}（{KIND_LABELS[item.kind] ?? item.kind}）{item.is_active ? "" : "［使わない］"}
        </option>
      ))}
    </select>
  );
}

// 交換札の印（ステージ型で、報酬の素材が交換札のとき）
function TicketBadge({ count }: { count: number }) {
  return <span className="ml-1 inline-block rounded-sm bg-notebook-red px-1.5 py-0.5 text-xs font-bold text-white">交換札×{count}</span>;
}

// 報酬の表（1行ずつ「直す」「消す」ができる）。交換所型・到達型・ステージ型で共通
// tab：ステージ型で、保存したあとに戻るステージの番号
function RewardTable({ event, rewards, items, tab }: { event: AdminEvent; rewards: AdminReward[]; items: AdminItem[]; tab?: number }) {
  const isExchange = event.event_type === "exchange";
  const pointsLabel = isExchange ? `必要${event.point_unit}（1回）` : event.event_type === "stage" ? `到達ステージ${event.point_unit}` : `到達${event.point_unit}`;
  if (rewards.length === 0) {
    return (
      <p className="rounded-lg bg-notebook-beige p-3 text-xs text-notebook-muted">
        まだ報酬がありません。{event.event_type === "stage" && "（ユーザー画面では「報酬は準備中」と出ます）"}
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="bg-notebook-beige">
          <tr>
            <th className="w-16 px-2 py-2">並び順</th>
            <th className="px-2 py-2">素材</th>
            <th className="w-24 px-2 py-2">数</th>
            <th className="w-28 px-2 py-2">{pointsLabel}</th>
            {isExchange && <th className="w-20 px-2 py-2">上限</th>}
            <th className="px-2 py-2">画像（この報酬だけ）</th>
            <th className="w-36 px-2 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rewards.map((r) => {
            const isTicket = event.event_type === "stage" && r.item_id === event.ticket_item_id;
            return (
              <tr key={r.id} className={`border-t border-notebook-line align-top ${isTicket ? "bg-[#fff4f1]" : ""}`}>
                <td colSpan={isExchange ? 7 : 6} className="p-0">
                  <form action={updateReward} className="flex items-start">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="event_id" value={event.id} />
                    {tab !== undefined && <input type="hidden" name="tab" value={tab} />}
                    <div className="w-16 shrink-0 px-2 py-1"><input name="sort_order" type="number" defaultValue={r.sort_order} className={inputClass} /></div>
                    <div className="flex-1 px-2 py-1">
                      <ItemSelect items={items} value={r.item_id} />
                      <span className="mt-1 flex items-center">
                        {(r.icon_url ?? r.item_icon_url) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.icon_url ?? r.item_icon_url ?? ""} alt="" className="size-8" />
                        )}
                        {isTicket && <TicketBadge count={r.quantity} />}
                      </span>
                    </div>
                    <div className="w-24 shrink-0 px-2 py-1"><input name="quantity" type="number" min={1} defaultValue={r.quantity} className={inputClass} /></div>
                    <div className="w-28 shrink-0 px-2 py-1"><input name="points" type="number" min={0} required defaultValue={(isExchange ? r.cost_points : r.required_points) ?? ""} className={inputClass} /></div>
                    {isExchange && <div className="w-20 shrink-0 px-2 py-1"><input name="max_count" type="number" min={0} defaultValue={r.max_count ?? ""} className={inputClass} /></div>}
                    <div className="flex-1 px-2 py-1"><input name="icon_url" defaultValue={r.icon_url ?? ""} placeholder="/rewards/icons/◯◯.svg" className={inputClass} /></div>
                    <div className="flex w-36 shrink-0 gap-1 px-2 py-1">
                      <button className={subButtonClass}>直す</button>
                      <button formAction={deleteReward} className={dangerButtonClass}>消す</button>
                    </div>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// 報酬を足すフォーム。ステージ型は stage（どのステージに足すか）を渡す
function AddRewardForm({ event, items, stage }: { event: AdminEvent; items: AdminItem[]; stage?: AdminStage }) {
  const isExchange = event.event_type === "exchange";
  const pointsLabel = isExchange ? `必要${event.point_unit}（1回）` : stage ? `到達ステージ${event.point_unit}` : `到達${event.point_unit}`;
  return (
    <form action={addReward} className="flex flex-wrap items-end gap-2 rounded-lg bg-notebook-beige p-3">
      <input type="hidden" name="event_id" value={event.id} />
      {stage && <input type="hidden" name="stage_id" value={stage.id} />}
      {stage && <input type="hidden" name="tab" value={stage.stage_no} />}
      <label className="w-56 text-xs font-bold">素材<ItemSelect items={items} /></label>
      <label className="w-24 text-xs font-bold">数<input name="quantity" type="number" min={1} defaultValue={1} className={inputClass} /></label>
      <label className="w-28 text-xs font-bold">{pointsLabel}<input name="points" type="number" min={0} required className={inputClass} /></label>
      {isExchange && <label className="w-20 text-xs font-bold">上限<input name="max_count" type="number" min={0} className={inputClass} /></label>}
      <label className="w-48 text-xs font-bold">画像（任意）<input name="icon_url" placeholder="/rewards/icons/◯◯.svg" className={inputClass} /></label>
      <label className="w-20 text-xs font-bold">並び順<input name="sort_order" type="number" placeholder="最後" className={inputClass} /></label>
      <button className={buttonClass}>足す</button>
    </form>
  );
}

// 繰り返し報酬（1ステージに1つ）。最後の到達報酬のあと、決まったポイントごとに何度でももらえる
// 交換札の1日ノルマには入らない。ユーザー画面では報酬として出し、ほしい人だけセット数で別枠の目安を出す
function StageRepeatForm({ event, stage, items, lastPoints }: { event: AdminEvent; stage: AdminStage; items: AdminItem[]; lastPoints: number | null }) {
  const has = stage.repeat_item_id !== null;
  const unit = event.point_unit;
  return (
    <form action={saveStageRepeat} className="rounded-lg border-2 border-dashed border-brand-yellow bg-[#fffbea] p-3">
      <input type="hidden" name="id" value={stage.id} />
      <input type="hidden" name="event_id" value={event.id} />
      <input type="hidden" name="tab" value={stage.stage_no} />
      <p className="mb-2 text-xs text-notebook-muted">
        {has ? "登録済み。直すときは数字を変えて「保存」。" : "まだありません。わかったら入れてください（例：1400ptのあと、730ptごとに 小判×1000）。"}
        間隔は「今のステージpt − 開始pt ＋ あと◯pt」で出せます。
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="w-56 text-xs font-bold">素材<ItemSelect items={items} name="repeat_item_id" value={stage.repeat_item_id ?? undefined} /></label>
        <label className="w-24 text-xs font-bold">数（1回）<input name="repeat_quantity" type="number" min={1} required defaultValue={stage.repeat_quantity ?? ""} className={inputClass} /></label>
        <label className="w-32 text-xs font-bold">開始ステージ{unit}<input name="repeat_start_points" type="number" min={0} required defaultValue={stage.repeat_start_points ?? lastPoints ?? ""} className={inputClass} /></label>
        <label className="w-28 text-xs font-bold">何{unit}ごと<input name="repeat_interval" type="number" min={1} required defaultValue={stage.repeat_interval ?? ""} className={inputClass} /></label>
        <label className="w-48 text-xs font-bold">画像（任意）<input name="repeat_icon_url" defaultValue={stage.repeat_icon_url ?? ""} placeholder="/rewards/icons/◯◯.svg" className={inputClass} /></label>
        <button className={buttonClass}>保存</button>
        {has && <button formAction={clearStageRepeat} formNoValidate className={dangerButtonClass}>消す</button>}
      </div>
    </form>
  );
}

// 「2026-12-21T00:00」の次の日の 0:00（ステージを足すときの、解放日時の初期値）
function nextDayStart(value: string): string {
  const next = new Date(new Date(`${value.slice(0, 10)}T12:00:00+09:00`).getTime() + 24 * 60 * 60 * 1000);
  return `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(next)}T00:00`;
}

// ステージ型：ステージのタブ（?stage=番号 で切り替える。PHP でいう $_GET でページを出し分けるのと同じ）
function StageSection({ event, stages, rewards, items, selected }: { event: AdminEvent; stages: AdminStage[]; rewards: AdminReward[]; items: AdminItem[]; selected: string | undefined }) {
  const adding = selected === "new" || stages.length === 0;
  const current = adding ? undefined : stages.find((s) => String(s.stage_no) === selected) ?? stages[0];
  const stageRewards = current ? rewards.filter((r) => r.stage_id === current.id) : [];
  const ticketCount = (list: AdminReward[]) => list.filter((r) => r.item_id === event.ticket_item_id).reduce((sum, r) => sum + r.quantity, 0);
  const totalTickets = ticketCount(rewards);
  const last = stages[stages.length - 1];
  const tabClass = (active: boolean) =>
    `flex min-h-12 min-w-14 shrink-0 flex-col items-center justify-center rounded-t-lg border-2 px-3 py-1 text-xs font-bold ${active ? "-mb-0.5 border-notebook-red border-b-white bg-white text-notebook-red" : "border-notebook-line bg-notebook-beige text-notebook-muted hover:bg-white"}`;

  return (
    <section className="rounded-xl border border-notebook-line bg-white p-4">
      <h2 className="mb-1 font-extrabold">ステージと報酬（ステージ{stages.length}つ・報酬{rewards.length}件）</h2>
      <p className="mb-3 text-xs text-notebook-muted">
        タブでステージを切り替えて、ステージごとに報酬を入れます。報酬のポイントは、そのステージのステージポイントです。
        {event.ticket_item_id
          ? <>交換札は今の報酬で合計 <b className="text-notebook-red">{totalTickets}枚</b>（交換に必要なのは {event.ticket_required ?? "?"}枚{event.ticket_goal_name ? `・${event.ticket_goal_name}` : ""}）。</>
          : <b className="text-notebook-red">「基本の情報」で交換札にする素材を選んでください。</b>}
      </p>

      {/* ステージのタブ（横に並べ、多いときは横にスクロール） */}
      <nav aria-label="ステージ" className="flex gap-1 overflow-x-auto">
        {stages.map((s) => {
          const count = ticketCount(rewards.filter((r) => r.stage_id === s.id));
          return (
            <Link key={s.id} href={`?stage=${s.stage_no}`} aria-current={s.id === current?.id ? "page" : undefined} className={tabClass(s.id === current?.id)}>
              <span className="text-base font-extrabold leading-none">{s.stage_no}</span>
              <span className="mt-0.5 leading-none">{rewards.some((r) => r.stage_id === s.id) ? (count > 0 ? `札×${count}` : "報酬あり") : "準備中"}{s.repeat_item_id ? "🔁" : ""}</span>
            </Link>
          );
        })}
        <Link href="?stage=new" className={tabClass(adding)}>
          <span className="text-base font-extrabold leading-none">＋</span>
          <span className="mt-0.5 leading-none">足す</span>
        </Link>
      </nav>

      <div className="rounded-lg rounded-tl-none border-2 border-notebook-red p-3">
        {adding ? (
          <>
            <h3 className="mb-2 text-sm font-extrabold">ステージを足す</h3>
            <form action={addStage} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="event_id" value={event.id} />
              <label className="w-24 text-xs font-bold">番号<input name="stage_no" type="number" min={1} required defaultValue={(last?.stage_no ?? 0) + 1} className={inputClass} /></label>
              <label className="w-56 text-xs font-bold">ステージ名（わからなければ空）<input name="name" placeholder="煤を払おう" className={inputClass} /></label>
              <label className="w-56 text-xs font-bold">解放日時（日本時間）<input name="open_at" type="datetime-local" required defaultValue={last ? nextDayStart(last.open_at) : event.start_at} className={inputClass} /></label>
              <button className={buttonClass}>足す</button>
            </form>
          </>
        ) : current && (
          <>
            <form action={updateStage} className="grid gap-2 sm:grid-cols-[6rem_1fr_14rem_auto] sm:items-end">
              <input type="hidden" name="id" value={current.id} />
              <input type="hidden" name="event_id" value={event.id} />
              <input type="hidden" name="tab" value={current.stage_no} />
              <Field label="番号"><input name="stage_no" type="number" min={1} required defaultValue={current.stage_no} className={inputClass} /></Field>
              <Field label="ステージ名" hint="空なら画面では「ステージ◯」"><input name="name" defaultValue={current.name} placeholder="煤を払おう" className={inputClass} /></Field>
              <Field label="解放日時（日本時間）"><input name="open_at" type="datetime-local" required defaultValue={current.open_at} className={inputClass} /></Field>
              <div className="flex gap-1 pb-0.5">
                <button className={subButtonClass}>直す</button>
                <button formAction={deleteStage} className={dangerButtonClass} title="このステージの報酬も消えます">消す</button>
              </div>
            </form>
            <h3 className="mt-4 mb-2 text-sm font-extrabold">ステージ{current.stage_no}の報酬（{stageRewards.length}件）</h3>
            <RewardTable event={event} rewards={stageRewards} items={items} tab={current.stage_no} />
            <h4 className="mt-4 mb-2 text-xs font-extrabold">ステージ{current.stage_no}に報酬を足す</h4>
            <AddRewardForm event={event} items={items} stage={current} />
            <h4 className="mt-4 mb-2 text-xs font-extrabold">ステージ{current.stage_no}の繰り返し報酬</h4>
            <StageRepeatForm
              event={event}
              stage={current}
              items={items}
              lastPoints={stageRewards.reduce<number | null>((max, r) => (r.required_points !== null && (max === null || r.required_points > max) ? r.required_points : max), null)}
            />
          </>
        )}
      </div>
    </section>
  );
}

async function EditEvent({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { msg, error, stage } = await searchParams;
  const event = await getEvent(id);
  if (!event) notFound();
  const isStage = event.event_type === "stage";
  const [rewards, items, stages] = await Promise.all([listRewards(id), listItems(), isStage ? listStages(id) : Promise.resolve([])]);

  return (
    <>
      <p className="mb-2 text-xs"><Link href="/admin" className="underline">← イベント一覧</Link></p>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-extrabold">{event.name}<span className="ml-2 text-xs font-bold text-notebook-muted">{TYPE_LABELS[event.event_type]}</span></h1>
        <div className="flex items-center gap-2">
          {/* プレビュー：下書きでも、ログイン中の自分だけユーザー画面で見られる */}
          <a href={`/preview/${event.id}`} target="_blank" rel="noreferrer" className={subButtonClass}>プレビュー</a>
          {event.status === "published" && (
            <a href={`/point-calc/${event.slug}`} target="_blank" rel="noreferrer" className={subButtonClass}>サイトで見る</a>
          )}
          <form action={setEventStatus}>
            <input type="hidden" name="id" value={event.id} />
            <input type="hidden" name="status" value={event.status === "published" ? "draft" : "published"} />
            <button className={event.status === "published" ? subButtonClass : buttonClass}>
              {event.status === "published" ? "下書きに戻す" : "公開する"}
            </button>
          </form>
        </div>
      </div>
      <Notice msg={typeof msg === "string" ? msg : undefined} error={typeof error === "string" ? error : undefined} />
      <p className="mb-4 text-xs text-notebook-muted">
        今の状態：<b>{event.status === "published" ? "公開（サイトに出ています）" : "下書き（サイトには出ません。「プレビュー」で見た目を確かめられます）"}</b>
      </p>

      <section className="mb-6 rounded-xl border border-notebook-line bg-white p-4">
        <h2 className="mb-3 font-extrabold">基本の情報</h2>
        <form action={updateEvent}>
          <input type="hidden" name="id" value={event.id} />
          <EventForm event={event} items={items} />
          <button className={`${buttonClass} mt-4`}>保存する</button>
        </form>
      </section>

      {isStage ? (
        <StageSection event={event} stages={stages} rewards={rewards} items={items} selected={typeof stage === "string" ? stage : undefined} />
      ) : (
        <section className="rounded-xl border border-notebook-line bg-white p-4">
          <h2 className="mb-1 font-extrabold">報酬（{rewards.length}件）</h2>
          <p className="mb-3 text-xs text-notebook-muted">
            画面の名前は「素材名＋×数」で自動で作ります。上限を空にすると上限なし。画像を空にすると素材の画像を使います。並び順の小さい順に並びます。
            素材が一覧にないときは <Link href="/admin/items" className="underline">素材</Link> で足してください。
          </p>
          <RewardTable event={event} rewards={rewards} items={items} />
          <h3 className="mt-5 mb-2 text-sm font-extrabold">報酬を足す</h3>
          <AddRewardForm event={event} items={items} />
        </section>
      )}
    </>
  );
}

export default function EditEventPage(props: PageProps<"/admin/events/[id]">) {
  return (
    <Suspense fallback={<p>読み込み中…</p>}>
      <EditEvent {...props} />
    </Suspense>
  );
}

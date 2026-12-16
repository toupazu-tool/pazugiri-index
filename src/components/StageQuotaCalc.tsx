"use client";
// ステージ型（絵巻船の大掃除など）の1日ノルマ計算ツール
// ステージごとにポイントが分かれているので、ステージをタブで切り替えて「今のステージポイント」を入れる
// 計算は src/lib/stageQuota.ts（PHP でいう、計算だけの関数ファイル）。この画面は入力と表示だけ
import { useEffect, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { sendGAEvent } from "@next/third-parties/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { categoryColors } from "@/lib/categoryColors";
import { formatEnd, formatPeriodParts, formatStart } from "@/lib/dateFormat";
import { stageLabel, unitOf, type Stage, type StageEvent, type StageReward } from "@/lib/events";
import { saveScheduleImage } from "@/lib/scheduleTableImage";
import { listEventDates } from "@/lib/sharedResult";
import { site } from "@/lib/site";
import { calcRepeatQuota, calcStageQuotas, defaultStageGoalReward, formatStageGoals, parseStageGoals, repeatGoalPoints, repeatSetsEarned, resolveStageGoal, type RepeatQuota, type StageQuota } from "@/lib/stageQuota";
import { useNow } from "@/lib/useNow";

// 日本時間の日付を「2026-12-16」の形で出す（PHPの date('Y-m-d') に近い）
const toTokyoDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(date);
const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
// "2026-12-16" → "12/16"
const formatDate = (date: string) => {
  const [, m, d] = date.split("-");
  return `${Number(m)}/${Number(d)}`;
};
const weekdayOf = (date: string) => weekdays[new Date(`${date}T12:00:00+09:00`).getDay()];

// 帳面の枠（ほかのツールと同じ見た目）
const cardClass = "rounded-2xl shadow-[0_4px_8px_rgba(90,70,48,0.3)] border border-notebook-line bg-notebook-paper px-3 py-5 sm:p-5";
const smallButtonClass = "min-h-11 rounded-sm border border-notebook-line px-2 text-xs font-bold text-notebook-muted hover:bg-notebook-beige focus-visible:outline-2 focus-visible:outline-brand-blue";

// 文字の数字を 0 以上の整数にする（入力欄・保存データ用）
const toCount = (value: string | null | undefined) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// 枠の見出し（番号の丸＋タイトル）
function CardTitle({ no, color, children, right }: { no: string; color: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2 border-b border-notebook-line pb-3">
      <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full ${color} text-xs font-bold text-white`}>{no}</span>
      <h2 className="text-base font-extrabold">{children}</h2>
      {right && <span className="ml-auto">{right}</span>}
    </div>
  );
}

// ステージの到達報酬の一覧（交換札は朱色で目立たせる。「目標」は選んだ目標の報酬に付ける）
function StageRewardList({ rewards, current, goal, unit, ticketName }: { rewards: StageReward[]; current: number; goal: number | null; unit: string; ticketName: string }) {
  return (
    <ol className="space-y-1.5">
      {rewards.map((r) => {
        const reached = current >= r.requiredPoints;
        const isTicket = r.tickets > 0;
        const isGoal = r.requiredPoints === goal;
        return (
          <li
            key={`${r.requiredPoints}-${r.name}`}
            className={`flex items-center gap-2 rounded-lg border-2 px-2 py-1.5 ${
              isTicket
                ? reached ? "border-notebook-green/60 bg-[#f1f8ef]" : "border-notebook-red bg-[#fff4f1] shadow-sm"
                : reached ? "border-notebook-green/40 bg-[#f6faf4]" : "border-notebook-line bg-white"
            }`}
          >
            <span className="relative shrink-0">
              <Image src={r.image} alt="" width={40} height={40} className="size-9" unoptimized={r.image.endsWith(".svg")} />
              {r.amount > 1 && (
                <span className="absolute -right-1.5 -bottom-1 text-xs font-extrabold text-[#5a4630] [text-shadow:0_0_2px_#fff,0_0_2px_#fff,0_0_2px_#fff]">{r.amount}</span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-snug font-bold">{r.name}</span>
              <span className="text-xs font-extrabold text-notebook-muted tabular-nums">{r.requiredPoints.toLocaleString()}{unit}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs font-bold">
              {isTicket && <span className="-rotate-3 rounded-sm bg-notebook-red px-1.5 py-0.5 text-white">{ticketName}×{r.tickets}</span>}
              {isGoal && !reached && <span className={isTicket ? "text-notebook-red" : "rounded-full border border-notebook-red px-1.5 text-notebook-red"}>目標</span>}
              {reached
                ? <span className="rounded-full bg-notebook-green px-2 py-0.5 text-white">✓ もらえた</span>
                : <span className="whitespace-nowrap text-notebook-muted">あと{(r.requiredPoints - current).toLocaleString()}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// 選択肢に出す報酬の名前（「小判×200」のように名前に数が入っていればそのまま。入っていなければ数を足す）
const rewardLabel = (r: StageReward) => (r.amount > 1 && !r.name.includes("×") ? r.name + "×" + r.amount : r.name);

// 目標の報酬を選ぶ欄（初期値は、そのステージの交換札）
// スマホでは、ふつうのプルダウンだと長い報酬名のうしろのポイントが「…」で切れてしまうので、
// 押すと報酬の一覧が開く形にして、名前とポイントを折り返して全部見せる
function StageGoalSelect({ stage, selected, onChange, unit, selectId, ticketName }: {
  stage: Stage;
  selected: number | null;
  onChange: (points: number | null) => void;
  unit: string;
  selectId: string;
  ticketName: string;
}) {
  const [open, setOpen] = useState(false);
  const def = defaultStageGoalReward(stage);
  const { reward, custom } = resolveStageGoal(stage, selected);
  const rewards = [...stage.rewards].sort((a, b) => a.requiredPoints - b.requiredPoints);
  const isDefaultReward = (r: StageReward) => def !== null && r.requiredPoints === def.requiredPoints;
  const choose = (r: StageReward | null) => {
    // 初期値の交換札（または「選ばない」）を選んだら、初期値（null）として持つ
    onChange(r === null || isDefaultReward(r) ? null : r.requiredPoints);
    setOpen(false);
  };
  const listId = selectId + "-list";
  return (
    <div
      className="mt-3 rounded-lg border border-notebook-line bg-[#fffaf0] p-3"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          document.getElementById(selectId)?.focus();
        }
      }}
    >
      <div className="flex items-center gap-2">
        <span id={selectId + "-label"} className="flex items-center gap-1 text-xs font-extrabold">
          <span aria-hidden="true">🎯</span>目標の報酬
        </span>
        {custom && (
          <button type="button" onClick={() => choose(null)} className="ml-auto min-h-8 cursor-pointer rounded-full border border-notebook-line bg-white px-2.5 text-xs font-bold text-notebook-muted hover:bg-notebook-beige focus-visible:outline-2 focus-visible:outline-brand-blue">
            {def ? ticketName + "に戻す" : "選ばない"}
          </button>
        )}
      </div>
      <button
        type="button"
        id={selectId}
        aria-labelledby={selectId + "-label " + selectId}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className="mt-1.5 flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-sm border border-slate-300 bg-white px-3 py-2 text-left text-base font-bold outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
      >
        {reward ? (
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
            <span className="break-words">{rewardLabel(reward)}</span>
            <span className="whitespace-nowrap tabular-nums">{reward.requiredPoints.toLocaleString()}{unit}</span>
          </span>
        ) : (
          <span className="min-w-0 flex-1 text-notebook-muted">目標の報酬を選ぶ</span>
        )}
        <span aria-hidden="true" className={"shrink-0 text-xs text-notebook-muted transition " + (open ? "rotate-180" : "")}>▼</span>
      </button>
      {open && (
        <ul id={listId} aria-labelledby={selectId + "-label"} className="mt-1.5 max-h-80 space-y-1 overflow-y-auto rounded-sm border border-notebook-line bg-white p-1">
          {!def && (
            <li>
              <button type="button" aria-pressed={!reward} onClick={() => choose(null)} className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-notebook-muted hover:bg-notebook-beige focus-visible:outline-2 focus-visible:outline-brand-blue">
                選ばない（{ticketName}の報酬がないステージ）
              </button>
            </li>
          )}
          {rewards.map((r) => {
            const picked = reward !== null && reward.requiredPoints === r.requiredPoints;
            const isTicket = r.tickets > 0;
            return (
              <li key={r.requiredPoints + "-" + r.name}>
                <button
                  type="button"
                  aria-pressed={picked}
                  onClick={() => choose(r)}
                  className={"flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md border-2 px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-brand-blue " + (
                    picked ? "border-notebook-red bg-[#fff4f1]" : isTicket ? "border-notebook-red/40 bg-white hover:bg-[#fff4f1]" : "border-transparent bg-white hover:bg-[#fffaf0]"
                  )}
                >
                  <Image src={r.image} alt="" width={32} height={32} className="size-7 shrink-0" unoptimized={r.image.endsWith(".svg")} />
                  <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-sm font-bold">
                    <span className="break-words">{rewardLabel(r)}</span>
                    <span className="whitespace-nowrap text-xs font-extrabold text-notebook-muted tabular-nums">{r.requiredPoints.toLocaleString()}{unit}</span>
                  </span>
                  {isDefaultReward(r) && <span className="shrink-0 rounded-full bg-notebook-beige px-1.5 py-0.5 text-[0.65rem] font-bold text-notebook-muted">初期値</span>}
                  {picked && <span aria-hidden="true" className="shrink-0 text-sm font-extrabold text-notebook-red">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-1.5 text-xs text-notebook-muted">
        {custom
          ? "選んだ「" + (reward ? rewardLabel(reward) : "") + "」までの1日の目安を出します。"
          : def
            ? "はじめは" + ticketName + "です。押すと、ほしい報酬に変えられます。"
            : "このステージには" + ticketName + "の報酬がないので、目標を選ぶと1日の目安が出ます。"}
      </p>
    </div>
  );
}

// 繰り返し報酬（最後の到達報酬のあと、決まったポイントごとにもらえる）と、ほしいセット数の入力
// 交換札のノルマとは別枠。セット数が空なら、報酬の紹介だけを出す
function RepeatRewardBox({ stage, current, sets, onChange, rq, unit, inputId, ticketLabel }: {
  stage: Stage;
  current: number;
  sets: number;
  onChange: (sets: number) => void;
  rq: RepeatQuota | null;
  unit: string;
  inputId: string;
  ticketLabel: string;
}) {
  const repeat = stage.repeat;
  if (!repeat) return null;
  const earned = repeatSetsEarned(repeat, current);
  // 次の1回まであと何ポイントか（繰り返しが始まる前は、始まるポイント＋1回分まで）
  const nextAt = repeatGoalPoints(repeat, earned + 1);
  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-brand-yellow bg-[#fffbea] p-3">
      <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[#7a5a00]">
        <span aria-hidden="true">🔁</span>繰り返し報酬
      </h4>
      <p className="mb-2 text-xs text-notebook-muted">最後の報酬のあとも、何度でももらえます（{ticketLabel}のノルマには入りません）</p>
      <div className="flex items-center gap-2 rounded-lg border border-brand-yellow/70 bg-white px-2 py-1.5">
        <span className="relative shrink-0">
          <Image src={repeat.image} alt="" width={40} height={40} className="size-9" unoptimized={repeat.image.endsWith(".svg")} />
          {repeat.amount > 1 && (
            <span className="absolute -right-1.5 -bottom-1 text-xs font-extrabold text-[#5a4630] [text-shadow:0_0_2px_#fff,0_0_2px_#fff,0_0_2px_#fff]">{repeat.amount}</span>
          )}
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block text-base font-extrabold">{repeat.name}</span>
          <span className="block text-xs font-bold text-notebook-muted tabular-nums">{repeat.startPoints.toLocaleString()}{unit}のあと、{repeat.interval.toLocaleString()}{unit}ごと</span>
        </span>
        {earned > 0 && <span className="shrink-0 rounded-full bg-notebook-green px-2 py-0.5 text-xs font-bold text-white">✓ {earned}回</span>}
      </div>
      <p className="mt-1.5 text-right text-xs font-bold text-notebook-muted tabular-nums">次の1回まで あと{(nextAt - current).toLocaleString()}{unit}</p>

      {/* 無限回収したい人向け：何セットほしいか */}
      <div className="mt-3">
        <label htmlFor={inputId} className="block text-xs font-bold">何セットほしい？</label>
        <p className="text-xs text-notebook-muted">1セット＝{repeat.name}を1回もらうこと</p>
        <div className="mt-1 flex items-stretch gap-2">
          <button type="button" aria-label="1セット減らす" disabled={sets <= 0} onClick={() => onChange(Math.max(0, sets - 1))} className="grid min-h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-brand-yellow bg-white text-xl font-extrabold text-[#7a5a00] hover:bg-[#fff6d9] focus-visible:outline-2 focus-visible:outline-brand-blue disabled:cursor-default disabled:opacity-40">−</button>
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-sm border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-blue">
            <input
              id={inputId}
              type="number"
              inputMode="numeric"
              min="0"
              value={sets === 0 ? "" : sets}
              placeholder="0"
              onChange={(e) => onChange(toCount(e.target.value))}
              className="min-h-12 w-full min-w-0 bg-transparent text-center text-2xl font-bold outline-none"
            />
            <span className="shrink-0 font-bold text-notebook-muted">セット</span>
          </div>
          <button type="button" aria-label="1セット増やす" onClick={() => onChange(sets + 1)} className="grid min-h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-brand-yellow bg-brand-yellow text-xl font-extrabold text-[#5a4630] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-brand-blue">＋</button>
        </div>
        {rq ? (
          <div className="mt-3 rounded-lg bg-white p-3 text-center" role="status">
            <p className="text-xs font-bold">{rq.sets}セット（{repeat.name.replace(/×\d+$/, "")}×{rq.totalAmount.toLocaleString()}）の1日の目安</p>
            {rq.rest === 0 ? (
              <p className="mt-1 text-lg font-extrabold text-notebook-green">✓ {rq.sets}セット分たまっています</p>
            ) : (
              <>
                <p className="text-3xl font-extrabold text-[#b07d00]">{rq.dailyQuota.toLocaleString()}<span className="ml-1 text-base">{unit}</span></p>
                <p className="text-xs text-notebook-muted tabular-nums">目標 {rq.goal.toLocaleString()}{unit}まで あと{rq.rest.toLocaleString()}{unit}／残り{rq.remainingDays}日</p>
              </>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xs text-notebook-muted">たくさん集めたい人は、セット数を入れると1日の目安が出ます。</p>
        )}
      </div>
    </div>
  );
}

// ステージ1つ分の結果（1日ノルマ）の小さな表示
function StageQuotaBadge({ q, unit, ticketName }: { q: StageQuota; unit: string; ticketName: string }) {
  if (q.status === "preparing") return <span className="text-notebook-muted">報酬は準備中</span>;
  if (q.status === "noTicket") return <span className="text-notebook-muted">{ticketName}なし</span>;
  if (q.status === "done") return <span className="font-bold text-notebook-green">✓ 達成</span>;
  return (
    <span className="font-extrabold whitespace-nowrap text-notebook-red">
      {q.dailyQuota.toLocaleString()}<span className="ml-0.5 text-xs">{unit}</span>
    </span>
  );
}

export function StageQuotaCalc({ event }: { event: StageEvent }) {
  const unit = unitOf(event);
  const ticket = event.ticket;
  // 入力内容をブラウザに保存するときの名前（ほかのツールと同じく、イベントごとに分ける）
  const STORAGE_KEY = `toupazu-point-calc:${event.slug}`;
  const [days, setDays] = useState(() => listEventDates(event.start, event.end).map((date) => ({ date, playable: true })));
  const [points, setPoints] = useState<number[]>(() => event.stages.map(() => 0)); // ステージごとの今のステージポイント
  const [repeatSets, setRepeatSets] = useState<number[]>(() => event.stages.map(() => 0)); // ステージごとの、繰り返し報酬をほしいセット数
  const [goals, setGoals] = useState<(number | null)[]>(() => event.stages.map(() => null)); // ステージごとに選んだ目標の到達ポイント（null は初期値の交換札）
  const [tickets, setTickets] = useState(0); // 持っている交換札
  const [activeTab, setActiveTab] = useState(0); // 開いているステージのタブ（0 から数える）
  const [loaded, setLoaded] = useState(false); // 保存データを読み終わったか
  const [shareBusy, setShareBusy] = useState(false); // 画像つき共有の準備中
  const [shareHint, setShareHint] = useState(""); // 画像つき共有のお知らせ
  const [includeResult, setIncludeResult] = useState(true); // 共有リンクに自分の結果を入れるか
  const now = useNow();
  const today = now ? toTokyoDate(now) : "";

  // 前回ブラウザに保存した内容を読み込む（PHPの $_COOKIE を読むイメージ）
  // サーバーには保存データがないので、画面を出したあとに一度だけ読む
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const todayStr = toTokyoDate(new Date());
    let saved: Record<string, string> = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    } catch {
      saved = {};
    }
    // 共有URLに値があればURLを優先。なければ前回ブラウザに保存した内容を使う
    const params = new URLSearchParams(window.location.search);
    const hasUrl = params.has("tickets") || params.has("stages") || params.has("days") || params.has("goals");
    const pick = (name: string) => (hasUrl ? params.get(name) : saved[name] ?? null);

    const ticketsParam = pick("tickets");
    if (ticketsParam) setTickets(toCount(ticketsParam));
    const stagesParam = pick("stages");
    if (stagesParam) {
      const list = stagesParam.split(",");
      setPoints((prev) => prev.map((_, i) => toCount(list[i])));
    }
    // 繰り返し報酬のセット数（前のバージョンの保存データ・共有リンクにはないので、なければ 0 のまま）
    const repeatParam = pick("repeat");
    if (repeatParam) {
      const list = repeatParam.split(",");
      setRepeatSets((prev) => prev.map((_, i) => toCount(list[i])));
    }
    // ステージごとの目標（前のバージョンの保存データ・共有リンクにはないので、なければ初期値の交換札のまま）
    // 共有リンクで開いたときは、リンクに goals がなければ初期値に戻す（送った人の画面と同じにする）
    const goalsParam = pick("goals");
    setGoals(() => {
      const parsed = parseStageGoals(goalsParam, event.stages.length);
      return event.stages.map((st, i) => (resolveStageGoal(st, parsed[i]).custom ? parsed[i] : null));
    });
    const tab = toCount(saved.tab);
    if (tab < event.stages.length) setActiveTab(tab);
    const daysParam = pick("days");
    // プレイする日：保存がなければ、今日から後の日だけを選んだ状態にする（ほかのツールと同じ）
    setDays((prev) => prev.map((day, i) => ({ ...day, playable: daysParam ? daysParam[i] === "1" : day.date >= todayStr })));
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ステージの中身はページを開いている間は変わらない
  }, [STORAGE_KEY, event.stages.length]);

  // 入力が変わるたびにブラウザへ保存（読み込みが終わる前は保存しない）
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tickets: String(tickets),
          stages: points.join(","),
          days: days.map((day) => (day.playable ? "1" : "0")).join(""),
          tab: String(activeTab),
          repeat: repeatSets.join(","),
          goals: formatStageGoals(goals),
        }),
      );
    } catch {
      // プライベートモードなどで保存できないときは、入力の復元を諦める
    }
  }, [loaded, tickets, points, days, activeTab, repeatSets, goals, STORAGE_KEY]);

  const result = calcStageQuotas(event, points, tickets, days, goals);
  // まだ解放されていないステージか（時刻がわかるまでは、解放済みとして出す）
  const isLocked = (openAt: string) => (now ? now < new Date(openAt) : false);
  const setPoint = (index: number, value: number) => setPoints((prev) => prev.map((p, i) => (i === index ? value : p)));
  const setRepeatSet = (index: number, value: number) => setRepeatSets((prev) => prev.map((n, i) => (i === index ? value : n)));
  const setGoal = (index: number, value: number | null) => setGoals((prev) => prev.map((g, i) => (i === index ? value : g)));
  // 目標を交換札から変えたステージがあるか（「あなたの目標」の説明文を変える）
  const hasCustomGoal = result.stages.some((s) => s.goalCustom && s.status !== "preparing");
  // 繰り返し報酬のセット数の結果（交換札のノルマとは別。セット数が 0 のステージは null）
  const repeatResults = event.stages.map((s, i) => calcRepeatQuota(s, repeatSets[i] ?? 0, points[i] ?? 0, days));
  const repeatRows = result.stages.flatMap((s, i) => (repeatResults[i] ? [{ s, i, rq: repeatResults[i] }] : []));

  // イベントの状態（開催前・開催中・終了）
  const start = new Date(event.start);
  const end = new Date(event.end);
  let status = "";
  if (now && now < start) status = "開催前";
  else if (now && now > end) status = "終了";
  else if (now) {
    const diff = end.getTime() - now.getTime();
    status = `開催中（残り${Math.floor(diff / 86400000)}日${Math.floor((diff % 86400000) / 3600000)}時間）`;
  }
  const exchangeText = event.rewardEnd ? `交換は${formatEnd(event.rewardEnd)}まで` : "";
  const exchangeOver = Boolean(now && event.rewardEnd && now > end);
  const startHour = Number(event.start.slice(11, 13));
  const endHour = Number(event.end.slice(11, 13));
  const remainingDaysAll = days.reduce((sum, day, i) => sum + (day.playable ? (i === 0 || i === days.length - 1 ? 0.5 : 1) : 0), 0);

  // タブを ← → キーでも切り替えられるようにする（キーボードで使う人向け）
  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (activeTab + (e.key === "ArrowRight" ? 1 : -1) + result.stages.length) % result.stages.length;
    setActiveTab(next);
    document.getElementById(`stage-tab-${next}`)?.focus();
  };

  const q = result.stages[activeTab];
  const stage = q?.stage;
  const locked = stage ? isLocked(stage.openAt) : false;

  // 共有テキスト（ノルマがあるステージだけ並べる）
  const todoLines = result.stages
    .filter((s) => s.status === "todo")
    .map((s) => `・${stageLabel(s.stage)}：1日${s.dailyQuota.toLocaleString()}${unit}${s.goalCustom && s.goalReward ? `（${rewardLabel(s.goalReward)}まで）` : ""}`);
  const shareBody = [
    `ぱずぎりイベント【${event.name}】`,
    result.ticketsNeeded === 0 ? `${ticket.name}は${ticket.required}枚そろいました！` : `${ticket.name}：あと${result.ticketsNeeded}枚`,
    ...todoLines,
    // 繰り返し報酬のセット数を入れた人だけ、別枠で足す
    ...(repeatRows.length > 0 ? ["【繰り返し報酬】"] : []),
    ...repeatRows.map(({ s, rq }) => `・${stageLabel(s.stage)} ${rq.sets}セット：${rq.rest === 0 ? "達成" : `1日${rq.dailyQuota.toLocaleString()}${unit}`}`),
  ].join("\n");
  // 共有リンク。結果を入れると、開いたときに同じ入力になり、カード画像も結果入りになる
  const params = new URLSearchParams({
    tickets: String(tickets),
    stages: points.join(","),
    days: days.map((day) => (day.playable ? "1" : "0")).join(""),
  });
  // 繰り返し報酬のセット数は、入れた人だけリンクに足す（今までのリンクの形は変えない）
  if (repeatSets.some((n) => n > 0)) params.set("repeat", repeatSets.join(","));
  // 目標を初期値から変えたステージがあるときだけ、リンクに足す（今までのリンクの形は変えない）
  const goalsParam = formatStageGoals(goals);
  if (goalsParam) params.set("goals", goalsParam);
  const pageUrl = `${site.url}/point-calc/${event.slug}`;
  const shareUrl = includeResult ? `${pageUrl}?${params}` : pageUrl;
  const shareText = `${shareBody}\n${includeResult ? "▼表で確認する" : "▼ノルマ計算ツール"}\n${shareUrl}`;

  // 「画像つきで共有」：結果のカード画像と共有テキストを一緒に渡す（ほかのイベントと同じ）
  const resultCardFilename = `${event.slug}-result.png`;
  const imageShareText = includeResult ? shareText : `ぱずぎりイベント【${event.name}】\n${shareUrl}`;
  const handleShareImage = async () => {
    if (shareBusy) return;
    setShareBusy(true);
    setShareHint("");
    try {
      const res = await fetch(`/point-calc/${event.slug}/share-image?${params}`);
      if (!res.ok) throw new Error("カード画像を作れませんでした");
      const blob = await res.blob();
      const file = new File([blob], resultCardFilename, { type: "image/png" });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file], text: imageShareText })) {
        try {
          await navigator.share({ files: [file], text: imageShareText });
          sendGAEvent("event", "share", { method: "image_share" });
        } catch (error) {
          if (!(error instanceof Error && error.name === "AbortError")) throw error;
        }
        return;
      }
      await saveScheduleImage(blob, resultCardFilename);
      await navigator.clipboard?.writeText(imageShareText);
      setShareHint("画像を保存し、共有する文章をコピーしました。X や LINE に画像を付けて、文章を貼り付けてください。");
      sendGAEvent("event", "share", { method: "image_share_fallback" });
    } catch {
      setShareHint("共有できませんでした。もう一度試すか、下のボタンで文章だけ共有してください。");
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <>
      <SiteHeader />

      <main className="mx-auto w-full max-w-2xl space-y-5 px-5 pb-8 text-sm leading-relaxed">
        {exchangeOver && (
          <p role="alert" className="mt-5 rounded-sm border-2 border-notebook-red bg-notebook-red px-4 py-3 text-center text-base font-extrabold text-white">
            イベントは終了しました。<br />
            {exchangeText}
          </p>
        )}
        <div className="px-1 pt-6 pb-1">
          <h1 className="mt-2 flex flex-col items-center justify-center gap-2 text-center text-2xl leading-relaxed font-extrabold sm:flex-row sm:gap-3">
            <Image src="/to-top.svg" alt="" width={178} height={158} className="h-12 w-auto shrink-0" unoptimized />
            <span>ぱずぎり<br className="sm:hidden" /> イベントノルマ計算ツール</span>
          </h1>
          <p className="mt-3 text-center text-xs text-notebook-muted">入力内容は、お使いの端末のブラウザにだけ保存されます。</p>
        </div>

        {/* イベントの情報 */}
        <section className={`rounded-2xl border-4 bg-notebook-paper px-3 py-5 shadow-[0_4px_8px_rgba(90,70,48,0.3)] sm:p-5 ${categoryColors[event.category]?.frame ?? "border-notebook-line"}`}>
          <p className={`inline-block rounded-sm px-2 py-1 text-xs font-bold ${categoryColors[event.category]?.label ?? "bg-notebook-beige text-notebook-muted"}`}>{event.category}</p>
          <h2 className="mt-3 text-2xl font-extrabold tracking-widest">{event.name}</h2>
          <p className="mt-1 text-xs text-notebook-muted">
            {formatPeriodParts(event.start, event.end).map((part) => <span key={part} className="inline-block">{part}</span>)}
          </p>
          {status && <p className="mt-3 inline-block -rotate-2 rounded-sm border border-notebook-red px-2 py-1 text-xs font-bold text-notebook-red">{status}</p>}
          {exchangeText && <p className="mt-3 text-sm font-extrabold text-notebook-red">⚠ {exchangeText}</p>}
          <p className="mt-3 rounded-sm bg-notebook-beige p-3 text-xs leading-relaxed text-notebook-muted">
            ステージごとにステージポイントがたまり、到達すると報酬がもらえます（ポイントはほかのステージに移せません）。
            報酬の「{ticket.name}」を{ticket.required}枚集めると、交換所で{ticket.goal ?? "報酬"}と交換できます。
          </p>
        </section>

        {/* 01 持っている交換札（タブの外） */}
        <section className={cardClass}>
          <CardTitle no="01" color="bg-brand-blue"><label htmlFor="owned-tickets">所持{ticket.name}</label></CardTitle>
          <div className="flex items-center gap-3">
            <Image src={ticket.image} alt="" width={48} height={48} className="size-12 shrink-0" unoptimized={ticket.image.endsWith(".svg")} />
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-sm border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-blue">
              <input
                id="owned-tickets"
                type="number"
                inputMode="numeric"
                min="0"
                value={tickets === 0 ? "" : tickets}
                placeholder="0"
                onChange={(e) => setTickets(toCount(e.target.value))}
                className="min-h-14 w-full min-w-0 bg-transparent text-2xl font-bold outline-none"
              />
              <span className="shrink-0 font-bold whitespace-nowrap text-notebook-muted">/ {ticket.required}枚</span>
            </div>
          </div>
          {/* 集めた枚数を、はんこのような丸で見せる */}
          <p className="mt-3 flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: ticket.required }, (_, i) => (
              <span key={i} className={`grid size-7 place-items-center rounded-full border-2 text-xs font-extrabold ${i < tickets ? "border-notebook-red bg-notebook-red text-white" : "border-dashed border-notebook-line bg-white text-notebook-line"}`}>
                {i < tickets ? "札" : i + 1}
              </span>
            ))}
          </p>
          <p className="mt-2 text-xs text-notebook-muted">ゲーム内の交換所の右上に出ている枚数を入れてください。</p>
          {/* 交換札の枚数は交換所の右上にあるので、その場所の切り抜きを添える */}
          <figure className="mt-3">
            <Image
              src="/images/koukanfuda-location.png"
              alt="交換所の画面。右上に持っている交換札の枚数があり、左に五虎退(ほうき係)がいます"
              width={1179}
              height={890}
              className="h-auto w-full max-w-sm rounded-lg border border-notebook-line"
              unoptimized
            />
            <figcaption className="mt-1 text-xs text-notebook-muted">交換所の右上に、持っている{ticket.name}の枚数が出ています。左が五虎退(ほうき係)です。</figcaption>
          </figure>
        </section>

        {/* 02 ステージのタブ。縦に並べると長いので、押したステージだけを出す */}
        <section aria-labelledby="stages" className={cardClass}>
          <CardTitle no="02" color="bg-notebook-red" right={<span className="hidden text-xs font-bold text-notebook-green sm:inline">タブで切り替え</span>}>
            <span id="stages">今のステージポイント</span>
          </CardTitle>
          {/* スマホではタブを横にスクロール（ページ全体は横に動かない） */}
          <div role="tablist" aria-label="ステージ" onKeyDown={onTabKeyDown} className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pt-2 sm:mx-0 sm:px-0">
            {result.stages.map((s, i) => {
              const active = i === activeTab;
              const tabLocked = isLocked(s.stage.openAt);
              return (
                <button
                  key={s.stage.no}
                  id={`stage-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="stage-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(i)}
                  aria-label={`${stageLabel(s.stage)}${tabLocked ? "（解放前）" : ""}${s.status === "done" ? "（達成）" : ""}`}
                  className={`relative -mb-0.5 flex min-h-14 min-w-13 shrink-0 flex-col items-center justify-center rounded-t-xl border-2 px-2 pt-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue ${
                    active
                      ? "z-10 border-notebook-red border-b-white bg-white text-notebook-red"
                      : tabLocked
                        ? "border-notebook-line bg-notebook-beige text-notebook-muted"
                        : "border-notebook-line bg-[#fffaf0] text-[#5a4630] hover:bg-white"
                  }`}
                >
                  <span className="text-lg leading-none font-extrabold">{s.stage.no}</span>
                  {/* 数字の下の小さな印：解放前は鍵、交換札をもらい終えたら緑のチェック */}
                  <span aria-hidden="true" className={`mt-0.5 h-3 text-[0.65rem] leading-none font-extrabold ${s.status === "done" ? "text-notebook-green" : ""}`}>
                    {tabLocked ? "🔒" : s.status === "done" ? "✓" : ""}
                  </span>
                </button>
              );
            })}
          </div>

          {q && stage && (
            <div role="tabpanel" id="stage-panel" aria-labelledby={`stage-tab-${activeTab}`} className="relative rounded-xl rounded-tl-none border-2 border-notebook-red bg-white p-3 sm:p-4">
              <p className="text-xs font-bold text-notebook-muted">ステージ{stage.no}</p>
              <h3 className="text-xl font-extrabold tracking-wider">{stage.name || <span className="text-notebook-muted">名前は準備中</span>}</h3>
              <p className={`mt-1 text-xs font-bold ${locked ? "text-notebook-red" : "text-notebook-muted"}`}>
                {locked ? `🔒 ${formatStart(stage.openAt)}に解放` : `${formatStart(stage.openAt)}から遊べます`}
              </p>

              {locked ? (
                <p className="mt-3 rounded-sm bg-notebook-beige p-3 text-xs text-notebook-muted">まだ解放されていません。解放されたら、ステージポイントを入れてください。</p>
              ) : (
                <div className="mt-3">
                  <label htmlFor={`stage-points-${activeTab}`} className="text-xs font-bold">ステージポイント</label>
                  <div className="mt-1 flex items-center gap-3 rounded-sm border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-blue">
                    <input
                      id={`stage-points-${activeTab}`}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={q.current === 0 ? "" : q.current}
                      placeholder="0"
                      onChange={(e) => setPoint(activeTab, toCount(e.target.value))}
                      className="min-h-14 w-full min-w-0 bg-transparent text-2xl font-bold outline-none"
                    />
                    <span className="text-notebook-muted">{unit}</span>
                  </div>
                </div>
              )}

              {/* このステージの結果 */}
              <div className="mt-3 rounded-lg border border-dashed border-notebook-red/60 bg-[#fffaf5] p-3 text-center">
                {q.status === "todo" && (
                  <>
                    <p className="text-xs font-bold">このステージの1日の目安</p>
                    {q.goalCustom && q.goalReward && (
                      <p className="mt-1 inline-block max-w-full truncate rounded-full border border-notebook-red bg-white px-2 py-0.5 text-xs font-bold text-notebook-red">🎯 目標：{rewardLabel(q.goalReward)}</p>
                    )}
                    <p className="text-3xl font-extrabold text-notebook-red">{q.dailyQuota.toLocaleString()}<span className="ml-1 text-base">{unit}</span></p>
                    <p className="text-xs text-notebook-muted">目標 {q.goal?.toLocaleString()}{unit}まで あと{q.rest.toLocaleString()}{unit}／残り{q.remainingDays}日</p>
                  </>
                )}
                {q.status === "done" && (
                  q.goalCustom && q.goalReward ? (
                    <p className="font-extrabold text-notebook-green">✓ 目標の「{rewardLabel(q.goalReward)}」まで届きました</p>
                  ) : (
                    <p className="font-extrabold text-notebook-green">
                      {q.ticketsLeft === 0 ? `✓ このステージの${ticket.name}はもらえました` : `✓ ${ticket.name}は足りています`}
                    </p>
                  )
                )}
                {q.status === "noTicket" && <p className="text-xs font-bold text-notebook-muted">このステージには{ticket.name}の報酬がありません。</p>}
                {q.status === "preparing" && <p className="font-bold text-notebook-muted">報酬は準備中です。わかりしだい追加します。</p>}
              </div>

              {/* 目標の報酬を選ぶ欄（報酬が準備中のステージには出さない） */}
              {stage.rewards.length > 0 && (
                <StageGoalSelect
                  stage={stage}
                  selected={goals[activeTab] ?? null}
                  onChange={(v) => setGoal(activeTab, v)}
                  unit={unit}
                  selectId={"stage-goal-" + activeTab}
                  ticketName={ticket.name}
                />
              )}

              {stage.rewards.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-2 text-xs font-extrabold">ステージポイントの報酬</h4>
                  <StageRewardList rewards={stage.rewards} current={q.current} goal={q.goal} unit={unit} ticketName={ticket.name} />
                </div>
              )}

              <RepeatRewardBox
                stage={stage}
                current={q.current}
                sets={repeatSets[activeTab] ?? 0}
                onChange={(n) => setRepeatSet(activeTab, n)}
                rq={repeatResults[activeTab]}
                unit={unit}
                inputId={`repeat-sets-${activeTab}`}
                ticketLabel={ticket.name}
              />

              {/* 前後のステージへ */}
              <div className="mt-4 flex justify-between gap-2">
                <button type="button" disabled={activeTab === 0} onClick={() => setActiveTab(activeTab - 1)} className={`${smallButtonClass} px-3 disabled:invisible`}>← ステージ{activeTab}</button>
                <button type="button" disabled={activeTab === result.stages.length - 1} onClick={() => setActiveTab(activeTab + 1)} className={`${smallButtonClass} px-3 disabled:invisible`}>ステージ{activeTab + 2} →</button>
              </div>
            </div>
          )}
          <p className="mt-3 text-xs text-notebook-muted">タブを切り替えても、入れた数字は残ります。交換札のノルマには、繰り返し報酬は入れていません（ほしいセット数を入れると、別枠で目安が出ます）。</p>
        </section>

        {/* 03 プレイする日（ほかのツールと同じ） */}
        <section aria-labelledby="playable-days" className={cardClass}>
          <CardTitle no="03" color="bg-notebook-green"><span id="playable-days">プレイする日</span></CardTitle>
          <p className="mb-3 rounded-sm bg-notebook-beige p-3 text-xs leading-relaxed text-notebook-muted">
            ※初日（{startHour}時開始）と最終日（{endHour}時終了）は、遊べる時間が短いため半日（0.5日）として計算します。
            ステージの残り日数は、そのステージが解放された日から数えます。
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDays(days.map((day) => ({ ...day, playable: true })))} className={smallButtonClass}>全選択</button>
            <button type="button" onClick={() => setDays(days.map((day) => ({ ...day, playable: false })))} className={smallButtonClass}>全解除</button>
            <button type="button" onClick={() => setDays(days.map((day, i) => ({ ...day, playable: i !== days.length - 1 })))} className={smallButtonClass}>最終日以外</button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {days.map((day, i) => (
              <label key={day.date} className="min-w-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={day.playable}
                  onChange={(e) => setDays(days.map((d, j) => (j === i ? { ...d, playable: e.target.checked } : d)))}
                  className="peer sr-only"
                />
                <span className={`relative flex min-h-14 flex-row items-center gap-x-3 rounded-md border-2 px-3 py-2 transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-blue sm:min-h-20 sm:flex-col sm:justify-center sm:gap-x-0 sm:px-1 ${
                  day.playable
                    ? "border-notebook-green bg-white text-notebook-green shadow-md"
                    : "border-notebook-line bg-notebook-beige text-notebook-muted brightness-[0.85] grayscale"
                } ${day.date === today ? "ring-2 ring-notebook-red ring-offset-2 ring-offset-notebook-paper" : ""}`}>
                  <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full text-sm font-extrabold sm:mb-1 ${day.playable ? "bg-notebook-green text-white" : "border-2 border-notebook-line bg-white"}`}>
                    {day.playable ? "✓" : ""}
                  </span>
                  <span className="flex flex-col leading-tight sm:items-center">
                    <span className="text-lg font-extrabold">{formatDate(day.date)}<span className="text-xs">（{weekdayOf(day.date)}）</span></span>
                    {i === 0 && <span className="text-xs whitespace-nowrap">({startHour}時開始)</span>}
                    {i === days.length - 1 && <span className="text-xs whitespace-nowrap">({endHour}時終了)</span>}
                    {day.date === today && <span className="text-xs font-bold whitespace-nowrap">(今日)</span>}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-right text-xs text-notebook-green">✓ 選んだ日だけでノルマを計算（全体で{remainingDaysAll}日）</p>
        </section>

        {/* 結果：朱色の二重枠で、いちばん目立たせる */}
        <section className="rounded-2xl border-4 border-double border-notebook-red bg-white px-3 py-5 shadow-[0_4px_8px_rgba(90,70,48,0.3)] sm:p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-notebook-line pb-3">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-notebook-red text-xs font-bold text-white">✓</span>
            <h2 className="text-base font-extrabold">あなたの目標</h2>
            <span aria-hidden="true" className="ml-auto -rotate-6 border-2 border-notebook-red px-1 text-xs font-bold text-notebook-red">目安</span>
          </div>
          <div className="pb-5 text-center">
            <p className="font-bold">{ticket.goal ? `${ticket.goal}まで ` : ""}{ticket.name}</p>
            <p className="my-2 text-4xl leading-tight font-extrabold text-notebook-red sm:text-5xl">
              {result.ticketsNeeded === 0 ? "交換できます！" : <>あと{result.ticketsNeeded}<span className="ml-1 text-lg">枚</span></>}
            </p>
            <p className="text-xs text-notebook-muted">
              持っている{ticket.name}：{tickets}枚／ステージでまだもらえる{ticket.name}：{result.ticketsObtainable}枚
            </p>
            {result.ticketsNeeded > result.ticketsObtainable && result.preparingCount > 0 && (
              <p className="mt-2 text-xs font-bold text-[#7a5a00]">残りは、報酬が準備中のステージ（{result.preparingCount}つ）でもらえる見込みです。</p>
            )}
            {result.ticketsNeeded > result.ticketsObtainable && result.preparingCount === 0 && (
              <p className="mt-2 text-xs font-bold text-notebook-red">登録されている報酬だけでは、{ticket.name}が足りません。</p>
            )}
          </div>

          <h3 className="border-t border-dashed border-notebook-line pt-4 text-center text-sm font-extrabold">ステージごとの1日の目安</h3>
          <p className="mt-1 mb-3 text-center text-xs text-notebook-muted">
            {hasCustomGoal
              ? `（選んだ目標の報酬までの残り ÷ そのステージの残り日数。目標を変えていないステージは${ticket.name}まで）`
              : `（${ticket.name}の報酬までの残り ÷ そのステージの残り日数）`}
          </p>
          <ul className="divide-y divide-notebook-line overflow-hidden rounded-lg border border-notebook-line">
            {result.stages.map((s, i) => {
              const rowLocked = isLocked(s.stage.openAt);
              return (
                <li key={s.stage.no}>
                  {/* 行を押すと、そのステージのタブを開く */}
                  <button
                    type="button"
                    onClick={() => { setActiveTab(i); document.getElementById("stages")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                    className={`flex min-h-12 w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#fffaf0] focus-visible:outline-2 focus-visible:outline-brand-blue ${i === activeTab ? "bg-[#fff4f1]" : "bg-white"}`}
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-notebook-beige text-xs font-extrabold">{s.stage.no}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{stageLabel(s.stage)}</span>
                      {s.goalCustom && s.goalReward && s.status !== "preparing" && (
                        <span className="block truncate text-xs font-bold text-notebook-red">🎯 {rewardLabel(s.goalReward)}</span>
                      )}
                      <span className="block text-xs text-notebook-muted tabular-nums">
                        {rowLocked
                          ? `🔒 ${formatStart(s.stage.openAt)}から`
                          : s.goal !== null
                            ? `${s.current.toLocaleString()} / ${s.goal.toLocaleString()}${unit}（残り${s.remainingDays}日）`
                            : `${s.current.toLocaleString()}${unit}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-sm"><StageQuotaBadge q={s} unit={unit} ticketName={ticket.name} /></span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* 繰り返し報酬（セット数を入れたステージだけ。交換札のノルマとは別枠） */}
          {repeatRows.length > 0 && (
            <div className="mt-5 rounded-xl border-2 border-dashed border-brand-yellow bg-[#fffbea] p-3">
              <h3 className="text-center text-sm font-extrabold text-[#7a5a00]">🔁 繰り返し報酬の1日の目安</h3>
              <p className="mt-1 mb-3 text-center text-xs text-notebook-muted">（交換札のノルマとは別。入れたセット数までの残り ÷ 残り日数）</p>
              <ul className="divide-y divide-brand-yellow/50 overflow-hidden rounded-lg border border-brand-yellow/70 bg-white">
                {repeatRows.map(({ s, i, rq }) => (
                  <li key={s.stage.no}>
                    <button
                      type="button"
                      onClick={() => { setActiveTab(i); document.getElementById("stages")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                      className="flex min-h-12 w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#fffaf0] focus-visible:outline-2 focus-visible:outline-brand-blue"
                    >
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#fff6d9] text-xs font-extrabold text-[#7a5a00]">{s.stage.no}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{stageLabel(s.stage)}<span className="ml-1 text-xs text-[#7a5a00]">{rq.sets}セット</span></span>
                        <span className="block text-xs text-notebook-muted tabular-nums">
                          {rq.current.toLocaleString()} / {rq.goal.toLocaleString()}{unit}（残り{rq.remainingDays}日）
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-sm">
                        {rq.rest === 0
                          ? <span className="font-bold text-notebook-green">✓ 達成</span>
                          : <span className="font-extrabold whitespace-nowrap text-[#b07d00]">{rq.dailyQuota.toLocaleString()}<span className="ml-0.5 text-xs">{unit}</span></span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-4 bg-notebook-beige p-2 text-center text-xs text-notebook-muted">無理せず、あなたのペースで。</p>
        </section>

        {/* 結果を文章で共有 */}
        <section className="px-1 py-2">
          <h2 className="mb-3 text-center text-base font-extrabold">結果を共有</h2>
          <div className="mb-3 text-center">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={includeResult}
                onChange={(e) => setIncludeResult(e.target.checked)}
                className="size-5 accent-notebook-red"
              />
              結果をリンクに入れる
            </label>
            <p className="text-xs text-notebook-muted">
              {includeResult ? "リンクを開くと同じ入力で計算ツールが開きます" : "リンクを開くとリセットされた計算ツールが開きます"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => { void handleShareImage(); }}
            disabled={shareBusy}
            className="mb-3 flex min-h-14 w-full flex-col items-center justify-center rounded-xl bg-notebook-red px-3 text-base font-extrabold text-white shadow-md hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-60"
          >
            {shareBusy ? "画像を作っています…" : "画像つきで共有"}
          </button>
          {shareHint && (
            <p role="status" className="mb-3 rounded-sm border border-brand-yellow bg-[#fff6d9] px-3 py-2 text-center text-xs font-bold text-[#7a5a00]">
              {shareHint}
            </p>
          )}
          <p className="mb-2 text-center text-xs text-notebook-muted">テキストで共有</p>
          <div className="grid grid-cols-2 gap-3">
            <a href={`https://line.me/R/share?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" onClick={() => sendGAEvent("event", "share", { method: "LINE" })} className="flex min-h-12 items-center justify-center rounded-xl bg-notebook-green px-3 text-sm font-bold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">LINEで共有</a>
            <a href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" onClick={() => sendGAEvent("event", "share", { method: "X" })} className="flex min-h-12 items-center justify-center rounded-xl bg-[#3d3b37] px-3 text-sm font-bold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">Xで共有</a>
          </div>
          <button type="button" onClick={() => { sendGAEvent("event", "share", { method: "その他" }); void navigator.share?.({ text: shareText }); }} className="mt-2 min-h-11 w-full cursor-pointer text-xs text-notebook-muted underline underline-offset-4 hover:text-notebook-red focus-visible:outline-2 focus-visible:outline-brand-blue">その他で共有</button>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

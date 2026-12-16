// 画面確認用の仮イベント。開発中（npm run dev）だけ /point-calc/sample-point-reach で開ける
// 本番のページ・一覧・サイトマップには出ない（eventSource.ts の getEventBySlug を参照）
// 報酬の名前・ポイントはすべて仮。本物のデータではない（いちばん下の「絵巻船の大掃除」だけは、本物のデータの下書き）
import type { EventData } from "./events";

export const sampleEvents: EventData[] = [
  {
    slug: "sample-point-reach",
    name: "（仮）ポイント到達型の見本",
    type: "milestone",
    category: "大討伐",
    start: "2026-11-18T15:00:00+09:00",
    end: "2026-12-02T13:00:00+09:00",
    milestones: [
      { name: "小判×1000", requiredPoints: 1000, image: "/rewards/icons/koban.svg", amount: 1000 },
      { name: "経験値の書・小×5", requiredPoints: 3000, image: "/rewards/icons/exp-book-small.svg", amount: 5 },
      { name: "11月召喚チケット", requiredPoints: 6000, image: "/rewards/icons/summon-ticket.svg", amount: 1 },
      { name: "経験値の書・中", requiredPoints: 10000, image: "/rewards/icons/exp-book-medium.svg", amount: 1 },
      { name: "絵馬Pt×300", requiredPoints: 15000, image: "/rewards/icons/ema-points.svg", amount: 300 },
      { name: "11月10回召喚チケット", requiredPoints: 25000, image: "/rewards/icons/summon-ticket-10.svg", amount: 1 },
    ],
  },
  // 絵巻船の大掃除（ステージ型）。DB がなくても npm run dev で画面を確かめられるように置いておく
  // 中身は db/seed/emaki-ship-cleaning-2026-12.sql と同じ（ステージ1〜3の報酬だけ。開始は 18:00）
  {
    slug: "emaki-ship-cleaning-2026-12",
    name: "絵巻船の大掃除",
    type: "stage",
    category: "大掃除",
    start: "2026-12-16T18:00:00+09:00",
    end: "2026-12-30T13:00:00+09:00",
    rewardEnd: "2027-01-06T13:00:00+09:00",
    ticket: { name: "交換札", required: 9, goal: "五虎退(ほうき係)", image: "/rewards/icons/koukanfuda.svg" },
    stages: [
      {
        no: 1, name: "煤を払おう", openAt: "2026-12-16T18:00:00+09:00",
        rewards: [
          { name: "木材×5", requiredPoints: 80, image: "/rewards/icons/wood.svg", amount: 5, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 160, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "花×5", requiredPoints: 260, image: "/rewards/icons/flower.svg", amount: 5, tickets: 0 },
          { name: "小判×200", requiredPoints: 370, image: "/rewards/icons/koban.svg", amount: 200, tickets: 0 },
          { name: "ろうそく", requiredPoints: 480, image: "/rewards/icons/bamboo-candle.svg", amount: 1, tickets: 0 },
          { name: "葉×3", requiredPoints: 610, image: "/rewards/icons/leaves.svg", amount: 3, tickets: 0 },
          { name: "小判×500", requiredPoints: 750, image: "/rewards/icons/koban.svg", amount: 500, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 900, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "交換札", requiredPoints: 1050, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1220, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1400, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
      },
      {
        no: 2, name: "サビを磨こう", openAt: "2026-12-16T18:00:00+09:00",
        rewards: [
          { name: "銀×2", requiredPoints: 90, image: "/rewards/icons/silver.svg", amount: 2, tickets: 0 },
          { name: "小判×200", requiredPoints: 200, image: "/rewards/icons/koban.svg", amount: 200, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 320, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "薬×2", requiredPoints: 450, image: "/rewards/icons/medicine.svg", amount: 2, tickets: 0 },
          { name: "交換札", requiredPoints: 600, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "薬×2", requiredPoints: 760, image: "/rewards/icons/medicine.svg", amount: 2, tickets: 0 },
          { name: "杯×2", requiredPoints: 930, image: "/rewards/icons/cup.svg", amount: 2, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1120, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "銀×2", requiredPoints: 1320, image: "/rewards/icons/silver.svg", amount: 2, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1540, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
      },
      {
        no: 3, name: "大物もやろう", openAt: "2026-12-16T18:00:00+09:00",
        rewards: [
          { name: "大掃除1日目の思い出", requiredPoints: 100, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "石×3", requiredPoints: 220, image: "/rewards/icons/stone.svg", amount: 3, tickets: 0 },
          { name: "小判×700", requiredPoints: 350, image: "/rewards/icons/koban.svg", amount: 700, tickets: 0 },
          { name: "石×3", requiredPoints: 490, image: "/rewards/icons/stone.svg", amount: 3, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 650, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "きのこ×3", requiredPoints: 830, image: "/rewards/icons/mushroom.svg", amount: 3, tickets: 0 },
          { name: "交換札", requiredPoints: 1020, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1220, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1440, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1680, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
      },
      { no: 4, name: "", openAt: "2026-12-17T00:00:00+09:00", rewards: [] },
      { no: 5, name: "", openAt: "2026-12-18T00:00:00+09:00", rewards: [] },
      { no: 6, name: "", openAt: "2026-12-19T00:00:00+09:00", rewards: [] },
      { no: 7, name: "", openAt: "2026-12-20T00:00:00+09:00", rewards: [] },
      { no: 8, name: "", openAt: "2026-12-21T00:00:00+09:00", rewards: [] },
      { no: 9, name: "", openAt: "2026-12-22T00:00:00+09:00", rewards: [] },
    ],
  },
];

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
  // 中身は db/seed/emaki-ship-cleaning-2026-12.sql と同じ（ステージ1〜5の報酬、ステージ1〜3と5の繰り返し報酬。開始は 18:00）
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
          { name: "水", requiredPoints: 480, image: "/rewards/icons/water.svg", amount: 1, tickets: 0 },
          { name: "大豆×3", requiredPoints: 610, image: "/rewards/icons/soybeans.svg", amount: 3, tickets: 0 },
          { name: "小判×500", requiredPoints: 750, image: "/rewards/icons/koban.svg", amount: 500, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 900, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "交換札", requiredPoints: 1050, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1220, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1400, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：1400pt のあと、730pt ごとに 小判×1000
        repeat: { name: "小判×1000", image: "/rewards/icons/koban.svg", amount: 1000, startPoints: 1400, interval: 730 },
      },
      {
        no: 2, name: "サビを磨こう", openAt: "2026-12-16T18:00:00+09:00",
        rewards: [
          { name: "鉄×2", requiredPoints: 90, image: "/rewards/icons/iron.svg", amount: 2, tickets: 0 },
          { name: "小判×200", requiredPoints: 200, image: "/rewards/icons/koban.svg", amount: 200, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 320, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "油×2", requiredPoints: 450, image: "/rewards/icons/oil.svg", amount: 2, tickets: 0 },
          { name: "交換札", requiredPoints: 600, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "油×2", requiredPoints: 760, image: "/rewards/icons/oil.svg", amount: 2, tickets: 0 },
          { name: "ネジ×2", requiredPoints: 930, image: "/rewards/icons/screw.svg", amount: 2, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1120, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "鉄×2", requiredPoints: 1320, image: "/rewards/icons/iron.svg", amount: 2, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1540, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：1540pt のあと、730pt ごとに 小判×1200
        repeat: { name: "小判×1200", image: "/rewards/icons/koban.svg", amount: 1200, startPoints: 1540, interval: 730 },
      },
      {
        no: 3, name: "大物もやろう", openAt: "2026-12-16T18:00:00+09:00",
        rewards: [
          { name: "大掃除1日目の思い出", requiredPoints: 100, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "火打ち石×3", requiredPoints: 220, image: "/rewards/icons/flint.svg", amount: 3, tickets: 0 },
          { name: "小判×700", requiredPoints: 350, image: "/rewards/icons/koban.svg", amount: 700, tickets: 0 },
          { name: "火打ち石×3", requiredPoints: 490, image: "/rewards/icons/flint.svg", amount: 3, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 650, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "きのこ×3", requiredPoints: 830, image: "/rewards/icons/mushroom.svg", amount: 3, tickets: 0 },
          { name: "交換札", requiredPoints: 1020, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1220, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1440, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除1日目の思い出", requiredPoints: 1680, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：1680pt のあと、730pt ごとに 絵馬Pt×10
        repeat: { name: "絵馬Pt×10", image: "/rewards/icons/ema-points.svg", amount: 10, startPoints: 1680, interval: 730 },
      },
      {
        no: 4, name: "探し物はなんですか？", openAt: "2026-12-17T00:00:00+09:00",
        rewards: [
          { name: "木の枝×10", requiredPoints: 120, image: "/rewards/icons/tree-branch.svg", amount: 10, tickets: 0 },
          { name: "小判×600", requiredPoints: 260, image: "/rewards/icons/koban.svg", amount: 600, tickets: 0 },
          { name: "大掃除2日目の思い出", requiredPoints: 420, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 610, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "交換札", requiredPoints: 810, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1030, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "赤の絵具", requiredPoints: 1270, image: "/rewards/icons/red-paint.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1540, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除2日目の思い出", requiredPoints: 1820, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
      },
      {
        no: 5, name: "ホコリをかけて！", openAt: "2026-12-18T00:00:00+09:00",
        rewards: [
          { name: "麦×5", requiredPoints: 120, image: "/rewards/icons/wheat.svg", amount: 5, tickets: 0 },
          { name: "お米×5", requiredPoints: 250, image: "/rewards/icons/rice.svg", amount: 5, tickets: 0 },
          { name: "葉っぱ×5", requiredPoints: 410, image: "/rewards/icons/leaf.svg", amount: 5, tickets: 0 },
          { name: "獣の牙", requiredPoints: 570, image: "/rewards/icons/beast-fang.svg", amount: 1, tickets: 0 },
          { name: "大掃除3日目の思い出", requiredPoints: 760, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 970, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "交換札", requiredPoints: 1190, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "青の絵具", requiredPoints: 1430, image: "/rewards/icons/blue-paint.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1690, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除3日目の思い出", requiredPoints: 1960, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：1960pt のあと、730pt ごとに 絵馬Pt×12
        repeat: { name: "絵馬Pt×12", image: "/rewards/icons/ema-points.svg", amount: 12, startPoints: 1960, interval: 730 },
      },
      {
        no: 6, name: "垢もピカピカに", openAt: "2026-12-19T00:00:00+09:00",
        rewards: [
          { name: "ふさふさの毛×5", requiredPoints: 110, image: "/rewards/icons/fluffy-fur.svg", amount: 5, tickets: 0 },
          { name: "交換札", requiredPoints: 220, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "大掃除4日目の思い出", requiredPoints: 360, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "サンゴ", requiredPoints: 500, image: "/rewards/icons/coral.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 660, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "ふさふさの毛×5", requiredPoints: 830, image: "/rewards/icons/fluffy-fur.svg", amount: 5, tickets: 0 },
          { name: "トラの毛皮", requiredPoints: 1010, image: "/rewards/icons/tiger-fur.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1210, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "羽衣", requiredPoints: 1420, image: "/rewards/icons/hagoromo.svg", amount: 1, tickets: 0 },
          { name: "黄の絵具", requiredPoints: 1640, image: "/rewards/icons/yellow-paint.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1870, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除4日目の思い出", requiredPoints: 2120, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：2120pt のあと、730pt ごとに 絵馬Pt×13
        repeat: { name: "絵馬Pt×13", image: "/rewards/icons/ema-points.svg", amount: 13, startPoints: 2120, interval: 730 },
      },
      {
        no: 7, name: "刺客あらわる", openAt: "2026-12-20T00:00:00+09:00",
        rewards: [
          { name: "サイコロ×5", requiredPoints: 140, image: "/rewards/icons/dice.svg", amount: 5, tickets: 0 },
          { name: "大掃除5日目の思い出", requiredPoints: 290, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "小判×800", requiredPoints: 470, image: "/rewards/icons/koban.svg", amount: 800, tickets: 0 },
          { name: "獣の爪×3", requiredPoints: 670, image: "/rewards/icons/beast-claw.svg", amount: 3, tickets: 0 },
          { name: "交換札", requiredPoints: 890, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1120, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "赤の絵具", requiredPoints: 1380, image: "/rewards/icons/red-paint.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1660, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1960, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除5日目の思い出", requiredPoints: 2280, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：2280pt のあと、730pt ごとに 絵馬Pt×14
        repeat: { name: "絵馬Pt×14", image: "/rewards/icons/ema-points.svg", amount: 14, startPoints: 2280, interval: 730 },
      },
      {
        no: 8, name: "プロもあらわる", openAt: "2026-12-21T00:00:00+09:00",
        rewards: [
          { name: "大掃除6日目の思い出", requiredPoints: 90, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
          { name: "木の枝×10", requiredPoints: 180, image: "/rewards/icons/tree-branch.svg", amount: 10, tickets: 0 },
          { name: "【絵馬】師走の大掃除", requiredPoints: 290, image: "/rewards/icons/ema-issun.svg", amount: 1, tickets: 0 },
          { name: "葉っぱ×10", requiredPoints: 400, image: "/rewards/icons/leaf.svg", amount: 10, tickets: 0 },
          { name: "ウロコ", requiredPoints: 510, image: "/rewards/icons/scale.svg", amount: 1, tickets: 0 },
          { name: "交換札", requiredPoints: 640, image: "/rewards/icons/koukanfuda.svg", amount: 1, tickets: 1 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 770, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "鉄×10", requiredPoints: 910, image: "/rewards/icons/iron.svg", amount: 10, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1060, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1210, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "粘土×10", requiredPoints: 1380, image: "/rewards/icons/clay.svg", amount: 10, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1540, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 1720, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "青の絵具", requiredPoints: 1900, image: "/rewards/icons/blue-paint.svg", amount: 1, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 2100, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "五虎退(ほうき係)の強化片×50", requiredPoints: 2290, image: "/rewards/icons/shard.svg", amount: 50, tickets: 0 },
          { name: "大掃除6日目の思い出", requiredPoints: 2500, image: "/rewards/icons/memory-cleaning-day1.svg", amount: 1, tickets: 0 },
        ],
        // 繰り返し報酬：2500pt のあと、730pt ごとに 絵馬Pt×15
        repeat: { name: "絵馬Pt×15", image: "/rewards/icons/ema-points.svg", amount: 15, startPoints: 2500, interval: 730 },
      },
      { no: 9, name: "", openAt: "2026-12-22T00:00:00+09:00", rewards: [] },
    ],
  },
];

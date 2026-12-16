// イベントのデータ（PHPで言うと、イベント一覧の配列をまとめた config ファイル）
// 新しいイベントが来たら、配列の先頭に1つ足すだけでページが増える
// （DB を使うようになったら、ここは DB が使えないときの予備になる）

export type Reward = {
  name: string;
  costPoints: number; // 1回の交換に必要なポイント
  maxCount: number; // 交換所の「あと◯回」
  image: string;
  amount: number;
};

// ポイント到達型の報酬（◯ptためるともらえる）
export type MilestoneReward = {
  name: string;
  requiredPoints: number; // もらえるポイント（累計）
  image: string;
  amount: number;
};

// どのイベントにもある項目
type EventBase = {
  slug: string; // URLに使う名前（/point-calc/◯◯）
  name: string;
  category: string;
  start: string;
  end: string;
  unit?: string; // ポイントの単位（大討伐は「体」など）。書かなければ pt
};

// 画面に出すポイントの単位
export const unitOf = (event: EventData) => event.unit ?? "pt";

// イベントの形（報酬の画面テンプレートがこれで切り替わる。src/components/rewards/index.ts）
// exchange：交換所型（ポイントで報酬を交換する）
export type ExchangeEvent = EventBase & {
  type: "exchange";
  exchangeEnd: string; // 交換期限
  rewards: Reward[];
};
// milestone：ポイント到達型（ためたポイントで報酬がもらえる）
export type MilestoneEvent = EventBase & {
  type: "milestone";
  rewardEnd?: string; // 報酬の受け取り期限（わかれば）
  milestones: MilestoneReward[];
};

// stage：ステージ型（絵巻船の大掃除のように、ステージごとにポイントと到達報酬がある）
// ステージのポイントは、ほかのステージに移せない。到達報酬の中の「交換札」を集めて、交換所で交換する
export type StageReward = MilestoneReward & {
  tickets: number; // この報酬でもらえる交換札の枚数（交換札でなければ 0）
};
// 繰り返し報酬：最後の到達報酬のあと、決まったポイントごとに何度でももらえる報酬
// 例）1400pt のあと、730pt ごとに 小判×1000 → startPoints: 1400, interval: 730, name: "小判×1000", amount: 1000
// 交換札の1日ノルマには入れない（ほしい人だけ「セット数」を入れて、別枠で目安を出す）
export type StageRepeatReward = {
  name: string; // 「小判×1000」
  image: string;
  amount: number; // 1回でもらえる数
  startPoints: number; // 繰り返しが始まるステージポイント（最後の到達報酬のポイント）
  interval: number; // 何ポイントごとにもらえるか
};
export type Stage = {
  no: number; // ステージ番号（1〜）
  name: string; // ステージ名（「煤を払おう」）。まだわからなければ空文字
  openAt: string; // 解放日時（この日時から遊べる）
  rewards: StageReward[]; // ステージポイントの到達報酬。空なら「報酬は準備中」
  repeat?: StageRepeatReward; // 繰り返し報酬（まだわからない・ないステージは書かない）
};
export type StageEvent = EventBase & {
  type: "stage";
  rewardEnd?: string; // 報酬の受け取り・交換所の期限（わかれば）
  ticket: {
    name: string; // 交換札の名前（「交換札」）
    required: number; // 交換に必要な枚数（絵巻船の大掃除は 9）
    goal?: string; // 交換でもらえるもの（「五虎退(ほうき係)」）
    image: string; // 交換札の画像
  };
  stages: Stage[];
};

export type EventData = ExchangeEvent | MilestoneEvent | StageEvent;
export type EventType = EventData["type"];
// 1本のポイントでノルマを出す形（交換所型・到達型。PointCalc で使う）
export type PointEvent = ExchangeEvent | MilestoneEvent;

// ステージの表示名（名前がまだなければ「ステージ4」）
export const stageLabel = (stage: Pick<Stage, "no" | "name">) => stage.name || `ステージ${stage.no}`;

// 一覧やトップのボタンに渡すとき用に、報酬の一覧を外したコピーを作る（ブラウザに送る量を減らす）
export function withoutRewards(event: EventData): EventData {
  if (event.type === "exchange") return { ...event, rewards: [] };
  if (event.type === "milestone") return { ...event, milestones: [] };
  return { ...event, stages: [] };
}

export const events: EventData[] = [
  {
    slug: "jigoku-meguri-2026",
    name: "地獄めぐり",
    type: "exchange",
    category: "シナリオイベント",
    start: "2026-11-04T18:00:00+09:00", // 開始：11/4 18:00
    end: "2026-11-18T13:00:00+09:00", // 終了：11/18 12:59まで（13:00ちょうどに終了）
    exchangeEnd: "2026-11-25T13:00:00+09:00", // 交換期限：11/25 12:59まで（13:00ちょうどに終了）
    rewards: [
      { name: "11月召喚チケット", costPoints: 500, maxCount: 5, image: "/rewards/icons/summon-ticket.svg", amount: 1 },
      { name: "11月10回召喚チケット", costPoints: 8000, maxCount: 1, image: "/rewards/icons/summon-ticket-10.svg", amount: 1 },
      { name: "小判×10000", costPoints: 4000, maxCount: 3, image: "/rewards/icons/koban.svg", amount: 10000 },
      { name: "小判×10", costPoints: 10, maxCount: 999, image: "/rewards/icons/koban.svg", amount: 10 },
      { name: "おみやげ人形焼き", costPoints: 1000, maxCount: 6, image: "/rewards/icons/ema-ningyoyaki.svg", amount: 1 },
      { name: "経験値の書・小×5", costPoints: 100, maxCount: 5, image: "/rewards/icons/exp-book-small.svg", amount: 5 },
      { name: "経験値の書・中", costPoints: 500, maxCount: 3, image: "/rewards/icons/exp-book-medium.svg", amount: 1 },
      { name: "経験値の書・大", costPoints: 2000, maxCount: 1, image: "/rewards/icons/exp-book-large.svg", amount: 1 },
      { name: "ハート回復薬・小×3", costPoints: 100, maxCount: 3, image: "/rewards/icons/heart-potion.svg", amount: 3 },
      { name: "絵馬経験値の勾玉・小×5", costPoints: 200, maxCount: 5, image: "/rewards/icons/magatama.svg", amount: 5 },
      { name: "絵馬Pt×50", costPoints: 300, maxCount: 5, image: "/rewards/icons/ema-points.svg", amount: 50 },
      { name: "絵馬Pt×300", costPoints: 1500, maxCount: 1, image: "/rewards/icons/ema-points.svg", amount: 300 },
      { name: "赤の絵具", costPoints: 2000, maxCount: 1, image: "/rewards/icons/red-paint.svg", amount: 1 },
      { name: "黄の絵具", costPoints: 2000, maxCount: 1, image: "/rewards/icons/yellow-paint.svg", amount: 1 },
      { name: "麦", costPoints: 100, maxCount: 3, image: "/rewards/icons/wheat.svg", amount: 1 },
      { name: "水", costPoints: 50, maxCount: 3, image: "/rewards/icons/water.svg", amount: 1 },
      { name: "骨付き肉", costPoints: 200, maxCount: 3, image: "/rewards/icons/meat.svg", amount: 1 },
      { name: "臼と杵", costPoints: 250, maxCount: 3, image: "/rewards/icons/mortar.svg", amount: 1 },
      { name: "昆布", costPoints: 50, maxCount: 3, image: "/rewards/icons/kombu.svg", amount: 1 },
      { name: "お米", costPoints: 50, maxCount: 3, image: "/rewards/icons/rice.svg", amount: 1 },
      { name: "塩", costPoints: 150, maxCount: 3, image: "/rewards/icons/salt.svg", amount: 1 },
      { name: "大豆", costPoints: 50, maxCount: 3, image: "/rewards/icons/soybeans.svg", amount: 1 },
      { name: "火打ち石", costPoints: 150, maxCount: 3, image: "/rewards/icons/flint.svg", amount: 1 },
      { name: "紙", costPoints: 100, maxCount: 3, image: "/rewards/icons/paper.svg", amount: 1 },
      { name: "筆", costPoints: 100, maxCount: 3, image: "/rewards/icons/brush.svg", amount: 1 },
      { name: "サンゴ", costPoints: 350, maxCount: 2, image: "/rewards/icons/coral.svg", amount: 1 },
      { name: "ウロコ", costPoints: 565, maxCount: 3, image: "/rewards/icons/scale.svg", amount: 1 },
    ],
  },
];

// イベントを探す・一覧を取るのは src/lib/eventSource.ts（events.ts か DB かを切り替える）

// 日時の書き方は src/lib/dateFormat.ts にまとめてある

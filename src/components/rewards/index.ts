// イベントの形ごとに、どのテンプレートを使うかの一覧
// 新しい形が来たら、テンプレートを作ってここに1行足す（PHPの switch で include を切り替えるイメージ）
import type { PointEvent } from "@/lib/events";
import { exchangeTemplate } from "./ExchangeRewards";
import { milestoneTemplate } from "./MilestoneRewards";
import type { RewardTemplate } from "./types";

// ステージ型はポイントがステージごとに分かれるので、ここではなく StageQuotaCalc（別の画面）を使う
export const rewardTemplates: Record<PointEvent["type"], RewardTemplate> = {
  exchange: exchangeTemplate,
  milestone: milestoneTemplate,
};

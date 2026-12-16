// カテゴリごとのラベルと枠の色（PHPの連想配列と同じ。増やすときはここに1行足す）
// 交換所型・到達型の画面（PointCalc）とステージ型の画面（StageQuotaCalc）で共通
export const categoryColors: Record<string, { label: string; frame: string }> = {
  シナリオイベント: { label: "bg-notebook-green text-white", frame: "border-notebook-green" },
  大討伐: { label: "bg-notebook-red text-white", frame: "border-notebook-red" },
  大掃除: { label: "bg-brand-blue text-white", frame: "border-brand-blue" },
};

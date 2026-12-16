// 下書きのイベントを、公開前にユーザー画面で確かめるページ（管理画面にログインしているときだけ開ける）
// /preview/イベントのid で開く。ログインしていない人には「ページが見つかりません」を出す（下書きがあることも見せない）
// 公開ページ（/point-calc/◯◯）と違い、開くたびに DB から読む（キャッシュしない）。検索エンジンにも出さない
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PointCalc } from "@/components/PointCalc";
import { StageQuotaCalc } from "@/components/StageQuotaCalc";
import { getAdmin } from "@/lib/adminAuth";
import { getEventForPreview } from "@/lib/eventSource";

export const metadata: Metadata = {
  title: "プレビュー｜ぱずぎり目録",
  robots: { index: false, follow: false },
};

async function Preview({ params }: Pick<PageProps<"/preview/[id]">, "params">) {
  // 管理人でなければ、下書きの中身を読む前に止める
  if (!(await getAdmin())) notFound();
  const { id } = await params;
  const event = await getEventForPreview(id);
  if (!event) notFound();
  return (
    <>
      {/* プレビュー中であることを、上にずっと出しておく */}
      <p role="status" className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-3 bg-brand-yellow px-3 py-2 text-center text-xs font-extrabold text-[#5a4630] shadow">
        <span>プレビュー（管理画面にログインしている人だけに見えています）</span>
        <Link href="/admin" className="underline underline-offset-4">管理画面へ戻る</Link>
      </p>
      {event.type === "stage" ? <StageQuotaCalc event={event} /> : <PointCalc event={event} />}
    </>
  );
}

export default function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-2xl px-5 py-16 text-center text-sm text-notebook-muted">読み込み中…</div>}>
      <Preview params={params} />
    </Suspense>
  );
}

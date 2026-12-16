// Neon の DB につなぐ関数（eventSource.ts と adminData.ts で共通）
// 本番・プレビューは DATABASE_URL の Neon にそのままつなぐ。
// 手元の開発（npm run dev）だけ、NEON_LOCAL_FETCH_ENDPOINT を入れると、Neon の代わりにその URL へ SQL を送る
// （手元に立てた確認用の DB で画面を試すため。本番では使われない）
import { neon, neonConfig } from "@neondatabase/serverless";

export function neonSql(url: string) {
  const local = process.env.NODE_ENV === "development" ? process.env.NEON_LOCAL_FETCH_ENDPOINT : undefined;
  if (local) neonConfig.fetchEndpoint = local;
  return neon(url);
}

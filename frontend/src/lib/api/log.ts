import { ApiError } from "./client";

/**
 * Rails への書き込みに失敗したことをサーバーのログに出す。
 * 403（frontend の秘密が合わない）は利用者ではなく設定の問題なので、何を確かめればよいかを書く
 */
export function logApiFailure(what: string, error: unknown) {
  if (error instanceof ApiError && error.code === "forbidden") {
    console.error(
      `${what}を Rails に断られました。FRONTEND_API_SECRET が backend と合っているか確かめてください`,
    );
    return;
  }
  console.error(error);
}

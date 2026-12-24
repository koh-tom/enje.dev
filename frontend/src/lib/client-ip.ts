import "server-only";
import { headers } from "next/headers";

/**
 * 利用者の IP。Vercel は x-forwarded-for の先頭に接続元を入れる。
 * Rails のレート制限に X-Client-IP として渡す
 */
export async function clientIp(): Promise<string | null> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || list.get("x-real-ip");
}

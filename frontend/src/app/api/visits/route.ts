import { NextResponse } from "next/server";
import { ApiError, countVisit, getVisits } from "@/lib/api";
import { clientIp } from "@/lib/client-ip";
import { SITE } from "@/lib/seo";
import { isLikelyBot, isSameOriginRequest } from "@/lib/visit-guard";

/**
 * ブラウザの来場者カウンターから呼ぶ窓口。CSP で外部への接続を許していないので、
 * ブラウザは Rails を直接呼ばず、ここが代わりに呼ぶ。
 * GET  /api/visits  数を返す
 * POST /api/visits  今日の数を 1 増やして返す（1 日 1 回だけ呼ぶのはブラウザ側の責任）。
 *                   クローラーやほかのサイトからの呼び出しは数えず、いまの数だけを返す
 */
const noStore = { "cache-control": "no-store" };

function unavailable(error: unknown) {
  if (error instanceof ApiError && error.code === "forbidden") {
    // Rails が frontend の秘密を受け付けなかった。利用者ではなく設定の問題
    console.error(
      "来場者数の加算を Rails に断られました。FRONTEND_API_SECRET が backend と合っているか確かめてください",
    );
  } else {
    console.error(error);
  }
  return NextResponse.json(
    { error: { code: "unavailable", message: "来場者数を取得できません" } },
    { status: 503, headers: noStore },
  );
}

export async function GET() {
  try {
    return NextResponse.json({ data: await getVisits() }, { headers: noStore });
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request: Request) {
  if (
    isLikelyBot(request.headers.get("user-agent")) ||
    !isSameOriginRequest(request.headers, SITE.url)
  ) {
    return GET();
  }
  try {
    const data = await countVisit({ clientIp: await clientIp() });
    return NextResponse.json({ data }, { status: 201, headers: noStore });
  } catch (error) {
    return unavailable(error);
  }
}

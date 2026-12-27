/**
 * 来場者数に数えてよいリクエストかの判定。数えないリクエストにも数は返す（表示は変えない）。
 */

// JavaScript を実行するクローラー（Googlebot など）もカウンターを呼ぶので、User-Agent で除く。
// 名前に bot / crawler / spider を含むものと、それを含まない主なものを並べる
const BOT_PATTERN =
  /bot\b|bot\/|crawler|spider|crawling|headless|lighthouse|pagespeed|slurp|facebookexternalhit|embedly|preview|curl\/|wget\/|python-requests|go-http-client/i;

export function isLikelyBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return BOT_PATTERN.test(userAgent);
}

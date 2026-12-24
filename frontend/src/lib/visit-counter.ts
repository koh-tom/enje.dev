/**
 * 来場者カウンターで「今日もう数えたか」をブラウザに覚えておく。
 * サーバーは訪問者を見分ける情報を持たないので、1 日 1 回だけ数えるのはここの役目。
 * 日付はサーバーと同じ東京時間で切り替える
 */
export const COUNTED_KEY = "enje:visit-counted-on";

export function tokyoDate(now: Date = new Date()): string {
  // en-CA は YYYY-MM-DD の形で出る
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** 今日まだ数えていなければ true。storage が使えない（プライベートモードなど）ときは数えない */
export function shouldCount(storage: Storage | undefined, today: string) {
  try {
    return storage !== undefined && storage.getItem(COUNTED_KEY) !== today;
  } catch {
    return false;
  }
}

export function markCounted(storage: Storage | undefined, today: string) {
  try {
    storage?.setItem(COUNTED_KEY, today);
  } catch {
    // 覚えられなくても表示には困らない
  }
}

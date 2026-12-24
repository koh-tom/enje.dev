"use client";

import { useEffect, useRef, useState } from "react";
import { markCounted, shouldCount, tokyoDate } from "@/lib/visit-counter";
import type { VisitSummary } from "@/types/content";

/** 合計の桁数。足りない分は 0 で埋める（昔のカウンターの見た目） */
const DIGITS = 6;

function storage() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * 昔のサイトの来場者カウンター。今日まだ数えていなければ数え、そうでなければ数を読むだけ。
 * API に届かないときは何も出さない（数をでっち上げない）
 */
export function VisitorCounter() {
  const [summary, setSummary] = useState<VisitSummary | null>(null);
  const [failed, setFailed] = useState(false);
  // 開発時の StrictMode で effect が 2 回走っても 2 回数えない
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const today = tokyoDate();
    const count = shouldCount(storage(), today);
    fetch("/api/visits", { method: count ? "POST" : "GET" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`visits: ${response.status}`);
        const { data } = (await response.json()) as { data: VisitSummary };
        if (count) markCounted(storage(), today);
        setSummary(data);
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) return null;

  const total = summary ? String(summary.total).padStart(DIGITS, "0") : null;
  return (
    <p
      className="flex items-center gap-2 font-mono text-xs"
      aria-live="polite"
      aria-busy={summary === null}
    >
      {summary === null ? (
        <span className="text-ink-soft">来場者数を数えています…</span>
      ) : (
        <>
          <span className="sr-only">
            来場者数 {summary.total} 人（今日 {summary.today} 人、昨日{" "}
            {summary.yesterday} 人）
          </span>
          <span aria-hidden="true">来場者</span>
          <span aria-hidden="true" className="flex">
            {total?.split("").map((digit, i) => (
              <span
                // 桁の位置が key（同じ数字が並ぶため）
                // biome-ignore lint/suspicious/noArrayIndexKey: 桁は位置で決まる
                key={i}
                className="-ml-px inline-block w-4 border border-ink text-center first:ml-0"
              >
                {digit}
              </span>
            ))}
          </span>
          <span aria-hidden="true" className="text-ink-soft">
            今日 {summary.today} / 昨日 {summary.yesterday}
          </span>
        </>
      )}
    </p>
  );
}

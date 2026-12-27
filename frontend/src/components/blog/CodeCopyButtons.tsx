"use client";

import { type RefObject, useEffect } from "react";

const LABEL = "コピー";
const DONE = "コピーしました";

/**
 * 本文（Rails が描いた HTML）の各コードブロックに「コピー」ボタンを足す。
 * 本文は dangerouslySetInnerHTML で入れているので React の管理外で、ここで直接 DOM に足す。
 * クリップボードが使えない環境（http や古いブラウザ）ではボタンを出さない
 */
export function CodeCopyButtons({
  containerRef,
}: {
  containerRef: RefObject<HTMLElement | null>;
}) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !navigator.clipboard) return;

    const added: HTMLButtonElement[] = [];
    for (const block of container.querySelectorAll<HTMLElement>(
      ".highlighter-rouge",
    )) {
      const code = block.querySelector("pre code");
      if (!code) continue;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = LABEL;
      // 押したあと文字が「コピーしました」に変わったことを読み上げてもらう
      button.setAttribute("aria-live", "polite");
      let timer: ReturnType<typeof setTimeout> | undefined;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent ?? "");
          button.textContent = DONE;
        } catch {
          button.textContent = "コピーできませんでした";
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.textContent = LABEL;
        }, 2000);
      });
      block.classList.add("has-copy");
      block.append(button);
      added.push(button);
    }

    return () => {
      for (const button of added) {
        button.parentElement?.classList.remove("has-copy");
        button.remove();
      }
    };
  }, [containerRef]);

  return null;
}

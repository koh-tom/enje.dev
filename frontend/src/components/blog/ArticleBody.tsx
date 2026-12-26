"use client";

import { useRef } from "react";
import { CodeCopyButtons } from "@/components/blog/CodeCopyButtons";

type ArticleBodyProps = { html: string };

/**
 * Rails が返す本文 HTML を描画する。
 * HTML は Rails 側で kramdown → SafeListSanitizer を通しており、ここでは信頼する。
 * コードブロックのコピーボタンを足すため、クライアントの部品にしている
 */
export function ArticleBody({ html }: ArticleBodyProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div
        ref={ref}
        // グリッドの子は既定で中身より縮まないので、長いコードがあるとページごと横に広がる。
        // min-w-0 で縮めて、コードブロックの中だけを横スクロールさせる
        className="prose-hand min-w-0"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Rails 側でサニタイズ済み（docs/ARCHITECTURE.md）
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <CodeCopyButtons containerRef={ref} />
    </>
  );
}

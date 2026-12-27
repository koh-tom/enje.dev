import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleBody } from "@/components/blog/ArticleBody";

const html =
  '<p>本文</p><div class="language-ruby highlighter-rouge" data-lang="ruby"><pre class="highlight" tabindex="0"><code>puts 1\n</code></pre></div>';

const writeText = vi.fn();

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});
afterEach(() => {
  writeText.mockReset();
  vi.useRealTimers();
});

describe("ArticleBody", () => {
  it("コードブロックごとにコピーボタンを足し、押すとコードをコピーして 2 秒後に戻る", async () => {
    vi.useFakeTimers();
    writeText.mockResolvedValue(undefined);
    render(<ArticleBody html={html} />);

    const button = screen.getByRole("button", { name: "コピー" });
    expect(button).toHaveAttribute("aria-live", "polite");
    await act(async () => button.click());
    expect(writeText).toHaveBeenCalledWith("puts 1\n");
    expect(button).toHaveTextContent("コピーしました");

    act(() => vi.advanceTimersByTime(2000));
    expect(button).toHaveTextContent("コピー");
  });

  it("コピーに失敗したらそう伝える", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<ArticleBody html={html} />);
    const button = screen.getByRole("button", { name: "コピー" });
    await act(async () => button.click());
    expect(button).toHaveTextContent("コピーできませんでした");
  });

  it("クリップボードが使えなければボタンを出さない", () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    render(<ArticleBody html={html} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VisitorCounter } from "@/components/layout/VisitorCounter";
import { COUNTED_KEY, tokyoDate } from "@/lib/visit-counter";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const reply = (status = 200) =>
  new Response(
    JSON.stringify({ data: { total: 1234, today: 5, yesterday: 7 } }),
    { status },
  );

beforeEach(() => localStorage.clear());
afterEach(() => fetchMock.mockReset());

describe("VisitorCounter", () => {
  it("今日まだ数えていなければ POST し、0 埋めした合計と今日・昨日を出す", async () => {
    fetchMock.mockResolvedValue(reply(201));
    render(<VisitorCounter />);

    expect(
      await screen.findByText("来場者数 1234 人（今日 5 人、昨日 7 人）"),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/visits", { method: "POST" });
    expect(localStorage.getItem(COUNTED_KEY)).toBe(tokyoDate());
    expect(screen.getAllByText(/^[0-9]$/).map((el) => el.textContent)).toEqual([
      "0",
      "0",
      "1",
      "2",
      "3",
      "4",
    ]);
  });

  it("今日もう数えていたら GET で読むだけ", async () => {
    localStorage.setItem(COUNTED_KEY, tokyoDate());
    fetchMock.mockResolvedValue(reply());
    render(<VisitorCounter />);

    await screen.findByText(/来場者数 1234 人/);
    expect(fetchMock).toHaveBeenCalledWith("/api/visits", { method: "GET" });
  });

  it("API に届かなければ何も出さず、数えたことにもしない", async () => {
    fetchMock.mockResolvedValue(reply(503));
    const { container } = render(<VisitorCounter />);

    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(localStorage.getItem(COUNTED_KEY)).toBeNull();
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import {
  COUNTED_KEY,
  markCounted,
  shouldCount,
  tokyoDate,
} from "@/lib/visit-counter";

beforeEach(() => localStorage.clear());

describe("visit-counter", () => {
  it("日付は東京時間で切り替わる", () => {
    expect(tokyoDate(new Date("2026-12-24T14:59:00Z"))).toBe("2026-12-24");
    expect(tokyoDate(new Date("2026-12-24T15:00:00Z"))).toBe("2026-12-25");
  });

  it("その日に数えたら、同じ日はもう数えず、翌日はまた数える", () => {
    expect(shouldCount(localStorage, "2026-12-24")).toBe(true);
    markCounted(localStorage, "2026-12-24");
    expect(localStorage.getItem(COUNTED_KEY)).toBe("2026-12-24");
    expect(shouldCount(localStorage, "2026-12-24")).toBe(false);
    expect(shouldCount(localStorage, "2026-12-25")).toBe(true);
  });

  it("storage が無いか使えないときは数えず、例外も出さない", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    } as unknown as Storage;
    expect(shouldCount(undefined, "2026-12-24")).toBe(false);
    expect(shouldCount(broken, "2026-12-24")).toBe(false);
    expect(() => markCounted(broken, "2026-12-24")).not.toThrow();
  });
});

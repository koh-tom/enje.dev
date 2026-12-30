import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { logApiFailure } from "@/lib/api/log";

afterEach(() => vi.restoreAllMocks());

describe("logApiFailure", () => {
  it("403 は何の設定を確かめればよいかを書く", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    logApiFailure("お問い合わせ", new ApiError(403, "forbidden", "x"));
    expect(log).toHaveBeenCalledWith(
      "お問い合わせを Rails に断られました。FRONTEND_API_SECRET が backend と合っているか確かめてください",
    );
  });

  it("それ以外はエラーをそのまま出す", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new ApiError(500, "unknown", "x");
    logApiFailure("お問い合わせ", error);
    expect(log).toHaveBeenCalledWith(error);
  });
});

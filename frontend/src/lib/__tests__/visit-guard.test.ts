import { describe, expect, it } from "vitest";
import { isLikelyBot, isSameOriginRequest } from "@/lib/visit-guard";

describe("isLikelyBot", () => {
  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "facebookexternalhit/1.1",
    "curl/8.5.0",
    "python-requests/2.31",
  ])("クローラーや道具とみなす: %s", (ua) => {
    expect(isLikelyBot(ua)).toBe(true);
  });

  it.each([
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  ])("ふつうのブラウザは数える: %s", (ua) => {
    expect(isLikelyBot(ua)).toBe(false);
  });

  it("User-Agent が無ければ数えない", () => {
    expect(isLikelyBot(null)).toBe(true);
  });
});

describe("isSameOriginRequest", () => {
  const site = "https://enje.dev";

  it("Sec-Fetch-Site が same-origin なら数える", () => {
    const headers = new Headers({ "sec-fetch-site": "same-origin" });
    expect(isSameOriginRequest(headers, site)).toBe(true);
  });

  it.each(["cross-site", "same-site", "none"])(
    "Sec-Fetch-Site が %s なら数えない",
    (value) => {
      const headers = new Headers({ "sec-fetch-site": value });
      expect(isSameOriginRequest(headers, site)).toBe(false);
    },
  );

  it("Sec-Fetch-Site が無ければ Origin で見る", () => {
    expect(
      isSameOriginRequest(new Headers({ origin: "https://enje.dev" }), site),
    ).toBe(true);
    expect(
      isSameOriginRequest(
        new Headers({ origin: "https://evil.example" }),
        site,
      ),
    ).toBe(false);
  });

  it("どちらも無ければ数えない", () => {
    expect(isSameOriginRequest(new Headers(), site)).toBe(false);
  });
});

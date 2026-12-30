import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  API_BUILD_TIMEOUT_MS,
  API_TIMEOUT_MS,
  API_WAKE_TIMEOUT_MS,
  ApiError,
  apiGet,
  apiPost,
} from "@/lib/api/client";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

afterEach(() => fetchMock.mockReset());

describe("apiGet", () => {
  it("URL とキャッシュタグを付けて取得し、スキーマで検証する", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [1, 2] }));
    const result = await apiGet(
      "/posts",
      z.object({ data: z.array(z.number()) }),
      {
        tags: ["posts"],
        searchParams: { tag: "ruby", page: undefined, per: 5 },
      },
    );
    expect(result.data).toEqual([1, 2]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "http://localhost:3000/api/v1/posts?tag=ruby&per=5",
    );
    expect(init.next).toEqual({ tags: ["posts"], revalidate: 3600 });
    expect(init.headers["x-frontend-secret"]).toBe("test-secret-value");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("タイムアウトで中断されたら例外", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );
    await expect(
      apiGet("/posts", z.any(), { tags: ["posts"] }),
    ).rejects.toMatchObject({ name: "TimeoutError" });
  });

  it("ビルド中は眠っている API の起動を待てるよう長めに待つ", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockImplementation(async () => jsonResponse({}));
    await apiGet("/posts", z.any(), { tags: ["posts"] });
    expect(timeout).toHaveBeenLastCalledWith(API_TIMEOUT_MS);

    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await apiGet("/posts", z.any(), { tags: ["posts"] });
    expect(timeout).toHaveBeenLastCalledWith(API_BUILD_TIMEOUT_MS);

    vi.unstubAllEnvs();
    timeout.mockRestore();
  });

  it("POST は指定された上限まで待ち、省略すれば通常の上限で打ち切る", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockImplementation(
      async () => new Response(null, { status: 202 }),
    );
    await apiPost("/contacts", {}, z.null(), {
      timeoutMs: API_WAKE_TIMEOUT_MS,
    });
    expect(timeout).toHaveBeenLastCalledWith(API_WAKE_TIMEOUT_MS);

    await apiPost("/visits", {}, z.null());
    expect(timeout).toHaveBeenLastCalledWith(API_TIMEOUT_MS);
    timeout.mockRestore();
  });

  it("404 は ApiError（isNotFound）になる", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "not_found", message: "x" } }, 404),
    );
    const promise = apiGet("/posts/nope", z.any(), { tags: ["posts"] });
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      status: 404,
      code: "not_found",
      isNotFound: true,
    });
  });

  it("スキーマに合わないレスポンスは例外", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: "wrong" }));
    await expect(
      apiGet("/posts", z.object({ data: z.array(z.number()) }), {
        tags: ["posts"],
      }),
    ).rejects.toThrow();
  });
});

describe("apiPost", () => {
  it("JSON を送り、空レスポンスは null として扱う", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    await expect(apiPost("/contacts", { a: 1 }, z.null())).resolves.toBeNull();
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
    expect(init.cache).toBe("no-store");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(init.headers["x-frontend-secret"]).toBe("test-secret-value");
    expect(init.headers).not.toHaveProperty("x-client-ip");
  });

  it("利用者の IP を x-client-ip で渡す", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    await apiPost("/contacts", {}, z.null(), { clientIp: "198.51.100.1" });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["x-client-ip"]).toBe("198.51.100.1");
  });

  it("422 は details 付きの ApiError", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: { code: "invalid", message: "x", details: { email: ["bad"] } },
        },
        422,
      ),
    );
    await expect(apiPost("/contacts", {}, z.null())).rejects.toMatchObject({
      details: { email: ["bad"] },
    });
  });
});

describe("x-frontend-secret", () => {
  it("FRONTEND_API_SECRET があれば再検証の秘密ではなくそちらを送る", async () => {
    vi.stubEnv("FRONTEND_API_SECRET", "frontend-api-secret");
    vi.resetModules();
    const client = await import("@/lib/api/client");
    fetchMock.mockResolvedValue(jsonResponse({}));

    await client.apiGet("/posts", z.any(), { tags: ["posts"] });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["x-frontend-secret"]).toBe("frontend-api-secret");
    vi.unstubAllEnvs();
  });
});

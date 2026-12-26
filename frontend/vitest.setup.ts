import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// server-only はテストでは無効化する
vi.mock("server-only", () => ({}));

// vitest は globals を使っていないので testing-library が自動で片付けない。
// 前のテストで描いた部品が残ると getByRole が複数見つけて落ちるので、毎回片付ける
afterEach(() => cleanup());

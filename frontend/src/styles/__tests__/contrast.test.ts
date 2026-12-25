import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 補足テキスト（--ink-soft）が小さい字の AA（4.5:1）を満たすかを globals.css から計算する。
 * 背景は方眼（--grid）を重ねた紙なので、方眼の上でも確かめる
 */
// jsdom 環境では import.meta.url が file: でないので、実行場所（frontend/）から読む
const css = readFileSync(join(process.cwd(), "src/styles/globals.css"), "utf8");

type Rgb = [number, number, number];
const NAVY: Rgb = [0x13, 0x22, 0x57];
const WHITE: Rgb = [0xff, 0xff, 0xff];

function percent(block: string, token: string) {
  const match = block.match(
    new RegExp(`--${token}: color-mix\\(in srgb, #[0-9a-fA-F]{6} (\\d+)%`),
  );
  if (!match) throw new Error(`${token} が見つからない`);
  return Number(match[1]) / 100;
}

const mix = (fg: Rgb, bg: Rgb, a: number): Rgb =>
  fg.map((f, i) => a * f + (1 - a) * bg[i]) as Rgb;

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const light = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"));
const dark = css.slice(css.indexOf(".dark {"));

describe("--ink-soft のコントラスト比", () => {
  it.each([
    ["ライト", light, NAVY, WHITE],
    ["ダーク", dark, WHITE, NAVY],
  ] as const)(
    "%s: 紙の上でも方眼の上でも 4.5:1 以上",
    (_, block, ink, paper) => {
      const grid = mix(ink, paper, percent(block, "grid"));
      const soft = percent(block, "ink-soft");
      expect(contrast(mix(ink, paper, soft), paper)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(mix(ink, grid, soft), grid)).toBeGreaterThanOrEqual(4.5);
    },
  );
});

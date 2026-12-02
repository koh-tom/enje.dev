import type { NextConfig } from "next";

/**
 * セキュリティヘッダー。
 * CSP は ISR を維持するため nonce を使わず、インラインスクリプトは Next.js の分だけ許可する。
 * 開発時だけ 'unsafe-eval' を足す（React の開発モードが eval を使う。本番では使わない）。
 */
const isDev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // ビルド中は眠っている Render の起動を待つ（lib/api/client.ts の API_BUILD_TIMEOUT_MS より長くする）
  staticPageGenerationTimeout: 120,
  // OG 画像のフォントを standalone / Vercel の出力に含める
  outputFileTracingIncludes: { "/**": ["./src/lib/og/*.woff"] },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24,
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;

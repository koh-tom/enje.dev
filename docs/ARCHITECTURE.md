# アーキテクチャ

## 全体像

```
[ブラウザ] ── HTTPS ──> [Next.js (Vercel)] ── HTTPS ──> [Rails API (Render)] ──> [PostgreSQL (Neon)]
                              │                               ▲
                              └── revalidateTag ◀── Webhook ──┘
```

- Next.js はサーバーコンポーネントから Rails API を呼び、ISR でキャッシュする。
- ブラウザから Rails を直接叩かない。CORS は開発用途に限定する。
- Rails は記事・プロジェクト・タグ・お問い合わせを扱う JSON API に徹する。
- コンテンツの原本は `backend/content/` の Markdown。`bin/rails content:sync` で DB に冪等反映する。書き方は `docs/CONTENT.md`。
- トップの「最近の記事」には Qiita（`lib/site.ts` の `qiita.user`）の記事も日付順に混ぜる。Qiita API v2 を認証なしでサーバーから呼び、1 時間キャッシュする。失敗したら Qiita の分だけ省く。

## ディレクトリ構成（目標）

```
enje.dev/
├── .github/workflows/      # CI（FE / BE を paths でジョブ分割）
├── docs/                   # 本ドキュメント群
├── frontend/
│   ├── e2e/                # Playwright スモーク
│   ├── scripts/            # mock-api.ts（CI / E2E 用）, check-design.sh
│   └── src/
│       ├── app/            # ルーティングとページのみ。データ取得は lib へ委譲
│       │   └── api/revalidate/  # Rails からの ISR 再検証を受ける
│       ├── components/
│       │   ├── ui/         # 汎用部品（Button, Tag, Rule, Frame, Field, Icon…）
│       │   ├── layout/     # Header, Footer, ThemeToggle
│       │   └── <feature>/  # home, blog, portfolio, about, gallery, contact
│       ├── content/        # オーナーが編集する中身（profile.ts, gallery.ts）
│       ├── lib/
│       │   ├── api/        # Rails クライアント。zod でレスポンス検証
│       │   ├── actions/    # Server Action（お問い合わせ）
│       │   ├── og/         # OG 画像の描画と同梱フォント
│       │   ├── env.ts      # 環境変数の検証
│       │   ├── seo.ts      # metadata / JSON-LD の生成
│       │   └── site.ts     # ナビと SNS リンク
│       ├── types/          # API 契約から導出した zod スキーマと型
│       └── styles/         # globals.css（トークン、prose、highlight）
└── backend/
    ├── app/
    │   ├── controllers/api/v1/   # 公開 API と admin/
    │   ├── models/               # Post, Tag, Project, Contact（フォームオブジェクト）
    │   ├── resources/            # Alba シリアライザ
    │   ├── services/             # MarkdownRenderer, ReadingTime, ContentFile, ContentSync, Revalidator
    │   └── mailers/
    ├── content/posts/            # 記事 Markdown（原本）
    ├── content/projects/         # プロジェクト Markdown（原本）
    └── lib/tasks/content.rake    # content:new / lint / sync
```

## API 契約（v1）

ベースパス `/api/v1`。全レスポンスは `application/json`。

| Method | Path | 認証 | 説明 |
| --- | --- | --- | --- |
| GET | `/posts` | 不要 | 公開済み記事一覧。`?tag=slug&page=1&per=20` |
| GET | `/posts/:slug` | 不要 | 記事詳細 |
| GET | `/tags` | 不要 | 公開記事を持つタグ一覧（記事数付き） |
| GET | `/projects` | 不要 | プロジェクト一覧（`position` 順） |
| GET | `/projects/:slug` | 不要 | プロジェクト詳細 |
| POST | `/contacts` | `X-Frontend-Secret`（1 時間 5 回 / IP） | お問い合わせ送信。メールをその場で送って 202 を返す。送れなければ 502（`delivery_failed`）。秘密が合わなければ 403 |
| GET | `/visits` | 不要 | 来場者数 `{ "data": { "total", "today", "yesterday" } }`。キャッシュさせない |
| POST | `/visits` | `X-Frontend-Secret`（1 時間 60 回 / IP） | 今日の来場者数を 1 増やし、増えた後の数を 201 で返す。1 日 1 回だけ呼ぶのはブラウザ側の責任。秘密が合わなければ 403 |
| POST | `/admin/revalidate` | Bearer | FE の ISR キャッシュを破棄。`{ "tags": ["posts"] }` |
| POST | `/admin/sync` | Bearer | `content/` を DB に反映してキャッシュを破棄 |
| GET | `/up` | 不要 | ヘルスチェック |

- 作成・更新・削除の管理系エンドポイントは持たない。コンテンツは Markdown → `content:sync` で反映する。
- ID ではなく `slug` で参照する。URL は `/blog/rrt-star` のようになる。
- 一覧は `{ data: [...], meta: { page, per, total, total_pages } }`、詳細は `{ data: {...} }` で包む。
- エラーは `{ error: { code, message, details? } }`。`not_found` `invalid` `unauthorized` `rate_limited`。
- 公開 API は `Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=600`。詳細は ETag も返す。
- 開発環境（`RAILS_ENV=development`）では下書きも返る。
- レート制限は Rack::Attack。本番の呼び出し元は Next.js のサーバーなので、FE は全リクエストに `X-Frontend-Secret`（`FRONTEND_API_SECRET`）、お問い合わせには利用者の IP を `X-Client-IP` で付ける。秘密が一致したときだけ BE は `X-Client-IP` で数え、読み取りの制限（120 回/分）からも外す。

### Post（一覧）

```json
{
  "slug": "rrt-star",
  "title": "RRT* アルゴリズムを理解する",
  "excerpt": "先頭 160 文字",
  "reading_time": 5,
  "cover_image": "/images/posts/rrt-star/cover.png",
  "status": "published",
  "published_at": "2025-10-06T00:00:00+09:00",
  "updated_at": "2025-10-07T12:00:00+09:00",
  "tags": [{ "slug": "algorithm", "name": "Algorithm" }]
}
```

### Post（詳細）

一覧の項目に加えて次を返す。

```json
{
  "body_html": "<h2 id=\"概要\">概要</h2><p>…</p>",
  "toc": [{ "id": "概要", "level": 2, "text": "概要" }],
  "previous_post": { "slug": "older", "title": "古い記事" },
  "next_post": null
}
```

- `body_html` は Rails 側で kramdown（GFM）+ rouge で HTML 化し、サニタイズ済み。FE は `react-markdown` を持たない。
- コードブロックは `<div class="language-ruby highlighter-rouge"><pre class="highlight"><code>` で包まれ、トークンは `class` 付き `<span>`。

### Tag

```json
{ "slug": "ruby", "name": "Ruby", "posts_count": 3 }
```

### Project

```json
{
  "slug": "enje-dev",
  "name": "enje.dev",
  "summary": "一行説明",
  "period": "2025.08 -",
  "tech_stack": ["Next.js", "Rails"],
  "links": { "github": "https://…", "demo": "https://…" },
  "cover_image": "/images/projects/enje-dev/cover.png",
  "position": 1,
  "status": "published",
  "updated_at": "…"
}
```

詳細では `body_html` が加わる。

### Contact（リクエスト）

```json
{ "contact": { "name": "…", "email": "…", "subject": "…", "message": "…", "website": "" } }
```

`website` は honeypot。値が入っていれば 422。

### Visit（来場者カウンター）

```json
{ "data": { "total": 1234, "today": 5, "yesterday": 7 } }
```

- 日ごと（東京時間）に 1 行の `visit_counts` に数える。IP など訪問者を見分ける情報は保存しない。
- 同じ人を何度も数えないのはブラウザの役目。FE の `VisitorCounter` は localStorage に「数えた日」を覚え、その日 1 回だけ `POST` し、ほかは `GET` する。localStorage が使えないブラウザでは数えない。
- ブラウザは CSP で外部に接続できないので、FE の `/api/visits`（Route Handler）が Rails を代わりに呼ぶ。Rails に届かなければ 503 を返し、カウンターは何も出さない。
- FE の `/api/visits` は、User-Agent がクローラー（Googlebot、Lighthouse、curl など）のものか、ほかのサイトからの呼び出し（`Sec-Fetch-Site` が `same-origin` でない。無ければ `Origin` で見る）なら数えず、いまの数を 200 で返す（`lib/visit-guard.ts`）。
- 書き込みの API（`POST /contacts` `POST /visits`）は、`X-Frontend-Secret` が `FRONTEND_API_SECRET`（未設定なら `REVALIDATE_SECRET`）と合うときだけ受ける（`FrontendRequest`）。Rails を直接呼んで FE の判定（honeypot、クローラー除け）を素通りされないようにするため。秘密を設定していない手元とテストでは通し、本番で秘密が無ければすべて断る。

## 計測と配信

- アクセス解析は Vercel Web Analytics（`@vercel/analytics`）。Cookie を使わず、スクリプトと送信先は同じドメイン（`/_vercel/insights/*`）なので CSP を変えずに済む。Vercel のダッシュボードで Analytics を有効にすると記録が始まる。
- `/feed.xml` で新しい記事 20 件の RSS 2.0 を配信する（ISR 1 時間）。全ページの `<head>` に `rel="alternate"` のリンクを入れる。

## キャッシュ戦略

- FE の fetch は `next: { tags: ["posts"] }` のようにタグ付けし、`revalidate` は 1 時間。
- Rails の `admin/sync` 完了時に `Revalidator` が FE の `/api/revalidate` を `x-revalidate-secret` 付きで呼ぶ。デプロイ時の `content:sync` は entrypoint から実行され、FE 側は次回アクセスの ISR で追いつく。
- Rails 側は `stale?` で ETag を返し、`Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=600` を付ける。

## 環境変数

| 名前 | 場所 | 用途 |
| --- | --- | --- |
| `API_URL` | FE | Rails のベース URL（本番は Render の `https://<サービス名>.onrender.com/api/v1`） |
| `NEXT_PUBLIC_SITE_URL` | FE | 正規 URL（`https://enje.dev`） |
| `REVALIDATE_SECRET` | FE / BE | BE から FE への ISR 再検証の共有秘密 |
| `FRONTEND_API_SECRET` | FE / BE | FE から BE への `X-Frontend-Secret` の共有秘密。`REVALIDATE_SECRET` と別の値にする。未設定なら `REVALIDATE_SECRET` を使う（分ける前の設定との互換） |
| `DATABASE_URL` | BE | PostgreSQL |
| `ADMIN_API_TOKEN` | BE | 管理系エンドポイント |
| `CONTACT_TO` | BE | お問い合わせ送信先。`RESEND_API_KEY` と揃うまで `/contacts` は 503 |
| `MAIL_FROM` | BE | 送信元（既定 `enje.dev <noreply@enje.dev>`） |
| `RESEND_API_KEY` | BE | メール送信。未設定でも起動はする |
| `SECRET_KEY_BASE` | BE | 本番のみ必須 |
| `CORS_ORIGINS` | BE | 追加許可オリジン（開発用） |

`.env.example` を FE / BE 双方に置き、起動時に zod / `ENV.fetch` で必須を検証する。

## デプロイ

- FE: Vercel。`output: "standalone"` は Docker 用に残すが Vercel では不要。セキュリティヘッダー（CSP など）は `next.config.ts`。
- BE: Render の Docker デプロイ（無料プラン）。`bin/docker-entrypoint` で `db:prepare`、`content:sync`、`content:revalidate`（FE の ISR キャッシュを破棄して、同期した中身をすぐ出させる）を実行する。
- DB: Neon の無料プラン。Render の無料 Postgres は 30 日で期限が切れるので使わない。
- すべて無料プランで動かす前提で、次を守る。
  - DB を常に見張る仕組みを置かない。Neon は 5 分使われないと止まって計算時間を節約するが、ポーリングがあると止まれず、月の無料枠（100 CU 時間）を使い切って DB が止まる。そのため Solid Queue と Solid Cache は使わない。メールはリクエストの中で送り、キャッシュ（レート制限のカウンタ）は Puma のメモリに置く（Puma は 1 台）。
  - Render は 15 分アクセスが無いと眠り、起きるのに 30〜60 秒かかる。GitHub Actions（`.github/workflows/keep-awake.yml`）が 14 分おきに `/up` を叩いて起こしておく。`/up` は DB に触れないので Neon は眠れる。無料枠は月 750 時間で、1 サービスを常に起こしておいても収まる。
  - 眠っていた場合に備えて、お問い合わせは Rails の起動を 60 秒まで待つ（`API_WAKE_TIMEOUT_MS`）。来場者数は 10 秒で諦める（数え漏れは許す）。
  - Vercel の関数、Render、Neon は同じ地域に置く。表示 1 回で Vercel → Render → Neon と往復するので、地域がばらばらだと遅くなる。

### Neon への移し方

1. Neon でプロジェクトを作る。地域は Render の backend と同じ（Render が Singapore なら AWS Singapore）にする。
2. 接続文字列は **直接つなぐ方**（ホスト名に `-pooler` が付かない方）を使う。接続プール経由の方は Rails の prepared statements やマイグレーションと相性が悪い。`sslmode=require` は付いたままにする。
3. Render の backend の環境変数 `DATABASE_URL` を 2 の文字列に替えて、再デプロイする。起動時の `db:prepare` がスキーマを作り、`content:sync` が記事と制作物を入れる。記事は Markdown が原本なので、古い DB から移すものは来場者数くらいしかない。
4. Vercel の Settings → Functions で、関数の地域を Render と同じ地域（Singapore なら `sin1`）にする。
5. GitHub のリポジトリの Settings → Secrets and variables → Actions → Variables に `KEEP_AWAKE_URL`（`https://<サービス名>.onrender.com/up`）を入れる。Actions の画面から Keep awake を手で一度走らせて、200 が返ることを確かめる。
6. Render の古い Postgres は消してよい。

GitHub は、リポジトリに 60 日間コミットが無いと定期実行のワークフローを止める。止まったら Actions の画面から有効にし直す。

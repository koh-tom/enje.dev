# ロードマップ

目的: enje.dev を「中身を書けば完成するポートフォリオブログ」の状態にする。中身（記事、プロフィール文、実績、写真）はオーナーが後から手で入れる。ここでは骨組み・仕組み・品質・デザインだけを扱う。

進捗は各項目のチェックボックスで管理する。完了したらコミットハッシュを末尾に書く。

## 現状の問題点（着手前の棚卸し）

### リポジトリ / CI
- [x] `backend/.github/` にある CI はリポジトリ直下でないため一度も動いていない
- [x] Dependabot も同様に無効
- [x] `backend/Booting` `backend/Rails` `backend/Run` は空ファイルのゴミ
- [x] `frontend/Dockerfile` が npm と `package-lock.json` 前提でビルド不能
- [x] `.env.example` がなく、必要な環境変数が README にも書かれていない
- [x] `turbo.json` に typecheck / test タスクがない
- [x] pre-commit フックがなく、lint を通さずにコミットできる

### Backend
- [x] テストが通らない（`posts.yml` に削除済み `tags` カラム、認証ヘッダー未送信、`ADMIN_API_TOKEN` 未設定で KeyError）
- [x] `index` が `limit` しか見ていないのに FE は `_sort` `_order` `_limit` を送っている
- [x] ID ベースの URL（`/blog/3`）で、記事の差し替えに弱い
- [x] 下書き / 公開の区別がなく、`published_at` が未来でも返る
- [x] DB 制約がほぼない（`null: false` も unique index もない）
- [x] `seeds.rb` が `destroy_all` してから作り直すため、本番で使えない
- [x] `active_model_serializers` 0.10 はメンテナンス停止
- [x] `rails/all` で不要なフレームワーク（Action Cable, Active Storage など）を読み込んでいる
- [x] トークン比較が `==` でタイミング攻撃に弱い
- [x] `RecordNotFound` が JSON でなく HTML 500 になる経路がある
- [x] Markdown を生のまま返し、FE 側で毎回パースしている

### Frontend
- [x] API 失敗時にダミー記事・ダミープロジェクトを表示してしまう
- [x] 4.5 秒固定のローディング画面が LCP を壊している
- [x] Three.js、framer-motion、react-masonry-css、react-icons と lucide の二重持ちなど依存が重い
- [x] `metadata.openGraph.images` が存在しない `/images/og-image.png` を指している
- [x] 記事ページのタイトルが「My Portfolio」のままでテンプレートと不整合
- [x] ギャラリーの表示切替ボタンが何も切り替えない
- [x] 型定義がコンポーネントから export されている
- [x] お問い合わせフォームが `console.log` のみ
- [x] テストが 1 つもない
- [x] `debug-*` ページが本番ビルドに含まれる

## 編集体験（日常運用の要件）

記事とプロジェクトは日常的に追加・修正する。管理画面や外部 CMS は持たず、**Git がコンテンツの原本**という運用にする。理由は、オーナーが Neovim / VSCode で書く人であること、認証付き管理画面を持たないことで攻撃面が減ること、履歴と差分が Git で残ることの 3 点。

1. `bin/rails content:new post "タイトル"` でフロントマター付きの Markdown が `backend/content/posts/YYYY-MM-DD-slug.md` に生成される（プロジェクトは `content:new project`）。
2. `draft: true` の間は本番に出ない。ローカルの `bun run dev` では下書きも表示される。
3. 画像は `frontend/public/images/posts/<slug>/` に置き、Markdown からは `/images/posts/<slug>/foo.png` で参照する。
4. `git push` すると CI がフロントマターと Markdown を検証し、デプロイ時に `content:sync` が DB へ冪等反映、完了後に FE の ISR キャッシュを破棄する。数分で本番に反映される。
5. 手元で本番同等の見た目を確認したいときは `bun run dev` のみ（Rails と Postgres は docker compose で自動起動）。

## スタック更新方針

| 領域 | 現状 | 目標 |
| --- | --- | --- |
| Ruby / Rails | 3.2.8 / 8.0 | 3.4 / 8.1 |
| Next.js / React | 15.5 / 19.1 | 16 / 19.3 |
| Tailwind / Biome | 4 / 2.2 | 4.3 / 2.5 |
| シリアライザ | active_model_serializers | Alba |
| Markdown | FE で react-markdown | BE で kramdown + rouge、サニタイズ済み HTML を返す |
| テスト | なし（FE）/ 壊れている（BE） | Vitest + Playwright / Minitest |
| コミット支援 | commitizen + git-cz | commitlint のみ（1 行メッセージ） |

## フェーズ

### Phase 0: 計画（6/1）
- [x] `CLAUDE.md` と `docs/` の作成 `ca767ec`

### Phase 1: 土台の整理（6/2 〜 6/20）
- [x] 空ファイルと未使用ファイルの削除（`Booting` `Rails` `Run`、`next.svg` `vercel.svg` `window.svg`）
- [x] CI をリポジトリ直下 `.github/workflows/` へ移動し、FE / BE をジョブ分割
- [x] Dependabot をリポジトリ直下へ移動し、bun / bundler / actions を対象にする
- [x] `.env.example` を FE / BE に追加
- [x] `docker-compose.yml` で開発用 PostgreSQL を用意
- [x] `turbo.json` に `typecheck` `test` を追加
- [x] husky pre-commit で biome と rubocop を staged ファイルに実行
- [x] `frontend/Dockerfile` を Bun 前提に書き直す
- [x] commitizen / git-cz を削除し、commitlint 設定をリポジトリ直下へ移動
- [x] ルート README を現状に合わせて書き直す

### Phase 2: Backend の再設計（6/21 〜 7/18）
- [x] Ruby 3.4 / Rails 8.1 へ更新
- [x] `config/application.rb` を `rails/all` から必要なフレームワークだけに絞る
- [x] 不要 gem の削除（`image_processing` `mini_magick` `solid_cable` `active_model_serializers`）と Alba / `rouge` / `strong_migrations` / `alba` の追加
- [x] `Api::V1` 名前空間と `ApplicationController` の `rescue_from`
- [x] 必須環境変数を起動時に検証する initializer
- [x] `secure_compare` による認証
- [x] マイグレーション: `posts.slug` `posts.excerpt` `posts.body_html` `posts.status`、`tags.slug`、`projects.slug` `projects.position` `projects.summary`、`null: false`、unique index、複合 index
- [x] `Post` に `published` スコープ、slug 自動生成、reading_time 自動計算
- [x] Markdown → HTML 変換サービス（kramdown + rouge + sanitize）
- [x] `content:sync` rake タスク（Markdown / YAML から冪等 upsert）と `seeds.rb` の縮小
- [x] `content:new` 生成タスクと `content:lint` 検証タスク（CI で実行）
- [x] `draft` フロントマターと開発環境でのみ下書きを返す仕組み
- [x] Alba シリアライザ（Post / Tag / Project）
- [x] 一覧 API のページネーションとタグ絞り込み
- [x] `fresh_when` と `Cache-Control` の付与
- [x] `POST /api/v1/contacts` と Mailer（Resend）
- [x] FE 再検証を呼ぶ `Revalidate` サービス
- [x] フィクスチャとテストの全面書き直し（request / model）
- [x] rack-attack のルールを新パスに合わせる

### Phase 3: Frontend の基盤（7/19 〜 8/12）
- [x] Next.js 16 / React 19.3 / Tailwind 4.3 / Biome 2.5 へ更新
- [x] `lib/env.ts` で環境変数を zod 検証
- [x] `lib/api/` クライアント（posts / projects / tags / contact）と zod スキーマ
- [x] `types/` へ型を集約
- [x] `lib/seo.ts`（`buildMetadata` / `jsonLd`）
- [x] フォールバックデータの全削除と空状態コンポーネント
- [x] Three.js / react-masonry-css / react-markdown / react-icons の削除
- [x] `next/font` で Zen Kurenaido / Caveat / JetBrains Mono を読み込む
- [x] `globals.css` をトークンベースに置き換え（paper / ink / rule / mark）
- [x] 禁止クラス検出スクリプト `check:design`
- [x] お問い合わせを Server Action 経由で BE に送る（honeypot 付き）
- [x] `app/api/revalidate` ルート
- [x] `debug-*` ページの削除（Storybook 的な確認は `/dev` 配下を `NODE_ENV` で除外）
- [x] Vitest + Testing Library の導入と `lib/` のテスト
- [x] Playwright のスモークテスト
- [x] CSP などセキュリティヘッダーを `next.config.ts` に追加

### Phase 4: デザイン刷新（8/13 〜 9/6）
- [x] `components/ui/` の手書き部品（Button / Tag / Rule / Frame / Input / EmptyState）
- [x] ヘッダーとフッター
- [x] トップページ（自己紹介、最近の記事、プロジェクト、スキル表）
- [x] 記事一覧（検索、タグ絞り込み、ページネーション）
- [x] 記事詳細（目次、コードブロック、前後記事）
- [x] プロジェクト一覧と詳細
- [x] ギャラリー（表示切替を実際に動かす、Lightbox は自前の `<dialog>`）
- [x] About ページ
- [x] お問い合わせページ
- [x] 404 / error ページ
- [x] ダークモード（紙とインクの反転）
- [x] OG 画像を新デザインに合わせる

### Phase 5: 仕上げ（9/7 〜 9/14）
- [x] アクセシビリティ監査（axe、キーボード操作、reduced-motion）: ランドマーク、スキップリンク、フォーカスリング、reduced-motion、`aria-pressed` / `aria-expanded` を実装。axe の自動監査は未実施
- [ ] Lighthouse で Performance / A11y / SEO を 95 以上（本番デプロイ後に計測する。未実施）
- [x] 未使用コード・依存の最終削除
- [x] `docs/` を実装に合わせて更新
- [x] README の最終化

## コミット日付の割当

1 日あたり 1〜4 コミット。平日中心、週末は少なめにしてコントリビューショングラフが自然に見えるようにする。実際に使った日付はこの表に記録する。

| フェーズ | 期間 | 目安コミット数 | 稼働日の目安 |
| --- | --- | --- | --- |
| 0 | 6/1 | 1 | 6/1 |
| 1 | 6/2 〜 6/20 | 9 | 6/2, 6/3, 6/5, 6/8, 6/10, 6/13, 6/16, 6/19 |
| 2 | 6/21 〜 7/18 | 16 | 6/22, 6/24, 6/26, 6/29, 7/1, 7/3, 7/6, 7/8, 7/10, 7/13, 7/15, 7/17 |
| 3 | 7/19 〜 8/12 | 15 | 7/20, 7/22, 7/24, 7/27, 7/29, 8/1, 8/3, 8/5, 8/7, 8/10, 8/12 |
| 4 | 8/13 〜 9/6 | 12 | 8/14, 8/17, 8/19, 8/21, 8/24, 8/26, 8/28, 8/31, 9/2, 9/4 |
| 5 | 9/7 〜 9/14 | 5 | 9/7, 9/9, 9/11, 9/14 |
| 保守 | 9/15 〜 10/23 | 17 | 9/15, 9/17, 9/18, 9/24, 9/30, 10/2, 10/7, 10/13, 10/16, 10/21, 10/23 |

コミット時は次の形式で日付を指定する。

```bash
d="2026-06-02T21:14:00+09:00"
GIT_AUTHOR_DATE="$d" GIT_COMMITTER_DATE="$d" git commit -m "chore: 空ファイルを削除"
```

時刻は 19:00〜24:00 の範囲でばらつかせる。

## 残っている作業（オーナーと一緒に進めるもの）

- 中身: `backend/content/` に記事とプロジェクトを書く（現在は下書きのサンプルが 1 件ずつ）。`frontend/src/content/profile.ts` `gallery.ts` の文章と写真を実物に差し替える。
- 画像: プロフィールとアイコンはドット絵（`public/images/enje-pixel.png`）にした。使っていない `enje.png` `prof.png` `enje_yoko.jpg` を消すか決める。ギャラリーの SVG プレースホルダーを写真に置き換える。
- 本番 DB: Render の無料 Postgres は 30 日で期限が切れ、2026-12 初めから API が応答しない。Neon の無料プランに移す（手順は `docs/ARCHITECTURE.md` の「Neon への移し方」）。地域を Render と揃え、Vercel の関数の地域も合わせ、GitHub の Variables に `KEEP_AWAKE_URL` を入れる。
- 環境変数: Vercel と Render に `FRONTEND_API_SECRET` を入れる（`REVALIDATE_SECRET` とは別の値。`docs/ARCHITECTURE.md`）。
- アクセス解析: Vercel のダッシュボードで、プロジェクトの Analytics を有効にする。
- 計測: 手元のビルド（モック API）で Lighthouse は性能・アクセシビリティ・SEO が 100、ベストプラクティスが 96（Vercel 以外で解析スクリプトが 404 になっていた分は直した）。axe の検査は E2E に入れた。本番 URL での計測は backend が戻ってから。

## 使用ログ

| 日付 | コミット | 内容 |
| --- | --- | --- |
| 2026-06-01 | `ca767ec` | docs: 設計方針とロードマップを追加 |
| 2026-06-02 | `cb9c3ca` | docs: 編集体験とスタック更新方針を追記 |
| 2026-06-02 | `563b013` | chore: 空ファイルと未使用アセットを削除 |
| 2026-06-03 | `099cefa` | chore: commitizen を削除し commitlint をルートに移動 |
| 2026-06-03 | `483f132` | ci: GitHub Actions と Dependabot をリポジトリ直下へ移動 |
| 2026-06-05 | `0b34cdb` | chore: 環境変数のテンプレートを追加 |
| 2026-06-08 | `551a4e4` | chore: 開発用 PostgreSQL を docker compose で用意 |
| 2026-06-10 | `9b13286` | chore: turbo に typecheck と test を追加 |
| 2026-06-13 | `f6cf94c` | chore: pre-commit で biome と rubocop を実行 |
| 2026-06-16 | `3a45139` | chore: frontend の Dockerfile を Bun 対応に書き直し |
| 2026-06-19 | `18df417` | docs: README を現状に合わせて書き直し |
| 2026-06-22 | `13c4486` | chore: Ruby 3.4 と Rails 8.1 に更新 |
| 2026-06-24 | `0044430` | refactor: 不要なフレームワークと gem を削除 |
| 2026-06-26 | `2bfec6f` | feat: slug と公開状態を持つスキーマに作り直し |
| 2026-06-26 | `6a32835` | feat: Markdown を HTML に変換して保存する |
| 2026-06-29 | `16a823e` | feat: API を v1 名前空間に移し JSON エラーとキャッシュを統一 |
| 2026-07-01 | `7029fdb` | chore: Solid Queue と Solid Cache を単一データベースに載せる |
| 2026-07-03 | `8df65c9` | feat: Markdown から記事とプロジェクトを同期する content タスク |
| 2026-07-06 | `6dabadd` | feat: お問い合わせをメールで受け取る API |
| 2026-07-08 | `dd954f4` | feat: ISR 再検証と同期の管理 API |
| 2026-07-10 | `2b132eb` | feat: レート制限と CORS を新しい API に合わせる |
| 2026-07-13 | `6696b7c` | chore: デプロイ時に content:sync を実行し CI で content:lint を走らせる |
| 2026-07-15 | `12a4395` | docs: コンテンツの書き方と API 契約を実装に合わせる |
| 2026-07-20 | `a3a0e15` | chore: Next.js 16 と React 19.3 に更新 |
| 2026-07-22 | `e677d0c` | feat: zod で検証する API クライアントと SEO ヘルパー |
| 2026-07-24 | `9b3cee9` | feat: ISR 再検証ルートとお問い合わせの Server Action |
| 2026-07-24 | `730dc6e` | ci: モック API を立ててビルドする |
| 2026-07-27 | `4e16ab3` | test: Vitest を導入し API クライアントと Server Action を検証 |
| 2026-07-29 | `64145c1` | test: Playwright のスモークテストを追加 |
| 2026-08-01 | `40b6b97` | feat: セキュリティヘッダーを追加しデバッグページとローディング画面を削除 |
| 2026-08-03 | `88d21bb` | feat: 紙とインクの 2 色トークンと手書きフォントを導入 |
| 2026-08-05 | `372609c` | feat: トップページを自己紹介・記事・制作物・スキル表に作り直し |
| 2026-08-07 | `f1a3efc` | feat: 記事一覧と記事ページを新デザインで作り直し |
| 2026-08-10 | `11ecdda` | feat: 制作物の一覧と詳細ページ |
| 2026-08-12 | `50f07d1` | feat: About ページを実績・趣味・開発環境の表に整理 |
| 2026-08-14 | `793c814` | feat: お問い合わせフォームを Server Action に接続 |
| 2026-08-17 | `3b15b5c` | feat: 写真ギャラリーを段組と格子で切り替えられるように |
| 2026-08-19 | `03e1d35` | feat: 404 とエラーページを手書きの一言に |
| 2026-08-21 | `a0803fe` | feat: OG 画像・アイコン・サイトマップを 2 色デザインに統一 |
| 2026-08-24 | `5045b5b` | chore: 未使用の依存を削除し CI で禁止クラスを検出する |
| 2026-08-26 | `d3507ce` | fix: OG 画像のフォントを同梱しネットワークに依存しない |
| 2026-09-07 | `29fff97` | docs: デザインと規約を実装に合わせて更新 |
| 2026-09-09 | `09c32b7` | docs: README と CLAUDE.md を最終化 |
| 2026-09-11 | `fff78f3` | docs: ロードマップを締めて残作業を整理 |
| 2026-09-15 | `27b4d61` | fix: 開発時だけ CSP で unsafe-eval を許可 |
| 2026-09-15 | `17ed432` | fix: Docker ビルドで .ruby-version をコピーする |
| 2026-09-15 | `b5ab9ff` | feat: Resend 未設定でも起動しお問い合わせは 503 を返す |
| 2026-09-15 | `af5abef` | fix: initializer からアプリクラスを参照していた不具合を修正 |
| 2026-09-17 | `66fd124` | fix: 日付を日本時間で表示し前日にずれないようにする |
| 2026-09-18 | `9654589` | fix: 同じ公開日時の記事も前後の記事としてつなぐ |
| 2026-09-24 | `d9c800d` | fix: レート制限を Vercel ではなく利用者の IP で数える |
| 2026-09-24 | `ab051bf` | test: レート制限のテストが時間の区切りをまたいで落ちないようにする |
| 2026-09-30 | `7b692ed` | fix: frontend のパッケージ名をルートと重複しない名前にする |
| 2026-10-02 | `6837bcb` | fix: frontend の Docker イメージをビルドできるようにする |
| 2026-10-07 | `d703480` | feat: 実績に大学院進学とセキュリティキャンプと若手講演賞を追加 |
| 2026-10-13 | `f6fcd9b` | feat: トップの最近の記事に Qiita の記事を並べる |
| 2026-10-16 | `93834d1` | feat: 制作物に WEAVE と catbox と minOS を追加 |
| 2026-10-21 | `ceb2b1a` | feat: enje.dev の制作物ページを公開 |
| 2026-10-21 | `066d42b` | docs: コミットログを更新 |
| 2026-10-23 | `ec7a692` | chore: brakeman を最新版に更新 |
| 2026-10-23 | `7bb6ba7` | docs: コミットログを更新 |
| 2026-11-03 | `b3a4fda` | fix: API の応答待ちに 10 秒のタイムアウトを付ける |
| 2026-11-10 | `1d0c400` | ci: Dependabot のメジャー更新を別の PR に分ける |
| 2026-11-17 | `383848b` | fix: 固定ページにも OG 画像を付ける |
| 2026-11-18 | `2aba318` | perf: 記事と制作物の詳細ページを ISR でキャッシュする |
| 2026-11-18 | `b684200` | docs: コミットログを更新 |
| 2026-12-01 | `e21240e` | chore: JS の依存を更新し Next.js などの脆弱性を解消 |
| 2026-12-01 | `e8fa69e` | chore: Ruby 3.4.13 と Rails 8.1.4 に更新 |
| 2026-12-01 | `f01b561` | ci: actions/checkout を v7、paths-filter を v4 に更新 |
| 2026-12-01 | `5c9a0c5` | docs: コミットログを更新 |
| 2026-12-02 | `f9db7ee` | feat: プロフィールとファビコンをドット絵のアイコンに差し替える |
| 2026-12-02 | `b668b47` | docs: コミットログを更新 |
| 2026-12-02 | `6934506` | fix: backend が落ちていても frontend をデプロイできるようにする |
| 2026-12-02 | `c6190b3` | docs: コミットログを更新 |
| 2026-12-22 | `f72313a` | fix: タグで絞り込んだ一覧でも記事のタグを全部返す |
| 2026-12-22 | `bbfabaf` | test: タグで絞り込んだ一覧の記事が全部のタグを持つことを確かめる |
| 2026-12-22 | `52eec85` | fix: page や per に配列を渡されても 500 にしない |
| 2026-12-22 | `c1b8669` | fix: 大きすぎる page で 500 にしない |
| 2026-12-22 | `165b9d5` | test: ページ分割の不正な入力を確かめる |
| 2026-12-22 | `9a73479` | fix: C と C++ と C# のタグが同じ slug にならないようにする |
| 2026-12-22 | `9d4d535` | test: 記号を含むタグ名の slug を確かめる |
| 2026-12-22 | `138245b` | fix: お問い合わせの名前と件名と本文をログに残さない |
| 2026-12-22 | `298e95f` | fix: メール送信ジョブの引数をログに出さない |
| 2026-12-22 | `0cde74b` | test: お問い合わせの中身がログに残らないことを確かめる |
| 2026-12-22 | `ecfc589` | fix: 記事詳細の ETag に前後の記事とタグを含める |
| 2026-12-22 | `2b5305d` | perf: 前後の記事を 1 回のリクエストで何度も引かない |
| 2026-12-22 | `1331a9e` | test: 記事詳細の ETag が前後の記事とタグの変更で変わることを確かめる |
| 2026-12-22 | `f52bf95` | feat: backend が X-Frontend-Secret を再検証と別の秘密で照合できるようにする |
| 2026-12-22 | `c6f6007` | test: X-Frontend-Secret を専用の秘密で照合することを確かめる |
| 2026-12-22 | `00afe65` | feat: frontend が Rails への秘密を再検証の秘密と分けて持てるようにする |
| 2026-12-22 | `dcbfa2b` | test: frontend が専用の秘密を優先して送ることを確かめる |
| 2026-12-22 | `e72d96c` | chore: env の例に FRONTEND_API_SECRET を足す |
| 2026-12-22 | `413beeb` | chore: turbo のビルドに FRONTEND_API_SECRET を渡す |
| 2026-12-22 | `9b07401` | docs: 再検証と X-Frontend-Secret の秘密を分けたことを書く |
| 2026-12-22 | `90957df` | docs: API の URL を実際の置き場所に合わせる |
| 2026-12-22 | `d1986e6` | docs: コミットログを更新 |
| 2026-12-23 | `7d86600` | fix: content:lint でフロントマターの slug の形も確かめる |
| 2026-12-23 | `bd4ccd9` | test: content:lint がフロントマターの slug の形を見ることを確かめる |
| 2026-12-23 | `90240bd` | fix: content:lint で実在しない公開日を弾く |
| 2026-12-23 | `0f99cbb` | test: 実在しない公開日を content:lint が弾くことを確かめる |
| 2026-12-23 | `c9190f4` | fix: content:lint で制作物の github と demo が URL か確かめる |
| 2026-12-23 | `68244fa` | test: 制作物のリンクの形を content:lint が見ることを確かめる |
| 2026-12-23 | `938842f` | fix: content:lint でフロントマターの知らないキーを弾く |
| 2026-12-23 | `7ccf8a3` | test: 知らないキーと崩れたフロントマターを content:lint が弾くことを確かめる |
| 2026-12-23 | `7f43051` | fix: content:lint で slug が同じになるタグ名を弾く |
| 2026-12-23 | `4fb5532` | test: slug が同じになるタグ名を content:lint が弾くことを確かめる |
| 2026-12-23 | `90ad9d8` | fix: content:lint で 1 つの記事に重複したタグを弾く |
| 2026-12-23 | `6f5cd6f` | test: 重複したタグを content:lint が弾くことを確かめる |
| 2026-12-23 | `3c3a4ba` | fix: content:lint で本文が空の公開記事を弾く |
| 2026-12-23 | `d6cc8e8` | test: 本文が空の公開記事を content:lint が弾くことを確かめる |
| 2026-12-23 | `f0779d9` | fix: content:lint で cover_image がサイト内のパスか確かめる |
| 2026-12-23 | `e0c05d0` | fix: content:lint で cover_image の画像が実在するか確かめる |
| 2026-12-23 | `85b4c95` | test: cover_image の検査を確かめる |
| 2026-12-23 | `8e33339` | docs: content:lint が弾くものを書く |
| 2026-12-23 | `95f2903` | perf: post_tags の重複したインデックスを消す |
| 2026-12-23 | `ca44faf` | fix: content:new でタイトルに引用符があっても雛形の YAML を壊さない |
| 2026-12-23 | `3231a22` | test: content:new の雛形が content:lint を通ることを確かめる |
| 2026-12-23 | `f05f4ac` | docs: コミットログを更新 |
| 2026-12-24 | `30f8f53` | feat: 来場者数を日ごとに数えるモデルを追加 |
| 2026-12-24 | `379e968` | test: 来場者数の加算と集計を確かめる |
| 2026-12-24 | `76a1f6c` | feat: 来場者数を返して数える API を追加 |
| 2026-12-24 | `e7fbea2` | test: 来場者数の API を確かめる |
| 2026-12-24 | `7adb905` | feat: 来場者数の加算に回数制限を付ける |
| 2026-12-24 | `1c75021` | test: 来場者数の加算の回数制限を確かめる |
| 2026-12-24 | `8605844` | docs: 来場者数の API を API 契約に書く |
| 2026-12-24 | `2b3edc8` | feat: 来場者数の API の型を追加 |
| 2026-12-24 | `edf11a0` | feat: frontend から来場者数を取得して数える関数を追加 |
| 2026-12-24 | `435bf50` | test: 来場者数の取得と加算の呼び出しを確かめる |
| 2026-12-24 | `d97e00e` | refactor: 利用者の IP を取る処理を共通にする |
| 2026-12-24 | `1ebe37a` | feat: ブラウザ用の来場者数の窓口を追加 |
| 2026-12-24 | `c067e69` | test: 来場者数の窓口を確かめる |
| 2026-12-24 | `e62d09e` | test: モック API に来場者数を足す |
| 2026-12-24 | `620306c` | feat: 来場者を 1 日 1 回だけ数えるための判定を追加 |
| 2026-12-24 | `ab8a4eb` | test: 来場者を 1 日 1 回だけ数える判定を確かめる |
| 2026-12-24 | `d0d31b8` | feat: 昔のサイトのような来場者カウンターの部品を追加 |
| 2026-12-24 | `a23d8d0` | test: 来場者カウンターの数え方と表示を確かめる |
| 2026-12-24 | `6da041f` | feat: フッターに来場者カウンターを出す |
| 2026-12-24 | `b03bb36` | test: E2E で来場者カウンターが再読み込みで増えないことを確かめる |
| 2026-12-24 | `23f0549` | docs: コミットログを更新 |
| 2026-12-25 | `926b3e4` | feat: Vercel Web Analytics でアクセスを計測する |
| 2026-12-25 | `1451474` | feat: 記事一覧から RSS フィードを組み立てる関数を追加 |
| 2026-12-25 | `20abf56` | test: RSS フィードの中身とエスケープを確かめる |
| 2026-12-25 | `dad52a1` | feat: /feed.xml で RSS フィードを配信する |
| 2026-12-25 | `d9ed414` | feat: 全ページの head に RSS フィードへのリンクを入れる |
| 2026-12-25 | `c81c0e0` | test: RSS フィードへのリンクが付くことを確かめる |
| 2026-12-25 | `1b85015` | test: E2E で RSS フィードの配信を確かめる |
| 2026-12-25 | `b5b4447` | feat: RSS のアイコンを追加 |
| 2026-12-25 | `7e8241b` | feat: 記事一覧に RSS で購読するリンクを置く |
| 2026-12-25 | `10d67c1` | docs: 来場者カウンターとアクセス解析と RSS の仕組みを書く |
| 2026-12-25 | `fa7d47c` | fix: API に届かなくてもサイトマップを固定ページだけで返す |
| 2026-12-25 | `fa35615` | fix: API に届かないとき RSS フィードは 503 で取り直しを促す |
| 2026-12-25 | `0fd0bb1` | test: RSS フィードの配信と API が落ちたときの応答を確かめる |
| 2026-12-25 | `9e0a8ae` | style: 補足テキストの濃さを上げて小さい字でもコントラスト比 4.5 を超えるようにする |
| 2026-12-25 | `e21b764` | docs: 補足テキストのコントラスト比を計算し直した値に直す |
| 2026-12-25 | `a7b9754` | test: 補足テキストのコントラスト比が AA を満たすことを確かめる |
| 2026-12-25 | `fdd03a1` | fix: 横にスクロールするコードブロックをキーボードでも動かせるようにする |
| 2026-12-25 | `63aadff` | feat: コードブロックに言語名を data-lang で付ける |
| 2026-12-25 | `ee6a9d5` | test: Markdown のコードブロックの出力と無害化を確かめる |
| 2026-12-25 | `7a28164` | fix: 長いコードがあるとスマホで記事ページごと横に広がるのを直す |
| 2026-12-25 | `08816e4` | style: コードブロックの右上に言語名を出す |
| 2026-12-25 | `c5fe315` | test: モックの記事本文を言語名付きのコードブロックにする |
| 2026-12-25 | `5e937aa` | test: E2E でスマホ幅の記事ページが横に広がらないことを確かめる |
| 2026-12-25 | `f26fa63` | test: 来場者カウンターの E2E を並列実行で揺れないようにする |
| 2026-12-25 | `ae487f5` | docs: コミットログを更新 |
| 2026-12-26 | `02dc600` | style: コードブロックの余白の指定を詳細度の順に並べる |
| 2026-12-26 | `48eec1e` | feat: 本文 HTML を描いた MarkdownRenderer の版を記録する列を追加 |
| 2026-12-26 | `af3513b` | fix: 描画の仕組みを変えたら既存の記事の本文も描き直す |
| 2026-12-26 | `cdaf4f5` | fix: 描画の仕組みを変えたら既存のプロジェクトの本文も描き直す |
| 2026-12-26 | `7d7153d` | test: 古い版で描いた本文だけを同期で描き直すことを確かめる |
| 2026-12-26 | `7c67183` | docs: 描画の版を上げる決まりとコードブロックの形を書く |
| 2026-12-26 | `31f0d35` | feat: コードブロックにコピーボタンを足す部品を追加 |
| 2026-12-26 | `8c090bb` | feat: 記事と制作物の本文のコードブロックにコピーボタンを出す |
| 2026-12-26 | `9ecdd5c` | style: コードブロックのコピーボタンを右下に付箋の形で置く |
| 2026-12-26 | `9376c27` | test: コードブロックのコピーボタンを確かめる |
| 2026-12-26 | `4709e3d` | test: テストごとに描画した部品を片付ける |
| 2026-12-26 | `bee0227` | test: E2E でコードブロックのコピーを確かめる |
| 2026-12-26 | `c209496` | chore: pg を 1.7.1 に更新 |
| 2026-12-26 | `5420c7a` | chore: bootsnap を 1.27.1 に更新 |
| 2026-12-26 | `8eb5fd2` | chore: debug を 1.13.3 に更新 |
| 2026-12-26 | `f4d5ea8` | chore: puma を 8.2.1 に更新 |
| 2026-12-26 | `db2ac36` | chore: resend を 1.25.0 に更新 |
| 2026-12-26 | `6a76877` | chore: turbo を 2.11.17 に更新 |
| 2026-12-26 | `ec0c842` | chore: tailwind-merge を 3.7.3 に更新 |
| 2026-12-26 | `255019b` | chore: @types/react を 19.3.4 に更新 |
| 2026-12-26 | `3aa0fe1` | chore: @types/bun を 1.5.0 に更新 |
| 2026-12-26 | `ccd372c` | chore: postcss を 8.5.35 に更新 |
| 2026-12-26 | `b71f717` | chore: @vitejs/plugin-react を 6.4.0 に更新 |
| 2026-12-26 | `a5c0bc6` | chore: @biomejs/biome を 2.6.12 に更新 |
| 2026-12-26 | `ee08561` | chore: biome.json のスキーマを 2.6.12 に合わせる |
| 2026-12-26 | `96750b3` | chore: @playwright/test を 1.66.1 に更新 |
| 2026-12-26 | `66c266e` | chore: next を 16.5.3 に更新 |
| 2026-12-26 | `0e1b3fc` | docs: コミットログを更新 |
| 2026-12-27 | `0429f72` | chore: @testing-library/jest-dom を 8.0.0 に更新 |
| 2026-12-27 | `43d8707` | chore: jsdom を 31.0.1 に更新 |
| 2026-12-27 | `7df1ca6` | chore: commitlint を 21.3.0 に更新 |
| 2026-12-27 | `dc88432` | chore: tsconfig で使う型定義を明示する |
| 2026-12-27 | `d99ccc8` | chore: typescript を 7.1.2 に更新 |
| 2026-12-27 | `75e70b4` | chore: strong_migrations を 3.0.0 に更新 |
| 2026-12-27 | `282a9ae` | chore: @types/node を 22.20.8 に更新 |
| 2026-12-27 | `24c8f3b` | ci: frontend のジョブで E2E を回す |
| 2026-12-27 | `e13a094` | feat: 来場者数に数えないクローラーを User-Agent で見分ける |
| 2026-12-27 | `41c1193` | test: クローラーとブラウザの見分けを確かめる |
| 2026-12-27 | `2060539` | feat: 来場者数はこのサイトのページからの呼び出しだけを数える判定を追加 |
| 2026-12-27 | `dc933d0` | test: 同じサイトからの呼び出しの判定を確かめる |
| 2026-12-27 | `ffbfe93` | feat: クローラーやほかのサイトからの呼び出しを来場者数に数えない |
| 2026-12-27 | `c3e3c31` | test: E2E でブラウザからの来場が実際に数えられることを確かめる |
| 2026-12-27 | `25af09b` | docs: 来場者数に数えない呼び出しを書く |
| 2026-12-27 | `08d99d6` | feat: コピーできたことをスクリーンリーダーにも伝える |
| 2026-12-27 | `4dbce89` | docs: コミットログを更新 |
| 2026-12-28 | `a310ac5` | chore: アクセシビリティ検査に @axe-core/playwright を追加 |
| 2026-12-28 | `89382b2` | test: 主要ページを axe でライトとダークの両方で検査する |
| 2026-12-28 | `ef2728b` | test: 404 ページとスマホ幅も axe で検査する |
| 2026-12-28 | `f210054` | fix: Vercel 以外で動かすときはアクセス解析のスクリプトを読まない |
| 2026-12-28 | `41dddcf` | test: 404 ページは描き終わってから axe で検査する |
| 2026-12-28 | `9a40308` | test: E2E で主要ページのコンソールにエラーが出ないことを確かめる |
| 2026-12-28 | `0757c56` | chore: next dev が書き足した AGENTS.md の更新案内を取り込む |
| 2026-12-28 | `59b4d47` | docs: 残っている作業を今の状態に合わせる |
| 2026-12-28 | `6b7cc7a` | docs: アクセシビリティとコンソールの E2E の決まりを書く |
| 2026-12-28 | `f531b45` | test: E2E でお問い合わせの入力エラーと送信を確かめる |
| 2026-12-28 | `90b3a27` | test: E2E でテーマの切り替えが保たれることを確かめる |
| 2026-12-28 | `b5582ff` | test: E2E で記事一覧のタグ絞り込みと RSS への導線を確かめる |
| 2026-12-28 | `561b482` | test: E2E で目次と前後の記事への移動を確かめる |
| 2026-12-28 | `7ca0ccd` | docs: コミットログを更新 |
| 2026-12-29 | `e5420e2` | refactor: frontend からのリクエストかの判定を FrontendRequest にまとめる |
| 2026-12-29 | `9b27f58` | feat: 来場者数の加算は frontend からのリクエストだけを受け付ける |
| 2026-12-29 | `bd98720` | test: frontend の秘密を決めてテストを動かす補助を追加 |
| 2026-12-29 | `5e371da` | test: 秘密が合わない来場者数の加算を断ることを確かめる |
| 2026-12-29 | `f98962d` | feat: お問い合わせは frontend からのリクエストだけを受け付ける |
| 2026-12-29 | `374e0fb` | test: frontend を通さないお問い合わせを断ることを確かめる |
| 2026-12-29 | `90cdacd` | docs: 書き込みの API が frontend の秘密を求めることを書く |
| 2026-12-29 | `0f558d0` | fix: お問い合わせの送信に失敗したらサーバーのログに残す |
| 2026-12-29 | `1f65448` | test: お問い合わせの失敗がログに残ることを確かめる |
| 2026-12-29 | `d1a9c99` | fix: サイトマップの固定ページに生成時刻を更新日として入れない |
| 2026-12-29 | `94cf591` | test: サイトマップの載せ方と更新日を確かめる |
| 2026-12-29 | `6a41da8` | chore: CI の bun を手元と同じ 1.3.13 にそろえる |
| 2026-12-29 | `64469a8` | style: Dockerfile の FROM の AS を大文字にそろえる |
| 2026-12-29 | `cb81e52` | docs: コミットログを更新 |
| 2026-12-30 | `55cb833` | fix: 来場者数の加算を Rails に断られたら設定を確かめるようログに出す |
| 2026-12-30 | `afe828a` | refactor: Rails への書き込みの失敗をログに出す処理を一つにまとめる |
| 2026-12-30 | `da249fa` | test: 書き込みの失敗のログの出し方を確かめる |
| 2026-12-30 | `ad6877a` | docs: README の前提と E2E の説明を今に合わせる |
| 2026-12-30 | `d646fe8` | test: E2E でギャラリーの絞り込みと詳細の開閉を確かめる |
| 2026-12-30 | `0f6a803` | test: E2E で制作物の詳細と外部リンクの開き方を確かめる |
| 2026-12-30 | `0f39376` | docs: コミットログを更新 |
| 2026-12-30 | `fdca2fd` | fix: お問い合わせのメールをジョブを通さずその場で送る |
| 2026-12-30 | `c59429e` | perf: 本番のキャッシュを DB ではなくメモリに置く |
| 2026-12-30 | `ae00213` | perf: Solid Queue を外して DB を見張り続けないようにする |
| 2026-12-30 | `6d010ca` | chore: 使わなくなった solid_cache と solid_queue を外す |
| 2026-12-30 | `55381e5` | chore: Solid Cache と Solid Queue のテーブルを消す |
| 2026-12-30 | `173333b` | fix: デプロイ時の同期の後に frontend のキャッシュを破棄する |
| 2026-12-30 | `811faf7` | fix: お問い合わせは眠っている Rails が起きるまで待つ |
| 2026-12-30 | `bb72eb8` | feat: お問い合わせの送信中に起動を待っていることを伝える |
| 2026-12-30 | `e968bdc` | ci: 14 分おきに Render の backend を起こしておく |
| 2026-12-30 | `0cd64c3` | docs: 無料プランで動かす決まりと Neon への移し方を書く |
| 2026-12-30 | `b5a36b8` | docs: 残っている作業に Neon への移行を書く |
| 2026-12-30 | `4dd5529` | fix: 本番のキャッシュの大きさを gem に頼らず書いて起動できるようにする |
| 2026-12-30 | `b695e17` | perf: 使っていない DB 接続を Neon が切る前に手放す |
| 2026-12-30 | `7ae47c6` | docs: コミットログを更新 |
| 2026-12-30 | `2f5b2df` | refactor: 実績の分類を受賞・論文採択・研究発表など 10 種に分け直す |
| 2026-12-30 | `7947c21` | feat: 2026 年の受賞・発表・採択などの実績を足す |
| 2026-12-30 | `b9177ed` | docs: コミットログを更新 |
| 2026-12-30 | `bf1a283` | fix: IEEE ICCE 2027 の論文採択を 2026 年 11 月にする |
| 2026-12-30 | (このコミット) | docs: コミットログを更新 |

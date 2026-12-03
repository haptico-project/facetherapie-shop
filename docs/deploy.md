# デプロイ

本番（https://facetherapie.shop/）は Cloudflare Pages で配信している。

デプロイの入口は **`npm run deploy`**、実処理は `scripts/deploy.mjs`（Node のみ、追加の依存なし）。GitHub Actions でも手元の Mac／Windows でも、**同じ入口を同じ環境変数で**実行する。

- `npm run deploy` の流れ：`npm run build` → `build/` から `404.html` を除いた成果物を用意 → `wrangler pages deploy`（npm exec 経由）
  - 404.html を除くのは、Pages の SPA モード（未知のパスに 200 で index.html を返す）を効かせるため。
- 設定はすべて環境変数。一覧と説明は `.env.example` にある。

## GitHub Actions（通常の経路）

- ワークフローは `.github/workflows/deploy.yml`。`npm ci` のあとに `npm run deploy` を呼ぶ。
- main への push（アプリのソース・設定・`scripts/` の変更）と、手動実行（Actions 画面の Run workflow）で動く。
- 値は GitHub の Environment `production` から渡す。
  - Secret：`CLOUDFLARE_API_TOKEN`
  - Variables：`CLOUDFLARE_ACCOUNT_ID`。必要なら `PAGES_PROJECT` と `PAGES_BRANCH` も置く（未設定なら既定値）

## 手元から直接デプロイする（Mac／Windows 共通。Actions が使えないとき）

1. `.env.example` を `.env` にコピーし、`CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を記入する（初回のみ）。`.env` はコミットしない。
2. 次を実行する。

```sh
npm ci                       # 依存を lock どおりに入れる（Actions と同じ）
npm run deploy -- --dry-run  # まず確認：ビルドまで行い、実行するコマンドを表示して終了
npm run deploy               # 本番へデプロイ
```

- 上のコマンドは、ターミナル（Mac）、PowerShell、コマンドプロンプト（Windows）のどれでもそのまま使える。
- Node は Actions と同じ 22 系を推奨。`.env` に `NODE_VERSION=22` を入れておくと、違う版で実行したときに警告が出る。
- プレビューへ出すときは、`.env` の `PAGES_BRANCH` を `preview` などにする。環境変数で一時的に渡した値は `.env` より優先される。
- 未コミットの変更があっても実行できる。その場合、デプロイ記録に dirty の印が付く。

# デプロイ

本番（https://facetherapie.shop/）は Cloudflare Pages で配信している。デプロイの実処理は `scripts/deploy.sh` にあり、GitHub Actions と手元の Mac で**同じスクリプトを同じ環境変数で**実行する。

- `scripts/deploy.sh` の流れ：`npm run build` → `build/` から `404.html` を除いた成果物を用意 → `wrangler pages deploy`
  - 404.html を除くのは、Pages の SPA モード（未知のパスに 200 で index.html を返す）を効かせるため。
- 設定はすべて環境変数。一覧と説明は `.env.example` にある。

## GitHub Actions（通常の経路）

- ワークフローは `.github/workflows/deploy.yml`。main への push（アプリのソース・設定・`scripts/` の変更）と、手動実行（Actions 画面の Run workflow）で動く。
- 値は GitHub の Environment `production` から渡す。
  - Secret：`CLOUDFLARE_API_TOKEN`
  - Variables：`CLOUDFLARE_ACCOUNT_ID`。必要なら `PAGES_PROJECT` と `PAGES_BRANCH` も置く（未設定なら既定値）

## Mac から直接デプロイする（Actions が使えないとき）

```sh
cp .env.example .env    # 初回のみ。CLOUDFLARE_API_TOKEN と CLOUDFLARE_ACCOUNT_ID を記入（.env はコミットしない）
npm ci                  # 依存を lock どおりに入れる（Actions と同じ）
DRY_RUN=1 scripts/deploy.sh   # まず確認：ビルドまで行い、実行するコマンドを表示して終了
scripts/deploy.sh             # 本番へデプロイ
```

- Node は Actions と同じ 22 系を推奨。`.env` に `NODE_VERSION=22` を入れておくと、違う版で実行したときに警告が出る。
- 環境変数をすでに設定している場合は、そちらが `.env` より優先される。例：`PAGES_BRANCH=preview scripts/deploy.sh` でプレビューへデプロイできる。
- 未コミットの変更があっても実行できる。その場合、デプロイ記録に dirty の印が付く。

#!/usr/bin/env bash
# facetherapie-shop を Cloudflare Pages へデプロイする。
# ローカル（Mac）と GitHub Actions で同じこのスクリプトを実行する。設定はすべて環境変数から読む。
#
#   CLOUDFLARE_API_TOKEN   必須（秘密）  Pages を編集できる API トークン
#   CLOUDFLARE_ACCOUNT_ID  必須          Cloudflare アカウント ID
#   PAGES_PROJECT          任意          Pages プロジェクト名（既定: facetherapie-shop-web）
#   PAGES_BRANCH           任意          デプロイ先ブランチ（既定: main ＝ 本番）
#   NODE_VERSION           参考          想定する Node のメジャーバージョン。違っても警告のみ
#   WRANGLER_VERSION       任意          使う wrangler のバージョン（既定: 下記の固定値）
#   DRY_RUN                任意          1 ならビルドと成果物の用意までを行い、デプロイせずにコマンドを表示して終了
#
# ローカルではリポジトリ直下の .env を読み込む（すでに設定されている環境変数が優先）。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

log() { printf '[deploy] %s\n' "$*"; }
die() { printf '[deploy] ERROR: %s\n' "$*" >&2; exit 1; }

# --- .env の読み込み（KEY=VALUE 形式のみ。既に環境にある値は上書きしない。値はログに出さない） ---
if [[ -f .env ]]; then
	while IFS= read -r line || [[ -n "$line" ]]; do
		[[ "$line" =~ ^[[:space:]]*(#|$) ]] && continue
		[[ "$line" =~ ^[[:space:]]*(export[[:space:]]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]] || continue
		key="${BASH_REMATCH[2]}"
		val="${BASH_REMATCH[3]}"
		val="${val%$'\r'}"
		if [[ "$val" =~ ^\"(.*)\"$ || "$val" =~ ^\'(.*)\'$ ]]; then val="${BASH_REMATCH[1]}"; fi
		if [[ -z "${!key+x}" ]]; then export "$key=$val"; fi
	done < .env
	log ".env を読み込みました"
fi

PAGES_PROJECT="${PAGES_PROJECT:-facetherapie-shop-web}"
PAGES_BRANCH="${PAGES_BRANCH:-main}"
WRANGLER_VERSION="${WRANGLER_VERSION:-4.170.0}"
DRY_RUN="${DRY_RUN:-0}"

# --- 前提の確認 ---
command -v node >/dev/null || die "node が見つかりません"
command -v npm >/dev/null || die "npm が見つかりません"
node_major="$(node -p 'process.versions.node.split(".")[0]')"
if [[ -n "${NODE_VERSION:-}" && "$node_major" != "${NODE_VERSION%%.*}" ]]; then
	log "警告: Node $node_major で実行しています（想定は NODE_VERSION=${NODE_VERSION}）"
fi

missing=()
[[ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ]] || missing+=(CLOUDFLARE_ACCOUNT_ID)
[[ -n "${CLOUDFLARE_API_TOKEN:-}" ]] || missing+=(CLOUDFLARE_API_TOKEN)
if (( ${#missing[@]} )); then
	if [[ "$DRY_RUN" == "1" ]]; then
		log "警告: 未設定の環境変数 ${missing[*]}（DRY_RUN なので続行）"
	else
		die "必須の環境変数が未設定です: ${missing[*]}"
	fi
fi

commit_hash="${GITHUB_SHA:-$(git rev-parse HEAD 2>/dev/null || echo unknown)}"
commit_message="$(git log -1 --pretty=%s "$commit_hash" 2>/dev/null || echo "")"
dirty=0
[[ -n "$(git status --porcelain 2>/dev/null)" ]] && dirty=1

log "project=$PAGES_PROJECT branch=$PAGES_BRANCH commit=${commit_hash:0:7}$([[ $dirty == 1 ]] && echo ' (未コミットの変更あり)') node=$(node -v) wrangler=$WRANGLER_VERSION"
log "account_id=$([[ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ]] && echo 設定済み || echo 未設定) api_token=$([[ -n "${CLOUDFLARE_API_TOKEN:-}" ]] && echo 設定済み || echo 未設定)"

# --- ビルド ---
log "ビルド: npm run build"
npm run build

[[ -f build/index.html ]] || die "build/index.html がありません（ビルド失敗）"

# --- デプロイ成果物の用意：404.html を除く（あると Pages の SPA モード＝未知のパスに 200 で index.html が効かない） ---
tmp_base="${TMPDIR:-/tmp}"
OUT="$(mktemp -d "${tmp_base%/}/facetherapie-pages.XXXXXX")"
trap 'rm -rf "$OUT"' EXIT
cp -R build/. "$OUT/"
rm -f "$OUT/404.html"
log "成果物: $(find "$OUT" -type f | wc -l | tr -d ' ') ファイル（404.html は除外）"

# --- デプロイ ---
cmd=(npx --yes "wrangler@${WRANGLER_VERSION}" pages deploy "$OUT"
	--project-name "$PAGES_PROJECT"
	--branch "$PAGES_BRANCH"
	--commit-hash "$commit_hash"
	--commit-message "$commit_message")
[[ $dirty == 1 ]] && cmd+=(--commit-dirty=true)

if [[ "$DRY_RUN" == "1" ]]; then
	log "DRY_RUN=1 のためデプロイしません。実行するコマンド:"
	# 表示用の簡易クォート（bash 3.2 の %q は日本語を 8 進エスケープにするため使わない）
	line=""
	for a in "${cmd[@]}"; do
		if [[ "$a" =~ ^[A-Za-z0-9_./:=@%+,-]+$ ]]; then line+=" $a"; else line+=" '$(printf '%s' "$a" | sed "s/'/'\\\\''/g")'"; fi
	done
	printf ' %s\n' "$line"
	exit 0
fi

log "デプロイ: wrangler pages deploy → $PAGES_PROJECT ($PAGES_BRANCH)"
"${cmd[@]}"
log "完了"

#!/usr/bin/env node
// facetherapie-shop を Cloudflare Pages へデプロイする。入口は `npm run deploy`（Mac / Windows / GitHub Actions 共通）。
// 依存パッケージは使わない（Node 標準モジュールのみ）。設定はすべて環境変数から読む。
//
//   CLOUDFLARE_API_TOKEN   必須（秘密）  Pages を編集できる API トークン
//   CLOUDFLARE_ACCOUNT_ID  必須          Cloudflare アカウント ID
//   PAGES_PROJECT          任意          Pages プロジェクト名（既定: facetherapie-shop-web）
//   PAGES_BRANCH           任意          デプロイ先ブランチ（既定: main ＝ 本番）
//   NODE_VERSION           参考          想定する Node のメジャーバージョン。違っても警告のみ
//   WRANGLER_VERSION       任意          使う wrangler のバージョン（既定: 下記の固定値）
//   DRY_RUN                任意          1 なら --dry-run と同じ
//
// 引数 --dry-run：ビルドと成果物の用意までを行い、デプロイせずに実行するコマンドを表示して終了する。
// リポジトリ直下の .env があれば読み込む（すでに設定されている環境変数が優先）。

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

const log = (msg) => console.log(`[deploy] ${msg}`);
const fail = (msg) => {
	console.error(`[deploy] ERROR: ${msg}`);
	process.exit(1);
};

// --- .env の読み込み（KEY=VALUE 形式のみ。既に環境にある値は上書きしない。値はログに出さない） ---
const envFile = join(ROOT, '.env');
if (existsSync(envFile)) {
	for (const raw of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
		const m = raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
		if (!m || raw.trim().startsWith('#')) continue;
		let [, key, val] = m;
		const quoted = val.match(/^"(.*)"$/) || val.match(/^'(.*)'$/);
		if (quoted) val = quoted[1];
		if (!(key in process.env)) process.env[key] = val;
	}
	log('.env を読み込みました');
}

const env = process.env;
const PAGES_PROJECT = env.PAGES_PROJECT || 'facetherapie-shop-web';
const PAGES_BRANCH = env.PAGES_BRANCH || 'main';
const WRANGLER_VERSION = env.WRANGLER_VERSION || '4.170.0';
const DRY_RUN = process.argv.includes('--dry-run') || env.DRY_RUN === '1';

const unknownArgs = process.argv.slice(2).filter((a) => a !== '--dry-run');
if (unknownArgs.length) fail(`不明な引数: ${unknownArgs.join(' ')}（使えるのは --dry-run のみ）`);

// --- npm の起動方法 ---
// Windows の npm / npx は .cmd で、現行の Node は shell なしでは .cmd を起動できない（CVE-2024-27980 対応）。
// shell: true にすると cmd.exe が引数を解釈し直し、空白や日本語を含むコミットメッセージの扱いが壊れる。
// そこで npm 本体の JS（npm-cli.js）を、今動いている node で直接実行する（シェルを通さない）。
function findNpmCli() {
	const candidates = [
		env.npm_execpath, // npm run 経由のとき npm が設定する
		join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'), // Windows の標準配置
		join(dirname(dirname(process.execPath)), 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js') // Mac / Linux（nvm 含む）
	];
	return candidates.find((p) => p && basename(p) === 'npm-cli.js' && existsSync(p));
}
const npmCli = findNpmCli();
function npmCommand(args) {
	if (npmCli) return { cmd: process.execPath, args: [npmCli, ...args], shown: ['npm', ...args] };
	if (process.platform !== 'win32') return { cmd: 'npm', args, shown: ['npm', ...args] };
	fail('npm 本体（npm-cli.js）が見つかりません。`npm run deploy` から実行してください');
}

function run({ cmd, args }, opts = {}) {
	const r = spawnSync(cmd, args, { stdio: 'inherit', shell: false, env, ...opts });
	if (r.error) {
		console.error(`[deploy] ERROR: 起動に失敗しました: ${r.error.message}`);
		return 1;
	}
	return r.status ?? 1;
}

function git(args) {
	const r = spawnSync('git', args, { encoding: 'utf8', shell: false });
	return r.status === 0 ? r.stdout.trim() : null;
}

// 表示用の簡易クォート（コピーして実行しやすいように）
const show = (parts) => parts.map((a) => (/^[A-Za-z0-9_./:=@%+,\\-]+$/.test(a) ? a : `"${a.replace(/(["\\$`])/g, '\\$1')}"`)).join(' ');

// --- 前提の確認 ---
const nodeMajor = process.versions.node.split('.')[0];
if (env.NODE_VERSION && nodeMajor !== env.NODE_VERSION.split('.')[0]) {
	log(`警告: Node ${nodeMajor} で実行しています（想定は NODE_VERSION=${env.NODE_VERSION}）`);
}

const missing = ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'].filter((k) => !env[k]);
if (missing.length) {
	if (DRY_RUN) log(`警告: 未設定の環境変数 ${missing.join(' ')}（ドライランなので続行）`);
	else fail(`必須の環境変数が未設定です: ${missing.join(' ')}`);
}

const commitHash = env.GITHUB_SHA || git(['rev-parse', 'HEAD']) || 'unknown';
const commitMessage = git(['log', '-1', '--pretty=%s', commitHash]) ?? '';
const dirty = !!git(['status', '--porcelain']);

log(`project=${PAGES_PROJECT} branch=${PAGES_BRANCH} commit=${commitHash.slice(0, 7)}${dirty ? ' (未コミットの変更あり)' : ''} node=${process.version} wrangler=${WRANGLER_VERSION} platform=${process.platform}`);
log(`account_id=${env.CLOUDFLARE_ACCOUNT_ID ? '設定済み' : '未設定'} api_token=${env.CLOUDFLARE_API_TOKEN ? '設定済み' : '未設定'}`);

// --- ビルド ---
log('ビルド: npm run build');
const buildStatus = run(npmCommand(['run', 'build']));
if (buildStatus !== 0) fail(`ビルドに失敗しました（exit ${buildStatus}）`);
if (!existsSync(join(ROOT, 'build', 'index.html'))) fail('build/index.html がありません（ビルド失敗）');

// --- デプロイ成果物の用意：404.html を除く（あると Pages の SPA モード＝未知のパスに 200 で index.html が効かない） ---
const out = mkdtempSync(join(tmpdir(), 'facetherapie-pages-'));
let exitCode = 0;
try {
	cpSync(join(ROOT, 'build'), out, { recursive: true });
	rmSync(join(out, '404.html'), { force: true });
	const count = (dir) => readdirSync(dir).reduce((n, f) => n + (statSync(join(dir, f)).isDirectory() ? count(join(dir, f)) : 1), 0);
	log(`成果物: ${count(out)} ファイル（404.html は除外）`);

	// --- デプロイ（npx の代わりに npm exec。中身は同じ） ---
	const deploy = npmCommand([
		'exec', '--yes', `--package=wrangler@${WRANGLER_VERSION}`, '--',
		'wrangler', 'pages', 'deploy', out,
		'--project-name', PAGES_PROJECT,
		'--branch', PAGES_BRANCH,
		'--commit-hash', commitHash,
		'--commit-message', commitMessage,
		...(dirty ? ['--commit-dirty=true'] : [])
	]);

	if (DRY_RUN) {
		log('ドライランのためデプロイしません。実行するコマンド:');
		console.log(`  ${show(deploy.shown)}`);
	} else {
		log(`デプロイ: wrangler pages deploy → ${PAGES_PROJECT} (${PAGES_BRANCH})`);
		exitCode = run(deploy);
		if (exitCode === 0) log('完了');
		else console.error(`[deploy] ERROR: デプロイに失敗しました（exit ${exitCode}）`);
	}
} finally {
	rmSync(out, { recursive: true, force: true });
}
process.exit(exitCode);

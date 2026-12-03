/**
 * 画像が読み込まれたら .is-loaded を付けてふわっと表示する Svelte アクション。
 * 透明度の変化だけで、寸法は既存の枠のまま（レイアウトシフトなし）。
 * トランジション自体は要素側の class（transition-opacity 等）で指定する。
 */
export function fadeInOnLoad(node: HTMLImageElement) {
	node.dataset.fade = '';

	const show = () => node.classList.add('is-loaded');

	// キャッシュ済みで既に読み込み完了なら即表示（アニメーションなし）
	if (node.complete && node.naturalWidth > 0) show();

	node.addEventListener('load', show);
	// 読み込み失敗時も代替テキストが見えるよう表示に戻す
	node.addEventListener('error', show);

	return {
		destroy() {
			node.removeEventListener('load', show);
			node.removeEventListener('error', show);
		}
	};
}

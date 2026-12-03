/**
 * トップのヒーロー演出：スクロールに合わせて内側の要素をわずかに縮小しつつフェードアウトさせる Svelte アクション。
 *
 * - node（外側ラッパー）は変形させず、寸法の計測だけに使う。見た目の変化は最初の子要素に transform/opacity で与える。
 *   実際の height は変わらないので、下のコンテンツのレイアウトは動かない。
 * - スクロール処理は requestAnimationFrame で 1 フレーム 1 回に間引く。
 * - ヒーローの下端がヘッダーの下に隠れる時点で、フェードが完了する。
 * - prefers-reduced-motion: reduce のときは何もしない（通常表示）。
 */
export function heroScroll(node: HTMLElement, options: { minScale?: number } = {}) {
	const target = node.firstElementChild as HTMLElement | null;
	if (!target) return {};

	let minScale = options.minScale ?? 0.94;
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
	let frame = 0;

	const reset = () => {
		target.style.transform = '';
		target.style.opacity = '';
		target.style.willChange = '';
	};

	const update = () => {
		frame = 0;
		if (reducedMotion.matches) return reset();

		const rect = node.getBoundingClientRect(); // node 自体は変形しないので素の位置・高さ
		const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
		const start = rect.top + window.scrollY; // ページ先頭からの位置
		const end = start + rect.height - headerHeight; // 下端がヘッダーに隠れるスクロール量
		const progress = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 0;

		// 縮小は一定の速さ、フェードは序盤ゆっくり→終盤で消える（控えめな効き方）
		const scale = 1 - (1 - minScale) * progress;
		const opacity = 1 - Math.pow(progress, 1.6);

		target.style.willChange = progress > 0 && progress < 1 ? 'transform, opacity' : '';
		target.style.transform = progress > 0 ? `scale(${scale.toFixed(4)})` : '';
		target.style.opacity = progress > 0 ? opacity.toFixed(3) : '';
	};

	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};

	target.style.transformOrigin = 'center 40%';
	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', schedule);
	reducedMotion.addEventListener('change', schedule);
	update();

	return {
		update(next: { minScale?: number } = {}) {
			minScale = next.minScale ?? 0.94;
			schedule();
		},
		destroy() {
			if (frame) cancelAnimationFrame(frame);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			reducedMotion.removeEventListener('change', schedule);
			reset();
			target.style.transformOrigin = '';
		}
	};
}

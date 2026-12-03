<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import type { Product } from '$lib/product/Product';
	import { axesOf, axisLabel, optionsFor, swatchOf } from '$lib/product/variants';

	export let product: Product;
	export let members: Product[];
	export let locale: 'ja' | 'en' = 'ja';

	$: axes = axesOf(members);

	// 選択状態は URL の商品 ID そのもの。切替は同じ詳細ルート内の遷移（履歴は増やさない）
	function select(target: Product) {
		if (target.id === product.id) return;
		goto(`/products/${target.id}${$page.url.search}`, { replaceState: true, noScroll: true, keepFocus: true });
	}

	const title = { color: { ja: 'カラー', en: 'Color' }, size: { ja: 'サイズ', en: 'Size' } };
</script>

{#if members.length > 1}
	<div class="space-y-6" data-testid="variant-selector">
		{#each axes as axis}
			{@const options = optionsFor(members, product, axis)}
			<div>
				<p class="eyebrow mb-3 normal-case">
					{title[axis][locale]}<span class="mx-2 text-line">|</span><span class="tracking-normal text-ink">{axisLabel(axis, product.variant?.[axis] ?? '', locale)}</span>
				</p>
				<div class="flex flex-wrap gap-3" role="group" aria-label={title[axis][locale]}>
					{#each options as o (o.value)}
						{#if axis === 'color'}
							<button
								type="button"
								class="swatch {o.selected ? 'swatch-active' : ''} {o.exact ? '' : 'swatch-other'}"
								style="--swatch: {swatchOf(o.value)}"
								aria-label={axisLabel(axis, o.value, locale)}
								aria-pressed={o.selected}
								title={axisLabel(axis, o.value, locale)}
								data-variant-id={o.target.id}
								on:click={() => select(o.target)}
							></button>
						{:else}
							<button
								type="button"
								class="size {o.selected ? 'size-active' : ''} {o.exact ? '' : 'size-other'}"
								aria-pressed={o.selected}
								data-variant-id={o.target.id}
								on:click={() => select(o.target)}
							>
								{axisLabel(axis, o.value, locale)}
							</button>
						{/if}
					{/each}
				</div>
			</div>
		{/each}
	</div>
{/if}

<style>
	.swatch {
		position: relative;
		height: 2.25rem;
		width: 2.25rem;
		border-radius: 9999px;
		background: var(--swatch);
		box-shadow: inset 0 0 0 1px rgba(31, 26, 24, 0.12);
		transition: transform 0.2s, box-shadow 0.2s;
	}
	.swatch::after {
		content: '';
		position: absolute;
		inset: -5px;
		border-radius: 9999px;
		border: 1px solid transparent;
		transition: border-color 0.2s;
	}
	.swatch:hover::after {
		border-color: #e6ded7;
	}
	.swatch-active::after,
	.swatch-active:hover::after {
		border-color: #1f1a18;
	}
	/* 今のサイズには無い色（選ぶとサイズも切り替わる） */
	.swatch-other {
		opacity: 0.45;
	}
	.size {
		min-width: 4rem;
		border-radius: 9999px;
		border: 1px solid #e6ded7;
		background: #fff;
		padding: 0.55rem 1.25rem;
		font-size: 13px;
		letter-spacing: 0.06em;
		color: #2a2422;
		transition: background-color 0.3s, border-color 0.3s, color 0.3s;
	}
	.size:hover {
		border-color: rgba(31, 26, 24, 0.6);
	}
	.size-active,
	.size-active:hover {
		background: #1f1a18;
		border-color: #1f1a18;
		color: #fff;
	}
	.size-other {
		border-style: dashed;
		color: #7a6f6a;
	}
	.swatch:focus-visible,
	.size:focus-visible {
		outline: 2px solid #9c5e58;
		outline-offset: 4px;
	}
</style>

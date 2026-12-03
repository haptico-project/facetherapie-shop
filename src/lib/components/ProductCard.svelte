<script lang="ts">
	import { cart } from '$lib/stores/cart';
	import { fadeInOnLoad } from '$lib/actions/fadeInOnLoad';
	import type { Product } from '$lib/product/Product';
	import { axesOf, valuesOf, priceRange, swatchOf } from '$lib/product/variants';
	export let product: Product;
	export let locale: 'ja' | 'en' = 'ja';
	// 見た目のバリエーション：default（トップの大きいカード）/ compact（一覧の密グリッド）/ row（一覧のリスト表示）
	export let variant: 'default' | 'compact' | 'row' = 'default';
	// 色・サイズ違いのグループ（代表＝product を含む）。2 つ以上ならグループとして 1 枚のカードにまとめて表示する
	export let members: Product[] = [];

	$: grouped = members.length > 1;
	$: axes = grouped ? axesOf(members) : [];
	$: colors = grouped ? valuesOf(members, 'color') : [];
	$: sizes = grouped ? valuesOf(members, 'size') : [];
	$: range = grouped ? priceRange(members) : { min: product.price, max: product.price };
	$: priceText = range.min === range.max
		? `¥${range.min.toLocaleString()}`
		: locale === 'ja' ? `¥${range.min.toLocaleString()}〜` : `From ¥${range.min.toLocaleString()}`;
	$: summary = [
		sizes.length ? (locale === 'ja' ? `${sizes.length}サイズ` : `${sizes.length} sizes`) : '',
		colors.length ? (locale === 'ja' ? `全${colors.length}色` : `${colors.length} colors`) : ''
	].filter(Boolean).join(locale === 'ja' ? '・' : ' / ');
	$: chooseLabel = locale === 'ja'
		? (axes.length === 1 && axes[0] === 'color' ? '色を選ぶ' : axes.length === 1 ? 'サイズを選ぶ' : '色・サイズを選ぶ')
		: (axes.length === 1 && axes[0] === 'color' ? 'Choose color' : axes.length === 1 ? 'Choose size' : 'Choose options');

	let isLoading = false;

	const addToCart = async () => {
		isLoading = true;
		await new Promise((res) => setTimeout(res, 500)); // 疑似遅延（APIなど実装時は削除）
		cart.add(product);
		isLoading = false;
	};
</script>

{#if variant === 'row'}
	<!-- リスト表示：左にサムネイル、右に商品名・価格 -->
	<div class="group flex items-center gap-4 py-4 sm:gap-6 sm:py-5">
		<a href={`/products/${product.id}`} class="block w-20 shrink-0 overflow-hidden rounded-xl bg-surface sm:w-28">
			<img
				src={product.images[0]}
				alt={product.name?.[locale] ?? ''}
				class="aspect-square w-full object-cover transition-[opacity,transform] duration-700 ease-soft group-hover:scale-[1.04] motion-reduce:transition-none"
				use:fadeInOnLoad
			/>
		</a>
		<div class="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-6">
			<a href={`/products/${product.id}`} class="min-w-0 flex-1">
				<p class="eyebrow normal-case">
					{product.category?.[locale] ?? '―'}
				</p>
				<h3 class="mt-0.5 text-[14px] font-normal leading-relaxed text-ink underline-offset-4 decoration-line group-hover:underline sm:text-[15px]">
					{product.name?.[locale] ?? '―'}
				</h3>
				{#if grouped}
					<div class="mt-1.5 flex items-center gap-2" data-testid="variant-summary">
						{#each colors as c}<span class="dot" style="--swatch: {swatchOf(c)}" aria-hidden="true"></span>{/each}
						<span class="text-[11px] tracking-wide text-muted">{summary}</span>
					</div>
				{/if}
			</a>
			<p class="price text-[14px] text-color1 sm:w-28 sm:text-right sm:text-[15px]">
				{priceText}
			</p>
		</div>
		<!-- カートに追加ボタン（色・サイズ違いのグループは詳細で選んでもらう） -->
		{#if grouped}
			<a href={`/products/${product.id}`} class="btn-outline shrink-0 px-4 py-2 text-[11px] sm:px-5" data-testid="choose-variant">{chooseLabel}</a>
		{:else}
			<button
				class="btn-outline shrink-0 px-4 py-2 text-[11px] sm:px-5"
				on:click={addToCart}
				disabled={isLoading}
			>
				{#if isLoading}
					<svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
						<path class="opacity-75" fill="currentColor"
									d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"></path>
					</svg>
				{:else}
					{locale === 'ja' ? 'カートに追加' : 'Add to Cart'}
				{/if}
			</button>
		{/if}
	</div>
{:else}
<div class="group flex flex-col">
	<a href={`/products/${product.id}`} class="block overflow-hidden bg-surface {variant === 'compact' ? 'rounded-xl' : 'rounded-2xl'}">
		<img
			src={product.images[0]}
			alt={product.name?.[locale] ?? ''}
			class="aspect-square w-full object-cover transition-[opacity,transform] duration-700 ease-soft group-hover:scale-[1.04] motion-reduce:transition-none"
			use:fadeInOnLoad
		/>
	</a>

	<div class="flex flex-1 flex-col {variant === 'compact' ? 'gap-1 pt-3' : 'gap-1.5 pt-5'}">
		<p class="eyebrow normal-case {variant === 'compact' ? 'text-[10px]' : ''}">
			{product.category?.[locale] ?? '―'}
		</p>
		<h3 class="font-normal leading-relaxed text-ink underline-offset-4 decoration-line group-hover:underline {variant === 'compact' ? 'text-[13px]' : 'text-[15px]'}">
			{product.name?.[locale] ?? '―'}
		</h3>
		{#if grouped}
			<div class="flex items-center gap-2" data-testid="variant-summary">
				{#each colors as c}<span class="dot" style="--swatch: {swatchOf(c)}" aria-hidden="true"></span>{/each}
				<span class="text-[11px] tracking-wide text-muted">{summary}</span>
			</div>
		{/if}
		<p class="price text-color1 {variant === 'compact' ? 'mb-3 text-[13px]' : 'mt-1 mb-4 text-[15px]'}">
			{priceText}
		</p>

		<!-- カートに追加ボタン（色・サイズ違いのグループは詳細で選んでもらう） -->
		{#if grouped}
			<a href={`/products/${product.id}`} class="btn-outline mt-auto w-full {variant === 'compact' ? 'px-3 py-2 text-[11px]' : ''}" data-testid="choose-variant">{chooseLabel}</a>
		{:else}
			<button
				class="btn-outline mt-auto w-full {variant === 'compact' ? 'px-3 py-2 text-[11px]' : ''}"
				on:click={addToCart}
				disabled={isLoading}
			>
				{#if isLoading}
					<svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
						<path class="opacity-75" fill="currentColor"
									d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"></path>
					</svg>
				{:else}
					{locale === 'ja' ? 'カートに追加' : 'Add to Cart'}
				{/if}
			</button>
		{/if}
	</div>
</div>
{/if}

<style>
	.dot {
		height: 0.7rem;
		width: 0.7rem;
		border-radius: 9999px;
		background: var(--swatch);
		box-shadow: inset 0 0 0 1px rgba(31, 26, 24, 0.15);
	}
</style>

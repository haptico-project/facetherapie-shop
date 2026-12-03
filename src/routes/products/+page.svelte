<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { locale } from '$lib/i18n';
	import { fetchProducts } from '$lib/product/ProductFetcher';
	import type { Product } from '$lib/product/Product';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import { get } from 'svelte/store';
	import { agencyCode } from '$lib/agency/agencyCode';

	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe(v => currentLocale = v);

	let allProducts: Product[] = [];
	let selectedCategory: string | null = null;

	// カテゴリ一覧（重複なし）
	$: categories = [...new Set(allProducts.map(p => p.category[currentLocale]))];

	// 絞り込み
	$: filtered = selectedCategory
		? allProducts.filter(p => p.category[currentLocale] === selectedCategory)
		: allProducts;

	// クエリパラメータ取得と反映
	onMount(async () => {
		const code = get(agencyCode) as string;
		allProducts = (await fetchProducts())
			.filter(p => !p.disabled)
			.filter(p => {
				if (p.allowAgencies) {
					return p.allowAgencies.includes(code);
				} else {
					return true;
				}
			});

		const query = get(page).url.searchParams;
		const cat = query.get('category');
		if (cat) {
			selectedCategory = cat;
		}
	});

	// URLにクエリを反映
	function updateQuery(category: string | null) {
		const params = new URLSearchParams(get(page).url.searchParams);
		if (category) {
			params.set('category', category);
		} else {
			params.delete('category');
		}
		goto(`?${params.toString()}`, { replaceState: true });
		selectedCategory = category;
	}
</script>

<div class="mx-auto mt-4 max-w-7xl px-4 pb-24 text-textColor sm:py-4 md:px-8 md:py-10">

	<h1 class="mb-8 font-display text-3xl tracking-wide text-ink md:mb-10 md:text-[44px] md:leading-tight">
		{currentLocale === 'ja' ? '商品一覧' : 'All Products'}
	</h1>

	<!-- ✅ カテゴリ選択 -->
	<div class="-mx-4 mb-10 flex gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:mb-14 md:flex-wrap md:px-0">
		<button
			class="chip {selectedCategory === null ? 'chip-active' : ''}"
			on:click={() => updateQuery(null)}
		>
			{currentLocale === 'ja' ? 'すべて' : 'All'}
		</button>

		{#each categories as cat}
			<button
				class="chip {selectedCategory === cat ? 'chip-active' : ''}"
				on:click={() => updateQuery(cat)}
			>
				{cat}
			</button>
		{/each}
	</div>

	<!-- ✅ 商品一覧 -->
	{#if filtered.length > 0}
		<div class="grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 md:grid-cols-3 md:gap-x-8">
			{#each filtered as product}
				<ProductCard {product} {currentLocale} />
			{/each}
		</div>
	{:else}
		<p class="py-16 text-center text-sm text-muted">
			{currentLocale === 'ja' ? '該当する商品がありません。' : 'No products found.'}
		</p>
	{/if}
</div>

<style>
	.chip {
		flex-shrink: 0;
		white-space: nowrap;
		border-radius: 9999px;
		border: 1px solid #e6ded7;
		background: #fff;
		padding: 0.5rem 1.15rem;
		font-size: 12.5px;
		letter-spacing: 0.06em;
		color: #2a2422;
		transition: background-color 0.3s, border-color 0.3s, color 0.3s;
	}
	.chip:hover {
		border-color: rgba(31, 26, 24, 0.6);
	}
	.chip-active,
	.chip-active:hover {
		background: #1f1a18;
		border-color: #1f1a18;
		color: #fff;
	}
</style>

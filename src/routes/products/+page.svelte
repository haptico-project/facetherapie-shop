<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { locale } from '$lib/i18n';
	import { fetchProducts } from '$lib/product/ProductFetcher';
	import type { Product } from '$lib/product/Product';
	import { resolveCategory, filterByCategory } from '$lib/product/category';
	import { groupForList } from '$lib/product/variants';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import { get } from 'svelte/store';
	import { agencyCode } from '$lib/agency/agencyCode';

	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe(v => currentLocale = v);

	let allProducts: Product[] = [];
	let loaded = false;

	// カテゴリ一覧（重複なし）
	$: categories = [...new Set(allProducts.map(p => p.category[currentLocale]))];

	// 選択中カテゴリは URL（?category=）から毎回導出する。
	// 同じルート内の遷移（ヘッダーの「商品一覧」、戻る／進む）ではコンポーネントが再利用され onMount が再実行されないため、
	// onMount で一度だけ読むと画面と URL がずれる（リロードすると直る）。ja/en どちらの表示名でも受け付ける。
	$: selectedCategory = resolveCategory(allProducts, $page.url.searchParams.get('category'), currentLocale);

	// 絞り込み
	$: filtered = filterByCategory(allProducts, selectedCategory, currentLocale);

	// 色・サイズ違いのグループは 1 枚のカードにまとめる（代表＝表示対象の中でデータ順が最初の商品）
	$: entries = groupForList(filtered);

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
		loaded = true;
	});

	// URLにクエリを反映（表示は URL から導出されるので、ここでは URL を変えるだけ）
	function updateQuery(category: string | null) {
		const params = new URLSearchParams(get(page).url.searchParams);
		if (category) {
			params.set('category', category);
		} else {
			params.delete('category');
		}
		goto(`?${params.toString()}`, { replaceState: true });
	}

	// グリッド／リスト表示の切替（次回も維持。保存できない環境ではグリッドのまま）
	const VIEW_KEY = 'productsView';
	let view: 'grid' | 'list' = 'grid';
	onMount(() => {
		try {
			if (localStorage.getItem(VIEW_KEY) === 'list') view = 'list';
		} catch {
			/* storage unavailable */
		}
	});
	function setView(next: 'grid' | 'list') {
		view = next;
		try {
			localStorage.setItem(VIEW_KEY, next);
		} catch {
			/* storage unavailable */
		}
	}
</script>

<div class="mx-auto mt-4 max-w-7xl px-4 pb-24 text-textColor sm:py-4 md:px-8 md:py-10">

	<h1 class="mb-8 font-display text-3xl tracking-wide text-ink md:mb-10 md:text-[44px] md:leading-tight">
		{currentLocale === 'ja' ? '商品一覧' : 'All Products'}
	</h1>

	<div class="mb-8 flex items-center gap-3 md:mb-12">
		<!-- ✅ カテゴリ選択 -->
		<div class="-ml-4 flex min-w-0 flex-1 gap-2.5 overflow-x-auto pb-1 pl-4 pr-6 [mask-image:linear-gradient(to_right,black_85%,transparent)] md:ml-0 md:flex-wrap md:pl-0 md:pr-0 md:[mask-image:none]">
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

		<!-- ✅ グリッド／リスト切替 -->
		<div class="flex shrink-0 items-center gap-1 self-start rounded-full border border-line bg-white p-1" role="group">
			<button
				class="view-toggle {view === 'grid' ? 'view-toggle-active' : ''}"
				aria-label={currentLocale === 'ja' ? 'グリッド表示' : 'Grid view'}
				aria-pressed={view === 'grid'}
				on:click={() => setView('grid')}
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.5">
					<rect x="4" y="4" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
					<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
				</svg>
			</button>
			<button
				class="view-toggle {view === 'list' ? 'view-toggle-active' : ''}"
				aria-label={currentLocale === 'ja' ? 'リスト表示' : 'List view'}
				aria-pressed={view === 'list'}
				on:click={() => setView('list')}
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
					<rect x="4" y="5" width="4" height="4" rx="1" /><path d="M11 7h9" />
					<rect x="4" y="15" width="4" height="4" rx="1" /><path d="M11 17h9" />
				</svg>
			</button>
		</div>
	</div>

	<!-- ✅ 商品一覧 -->
	{#if filtered.length > 0}
		{#if view === 'list'}
			<div class="divide-y divide-line border-y border-line">
				{#each entries as { product, members } (product.id)}
					<ProductCard {product} {members} locale={currentLocale} variant="row" />
				{/each}
			</div>
		{:else}
			<div class="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
				{#each entries as { product, members } (product.id)}
					<ProductCard {product} {members} locale={currentLocale} variant="compact" />
				{/each}
			</div>
		{/if}
	{:else if loaded}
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
	.view-toggle {
		display: flex;
		height: 2rem;
		width: 2rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		color: #7a6f6a;
		transition: background-color 0.3s, color 0.3s;
	}
	.view-toggle:hover {
		color: #1f1a18;
	}
	.view-toggle-active,
	.view-toggle-active:hover {
		background: #1f1a18;
		color: #fff;
	}
</style>

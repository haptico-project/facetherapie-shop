<script lang="ts">
	import { page } from '$app/stores';
	import { fetchProductById } from '$lib/product/ProductFetcher';
	import type { Product } from '$lib/product/Product';
	import ProductComponent from '$lib/components/Product.svelte';

	let product: Product | null = null;
	let loaded = false;

	// 商品 ID は URL から毎回導出する（同じルート内の遷移ではコンポーネントが再利用され onMount が再実行されないため）。
	// 遅れて返ってきた古いリクエストの結果で上書きしないよう、最新のリクエストだけを反映する。
	let latest = 0;
	async function load(id: string | undefined) {
		const request = ++latest;
		loaded = false;
		const found = id ? await fetchProductById(id) : undefined;
		if (request !== latest) return;
		product = found ?? null;
		loaded = true;
	}
	$: load($page.params.id);
</script>

{#if product}
	<ProductComponent {product} />
{:else if loaded}
	<p class="py-24 text-center text-sm text-muted">商品が見つかりませんでした。</p>
{/if}

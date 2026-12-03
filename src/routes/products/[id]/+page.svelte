<script lang="ts">
	import { page } from '$app/stores';
	import { get } from 'svelte/store';
	import { fetchProducts } from '$lib/product/ProductFetcher';
	import type { Product } from '$lib/product/Product';
	import { membersOf } from '$lib/product/variants';
	import { agencyCode } from '$lib/agency/agencyCode';
	import ProductComponent from '$lib/components/Product.svelte';

	let product: Product | null = null;
	let members: Product[] = [];
	let loaded = false;

	// 商品 ID は URL から毎回導出する（同じルート内の遷移ではコンポーネントが再利用され onMount が再実行されないため）。
	// 遅れて返ってきた古いリクエストの結果で上書きしないよう、最新のリクエストだけを反映する。
	let latest = 0;
	async function load(id: string | undefined) {
		const request = ++latest;
		loaded = false;
		const all = id ? (await fetchProducts()).filter((p) => !p.disabled) : [];
		if (request !== latest) return;
		const found = all.find((p) => p.id === id);
		product = found ?? null;
		// 色・サイズ違いの選択肢は一覧と同じく、表示できる商品（有効・代理店で許可）だけにする
		const code = get(agencyCode) as string;
		const visible = all.filter((p) => !p.allowAgencies || p.allowAgencies.includes(code));
		members = found ? membersOf(found, visible.includes(found) ? visible : [...visible, found]) : [];
		loaded = true;
	}
	$: load($page.params.id);
</script>

{#if product}
	<ProductComponent {product} {members} />
{:else if loaded}
	<p class="py-24 text-center text-sm text-muted">商品が見つかりませんでした。</p>
{/if}

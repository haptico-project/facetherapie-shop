<script lang="ts">
	import { fade } from 'svelte/transition';
	import { locale } from '$lib/i18n';
	import type { Product } from '$lib/product/Product';
	import { cart } from '$lib/stores/cart';
	import type { CartItem } from '$lib/stores/cart';
	import { fadeInOnLoad } from '$lib/actions/fadeInOnLoad';
	import VariantSelector from '$lib/components/VariantSelector.svelte';
	import { displayName } from '$lib/product/variants';

	export let product: Product;
	/** 同じグループの商品（色・サイズ違い）。単独商品なら空か自分だけ */
	export let members: Product[] = [];

	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe(v => currentLocale = v);

	let quantity = 1;
	let cartItems: CartItem[] = [];
	$: cart.subscribe(items => cartItems = items);
	$: alreadyInCart = cartItems.some(item => item.id === product.id);

	let isLoading = false;

	async function handleAddToCart() {
		isLoading = true;
		await new Promise((res) => setTimeout(res, 300));
		for (let i = 0; i < quantity; i++) {
			cart.add(product);
		}
		isLoading = false;
	}

	// 同じルート内で別の商品に遷移したときも追随する（コンポーネントは再利用されるため）
	$: images = product.images;
	let selectedImageIndex = 0;
	$: product.id, (selectedImageIndex = 0);
</script>

<!-- ✅ フェードイン適用 -->
<div class="bg-backgroundColor text-textColor" transition:fade={{ duration: 400 }}>
	<div class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-32 sm:py-4 md:grid-cols-2 md:gap-16 md:px-8 md:py-10 lg:gap-24">
		<!-- 左カラム：画像ギャラリー -->
		<div class="mt-4 space-y-4">
			<!-- メイン画像の枠（高さは画面サイズで変更） -->
			<div class="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl bg-surface">
				<img
					src={images[selectedImageIndex]}
					alt={displayName(product, currentLocale)}
					class="max-h-full max-w-full object-contain transition-opacity duration-500 ease-out motion-reduce:transition-none"
					use:fadeInOnLoad
				/>

				<!-- オーバーレイのテキスト -->
				<div class="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/85 px-4 py-3 text-sm text-ink shadow-sm backdrop-blur sm:hidden">
					<h1 class="text-[15px] font-medium leading-snug">{product.name[currentLocale]}</h1>
					<p class="price mt-0.5 text-sm text-color1">¥{product.price.toLocaleString()}</p>
				</div>
			</div>

			{#if images.length > 0}
				<!-- サムネイル -->
				<div class="flex gap-3 overflow-x-auto">
					{#each images as img, i}
						<img
							src={img}
							alt="thumb"
							class="h-20 w-20 cursor-pointer rounded-xl bg-surface object-cover ring-1 ring-offset-2 ring-offset-backgroundColor transition-all {selectedImageIndex === i ? 'ring-ink' : 'ring-transparent opacity-70 hover:opacity-100'}"
							use:fadeInOnLoad
							on:click={() => selectedImageIndex = i}
						/>
					{/each}
				</div>
			{/if}
		</div>

		<!-- 右カラム：商品情報 -->
		<div class="flex flex-col gap-8 md:pt-4">
			<div class="border-b border-line pb-8">
				<h1 lang={currentLocale} class="font-display text-[28px] leading-snug tracking-[0.01em] text-ink [line-break:strict] [text-wrap:balance] [word-break:auto-phrase] md:text-[40px] md:leading-tight">{product.name[currentLocale]}</h1>
				<p class="price mt-4 text-xl text-color1 md:text-2xl">¥{product.price.toLocaleString()}</p>
			</div>

			<VariantSelector {product} {members} locale={currentLocale} />

			<p class="whitespace-pre-wrap text-sm leading-loose text-textColor/80">
				{product.description[currentLocale]}
			</p>

			{#if product.contents?.[currentLocale]?.length}
				<div class="rounded-2xl bg-surface px-6 py-5">
					<h2 class="eyebrow mb-3 normal-case">
						{currentLocale === 'ja' ? 'セット内容' : 'Included Items'}
					</h2>
					<ul class="space-y-1.5 text-sm text-textColor/90">
						{#each product.contents[currentLocale] as item}
							<li class="flex gap-3 before:mt-[0.7em] before:h-px before:w-3 before:shrink-0 before:bg-color3 before:content-['']">{item}</li>
						{/each}
					</ul>
				</div>
			{/if}

			<!-- 数量選択 -->
			<div class="flex items-center gap-4">
				<label for="qty" class="eyebrow normal-case">{currentLocale === 'ja' ? '数量' : 'Quantity'}</label>
				<select id="qty" bind:value={quantity} class="field min-w-[88px] cursor-pointer">
					{#each Array(10).fill(0).map((_, i) => i + 1) as q}
						<option value={q}>{q}</option>
					{/each}
				</select>
			</div>

			<!-- 警告 -->
			{#if alreadyInCart}
				<p class="rounded-xl border border-color1/20 bg-color2/60 px-4 py-2.5 text-xs text-color1">
					{currentLocale === 'ja'
						? 'この商品はすでにカートに追加されています。'
						: 'This item is already in your cart.'}
				</p>
			{/if}

			<!-- スマホ：下部固定 -->
			<div class="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-white/95 px-4 pb-5 pt-3 backdrop-blur sm:hidden">
				<button
					on:click={handleAddToCart}
					class="btn-primary w-full py-4"
					disabled={isLoading}
				>
					{#if isLoading}
						<span class="animate-spin rounded-full border-2 border-white border-t-transparent w-4 h-4"></span>
					{:else}
						{currentLocale === 'ja' ? 'カートに追加' : 'Add to Cart'}
					{/if}
				</button>
			</div>

			<!-- PC：通常ボタン -->
			<div class="mt-auto hidden pt-2 sm:block">
				<button
					on:click={handleAddToCart}
					class="btn-primary w-full py-4"
					disabled={isLoading}
				>
					{#if isLoading}
						<span class="animate-spin rounded-full border-2 border-white border-t-transparent w-4 h-4"></span>
					{:else}
						{currentLocale === 'ja' ? 'カートに追加' : 'Add to Cart'}
					{/if}
				</button>
			</div>
		</div>
	</div>
</div>

<style>
    .animate-spin {
        animation: spin 1s linear infinite;
    }
    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }
</style>

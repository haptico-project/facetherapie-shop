<script lang="ts">
	import { cart } from '$lib/stores/cart';
	import { fadeInOnLoad } from '$lib/actions/fadeInOnLoad';
	export let product;
	export let locale: 'ja' | 'en' = 'ja';

	let isLoading = false;

	const addToCart = async () => {
		isLoading = true;
		await new Promise((res) => setTimeout(res, 500)); // 疑似遅延（APIなど実装時は削除）
		cart.add(product);
		isLoading = false;
	};
</script>

<div class="group flex flex-col">
	<a href={`/products/${product.id}`} class="block overflow-hidden rounded-2xl bg-surface">
		<img
			src={product.images[0]}
			alt={product.name?.[locale] ?? ''}
			class="aspect-square w-full object-cover transition-[opacity,transform] duration-700 ease-soft group-hover:scale-[1.04] motion-reduce:transition-none"
			use:fadeInOnLoad
		/>
	</a>

	<div class="flex flex-1 flex-col gap-1.5 pt-5">
		<p class="eyebrow normal-case">
			{product.category?.[locale] ?? '―'}
		</p>
		<h3 class="text-[15px] font-normal leading-relaxed text-ink underline-offset-4 decoration-line group-hover:underline">
			{product.name?.[locale] ?? '―'}
		</h3>
		<p class="price mt-1 mb-4 text-[15px] text-color1">
			¥{product.price.toLocaleString()}
		</p>

		<!-- カートに追加ボタン -->
		<button
			class="btn-outline mt-auto w-full"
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
	</div>
</div>

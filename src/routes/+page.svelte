<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { locale, t } from '$lib/i18n';
	import { fetchProducts } from '$lib/product/ProductFetcher';
	import type { Product } from '$lib/product/Product';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import { heroScroll } from '$lib/actions/heroScroll';
	import { get } from 'svelte/store';

	let currentLocale: 'ja' | 'en' = 'ja';
	let products: Product[] = [];
	let ready = false;

	onMount(async () => {
		currentLocale = get(locale);
		products = await fetchProducts();
		ready = true;
	});
</script>

{#if ready}
	<div class="bg-backgroundColor text-textColor" transition:fade>
		<!-- Hero Section -->
		<section class="mx-auto max-w-7xl pb-16 md:px-8 md:pt-8 md:pb-24">
			<!-- 外側は計測用（変形しない）。内側のカードだけがスクロールで縮小＋フェード -->
			<div use:heroScroll>
				<div class="aspect-[3/2] w-full overflow-hidden bg-surface md:rounded-[28px]">
					<img src="/images/top.webp"
							 alt="facetherapie Hero"
							 class="h-full w-full object-cover object-center" />
				</div>
			</div>
			<div class="mt-12 px-6 text-center md:mt-16">
				<p class="eyebrow mt-4 mb-5 normal-case">{t('hero.subtitle')}</p>
				<h1 class="font-display text-[28px] leading-snug tracking-wide text-ink md:text-5xl md:leading-tight">{t('hero.title')}</h1>
				<a href="/products"
					 class="btn-outline mt-10 px-10 py-3">
					{t('hero.link')}
				</a>
			</div>
		</section>

		<!-- 商品セクション -->
		<section class="mx-auto max-w-6xl px-4 pb-28 md:px-8">
			<div class="mb-10 flex items-center gap-6 md:mb-14">
				<h2 class="font-display text-2xl tracking-wide text-ink md:text-3xl">
					{t('section.new')}
				</h2>
				<span class="h-px flex-1 bg-line" aria-hidden="true"></span>
			</div>
			<div class="grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-2">
				{#each products as product}
					<ProductCard {product} locale={currentLocale} />
				{/each}
			</div>
		</section>
	</div>
{/if}

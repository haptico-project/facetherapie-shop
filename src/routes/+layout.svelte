<script lang="ts">
	import { page } from '$app/stores';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import CartPreview from '$lib/components/CartPreview.svelte';
	import { cart } from '$lib/stores/cart';
	import { fetchProducts } from '$lib/product/ProductFetcher';
	import { locale } from '$lib/i18n';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import '../app.css';

	// ページ遷移：View Transitions API で柔らかいクロスフェード（非対応ブラウザ・低モーション設定では即時切替）
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	import { initAgencyCode, agencyCode, setAgencyCode } from '$lib/agency/agencyCode';

	let tempInput = '';
	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe((v) => (currentLocale = v));

	$: currentPath = $page.url.pathname;

	onMount(() => {
		initAgencyCode();

		// 保存済みカートの画像パス・名前・価格を最新の商品データに合わせる（旧 .jpg パス対策）
		fetchProducts()
			.then((products) => cart.refreshFromProducts(products))
			.catch((err) => console.error(err));

		const urlParams = new URLSearchParams(window.location.search);
		const param = urlParams.get('locale');

		if (param === 'ja' || param === 'en') {
			locale.set(param);
		} else {
			const fallback = navigator.language.startsWith('ja') ? 'ja' : 'en';
			locale.set(fallback);
		}
	});
</script>

<div class="min-h-screen flex flex-col bg-backgroundColor text-textColor">
	<Header />

	<main class="flex-1">
		{#if $agencyCode === null}
			<div class="mx-auto mt-16 mb-24 max-w-md px-4">
				<div class="rounded-3xl border border-line bg-white px-6 py-10 text-sm shadow-[0_20px_60px_-30px_rgba(31,26,24,0.25)] sm:px-10">
					<p class="mb-6 text-center">
						<b class="font-display text-2xl font-normal tracking-wide text-ink">
							{currentLocale === 'ja'
								? '代理店コードを入力してください。'
								: 'Please enter your agency code.'}
						</b><br />
						<span class="mt-3 inline-block text-xs leading-relaxed text-muted">
							{currentLocale === 'ja'
								? '※現在、代理店からの紹介のみに制限しております。'
								: 'Currently, access is limited to agency referrals only.'}
						</span>
					</p>
					<input
						bind:value={tempInput}
						placeholder={currentLocale === 'ja' ? '例: 0123' : 'e.g., 0123'}
						class="field mb-4 w-full py-3 text-center tracking-label"
					/>
					<button
						class="btn-primary w-full"
						on:click={() => setAgencyCode(tempInput.trim())}
					>
						{currentLocale === 'ja' ? '確定' : 'Confirm'}
					</button>
				</div>
			</div>
		{:else}
			<CartPreview />

			{#if currentPath !== '/' && currentPath !== '/thanks'}
				<div class="max-w-7xl mx-auto w-full px-4 md:px-8 pt-6 md:pt-8 text-xs text-muted">
					<button
						on:click={() => window.history.back()}
						class="group inline-flex items-center gap-2 tracking-wider transition-colors hover:text-ink"
					>
						<svg aria-hidden="true" viewBox="0 0 24 24" class="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M15 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
						{currentLocale === 'ja' ? '前の画面に戻る' : 'Back to Previous Page'}
					</button>
				</div>
			{/if}

			<slot />
		{/if}
	</main>

	<Footer />
</div>

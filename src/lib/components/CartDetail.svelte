<script lang="ts">
	import { cart } from '$lib/stores/cart';
	import { locale } from '$lib/i18n';
	import type { CartItem } from '$lib/stores/cart';
	import { get } from 'svelte/store';
	import { agencyCode } from '$lib/agency/agencyCode';
	import { page } from '$app/stores';
	import { postCheckout } from '$lib/checkoutAccessor';
	import { displayName } from '$lib/product/variants';

	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe(v => currentLocale = v);

	let items: CartItem[] = [];
	$: cart.subscribe(value => items = value);

	$: total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

	let isProcessing = false;

	const updateQuantity = (id: string, quantity: number) => {
		cart.updateQuantity(id, quantity);
	};

	const removeItem = (id: string) => {
		cart.remove(id);
	};

	const clearCart = () => {
		cart.clear();
	};

	const goToCheckout = async () => {
		isProcessing = true;

		const code = get(agencyCode);
		const orderProducts = items.map(item => ({
			productId: item.id,
			quantity: item.quantity
		}));

		if (!code || orderProducts.length === 0) {
			alert(currentLocale === 'ja'
				? 'カートまたは代理店コードが未設定です。'
				: 'Cart or agency code is not set.');
			isProcessing = false;
			return;
		}

		const currentUrl = get(page).url;
		const baseUrl = `${window.location.origin}${currentUrl.pathname}${currentUrl.search}`;

		try {
			const res = await postCheckout('/api/v1/checkout/payment-url', {
				checkoutSuccessUrl: baseUrl,
				checkoutCancelUrl: baseUrl,
				agencyCode: code,
				orderProducts
			});

			// ✅ window.location.hrefで外部リダイレクト
			if (res) {
				window.location.href = res as string;
			} else {
				alert(currentLocale === 'ja'
					? 'リダイレクト先が取得できませんでした。'
					: 'Redirect URL not available.');
			}
		} catch (err) {
			console.error(err);
			alert(currentLocale === 'ja'
				? '決済処理中にエラーが発生しました。'
				: 'Checkout error occurred.');
		} finally {
			isProcessing = false;
		}
	};
</script>


<div class="mx-auto max-w-5xl px-4 pb-44 pt-6 text-textColor md:px-8 md:pb-16 md:pt-8">
	<div class="mb-10 flex items-end justify-between border-b border-line pb-6">
		<h1 class="font-display text-3xl tracking-wide text-ink md:text-[44px] md:leading-tight">
			{currentLocale === 'ja' ? 'カートの中身' : 'Your Cart'}
		</h1>
		{#if items.length > 0}
			<button
				on:click={clearCart}
				class="text-xs tracking-wider text-muted underline decoration-line underline-offset-4 transition-colors hover:text-color1 hover:decoration-color1"
			>
				{currentLocale === 'ja' ? 'カートを空にする' : 'Clear Cart'}
			</button>
		{/if}
	</div>

	{#if items.length === 0}
		<p class="py-16 text-center text-sm text-muted">
			{currentLocale === 'ja' ? 'カートは空です。' : 'Your cart is empty.'}
		</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each items as item (item.id)}
				<li class="flex flex-row items-start gap-5 py-7 first:pt-0 sm:gap-8">
					<img
						src={item.images[0]}
						alt={displayName(item, currentLocale)}
						class="h-24 w-24 flex-shrink-0 rounded-2xl bg-surface object-cover sm:h-32 sm:w-32"
					/>

					<!-- ✅ 商品情報 -->
					<div class="w-[100%] flex-1 space-y-2 text-sm">
						<h2 class="text-[15px] font-normal leading-relaxed text-ink">{displayName(item, currentLocale)}</h2>
						<p class="eyebrow normal-case">{item.category?.[currentLocale]}</p>

						<div class="flex flex-wrap items-center gap-4 pt-1">
							<p class="price text-color1">¥{item.price.toLocaleString()}</p>
							<select
								bind:value={item.quantity}
								on:change={(e) => updateQuantity(item.id, +e.currentTarget.value)}
								class="field cursor-pointer py-1.5"
							>
								{#each Array(99).fill(0).map((_, i) => i + 1) as q}
									<option value={q}>{q}</option>
								{/each}
							</select>
						</div>

						<!-- ✅ 小計と削除：右寄せ -->
						<div class="mt-1 flex items-center justify-between pt-1">
							<p class="price text-muted">
								{currentLocale === 'ja' ? '小計' : 'Subtotal'}: ¥{(item.price * item.quantity).toLocaleString()}
							</p>
							<div class="ml-auto">
								<button
									on:click={() => removeItem(item.id)}
									class="text-xs tracking-wider text-muted underline decoration-line underline-offset-4 transition-colors hover:text-color1 hover:decoration-color1"
								>
									{currentLocale === 'ja' ? '削除' : 'Remove'}
								</button>
							</div>
						</div>
					</div>

				</li>
			{/each}
		</ul>

		<!-- ✅ 合計と決済ボタン -->
		<div class="mt-12 hidden rounded-3xl bg-surface px-10 py-8 md:block">
			<p class="price mb-1 text-xl text-ink">
				{currentLocale === 'ja' ? '小計' : 'Subtotal'}: ¥{total.toLocaleString()}
			</p>
			<span class="mb-6 block text-xs tracking-wider text-muted">({currentLocale === 'ja' ? '22,000円以上で送料無料' : 'Free shipping for orders over 22,000 yen'})</span>
			<button
				on:click={goToCheckout}
				class="btn-primary w-full py-4"
				disabled={isProcessing}
			>
				{#if isProcessing}
					<svg class="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none"
							 viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
						<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"></path>
					</svg>
					{currentLocale === 'ja' ? '処理中...' : 'Processing...'}
				{:else}
					{currentLocale === 'ja' ? '決済に進む' : 'Proceed to Checkout'}
				{/if}
			</button>
		</div>
	{/if}
</div>

<!-- ✅ フッター固定ボタン（モバイル時のみ） -->
{#if items.length > 0}
	<div class="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-white/95 px-4 pb-5 pt-4 shadow-[0_-10px_30px_-20px_rgba(31,26,24,0.3)] backdrop-blur md:hidden">
		<div class="mx-auto flex max-w-4xl flex-col gap-1">
			<p class="price text-base text-ink">
				{currentLocale === 'ja' ? '小計' : 'Subtotal'}: ¥{total.toLocaleString()}
			</p>
			<span class="mb-2 block text-[11px] tracking-wider text-muted">({currentLocale === 'ja' ? '22,000円以上で送料無料' : 'Free shipping for orders over 22,000 yen'})</span>
			<button
				on:click={goToCheckout}
				class="btn-primary w-full py-4"
				disabled={isProcessing}
			>
				{#if isProcessing}
					<svg class="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none"
							 viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
						<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"></path>
					</svg>
					{currentLocale === 'ja' ? '処理中...' : 'Processing...'}
				{:else}
					{currentLocale === 'ja' ? '決済に進む' : 'Proceed to Checkout'}
				{/if}
			</button>

		</div>
	</div>
{/if}

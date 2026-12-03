<script lang="ts">
	import { locale } from '$lib/i18n';
	import { get } from 'svelte/store';
	import { onMount } from 'svelte';
	import { cart } from '$lib/stores/cart';

	const currentLocale = get(locale);

	onMount(() => {
		cart.clear()
	})
</script>

<div class="mx-auto max-w-2xl px-6 py-24 text-center text-textColor">
	<h1 class="mb-6 font-display text-3xl tracking-wide text-ink md:text-[40px] md:leading-tight">
		{currentLocale === 'ja' ? 'お買い上げありがとうございます。' : 'Thank you for your purchase!'}
	</h1>
	<p class="mb-12 text-sm leading-loose text-textColor/80 md:text-base">
		{currentLocale === 'ja'
			? 'ご注文が完了しました。'
			: 'Your order has been completed.'}
	</p>

	<a
		href="/"
		class="btn-primary px-10"
	>
		{currentLocale === 'ja' ? 'トップページへ戻る' : 'Return to Home'}
	</a>
</div>

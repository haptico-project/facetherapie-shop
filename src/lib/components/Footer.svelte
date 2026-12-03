<script>
	import { t } from '$lib/i18n';
	import { page } from '$app/stores';
	import { get } from 'svelte/store';
	import { agencyCode } from '$lib/agency/agencyCode';

	$: path = $page.url.pathname;

	// ✅ 非表示にしたい条件：/cart や /products/（ただし /products 単体はOK）
	$: shouldHideFooter = path === '/cart' || path.startsWith('/products/') ;

	$: shopCode = get(agencyCode);
</script>

<footer class={`mt-16 text-center text-xs tracking-wider text-muted ${shouldHideFooter ? '' : 'border-t border-line bg-surface/60'} ${path === '/cart' ? 'pb-24' : 'pb-12'} pt-12 sm:pt-16`}>
	{#if !shouldHideFooter}
		<div class="mx-auto max-w-4xl px-4">
			<!--{#if shopCode}-->
			<!--	<a href={`https://liff.line.me/2007233135-vxLAjokB?shopCode=${shopCode}`}>お問い合わせ</a>-->
			<!--{/if}-->
			<p class="mb-2">{t('footer.copy')}</p>
			<nav class="space-x-4">
<!--				TODO-->
<!--				<a href="/privacy" class="hover:underline">{t('footer.privacy')}</a>-->
<!--				<a href="/terms" class="hover:underline">{t('footer.terms')}</a>-->
			</nav>
		</div>
	{/if}
</footer>

<script lang="ts">
	import { locale, t } from '$lib/i18n';
	import { cart } from '$lib/stores/cart';
	import { agencyCode } from '$lib/agency/agencyCode';
	import { get } from 'svelte/store';

	let currentLocale: 'ja' | 'en' = get(locale);
	$: locale.subscribe(v => currentLocale = v);

	const changeLang = (e: Event) => {
		const selected = (e.target as HTMLSelectElement).value as 'ja' | 'en';
		locale.set(selected);

		const url = new URL(location.href);
		url.searchParams.set('locale', selected);
		url.searchParams.delete('lang'); // 古いキー削除
		location.href = url.toString();
	};

	let cartCount = 0;
	$: cart.subscribe(items => {
		cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
	});
</script>

<svelte:head>
	<link href="https://cdn.jsdelivr.net/npm/@mdi/font@7.4.47/css/materialdesignicons.min.css" rel="stylesheet">
</svelte:head>

<header
	class="sticky top-0 z-50 border-b border-line bg-backgroundColor/85 text-textColor backdrop-blur-md text-[13px] [view-transition-name:site-header]">
	<!-- 上部ナビ -->
	<div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8 md:py-5">
		<a href="/" class="font-display text-xl tracking-logo text-ink md:text-2xl">FACETHERAPIE</a>

		<!-- ナビゲーション -->
		<nav class="hidden items-center gap-10 tracking-wider md:flex">
			<a href="/" class="nav-link">{t('nav.home')}</a>
			<a href="/products" class="nav-link">{t('nav.products')}</a>
			<a href="{`https://airumx.com/?agencyCode=${$agencyCode}`}" target="_blank" class="nav-link inline-flex items-center gap-1">{t('hero.subscription-link')}<i class="mdi mdi-open-in-new text-muted"></i></a>
			<!--			<a href="/about" class="hover:underline">{t('nav.about')}</a>-->
		</nav>

		<!-- 右側：言語切替＋カート -->
		<div class="flex items-center gap-3 md:gap-5">

			<a href="/cart" class="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-color2" aria-label="Cart">
				<svg aria-hidden="true" viewBox="0 0 24 24" class="h-[22px] w-[22px]" fill="none" stroke="currentColor" stroke-width="1.4">
					<path d="M5.5 8h13l-1 12.5h-11L5.5 8z" stroke-linejoin="round" />
					<path d="M9 10V6.5a3 3 0 016 0V10" stroke-linecap="round" />
				</svg>
				{#if cartCount > 0}
					<span
						class="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-color1 px-1 text-[10px] font-medium leading-none text-white">
						{cartCount}
					</span>
				{/if}
			</a>

			<select
				class="cursor-pointer appearance-none rounded-full border border-line bg-transparent px-3 py-1.5 text-[11px] font-medium tracking-label text-textColor transition-colors hover:border-ink/60 focus:outline-none focus:ring-2 focus:ring-color2"
				on:change={changeLang}
				bind:value={currentLocale}
			>
				<option value="ja">JA</option>
				<option value="en">EN</option>
			</select>

		</div>

	</div>

	<div class="mx-auto flex max-w-7xl items-center justify-between px-4 pb-3 md:px-8 md:pb-2">
		<!-- ✅ スマホ専用ナビゲーション -->
		<div class="flex gap-5 text-xs tracking-wider md:hidden">
			<a href="/" class="nav-link">
				{currentLocale === 'ja' ? 'ホーム' : 'Home'}
			</a>
			<a href="/products" class="nav-link">
				{currentLocale === 'ja' ? '商品一覧' : 'Products'}
			</a>
			<a href="{`https://airumx.com/?agencyCode=${$agencyCode}`}" target="_blank" class="nav-link inline-flex items-center gap-0.5">{t('hero.subscription-link')}<i class="mdi mdi-open-in-new text-muted"></i></a>
		</div>
		<!-- ✅ 代理店コード表示 -->
		{#if $agencyCode}
		<span class="ml-auto text-[11px] tracking-wider text-muted">
			{currentLocale === 'ja' ? 'shop code: ' : 'Shop code: '}
<!--			<span class="font-semibold underline"><a href={`https://liff.line.me/2007233135-vxLAjokB?shopCode=${$agencyCode}`}>{$agencyCode}</a></span>-->
			<span class="font-medium text-textColor">{$agencyCode}</span>
		</span>
		{/if}
	</div>

</header>

<style>
	/* 下線がスッと伸びるナビリンク */
	.nav-link {
		position: relative;
		padding-bottom: 2px;
		transition: color 0.3s;
	}
	.nav-link::after {
		content: '';
		position: absolute;
		left: 0;
		bottom: 0;
		height: 1px;
		width: 100%;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.nav-link:hover::after {
		transform: scaleX(1);
	}
</style>

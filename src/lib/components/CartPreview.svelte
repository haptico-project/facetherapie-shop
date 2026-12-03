<script lang="ts">
	import { cart } from '$lib/stores/cart';
	import { page } from '$app/stores';
	import { locale } from '$lib/i18n';
	import type { CartItem } from '$lib/stores/cart';
	import { displayName } from '$lib/product/variants';

	let currentLocale: 'ja' | 'en' = 'ja';
	$: locale.subscribe((v) => (currentLocale = v));

	let items: CartItem[] = [];
	$: cart.subscribe(value => items = value);

	$: total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
	$: isCartPage = $page.url.pathname.startsWith('/cart');

	let isOpen = false;

	const toggle = () => {
		isOpen = !isOpen;
	};

	const removeItem = (id: string) => {
		cart.remove(id);
	};
</script>

{#if items.length > 0 && !isCartPage}
	<section class="border-b border-line bg-color2/50 px-4 py-3 text-sm text-textColor transition-all duration-300 md:px-8">
		<div class="mx-auto max-w-7xl">
		<!-- ✅ トップバー（小計と矢印） -->
		<div class="flex items-center justify-between">
			<p class="price text-[13px] tracking-wider text-ink">
				{currentLocale === 'ja' ? 'カート内小計' : 'Subtotal in cart'} ¥{total.toLocaleString()}
			</p>
			<!-- 鈍角トグル矢印（SVG版） -->
			<button
				on:click={toggle}
				class="flex h-7 w-7 items-center justify-center rounded-full border border-ink/30 text-ink transition-colors hover:bg-white"
				aria-label="Toggle Cart"
			>
				{#if isOpen}
					<svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
						<path d="M7 14l5-5 5 5H7z" />
					</svg> <!-- ▲ -->
				{:else}
					<svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
						<path d="M7 10l5 5 5-5H7z" />
					</svg> <!-- ▼ -->
				{/if}
			</button>

		</div>

		<!-- ✅ 開閉エリア（商品一覧＋リンク） -->
		<div class={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-[1000px] mt-4' : 'max-h-0'}`}>
			<ul class="divide-y divide-line/80">
				{#each items as item (item.id)}
					<li class="flex items-center justify-between gap-4 py-2">
						<div class="text-[13px]">
							{displayName(item, currentLocale)}
							<span class="ml-1 text-xs text-muted">x{item.quantity}</span>
						</div>
						<div class="flex items-center gap-4">
							<p class="price text-[13px]">¥{(item.price * item.quantity).toLocaleString()}</p>
							<button
								class="text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-color1"
								on:click={() => removeItem(item.id)}
							>
								{currentLocale === 'ja' ? '削除' : 'Remove'}
							</button>
						</div>
					</li>
				{/each}
			</ul>

			<div class="mt-3 pb-1 text-right">
				<a href="/cart" class="btn-outline px-5 py-2 text-[11px]">
					{currentLocale === 'ja' ? 'カートの中を見る' : 'View Cart'}
				</a>
			</div>
		</div>
		</div>
	</section>
{/if}

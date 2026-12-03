import { expect, test } from '@playwright/test';

// 同じルート内の遷移（ヘッダーの「商品一覧」、カテゴリ切替、戻る／進む）で、表示が URL とずれないことを確認する回帰テスト。
// 以前は ?category= を onMount で一度だけ読んでいたため、遷移後も古い絞り込みが残り、リロードしないと直らなかった。

const cards = 'main a[href^="/products/price"] img';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('agencyCode', 'DEMO'));
});

test('header "products" link clears a category filter without reload', async ({ page }) => {
	await page.goto('/products?locale=ja');
	const all = page.locator(cards);
	await expect(all.first()).toBeVisible();
	const total = await all.count();

	await page.locator('main button.chip').nth(1).click();
	await expect(page).toHaveURL(/category=/);
	await expect.poll(() => all.count()).toBeLessThan(total);

	await page.locator('header a[href="/products"]:visible').first().click();
	await expect(page).toHaveURL(/\/products$/);
	await expect.poll(() => all.count()).toBe(total);
	await expect(page.locator('main button.chip-active')).toHaveText('すべて');
});

test('back / forward keep the category in sync with the URL', async ({ page }) => {
	await page.goto('/products?locale=ja');
	await expect(page.locator(cards).first()).toBeVisible();

	// 2 つのカテゴリ URL を履歴に積む（クライアント側遷移）
	const chip1 = (await page.locator('main button.chip').nth(1).textContent())!.trim();
	const chip2 = (await page.locator('main button.chip').nth(2).textContent())!.trim();
	await page.evaluate(
		([a, b]) => {
			for (const [id, c] of [['l1', a], ['l2', b]]) {
				const el = document.createElement('a');
				el.id = id;
				el.href = `/products?category=${encodeURIComponent(c)}`;
				el.textContent = id;
				document.body.append(el);
			}
		},
		[chip1, chip2]
	);
	await page.click('#l1');
	await expect(page.locator('main button.chip-active')).toHaveText(chip1);
	await page.click('#l2');
	await expect(page.locator('main button.chip-active')).toHaveText(chip2);

	await page.goBack();
	await expect(page.locator('main button.chip-active')).toHaveText(chip1);
	await page.goForward();
	await expect(page.locator('main button.chip-active')).toHaveText(chip2);
});

test('product detail follows the id in the URL on client-side navigation', async ({ page }) => {
	await page.goto('/products?locale=ja');
	const links = page.locator('main a[href^="/products/price"]');
	await expect(links.first()).toBeVisible();
	const hrefA = (await links.nth(0).getAttribute('href'))!;
	const hrefB = (await links.nth(5).getAttribute('href'))!;

	await page.goto(`${hrefA}?locale=ja`);
	const titleA = await page.locator('h1.font-display').textContent();

	// 詳細 → 詳細（同じルート、別 ID）をクライアント側で遷移
	await page.evaluate((href) => {
		const el = document.createElement('a');
		el.id = 'next';
		el.href = href;
		el.textContent = 'next';
		document.body.append(el);
	}, hrefB);
	await page.click('#next');
	await expect(page).toHaveURL(new RegExp(hrefB.replace(/[/]/g, '\\/')));
	await expect(page.locator('h1.font-display')).not.toHaveText(titleA!);
	await expect(page.getByText('商品が見つかりませんでした')).toHaveCount(0);
});

import { expect, test } from '@playwright/test';

// 色・サイズ違い（バリエーション）の表示：一覧では 1 グループ = 1 カード、詳細ではスウォッチ／サイズで別 ID の商品に切り替わる。

const ROUND_SMALL_PINK = 'price_1RxRRRPo9yD7PttVekKoip9f';
const ROUND_SMALL_BLACK = 'price_1RxRRfPo9yD7PttVQXXcI2jN';
const ROUND_LARGE_BLACK = 'price_1RxRTePo9yD7PttVHT1mSzcn';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('agencyCode', 'DEMO'));
});

test('list shows one card per variant group with a summary of the options', async ({ page }) => {
	await page.goto('/products?locale=ja');
	const cards = page.locator('main a[href^="/products/price"] img');
	await expect(cards.first()).toBeVisible();
	// 19 商品のうち 4 グループ（2+2+2+4 = 10 商品）が 4 枚にまとまる → 13 枚
	await expect(cards).toHaveCount(13);

	const towel = page.locator('main h3', { hasText: '顔リズムゴム付タオル' });
	await expect(towel).toHaveCount(1);

	const summaries = page.getByTestId('variant-summary');
	await expect(summaries).toHaveCount(4);
	await expect(summaries.filter({ hasText: '2サイズ・全2色' })).toHaveCount(1);
	await expect(page.locator('main').getByText('¥3,980〜')).toBeVisible();

	// グループのカードは「選ぶ」で詳細へ（カートに直接は入れない）
	await page.getByTestId('choose-variant').filter({ hasText: '色・サイズを選ぶ' }).click();
	await expect(page).toHaveURL(new RegExp(`/products/${ROUND_SMALL_PINK}`));
	await expect(page.getByTestId('variant-selector')).toBeVisible();
});

test('detail switches between variants (separate product IDs) by swatch and size', async ({ page }) => {
	await page.goto(`/products/${ROUND_SMALL_PINK}?locale=ja`);
	const h1 = page.locator('h1.font-display');
	// タイトルはグループ共通の名前（色・サイズはセレクタで示す）
	await expect(h1).toHaveText('Dr.AI HARU丸カバー');
	await expect(page.getByTestId('variant-selector')).toContainText('小');
	await expect(page.getByTestId('variant-selector')).toContainText('ピンク');
	await expect(page.getByRole('button', { name: 'ピンク' })).toHaveAttribute('aria-pressed', 'true');

	await page.getByRole('button', { name: 'ブラック' }).click();
	await expect(page).toHaveURL(new RegExp(`/products/${ROUND_SMALL_BLACK}\\?locale=ja$`));
	await expect(h1).toHaveText('Dr.AI HARU丸カバー');
	await expect(page.getByTestId('variant-selector')).toContainText('ブラック');
	await expect(page.locator('main img').first()).toHaveAttribute('src', /丸カバー小黒/);

	await page.getByRole('button', { name: '大', exact: true }).click();
	await expect(page).toHaveURL(new RegExp(`/products/${ROUND_LARGE_BLACK}`));
	await expect(h1).toHaveText('Dr.AI HARU丸カバー');
	await expect(page.locator('p.price').last()).toHaveText('¥8,800');

	// カートには選んだバリエーションの ID がそのまま入る（既存のカート処理）
	await page.locator('main button:visible', { hasText: 'カートに追加' }).first().click();
	await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cartItems') || '[]').map((i: { id: string }) => i.id))).toEqual([ROUND_LARGE_BLACK]);

	// 切替は履歴を増やさない（戻ると詳細に入る前のページ）
	await page.goBack();
	await expect(page).not.toHaveURL(/\/products\/price_/);

	// カートの表記は「商品名＋バリエーション」（タイトルから外した色・サイズはここで分かる）
	await page.goto('/cart?locale=ja');
	await expect(page.locator('main h2', { hasText: 'Dr.AI HARU丸カバー（大・ブラック）' })).toBeVisible();
});

test('a product without variants shows no selector', async ({ page }) => {
	await page.goto('/products/price_1QoDBNPo9yD7PttVeNZrVUuF?locale=ja');
	await expect(page.locator('h1.font-display')).toBeVisible();
	await expect(page.getByTestId('variant-selector')).toHaveCount(0);
});

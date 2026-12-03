# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: test.ts >> home page has expected h1
- Location: tests/test.ts:3:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h1')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('h1') with timeout 5000ms
  - waiting for locator('h1')

```

```yaml
- banner:
  - link "FACETHERAPIE":
    - /url: /
  - navigation:
    - link "ホーム":
      - /url: /
    - link "商品一覧":
      - /url: /products
    - link "空間振動の申込 󰏌":
      - /url: https://airumx.com/?agencyCode=null
  - link "Cart":
    - /url: /cart
  - combobox:
    - option "JA"
    - option "EN" [selected]
- main:
  - paragraph: Please enter your agency code. Currently, access is limited to agency referrals only.
  - textbox "e.g., 0123"
  - button "Confirm"
- contentinfo:
  - paragraph: © 2025 株式会社ファセテラピー
  - navigation
```

# Test source

```ts
  1 | import { expect, test } from '@playwright/test';
  2 | 
  3 | test('home page has expected h1', async ({ page }) => {
  4 | 	await page.goto('/');
> 5 | 	await expect(page.locator('h1')).toBeVisible();
    |                                   ^ Error: expect(locator).toBeVisible() failed
  6 | });
  7 | 
```
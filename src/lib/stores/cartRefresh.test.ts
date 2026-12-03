import { describe, it, expect } from 'vitest';
import { refreshCartItems } from './cartRefresh';
import type { CartItem } from './cart';
import type { Product } from '$lib/product/Product';

const product = (over: Partial<Product> = {}): Product =>
	({
		id: 'price_A',
		name: { ja: '新しい名前', en: 'New name' },
		description: { ja: '', en: '' },
		price: 3300,
		images: ['/images/products/a.webp'],
		category: { ja: 'カテゴリ', en: 'Category' },
		new: false,
		disabled: false,
		...over
	}) as Product;

const stored = (over: Partial<CartItem> = {}): CartItem =>
	({
		...product({
			name: { ja: '古い名前', en: 'Old name' },
			price: 2200,
			images: ['/images/products/a.jpg']
		}),
		quantity: 3,
		...over
	}) as CartItem;

describe('refreshCartItems', () => {
	it('updates image paths, name and price from current product data', () => {
		const [item] = refreshCartItems([stored()], [product()]);
		expect(item.images).toEqual(['/images/products/a.webp']);
		expect(item.name).toEqual({ ja: '新しい名前', en: 'New name' });
		expect(item.price).toBe(3300);
	});

	it('refreshes the variant too, so the cart can still tell which color / size was chosen', () => {
		const variant = { group: 'cover', size: 'small', color: 'pink' };
		const old = stored({ name: { ja: '丸カバー小（ピンク）', en: 'Round Cover Small (Pink)' }, variant: undefined });
		const [item] = refreshCartItems([old], [product({ name: { ja: '丸カバー', en: 'Round Cover' }, variant })]);
		expect(item.name).toEqual({ ja: '丸カバー', en: 'Round Cover' });
		expect(item.variant).toEqual(variant);
	});

	it('keeps quantity and id', () => {
		const [item] = refreshCartItems([stored({ quantity: 5 })], [product()]);
		expect(item.quantity).toBe(5);
		expect(item.id).toBe('price_A');
	});

	it('keeps items whose id is not in current product data unchanged', () => {
		const orphan = stored({ id: 'price_GONE' });
		const result = refreshCartItems([orphan], [product()]);
		expect(result).toHaveLength(1);
		expect(result[0]).toBe(orphan);
		expect(result[0].images).toEqual(['/images/products/a.jpg']);
	});

	it('handles a mix of known and unknown items, preserving order', () => {
		const orphan = stored({ id: 'price_GONE' });
		const result = refreshCartItems([orphan, stored()], [product()]);
		expect(result.map((i) => i.id)).toEqual(['price_GONE', 'price_A']);
		expect(result[1].images).toEqual(['/images/products/a.webp']);
	});

	it('returns the same array when nothing changed', () => {
		const items = [{ ...product(), quantity: 1 } as CartItem];
		expect(refreshCartItems(items, [product()])).toBe(items);
	});

	it('returns an empty cart as is', () => {
		const items: CartItem[] = [];
		expect(refreshCartItems(items, [product()])).toBe(items);
	});
});

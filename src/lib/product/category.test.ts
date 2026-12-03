import { describe, it, expect } from 'vitest';
import { resolveCategory, filterByCategory } from './category';
import type { Product } from './Product';

const p = (id: string, ja: string, en: string) =>
	({ id, category: { ja, en }, name: { ja: id, en: id }, price: 1, images: [''] }) as unknown as Product;

const products = [p('a', '顔リズム本体', 'Kaorhythm Main Body'), p('b', '顔リズムアクセサリ', 'Kaorhythm Accessory'), p('c', '顔リズムアクセサリ', 'Kaorhythm Accessory')];

describe('resolveCategory', () => {
	it('returns null when no category is selected', () => {
		expect(resolveCategory(products, null, 'ja')).toBeNull();
	});

	it('keeps a category given in the current language', () => {
		expect(resolveCategory(products, '顔リズム本体', 'ja')).toBe('顔リズム本体');
	});

	it('maps a category given in the other language to the current language', () => {
		expect(resolveCategory(products, '顔リズムアクセサリ', 'en')).toBe('Kaorhythm Accessory');
		expect(resolveCategory(products, 'Kaorhythm Main Body', 'ja')).toBe('顔リズム本体');
	});

	it('falls back to null (all products) for an unknown category', () => {
		expect(resolveCategory(products, 'unknown', 'ja')).toBeNull();
	});
});

describe('filterByCategory', () => {
	it('returns all products when category is null', () => {
		expect(filterByCategory(products, null, 'ja')).toHaveLength(3);
	});

	it('filters by the current-language category name', () => {
		expect(filterByCategory(products, 'Kaorhythm Accessory', 'en').map((x) => x.id)).toEqual(['b', 'c']);
	});
});

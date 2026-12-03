import type { Product } from './Product';

type Locale = 'ja' | 'en';

/**
 * URL の ?category= の値（ja / en どちらの表示名でもよい）を、現在の表示言語のカテゴリ名に正規化する。
 * 該当するカテゴリが無ければ null（= すべて）を返す。
 */
export function resolveCategory(products: Product[], selected: string | null, locale: Locale): string | null {
	if (!selected) return null;
	const hit = products.find((p) => p.category.ja === selected || p.category.en === selected);
	return hit ? hit.category[locale] : null;
}

/** 現在の表示言語のカテゴリ名で絞り込む（null ならそのまま） */
export function filterByCategory(products: Product[], category: string | null, locale: Locale): Product[] {
	return category ? products.filter((p) => p.category[locale] === category) : products;
}

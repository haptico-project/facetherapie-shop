import type { Product } from '$lib/product/Product';
import type { CartItem } from '$lib/stores/cart';

/**
 * localStorage に保存されたカートの表示用フィールド（画像パス・名前・価格・バリエーション）を、現在の商品データで引き直す。
 *
 * - 商品 ID で突き合わせ、見つかったアイテムは images / name / price / variant を最新値に置き換える（数量などは維持）。
 *   （name はグループ共通の表示名で、色・サイズは variant で表すため、両方を揃えて引き直す）
 * - 現在の商品データに存在しない ID のアイテムは、保存済みデータのまま残す（勝手に消さない）。
 * - 何も変わらない場合は元の配列をそのまま返す（不要な再保存を避けるため）。
 */
export function refreshCartItems(items: CartItem[], products: Product[]): CartItem[] {
	const byId = new Map(products.map((p) => [p.id, p]));
	let changed = false;

	const next = items.map((item) => {
		const current = byId.get(item.id);
		if (!current) return item;

		const same =
			item.price === current.price &&
			JSON.stringify(item.name) === JSON.stringify(current.name) &&
			JSON.stringify(item.images) === JSON.stringify(current.images) &&
			JSON.stringify(item.variant) === JSON.stringify(current.variant);
		if (same) return item;

		changed = true;
		return { ...item, images: current.images, name: current.name, price: current.price, variant: current.variant };
	});

	return changed ? next : items;
}

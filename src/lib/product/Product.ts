export interface Product {
	id: string;
	name: {
		ja: string;
		en: string;
	};
	description: {
		ja: string;
		en: string;
	};
	price: number;
	images: [string];
	category: {
		ja: string;
		en: string;
	};
	contents?: {
		ja: string[];
		en: string[];
	};
	new: boolean;
	disabled: boolean;
	allowAgencies: [string];
	/** 色・サイズ違いのグループ（無ければ単独商品）。定義とルールは variants.ts */
	variant?: ProductVariant;
}

export type VariantAxis = 'color' | 'size';

export interface ProductVariant {
	/** グループ ID（kebab-case）。同じ値を持つ商品が 1 つのグループ */
	group: string;
	/** 色コード（variants.ts の COLORS） */
	color?: string;
	/** サイズコード（variants.ts の SIZES） */
	size?: string;
}

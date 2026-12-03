import type { Product, ProductVariant, VariantAxis } from './Product';

/**
 * 商品バリエーション（色・サイズ違い）の定義とルール
 *
 * ■ バリエーションとは
 *   同じ基本商品（用途・構造・セット内容・価格体系の考え方が同じ）で、「色」および／または「サイズ」だけが違うもの。
 *   それ以外の違い（ゴムの有無などの構造、セット内容、本数・容量、接続規格など）はバリエーションにしない＝別商品。
 *
 * ■ データ（商品 JSON の各エントリ）
 *   "variant": { "group": "<kebab-case のグループ ID>", "color"?: <COLORS のコード>, "size"?: <SIZES のコード> }
 *   - variant が無い商品 = 単独商品。variant は 1 つだけ持てるので、1 商品が 2 グループに属することは構造上ない。
 *   - 1 グループは 2 商品以上。グループ内の全商品は同じ軸（color だけ／size だけ／両方）を持ち、カテゴリも同じ。
 *   - 同じグループ内で (color, size) の組み合わせは重複しない。各バリエーションは別 ID（別 Price）の独立した商品のまま。
 *   - name はグループ共通の表示名（選べる色・サイズの語を含めない）。グループ内の全商品で ja / en とも同じ値にする。
 *     どのバリエーションかは variant の値で表し、カート等では displayName()（＝表示名＋「（小・ピンク）」）で示す。
 *     商品固有名詞の一部としての色表現（選択肢ではないもの）は name に残してよい。
 *   検証は validateVariants()（実データに対する unit test で常時チェック）。
 */

/** 色の正規化辞書（表示順はこの並び）。商品名での表記ゆれ（例：青色／ブルー、白色）はここで 1 つに揃える */
export const COLORS = {
	pink: { ja: 'ピンク', en: 'Pink', swatch: '#E2B8B6' },
	blue: { ja: 'ブルー', en: 'Blue', swatch: '#5D7E93' },
	white: { ja: 'ホワイト', en: 'White', swatch: '#F7F5F2' },
	black: { ja: 'ブラック', en: 'Black', swatch: '#2B2B2F' }
} as const;

/** サイズの正規化辞書（表示順はこの並び＝小さい順） */
export const SIZES = {
	small: { ja: '小', en: 'Small' },
	large: { ja: '大', en: 'Large' }
} as const;

export type ColorCode = keyof typeof COLORS;
export type SizeCode = keyof typeof SIZES;

const AXES: VariantAxis[] = ['size', 'color'];
const ORDER: Record<VariantAxis, string[]> = { color: Object.keys(COLORS), size: Object.keys(SIZES) };

export function axisLabel(axis: VariantAxis, value: string, locale: 'ja' | 'en'): string {
	const dict = (axis === 'color' ? COLORS : SIZES) as Record<string, { ja: string; en: string }>;
	return dict[value]?.[locale] ?? value;
}

/** 選んだバリエーションの表記（size → color の順）。例：「小・ピンク」／「Small / Pink」。単独商品は空文字 */
export function variantLabel(product: Pick<Product, 'variant'>, locale: 'ja' | 'en'): string {
	const v = product.variant;
	if (!v) return '';
	return AXES.filter((a) => v[a] !== undefined)
		.map((a) => axisLabel(a, v[a]!, locale))
		.join(locale === 'ja' ? '・' : ' / ');
}

/** 商品名＋選んだバリエーション。例：「Dr.AI HARU丸カバー（小・ピンク）」／「Dr.AI HARU Round Cover (Small / Pink)」。単独商品は name のまま */
export function displayName(product: Pick<Product, 'name' | 'variant'>, locale: 'ja' | 'en'): string {
	const name = product.name?.[locale] ?? '';
	const label = variantLabel(product, locale);
	if (!label) return name;
	return locale === 'ja' ? `${name}（${label}）` : `${name} (${label})`;
}

export function swatchOf(color: string): string | undefined {
	return (COLORS as Record<string, { swatch: string }>)[color]?.swatch;
}

/** グループが使っている軸（size → color の順） */
export function axesOf(members: Product[]): VariantAxis[] {
	return AXES.filter((a) => members.some((m) => m.variant?.[a] !== undefined));
}

/** 辞書順（size → color）に並べたグループの商品 */
function sortMembers(members: Product[]): Product[] {
	const rank = (p: Product) => AXES.map((a) => ORDER[a].indexOf(p.variant?.[a] ?? ''));
	return [...members].sort((x, y) => {
		const a = rank(x), b = rank(y);
		return a[0] - b[0] || a[1] - b[1];
	});
}

/** 同じグループの商品（自分を含む。辞書順）。単独商品なら自分だけ */
export function membersOf(product: Product, products: Product[]): Product[] {
	const group = product.variant?.group;
	if (!group) return [product];
	return sortMembers(products.filter((p) => p.variant?.group === group));
}

export interface ListEntry {
	/** カードに出す代表バリエーション＝表示対象の中でデータ順が最初の商品 */
	product: Product;
	/** グループの商品（辞書順）。単独商品は [product] */
	members: Product[];
}

/**
 * 一覧用にグループを 1 エントリにまとめる。並び順は各グループの最初の商品の位置。
 * 渡された商品（＝絞り込み後）の中だけでまとめるので、表示対象外のバリエーションは数えない。
 */
export function groupForList(products: Product[]): ListEntry[] {
	const entries: ListEntry[] = [];
	const seen = new Map<string, ListEntry>();
	for (const p of products) {
		const g = p.variant?.group;
		if (!g) {
			entries.push({ product: p, members: [p] });
			continue;
		}
		const hit = seen.get(g);
		if (hit) {
			hit.members.push(p);
		} else {
			const entry = { product: p, members: [p] };
			seen.set(g, entry);
			entries.push(entry);
		}
	}
	for (const e of entries) e.members = sortMembers(e.members);
	return entries;
}

/** グループ内の値（重複なし・辞書順） */
export function valuesOf(members: Product[], axis: VariantAxis): string[] {
	const set = new Set(members.map((m) => m.variant?.[axis]).filter((v): v is string => !!v));
	return ORDER[axis].filter((v) => set.has(v));
}

export interface AxisOption {
	value: string;
	/** 選んだときに切り替わる商品 */
	target: Product;
	/** 今の他の軸の値のまま、この値の組み合わせが存在するか（false なら他の軸も変わる） */
	exact: boolean;
	selected: boolean;
}

/**
 * 組み合わせのルール
 *  R1 グループに存在しない値は選択肢に出さない（valuesOf の値だけを出す）。
 *  R2 選択状態は常に「実在するバリエーション（商品 ID）」。存在しない組み合わせは選択状態にならない。
 *  R3 今の他の軸の値と組み合わせが存在しない値を選んだときは、その値を持つバリエーションのうち辞書順で最初のものに切り替える
 *     （他の軸の値もそれに合わせて変わる。選択肢には exact=false として控えめに表示する）。
 */
export function optionsFor(members: Product[], current: Product, axis: VariantAxis): AxisOption[] {
	const others = axesOf(members).filter((a) => a !== axis);
	return valuesOf(members, axis).map((value) => {
		const withValue = members.filter((m) => m.variant?.[axis] === value);
		const exactHit = withValue.find((m) => others.every((o) => m.variant?.[o] === current.variant?.[o]));
		return {
			value,
			target: exactHit ?? withValue[0],
			exact: !!exactHit,
			selected: current.variant?.[axis] === value
		};
	});
}

/** グループ内で価格が違うか（一覧で「〜」表示に使う） */
export function priceRange(members: Product[]): { min: number; max: number } {
	const prices = members.map((m) => m.price);
	return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** データのルール違反を列挙する（空配列なら OK） */
export function validateVariants(products: Product[]): string[] {
	const errors: string[] = [];
	const groups = new Map<string, Product[]>();
	for (const p of products) {
		const v: ProductVariant | undefined = p.variant;
		if (!v) continue;
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.group ?? '')) errors.push(`${p.id}: group "${v.group}" は kebab-case のグループ ID にする`);
		if (v.color === undefined && v.size === undefined) errors.push(`${p.id}: color か size のどちらかが必要`);
		if (v.color !== undefined && !(v.color in COLORS)) errors.push(`${p.id}: 未定義の色 "${v.color}"`);
		if (v.size !== undefined && !(v.size in SIZES)) errors.push(`${p.id}: 未定義のサイズ "${v.size}"`);
		const extra = Object.keys(v).filter((k) => !['group', 'color', 'size'].includes(k));
		if (extra.length) errors.push(`${p.id}: 未定義の属性 ${extra.join(', ')}`);
		groups.set(v.group, [...(groups.get(v.group) ?? []), p]);
	}
	const ids = new Set<string>();
	for (const p of products) {
		if (ids.has(p.id)) errors.push(`${p.id}: 商品 ID が重複している`);
		ids.add(p.id);
	}
	for (const [g, ms] of groups) {
		if (ms.length < 2) errors.push(`${g}: グループの商品が 1 つしかない（単独商品にする）`);
		const sig = (m: Product) => AXES.map((a) => (m.variant?.[a] === undefined ? '-' : a)).join('/');
		if (new Set(ms.map(sig)).size > 1) errors.push(`${g}: 商品によって持っている軸（color/size）が違う`);
		if (new Set(ms.map((m) => `${m.category.ja}|${m.category.en}`)).size > 1) errors.push(`${g}: カテゴリが揃っていない`);
		const combos = ms.map((m) => `${m.variant?.color ?? '-'}|${m.variant?.size ?? '-'}`);
		if (new Set(combos).size !== combos.length) errors.push(`${g}: 同じ色・サイズの組み合わせが重複している`);
		if (new Set(ms.map((m) => `${m.name?.ja}|${m.name?.en}`)).size > 1) errors.push(`${g}: 商品名（ja / en）がグループ内で揃っていない（色・サイズの語は name に入れない）`);
	}
	return errors;
}

import { describe, it, expect } from 'vitest';
import kaorhythm from '../../../static/products/onetime/kaorhythm-products.json';
import draiHaru from '../../../static/products/onetime/drai-haru-products.json';
import common from '../../../static/products/onetime/common-products.json';
import type { Product } from './Product';
import { groupForList, membersOf, optionsFor, valuesOf, axesOf, priceRange, validateVariants, variantLabel, displayName } from './variants';

// 名前はグループ共通（グループ ID）。単独商品は ID
const p = (id: string, variant?: Product['variant'], price = 1000, category = 'acc', name = variant?.group ?? id) =>
	({ id, name: { ja: name, en: name }, description: { ja: '', en: '' }, price, images: [`/${id}.webp`], category: { ja: category, en: category }, new: false, disabled: false, variant }) as unknown as Product;

// 色×サイズで、組み合わせが欠けているグループ（large×blue が無い）
const sS_pink = p('s-pink', { group: 'cover', size: 'small', color: 'pink' }, 3980);
const sS_blue = p('s-blue', { group: 'cover', size: 'small', color: 'blue' }, 3980);
const sL_pink = p('l-pink', { group: 'cover', size: 'large', color: 'pink' }, 8800);
const towelPink = p('t-pink', { group: 'towel', color: 'pink' });
const towelWhite = p('t-white', { group: 'towel', color: 'white' });
const single = p('single');
const all = [towelWhite, sL_pink, single, sS_pink, towelPink, sS_blue];

describe('groupForList', () => {
	it('collapses each group into one entry, keeping the position of its first product', () => {
		const entries = groupForList(all);
		expect(entries.map((e) => e.product.id)).toEqual(['t-white', 'l-pink', 'single']);
		expect(entries[0].members.map((m) => m.id)).toEqual(['t-pink', 't-white']); // 辞書順
		expect(entries[1].members.map((m) => m.id)).toEqual(['s-pink', 's-blue', 'l-pink']); // size → color
		expect(entries[2].members).toEqual([single]);
	});

	it('only counts the products it is given (filtered-out variants are not shown)', () => {
		const entries = groupForList([towelPink, single]);
		expect(entries.map((e) => e.members.length)).toEqual([1, 1]);
	});
});

describe('membersOf / valuesOf / axesOf', () => {
	it('returns the whole group for a variant, and itself for a single product', () => {
		expect(membersOf(sS_blue, all).map((m) => m.id)).toEqual(['s-pink', 's-blue', 'l-pink']);
		expect(membersOf(single, all)).toEqual([single]);
	});

	it('lists only values that exist in the group, in dictionary order (R1)', () => {
		const cover = membersOf(sS_pink, all);
		expect(axesOf(cover)).toEqual(['size', 'color']);
		expect(valuesOf(cover, 'size')).toEqual(['small', 'large']);
		expect(valuesOf(cover, 'color')).toEqual(['pink', 'blue']);
		expect(axesOf(membersOf(towelPink, all))).toEqual(['color']);
	});
});

describe('optionsFor (combination rules)', () => {
	const cover = membersOf(sS_pink, all);

	it('switches to the exact combination when it exists', () => {
		const sizes = optionsFor(cover, sS_pink, 'size');
		expect(sizes.map((o) => [o.value, o.target.id, o.exact, o.selected])).toEqual([
			['small', 's-pink', true, true],
			['large', 'l-pink', true, false]
		]);
	});

	it('never selects a missing combination: falls back to the first variant with that value (R2/R3)', () => {
		// small×blue を表示中に large を選ぶ → large×blue は無いので large×pink に切り替わる
		const sizes = optionsFor(cover, sS_blue, 'size');
		const large = sizes.find((o) => o.value === 'large')!;
		expect(large.exact).toBe(false);
		expect(large.target.id).toBe('l-pink');
		// large×pink を表示中に blue を選ぶ → small×blue に切り替わる
		const colors = optionsFor(cover, sL_pink, 'color');
		const blue = colors.find((o) => o.value === 'blue')!;
		expect(blue.exact).toBe(false);
		expect(blue.target.id).toBe('s-blue');
	});

	it('every option points to an existing variant of the group', () => {
		for (const current of cover) {
			for (const axis of axesOf(cover)) {
				for (const o of optionsFor(cover, current, axis)) {
					expect(cover).toContain(o.target);
					expect(o.target.variant?.[axis]).toBe(o.value);
				}
			}
		}
	});
});

describe('priceRange', () => {
	it('reports min/max so a group with different prices can show "from"', () => {
		expect(priceRange(membersOf(sS_pink, all))).toEqual({ min: 3980, max: 8800 });
	});
});

describe('variantLabel / displayName', () => {
	it('shows the chosen size and color after the shared group name', () => {
		expect(variantLabel(sL_pink, 'ja')).toBe('大・ピンク');
		expect(variantLabel(sL_pink, 'en')).toBe('Large / Pink');
		expect(displayName(sS_blue, 'ja')).toBe('cover（小・ブルー）');
		expect(displayName(sS_blue, 'en')).toBe('cover (Small / Blue)');
		expect(displayName(towelWhite, 'ja')).toBe('towel（ホワイト）');
		expect(displayName(towelWhite, 'en')).toBe('towel (White)');
	});

	it('leaves a single product as is', () => {
		expect(variantLabel(single, 'ja')).toBe('');
		expect(displayName(single, 'ja')).toBe('single');
		expect(displayName(single, 'en')).toBe('single');
	});
});

describe('validateVariants', () => {
	it('accepts consistent data', () => {
		expect(validateVariants(all)).toEqual([]);
	});

	it('rejects broken groups', () => {
		const errs = validateVariants([
			p('a', { group: 'g1', color: 'pink' }),
			p('b', { group: 'g1', color: 'pink' }), // 組み合わせ重複
			p('c', { group: 'g2', color: 'pink' }),
			p('d', { group: 'g2', color: 'blue', size: 'small' }), // 軸が揃っていない
			p('e', { group: 'g3', color: 'purple' }), // 未定義の色
			p('f', { group: 'g4', color: 'pink' }, 1, 'x'),
			p('g', { group: 'g4', color: 'blue' }, 1, 'y'), // カテゴリ違い
			p('h', { group: 'Bad Group', color: 'pink' }),
			p('i', { group: 'g5', color: 'pink' }, 1, 'acc', 'タオル ピンク色'),
			p('j', { group: 'g5', color: 'blue' }, 1, 'acc', 'タオル 青色') // 名前に色が入っていて揃っていない
		]);
		const text = errs.join('\n');
		expect(text).toMatch(/g1: 同じ色・サイズ/);
		expect(text).toMatch(/g2: 商品によって持っている軸/);
		expect(text).toMatch(/e: 未定義の色/);
		expect(text).toMatch(/g3: グループの商品が 1 つしかない/);
		expect(text).toMatch(/g4: カテゴリが揃っていない/);
		expect(text).toMatch(/h: group "Bad Group"/);
		expect(text).toMatch(/g5: 商品名（ja \/ en）がグループ内で揃っていない/);
	});
});

// 実データ（ProductFetcher が読む 3 ファイル）がルールを満たし、分類一覧どおりであること
describe('product data', () => {
	const products = [...kaorhythm, ...draiHaru, ...common] as unknown as Product[];

	it('follows the variant rules', () => {
		expect(validateVariants(products)).toEqual([]);
	});

	it('matches the agreed classification', () => {
		const byGroup: Record<string, string[]> = {};
		for (const x of products) if (x.variant) (byGroup[x.variant.group] ??= []).push(`${x.variant.size ?? ''}${x.variant.size ? '/' : ''}${x.variant.color ?? ''}`);
		expect(byGroup).toEqual({
			'kaorhythm-towel-band': ['pink', 'blue'],
			'kaorhythm-towel-plain': ['pink', 'white'],
			'haru-collagen-mask': ['pink', 'blue'],
			'haru-round-cover': ['small/pink', 'small/black', 'large/pink', 'large/black']
		});
		expect(products.filter((x) => !x.variant)).toHaveLength(9);
	});

	it('uses the shared group name as the title and keeps the chosen variant in the cart name', () => {
		const names: Record<string, { ja: string[]; en: string[] }> = {};
		for (const x of products) {
			if (!x.variant) continue;
			const n = (names[x.variant.group] ??= { ja: [], en: [] });
			n.ja.push(displayName(x, 'ja'));
			n.en.push(displayName(x, 'en'));
		}
		const title = (g: string) => products.find((x) => x.variant?.group === g)!.name;
		expect(title('kaorhythm-towel-band')).toEqual({ ja: '顔リズムゴム付タオル（洗い替え用）', en: 'Kaorhythm Towel with Band' });
		expect(title('kaorhythm-towel-plain')).toEqual({ ja: '顔リズムゴム無しタオル', en: 'Kaorhythm Plain Towel' });
		expect(title('haru-collagen-mask')).toEqual({ ja: 'Dr.AI HARUアタッチメントコラーゲンマスク', en: 'Dr.AI HARU Attachment Collagen Mask' });
		expect(title('haru-round-cover')).toEqual({ ja: 'Dr.AI HARU丸カバー', en: 'Dr.AI HARU Round Cover' });
		expect(names['haru-round-cover']).toEqual({
			ja: ['Dr.AI HARU丸カバー（小・ピンク）', 'Dr.AI HARU丸カバー（小・ブラック）', 'Dr.AI HARU丸カバー（大・ピンク）', 'Dr.AI HARU丸カバー（大・ブラック）'],
			en: ['Dr.AI HARU Round Cover (Small / Pink)', 'Dr.AI HARU Round Cover (Small / Black)', 'Dr.AI HARU Round Cover (Large / Pink)', 'Dr.AI HARU Round Cover (Large / Black)']
		});
		// どの商品も表記が一意（購入した色・サイズが特定できる）
		const all = Object.values(names).flatMap((n) => [...n.ja.map((s) => `ja:${s}`), ...n.en.map((s) => `en:${s}`)]);
		expect(new Set(all).size).toBe(all.length);
	});
});

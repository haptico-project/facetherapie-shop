/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			colors: {
				color1: '#9C5E58',        // 主役ローズ（深めのくすみローズ：価格・アクセント）
				color2: '#F3ECE6',        // 面のブラッシュ（淡いベージュピンク）
				color3: '#B39A6B',        // ゴールドアクセント（細線・装飾）
				textColor: '#2A2422',     // 本文（ウォームブラック）
				linkColor: '#2A2422',     // リンク
				backgroundColor: '#FBF9F6', // 全体背景（アイボリー）
				ink: '#1F1A18',           // ボタン・ロゴ等の最も濃い色
				muted: '#7A6F6A',         // 補助テキスト
				line: '#E6DED7',          // 罫線
				surface: '#F4EFEA'        // 画像背景・カード面
			},
			fontFamily: {
				en: ['Jost', '"Noto Sans JP"', '"Hiragino Sans"', 'sans-serif'],
				jp: ['"Noto Sans JP"', '"Hiragino Sans"', 'sans-serif'],
				display: ['"Cormorant Garamond"', '"Shippori Mincho"', '"Hiragino Mincho ProN"', 'serif']
			},
			fontSize: {
				xs: '.75rem',
				sm: '.875rem',
				base: '1rem',
				lg: '1.125rem',
				xl: '1.25rem',
				'2xl': '1.5rem',
				'3xl': '1.875rem',
				'4xl': '2.25rem',
				'5xl': '3rem',
				'6xl': '4rem'
			},
			letterSpacing: {
				label: '0.18em',
				logo: '0.32em'
			},
			transitionTimingFunction: {
				soft: 'cubic-bezier(0.22, 1, 0.36, 1)'
			}
		}
	},
	plugins: []
};

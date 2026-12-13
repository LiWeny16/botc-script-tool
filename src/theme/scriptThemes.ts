export const SCRIPT_THEME_IDS = ['none', 'sakura', 'christmas'] as const;
export type ScriptThemeId = (typeof SCRIPT_THEME_IDS)[number];

export const SCRIPT_THEME_LABELS = {
  none: 'ui.themeNone',
  sakura: 'ui.themeSakura',
  christmas: 'ui.themeChristmas',
} as const satisfies Record<ScriptThemeId, string>;

export function isScriptThemeId(value: unknown): value is ScriptThemeId {
  return SCRIPT_THEME_IDS.some(id => id === value);
}

type CornerFlowers = Record<'bl' | 'br' | 'tr' | 'tl', string> & {
  topLeftTransform?: string;
  topMaxWidth?: { xs: string; sm: string; md: string };
  topClearance?: string;
};

interface ScriptThemePreset {
  mainBackground: string;
  paperColor?: string;
  nightOrderBackground: string;
  nightOrderTrim?: { ribbon: string; gilt: string };
  cornerFlowers?: CornerFlowers;
  titleFlourish?: string;
  footerArtwork?: {
    src: string;
    opacity: number;
    alt: string;
    onNightOrderPage?: boolean;
    replaceDefaultTowers?: boolean;
  };
  jinxBackground: string;
  specialRuleTitleColor?: string;
}

export const CHERRY_CORNER_FLOWERS: CornerFlowers = {
  bl: '/imgs/images/sources/flowers/cherry-blossom3.png',
  br: '/imgs/images/sources/flowers/cherry-blossom3.png',
  tr: '/imgs/images/sources/flowers/cherry-blossom2.png',
  tl: '/imgs/images/sources/flowers/cherry-blossom3.png',
};

const christmasArtwork = '/imgs/images/themes/christmas';
const hollyCorner = `${christmasArtwork}/holly-corner.webp`;
const hollyGarland = `${christmasArtwork}/holly-garland.webp`;

export const SCRIPT_THEME_PRESETS: Record<Exclude<ScriptThemeId, 'none'>, ScriptThemePreset> = {
  sakura: {
    mainBackground: '/imgs/images/background/back_pink.jpg',
    nightOrderBackground: '/imgs/images/night_order/order_back_pink.jpg',
    cornerFlowers: CHERRY_CORNER_FLOWERS,
    footerArtwork: { src: '/imgs/images/background/back_cherry.jpg', opacity: 0.5, alt: '' },
    jinxBackground: 'rgba(255, 218, 224, 0.5)',
  },
  christmas: {
    mainBackground: `${christmasArtwork}/snowbound-paper.webp`,
    paperColor: '#E6DDD0',
    nightOrderBackground: `${christmasArtwork}/fir-pattern.webp`,
    nightOrderTrim: { ribbon: '#692D3B', gilt: '#BF9B60' },
    cornerFlowers: {
      bl: hollyCorner,
      br: hollyCorner,
      tl: hollyGarland,
      tr: hollyGarland,
      topLeftTransform: 'scaleX(-1)',
      topMaxWidth: { xs: '25%', sm: '25%', md: '26%' },
      topClearance: 'clamp(24px, 3vw, 44px)',
    },
    titleFlourish: `${christmasArtwork}/snowflake-flourish.webp`,
    footerArtwork: {
      src: `${christmasArtwork}/winter-village.webp`,
      opacity: 0.82,
      alt: '',
      onNightOrderPage: true,
      replaceDefaultTowers: true,
    },
    jinxBackground: 'rgba(226, 235, 222, 0.75)',
    specialRuleTitleColor: '#762d37',
  },
};

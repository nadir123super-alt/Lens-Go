import theme from '@/design/pixel-v7/theme-sunlit.json';

/** One palette for native screens, generated art and semantic controls. */
export const PIXEL = theme.ui;
export const PIXEL_TONES = {
  vocabulary: { surface: PIXEL.leaf, ink: PIXEL.green },
  practice: { surface: PIXEL.peach, ink: PIXEL.peachInk },
  conversation: { surface: PIXEL.sky, ink: PIXEL.skyInk },
  search: { surface: PIXEL.gold, ink: PIXEL.goldInk },
  settings: { surface: PIXEL.rose, ink: PIXEL.roseInk },
} as const;

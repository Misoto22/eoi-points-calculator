// Share-card palettes — colors for the exported PNG live here, not in the drawing code.
export type CardTheme = 'light' | 'dark';

export interface CardPalette {
  bg: string;
  ink: string;
  soft: string;
  muted: string;
  hair: string;
  hairSoft: string;
}

export const cardPalettes: Record<CardTheme, CardPalette> = {
  light: {
    bg: '#FFFFFF',
    ink: '#18181B',
    soft: '#3F3F46',
    muted: '#71717A',
    hair: '#D4D4D8',
    hairSoft: '#E4E4E7',
  },
  dark: {
    bg: '#18181B',
    ink: '#FCFCFC',
    soft: '#D4D4D8',
    muted: '#A1A1AA',
    hair: '#3F3F46',
    hairSoft: '#2E2E33',
  },
};

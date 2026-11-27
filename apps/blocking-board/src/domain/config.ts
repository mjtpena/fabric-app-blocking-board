export const MIN_SWATCH_CM = 10;

export type EaseBand = 'negative' | 'close' | 'classic' | 'loose' | 'oversized';

export const EASE_BANDS: Record<EaseBand, { label: string; min: number; max: number }> = {
  negative: { label: 'Negative', min: -Infinity, max: 0 },
  close: { label: 'Close', min: 0, max: 5 },
  classic: { label: 'Classic', min: 5, max: 10 },
  loose: { label: 'Loose', min: 10, max: 20 },
  oversized: { label: 'Oversized', min: 20, max: Infinity },
};

export const WARN_CM = 2;
export const RED_CM = 4;

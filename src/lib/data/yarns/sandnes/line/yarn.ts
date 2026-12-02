import type { Yarn } from '#lib/types/yarn-types.js';
import colorways from './colorways';

export const yarn: Yarn = {
  colorways,
  id: 'line',
  name: 'Line',
  weightId: 'w',
  skein: { grams: 50, yards: 120 },
};

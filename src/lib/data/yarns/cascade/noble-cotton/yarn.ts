import type { Yarn } from '#lib/types/yarn-types.js';
import colorways from './colorways';

export const yarn: Yarn = {
  colorways,
  name: 'Noble Cotton',
  id: 'noble_cotton',
  weightId: 'd', // Worsted weight
  skein: { grams: 100, yards: 220 },
};

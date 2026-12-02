import type { Yarn } from '#lib/types/yarn-types.js';
import colorways from './colorways';

export const yarn: Yarn = {
  colorways,
  name: 'Cotton',
  id: 'cotton',
  weightId: 'a', // As far as I can tell, this yarn comes in several different weights. I chose the largest one, I think.
  skein: { grams: 227, yards: 1150 },
};

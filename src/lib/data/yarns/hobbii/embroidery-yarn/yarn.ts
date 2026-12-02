import type { Yarn } from '#lib/types/yarn-types.js';
import colorways from './colorways';

export const yarn: Yarn = {
  colorways,
  name: 'Embroidery Yarn',
  id: 'embroidery_yarn',
  weightId: 't',
  skein: { grams: 9, yards: 8.75 },
};

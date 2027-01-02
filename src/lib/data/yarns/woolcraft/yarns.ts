import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as newFashionDk } from './new-fashion-dk/yarn';

export const brand: Brand = {
  name: 'Woolcraft',
  id: 'woolcraft',
  yarns: [newFashionDk],
};

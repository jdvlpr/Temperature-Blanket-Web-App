import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as kalorsDk } from './kalors-dk/yarn';

export const brand: Brand = {
  name: 'Plainjane Yarn',
  id: 'plainjane_yarn',
  yarns: [kalorsDk],
};

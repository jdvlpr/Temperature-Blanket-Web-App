import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as flindersCotton8Ply } from './flinders-cotton-8-ply/yarn';
import { yarn as marvel8Ply } from './marvel-8-ply/yarn';
import { yarn as marvel12PlyBulky } from './marvel-12-ply-bulky/yarn';
import { yarn as pureMerino8Ply } from './pure-merino-8-ply/yarn';

export const brand: Brand = {
  name: '4 Seasons',
  id: '4_seasons',
  yarns: [flindersCotton8Ply, marvel8Ply, marvel12PlyBulky, pureMerino8Ply],
};

import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as classicCotton } from './classic-cotton/yarn';
import { yarn as colorCraft } from './color-craft/yarn';
import { yarn as demiPurl } from './demi-purl/yarn';
import { yarn as heatheredBamboo } from './heathered-bamboo/yarn';
import { yarn as impeccable } from './impeccable/yarn';
import { yarn as silkySoft } from './silky-soft/yarn';
import { yarn as softAndShinySolid } from './soft-and-shiny/yarn';
import { yarn as softClassic } from './soft-classic/yarn';
import { yarn as luxeMerino } from './luxe-merino/yarn';
import { yarn as softClassicNeon } from './soft-classic-neon/yarn';
import { yarn as superwashMerino } from './superwash-merino/yarn';
import { yarn as sweetSnugglesLite } from './sweet-snuggles-lite/yarn';

export const brand: Brand = {
  name: 'Loops & Threads',
  id: 'loops_and_threads',
  yarns: [
    classicCotton,
    colorCraft,
    demiPurl,
    heatheredBamboo,
    impeccable,
    luxeMerino,
    silkySoft,
    softAndShinySolid,
    softClassic,
    softClassicNeon,
    superwashMerino,
    sweetSnugglesLite,
  ],
};

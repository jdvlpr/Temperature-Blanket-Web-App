import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as afternoonCotton } from './afternoon-cotton/yarn';
import { yarn as antiPillingEverydayDK } from './anti-pilling-everyday-dk/yarn';
import { yarn as antiPillingEverydaySuperFine } from './anti-pilling-everyday-super-fine/yarn';
import { yarn as antiPillingEverydayWorsted } from './anti-pilling-everyday-worsted/yarn';
import { yarn as bambooFair } from './bamboo-fair/yarn';
import { yarn as basixChenilleBrights } from './basix-chenille-brights/yarn';
import { yarn as basixDK } from './basix-dk/yarn';
import { yarn as basixWorsted } from './basix-worsted/yarn';
import { yarn as cottonFairWorsted } from './cotton-fair-worsted/yarn';
import { yarn as elleByMeCharlotte } from './elle-by-me-charlotte/yarn';
import { yarn as homeCottonSolids } from './home-cotton-solids/yarn';
import { yarn as parfaitChunky } from './parfait-chunky/yarn';
import { yarn as retroVelvet } from './retro-velvet/yarn';
import { yarn as stitchPlease } from './stitch-please-superwash-worsted/yarn';

export const brand: Brand = {
  name: 'Premier',
  id: 'premier',
  yarns: [
    afternoonCotton,
    antiPillingEverydayDK,
    antiPillingEverydayWorsted,
    antiPillingEverydaySuperFine,
    bambooFair,
    basixChenilleBrights,
    basixDK,
    basixWorsted,
    cottonFairWorsted,
    elleByMeCharlotte,
    homeCottonSolids,
    parfaitChunky,
    retroVelvet,
    stitchPlease,
  ],
};

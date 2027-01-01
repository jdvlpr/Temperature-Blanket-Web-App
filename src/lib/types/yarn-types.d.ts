// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

import type { TISO8601DateString } from './weather-types';

export interface Brand {
  name: string;
  /** snake_case version of the name: lowercase letters, digits and
   * underscores, never a dash (see `Yarn.id`) */
  id: string;
  yarns: Yarn[];
}

// Yarn Weights from Ravelry Standard Yarn Weights
// See https://www.ravelry.com/help/yarn/weights?highlight=11
export type YarnWeight =
  | { name: 'Thread'; id: 't' }
  | { name: 'Cobweb'; id: 'c' }
  | { name: 'Lace'; id: 'l' }
  | { name: 'Light Fingering'; id: 'lf' }
  | { name: 'Fingering'; id: 'f' }
  | { name: 'Sport'; id: 's' }
  | { name: 'DK'; id: 'd' }
  | { name: 'Worsted'; id: 'w' }
  | { name: 'Aran'; id: 'a' }
  | { name: 'Bulky'; id: 'b' }
  | { name: 'Super Bulky'; id: 'sb' }
  | { name: 'Jumbo'; id: 'j' }
  | { name: 'Any'; id: 'any' };

export interface Yarn {
  colorways: Colorway[];
  name: string;
  /** snake_case version of the name: lowercase letters, digits and
   * underscores, never a dash (links join `brandId-yarnId`; checked in
   * `colorways.svelte.test.ts`). To rename one, add the old id to
   * `LEGACY_YARN_IDS` in `yarn-utils.ts`. */
  id: Lowercase<string>;
  /** 
  Using https://www.ravelry.com/help/yarn/weights for the list of yarn weights.
  
  Thread = t
  
  Cobweb = c
  
  Lace = l
  
  Light Fingering = lf
   
  Fingering = f
  
  Sport = s
  
  DK = d
  
  Worsted = w
  
  Aran = a
  
  Bulky = b
  
  Super Bulky = sb
  
  Jumbo = j

  Any = any
  
  */
  weightId?: YarnWeight['id'];
  /** One skein or ball of the yarn as sold: its weight in grams and its length
   * in yards (convert meters to yards). Filled from Ravelry by
   * `scripts/fill-skein-sizes.mjs`; left out when unknown or when the yarn is
   * sold in several sizes. */
  skein?: { grams: number; yards: number };
}

export interface Colorway {
  source: {
    /** Short name for the URL, for example: yarnwebsite.com */
    name: string;
    href: string;
    /** YYYY-MM-DD date when the colorways were accessed */
    accessed: TISO8601DateString;
    /** If the href is no longer available or no longer points to the colorways
     * then this is a YYYY-MM-DD date when the href stopped working
     */
    unavailable?: TISO8601DateString;
    /** The page still works but no longer lists these colorways (they were
     * moved here from the yarn's other group with the same href): a YYYY-MM-DD
     * date when they were found missing */
    unlisted?: TISO8601DateString;
  };
  colors: Color[];
}

export interface AffiliateYarn {
  affiliate_variant_base_href: string; // affiliate_base_href (base for each colorway)
  brand_id: string; // brand_id
  yarn_id: string; // yarn_id
  colors?: AffiliateColor[]; // optional colors, in case each colorway has a unique variant suffix
}

export interface AffiliateColor {
  name: string; // name
  affiliate_variant_href?: string; // optional variant suffix for the affiliate_base_href
}

export interface AffiliateYarnCompressed {
  a: {
    us?: string; // affiliate_variant_base_href (US)
    other?: string; // affiliate_variant_base_href (other countries)
  };
  b: string; // brand_id
  y: string; // yarn_id
  c?: AffiliateColorCompressed[]; // optional colors, in case each colorway has a unique variant suffix
}

export interface AffiliateColorCompressed {
  n: string; // name
  v?: {
    us?: string;
    other?: string;
  }; // optional variant suffix for the affiliate_base_href
}

export interface Color {
  name?: string;
  /** HTML hex code */
  hex?: string;
  brandId?: string;
  brandName?: string;
  yarnId?: string;
  yarnName?: string;
  yarnWeightId?: YarnWeight['id'];
  dateAccessed?: string;
  href?: string;
  variant_href?: string;
  affiliate_variant_href?: string | null;
  unavailable?: boolean;
  unavailableDate?: TISO8601DateString;
  /** Unlisted: no longer on its webpage, though the page works */
  unlisted?: boolean;
  unlistedDate?: TISO8601DateString;
  /** In its yarn more than once (the same name, another hex), for people to
   * pick the closer one: every copy has it. Only for a color reported as wrong */
  multipleVersions?: boolean;
  /** The YYYY-MM-DD date it was added, if not read with its source's other colors */
  added?: TISO8601DateString;
  //* Id used for draggable sorting */
  id?: number;
  locked?: boolean;
}

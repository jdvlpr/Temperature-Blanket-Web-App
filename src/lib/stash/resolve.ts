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

// Matching a My Stash entry to the catalog. Catalog colorways have no id, and
// both their names (renamed in place) and their hexes (swatches sampled again)
// change over time, so an entry keeps its brand, yarn, hex and name and finds its
// colorway like this, in order:
//
//   1. its yarn id, moved to the current one if the yarn was renamed (legacy ids)
//   2. the colorway with the same hex and name, or the name it had when its
//      shade number was part of it (`oldName`, "868 Leather"): unchanged
//   3. else the one colorway in the yarn with the same hex: it was renamed
//   4. else the one colorway in the yarn with the same name: it was sampled again
//   5. else it's not listed any more
//
// Steps 3 and 4 only count when exactly one colorway matches: a few yarns have two
// colorways with one hex, or one name twice. The iOS app (TBCore) has the same
// resolver, and both run `resolve-fixtures.json`.

import { LEGACY_YARN_IDS } from '#lib/data/yarns/legacy-yarn-ids.js';

/** What a stash entry and a catalog colorway share: how a colorway is found */
export type ColorwayRef = {
  brandId: string;
  yarnId: string;
  /** #rrggbb in any case */
  hex: string;
  /** Empty when not known (a palette color has no name); then only the hex can match */
  name: string;
  /** A catalog colorway's name from when its shade number was part of it */
  oldName?: string;
};

export type ResolveVia = 'exact' | 'renamed' | 'resampled';

export type Resolution<C extends ColorwayRef> =
  | {
      status: 'listed';
      colorway: C;
      via: ResolveVia;
      /** The entry's brand, yarn, hex or name differs from the colorway's. Entries are never rewritten; show the colorway's current name and hex */
      changed: boolean;
    }
  | { status: 'not-listed' };

type YarnColorways<C> = {
  colorways: C[];
  /** Lowercase hex → colorways with it */
  byHex: Map<string, C[]>;
  byName: Map<string, C[]>;
  /** `hex|name` → the first colorway with both (its old name too) */
  exact: Map<string, C>;
};

export type CatalogIndex<C extends ColorwayRef> = {
  yarns: Map<string, YarnColorways<C>>;
  /** Every colorway by its key, for a quick "is this a catalog colorway" */
  byKey: Map<string, C>;
  legacyYarnIds: Record<string, Record<string, string>>;
};

const yarnKey = (brandId: string, yarnId: string) => `${brandId}|${yarnId}`;

const push = <K, V>(map: Map<K, V[]>, key: K, value: V) => {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
};

/**
 * A colorway's stable key: brand, yarn, hex (lowercase) and name, joined by `|`.
 * Brand, yarn and hex never hold one, so the key reads back unambiguously.
 */
export const colorwayKey = (c: ColorwayRef): string =>
  `${c.brandId}|${c.yarnId}|${c.hex.toLowerCase()}|${c.name}`;

/** Whether a catalog item (whose fields are optional) has all four parts of a ColorwayRef */
export const isColorwayRef = <C extends Partial<ColorwayRef>>(
  c: C,
): c is C & ColorwayRef =>
  !!c.brandId && !!c.yarnId && !!c.hex && typeof c.name === 'string';

/**
 * Indexes the catalog once (about 15,000 colorways) so each lookup is a few map
 * reads. Colorways missing a part are left out.
 */
export function buildCatalogIndex<C extends ColorwayRef>(
  colorways: Iterable<C>,
  legacyYarnIds: CatalogIndex<C>['legacyYarnIds'] = LEGACY_YARN_IDS,
): CatalogIndex<C> {
  const index: CatalogIndex<C> = {
    yarns: new Map(),
    byKey: new Map(),
    legacyYarnIds,
  };
  for (const colorway of colorways) {
    if (!isColorwayRef(colorway)) continue;
    const key = yarnKey(colorway.brandId, colorway.yarnId);
    let yarn = index.yarns.get(key);
    if (!yarn) {
      yarn = {
        colorways: [],
        byHex: new Map(),
        byName: new Map(),
        exact: new Map(),
      };
      index.yarns.set(key, yarn);
    }
    const hex = colorway.hex.toLowerCase();
    yarn.colorways.push(colorway);
    push(yarn.byHex, hex, colorway);
    for (const name of new Set([colorway.name, colorway.oldName])) {
      if (name === undefined) continue;
      push(yarn.byName, name, colorway);
      if (!yarn.exact.has(`${hex}|${name}`))
        yarn.exact.set(`${hex}|${name}`, colorway);
    }
    const full = colorwayKey(colorway);
    if (!index.byKey.has(full)) index.byKey.set(full, colorway);
  }
  return index;
}

/** The catalog colorway an entry stands for now, or not listed. */
export function resolveEntry<C extends ColorwayRef>(
  index: CatalogIndex<C>,
  entry: ColorwayRef,
): Resolution<C> {
  const yarnId =
    index.legacyYarnIds[entry.brandId]?.[entry.yarnId] ?? entry.yarnId;
  const yarn = index.yarns.get(yarnKey(entry.brandId, yarnId));
  if (!yarn) return { status: 'not-listed' };

  const hex = entry.hex.toLowerCase();
  const found = (colorway: C, via: ResolveVia): Resolution<C> => ({
    status: 'listed',
    colorway,
    via,
    changed:
      yarnId !== entry.yarnId ||
      colorway.hex.toLowerCase() !== hex ||
      colorway.name !== entry.name,
  });

  const exact = entry.name ? yarn.exact.get(`${hex}|${entry.name}`) : undefined;
  if (exact) return found(exact, 'exact');

  const sameHex = yarn.byHex.get(hex);
  if (sameHex?.length === 1) return found(sameHex[0], 'renamed');

  const sameName = entry.name ? yarn.byName.get(entry.name) : undefined;
  if (sameName?.length === 1) return found(sameName[0], 'resampled');

  return { status: 'not-listed' };
}

/**
 * Which catalog colorways the entries stand for, for "is this one in My Stash".
 * Entries that aren't listed are left out (they match nothing).
 */
export function stashKeys<C extends ColorwayRef>(
  index: CatalogIndex<C>,
  entries: Iterable<ColorwayRef>,
): Set<string> {
  const keys = new Set<string>();
  for (const entry of entries) {
    const resolution = resolveEntry(index, entry);
    if (resolution.status === 'listed')
      keys.add(colorwayKey(resolution.colorway));
  }
  return keys;
}

/**
 * Whether a colorway is among `keys` (from stashKeys). A catalog colorway is one
 * read; anything else (a palette color, from an older catalog) is resolved first.
 */
export function inStash<C extends ColorwayRef>(
  index: CatalogIndex<C>,
  keys: Set<string>,
  colorway: ColorwayRef,
): boolean {
  const key = colorwayKey(colorway);
  if (keys.has(key)) return true;
  if (index.byKey.has(key)) return false;
  const resolution = resolveEntry(index, colorway);
  return (
    resolution.status === 'listed' && keys.has(colorwayKey(resolution.colorway))
  );
}

// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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

// The yarn catalog the iPhone app downloads (GET /api/app/yarns-v1), so new
// yarns reach it without an App Store update. The same shape the app carries
// in TBCore/Resources/yarns.json:
//   { version, brands: [{ id, name, yarns: [{ id, name, w?, skein?, sources: [{
//     site, href, accessed, gone?, unlisted?, multipleVersions?, added?, colors: [[name, hex, href?], …] }] }] }] }
// "v1" in the route is this shape: a new shape gets a new route, so old apps
// keep working. (An added optional key, like unlisted, is still v1: older apps
// skip keys they don't know.)

import chroma from 'chroma-js';
import type { Brand, Color } from '#lib/types/yarn-types.js';

/** The header the app sends its key in (APP_YARNS_KEY, a Worker secret). */
export const APP_KEY_HEADER = 'x-app-key';
/** Downloads from one IP address in an hour (304s aren't counted; an install
 * downloads once per app update or yarn change). */
export const APP_YARNS_PER_IP = 30;

export interface AppYarnCatalog {
  version: string;
  brands: {
    id: string;
    name: string;
    yarns: {
      id: string;
      name: string;
      w?: string;
      skein?: { grams: number; yards: number };
      sources: {
        site: string;
        href: string;
        accessed: string;
        gone?: string;
        /** YYYY-MM-DD: the webpage works but no longer lists these colors */
        unlisted?: string;
        /** Hexes of these colors that are in the yarn more than once (the same name, another hex) */
        multipleVersions?: string[];
        /** Hex → YYYY-MM-DD, for colors added apart from the others: when each was */
        added?: Record<string, string>;
        colors: string[][];
      }[];
    }[];
  }[];
}

/** Hex codes normalised the way the web app does it on load */
const appHex = (color: Color) =>
  color.hex ? chroma(color.hex).hex() : '#ffffff';

/** A group's optional keys for colors with multiple versions, by hex */
function versionKeys(colors: Color[]) {
  const versions = colors.filter((c) => c.multipleVersions).map(appHex);
  const added = colors.flatMap((c) => (c.added ? [[appHex(c), c.added]] : []));
  return {
    ...(versions.length && { multipleVersions: versions }),
    ...(added.length && { added: Object.fromEntries(added) }),
  };
}

export function buildAppYarnCatalog(
  brands: Brand[],
  version: string,
): AppYarnCatalog {
  return {
    version,
    brands: brands.map((brand) => ({
      id: brand.id,
      name: brand.name,
      yarns: brand.yarns.map((yarn) => ({
        id: yarn.id,
        name: yarn.name,
        ...(yarn.weightId && { w: yarn.weightId }),
        ...(yarn.skein && { skein: yarn.skein }),
        sources: yarn.colorways.map((colorway) => ({
          site: colorway.source.name,
          href: colorway.source.href,
          accessed: colorway.source.accessed,
          ...(colorway.source.unavailable && {
            gone: colorway.source.unavailable,
          }),
          ...(colorway.source.unlisted && {
            unlisted: colorway.source.unlisted,
          }),
          ...versionKeys(colorway.colors),
          colors: colorway.colors.map((color) => {
            const hex = appHex(color);
            const entry = [color.name ?? '', hex];
            if (color.variant_href) entry.push(color.variant_href);
            return entry;
          }),
        })),
      })),
    })),
  };
}

/** Whether the key sent matches, comparing every character either way. */
export function appKeyMatches(
  sent: string | null,
  expected: string | undefined,
): boolean {
  if (!sent || !expected) return false;
  const a = new TextEncoder().encode(sent);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i] ?? 0) ^ b[i];
  return diff === 0;
}

/** Whether an If-None-Match header names this ETag. */
export function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(',')
    .map((tag) => tag.trim().replace(/^W\//, ''))
    .includes(etag);
}

let built: Promise<{ body: string; etag: string }> | null = null;

/** The catalog as JSON with its ETag, built once per Worker instance. */
export function appYarnCatalogResponse(
  version: string,
): Promise<{ body: string; etag: string }> {
  built ??= (async () => {
    const { brands } = await import('#lib/data/yarns/brands.js');
    const body = JSON.stringify(buildAppYarnCatalog(brands, version));
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(body),
    );
    const hex = Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    return { body, etag: `"${hex.slice(0, 32)}"` };
  })();
  return built;
}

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

import { escapeHtml } from '#lib/utils/string-utils.js';
import {
  Building2Icon,
  MapPinCheckInsideIcon,
  MountainIcon,
  TreePineIcon,
  WavesIcon,
} from '@lucide/svelte';
import type { Component } from 'svelte';
import type {
  GeoNamesSearchResult,
  LocationSuggestion,
} from '#lib/types/location-types.js';

/** A location type's icon, by the first of these words in its name */
const FEATURE_KINDS: { match: string; icon: Component; svg: string }[] = [
  {
    match: 'city',
    icon: Building2Icon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-building-2 size-3"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`,
  },
  {
    match: 'parks',
    icon: TreePineIcon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-tree-pine size-3"><path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/></svg>`,
  },
  {
    match: 'mountain',
    icon: MountainIcon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-mountain size-3"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`,
  },
  {
    match: 'spot',
    icon: MapPinCheckInsideIcon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin-check-inside size-3"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><path d="m9 10 2 2 4-4"/></svg>`,
  },
  {
    match: 'stream',
    icon: WavesIcon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-waves size-3"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>`,
  },
];

/**
 * A location type's plain words (GeoNames' `fclName`, e.g. 'city, village').
 * Projects saved before the type was kept as words have an icon's markup in
 * front of it, which is taken off.
 */
export const formatFeatureName = (fclName: string): string => {
  let _featureName = fclName.replace(/<svg[\s\S]*?<\/svg>/g, '');
  // remove '...'
  if (_featureName.includes('...')) {
    _featureName = _featureName.replace(/\.../g, '');
  }

  // remove spaces
  _featureName = _featureName.trim();

  // remove last ','
  if (_featureName.slice(-1) === ',') {
    _featureName = _featureName.slice(0, -1);
  }

  // split and join
  return _featureName
    .split(',')
    .map((n) => n.trim())
    .join(', ');
};

/** The icon for a location type (its words from `formatFeatureName`), if it has one */
export const featureKind = (featureName: string | undefined) =>
  featureName
    ? FEATURE_KINDS.find((kind) => featureName.includes(kind.match))
    : undefined;

export const formatLocationLabel = (item: GeoNamesSearchResult): string => {
  let labelText = item.name;

  if (
    item.adminName1 !== '' &&
    item?.countryName &&
    item.adminName1 === item.countryName
  ) {
    labelText += `, ${item.adminName1}`;
  } else if (item.adminName1 !== '' && item?.countryName) {
    labelText += `, ${item.adminName1}, ${item.countryName}`;
  }

  return labelText;
};

export const getSuggestions = (
  data: GeoNamesSearchResult[],
): LocationSuggestion[] => {
  return data.map((item) => {
    const labelText = formatLocationLabel(item);

    let icon = '';
    if (item.countryCode)
      icon = `<span class="fflag fflag-${escapeHtml(item.countryCode.toUpperCase())} shrink-0"></span>`;

    const featureName = formatFeatureName(item.fclName ?? '');

    return {
      // adminName: item.adminName1,
      // country: item.countryName,
      id: item.geonameId,
      label: labelText,
      lng: item.lng,
      lat: item.lat,
      // Shown as HTML, so GeoNames' text is escaped
      result: `${icon} ${escapeHtml(labelText)}`,
      fclName: featureName,
      flagIcon: icon,
      population: item.population,
      // name: item.name,
      // value: result
    };
  });
};

export const renderResult = (item: LocationSuggestion): string => {
  return `
    <div class="flex items-center gap-2">
        <div class="">${item.flagIcon}</div>
        <div class="flex-auto">${escapeHtml(item.label ?? '')}</div>
        <div class="text-xs opacity-50 flex items-center gap-2">${featureKind(item.fclName)?.svg ?? ''} ${escapeHtml(item.fclName ?? '')}</div>
      </div>
  `;
};

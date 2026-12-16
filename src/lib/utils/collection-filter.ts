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

// My Library's search, filters and sort, on what's saved here, and an owner's
// gallery pages' (the Gallery's are answered by the server instead).

import type { Color } from '#lib/types/yarn-types.js';
import type { GallerySort } from '#lib/utils/gallery-utils.js';

/** Where it is: on the gallery, not, or posted to Ravelry (projects only) */
export type LibraryStatus = 'all' | 'published' | 'unpublished' | 'ravelry';

export const LIBRARY_STATUSES = [
  { value: 'all', label: 'All' },
  {
    value: 'published',
    label: 'Published',
    details: 'On the gallery',
  },
  {
    value: 'unpublished',
    label: 'Unpublished',
    details: 'Not on the gallery',
  },
  {
    value: 'ravelry',
    label: 'On Ravelry',
    details: 'Posted to Ravelry',
  },
] as const satisfies readonly {
  value: LibraryStatus;
  label: string;
  details?: string;
}[];

/**
 * My Library's Show choices: what's published or not (`gallery`, accounts
 * with gallery pages) and posted to Ravelry (`ravelry`, projects only); none
 * when neither applies
 */
export function libraryStatuses({
  gallery = false,
  ravelry = false,
}: {
  gallery?: boolean;
  ravelry?: boolean;
}) {
  if (!gallery && !ravelry) return undefined;
  return LIBRARY_STATUSES.filter(
    ({ value }) => value === 'all' || (value === 'ravelry' ? ravelry : gallery),
  );
}

export type LibrarySort = 'recent' | 'name';

export const LIBRARY_SORTS = [
  {
    value: 'recent',
    label: 'Recent',
    details: 'Last changed or published first',
  },
  { value: 'name', label: 'Name', details: 'A to Z' },
] as const satisfies readonly {
  value: LibrarySort;
  label: string;
  details?: string;
}[];

/** Starred's sorts: starred gallery pages, not saved things */
export type StarredSort = 'starred' | 'newest' | 'views';

export const STARRED_SORTS = [
  {
    value: 'starred',
    label: 'Recently starred',
    details: 'Last starred first',
  },
  { value: 'newest', label: 'Newest published' },
  { value: 'views', label: 'Most viewed' },
] as const satisfies readonly {
  value: StarredSort;
  label: string;
  details?: string;
}[];

/** A toolbar's sort menu, for either set of sorts (see CollectionToolbar) */
export type SortMenu = {
  sortOptions: readonly { value: string; label: string; details?: string }[];
  sort: string;
  onsort: (sort: string) => void;
  reversed: boolean;
  onreverse: (reversed: boolean) => void;
};

/**
 * What a Starred list is filtered and sorted by: My Library's filters (in its
 * dialogs), or the Gallery's (see `galleryStarredFilters`)
 */
export type StarredFilters = {
  search: string;
  brandId: string;
  yarnId: string;
  onlyThisYarn: boolean;
  /** A pattern's gallery tag slug (projects) */
  patternType: string;
  starredSort: StarredSort;
  starredReversed: boolean;
  clear(): void;
};

/** Starred's sort menu (the Gallery's Starred, and the dialogs' Starred) */
export function starredSortMenu(filters: {
  starredSort: StarredSort;
  starredReversed: boolean;
}): SortMenu {
  return {
    sortOptions: STARRED_SORTS,
    sort: filters.starredSort,
    onsort: (sort) => (filters.starredSort = sort as StarredSort),
    reversed: filters.starredReversed,
    onreverse: (reversed) => (filters.starredReversed = reversed),
  };
}

/** My Library's sort menu: Mine's sorts, or (its dialogs) Starred's */
export function librarySortMenu(
  filters: {
    sort: LibrarySort;
    reversed: boolean;
    starredSort: StarredSort;
    starredReversed: boolean;
  },
  starred: boolean,
): SortMenu {
  return starred
    ? starredSortMenu(filters)
    : {
        sortOptions: LIBRARY_SORTS,
        sort: filters.sort,
        onsort: (sort) => (filters.sort = sort as LibrarySort),
        reversed: filters.reversed,
        onreverse: (reversed) => (filters.reversed = reversed),
      };
}

/**
 * Starred pages sorted as chosen: by when each was starred, published, or
 * by views, the most first; reversed flips any. Equal ones keep their order.
 */
export function sortStarred<T>(
  items: readonly T[],
  sort: StarredSort,
  reversed: boolean,
  {
    starredAt,
    publishedAt,
    views,
  }: {
    starredAt: (item: T) => number;
    publishedAt: (item: T) => number;
    views: (item: T) => number;
  },
): T[] {
  const key =
    sort === 'starred' ? starredAt : sort === 'newest' ? publishedAt : views;
  const direction = reversed ? -1 : 1;
  return [...items].sort((a, b) => direction * (key(b) - key(a)));
}

/** Lists longer than this get search, filters and sort: any of two or more */
export const FILTERS_FROM = 1;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Whether every word searched for is in one of these texts */
export function matchesSearch(
  search: string,
  texts: readonly (string | null | undefined)[],
): boolean {
  const words = normalize(search).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = normalize(texts.filter(Boolean).join(' '));
  return words.every((word) => haystack.includes(word));
}

/** The pattern a project link shows (its preview's ID in the hash), if any */
export function patternIdOf(
  href: string | null | undefined,
  previewIds: readonly string[],
): string | null {
  if (!href) return null;
  const hash = href.includes('#') ? href.slice(href.indexOf('#') + 1) : '';
  if (!hash) return null;
  const keys = new Set(hash.split('&').map((part) => part.split('=')[0]));
  return previewIds.find((id) => keys.has(id)) ?? null;
}

/**
 * Whether a palette's colors are of this brand (and yarn, when given): some of
 * them, or with `only`, all of them. No brand or yarn chosen matches all; no
 * colors (none could be read) matches no brand or yarn, even with `only`.
 */
export function matchesYarn(
  colors: readonly Color[],
  { brandId, yarnId, only }: { brandId: string; yarnId: string; only: boolean },
): boolean {
  if (!brandId && !yarnId) return true;
  const isThis = (color: Color) =>
    (!brandId || color.brandId === brandId) &&
    (!yarnId || color.yarnId === yarnId);
  return only ? colors.length > 0 && colors.every(isThis) : colors.some(isThis);
}

/** Whether something with this gallery and Ravelry state shows for the status chosen */
export function matchesStatus(
  status: LibraryStatus,
  { published, ravelry }: { published: boolean; ravelry: boolean },
): boolean {
  switch (status) {
    case 'all':
      return true;
    case 'published':
      return published;
    case 'unpublished':
      return !published;
    case 'ravelry':
      return ravelry;
  }
}

/**
 * Sorted as chosen: by recent (newest first, as `time` says) or by name (A to
 * Z); reversed flips either. Equal ones keep their order.
 */
export function sortLibrary<T>(
  items: readonly T[],
  sort: LibrarySort,
  reversed: boolean,
  { time, name }: { time: (item: T) => number; name: (item: T) => string },
): T[] {
  const direction = reversed ? -1 : 1;
  const collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
  });
  return [...items].sort((a, b) =>
    sort === 'name'
      ? direction * collator.compare(name(a), name(b))
      : direction * (time(b) - time(a)),
  );
}

/**
 * Gallery pages in a gallery sort: Popular as `popularIds` has them (any it
 * leaves out, and all while it's not known, newest first after), or by date,
 * newest (`DESC`) or oldest (`ASC`) first. Most Used, offered only in the
 * palette gallery, reads as Popular here.
 */
export function sortGalleryPages<
  T extends { databaseId: number; date: string },
>(
  items: readonly T[],
  sort: GallerySort,
  popularIds: readonly number[] | null,
): T[] {
  const time = (item: T) => Date.parse(item.date) || 0;
  const byDate = [...items].sort((a, b) =>
    sort === 'ASC' ? time(a) - time(b) : time(b) - time(a),
  );
  if ((sort !== 'POPULAR' && sort !== 'MOST_USED') || !popularIds)
    return byDate;
  const rank = new Map(popularIds.map((id, i) => [id, i]));
  const last = popularIds.length;
  // Stable, so those it leaves out stay newest first
  return byDate.sort(
    (a, b) =>
      (rank.get(a.databaseId) ?? last) - (rank.get(b.databaseId) ?? last),
  );
}

import { colorwayTitle } from '#lib/utils/colorway-name.js';
import type { Color } from '#lib/types/yarn-types.js';
import { copyToClipboard } from '#lib/utils/clipboard-utils.js';
import { getSortedPalette, getTextColor } from '#lib/utils/color-utils.js';
import { ClipboardCheckIcon } from '@lucide/svelte';
import chroma from 'chroma-js';

/** A key that tells colorways apart, even ones that share a hex code */
export const colorwayKey = (colorway: Color) =>
  `${colorway.hex ?? ''}${colorway.name ?? ''}${colorway.shade ?? ''}${colorway.brandName ?? ''}${colorway.yarnName ?? ''}`;

/** For choosing colorways from a list: which are chosen, and choosing one */
export type ColorwaySelection = {
  isSelected: (colorway: Color) => boolean;
  ontoggle: (colorway: Color) => void;
  /** Each card or row is a checkbox (Select mode, named by its colorway)
   * rather than a toggle button (choosing a color) */
  checkbox?: boolean;
  /** A pick's number, from 1, when the order picked matters (the finder's
   * Select mode); it shows beside the check and is part of the name */
  pickNumber?: (colorway: Color) => number | undefined;
  /** Shift-click picks or unpicks the run from the one clicked before (on
   * for checkboxes unless false; toggle buttons opt in where several can be chosen) */
  range?: boolean;
};

/** Whether Shift-click works on a run in this selection */
export const rangeOn = (selection: ColorwaySelection) =>
  selection.range ?? !!selection.checkbox;

/**
 * Shift-click in a list of checkboxes: every colorway from the anchor (the one
 * clicked before) to the one clicked now, either way round, takes the anchor's
 * state (checked or not), as in a mail app. Returns the ones that need a
 * toggle, in list order, and whether they get checked; null when the anchor
 * isn't in the list (filtered away), so the click is an ordinary one.
 */
export function rangeToggles<T extends Color>(
  colorways: readonly T[],
  anchorKey: string,
  clicked: T,
  isSelected: (colorway: T) => boolean,
): { toggle: T[]; select: boolean } | null {
  const from = colorways.findIndex((c) => colorwayKey(c) === anchorKey);
  const to = colorways.findIndex(
    (c) => colorwayKey(c) === colorwayKey(clicked),
  );
  if (from < 0 || to < 0 || from === to) return null;
  const select = isSelected(colorways[from]);
  const [start, end] = from < to ? [from, to] : [to, from];
  return {
    toggle: colorways
      .slice(start, end + 1)
      .filter((c) => isSelected(c) !== select),
    select,
  };
}

/** A checkbox card's name: "Teal, Malabrigo Rios", and ", picked 2" when it's the second pick */
export const checkboxLabel = (colorway: Color, pickNumber?: number) =>
  `${colorwayTitle(colorway) || colorway.hex}, ${colorway.brandName ?? ''} ${colorway.yarnName ?? ''}`.trim() +
  (pickNumber ? `, picked ${pickNumber}` : '');

/** A selectable card's button attributes: a checkbox's role and state, or a toggle button's */
export const selectionAttrs = (
  selection: ColorwaySelection,
  colorway: Color,
  selected: boolean,
) =>
  selection.checkbox
    ? {
        role: 'checkbox',
        'aria-checked': selected,
        'aria-label': checkboxLabel(
          colorway,
          selected ? selection.pickNumber?.(colorway) : undefined,
        ),
      }
    : { 'aria-pressed': selected };

/** How closely a colorway matches the searched color, as a whole percent,
 * or undefined when there's no color search */
export const matchPercent = (colorway: { delta?: number }) =>
  colorway.delta === undefined
    ? undefined
    : Math.max(0, Math.floor(100 - colorway.delta));

/** Copy a colorway's name or hex code, with the usual confirmation toast */
export const copyColorwayText = (text: string) =>
  copyToClipboard(text, {
    message: `<div class="flex flex-col"><span class="font-bold">${text}</span><span class="text-xs">Copied to clipboard</span></div>`,
    icon: ClipboardCheckIcon,
  });

/** A colorway's round swatch (48px), a little bigger than the ⋮ button
 * beside it */
export const swatchClass =
  'size-12 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]';

/** Black or white, for an icon or text right on a swatch or a card filled
 * with its color: the app's one rule for that (getTextColor), or black
 * without a valid color */
export const iconColorOn = (hex: string | undefined): 'black' | 'white' =>
  hex ? getTextColor(hex) : 'black';

/** The site a link goes to, for naming it ("hobbii.com"), or undefined
 * when the link isn't a web address */
export const linkSite = (href: string): string | undefined => {
  try {
    return new URL(href).hostname.replace(/^www\./, '') || undefined;
  } catch {
    return undefined;
  }
};

/** Where a colorway can be viewed, and the site that is, or null when its
 * page is gone or it has no link of its own. */
export const colorwayLink = (
  colorway: Color,
): { href: string; site?: string } | null => {
  if (colorway.unavailable) return null;
  if (colorway.variant_href)
    return {
      href: colorway.variant_href,
      // Often a shop rather than the maker, so name the site itself
      site: linkSite(colorway.variant_href),
    };
  return null;
};

/** The ways the finder can order colorways. Labels don't name a direction,
 * since any but Best match can be reversed: unreversed, Lightness runs light
 * to dark and Name A to Z. */
export const COLORWAY_SORTS = [
  {
    value: 'best-match',
    label: 'Best match',
    details: 'Closest to your color',
    needsColor: true,
  },
  { value: 'by-yarn', label: 'Yarn', details: 'By brand, then yarn' },
  { value: 'rainbow', label: 'Hue', details: 'Rainbow order, grays last' },
  { value: 'light-to-dark', label: 'Lightness', details: 'Light to dark' },
  { value: 'name', label: 'Name', details: 'A to Z' },
] as const satisfies readonly {
  value: string;
  label: string;
  details: string;
  needsColor?: boolean;
}[];

/** Whether a sort can be reversed: Best match reversed is worst match first */
export const canReverse = (sort: ColorwaySort) => sort !== 'best-match';

export type ColorwaySort = (typeof COLORWAY_SORTS)[number]['value'];

export const isColorwaySort = (value: unknown): value is ColorwaySort =>
  COLORWAY_SORTS.some((sort) => sort.value === value);

/** The sorts to offer: Best match only during a color search */
export const colorwaySortOptions = (hasColor: boolean) =>
  COLORWAY_SORTS.filter((sort) => hasColor || !('needsColor' in sort));

/** The sort to use when none is chosen: best match during a color search,
 * otherwise by color */
export const defaultColorwaySort = (hasColor: boolean): ColorwaySort =>
  hasColor ? 'best-match' : 'rainbow';

/** How far (deltaE) a colorway can be from the searched color and still count
 * as a match, i.e. at least 70% match */
export const CLOSE_MATCH_DELTA = 30;
/** A rare color still gets this many of its nearest colorways */
export const MIN_CLOSE_MATCHES = 48;

/** Every colorway, in the same order, with its `delta` (distance) from a
 * color; none when the color isn't valid */
export const withDeltas = <T extends Color>(
  colorways: T[],
  hex: string,
): (T & { delta: number })[] => {
  if (!chroma.valid(hex)) return [];
  return colorways.map((colorway) => ({
    ...colorway,
    delta: chroma.deltaE(hex, colorway.hex ?? '#ffffff'),
  }));
};

/**
 * The colorways close to a color, each with its `delta` (distance) from it,
 * closest first: every one within CLOSE_MATCH_DELTA, or at least the
 * MIN_CLOSE_MATCHES nearest. A set that doesn't change with how many are
 * shown, so any sort orders all of it.
 */
export const closeMatches = <T extends Color>(
  colorways: T[],
  hex: string,
): (T & { delta: number })[] => {
  if (!chroma.valid(hex)) return [];
  const ranked = withDeltas(colorways, hex).sort((a, b) => a.delta - b.delta);
  const close = ranked.findIndex(
    (colorway) => colorway.delta > CLOSE_MATCH_DELTA,
  );
  const count =
    close === -1 ? ranked.length : Math.max(close, MIN_CLOSE_MATCHES);
  return ranked.slice(0, count);
};

/** Colorways in a sort, as a new list, reversed if asked (and the sort can
 * be). 'by-yarn' keeps the catalog's order (brand, then yarn); 'best-match' is
 * closest first, catalog order on ties. */
export const sortColorways = <T extends Color & { delta?: number }>(
  colorways: T[],
  sort: ColorwaySort,
  reversed = false,
): T[] => {
  const sorted = sortColorwaysForward(colorways, sort);
  return reversed && canReverse(sort) ? sorted.reverse() : sorted;
};

const sortColorwaysForward = <T extends Color & { delta?: number }>(
  colorways: T[],
  sort: ColorwaySort,
): T[] => {
  switch (sort) {
    case 'by-yarn':
      return [...colorways];
    case 'best-match':
      return [...colorways].sort(
        (a, b) => (a.delta ?? Infinity) - (b.delta ?? Infinity),
      );
    default:
      // The palette sorts copy each color, so match deltas come along
      return getSortedPalette({
        palette: [...colorways],
        sortColors: sort,
      }) as T[];
  }
};

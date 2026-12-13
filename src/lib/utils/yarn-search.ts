import { ALL_YARN_WEIGHTS } from '#lib/constants/color-constants.js';
import type { Brand } from '#lib/types/yarn-types.js';
import { pluralize } from '#lib/utils/string-utils.js';

/**
 * The yarn picker's list: each brand, then its yarns. Picking a brand picks
 * all of its yarns.
 */
export type YarnOption = {
  kind: 'brand' | 'yarn';
  /** `brand:{brandId}` or `yarn:{brandId}-{yarnId}` */
  value: string;
  brandId: string;
  brandName: string;
  /** Counted within the yarn weight filter */
  brandYarns: number;
  brandColorways: number;
  yarnId?: string;
  yarnName?: string;
  weightName?: string;
  colorways: number;
  /** Every colorway's link is gone */
  unavailable: boolean;
  /** How many of its colorways' links are gone (0 for a brand) */
  unavailableColorways: number;
  /** How many of its colorways are unlisted: no longer on their (working) webpage */
  unlistedColorways: number;
};

export const brandValue = (brandId: string) => `brand:${brandId}`;
export const yarnValue = (brandId: string, yarnId: string) =>
  `yarn:${brandId}-${yarnId}`;

const weightName = (id?: string) =>
  id ? ALL_YARN_WEIGHTS.find((weight) => weight.id === id)?.name : undefined;

const countColorways = (yarn: Brand['yarns'][number]) =>
  yarn.colorways.reduce((sum, colorway) => sum + colorway.colors.length, 0);

const countUnavailable = (yarn: Brand['yarns'][number]) =>
  yarn.colorways.reduce(
    (sum, colorway) =>
      sum + (colorway.source?.unavailable ? colorway.colors.length : 0),
    0,
  );

const countUnlisted = (yarn: Brand['yarns'][number]) =>
  yarn.colorways.reduce(
    (sum, colorway) =>
      sum +
      (colorway.source?.unlisted && !colorway.source?.unavailable
        ? colorway.colors.length
        : 0),
    0,
  );

/** Every brand with yarns of the weight (any weight without one) */
export function buildYarnOptions(
  brands: Brand[],
  weightId?: string | null,
): YarnOption[] {
  return brands.flatMap((brand) => {
    const yarns = brand.yarns.filter(
      (yarn) => !weightId || yarn.weightId === weightId,
    );
    if (!yarns.length) return [];
    const brandColorways = yarns.reduce(
      (sum, yarn) => sum + countColorways(yarn),
      0,
    );
    const common = {
      brandId: brand.id,
      brandName: brand.name,
      brandYarns: yarns.length,
      brandColorways,
    };
    return [
      {
        ...common,
        kind: 'brand' as const,
        value: brandValue(brand.id),
        colorways: brandColorways,
        unavailable: false,
        unavailableColorways: 0,
        unlistedColorways: 0,
      },
      ...yarns.map((yarn) => ({
        ...common,
        kind: 'yarn' as const,
        value: yarnValue(brand.id, yarn.id),
        yarnId: yarn.id,
        yarnName: yarn.name,
        weightName: weightName(yarn.weightId),
        colorways: countColorways(yarn),
        unavailable: yarn.colorways.every(
          (colorway) => colorway.source?.unavailable,
        ),
        unavailableColorways: countUnavailable(yarn),
        unlistedColorways: countUnlisted(yarn),
      })),
    ];
  });
}

/** For a yarn with some (not all) colorways' links gone or unlisted (no
 * longer on their webpage): "20 colorways with unavailable links · 4 unlisted
 * colorways"; otherwise undefined */
export function unavailableColorwaysNote(option: YarnOption) {
  if (option.unavailable) return undefined;
  const gone = option.unavailableColorways;
  const unlisted = option.unlistedColorways ?? 0;
  const notes = [
    gone === 1
      ? '1 colorway with an unavailable link'
      : gone
        ? `${gone} colorways with unavailable links`
        : '',
    unlisted === 1
      ? '1 unlisted colorway'
      : unlisted
        ? `${unlisted} unlisted colorways`
        : '',
  ].filter(Boolean);
  return notes.length ? notes.join(' · ') : undefined;
}

/** The help topic for a yarn's note: Link Unavailable unless its only note is
 * unlisted colorways */
export const colorwaysNoteTopic = (option: YarnOption) =>
  !option.unavailableColorways && option.unlistedColorways
    ? ('unlisted' as const)
    : ('link-unavailable' as const);

/** How an option reads in the field once picked */
export function optionLabel(option: YarnOption) {
  if (option.kind === 'brand')
    return `${option.brandName} (${option.brandYarns} ${pluralize('yarn', option.brandYarns)})`;
  return `${option.brandName} - ${option.yarnName}${
    option.weightName ? ` (${option.weightName})` : ''
  }`;
}

/**
 * The words to look for. Anything in parentheses is left out, and a field's
 * own "Brand - Yarn" (or "Brand, Yarn") looks for either part.
 */
export function searchTerms(text: string): string[] {
  return text
    .split('(')[0]
    .split(/[-,]/)
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean);
}

function yarnMatches(option: YarnOption, terms: string[]) {
  return terms.some(
    (term) =>
      option.brandName.toLowerCase().includes(term) ||
      !!option.yarnName?.toLowerCase().includes(term),
  );
}

/**
 * Yarns whose brand or name has any of the words, each under its brand. With
 * no words, everything.
 */
export function filterYarnOptions(
  options: YarnOption[],
  text: string,
): YarnOption[] {
  const terms = searchTerms(text);
  if (!terms.length) return options;
  const shown = new Set(
    options
      .filter((option) => option.kind === 'yarn' && yarnMatches(option, terms))
      .map((option) => option.brandId),
  );
  return options.filter(
    (option) =>
      shown.has(option.brandId) &&
      (option.kind === 'brand' || yarnMatches(option, terms)),
  );
}

/** Text split into the parts that match the words, to show them in bold */
export function highlightParts(
  text: string,
  terms: string[],
): { text: string; match: boolean }[] {
  if (!terms.length) return [{ text, match: false }];
  const escaped = terms.map((term) =>
    term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );
  const pattern = new RegExp(`(${escaped.join('|')})`, 'gi');
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      match: terms.includes(part.toLowerCase()),
    }));
}

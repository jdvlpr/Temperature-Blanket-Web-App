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

// How much of a colorway is in My Stash (the amount fields on a stash entry, see
// migrations/0020_stash_amounts.sql): an amount in skeins or a weight, as the
// person typed it, plus an optional skein size for amounts in skeins or lengths. Pure
// functions for the totals and the words; the dialog is in
// $lib/components/modals/StashAmount.svelte.

import type {
  StashAmountUnit,
  StashSkeinLengthUnit,
  StashSkeinWeightUnit,
} from '#lib/sync/protocol.js';
import type { Unit } from '#lib/types/weather-types.js';

export const GRAMS_PER_OUNCE = 28.3495;
export const METERS_PER_YARD = 0.9144;

/** One skein or ball as sold: its weight in grams and its length in yards */
export type Skein = { grams: number; yards: number };

/** The amount fields of a stash entry; any may be missing or null (not entered) */
export type StashAmountFields = {
  amount?: number | null;
  amountUnit?: StashAmountUnit | null;
  skeinGrams?: number | null;
  skeinYards?: number | null;
  /** The units the skein size was typed in; null: the units preference */
  skeinWeightUnit?: StashSkeinWeightUnit | null;
  skeinLengthUnit?: StashSkeinLengthUnit | null;
};

/** The amount with its unit, or null when either is missing */
const entered = (entry: StashAmountFields) =>
  typeof entry.amount === 'number' && entry.amountUnit
    ? { amount: entry.amount, unit: entry.amountUnit }
    : null;

/**
 * The skein size an amount in skeins uses: the colorway's own, else the
 * catalog's default for the yarn, else null. Each part falls back on its own,
 * so a colorway that only sets the weight still takes the yarn's length.
 */
export function skeinSizeFor(
  entry: StashAmountFields,
  yarn?: { skein?: Skein } | null,
): { grams: number | null; yards: number | null } {
  return {
    grams: entry.skeinGrams ?? yarn?.skein?.grams ?? null,
    yards: entry.skeinYards ?? yarn?.skein?.yards ?? null,
  };
}

/**
 * Grams of the colorway in My Stash: skeins times the skein's weight (its own,
 * else the yarn's default), a weight in grams as it is, ounces converted, a
 * length (m, yd) taken to yards and scaled by the skein's grams per yard. Null
 * when there's no amount, or skeins with no known skein weight, or a length
 * with no known skein weight and length.
 */
export function gramsInStash(
  entry: StashAmountFields,
  yarn?: { skein?: Skein } | null,
): number | null {
  const given = entered(entry);
  if (!given) return null;
  if (given.unit === 'g') return given.amount;
  if (given.unit === 'oz') return given.amount * GRAMS_PER_OUNCE;
  const size = skeinSizeFor(entry, yarn);
  if (given.unit === 'skeins')
    return size.grams === null ? null : given.amount * size.grams;
  // A length: yards, then the skein's grams per yard
  if (size.grams === null || size.yards === null || size.yards <= 0)
    return null;
  const yards =
    given.unit === 'm' ? given.amount / METERS_PER_YARD : given.amount;
  return yards * (size.grams / size.yards);
}

/**
 * Whether the grams in My Stash rest on the catalog's default skein size: the
 * amount is in skeins, m or yd, and a part of the colorway's own skein size
 * that the total uses (weight for skeins, weight and length for m and yd) is
 * empty and filled in by the yarn's default. False when the total is unknown.
 */
export function usesDefaultSkein(
  entry: StashAmountFields,
  yarn?: { skein?: Skein } | null,
): boolean {
  const unit = entered(entry)?.unit;
  if (!unit || unit === 'g' || unit === 'oz') return false;
  if (gramsInStash(entry, yarn) === null) return false;
  const skein = yarn?.skein;
  if (!skein) return false;
  const weight = (entry.skeinGrams ?? null) === null;
  const length = (entry.skeinYards ?? null) === null;
  return unit === 'skeins' ? weight : weight || length;
}

/** A number as people say it: no trailing zeros, at most `digits` decimals, thousands apart */
export function plainNumber(value: number, digits = 1): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

/** A weight in grams as the units say: "150 g" or "5.3 oz" */
export function formatWeight(grams: number, units: Unit): string {
  return units === 'imperial'
    ? `${plainNumber(grams / GRAMS_PER_OUNCE)} oz`
    : `${plainNumber(grams)} g`;
}

/** A length in yards as the units say: "364 yd" or "333 m" */
export function formatLength(yards: number, units: Unit): string {
  return units === 'imperial'
    ? `${plainNumber(yards, 0)} yd`
    : `${plainNumber(yards * METERS_PER_YARD, 0)} m`;
}

/** The weight unit the units preference uses */
export const weightUnitFor = (units: Unit): 'g' | 'oz' =>
  units === 'imperial' ? 'oz' : 'g';

/** The length unit the units preference uses */
export const lengthUnitFor = (units: Unit): StashSkeinLengthUnit =>
  units === 'imperial' ? 'yd' : 'm';

/** A length in a length unit, in yards */
export const yardsFrom = (value: number, unit: StashSkeinLengthUnit): number =>
  unit === 'm' ? value / METERS_PER_YARD : value;

/** Yards in a length unit */
export const yardsTo = (yards: number, unit: StashSkeinLengthUnit): number =>
  unit === 'm' ? yards * METERS_PER_YARD : yards;

/**
 * The units a colorway's skein size is shown in: the ones it was typed in,
 * else the units preference's.
 */
export const skeinUnitsFor = (entry: StashAmountFields, units: Unit) => ({
  weight: entry.skeinWeightUnit ?? weightUnitFor(units),
  length: entry.skeinLengthUnit ?? lengthUnitFor(units),
});

/** An amount in a weight unit, in grams */
export const gramsFrom = (value: number, unit: 'g' | 'oz'): number =>
  unit === 'oz' ? value * GRAMS_PER_OUNCE : value;

/** Grams in a weight unit */
export const gramsTo = (grams: number, unit: 'g' | 'oz'): number =>
  unit === 'oz' ? grams / GRAMS_PER_OUNCE : grams;

/**
 * What the colorway shows on its card, exactly as typed: "2 skeins", "1 skein",
 * "8 oz", "150 g", "320 m" or "350 yd". Null when no amount is entered.
 */
export function formatAmount(entry: StashAmountFields): string | null {
  const given = entered(entry);
  if (!given) return null;
  if (given.unit === 'skeins')
    return `${plainNumber(given.amount, 2)} ${given.amount === 1 ? 'skein' : 'skeins'}`;
  return `${plainNumber(given.amount, 1)} ${given.unit}`;
}

/**
 * The "in My Stash" figure of Yarn Needed: the amount as typed, then the
 * weight in the units preference in parentheses when the typed unit isn't that
 * weight unit ("8 oz (227 g)", "2 skeins (200 g)", "200 g (7.1 oz)", "200 g"
 * with metric units). `grams` is what gramsInStash worked out; without it
 * (skeins with no size) the typed amount stands alone.
 */
export function formatInStash(
  entry: StashAmountFields,
  grams: number | null,
  units: Unit,
): string | null {
  const typed = formatAmount(entry);
  if (typed === null) return grams === null ? null : formatWeight(grams, units);
  const unit = weightUnitFor(units);
  if (grams === null || entry.amountUnit === unit) return typed;
  // Nearest whole gram, or a tenth of an ounce: a figure of what's held, not a need
  const converted = `${plainNumber(gramsTo(grams, unit), unit === 'oz' ? 1 : 0)} ${unit}`;
  return `${typed} (${converted})`;
}

/**
 * A skein's size as the units say: "198 g · 333 m" or "7 oz · 364 yd". `shown`
 * says it in a colorway's remembered units instead ("100 g · 192 m" for a size
 * typed in grams and meters, whatever the units preference).
 */
export function formatSkein(
  skein: Skein,
  units: Unit,
  shown?: { weight: StashSkeinWeightUnit; length: StashSkeinLengthUnit },
): string {
  if (!shown)
    return `${formatWeight(skein.grams, units)} · ${formatLength(skein.yards, units)}`;
  return `${plainNumber(gramsTo(skein.grams, shown.weight))} ${shown.weight} · ${plainNumber(yardsTo(skein.yards, shown.length), 0)} ${shown.length}`;
}

/**
 * What a batch dialog (Set Amount, Set Skein Size) says about the colorways
 * picked: how many have a value already (an amount, or a skein size of their
 * own), and the values they all share, to start the fields with. A field starts empty
 * unless every one has the same value.
 */
export function batchAmountSummary(
  entries: StashAmountFields[],
  kind: 'amount' | 'skein',
) {
  const value = (entry: StashAmountFields) => ({
    amount: entry.amount ?? null,
    amountUnit: entry.amountUnit ?? null,
    skeinGrams: entry.skeinGrams ?? null,
    skeinYards: entry.skeinYards ?? null,
    skeinWeightUnit: entry.skeinWeightUnit ?? null,
    skeinLengthUnit: entry.skeinLengthUnit ?? null,
  });
  const all = entries.map(value);
  const first = all[0];
  const same = <K extends keyof typeof first>(...keys: K[]) =>
    !!first && all.every((e) => keys.every((k) => e[k] === first[k]));
  const sameAmount = same('amount', 'amountUnit');
  return {
    count: entries.length,
    have: all.filter((e) =>
      kind === 'amount'
        ? entered(e) !== null
        : e.skeinGrams !== null || e.skeinYards !== null,
    ).length,
    shared: {
      amount: sameAmount ? first.amount : null,
      amountUnit: sameAmount ? first.amountUnit : null,
      skeinGrams: same('skeinGrams') ? first.skeinGrams : null,
      skeinYards: same('skeinYards') ? first.skeinYards : null,
      skeinWeightUnit: same('skeinWeightUnit') ? first.skeinWeightUnit : null,
      skeinLengthUnit: same('skeinLengthUnit') ? first.skeinLengthUnit : null,
    },
  };
}

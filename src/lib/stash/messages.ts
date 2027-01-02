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

// What My Stash says after a change (a toast, with Undo). Plain functions of
// the store's counts, so the wording is tested without the page. The text is
// shown as HTML by the toast, so any colorway name in it is escaped.

import { colorwayTitle } from '#lib/utils/colorway-name.js';
import { escapeHtml } from '#lib/utils/string-utils.js';

/** Said when a change comes just as someone signs in, before it's known whose My Stash it is */
export const STASH_NOT_READY_MESSAGE =
  'My Stash is still loading. Try again in a moment.';

/** The counts of a store result (`StashDone`), as far as the wording needs */
export type StashCounts = {
  added: number;
  removed: number;
  alreadyThere: number;
  notCatalog: number;
  refusedForLimit: number;
};

/** One colorway added: "Added Teal to My Stash" */
export function messageForAddOne(
  { added, alreadyThere, notCatalog }: StashCounts,
  label: string,
): string | null {
  const name = escapeHtml(label);
  if (added) return `Added ${name} to My Stash`;
  if (alreadyThere) return `${name} is already in My Stash`;
  if (notCatalog)
    return `${name} isn’t catalog yarn, so it can’t go in My Stash`;
  return null;
}

/** One colorway removed: "Removed Teal from My Stash" */
export function messageForRemoveOne(
  { removed }: StashCounts,
  label: string,
): string | null {
  const name = escapeHtml(label);
  return removed
    ? `Removed ${name} from My Stash`
    : `${name} isn’t in My Stash`;
}

/** An amount saved for one colorway: "Saved amount for Teal"; "Cleared amount for Teal" when removed */
export function messageForAmount(label: string, cleared: boolean): string {
  return `${cleared ? 'Cleared' : 'Saved'} amount for ${escapeHtml(label)}`;
}

/** A person's skein size for a yarn saved: "Skein size set for Brand - Yarn"; "Skein size reset for …" when it goes back to the default */
export function messageForYarnSkein(yarnName: string, reset: boolean): string {
  return `Skein size ${reset ? 'reset' : 'set'} for ${escapeHtml(yarnName)}`;
}

/** An amount saved together with the skein size for the yarn: "Saved amount for Rose. Skein size set for Brand - Yarn"; just the yarn's part when there is no amount message */
export function messageWithYarnSkein(
  first: string | null,
  yarnName: string,
): string {
  const yarn = messageForYarnSkein(yarnName, false);
  return first ? `${first}. ${yarn}` : yarn;
}

/**
 * Colorways just added, saved with their amount in the dialog that followed,
 * as one: "Added 2 skeins of Teal to My Stash", "Added 3 to My Stash, 2
 * skeins each", then ". Skein size set for Brand - Yarn" when the yarn's size
 * was set too. No amount: just the add.
 */
export function messageForAddedWithAmount({
  count,
  label,
  amount,
  yarnName,
}: {
  count: number;
  /** The colorway's name, when one */
  label?: string;
  /** As formatAmount says it ("2 skeins") */
  amount: string | null;
  /** The yarn whose skein size was set with it */
  yarnName?: string;
}): string {
  const added =
    count === 1 && label
      ? `Added ${amount ? `${amount} of ` : ''}${escapeHtml(label)} to My Stash`
      : `Added ${count.toLocaleString()} to My Stash`;
  const each =
    amount && !(count === 1 && label)
      ? `, ${amount}${count === 1 ? '' : ' each'}`
      : '';
  const yarn = yarnName ? `. ${messageForYarnSkein(yarnName, false)}` : '';
  return `${added}${each}${yarn}`;
}

/** An amount or a skein size set for several colorways: "Set amount for 5 colorways"; "Cleared amount for 5 colorways" when an empty amount removed them */
export function messageForBatchAmount(
  kind: 'amount' | 'skein',
  count: number,
  cleared = false,
): string {
  return `${cleared && kind === 'amount' ? 'Cleared' : 'Set'} ${kind === 'amount' ? 'amount' : 'skein size'} for ${count.toLocaleString()} ${count === 1 ? 'colorway' : 'colorways'}`;
}

/**
 * Add All to My Stash: "Added 8, but 2 aren't catalog yarn". Parts that are zero
 * are left out. Nothing to say (everything refused for the limit, which has its
 * own message) is null.
 */
export function messageForAddAll({
  added,
  alreadyThere,
  notCatalog,
}: StashCounts): string | null {
  if (!added && alreadyThere && !notCatalog)
    return alreadyThere === 1
      ? 'That colorway is already in My Stash'
      : `All ${alreadyThere.toLocaleString()} colorways are already in My Stash`;
  const rest = [
    alreadyThere
      ? `${alreadyThere.toLocaleString()} ${alreadyThere === 1 ? 'was' : 'were'} already in My Stash`
      : '',
    notCatalog
      ? `${notCatalog.toLocaleString()} ${notCatalog === 1 ? 'isn’t' : 'aren’t'} catalog yarn`
      : '',
  ]
    .filter(Boolean)
    .join(' and ');
  if (!added) return rest ? `Nothing added: ${rest}` : null;
  return `Added ${added.toLocaleString()}${rest ? `, but ${rest}` : ''}`;
}

/** Remove from My Stash for several picks: "Removed 2" */
export function messageForRemoveAll({ removed }: StashCounts): string {
  return removed
    ? `Removed ${removed.toLocaleString()}`
    : 'None of those are in My Stash';
}

/** Add Yarn's Done (its checks are My Stash): "Added 5, removed 1", only the parts that aren't zero */
export function messageForApply({
  added,
  removed,
}: StashCounts): string | null {
  const parts = [
    added ? `Added ${added.toLocaleString()}` : '',
    removed
      ? `${added ? 'removed' : 'Removed'} ${removed.toLocaleString()}`
      : '',
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

/** What Add Yarn's bar says while choosing: "3 to add, 1 to remove" */
export function selectSummary(adding: number, removing: number): string {
  if (!adding && !removing) return 'No changes yet';
  return [
    adding ? `${adding.toLocaleString()} to add` : '',
    removing ? `${removing.toLocaleString()} to remove` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/** Whether a result changed anything (so Undo makes sense) */
export const changedAny = ({ added, removed }: StashCounts) =>
  added > 0 || removed > 0;

/** A colorway's short name for a message: its name, else its hex */
export const colorwayLabel = (colorway: {
  name?: string;
  shade?: string;
  hex?: string;
}) => colorwayTitle(colorway) || colorway.hex || 'This color';

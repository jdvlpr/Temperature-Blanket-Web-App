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

// What the pages do with My Stash: the store's changes (add, remove, add all,
// remove several, Add Yarn's apply) with the toast and Undo that follow, the sign-in prompt
// for guests, and the shared bits (is a color a catalog colorway, is My Stash
// on). The wording is in $lib/stash/messages.

import { signInHref } from '#lib/accounts/redirect.js';
import {
  askAddedAmount,
  type AskAmount,
} from '#lib/utils/open-stash-amount.js';
import StashSignIn from '#lib/components/modals/StashSignIn.svelte';
import {
  STASH_SIGN_IN_MESSAGE,
  changedAny,
  colorwayLabel,
  messageForAddAll,
  messageForAddOne,
  messageForAddedWithAmount,
  messageForAmount,
  messageForApply,
  messageForBatchAmount,
  messageForRemoveAll,
  messageForRemoveOne,
  messageForYarnSkein,
  messageWithYarnSkein,
} from '#lib/stash/messages.js';
import type { ColorwayRef } from '#lib/stash/resolve.js';
import {
  skeinSizeOf,
  withSkeinSize,
  type YarnSkeinSize,
} from '#lib/stash/skein-sizes.js';
import { formatAmount } from '#lib/stash/amounts.js';
import { dialog, toast } from '#lib/state/page-state.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import {
  CLEAR_OWN_SKEIN,
  STASH_LIMIT_MESSAGE,
  myStash,
  type StashAmountInput,
  type StashAmountPatch,
  type StashAmountResult,
  type StashAmountsResult,
  type StashDone,
  type StashResult,
} from '#lib/storage/stash.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';

/** My Stash belongs to accounts */
export const STASH_ON = true;

/** A color that could be a catalog colorway (it has a yarn); custom colors and
 * a preview's bare hex can't be in My Stash */
export const isStashable = (
  color: Partial<Pick<Color, 'brandId' | 'yarnId' | 'hex'>>,
): boolean => !!color.brandId && !!color.yarnId && !!color.hex;

/** A color as My Stash matches it (a palette color has no name until the catalog gives one) */
export const stashRef = (
  color: Partial<Pick<Color, 'brandId' | 'yarnId' | 'hex' | 'name'>>,
): ColorwayRef => ({
  brandId: color.brandId ?? '',
  yarnId: color.yarnId ?? '',
  hex: color.hex ?? '',
  name: color.name ?? '',
});

/**
 * Loads My Stash (its entries and the catalog) for a signed-in person; safe to
 * call often, as load() is one shared promise. Not guarded by `ready`: a sync
 * pass reads the entries (ready) without the catalog, and `has()` needs it.
 * Guests have none.
 */
export function loadStash() {
  if (STASH_ON && myStash.signedIn)
    void myStash.load().catch(() => {
      // The catalog didn't load: My Stash stays unshown until the next try
    });
}

/**
 * Tells a guest My Stash needs an account, with a way to sign in. Inside an
 * open dialog (Change Color, Choose Colorways) it's a toast with Sign In
 * instead, as opening another dialog would replace that one and lose what is in it.
 */
export function promptStashSignIn() {
  if (dialog.opened) {
    toast.trigger({
      message: STASH_SIGN_IN_MESSAGE,
      timeout: 10000,
      action: {
        label: 'Sign In',
        response: () => window.location.assign(signInHref(window.location)),
      },
    });
    return;
  }
  dialog.trigger({
    type: 'component',
    component: { ref: StashSignIn },
    options: { title: 'My Stash' },
  });
}

/** A change to My Stash that went through, with its Undo */
export type StashChange = StashDone & { undo: () => Promise<StashDone> };

/**
 * The add whose amount dialog is open. Its Save says both in one toast
 * ("Added Teal to My Stash · 2 skeins") with one Undo that takes back both,
 * and the add's own toast is then left out.
 */
let justAdded: { ids: string[]; undo: () => Promise<unknown> } | null = null;

/**
 * Remembers `change` while the amount dialog it opened is up, and returns what
 * runs when that dialog closes: the add's own toast, unless Save said it.
 * A change that also removed colorways keeps its own toast (one Undo would
 * bring them back unsaid).
 */
export function afterAddAsked(change: StashChange, show: () => void) {
  if (change.removed) return show;
  const mine = { ids: change.addedIds, undo: change.undo };
  justAdded = mine;
  return () => {
    if (justAdded !== mine) return;
    justAdded = null;
    show();
  };
}

/** The add a Save of `entryIds` goes with (the very colorways it added), taken so its own toast is left out */
function takeJustAdded(entryIds: string[]) {
  const add = justAdded;
  if (
    !add ||
    add.ids.length !== entryIds.length ||
    !entryIds.every((id) => add.ids.includes(id))
  )
    return null;
  justAdded = null;
  return add;
}

/** The Undo of a save: back to how it was, "Undone", or an error */
function undoToast(undo: () => Promise<unknown>, what: string) {
  return {
    label: 'Undo',
    response: () => {
      undo().then(
        () => toast.trigger({ message: 'Undone', timeout: 3000 }),
        (e) => {
          console.warn(`Can't undo ${what}`, e);
          errorToast('Couldn’t undo that. Please try again.');
        },
      );
    },
  };
}

const errorToast = (message: string) =>
  toast.trigger({ message, category: 'error' });

/**
 * Runs a change to My Stash and says what happened: a toast with Undo when
 * something changed, a clear error for the limit or a store failure, the
 * sign-in prompt for a guest. Returns the result when it went through.
 */
export async function runStash(
  change: () => Promise<StashResult>,
  describe: (done: StashDone) => string | null,
  /** Then asks the amount of what was added; the toast waits for that dialog to close */
  ask?: AskAmount,
  /** Takes the toast to show later, instead of showing it now */
  hold?: (show: () => void) => void,
): Promise<StashChange | null> {
  if (!myStash.signedIn) {
    promptStashSignIn();
    return null;
  }
  let result: StashResult;
  try {
    result = await change();
  } catch (e) {
    console.warn("Can't change My Stash", e);
    errorToast('Couldn’t update My Stash. Please try again.');
    return null;
  }
  if (!result.ok) {
    promptStashSignIn();
    return null;
  }
  const done = result;
  if (done.refusedForLimit) errorToast(STASH_LIMIT_MESSAGE);
  const message = describe(done);
  const show = () => {
    if (!message) return;
    toast.trigger({
      message,
      action: changedAny(done)
        ? {
            label: 'Undo',
            response: () => {
              done.undo().then(
                (undone) => {
                  if (undone.refusedForLimit) errorToast(STASH_LIMIT_MESSAGE);
                  else toast.trigger({ message: 'Undone', timeout: 3000 });
                },
                (e) => {
                  console.warn("Can't undo the My Stash change", e);
                  errorToast('Couldn’t undo that. Please try again.');
                },
              );
            },
          }
        : undefined,
    });
  };
  // Behind the amount dialog its Undo would be out of reach, so it waits
  if (hold) hold(show);
  else if (ask && askAddedAmount(done.addedIds, ask))
    dialog.afterClose = afterAddAsked(done, show);
  else show();
  return done;
}

export const addToStash = (
  color: Partial<Pick<Color, 'brandId' | 'yarnId' | 'hex' | 'name'>>,
  ask?: AskAmount,
) =>
  runStash(
    () => myStash.add([stashRef(color)]),
    (done) => messageForAddOne(done, colorwayLabel(color)),
    ask,
  );

export const removeFromStash = (color: Color) =>
  runStash(
    () => myStash.remove([stashRef(color)]),
    (done) => messageForRemoveOne(done, colorwayLabel(color)),
  );

/** Add All to My Stash: the catalog colorways among a palette's colors; the rest are counted, not added */
export function addAllToStash(colors: Color[], ask?: AskAmount) {
  const catalog = colors.filter(isStashable);
  const others = colors.length - catalog.length;
  return runStash(
    () => myStash.add(catalog.map(stashRef)),
    (done) =>
      messageForAddAll({ ...done, notCatalog: done.notCatalog + others }),
    ask,
  );
}

/** Remove from My Stash for several colorways at once (the finder's picks), one undo */
export const removeAllFromStash = (colors: Color[]) =>
  runStash(() => myStash.remove(colors.map(stashRef)), messageForRemoveAll);

/** Add Yarn's Done: every add and remove at once, one undo. `hold` takes the toast to show once the dialog has closed */
export const applyToStash = (
  change: { add: Color[]; remove: Color[] },
  hold?: (show: () => void) => void,
) =>
  runStash(
    () =>
      myStash.apply({
        add: change.add.map(stashRef),
        remove: change.remove.map(stashRef),
      }),
    messageForApply,
    undefined,
    hold,
  );

/**
 * A skein size set for the whole yarn along with a colorway save ("Use this
 * skein size for all colorways of this yarn"): the person's size for the yarn
 * is set, the colorways saved follow it (their own size is cleared instead of
 * stored), and `clearOwn` (other colorways of the yarn with a size of their
 * own) follow it too.
 */
export type YarnSizeChange = {
  brandId: string;
  yarnId: string;
  /** "Brand · Yarn" */
  yarnName: string;
  size: YarnSkeinSize;
  clearOwn: string[];
};

/**
 * Sets (or with `size` null removes) the person's skein size for a yarn after
 * `primary` (the colorway save that goes with it, if any) and the clearing of
 * `clearOwn`'s own sizes, with one toast and one Undo that puts back the
 * preference and every colorway change. Nothing is set when `primary` fails.
 * Returns whether it went through.
 */
async function saveWithYarnSize({
  brandId,
  yarnId,
  size,
  clearOwn = [],
  primary,
  primaryMissing = '',
  message,
  added,
}: {
  brandId: string;
  yarnId: string;
  size: YarnSkeinSize | null;
  clearOwn?: string[];
  primary?: () => Promise<StashAmountResult | StashAmountsResult>;
  /** What to say when `primary`'s colorways aren't in My Stash anymore */
  primaryMissing?: string;
  /** Said once everything is saved */
  message: () => string;
  /** The colorways' add, said and undone with it: what to say instead */
  added?: { undo: () => Promise<unknown>; message: () => string };
}): Promise<boolean> {
  if (!myStash.signedIn) {
    promptStashSignIn();
    return false;
  }
  const previous = skeinSizeOf(preferences.value.skeinSizes, brandId, yarnId);
  const undos: (() => Promise<void>)[] = [];
  try {
    if (primary) {
      const result = await primary();
      if (!result.ok) {
        if (result.reason === 'signed-out') promptStashSignIn();
        else errorToast(primaryMissing);
        return false;
      }
      undos.push(result.undo);
    }
    if (clearOwn.length) {
      const cleared = await myStash.setAmounts(clearOwn, CLEAR_OWN_SKEIN);
      if (!cleared.ok && cleared.reason === 'signed-out') {
        promptStashSignIn();
        return false;
      }
      if (cleared.ok) undos.push(cleared.undo);
    }
    // A new object each time, so the change is seen (and synced)
    preferences.value.skeinSizes = withSkeinSize(
      preferences.value.skeinSizes,
      brandId,
      yarnId,
      size,
    );
  } catch (e) {
    console.warn("Can't change the skein size", e);
    errorToast('Couldn’t update the skein size. Please try again.');
    return false;
  }
  // The add goes last, after its amount
  if (added) undos.push(async () => void (await added.undo()));
  toast.trigger({
    message: added ? added.message() : message(),
    action: {
      label: 'Undo',
      response: () => {
        // Only this yarn goes back, so another device's change to a different one stays
        preferences.value.skeinSizes = withSkeinSize(
          preferences.value.skeinSizes,
          brandId,
          yarnId,
          previous,
        );
        // One after the other: each is a change to the same store
        undos
          .reduce((done, undo) => done.then(undo), Promise.resolve())
          .then(
            () => toast.trigger({ message: 'Undone', timeout: 3000 }),
            (e) => {
              console.warn("Can't undo the skein size", e);
              errorToast('Couldn’t undo that. Please try again.');
            },
          );
      },
    },
  });
  return true;
}

/**
 * Saves how much of a colorway there is (the amount dialog's Save): one change
 * and one upload, with a toast and Undo like a removal's. With `yarn` the typed
 * skein size becomes the person's size for the whole yarn instead of the
 * colorway's own. Returns whether it went through.
 */
export async function saveStashAmount(
  entryId: string,
  input: StashAmountInput,
  label: string,
  yarn?: YarnSizeChange,
): Promise<boolean> {
  const add = takeJustAdded([entryId]);
  const addedMessage = (yarnName?: string) =>
    messageForAddedWithAmount({
      count: 1,
      label,
      amount: formatAmount(input),
      yarnName,
    });
  if (yarn) {
    const had = myStash
      .yarn(yarn.brandId, yarn.yarnId)
      ?.colorways.find((c) => c.entryId === entryId)?.amount;
    return saveWithYarnSize({
      added: add
        ? { undo: add.undo, message: () => addedMessage(yarn.yarnName) }
        : undefined,
      ...yarn,
      primary: () =>
        myStash.setAmount(entryId, { ...input, ...CLEAR_OWN_SKEIN }),
      primaryMissing: 'That colorway isn’t in My Stash anymore.',
      message: () =>
        messageWithYarnSkein(
          input.amount !== null || had != null
            ? messageForAmount(label, input.amount === null)
            : null,
          yarn.yarnName,
        ),
    });
  }
  if (!myStash.signedIn) {
    promptStashSignIn();
    return false;
  }
  try {
    const result = await myStash.setAmount(entryId, input);
    if (!result.ok) {
      if (result.reason === 'signed-out') promptStashSignIn();
      else errorToast('That colorway isn’t in My Stash anymore.');
      return false;
    }
    toast.trigger(
      add
        ? {
            message: addedMessage(),
            // The amount, then the add
            action: undoToast(
              () => result.undo().then(add.undo),
              'the added colorway',
            ),
          }
        : {
            message: messageForAmount(label, input.amount === null),
            action: undoToast(result.undo, 'the My Stash amount'),
          },
    );
    return true;
  } catch (e) {
    console.warn("Can't change My Stash", e);
    errorToast('Couldn’t update My Stash. Please try again.');
    return false;
  }
}

/**
 * Saves an amount or a skein size for several colorways (the batch dialog's
 * Save): one change and one upload, one toast, one Undo. With `yarn` the typed
 * skein size becomes the person's size for the whole yarn instead of each
 * colorway's own. Returns whether it went through.
 */
export async function saveStashAmounts(
  entryIds: string[],
  patch: StashAmountPatch,
  kind: 'amount' | 'skein',
  yarn?: YarnSizeChange,
): Promise<boolean> {
  const add = kind === 'amount' ? takeJustAdded(entryIds) : null;
  const addedMessage = (yarnName?: string) =>
    messageForAddedWithAmount({
      count: entryIds.length,
      amount: formatAmount({
        amount: patch.amount,
        amountUnit: patch.amountUnit,
      }),
      yarnName,
    });
  if (yarn) {
    let applied = 0;
    return saveWithYarnSize({
      added: add
        ? { undo: add.undo, message: () => addedMessage(yarn.yarnName) }
        : undefined,
      ...yarn,
      primary: async () => {
        const result = await myStash.setAmounts(entryIds, {
          ...patch,
          ...CLEAR_OWN_SKEIN,
        });
        if (result.ok) applied = result.applied;
        return result;
      },
      primaryMissing: 'Those colorways aren’t in My Stash anymore.',
      // A skein size alone is said by the yarn's part
      message: () =>
        messageWithYarnSkein(
          kind === 'amount'
            ? messageForBatchAmount(kind, applied, patch.amount === null)
            : null,
          yarn.yarnName,
        ),
    });
  }
  if (!myStash.signedIn) {
    promptStashSignIn();
    return false;
  }
  try {
    const result = await myStash.setAmounts(entryIds, patch);
    if (!result.ok) {
      if (result.reason === 'signed-out') promptStashSignIn();
      else errorToast('Those colorways aren’t in My Stash anymore.');
      return false;
    }
    toast.trigger(
      add
        ? {
            message: addedMessage(),
            // The amounts, then the add
            action: undoToast(
              () => result.undo().then(add.undo),
              'the added colorways',
            ),
          }
        : {
            message: messageForBatchAmount(
              kind,
              result.applied,
              patch.amount === null,
            ),
            action: undoToast(result.undo, 'the My Stash amounts'),
          },
    );
    return true;
  } catch (e) {
    console.warn("Can't change My Stash", e);
    errorToast('Couldn’t update My Stash. Please try again.');
    return false;
  }
}

/**
 * Saves the person's skein size for a yarn (the Skein Size for This Yarn
 * dialog), or goes back to the catalog's default with `size` null. It is a
 * synced preference, not My Stash. With `clearOwn` (entry ids of this yarn's
 * colorways that have a size of their own) their own size is cleared in the
 * same change, so one toast has one Undo that puts back both. Returns whether
 * it went through.
 */
export const saveYarnSkeinSize = ({
  brandId,
  yarnId,
  yarnName,
  size,
  clearOwn = [],
}: {
  brandId: string;
  yarnId: string;
  yarnName: string;
  size: YarnSkeinSize | null;
  clearOwn?: string[];
}): Promise<boolean> =>
  saveWithYarnSize({
    brandId,
    yarnId,
    size,
    clearOwn,
    message: () => messageForYarnSkein(yarnName, size === null),
  });

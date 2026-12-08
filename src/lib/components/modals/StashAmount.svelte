<!-- Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation, 
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; 
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. 
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App. 
If not, see <https://www.gnu.org/licenses/>. -->

<!-- @component
  How much of a colorway is in My Stash (opened by utils/open-stash-amount.ts
  from a colorway's amount on the yarn's screen, or `embedded` in Yarn
  Needed's colorway page, which shows the colorway itself and where Save and
  Cancel go back to the list): one row, an amount joined to its unit (skeins, g, oz,
  m or yd, whatever the units preference; a new amount starts in skeins and an
  existing one keeps its unit), and the size of one skein for any amount: its
  weight (g or oz) and length (m or yd), each a number joined to its own unit,
  which starts as the unit remembered with the size, else the units
  preference's (empty uses the person's skein size for the yarn, else the
  catalog's default).
  Switching a unit converts the number shown. Save is the only thing that
  writes (one change, one upload, and an Undo); an empty amount clears it, and
  a skein size is kept whatever the amount. A skein field left as it was shown
  keeps its exact stored value, so opening and saving never drifts.

  With `batch` it sets several colorways at once (Select's Actions: Set Amount,
  Set Skein Size): the fields start empty unless every colorway has the same
  value, only filled fields are applied (an empty amount removes the amounts of
  those that have one; a weight or length is required to set skein sizes), and
  one Save is one change and one Undo.

  With `added` it is asked right after colorways went into My Stash (one, or
  several of one yarn): they are in already, so it says so, Cancel is Skip, and
  Save needs an amount (there is none to remove).

  In both, "Use this skein size for all colorways of this yarn" (off, enabled
  once a size is typed) saves the typed size as the person's size for the yarn
  instead of the colorway's own (theirs is cleared), and, when other colorways
  of the yarn have a size of their own, offers to clear theirs too: one Save,
  one toast, one Undo for the preference and every colorway.

  With `forYarn` it sets the person's skein size for the whole yarn ("Skein
  Size for This Yarn", a synced preference, opened from the yarn's screen):
  only the weight and length, starting from `yarnSize`, a Reset to Default
  when one is set, and, when some colorways have a size of their own, a
  checkbox to clear theirs so they use this one. One Save, one toast, one Undo.
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
    FIELD_GROUP,
  } from '#lib/constants/class-constants.js';
  import {
    formatSkein,
    gramsFrom,
    gramsTo,
    lengthUnitFor,
    plainNumber,
    weightUnitFor,
    yardsFrom,
    yardsTo,
    type Skein,
    type StashAmountFields,
  } from '#lib/stash/amounts.js';
  import type { YarnSkeinSize } from '#lib/stash/skein-sizes.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import {
    MAX_STASH_AMOUNT,
    MAX_STASH_SKEIN,
    type StashAmountUnit,
    type StashSkeinLengthUnit,
    type StashSkeinWeightUnit,
  } from '#lib/sync/protocol.js';
  import type {
    StashAmountInput,
    StashAmountPatch,
  } from '#lib/storage/stash.svelte.js';
  import {
    saveStashAmount,
    saveStashAmounts,
    saveYarnSkeinSize,
    type YarnSizeChange,
  } from '#lib/utils/stash-actions.js';

  interface Props {
    /** '' for a colorway not in My Stash yet: `beforeSave` adds it */
    entryId: string;
    /** For a colorway not in My Stash (entryId ''): adds it at Save (with nothing entered too, then saving no amount), and gives its entry id (null: not added) */
    beforeSave?: () => Promise<string | null>;
    /** The colorway's name, as the toast says it */
    name: string;
    /** "Brand · Yarn" */
    yarnName: string;
    hex: string;
    /** What is saved now (null: not entered) */
    current: StashAmountInput;
    /** The catalog's default skein size for the yarn, when it has one */
    defaultSkein?: Skein;
    /** The person's skein size for the yarn (preferences.skeinSizes), used by colorways with no size of their own */
    yarnSize?: YarnSkeinSize | null;
    /** The yarn these colorways belong to (single and batch): "Use this skein size for all colorways of this yarn" sets the person's size for it */
    yarn?: {
      brandId: string;
      yarnId: string;
      /** Entry ids of the yarn's colorways that have a skein size of their own now */
      ownEntryIds: string[];
    };
    /** The yarn's own skein size, not a colorway's: `current` is `yarnSize` as fields */
    forYarn?: {
      brandId: string;
      yarnId: string;
      /** Entry ids of the yarn's colorways that have a skein size of their own */
      ownEntryIds: string[];
    };
    /** In Yarn Needed (its side pane or colorway page): no colorway header (the page has it) */
    embedded?: boolean;
    /** Where Save and Cancel go (`saved` false for Cancel), in place of closing the dialog */
    onleave?: (saved: boolean) => void;
    /** Its buttons pinned to the dialog's bottom (off in Yarn Needed's side pane, beside the list) */
    stickyFooter?: boolean;
    /** Its own Cancel and Save (off where its opener draws them, with `form={formId}`) */
    buttons?: boolean;
    /** The form's id, for a Save button outside it */
    formId?: string;
    /** Whether anything differs from what's saved, and whether Save can save now */
    onstate?: (state: { dirty: boolean; canSave: boolean }) => void;
    /** The amount and skein size as typed (not yet saved), whenever they change: the colorway page's figures follow them */
    ondraft?: (fields: StashAmountFields) => void;
    /** Asked right after an add: a note that they are in My Stash, Skip for Cancel, and Save needs an amount */
    added?: boolean;
    /** Several colorways at once: `current` is what they all share */
    batch?: {
      kind: 'amount' | 'skein';
      entryIds: string[];
      count: number;
      /** How many have an amount (kind amount) or a skein size of their own (kind skein) */
      have: number;
      /** After a save: Select ends */
      onsaved?: () => void;
    };
  }

  let {
    entryId,
    beforeSave,
    name,
    yarnName,
    hex,
    current,
    defaultSkein,
    yarnSize,
    yarn,
    forYarn,
    batch,
    added = false,
    embedded = false,
    onleave,
    stickyFooter = true,
    buttons = true,
    formId,
    onstate,
    ondraft,
  }: Props = $props();

  // Saved or canceled: where its opener says, else the dialog closes
  const leave = (saved = true) => (onleave ? onleave(saved) : dialog.close());

  // What was saved when the dialog opened: the form's start, and what an untouched field keeps
  const start = untrack(() => current);

  // Weight and length each have their own unit: the one remembered with the
  // size, else the units preference's
  const units = untrack(() => preferences.value.units ?? 'metric');
  const startYarnSize = untrack(() => yarnSize);
  const startWeightUnit: StashSkeinWeightUnit =
    start.skeinWeightUnit ?? startYarnSize?.weightUnit ?? weightUnitFor(units);
  const startLengthUnit: StashSkeinLengthUnit =
    start.skeinLengthUnit ?? startYarnSize?.lengthUnit ?? lengthUnitFor(units);
  let weightUnit = $state(startWeightUnit);
  let lengthUnit = $state(startLengthUnit);

  // Converted for the form, to what a person reads (1 decimal for weights, whole lengths)
  const round = (value: number, digits: number) =>
    Number(value.toFixed(digits));
  const weightShown = (grams: number, as: StashSkeinWeightUnit) =>
    round(gramsTo(grams, as), 1);
  const lengthShown = (yards: number, as: StashSkeinLengthUnit) =>
    round(yardsTo(yards, as), 0);

  // Always all five, whatever the units preference
  const unitItems: { value: StashAmountUnit; text: string }[] = [
    { value: 'skeins', text: 'Skeins' },
    { value: 'g', text: 'g' },
    { value: 'oz', text: 'oz' },
    { value: 'm', text: 'm' },
    { value: 'yd', text: 'yd' },
  ];

  let unit = $state<StashAmountUnit>(start.amountUnit ?? 'skeins');

  let amount = $state<number | null>(start.amount);
  const startWeight =
    start.skeinGrams === null
      ? null
      : weightShown(start.skeinGrams, startWeightUnit);
  const startLength =
    start.skeinYards === null
      ? null
      : lengthShown(start.skeinYards, startLengthUnit);
  let skeinWeight = $state<number | null>(startWeight);
  let skeinLength = $state<number | null>(startLength);

  // What each skein field shows, in which unit, and the exact size behind it: a
  // field left as shown keeps that size (stored values are not rounded to the
  // form's digits), so opening, switching units and saving never drifts
  let weightBasis = $state({
    shown: startWeight,
    unit: startWeightUnit,
    grams: start.skeinGrams,
  });
  let lengthBasis = $state({
    shown: startLength,
    unit: startLengthUnit,
    yards: start.skeinYards,
  });

  const finite = (value: number | null): value is number =>
    value !== null && Number.isFinite(value);
  const hasAmount = $derived(finite(amount));
  const hasSkein = $derived(finite(skeinWeight) || finite(skeinLength));
  // Right after an add there's an amount to give and none to remove; a batch's
  // empty amount removes theirs (nothing to do when none has one); a skein size
  // batch needs a weight or length, and so does a yarn's size (Reset to Default removes it)
  const missing = $derived(
    added
      ? !hasAmount
      : batch?.kind === 'amount'
        ? !hasAmount && batch.have === 0
        : batch?.kind === 'skein' || forYarn
          ? !hasSkein
          : false,
  );

  const skeinGramsToSave = $derived(
    !finite(skeinWeight)
      ? null
      : skeinWeight === weightBasis.shown && weightUnit === weightBasis.unit
        ? weightBasis.grams
        : round(gramsFrom(skeinWeight, weightUnit), 2),
  );
  const skeinYardsToSave = $derived(
    !finite(skeinLength)
      ? null
      : skeinLength === lengthBasis.shown && lengthUnit === lengthBasis.unit
        ? lengthBasis.yards
        : round(yardsFrom(skeinLength, lengthUnit), 1),
  );

  // Switching a unit converts the number shown, from the exact size
  function changeWeightUnit(next: StashSkeinWeightUnit) {
    const grams = skeinGramsToSave;
    weightUnit = next;
    if (grams === null) return;
    skeinWeight = weightShown(grams, next);
    weightBasis = { shown: skeinWeight, unit: next, grams };
  }
  function changeLengthUnit(next: StashSkeinLengthUnit) {
    const yards = skeinYardsToSave;
    lengthUnit = next;
    if (yards === null) return;
    skeinLength = lengthShown(yards, next);
    lengthBasis = { shown: skeinLength, unit: next, yards };
  }

  const amountError = $derived(
    amount !== null && (amount < 0 || amount > MAX_STASH_AMOUNT)
      ? `Enter an amount from 0 to ${plainNumber(MAX_STASH_AMOUNT, 0)}.`
      : '',
  );
  const sizeError = $derived(
    (skeinGramsToSave !== null &&
      (skeinGramsToSave <= 0 || skeinGramsToSave > MAX_STASH_SKEIN)) ||
      (skeinYardsToSave !== null &&
        (skeinYardsToSave <= 0 || skeinYardsToSave > MAX_STASH_SKEIN))
      ? 'A skein’s weight and length must be more than 0 and not unreasonably large.'
      : '',
  );
  const invalid = $derived(!!amountError || !!sizeError);

  // An empty amount removes it: said where there's one to remove (not right after an add)
  const amountHint = $derived(
    added
      ? ''
      : !batch
        ? 'Leave empty to remove the amount.'
        : batch.kind === 'amount' && batch.have > 0
          ? `Leave empty to remove the ${batch.have === 1 ? 'amount' : 'amounts'}.`
          : '',
  );

  // The skein fields are always there, so with an amount in a weight (where
  // the size isn't needed) they are called optional
  const weightAmount = $derived(unit === 'g' || unit === 'oz');
  // What an empty field falls back on, each part on its own: the person's size
  // for the yarn (not in its own dialog), else the catalog's default
  const fallback = $derived({
    grams: (forYarn ? null : yarnSize?.grams) ?? defaultSkein?.grams ?? null,
    yards: (forYarn ? null : yarnSize?.yards) ?? defaultSkein?.yards ?? null,
  });
  const fallbackText = $derived(
    formatSkein(fallback, units, { weight: weightUnit, length: lengthUnit }),
  );
  const defaultText = $derived(
    batch
      ? 'Leave empty and each colorway keeps its own skein size, or the one for this yarn.'
      : forYarn
        ? defaultSkein
          ? `A field left empty uses the default: ${fallbackText}.`
          : 'This yarn has no default skein size in the catalog.'
        : `${weightAmount ? 'Optional. ' : ''}${
            yarnSize && (yarnSize.grams !== null || yarnSize.yards !== null)
              ? `Leave empty to use the skein size for this yarn: ${fallbackText}.`
              : defaultSkein
                ? `Leave empty to use the default skein size: ${fallbackText}.`
                : 'This yarn has no default skein size in the catalog.'
          }`,
  );

  // What a filled skein field saves: its size with the unit it was typed in
  const skeinFields = $derived({
    skeinGrams: skeinGramsToSave,
    skeinYards: skeinYardsToSave,
    skeinWeightUnit: skeinGramsToSave === null ? null : weightUnit,
    skeinLengthUnit: skeinYardsToSave === null ? null : lengthUnit,
  });

  // The skein size as one line ("Skein size: 100 g · 210 yd (default)  Change"),
  // its fields shown in place by Change; always open where it's all the form
  // is about (Set Skein Size, a yarn's size), and by themselves when there's a
  // problem with them, or the amount needs a size and none is known
  const collapsible = untrack(() => !forYarn && batch?.kind !== 'skein');
  let editingSize = $state(false);
  const sizeUsed = $derived({
    grams: skeinGramsToSave ?? fallback.grams,
    yards: skeinYardsToSave ?? fallback.yards,
  });
  const needsSize = $derived(
    hasAmount &&
      !weightAmount &&
      (sizeUsed.grams === null ||
        (unit !== 'skeins' && sizeUsed.yards === null)),
  );
  const sizeOpen = $derived(
    !collapsible || editingSize || !!sizeError || (!batch && needsSize),
  );
  const sizeSource = $derived(
    skeinGramsToSave !== null || skeinYardsToSave !== null
      ? 'this colorway'
      : yarnSize?.grams != null || yarnSize?.yards != null
        ? 'this yarn'
        : 'default',
  );
  const sizeSummary = $derived(
    batch
      ? "Each colorway's own"
      : sizeUsed.grams === null && sizeUsed.yards === null
        ? 'not known'
        : `${formatSkein(sizeUsed, units, { weight: weightUnit, length: lengthUnit })} (${sizeSource})`,
  );
  // Once open, it stays open (typing a size mustn't fold it away)
  $effect(() => {
    if (sizeOpen) untrack(() => (editingSize = true));
  });
  let weightField = $state<HTMLInputElement | null>(null);
  async function editSize() {
    editingSize = true;
    await tick();
    weightField?.focus();
  }

  // The skein size for all colorways of the yarn (off, and only with a size typed)
  let useForYarn = $state(false);
  const forAll = $derived(!!yarn && !forYarn && useForYarn && hasSkein);
  // Colorways with a size of their own: set this size for them too (off). With
  // the size for the whole yarn, the other colorways of it (the ones saved
  // here follow it anyway)
  let includeOwn = $state(false);
  const editedIds = $derived(
    new Set(batch ? batch.entryIds : entryId ? [entryId] : []),
  );
  const othersOwn = $derived(
    (yarn?.ownEntryIds ?? []).filter((id) => !editedIds.has(id)),
  );
  const ownCount = $derived(
    forYarn ? forYarn.ownEntryIds.length : forAll ? othersOwn.length : 0,
  );

  // What is saved for the whole yarn along with the colorway(s), when ticked
  const yarnChange = $derived<YarnSizeChange | undefined>(
    yarn && forAll
      ? {
          brandId: yarn.brandId,
          yarnId: yarn.yarnId,
          yarnName,
          size: {
            grams: skeinGramsToSave,
            yards: skeinYardsToSave,
            weightUnit,
            lengthUnit,
          },
          clearOwn: includeOwn ? othersOwn : [],
        }
      : undefined,
  );

  let saving = $state(false);
  async function saveYarn(size: YarnSkeinSize | null) {
    if (!forYarn || saving) return;
    saving = true;
    const ok = await saveYarnSkeinSize({
      brandId: forYarn.brandId,
      yarnId: forYarn.yarnId,
      yarnName,
      size,
      clearOwn: size && includeOwn ? forYarn.ownEntryIds : [],
    });
    saving = false;
    if (ok) leave();
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (invalid || missing || saving) return;
    if (forYarn) {
      await saveYarn({
        grams: skeinGramsToSave,
        yards: skeinYardsToSave,
        weightUnit,
        lengthUnit,
      });
      return;
    }
    saving = true;
    if (batch) {
      // Only what is filled in is applied
      const patch: StashAmountPatch = {};
      if (batch.kind === 'amount') {
        patch.amount = hasAmount ? amount : null;
        patch.amountUnit = hasAmount ? unit : null;
      }
      if (skeinFields.skeinGrams !== null) {
        patch.skeinGrams = skeinFields.skeinGrams;
        patch.skeinWeightUnit = weightUnit;
      }
      if (skeinFields.skeinYards !== null) {
        patch.skeinYards = skeinFields.skeinYards;
        patch.skeinLengthUnit = lengthUnit;
      }
      const done = await saveStashAmounts(
        batch.entryIds,
        patch,
        batch.kind,
        yarnChange,
      );
      saving = false;
      if (done) {
        batch.onsaved?.();
        leave();
      }
      return;
    }
    let id = entryId;
    if (!id && beforeSave) {
      // Not in My Stash: it goes in first, with no amount when nothing's entered
      id = (await beforeSave()) ?? '';
      if (!id) {
        saving = false;
        return;
      }
      if (
        !hasAmount &&
        skeinFields.skeinGrams == null &&
        skeinFields.skeinYards == null
      ) {
        saving = false;
        leave();
        return;
      }
    }
    const ok = await saveStashAmount(
      id,
      {
        amount: hasAmount ? amount : null,
        amountUnit: hasAmount ? unit : null,
        ...skeinFields,
      },
      name,
      yarnChange,
    );
    saving = false;
    if (ok) leave();
  }

  // Changed from what's saved (sizes to a hundredth, as they're shown back)
  const same = (a: number | null | undefined, b: number | null | undefined) =>
    a == null || b == null
      ? (a ?? null) === (b ?? null)
      : Math.abs(a - b) < 0.01;
  const dirty = $derived(
    !same(hasAmount ? amount : null, start.amount) ||
      (hasAmount ? unit : null) !== (start.amountUnit ?? null) ||
      !same(skeinGramsToSave, start.skeinGrams) ||
      !same(skeinYardsToSave, start.skeinYards) ||
      useForYarn ||
      includeOwn,
  );
  $effect(() => {
    onstate?.({ dirty, canSave: !(invalid || missing || saving) });
  });

  // What's typed, for a page that shows figures from it as they change
  $effect(() => {
    ondraft?.({
      amount: hasAmount ? amount : null,
      amountUnit: hasAmount ? unit : null,
      skeinGrams: skeinGramsToSave,
      skeinYards: skeinYardsToSave,
    });
  });
</script>

<form
  id={formId}
  class={['flex flex-col gap-4 text-left', !embedded && 'px-4 pt-1']}
  onsubmit={save}
>
  {#if embedded}
    <!-- The colorway page shows the colorway -->
  {:else if forYarn}
    <p class="font-semibold text-pretty">{yarnName}</p>
  {:else if batch}
    <p class="font-semibold">
      {batch.count.toLocaleString()}
      {batch.count === 1 ? 'colorway' : 'colorways'}
    </p>
  {:else}
    <div class="flex items-center gap-3">
      <span
        class="size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
        style="background:{hex}"
        aria-hidden="true"
      ></span>
      <p class="flex min-w-0 flex-col leading-tight">
        <span class="font-semibold text-pretty">{name}</span>
        <span class="text-surface-700-300 text-xs text-pretty">{yarnName}</span>
      </p>
    </div>
  {/if}

  {#if added}
    <p class="text-surface-700-300 text-sm" role="note">
      {batch && batch.count > 1 ? 'Added them' : 'Added'} to My Stash. Add an amount,
      or skip for now.
    </p>
  {:else if batch?.kind === 'amount' && batch.have > 0}
    <p class="text-surface-700-300 text-sm" role="note">
      {batch.have.toLocaleString()} of {batch.count.toLocaleString()}
      {batch.have === 1
        ? `already has an amount. Save ${hasAmount ? 'replaces' : 'removes'} it.`
        : `already have an amount. Save ${hasAmount ? 'replaces' : 'removes'} them.`}
    </p>
  {:else if batch?.kind === 'skein' && batch.have > 0}
    <p class="text-surface-700-300 text-sm" role="note">
      {batch.have.toLocaleString()} of {batch.count.toLocaleString()}
      {batch.have === 1
        ? 'already has its own skein size. Save replaces it.'
        : 'already have their own skein size. Save replaces them.'}
    </p>
  {/if}

  {#if batch?.kind !== 'skein' && !forYarn}
    <div class="flex flex-col gap-1">
      <label class="label-text font-bold" for="stash-amount"
        >{batch && batch.count > 1
          ? 'Amount for Each Colorway'
          : 'Amount'}</label
      >
      <div class={[FIELD_GROUP, 'grid-cols-[minmax(0,1fr)_auto]']}>
        <input
          id="stash-amount"
          type="number"
          class="input min-w-0"
          inputmode="decimal"
          min="0"
          step="any"
          bind:value={amount}
          required={added}
          aria-invalid={amountError ? 'true' : undefined}
          aria-describedby={[
            amountHint && 'stash-amount-hint',
            amountError && 'stash-amount-error',
          ]
            .filter(Boolean)
            .join(' ') || undefined}
        />
        <select class="select w-auto" aria-label="Unit" bind:value={unit}>
          {#each unitItems as { value, text } (value)}
            <option {value}>{text}</option>
          {/each}
        </select>
      </div>
      {#if amountHint}
        <p id="stash-amount-hint" class="text-surface-700-300 text-sm">
          {amountHint}
        </p>
      {/if}
      {#if amountError}
        <p id="stash-amount-error" class="text-error-700-300 text-sm">
          {amountError}
        </p>
      {/if}
    </div>
  {/if}

  {#if !sizeOpen}
    <p class="text-pretty">
      <span class="font-bold">Skein size:</span>
      {sizeSummary}
      <button type="button" class="link ml-1" onclick={() => void editSize()}
        >{sizeSummary === 'not known' ? 'Add' : 'Change'}<span class="sr-only">
          skein size</span
        ></button
      >
    </p>
  {:else}
    <fieldset class="flex flex-col gap-3">
      <legend class="label-text mb-1 font-bold">Skein size</legend>
      <div class="flex flex-col gap-1">
        <label class="text-sm" for="stash-skein-weight">Weight</label>
        <div class={[FIELD_GROUP, 'grid-cols-[minmax(0,1fr)_auto]']}>
          <input
            id="stash-skein-weight"
            bind:this={weightField}
            type="number"
            class="input min-w-0"
            inputmode="decimal"
            min="0"
            step="any"
            placeholder={fallback.grams === null
              ? ''
              : String(weightShown(fallback.grams, weightUnit))}
            bind:value={skeinWeight}
            aria-describedby="stash-skein-hint{sizeError
              ? ' stash-skein-error'
              : ''}"
            aria-invalid={sizeError ? 'true' : undefined}
          />
          <select
            class="select w-auto"
            aria-label="Weight unit"
            value={weightUnit}
            onchange={(e) =>
              changeWeightUnit(e.currentTarget.value as StashSkeinWeightUnit)}
          >
            <option value="g">g</option>
            <option value="oz">oz</option>
          </select>
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <label class="text-sm" for="stash-skein-length">Length</label>
        <div class={[FIELD_GROUP, 'grid-cols-[minmax(0,1fr)_auto]']}>
          <input
            id="stash-skein-length"
            type="number"
            class="input min-w-0"
            inputmode="decimal"
            min="0"
            step="any"
            placeholder={fallback.yards === null
              ? ''
              : String(lengthShown(fallback.yards, lengthUnit))}
            bind:value={skeinLength}
            aria-describedby="stash-skein-hint{sizeError
              ? ' stash-skein-error'
              : ''}"
            aria-invalid={sizeError ? 'true' : undefined}
          />
          <select
            class="select w-auto"
            aria-label="Length unit"
            value={lengthUnit}
            onchange={(e) =>
              changeLengthUnit(e.currentTarget.value as StashSkeinLengthUnit)}
          >
            <option value="m">m</option>
            <option value="yd">yd</option>
          </select>
        </div>
      </div>
      <p id="stash-skein-hint" class="text-surface-700-300 text-sm">
        {defaultText}
      </p>
      {#if sizeError}
        <p id="stash-skein-error" class="text-error-700-300 text-sm">
          {sizeError}
        </p>
      {/if}
    </fieldset>

    {#if yarn && !forYarn}
      <label class="flex items-start gap-3">
        <input
          type="checkbox"
          class="checkbox mt-0.5 shrink-0"
          bind:checked={useForYarn}
          disabled={!hasSkein}
        />
        <span class="text-pretty"
          >Use this skein size for all colorways of this yarn</span
        >
      </label>
    {/if}

    {#if ownCount > 0}
      <label class="flex items-start gap-3">
        <input
          type="checkbox"
          class="checkbox mt-0.5 shrink-0"
          bind:checked={includeOwn}
        />
        <span class="text-pretty"
          >{ownCount.toLocaleString()}
          {ownCount === 1
            ? 'colorway has its own size. Use this size for it too'
            : 'colorways have their own size. Use this size for them too'}</span
        >
      </label>
    {/if}
  {/if}

  {#if buttons}
    <DialogFooter sticky={stickyFooter}>
      {#if forYarn && yarnSize}
        <button
          type="button"
          class={BTN_SECONDARY}
          disabled={saving}
          onclick={() => void saveYarn(null)}>Reset to Default</button
        >
      {/if}
      <button type="button" class={BTN_SECONDARY} onclick={() => leave(false)}
        >{added ? 'Skip' : 'Cancel'}</button
      >
      <button
        type="submit"
        class={BTN_PRIMARY}
        disabled={invalid || missing || saving}>Save</button
      >
    </DialogFooter>
  {/if}
</form>

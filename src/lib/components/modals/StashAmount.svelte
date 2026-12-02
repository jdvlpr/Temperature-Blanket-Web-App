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
  from a colorway's amount on the yarn's screen): an amount, in skeins or a
  weight (grams or ounces, by the units preference), and, for skeins, the size
  of one (its weight and length, in the units preference; empty uses the
  catalog's size for the yarn). Save is the only thing that writes (one change,
  one upload, and an Undo); an empty amount clears it. Values shown are the
  stored ones converted to the units preference, and one left as it was shown
  keeps its stored value, so opening and saving never drifts.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import {
    METERS_PER_YARD,
    formatSkein,
    gramsFrom,
    gramsTo,
    plainNumber,
    weightUnitFor,
    type Skein,
  } from '#lib/stash/amounts.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import {
    MAX_STASH_AMOUNT,
    MAX_STASH_SKEIN,
    type StashAmountUnit,
  } from '#lib/sync/protocol.js';
  import type { StashAmountInput } from '#lib/storage/stash.svelte.js';
  import { saveStashAmount } from '#lib/utils/stash-actions.js';
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte';

  interface Props {
    entryId: string;
    /** The colorway's name, as the toast says it */
    name: string;
    /** "Brand · Yarn" */
    yarnName: string;
    hex: string;
    /** What is saved now (null: not entered) */
    current: StashAmountInput;
    /** The catalog's skein size for the yarn, when it has one */
    defaultSkein?: Skein;
  }

  let { entryId, name, yarnName, hex, current, defaultSkein }: Props = $props();

  // What was saved when the dialog opened: the form's start, and what an untouched field keeps
  const start = untrack(() => current);

  const units = $derived(preferences.value.units ?? 'metric');
  const weightUnit = $derived(weightUnitFor(units));
  const imperial = $derived(units === 'imperial');
  const lengthUnit = $derived(imperial ? 'yd' : 'm');

  // Converted for the form, to what a person reads (1 decimal for weights, whole lengths)
  const round = (value: number, digits: number) =>
    Number(value.toFixed(digits));
  const weightShown = (grams: number) => round(gramsTo(grams, weightUnit), 1);
  const lengthShown = (yards: number) =>
    round(imperial ? yards : yards * METERS_PER_YARD, 0);

  type Mode = 'skeins' | 'weight';
  const startMode: Mode =
    start.amountUnit === 'skeins' || !start.amountUnit ? 'skeins' : 'weight';
  let mode = $state<Mode>(startMode);
  // What the fields show at the start, to tell whether a field was changed
  const startAmount: number | null =
    start.amount === null
      ? null
      : start.amountUnit === 'g' || start.amountUnit === 'oz'
        ? weightShown(gramsFrom(start.amount, start.amountUnit))
        : start.amount;
  const startSkeinWeight =
    start.skeinGrams === null ? null : weightShown(start.skeinGrams);
  const startSkeinLength =
    start.skeinYards === null ? null : lengthShown(start.skeinYards);

  let amount = $state<number | null>(startAmount);
  let skeinWeight = $state<number | null>(startSkeinWeight);
  let skeinLength = $state<number | null>(startSkeinLength);

  /** The amount and unit to save: a field left as it was shown keeps its stored value */
  const amountToSave = $derived.by(
    (): {
      amount: number | null;
      unit: StashAmountUnit | null;
    } => {
      if (amount === null || !Number.isFinite(amount))
        return { amount: null, unit: null };
      if (mode === 'skeins') return { amount, unit: 'skeins' };
      if (
        mode === startMode &&
        amount === startAmount &&
        (start.amountUnit === 'g' || start.amountUnit === 'oz')
      )
        return { amount: start.amount, unit: start.amountUnit };
      return { amount, unit: weightUnit };
    },
  );

  const skeinGramsToSave = $derived(
    skeinWeight === null || !Number.isFinite(skeinWeight)
      ? null
      : skeinWeight === startSkeinWeight
        ? start.skeinGrams
        : round(gramsFrom(skeinWeight, weightUnit), 2),
  );
  const skeinYardsToSave = $derived(
    skeinLength === null || !Number.isFinite(skeinLength)
      ? null
      : skeinLength === startSkeinLength
        ? start.skeinYards
        : round(imperial ? skeinLength : skeinLength / METERS_PER_YARD, 1),
  );

  const amountError = $derived(
    amount !== null && (amount < 0 || amount > MAX_STASH_AMOUNT)
      ? `Enter an amount from 0 to ${plainNumber(MAX_STASH_AMOUNT, 0)}.`
      : '',
  );
  const sizeError = $derived(
    mode === 'skeins' &&
      ((skeinGramsToSave !== null &&
        (skeinGramsToSave <= 0 || skeinGramsToSave > MAX_STASH_SKEIN)) ||
        (skeinYardsToSave !== null &&
          (skeinYardsToSave <= 0 || skeinYardsToSave > MAX_STASH_SKEIN)))
      ? 'A skein’s weight and length must be more than 0 and not unreasonably large.'
      : '',
  );
  const invalid = $derived(!!amountError || !!sizeError);

  const modeItems = $derived([
    { value: 'skeins', text: 'Skeins' },
    { value: 'weight', text: imperial ? 'Ounces' : 'Grams' },
  ]);

  const defaultText = $derived(
    defaultSkein
      ? `Leave empty to use this yarn’s usual skein (${formatSkein(defaultSkein, units)}).`
      : 'The catalog has no usual skein size for this yarn.',
  );

  let saving = $state(false);
  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (invalid || saving) return;
    saving = true;
    const { amount: value, unit } = amountToSave;
    const ok = await saveStashAmount(
      entryId,
      {
        amount: value,
        amountUnit: unit,
        skeinGrams: unit === 'skeins' ? skeinGramsToSave : null,
        skeinYards: unit === 'skeins' ? skeinYardsToSave : null,
      },
      name,
    );
    saving = false;
    if (ok) dialog.close();
  }
</script>

<form class="flex flex-col gap-5 px-4 pt-2 text-left" onsubmit={save}>
  <div class="flex items-center gap-3">
    <span
      class="size-10 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
      style="background:{hex}"
      aria-hidden="true"
    ></span>
    <p class="flex min-w-0 flex-col leading-tight">
      <span class="font-semibold text-pretty">{name}</span>
      <span class="text-surface-700-300 text-xs text-pretty">{yarnName}</span>
    </p>
  </div>

  <div class="flex flex-col gap-1">
    <label class="label" for="stash-amount">
      <span class="label-text font-bold">Amount in My Stash</span>
    </label>
    <input
      id="stash-amount"
      type="number"
      class="input"
      inputmode="decimal"
      min="0"
      step="any"
      bind:value={amount}
      aria-invalid={amountError ? 'true' : undefined}
      aria-describedby="stash-amount-hint{amountError
        ? ' stash-amount-error'
        : ''}"
    />
    <p id="stash-amount-hint" class="text-surface-700-300 text-sm">
      Leave empty to remove the amount.
    </p>
    {#if amountError}
      <p id="stash-amount-error" class="text-error-700-300 text-sm">
        {amountError}
      </p>
    {/if}
  </div>

  <SegmentedControl
    value={mode}
    onValueChange={(e) => {
      if (e.value === 'skeins' || e.value === 'weight') mode = e.value;
    }}
  >
    <SegmentedControl.Label class="label-text font-bold"
      >Amount is in</SegmentedControl.Label
    >
    <SegmentedControl.Control class="grid grid-cols-2 max-sm:w-full">
      <SegmentedControl.Indicator />
      {#each modeItems as { value, text } (value)}
        <SegmentedControl.Item {value} class="min-w-0">
          <SegmentedControl.ItemText>{text}</SegmentedControl.ItemText>
          <SegmentedControl.ItemHiddenInput />
        </SegmentedControl.Item>
      {/each}
    </SegmentedControl.Control>
  </SegmentedControl>

  {#if mode === 'skeins'}
    <fieldset class="flex flex-col gap-2">
      <legend class="label-text mb-1 font-bold">Skein size</legend>
      <div class="grid grid-cols-2 gap-2">
        <label class="flex flex-col gap-1">
          <span class="text-sm">Weight ({weightUnit})</span>
          <input
            type="number"
            class="input"
            inputmode="decimal"
            min="0"
            step="any"
            placeholder={defaultSkein
              ? String(weightShown(defaultSkein.grams))
              : ''}
            bind:value={skeinWeight}
            aria-describedby="stash-skein-hint{sizeError
              ? ' stash-skein-error'
              : ''}"
            aria-invalid={sizeError ? 'true' : undefined}
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-sm">Length ({lengthUnit})</span>
          <input
            type="number"
            class="input"
            inputmode="decimal"
            min="0"
            step="any"
            placeholder={defaultSkein
              ? String(lengthShown(defaultSkein.yards))
              : ''}
            bind:value={skeinLength}
            aria-describedby="stash-skein-hint{sizeError
              ? ' stash-skein-error'
              : ''}"
            aria-invalid={sizeError ? 'true' : undefined}
          />
        </label>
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
  {/if}

  <DialogFooter>
    <button type="button" class={BTN_SECONDARY} onclick={() => dialog.close()}
      >Cancel</button
    >
    <button type="submit" class={BTN_PRIMARY} disabled={invalid || saving}
      >Save</button
    >
  </DialogFooter>
</form>

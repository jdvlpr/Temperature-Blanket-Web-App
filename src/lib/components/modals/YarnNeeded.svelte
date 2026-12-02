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
  The Yarn Needed dialog (utils/open-yarn-needed.ts: from design Settings, the
  Project menu, or a gauge color's "Needs about 180 g"): what it does, always
  first; then the weight of a test swatch (the first unit of the project, or the
  first few when they're small; or the days already made), entered in g or oz,
  kept in grams with how many units it covers in the project's link as `&y=`.
  From it, what each colorway needs for the days so far, with 10% extra, and
  what My Stash holds when signed in. A colorway with a yarn opens its own page
  (YarnNeededColorway: its amount in My Stash), with Back to this list. Done
  saves a weight typed but not saved. The sums are in $lib/utils/yarn-needed.ts.
-->
<script lang="ts">
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import YarnNeedStatus from '#lib/components/YarnNeedStatus.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import { BTN_PRIMARY, FIELD_GROUP } from '#lib/constants/class-constants.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeededColorway } from '#lib/utils/open-yarn-needed.js';
  import { ChevronRightIcon } from '@lucide/svelte';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import {
    inStashText,
    yarnNeededStash,
    type NeedLineWithStash,
  } from '#lib/state/yarn-needed-stash.svelte.js';
  import { gramsFrom, gramsTo } from '#lib/stash/amounts.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { loadStash, STASH_ON } from '#lib/utils/stash-actions.js';
  import { MAX_YARN_SWATCH, YARN_MARGIN } from '#lib/utils/yarn-needed.js';
  import { swatchHint } from '#lib/utils/yarn-swatch.js';
  import { untrack } from 'svelte';

  type WeightUnit = 'g' | 'oz';

  const result = $derived(yarnNeededState.result);
  const measure = $derived(yarnNeededState.measure);
  const swatchUnits = $derived(yarnNeededState.swatchUnits);
  const madeUnits = $derived(yarnNeededState.madeUnits);
  const unitNoun = (count: number) => pluralize(weather.grouping, count);

  // The unit the weight is entered and shown in; starts as grams (owner's choice)
  let weightUnit = $state<WeightUnit>('g');
  let text = $state('');
  let error = $state('');
  // How many units the swatch being entered covers, and whether the field is open
  let enteredUnits = $state(untrack(() => yarnNeededState.swatchUnits));
  let editing = $state(untrack(() => !yarnNeededState.measure));

  const shown = (grams: number | undefined, unit: WeightUnit = weightUnit) =>
    grams
      ? String(Number(gramsTo(grams, unit).toFixed(unit === 'oz' ? 2 : 1)))
      : '';

  // The field follows the stored value when it changes elsewhere (Undo, another
  // project), and a project with none is entered, not summarized. Keyed on the
  // value, so typing (which only writes on Save) isn't undone.
  $effect(() => {
    const grams = measure?.grams;
    const units = measure?.units;
    untrack(() => {
      editing = !grams;
      text = shown(grams);
      error = '';
      enteredUnits = units ?? yarnNeededState.swatchUnits;
    });
  });

  // With nothing entered, the swatch follows the design (its size can change)
  $effect(() => {
    const units = swatchUnits;
    untrack(() => {
      if (!measure) enteredUnits = units;
    });
  });

  // My Stash, for what's short, once there's an estimate to compare
  $effect(() => {
    if (measure) loadStash();
  });

  const maxShown = $derived(
    Number(gramsTo(MAX_YARN_SWATCH, weightUnit).toFixed(0)),
  );

  function changeUnit(next: WeightUnit) {
    const typed = Number(text.trim().replace(',', '.'));
    if (text.trim() && Number.isFinite(typed) && typed > 0)
      text = shown(gramsFrom(typed, weightUnit), next);
    weightUnit = next;
    error = '';
  }

  function save(event?: Event): boolean {
    event?.preventDefault();
    const preview = previews.active;
    if (!preview) return false;
    const typed = text.trim().replace(',', '.');
    const value = Number(typed);
    if (typed === '' || !Number.isFinite(value) || value <= 0) {
      error = 'Enter the weight of your test swatch.';
      return false;
    }
    if (value > maxShown) {
      error = `Enter a weight up to ${maxShown} ${weightUnit}.`;
      return false;
    }
    // To tenths of a gram, as the link holds it, so it comes back the same
    const grams = Math.round(gramsFrom(value, weightUnit) * 10) / 10;
    if (grams <= 0) {
      error = 'That is too small. Enter the weight of your test swatch.';
      return false;
    }
    error = '';
    preview.settings.yarnTest = { grams, units: enteredUnits };
    text = shown(grams);
    editing = false;
    return true;
  }

  // Done: a weight typed and not saved is saved first (an error keeps it
  // open); back to the Project menu when opened from it, else closed
  function finish() {
    if (editing && text.trim() && !save()) return;
    dialog.dismiss();
  }

  const units = $derived(preferences.value.units ?? 'metric');
  // A colorway with a yarn has a page of its own (its amount in My Stash)
  const opens = (line: NeedLineWithStash) => STASH_ON && line.inCatalog;

  function remove() {
    if (previews.active) previews.active.settings.yarnTest = undefined;
  }

  function edit(units: number) {
    if (units !== measure?.units) text = '';
    enteredUnits = units;
    error = '';
    editing = true;
  }

  const days = $derived(result?.days ?? 0);
  const noun = $derived(pluralize(weather.grouping, days));

  // The swatch being entered: the one the design suggests, or the days made
  const isSuggested = $derived(enteredUnits === swatchUnits);
  const hint = $derived(
    swatchHint(
      yarnNeededState.datesFor(swatchUnits, true),
      yarnNeededState.detailFor(swatchUnits),
    ),
  );
  const madeWhich = $derived(
    enteredUnits === madeUnits
      ? `the ${enteredUnits} ${unitNoun(enteredUnits)} you've made`
      : `the first ${enteredUnits} ${unitNoun(enteredUnits)}`,
  );

  // The saved swatch, in words
  const savedFor = $derived(yarnNeededState.savedFor);
  // A saved swatch of days made, and more made since
  const reweigh = $derived(
    !!measure && measure.units > swatchUnits && madeUnits > measure.units,
  );
</script>

<div class="flex flex-col items-start gap-4 px-4 pt-1 text-left">
  <p class="text-pretty">
    Weigh a small test swatch made with your yarn, and this works out about how
    much of each color your project needs. Each amount includes {Math.round(
      YARN_MARGIN * 100,
    )}% extra for tails and tension. Border and joining yarn aren't included.
  </p>

  {#if measure && !editing}
    <div class="flex w-full flex-col gap-1">
      <p class="text-pretty" data-testid="yarn-test-summary">
        <span class="font-semibold"
          >Test swatch: {shown(measure.grams)}
          {weightUnit} for {savedFor}</span
        >
        <span aria-hidden="true">·</span>
        <button type="button" class="link" onclick={() => edit(measure.units)}
          >Edit</button
        >
        <span aria-hidden="true">·</span>
        <button type="button" class="link" onclick={remove}>Remove</button>
      </p>
      {#if reweigh}
        <p class="text-surface-700-300 text-sm text-pretty">
          You've made {madeUnits}
          {unitNoun(madeUnits)} now. Weigh them for a closer estimate.
          <button type="button" class="link" onclick={() => edit(madeUnits)}
            >Update</button
          >
        </p>
      {/if}
    </div>
  {:else}
    <form class="flex w-full max-w-sm flex-col gap-2" onsubmit={save}>
      {#if isSuggested}
        <p id="yarn-test-hint" class="text-pretty">{hint}</p>
        {#if madeUnits > 0 && madeUnits !== swatchUnits}
          <p class="text-surface-700-300 text-sm text-pretty">
            Or weigh the {madeUnits}
            {unitNoun(madeUnits)} you've made and enter that instead.
            <button
              type="button"
              class="link"
              onclick={() => (enteredUnits = madeUnits)}
              >Use the {madeUnits} {unitNoun(madeUnits)}</button
            >
          </p>
        {/if}
      {:else}
        <p id="yarn-test-hint" class="text-pretty">
          Weigh {madeWhich} ({yarnNeededState.datesFor(enteredUnits)}) and enter
          their weight here.
        </p>
        <p class="text-surface-700-300 text-sm text-pretty">
          Or make a smaller test swatch instead.
          <button
            type="button"
            class="link"
            onclick={() => (enteredUnits = swatchUnits)}
            >Use a test swatch</button
          >
        </p>
      {/if}

      <label class="sr-only" for="yarn-test-weight">Test swatch weight</label>
      <div class="flex w-full items-start gap-2">
        <div
          class={[FIELD_GROUP, 'min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto]']}
        >
          <input
            id="yarn-test-weight"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="input min-w-0"
            bind:value={text}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby="yarn-test-hint{error ? ' yarn-test-error' : ''}"
          />
          <select
            class="select w-auto"
            aria-label="Weight unit"
            value={weightUnit}
            onchange={(e) => changeUnit(e.currentTarget.value as WeightUnit)}
          >
            <option value="g">g</option>
            <option value="oz">oz</option>
          </select>
        </div>
        <button type="submit" class="btn btn-sm preset-filled-primary-500"
          >Save</button
        >
      </div>
      {#if error}
        <p id="yarn-test-error" class="text-error-700-300 text-sm" role="alert">
          {error}
        </p>
      {/if}
      {#if measure}
        <p>
          <button
            type="button"
            class="link text-sm"
            onclick={() => (editing = false)}>Cancel</button
          >
        </p>
      {/if}
    </form>
  {/if}

  {#if result && yarnNeededStash.lines.length}
    <div class="flex w-full flex-col gap-2">
      <p class="font-bold">
        {#if yarnNeededState.soFar}
          For the {days} {noun} so far
        {:else}
          For all {days} {noun}
        {/if}
      </p>
      <ul class="-mx-2 flex flex-col" aria-label="Yarn needed by colorway">
        {#each yarnNeededStash.lines as line (line.key)}
          {@const stash = inStashText(line, units)}
          <li>
            {#if opens(line)}
              <button
                type="button"
                class="hover:bg-surface-200-800 focus-visible:ring-primary-600-400 rounded-container flex w-full min-w-0 items-center gap-3 p-2 text-left focus-visible:ring-2 focus-visible:outline-none"
                onclick={() => openYarnNeededColorway(line.key)}
              >
                {@render row(line, stash)}
                <ChevronRightIcon
                  class="icon-sm shrink-0 opacity-50"
                  aria-hidden="true"
                />
              </button>
            {:else}
              <div class="flex min-w-0 items-center gap-3 p-2">
                {@render row(line, stash)}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

<DialogFooter>
  <button type="button" class={BTN_PRIMARY} onclick={finish}>Done</button>
</DialogFooter>

{#snippet row(line: NeedLineWithStash, stash: string | null)}
  <ColorSwatch hex={line.hex} small />
  <span class="flex min-w-0 flex-1 flex-col leading-tight">
    <span class="font-semibold text-pretty break-words">
      {line.name || line.hex}
    </span>
    {#if line.brandName && line.yarnName}
      <span class="text-surface-700-300 text-xs text-pretty">
        {line.brandName} · {line.yarnName}
      </span>
    {/if}
    <YarnNeedStatus {line} compact class="mt-0.5" />
    {#if stash}
      <span class="text-surface-700-300 text-xs">{stash}</span>
    {/if}
  </span>
{/snippet}

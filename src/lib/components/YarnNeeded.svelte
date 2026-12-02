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
  Yarn Needed, in each design's settings: the weight of a test swatch (the
  first unit of the project, or the first few when they're small; or the days
  already made), entered in g or oz, kept in grams with how many units it covers
  in the project's link as `&y=`. From it, what each colorway needs for the days
  so far, with 10% extra, against My Stash when signed in. The sums are in
  $lib/utils/yarn-needed.ts.
-->
<script lang="ts">
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import YarnLines from '#lib/components/YarnLines.svelte';
  import { FIELD_GROUP } from '#lib/constants/class-constants.js';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { yarnNeededStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { gramsFrom, gramsTo, weightUnitFor } from '#lib/stash/amounts.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { loadStash } from '#lib/utils/stash-actions.js';
  import { MAX_YARN_SWATCH, YARN_MARGIN } from '#lib/utils/yarn-needed.js';
  import { swatchHint } from '#lib/utils/yarn-swatch.js';
  import { untrack } from 'svelte';

  type WeightUnit = 'g' | 'oz';

  const result = $derived(yarnNeededState.result);
  const measure = $derived(yarnNeededState.measure);
  const swatchUnits = $derived(yarnNeededState.swatchUnits);
  const madeUnits = $derived(yarnNeededState.madeUnits);
  const unitNoun = (count: number) => pluralize(weather.grouping, count);

  // The unit the weight is entered and shown in; starts as the units preference
  let weightUnit = $state<WeightUnit>(
    untrack(() => weightUnitFor(preferences.value.units ?? 'metric')),
  );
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

  function save(event?: Event) {
    event?.preventDefault();
    const preview = previews.active;
    if (!preview) return;
    const typed = text.trim().replace(',', '.');
    const value = Number(typed);
    if (typed === '' || !Number.isFinite(value) || value <= 0) {
      error = 'Enter the weight of your test swatch.';
      return;
    }
    if (value > maxShown) {
      error = `Enter a weight up to ${maxShown} ${weightUnit}.`;
      return;
    }
    // To tenths of a gram, as the link holds it, so it comes back the same
    const grams = Math.round(gramsFrom(value, weightUnit) * 10) / 10;
    if (grams <= 0) {
      error = 'That is too small. Enter the weight of your test swatch.';
      return;
    }
    error = '';
    preview.settings.yarnTest = { grams, units: enteredUnits };
    text = shown(grams);
    editing = false;
  }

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
  const savedFor = $derived.by(() => {
    if (!measure) return '';
    const dates = yarnNeededState.datesFor(measure.units);
    return measure.units === 1
      ? dates
      : `the first ${measure.units} ${unitNoun(measure.units)} (${dates})`;
  });
  // A saved swatch of days made, and more made since
  const reweigh = $derived(
    !!measure && measure.units > swatchUnits && madeUnits > measure.units,
  );
</script>

<form
  class="preset-outlined-surface-300-700 card flex w-full max-w-2xl flex-col items-start gap-4 p-4"
  onsubmit={save}
>
  <p class="text-2xl font-bold">Yarn Needed</p>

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
    <div class="flex w-full max-w-sm flex-col gap-2">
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
    </div>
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
      <ul class="flex flex-col gap-2" aria-label="Yarn needed by colorway">
        {#each yarnNeededStash.lines as line (line.key)}
          <li class="flex min-w-0 items-center gap-3">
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
              <YarnLines {line} class="mt-0.5" />
            </span>
          </li>
        {/each}
      </ul>
      <p class="text-surface-700-300 text-sm text-pretty">
        Each amount includes {Math.round(YARN_MARGIN * 100)}% extra. Border and
        joining yarn aren't included.
      </p>
    </div>
  {/if}
</form>

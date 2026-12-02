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
  Yarn Needed, in each design's settings: the yarn one day's unit of the design
  takes (entered in the units preference, kept in grams, in the project's link
  as `&y=`), and from it what each colorway needs for the days so far, with 10%
  extra, against My Stash when signed in. The sums are in $lib/utils/yarn-needed.ts.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import YarnDefaultSkeinNote from '#lib/components/YarnDefaultSkeinNote.svelte';
  import YarnNeedStatus from '#lib/components/YarnNeedStatus.svelte';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { yarnNeededStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import {
    formatInStash,
    gramsFrom,
    gramsTo,
    weightUnitFor,
  } from '#lib/stash/amounts.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { loadStash } from '#lib/utils/stash-actions.js';
  import { MAX_YARN_PER_UNIT, YARN_MARGIN } from '#lib/utils/yarn-needed.js';
  import { PackageIcon } from '@lucide/svelte';

  const units = $derived(preferences.value.units ?? 'metric');
  const weightUnit = $derived(weightUnitFor(units));
  const unit = $derived(yarnNeededState.unit);
  const result = $derived(yarnNeededState.result);

  // What the field shows: the stored grams in the units preference, one decimal
  const shown = (grams: number | undefined) =>
    grams ? String(Number(gramsTo(grams, weightUnit).toFixed(1))) : '';
  let text = $state(untrack(() => shown(yarnNeededState.perUnit)));
  let error = $state('');

  // The field follows the stored value when it changes elsewhere (Undo, another
  // project, the units), not while it's being typed in (that only writes on commit)
  $effect(() => {
    const value = shown(yarnNeededState.perUnit);
    untrack(() => {
      text = value;
      error = '';
    });
  });

  // My Stash, for what's short, once there's an estimate to compare
  $effect(() => {
    if (yarnNeededState.perUnit) loadStash();
  });

  const maxShown = $derived(
    Number(gramsTo(MAX_YARN_PER_UNIT, weightUnit).toFixed(0)),
  );

  function commit(event?: Event) {
    event?.preventDefault();
    const preview = previews.active;
    if (!preview) return;
    const typed = text.trim().replace(',', '.');
    if (typed === '') {
      error = '';
      preview.settings.yarnPerUnit = undefined;
      return;
    }
    const value = Number(typed);
    if (!Number.isFinite(value) || value <= 0 || value > maxShown) {
      error = `Enter an amount more than 0 and up to ${maxShown} ${weightUnit}, or leave it empty.`;
      return;
    }
    error = '';
    // To tenths of a gram, as the link holds it, so it comes back the same
    const grams = Math.round(gramsFrom(value, weightUnit) * 10) / 10;
    // Under a tenth of a gram can't be kept
    if (grams <= 0) {
      error = 'That is too small. Enter the weight of yarn used.';
      return;
    }
    if (preview.settings.yarnPerUnit !== grams)
      preview.settings.yarnPerUnit = grams;
    text = shown(grams);
  }

  const days = $derived(result?.days ?? 0);
  const noun = $derived(pluralize(weather.grouping, days));
  const several = $derived((yarnNeededState.testDay?.colors ?? 1) > 1);
</script>

<form
  class="preset-outlined-surface-300-700 card flex w-full max-w-2xl flex-col items-start gap-4 p-4"
  onsubmit={commit}
>
  <p class="text-2xl font-bold">Yarn Needed</p>

  <div class="flex w-full max-w-sm flex-col gap-1">
    <label class="label" for="yarn-per-unit">
      <span class="label-text font-bold">Yarn per {unit} ({weightUnit})</span>
    </label>
    <input
      id="yarn-per-unit"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      class="input"
      placeholder="Optional"
      bind:value={text}
      onchange={commit}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby="yarn-per-unit-hint{error ? ' yarn-per-unit-error' : ''}"
    />
    <p id="yarn-per-unit-hint" class="text-surface-700-300 text-sm text-pretty">
      {#if yarnNeededState.testDayLabel}
        Make {yarnNeededState.testDayLabel} as a test, as it takes about an average
        {unit}: weigh {several ? "each color's" : 'your'} yarn before and after, then
        enter {several ? 'the total used' : 'the difference'}. Leave empty for
        no estimate.
      {:else}
        Enter the yarn one {unit} takes on average, and the project's yarn is worked
        out from it. Leave empty for no estimate.
      {/if}
    </p>
    {#if error}
      <p id="yarn-per-unit-error" class="text-error-700-300 text-sm">{error}</p>
    {/if}
  </div>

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
          {@const held = line.entry
            ? formatInStash(line.entry, line.inStash, units)
            : null}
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
              {#if held && line.short === null}
                <span
                  class="text-surface-700-300 mt-0.5 inline-flex items-center gap-1 text-xs"
                >
                  <PackageIcon class="icon-sm shrink-0" aria-hidden="true" />
                  {held} in My Stash
                </span>
              {/if}
              <YarnDefaultSkeinNote {line} class="mt-0.5" />
            </span>
            <span class="flex shrink-0 flex-col items-end text-right">
              <YarnNeedStatus {line} class="justify-end" />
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

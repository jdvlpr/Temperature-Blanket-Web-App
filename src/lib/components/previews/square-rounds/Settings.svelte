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

<script lang="ts">
  import YarnNeededSummary from '#lib/components/YarnNeededSummary.svelte';
  import { withExtraColorDetails } from '#lib/utils/extra-colors-utils.js';
  import ChangeColor from '#lib/components/modals/ChangeColor.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import SpanYarnColorSelectIcon from '#lib/components/SpanYarnColorSelectIcon.svelte';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { capitalizeFirstLetter } from '#lib/utils/other-utils.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { ArrowRightIcon } from '@lucide/svelte';
  import Preview from './Preview.svelte';
  import { squareRoundsPreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());

  let weatherRoundsPerSquare = $derived(
    squareRoundsPreview.weatherSquares[0].length,
  );

  let weatherRoundsinLastSquare = $derived(
    squareRoundsPreview.weatherSquares[
      squareRoundsPreview.weatherSquares.length - 1
    ].length,
  );

  let extraRounds = $derived.by(() => {
    if (weatherRoundsPerSquare === weatherRoundsinLastSquare) return 0;

    return weatherRoundsinLastSquare;
  });
</script>

<PreviewInfo previewTitle={squareRoundsPreview.name}>
  {#snippet description()}
    <p>
      Each round in a square represents one {weather.grouping}. Squares are
      added from left to right, top to bottom.
    </p>
  {/snippet}
  {#snippet details()}
    {#if squareRoundsPreview.rows}
      <p>
        There are <span class="font-semibold"
          >{squareRoundsPreview.totalSquares}
          total {pluralize('square', squareRoundsPreview.totalSquares)}</span
        >
        (<span class="font-semibold"
          >{squareRoundsPreview.settings.columns}
          {pluralize('column', squareRoundsPreview.settings.columns)}</span
        >
        and
        <span class="font-semibold"
          >{squareRoundsPreview.rows}
          {pluralize('row', squareRoundsPreview.rows)}</span
        >)
        {#if extraRounds}
          , 1 square has <span class="font-semibold">{extraRounds}</span> of
          <span class="font-semibold"
            >{weatherRoundsPerSquare}
            {pluralize('round', weatherRoundsPerSquare)}</span
          > of weather data
        {/if}

        {#if squareRoundsPreview.extraSquares}
          , <span class="font-semibold"
            >{squareRoundsPreview.extraSquares}
            {pluralize('square', squareRoundsPreview.extraSquares)}</span
          >
          {pluralize(
            { singular: 'has', plural: 'have' },
            squareRoundsPreview.extraSquares,
          )} no weather data.
        {/if}
      </p>
      {#if extraRounds || squareRoundsPreview.extraSquares}
        <p class="italic">
          Adjust the <span class="inline font-bold">Layout Settings</span>
          or
          <span class="inline font-bold">Square Settings</span>
          <ArrowRightIcon class="icon-sm relative -top-[2px] inline" />
          <span class="inline font-bold"
            >{capitalizeFirstLetter(weather.grouping)}s Per Square</span
          >
          below to avoid rounds of no weather data.
        </p>
      {/if}
    {/if}
  {/snippet}
</PreviewInfo>

<div class="w-full"><Preview /></div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Layout Settings</p>

  <label class="label">
    <span class="label-text">Size (width)</span>
    <select
      class="select w-fit min-w-[120px]"
      bind:value={squareRoundsPreview.settings.columns}
    >
      {#each Array(weather.data.length), i}
        {@const number = i + 1}
        <option value={number}>
          {number}
          {pluralize('square', number)}
        </option>
      {/each}
    </select>
  </label>

  <div class="flex flex-col items-start">
    <p class="font-bold">Border</p>
    <label class="label max-w-[250px]">
      Use the Last <select
        class="select inline w-fit min-w-[60px]"
        bind:value={squareRoundsPreview.settings.layoutBorder}
      >
        {#each Array(weather.data.length), i}
          <option value={i}>
            {i}
          </option>
        {/each}
      </select>
      {pluralize(
        capitalizeFirstLetter(weather.grouping),
        squareRoundsPreview.settings.layoutBorder,
      )} of Weather Data as {pluralize(
        { singular: 'a', plural: '' },
        squareRoundsPreview.settings.layoutBorder,
      )} Border {pluralize('Round', squareRoundsPreview.settings.layoutBorder)}
    </label>
  </div>
</div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Square Settings</p>

  <label class="label">
    <span class="label-text"
      >{capitalizeFirstLetter(weather.grouping)}s Per Square</span
    >
    <select
      class="select w-fit min-w-[60px]"
      bind:value={squareRoundsPreview.settings.daysPerSquare}
    >
      {#each Array(weather.data.length), i}
        <option value={i + 1}>
          {i + 1}
        </option>
      {/each}
    </select>
  </label>

  <label class="label">
    <span class="label-text">Border Around Each Square</span>
    <select
      class="select w-fit min-w-[120px]"
      bind:value={squareRoundsPreview.settings.squareBorder}
    >
      {#each Array(51), i}
        <option value={i}>
          {i}
          {pluralize('round', i)}
        </option>
      {/each}
    </select>
  </label>

  <button
    class="btn hover:preset-tonal-surface text-left whitespace-pre-wrap"
    title="Choose a Color"
    onclick={() =>
      dialog.trigger({
        type: 'component',
        component: {
          ref: ChangeColor,
          props: {
            ...withExtraColorDetails(
              squareRoundsPreview.settings.additionalRoundsColor,
              squareRoundsPreview.extraColorDetails.accent,
            ),
            onChangeColor: (color: Color) => {
              squareRoundsPreview.settings.additionalRoundsColor =
                color.hex as NonNullable<Color['hex']>;
              squareRoundsPreview.extraColorDetails.accent = color;
              dialog.close();
            },
          },
        },
        options: {
          title: 'Accent Color',
          size: 'large',
        },
      })}
  >
    <SpanYarnColorSelectIcon
      color={squareRoundsPreview.settings.additionalRoundsColor}
    />
    Accent Color (for borders and additional rounds)
  </button>
</div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Round Settings</p>

  <label class="label">
    <span class="label-text"
      >Color Each Round Using the {capitalizeFirstLetter(
        weather.grouping,
      )}'s</span
    >
    <select
      class="select w-fit"
      id="msqs-param"
      bind:value={squareRoundsPreview.settings.selectedTarget}
    >
      {#each targets as { id, label, icon }, keyIndex (keyIndex)}
        <option value={id}>{icon} {label} </option>
      {/each}
    </select>
  </label>
</div>

<YarnNeededSummary />

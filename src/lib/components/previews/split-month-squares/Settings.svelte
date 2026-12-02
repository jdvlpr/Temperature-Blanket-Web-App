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
  import NumberInputButton from '#lib/components/buttons/NumberInputButton.svelte';
  import ChangeColor from '#lib/components/modals/ChangeColor.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import SpanYarnColorSelectIcon from '#lib/components/SpanYarnColorSelectIcon.svelte';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { capitalizeFirstLetter } from '#lib/utils/other-utils.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { SquareDashedIcon } from '@lucide/svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import Preview from './Preview.svelte';
  import { splitMonthSquaresPreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.flatMap((n) => n.targets));
</script>

<PreviewInfo previewTitle={splitMonthSquaresPreview.name}>
  {#snippet description()}
    <p>
      Each square represents one month. Months are added from left to right, top
      to bottom. Each round in a square represents one day, starting with the
      first of the month in the center of the square. Each round is split in
      half to represent two different weather parameters. Months with fewer days
      have extra rounds added, so that each square has the same number of
      rounds.
    </p>
  {/snippet}
  {#snippet details()}
    {#if splitMonthSquaresPreview.details}
      <p>
        There are <span class="font-semibold"
          >{splitMonthSquaresPreview.weatherMonths.length} month
          {pluralize(
            'square',
            splitMonthSquaresPreview.weatherMonths.length,
          )}</span
        >. Each month square has
        <span class="font-semibold"
          >{splitMonthSquaresPreview.details.roundsPerSquare} total rounds</span
        >.
      </p>
    {/if}
  {/snippet}
</PreviewInfo>

<div class="w-full"><Preview /></div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Layout Settings</p>

  <label class="label">
    <span class="label-text">Size (width x height)</span>
    <select
      class="select w-fit min-w-[80px]"
      id="smsq-dimensions"
      bind:value={splitMonthSquaresPreview.settings.dimensions}
    >
      {#each splitMonthSquaresPreview.possibleDimensions as value, keyIndex (keyIndex)}
        {@const [width, height] = value.split('x')}
        <option {value}
          >{width}
          {pluralize('month', +width)} x {height}
          {pluralize('month', +height)}</option
        >
      {/each}
    </select>
  </label>
</div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Square Settings</p>

  <NumberInputButton
    bind:value={splitMonthSquaresPreview.settings.additionalRoundsPerSquare}
    title="Additional Rounds Per Square"
    min={0}
    icon={SquareDashedIcon}
  />

  <button
    class="btn hover:preset-tonal-surface text-left whitespace-pre-wrap"
    title="Choose a color for any additional rounds"
    onclick={() =>
      dialog.trigger({
        type: 'component',
        component: {
          ref: ChangeColor,
          props: {
            ...withExtraColorDetails(
              splitMonthSquaresPreview.settings.additionalRoundsColor,
              splitMonthSquaresPreview.extraColorDetails.accent,
            ),
            onChangeColor: (color: Color) => {
              splitMonthSquaresPreview.settings.additionalRoundsColor =
                color.hex as NonNullable<Color['hex']>;
              splitMonthSquaresPreview.extraColorDetails.accent = color;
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
      color={splitMonthSquaresPreview.settings.additionalRoundsColor}
    />
    Accent Color (for additional rounds)
  </button>
</div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Round Settings</p>
  <label class="label">
    <span class="label-text"
      >Color Left Side Using the {capitalizeFirstLetter(
        weather.grouping,
      )}'s</span
    >
    <select
      class="select w-fit"
      id="smsq-left-params"
      bind:value={splitMonthSquaresPreview.settings.leftTarget}
    >
      {#each targets as { id, label, icon }, keyIndex (keyIndex)}
        <option value={id}>{icon} {label}</option>
      {/each}
    </select>
  </label>

  <label class="label">
    <span class="label-text"
      >Color Right Side Using the {capitalizeFirstLetter(
        weather.grouping,
      )}'s</span
    >
    <select
      class="select w-fit"
      id="smsq-right-params"
      bind:value={splitMonthSquaresPreview.settings.rightTarget}
    >
      {#each targets as { id, label, icon }, keyIndex (keyIndex)}
        <option value={id}>{icon} {label}</option>
      {/each}
    </select>
  </label>
</div>

<YarnNeededSummary />

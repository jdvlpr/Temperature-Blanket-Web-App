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
  import ToggleSwitch from '#lib/components/buttons/ToggleSwitch.svelte';
  import ChangeColor from '#lib/components/modals/ChangeColor.svelte';
  import SquareDesigner from '#lib/components/modals/SquareDesigner.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import { calendarPreview } from '#lib/components/previews/calendar/state.svelte.js';
  import SpanYarnColorSelectIcon from '#lib/components/SpanYarnColorSelectIcon.svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import type { SecondaryTarget } from '#lib/types/preview-types.js';
  import type { WeatherParam } from '#lib/types/gauge-types.js';
  import { DAYS_OF_THE_WEEK } from '#lib/constants/weather-constants.js';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { SquareSquareIcon } from '@lucide/svelte';
  import Preview from './Preview.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());

  // let factors = $derived(getFactors({ length: calendarPreview.months.length }));

  // let possibleDimensions = $derived(getPossibleDimensions({ factors }));

  function handelOkaySquareDesigner(e: {
    squareSize: number;
    primaryTarget: unknown;
    secondaryTargets: unknown;
    primaryTargetAsBackup: number;
  }) {
    calendarPreview.settings = {
      ...calendarPreview.settings,
      squareSize: e.squareSize,
      primaryTarget: e.primaryTarget as WeatherParam['id'],
      secondaryTargets: Array.isArray(e.secondaryTargets)
        ? (e.secondaryTargets as SecondaryTarget[])
        : [],
      primaryTargetAsBackup: e.primaryTargetAsBackup,
    };
  }
</script>

<PreviewInfo previewTitle={calendarPreview.name}>
  {#snippet description()}
    <p>Squares are arranged in a calendar-like grid, grouped by month.</p>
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
      class="select w-fit min-w-[210px]"
      bind:value={calendarPreview.settings.dimensions}
    >
      {#each calendarPreview.possibleDimensions as value, keyIndex (keyIndex)}
        {@const [width, height] = value.split('x')}
        <option {value}
          >{width}
          {pluralize('month', +width)} x {height}
          {pluralize('month', +height)}</option
        >
      {/each}
    </select>
  </label>

  <ToggleSwitch
    bind:checked={calendarPreview.settings.monthPadding}
    label="Space around months"
  />

  <label class="label">
    <span class="label-text">Weeks Start On</span>
    <select
      class="select w-fit"
      bind:value={calendarPreview.settings.weekStartCode}
      onchange={() => {
        if (weather.grouping === 'week')
          weather.monthGroupingStartDay =
            calendarPreview.settings.weekStartCode;
      }}
    >
      {#each DAYS_OF_THE_WEEK as { value, label }, keyIndex (keyIndex)}
        <option {value}>{label}</option>
      {/each}
    </select>
  </label>
</div>
<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Square Settings</p>

  <button
    class="btn hover:preset-tonal-surface"
    title="Edit Square Design"
    onclick={async () => {
      dialog.trigger({
        type: 'component',
        component: {
          ref: SquareDesigner,
          props: {
            targets,
            squareSize: calendarPreview.settings.squareSize,
            primaryTarget: calendarPreview.settings.primaryTarget,
            secondaryTargets: $state.snapshot(
              calendarPreview.settings.secondaryTargets,
            ),
            primaryTargetAsBackup:
              calendarPreview.settings.primaryTargetAsBackup,
            onOkay: handelOkaySquareDesigner,
          },
        },
        options: { title: 'Customize Square Design' },
      });
    }}
  >
    <SquareSquareIcon />
    Customize Square Design</button
  >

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
              calendarPreview.settings.additionalSquaresColor,
              calendarPreview.extraColorDetails.accent,
            ),
            onChangeColor: (color: Color) => {
              calendarPreview.settings.additionalSquaresColor =
                color.hex as NonNullable<Color['hex']>;
              calendarPreview.extraColorDetails.accent = color;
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
      color={calendarPreview.settings.additionalSquaresColor}
    />
    Accent Color (for additional squares)
  </button>

  <label class="label">
    <span class="label-text">Border Size</span>
    <select
      class="select w-fit min-w-[110px]"
      bind:value={calendarPreview.settings.joinStitches}
    >
      {#each Array(11) as _, i (i)}
        <option value={i}>
          {#if i === 0}
            None
          {:else}
            {i}
            {pluralize('round', i)}
          {/if}
        </option>
      {/each}
    </select>
  </label>

  {#if calendarPreview.settings.joinStitches > 0}
    <button
      class="btn hover:preset-tonal-surface text-left whitespace-pre-wrap"
      title="Choose a color for the border stitches around each square"
      onclick={() =>
        dialog.trigger({
          type: 'component',
          component: {
            ref: ChangeColor,
            props: {
              ...withExtraColorDetails(
                calendarPreview.settings.joinColor,
                calendarPreview.extraColorDetails.border,
              ),
              onChangeColor: (color: Color) => {
                calendarPreview.settings.joinColor = color.hex as NonNullable<
                  Color['hex']
                >;
                calendarPreview.extraColorDetails.border = color;
                dialog.close();
              },
            },
          },
          options: {
            title: 'Border Color',
            size: 'large',
          },
        })}
    >
      <SpanYarnColorSelectIcon color={calendarPreview.settings.joinColor} />
      Border Color
    </button>
  {/if}
</div>

<YarnNeededSummary />

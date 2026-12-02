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
  import SquareDesigner from '#lib/components/modals/SquareDesigner.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import SpanYarnColorSelectIcon from '#lib/components/SpanYarnColorSelectIcon.svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import type { SecondaryTarget } from '#lib/types/preview-types.js';
  import type { WeatherParam } from '#lib/types/gauge-types.js';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { SquareDashedIcon, SquareSquareIcon } from '@lucide/svelte';
  import Preview from './Preview.svelte';
  import { squaresPreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());

  function handelOkaySquareDesigner(e: {
    squareSize: number;
    primaryTarget: unknown;
    secondaryTargets: unknown;
    primaryTargetAsBackup: boolean;
  }) {
    squaresPreview.settings = {
      ...squaresPreview.settings,
      squareSize: e.squareSize,
      primaryTarget: e.primaryTarget as WeatherParam['id'],
      secondaryTargets: Array.isArray(e.secondaryTargets)
        ? (e.secondaryTargets as SecondaryTarget[])
        : [],
      primaryTargetAsBackup: e.primaryTargetAsBackup,
    };
  }
</script>

<PreviewInfo previewTitle={squaresPreview.name}>
  {#snippet description()}
    <p>
      Each square represents one {weather.grouping}. Squares are added from left
      to right, top to bottom.
    </p>
  {/snippet}
  {#snippet details()}
    {#if squaresPreview.details}
      <p>
        There are <span class="font-semibold"
          >{squaresPreview.squaresTotalCount} total {pluralize(
            'square',
            squaresPreview.squaresTotalCount,
          )}</span
        >
        in
        <span class="font-semibold"
          >{squaresPreview.details.rows}
          {pluralize('row', squaresPreview.details.rows)}</span
        >{#if squaresPreview.details.additionalSquares}.
          <span class="font-semibold"
            >{squaresPreview.details.additionalSquares}
            {pluralize(
              'square',
              squaresPreview.details.additionalSquares,
            )}</span
          > have no weather data
        {/if}.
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
    <span class="label-text">Size (width)</span>
    <select
      class="select w-fit min-w-[120px]"
      bind:value={squaresPreview.settings.columns}
    >
      {#each Array(300) as _, i (i)}
        {@const number = i + 1}
        <option value={number}>
          {number}
          {pluralize('square', number)}
        </option>
      {/each}
    </select>
  </label>

  <label class="label">
    <span class="label-text">Squares at Beginning</span>
    <select
      class="select w-fit min-w-[60px]"
      bind:value={squaresPreview.settings.squaresAtBeginning}
    >
      {#each Array(51) as _, i (i)}
        <option value={i}>
          {i}
        </option>
      {/each}
    </select>
  </label>

  <label class="label">
    <span class="label-text">Squares Between Months</span>
    <select
      class="select w-fit min-w-[60px]"
      bind:value={squaresPreview.settings.squaresBetweenMonthsCount}
    >
      {#each Array(51) as _, i (i)}
        <option value={i}>
          {i}
        </option>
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
    onclick={() =>
      dialog.trigger({
        type: 'component',
        component: {
          ref: SquareDesigner,
          props: {
            targets,
            squareSize: squaresPreview.settings.squareSize,
            primaryTarget: squaresPreview.settings.primaryTarget,
            secondaryTargets: $state.snapshot(
              squaresPreview.settings.secondaryTargets,
            ),
            primaryTargetAsBackup:
              squaresPreview.settings.primaryTargetAsBackup,
            onOkay: handelOkaySquareDesigner,
          },
        },
        options: { title: 'Customize Square Design' },
      })}
  >
    <SquareSquareIcon />
    Customize Square Design
  </button>

  {#if squaresPreview.details?.additionalSquares || squaresPreview.settings?.squaresBetweenMonthsCount}
    <button
      class="btn hover:preset-tonal-surface text-left whitespace-pre-wrap"
      title="Choose a color for any additional squares"
      onclick={() =>
        dialog.trigger({
          type: 'component',
          component: {
            ref: ChangeColor,
            props: {
              ...withExtraColorDetails(
                squaresPreview.settings.additionalSquaresColor,
                squaresPreview.extraColorDetails.accent,
              ),
              onChangeColor: (color: Color) => {
                squaresPreview.settings.additionalSquaresColor =
                  color.hex as NonNullable<Color['hex']>;
                squaresPreview.extraColorDetails.accent = color;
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
        color={squaresPreview.settings.additionalSquaresColor}
      />
      Accent Color (for additional squares)
    </button>
  {/if}

  <label class="label">
    <span class="label-text">Border Size</span>
    <select
      class="select w-fit min-w-[110px]"
      bind:value={squaresPreview.settings.joinStitches}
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

  {#if squaresPreview.settings.joinStitches > 0}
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
                squaresPreview.settings.joinColor,
                squaresPreview.extraColorDetails.border,
              ),
              onChangeColor: (color: Color) => {
                squaresPreview.settings.joinColor = color.hex as NonNullable<
                  Color['hex']
                >;
                squaresPreview.extraColorDetails.border = color;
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
      <SquareDashedIcon />
      Border Color
    </button>
  {/if}
</div>

<YarnNeededSummary />

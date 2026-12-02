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
  import type { Color } from '#lib/types/yarn-types.js';
  import Preview from './Preview.svelte';
  import { continuousSquarePreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());
</script>

{#if continuousSquarePreview.details?.rounds}
  <PreviewInfo previewTitle={continuousSquarePreview.name}>
    {#snippet description()}
      <p>
        Starting from the center, stitches are added in a clockwise square
        pattern. Possible crochet patterns: Granny Square, Moss Stitch/Linen
        Stitch Square.
      </p>
    {/snippet}
    {#snippet details()}
      <p>
        There are <span class="font-semibold"
          >{continuousSquarePreview.details.rounds}
          rounds</span
        >
        with
        <span class="font-semibold"
          >{continuousSquarePreview.details.countOfAdditionalStitches} additional
          {pluralize(
            'stitch',
            continuousSquarePreview.details.countOfAdditionalStitches,
            'es',
          )}</span
        >.
      </p>
    {/snippet}
  </PreviewInfo>
{/if}

<div class="w-full"><Preview /></div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Settings</p>

  <label class="label">
    <span class="label-text"
      >Color Stitches Using the {capitalizeFirstLetter(
        weather.grouping,
      )}'s</span
    >
    <select
      class="select w-fit"
      id="cosq-param"
      bind:value={continuousSquarePreview.settings.selectedTarget}
    >
      {#each targets as { id, label, icon }, keyIndex (keyIndex)}
        <option value={id}>{icon} {label} </option>
      {/each}
    </select>
  </label>

  <NumberInputButton
    bind:value={continuousSquarePreview.settings.stitchesPerDay}
    title="Stitches Per {capitalizeFirstLetter(weather.grouping)}"
  />

  {#if continuousSquarePreview.details}
    {#if continuousSquarePreview.details.countOfAdditionalStitches}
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
                  continuousSquarePreview.settings.extrasColor,
                  continuousSquarePreview.extraColorDetails.accent,
                ),
                onChangeColor: (color: Color) => {
                  continuousSquarePreview.settings.extrasColor =
                    color.hex as NonNullable<Color['hex']>;
                  continuousSquarePreview.extraColorDetails.accent = color;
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
          color={continuousSquarePreview.settings.extrasColor}
        />
        Accent Color (for additional stitches)
      </button>
    {/if}
  {/if}
</div>

<YarnNeededSummary />

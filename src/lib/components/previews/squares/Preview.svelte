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
  import Spinner from '#lib/components/Spinner.svelte';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import type { WeatherParam } from '#lib/types/gauge-types.js';
  import { getColorInfo } from '#lib/utils/color-utils.js';
  import {
    getSquareSectionTargetIds,
    showPreviewImageWeatherDetails,
  } from '#lib/utils/preview-utils.svelte.js';
  import { runPreview } from '#lib/utils/function-utils.svelte.js';
  import { fallsBackToPrimary } from '#lib/utils/section-backup.js';
  import { squaresPreview, type SquaresSection } from './state.svelte';

  let width = $state(squaresPreview.width);

  let height = $state(squaresPreview.height);

  const squareSectionsCount = $derived(
    squaresPreview.settings.squareSize * squaresPreview.settings.squareSize,
  );

  const squareSectionTargetIds = $derived(
    getSquareSectionTargetIds(
      squareSectionsCount,
      squaresPreview.settings.primaryTarget,
      squaresPreview.settings.secondaryTargets,
    ),
  );

  runPreview(() => {
    // Get the target IDs for each square section
    let row = 0;
    const sections: SquaresSection[][] = [];
    let isWeatherSquare: boolean;
    let dayIndex = 0;

    // Loop through each square
    for (
      let squareIndex = 0, column = 0;
      squareIndex < squaresPreview.squaresTotalCount;
      squareIndex++, column++
    ) {
      if (
        squareIndex % squaresPreview.settings.columns === 0 &&
        squareIndex !== 0
      ) {
        // Start a new row
        column = 0;
        row++;
      }
      let square: SquaresSection[] = [];

      // Check if the square is a weather square or an additional square
      isWeatherSquare =
        !squaresPreview.additionalSquaresIndexes.includes(squareIndex);

      // ***
      //  Calculate the starting coordinates of the square
      // ***

      //  offset the square x position if it has a border
      const xJoinOffset =
        squaresPreview.settings.joinStitches *
          2 *
          squaresPreview.SQUARE_SECTION_SIZE *
          column +
        squaresPreview.settings.joinStitches *
          squaresPreview.SQUARE_SECTION_SIZE;

      const xStart =
        column *
          (squaresPreview.settings.squareSize *
            squaresPreview.SQUARE_SECTION_SIZE) +
        xJoinOffset;

      //  offset the square y position if it has a border
      const yJoinOffset =
        squaresPreview.settings.joinStitches *
          2 *
          squaresPreview.SQUARE_SECTION_SIZE *
          row +
        squaresPreview.settings.joinStitches *
          squaresPreview.SQUARE_SECTION_SIZE;

      const yStart =
        row *
          (squaresPreview.settings.squareSize *
            squaresPreview.SQUARE_SECTION_SIZE) +
        yJoinOffset;

      // Loop through each square section
      for (
        let squareSectionIndex = 0, x = xStart, y = yStart;
        squareSectionIndex < squareSectionsCount;
        squareSectionIndex++
      ) {
        let color: Color['hex'];

        if (isWeatherSquare) {
          // Get the weather data for the current day
          let targetId: WeatherParam['id'] =
            squareSectionTargetIds[squareSectionIndex];
          let value = weather.getWeatherValue({ dayIndex, param: targetId });

          // Missing, or rain or snow with none: the primary target as a backup
          if (
            squaresPreview.settings.primaryTargetAsBackup &&
            fallsBackToPrimary(targetId, value)
          ) {
            targetId = squaresPreview.settings.primaryTarget;
            value = weather.getWeatherValue({ dayIndex, param: targetId });
          }

          // Get the color based on the gauge ID and value
          color = getColorInfo({ param: targetId, value }).hex as NonNullable<
            Color['hex']
          >;
        } else {
          // Use the additional squares color
          color = squaresPreview.settings.additionalSquaresColor;
        }

        // Add the square section to the square array
        square.push({
          isWeatherSquare,
          dayIndex,
          color,
          x,
          y,
        });

        // Calculate the coordinates for the next square section
        if (
          (squareSectionIndex + 1) % squaresPreview.settings.squareSize === 0 &&
          squareSectionIndex !== 0
        ) {
          x = xStart;
          y += squaresPreview.SQUARE_SECTION_SIZE;
        } else {
          x += squaresPreview.SQUARE_SECTION_SIZE;
        }
      }

      // Add the square to the sections array
      sections.push(square);

      // Increment the day index if it's a weather square
      if (isWeatherSquare) dayIndex++;
    }
    width = squaresPreview.width;
    height = squaresPreview.height;
    squaresPreview.sections = sections;
  });
</script>

{#if !squaresPreview.sections.length}
  <div class="inline-flex h-[80svh] w-full items-center justify-center">
    <Spinner />
  </div>
{:else}
  <svg
    id="preview-svg-image"
    class="mx-auto max-h-[80svh]"
    aria-hidden="true"
    viewBox="0 0 {width} {height}"
    bind:this={squaresPreview.svg}
    onclick={(e) => {
      if (!(e.target instanceof SVGElement)) return;
      if (e.target.tagName !== 'rect') return;
      const group = e.target.parentElement;
      if (!group || group.tagName !== 'g') return;

      if (group.dataset.isweathersquare === 'true') {
        const dayIndex = group.dataset.dayindex;
        if (dayIndex !== undefined) {
          weather.currentIndex = +dayIndex;
          showPreviewImageWeatherDetails(squaresPreview.targets);
        }
      }
    }}
  >
    {#each squaresPreview.sections as square, keyIndex (keyIndex)}
      <g
        data-isweathersquare={square[0].isWeatherSquare}
        data-dayindex={square[0].dayIndex}
      >
        {#each square as { color, x, y }, keyIndex (keyIndex)}
          <rect
            width={squaresPreview.SQUARE_SECTION_SIZE}
            height={squaresPreview.SQUARE_SECTION_SIZE}
            fill={color}
            {x}
            {y}
          />
        {/each}
        {#if squaresPreview.settings.joinStitches > 0}
          <rect
            width={squaresPreview.SQUARE_SECTION_SIZE *
              squaresPreview.settings.squareSize +
              squaresPreview.settings.joinStitches *
                squaresPreview.SQUARE_SECTION_SIZE}
            height={squaresPreview.SQUARE_SECTION_SIZE *
              squaresPreview.settings.squareSize +
              squaresPreview.settings.joinStitches *
                squaresPreview.SQUARE_SECTION_SIZE}
            stroke-width={squaresPreview.SQUARE_SECTION_SIZE *
              squaresPreview.settings.joinStitches}
            stroke={squaresPreview.settings.joinColor}
            fill="none"
            x={square[0].x -
              (squaresPreview.SQUARE_SECTION_SIZE *
                squaresPreview.settings.joinStitches) /
                2}
            y={square[0].y -
              (squaresPreview.SQUARE_SECTION_SIZE *
                squaresPreview.settings.joinStitches) /
                2}
          />
        {/if}
      </g>
    {/each}
  </svg>
{/if}

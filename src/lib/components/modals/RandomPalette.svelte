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
  import PaletteStripEditor from '#lib/components/PaletteStripEditor.svelte';
  import DefaultYarnSuggestion from '#lib/components/DefaultYarnSuggestion.svelte';
  import { yarnUses } from '#lib/storage/yarn-uses.svelte.js';
  import SelectNumberOfColors from '#lib/components/SelectNumberOfColors.svelte';
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import Spinner from '#lib/components/Spinner.svelte';
  import SaveAndCloseButtons from '#lib/components/modals/SaveAndCloseButtons.svelte';
  import ToggleSwitch from '#lib/components/buttons/ToggleSwitch.svelte';
  import {
    ensureYarnData,
    getColorwaysWithAffiliateLinks,
  } from '#lib/data/yarns/colorways.svelte.js';
  import {
    stashPool,
    stashPoolAvailability,
    stashRandomSizeNote,
  } from '#lib/stash/match.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { STASH_ON } from '#lib/utils/stash-actions.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import SortSelectMenu from '#lib/components/SortSelectMenu.svelte';
  import {
    getSortedPalette,
    PALETTE_SORTS,
    reverseColors,
  } from '#lib/utils/color-utils.js';
  import { pickRandomFromArray } from '#lib/utils/number-utils.js';
  import { getColorways } from '#lib/utils/yarn-utils.js';
  import { ShuffleIcon } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import SelectYarnWeight from '../SelectYarnWeight.svelte';

  let { numberOfColors, updateGauge } = $props();

  let yarnDataReady = $state(false);
  /** My Stash and the catalog have loaded, so it can be used */
  let stashReady = $state(false);
  onMount(() => {
    ensureYarnData().then(() => {
      yarnDataReady = true;
    });
    if (STASH_ON && myStash.signedIn)
      myStash
        .load()
        .then(() => (stashReady = true))
        .catch(() => {
          // The catalog didn't load: My Stash stays unavailable, with its reason
        });
  });

  /** Use My Stash was asked for (see `usingStash`) */
  let useStash = $state(false);
  // Whether random colors can come from My Stash, and if not, why
  const stashChoice = $derived(
    stashPoolAvailability({
      signedIn: myStash.signedIn,
      ready: stashReady && myStash.ready,
      yarns: myStash.yarns,
    }),
  );
  /** Colors come from My Stash: asked for, and still possible */
  const usingStash = $derived(useStash && stashChoice.available);
  const stashDetails = $derived.by(() => {
    if (!stashChoice.available) return stashChoice.reason;
    const owned = `${stashChoice.count.toLocaleString()} ${stashChoice.count === 1 ? 'colorway' : 'colorways'} you own`;
    return usingStash
      ? `Picking from the ${owned}.`
      : `Pick from the ${owned}, instead of a yarn.`;
  });
  const stashSizeNote = $derived(
    usingStash
      ? stashRandomSizeNote(
          stashChoice.available ? stashChoice.count : 0,
          numberOfColors,
        )
      : null,
  );

  let debounceTimer: number | undefined;
  const debounce = (callback: () => void, time: number) => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(callback, time);
  };

  let randomPalette: Color[] = $state([]);
  let selectedBrandId = $state<string | undefined>();
  let selectedYarnId = $state<string | undefined>();
  let selectedYarnWeightId = $state('');
  /** Each new palette is sorted this way, or left as picked */
  const RANDOM_PALETTE_SORTS = [
    { value: 'none', label: 'None', details: 'In the order picked' },
    ...PALETTE_SORTS,
  ] as const;

  let sortColors =
    $state<(typeof RANDOM_PALETTE_SORTS)[number]['value']>('light-to-dark');
  /** The sort the other way round (not None); stays on across sorts */
  let reversed = $state(false);

  const canReverse = (sort: string) => sort !== 'none';

  /** Colors in the chosen sort, the other way round if asked */
  function sortPalette(palette: Color[]) {
    const sorted = getSortedPalette({ palette, sortColors });
    return reversed && canReverse(sortColors) ? reverseColors(sorted) : sorted;
  }

  function getRandomColors() {
    debounce(() => {
      // colorways is empty until the lazy-loaded yarn dataset resolves;
      // bail out instead of generating colors with missing hex values
      if (!colorways.length) return;

      const tempYarnColorways: Color[] = [];

      // Create a set of existing color hex values for faster lookup
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const existingColorways = new Set();

      const colorwaysLength = colorways.length;

      // Generate new yarn colorways until the desired number is reached
      while (tempYarnColorways.length < numberOfColors) {
        // Check if the current index has a locked color
        const currentIndex = tempYarnColorways.length;
        let color: Color;
        const lockedColor = randomPalette[currentIndex];
        if (lockedColor?.locked) {
          // Use the locked color instead of a random one
          color = lockedColor;
          const colorId = `${color.hex}-${color.name}-${color.brandId}-${color.yarnId}`;
          tempYarnColorways.push(color);
          existingColorways.add(colorId);
        } else {
          // Get a random color from the colorways array
          color = {
            ...pickRandomFromArray<Color>({
              array: colorways,
            }),
          };
          color.locked = false;
          const colorId = `${color.hex}-${color.name}-${color.brandId}-${color.yarnId}`;
          if (!existingColorways.has(colorId)) {
            // Add new colorway to the temporary array and update the set
            tempYarnColorways.push(color);
            existingColorways.add(colorId);
          } else if (
            numberOfColors > colorwaysLength &&
            tempYarnColorways.length >= colorwaysLength
          ) {
            // If the desired number of colors is greater than available colorways,
            // duplicate existing colorways until the desired number is reached
            tempYarnColorways.push(color);
          }
        }
      }
      randomPalette = sortPalette(tempYarnColorways);
    }, 10);
  }
  let colorways = $derived(
    usingStash
      ? stashPool(myStash.yarns, getColorwaysWithAffiliateLinks())
      : getColorways({
          selectedBrandId,
          selectedYarnId,
          selectedYarnWeightId,
        }),
  );

  $effect(() => {
    void selectedBrandId;
    void selectedYarnId;
    void selectedYarnWeightId;
    void numberOfColors;
    void yarnDataReady;
    void usingStash;
    getRandomColors();
  });
</script>

<svelte:window
  onkeydown={(e) => {
    if (
      e.target instanceof HTMLElement &&
      (e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TD' ||
        e.target.tagName === 'SELECT' ||
        e.target.tagName === 'BUTTON')
    )
      return;
    if (e.key === 'r') {
      getRandomColors();
    }
  }}
/>

<div class="px-4 pt-2 pb-2 sm:pb-4">
  <div class="grid w-full grid-cols-12 items-end justify-center gap-4">
    {#if STASH_ON}
      <!-- A disabled switch says why in its own text, so screen readers hear
      the reason with the name -->
      <div class="order-1 col-span-full w-full">
        <ToggleSwitch
          label="Use My Stash"
          details={stashDetails}
          disabled={!stashChoice.available}
          checked={usingStash}
          onchange={(e) =>
            (useStash = (e.currentTarget as HTMLInputElement).checked)}
        />
        {#if stashSizeNote}
          <p class="text-surface-700-300 px-4 pt-1 text-sm" role="status">
            {stashSizeNote}
          </p>
        {/if}
      </div>
    {/if}

    {#if !usingStash}
      <div
        class="order-1 col-span-full w-full md:col-span-9"
        class:md:col-span-full={!!selectedBrandId && !!selectedYarnId}
      >
        <SelectYarn
          bind:selectedBrandId
          bind:selectedYarnId
          {selectedYarnWeightId}
        />
      </div>

      <DefaultYarnSuggestion
        {selectedBrandId}
        {selectedYarnId}
        class="order-2 col-span-full md:order-3"
      />
    {/if}

    {#if yarnDataReady && !usingStash}
      {#key selectedBrandId}
        <div
          class="order-3 col-span-full w-full md:order-2 md:col-span-3"
          class:hidden={!!selectedBrandId && !!selectedYarnId}
        >
          <SelectYarnWeight {selectedBrandId} bind:selectedYarnWeightId />
        </div>
      {/key}
    {/if}

    <div class="order-5 col-span-full justify-self-start sm:col-span-3">
      <SelectNumberOfColors
        {numberOfColors}
        max={99}
        onchange={(e) =>
          (numberOfColors = +(e.target as HTMLSelectElement).value)}
      />
    </div>

    <div class="order-6 col-span-full sm:col-span-4">
      <SortSelectMenu
        options={RANDOM_PALETTE_SORTS}
        current={sortColors}
        {canReverse}
        {reversed}
        onsort={(sort) => {
          sortColors = sort;
          randomPalette = sortPalette(randomPalette);
        }}
        onreverse={(value) => {
          reversed = value;
          if (canReverse(sortColors))
            randomPalette = reverseColors(randomPalette);
        }}
      />
    </div>

    <button
      class="btn preset-filled order-7 col-span-full sm:col-span-4 sm:col-start-9"
      title="Generate Random Colors (r)"
      onclick={() => {
        getRandomColors();
      }}
    >
      <ShuffleIcon />
      Randomize
    </button>
  </div>
</div>

<SaveAndCloseButtons
  disabled={!yarnDataReady}
  onSave={() => {
    if (!usingStash) yarnUses.record(selectedBrandId, selectedYarnId);
    updateGauge({
      _colors: randomPalette.map((color) => {
        delete color.locked;
        delete color.id;
        return color;
      }),
    });
    dialog.close();
  }}
  onClose={dialog.close}
>
  {#snippet above()}
    <div class="sm:pt-2">
      {#if !yarnDataReady}
        <div class="mx-auto my-6">
          <Spinner />
        </div>
      {:else}
        <PaletteStripEditor
          bind:colors={randomPalette}
          lockable
          onchange={(colors) => (numberOfColors = colors.length)}
        />
      {/if}
    </div>
  {/snippet}
</SaveAndCloseButtons>

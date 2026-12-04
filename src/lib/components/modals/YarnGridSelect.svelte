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
  Choose yarn colorways from the catalog, laid out like the Yarn Colorway
  Finder: Yarn, Yarn Weight and Colorway Name, then one View menu
  (ListOptions: Sort, Display, and In My Stash as a filter) over the
  colorways as cards or rows, with Show More. With `matchHex`, every colorway shows its match and
  Best match comes first. `limit` keeps just the last one chosen.
-->
<script lang="ts">
  import { FIELD_GROUP } from '#lib/constants/class-constants.js';
  import DefaultYarnSuggestion from '#lib/components/DefaultYarnSuggestion.svelte';
  import FilterChips from '#lib/components/FilterChips.svelte';
  import ListOptions, {
    type ListFilter,
  } from '#lib/components/buttons/ListOptions.svelte';
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import SelectYarnWeight from '#lib/components/SelectYarnWeight.svelte';
  import Spinner from '#lib/components/Spinner.svelte';
  import ToTopButton from '#lib/components/buttons/ToTopButton.svelte';
  import ColorwayCards from '#lib/components/yarn-colorways/ColorwayCards.svelte';
  import ColorwayRows from '#lib/components/yarn-colorways/ColorwayRows.svelte';
  import NoStashMatches from '#lib/components/yarn-colorways/NoStashMatches.svelte';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { STASH_ON, loadStash, stashRef } from '#lib/utils/stash-actions.js';
  import {
    canReverse,
    colorwaySortOptions,
    defaultColorwaySort,
    sortColorways,
    withDeltas,
    type ColorwaySort,
  } from '#lib/components/yarn-colorways/colorway-utils.js';
  import { YARN_COLORWAYS_PER_PAGE } from '#lib/constants/color-constants.js';
  import { ensureYarnData } from '#lib/data/yarns/colorways.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { getColorways } from '#lib/utils/yarn-utils.js';
  import { PackageIcon, PlusIcon, SearchIcon, XIcon } from '@lucide/svelte';
  import { onMount } from 'svelte';

  interface Props {
    selectedBrandId?: string;
    selectedYarnId?: string;
    search?: string;
    selectedColors: Color[];
    limit?: boolean;
    /** A color to match colorways to, or '' for none */
    matchHex?: string;
    /** The sort to start with when no color is searched */
    defaultSort?: ColorwaySort;
    onClickScrollToTop: () => void;
    onSelection?: (colors: Color[]) => void;
    scrollToTopButtonBottom?: string;
    /** Offers Find Similar Colors in each colorway's ⋮ menu: sets the color search */
    onfindsimilar?: (colorway: Color) => void;
  }

  let {
    selectedBrandId = $bindable(''),
    selectedYarnId = $bindable(''),
    search = $bindable(''),
    selectedColors = $bindable(),
    limit = false,
    matchHex = '',
    defaultSort = defaultColorwaySort(false),
    onClickScrollToTop,
    onSelection,
    scrollToTopButtonBottom = '100px',
    onfindsimilar,
  }: Props = $props();

  let selectedYarnWeightId = $state('');
  let filtersContainer = $state<HTMLDivElement>();
  let showScrollToTopButton = $state(false);
  let itemsToShow = $state(YARN_COLORWAYS_PER_PAGE);
  let layout = $state<'grid' | 'list'>('grid');
  /** The chosen sort; null follows the color (best match with one) */
  let chosenSort = $state<ColorwaySort | null>(null);
  /** Reverse the sort (any but Best match); stays on across sorts */
  let reversed = $state(false);
  let yarnDataReady = $state(false);
  /** Only colorways in My Stash (signed in; a guest's check is refused) */
  let onlyStash = $state(false);
  let stashOnly = $derived(STASH_ON && onlyStash && myStash.signedIn);

  // Yarn Weight and Colorway Name are on the page beside Yarn; In My Stash
  // is in the View menu
  // Yarn Weight only shows until a yarn is chosen
  const weightShown = $derived(!(selectedBrandId && selectedYarnId));

  // My Stash loads for In My Stash; signed out it's off, so it's off when
  // they sign in again too
  $effect(() => {
    if (STASH_ON) loadStash();
  });
  $effect(() => {
    if (onlyStash && !myStash.signedIn) onlyStash = false;
  });

  const viewFilters = $derived<ListFilter[]>(
    STASH_ON && myStash.signedIn
      ? [
          {
            kind: 'toggle',
            label: 'In My Stash',
            icon: PackageIcon,
            checked: onlyStash,
            onchange: (checked) => (onlyStash = checked),
          },
        ]
      : [],
  );
  const chips = $derived(
    stashOnly
      ? [{ label: 'In My Stash', remove: () => (onlyStash = false) }]
      : [],
  );
  let viewOptions = $state<{ focus: () => void }>();

  /** Tells colorways apart for choosing, as the palette stores them */
  const selectionId = ({ hex, name, brandId, yarnId }: Color) =>
    `${hex}${name}${brandId}${yarnId}`;

  // A preview's extra color is only a hex code: until another is chosen,
  // colorways of that color show as chosen
  let canMarkIfHexMatches = $state(
    selectedColors.length === 1 &&
      !selectedColors[0].name &&
      !selectedColors[0].brandId &&
      !selectedColors[0].yarnId,
  );

  let selectedIds = $derived(new Set(selectedColors.map(selectionId)));

  onMount(() => {
    ensureYarnData().then(() => (yarnDataReady = true));
  });

  $effect(() => {
    if (!filtersContainer) return;
    const observer = new IntersectionObserver(
      ([entry]) => (showScrollToTopButton = entry.intersectionRatio != 1),
      { threshold: 1 },
    );
    observer.observe(filtersContainer);
    return () => observer.disconnect();
  });

  /** The colorways that pass the filters and the name search */
  let filtered = $derived.by(() => {
    if (!yarnDataReady) return [];
    const find = search.toLowerCase();
    return getColorways({
      selectedBrandId,
      selectedYarnId,
      selectedYarnWeightId,
    }).filter(
      (colorway) =>
        (!find || (colorway.name ?? '').toLowerCase().includes(find)) &&
        (!stashOnly || myStash.has(stashRef(colorway))),
    );
  });

  /** With a color, all of them, each with its match */
  let matched = $derived<(Color & { delta?: number })[]>(
    matchHex ? withDeltas(filtered, matchHex) : filtered,
  );

  let sort = $derived(
    chosenSort === 'best-match' && !matchHex
      ? defaultSort
      : (chosenSort ?? (matchHex ? defaultColorwaySort(true) : defaultSort)),
  );

  let sorted = $derived(sortColorways(matched, sort, reversed));

  // As Find Similar on iOS: best match again, for the new color
  let findSimilar = $derived(
    onfindsimilar
      ? (colorway: Color) => {
          chosenSort = null;
          onfindsimilar(colorway);
        }
      : undefined,
  );
  let results = $derived(sorted.slice(0, itemsToShow));

  // A new search or sort starts again from the first page
  $effect.pre(() => {
    void matched;
    void sort;
    void reversed;
    itemsToShow = YARN_COLORWAYS_PER_PAGE;
  });

  function isSelected(colorway: Color) {
    return (
      selectedIds.has(selectionId(colorway)) ||
      (canMarkIfHexMatches && matchHex === colorway.hex)
    );
  }

  function toggleSelected(colorway: Color) {
    canMarkIfHexMatches = false;
    const {
      hex,
      name,
      brandId,
      yarnId,
      brandName,
      yarnName,
      variant_href,
      affiliate_variant_href,
    } = colorway;
    const id = selectionId(colorway);

    if (!limit && selectedIds.has(id)) {
      selectedColors = selectedColors.filter((n) => selectionId(n) !== id);
    } else {
      const color = {
        hex,
        name,
        brandId,
        yarnId,
        brandName,
        yarnName,
        variant_href,
        affiliate_variant_href,
      };
      selectedColors = limit ? [color] : [...selectedColors, color];
    }

    onSelection?.(selectedColors);
  }
</script>

<div
  class="my-2 grid w-full grid-cols-12 items-end gap-2"
  bind:this={filtersContainer}
>
  <div
    class={[
      'col-span-full w-full',
      weightShown ? 'md:col-span-6' : 'md:col-span-7',
    ]}
  >
    <SelectYarn
      bind:selectedBrandId
      bind:selectedYarnId
      {selectedYarnWeightId}
    />
  </div>

  {#if yarnDataReady && weightShown}
    {#key selectedBrandId}
      <div class="col-span-full w-full sm:col-span-6 md:col-span-3">
        <SelectYarnWeight {selectedBrandId} bind:selectedYarnWeightId />
      </div>
    {/key}
  {/if}

  <div
    class={[
      'label col-span-full w-full',
      weightShown ? 'sm:col-span-6 md:col-span-3' : 'md:col-span-5',
    ]}
  >
    <label class="label-text" for="yarn-select-search-input"
      >Colorway Name</label
    >
    <div class={[FIELD_GROUP, 'w-full grid-cols-[auto_1fr_auto]']}>
      <span class="label label-text" aria-hidden="true"><SearchIcon /></span>
      <input
        id="yarn-select-search-input"
        autocomplete="off"
        placeholder="e.g., Wisteria, Cream"
        type="text"
        class="input truncate"
        bind:value={search}
      />
      {#if search}
        <button
          type="button"
          aria-label="Clear Search"
          class="btn hover:preset-tonal-surface"
          onclick={() => (search = '')}><XIcon /></button
        >
      {/if}
    </div>
  </div>

  <DefaultYarnSuggestion
    {selectedBrandId}
    {selectedYarnId}
    class="col-span-full"
  />
</div>

<div class="my-2 flex flex-wrap items-center justify-between gap-2">
  <p class="text-sm">
    {#if results.length}
      {#if sorted.length > results.length}
        Showing {results.length.toLocaleString()} of
      {/if}
      {sorted.length.toLocaleString()}
      {pluralize('Colorway', sorted.length)}
    {/if}
  </p>
  <ListOptions
    bind:this={viewOptions}
    sorts={results.length ? colorwaySortOptions(!!matchHex) : undefined}
    {sort}
    {canReverse}
    {reversed}
    onsort={(chosen) => (chosenSort = chosen)}
    onreverse={(value) => (reversed = value)}
    bind:layout
    fillOption
    filters={viewFilters}
    count={chips.length}
    onclear={() => chips.forEach((chip) => chip.remove())}
  />
</div>

{#if chips.length}
  <div class="mb-2">
    <FilterChips {chips} onremove={() => viewOptions?.focus()} />
  </div>
{/if}

{#if results.length}
  <div class="my-2 w-full">
    {#if layout === 'grid'}
      <ColorwayCards
        colorways={results}
        onfindsimilar={findSimilar}
        selection={{ isSelected, ontoggle: toggleSelected, range: !limit }}
      />
    {:else}
      <ColorwayRows
        colorways={results}
        onfindsimilar={findSimilar}
        selection={{ isSelected, ontoggle: toggleSelected, range: !limit }}
      />
    {/if}
  </div>
  {#if sorted.length > results.length}
    <div class="flex w-full justify-center">
      <button
        type="button"
        class="btn rounded-container bg-primary-200-800 mb-2"
        onclick={() => (itemsToShow += YARN_COLORWAYS_PER_PAGE)}
      >
        <PlusIcon />
        Show More</button
      >
    </div>
  {/if}
{:else if !yarnDataReady || (stashOnly && !myStash.ready)}
  <div class="mx-auto my-6">
    <Spinner />
  </div>
{:else if stashOnly}
  <NoStashMatches
    onclear={() => {
      onlyStash = false;
      viewOptions?.focus();
    }}
  />
{:else}
  <p class="text-center italic">No Matching Colorways</p>
{/if}
{#if showScrollToTopButton}
  <ToTopButton bottom={scrollToTopButtonBottom} onClick={onClickScrollToTop} />
{/if}

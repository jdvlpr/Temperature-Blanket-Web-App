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
  import { CARD_BOX, PALETTE_LIST } from '#lib/constants/class-constants.js';
  import { PUBLIC_WORDPRESS_BASE_URL } from '$app/env/public';
  import { gallerySortMenu } from '#lib/utils/gallery-utils.js';
  import GalleryPaletteCard from '#lib/components/GalleryPaletteCard.svelte';
  import ToTopButton from '#lib/components/buttons/ToTopButton.svelte';
  import CollectionToolbar from '#lib/components/CollectionToolbar.svelte';
  import StarredGalleryPages from '#lib/components/StarredGalleryPages.svelte';
  import { account } from '#lib/accounts/summary.svelte.js';
  import { starredSortMenu } from '#lib/utils/collection-filter.js';
  import { fetchPaletteGallery } from '#lib/utils/gallery-utils.js';
  import { ensureYarnData } from '#lib/data/yarns/colorways.svelte.js';
  import {
    getPalettesFromProjects,
    type GalleryPalette,
  } from '#lib/utils/color-utils.js';
  import { PlusIcon, XIcon } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import { galleryOwners } from '#lib/state/gallery-owners.svelte.js';
  import { galleryBlocks } from '#lib/accounts/gallery-blocks.svelte.js';
  import {
    galleryFilters,
    galleryStarredFilters,
    yarnPaletteGalleryState,
  } from '#lib/state/gallery-state.svelte.js';

  // On the gallery page each palette opens its page; in Get Colors' Palette Gallery
  // (`mode="use"`) choosing one uses it (`onuse`), with the same search,
  // filters, sort and view as the gallery page, but no Starred: Get Colors'
  // My Palettes has the starred ones
  let {
    mode = 'page',
    onuse,
  }: {
    mode?: 'page' | 'use';
    onuse?: (palette: GalleryPalette) => void;
  } = $props();

  let first = 40;
  let loading = $state(true);
  let scrollContainer: HTMLDivElement | undefined = $state();
  let showScrollToTopButton = $state(false);
  let totalPalettes = $state<string | undefined>();
  const signedIn = $derived(
    __ACCOUNTS_ENABLED__ && Boolean(account.summary?.id),
  );
  const canStar = $derived(mode === 'page' && signedIn);
  // Starred (the Gallery page, signed in): the palettes starred, read by ID,
  // in place of the gallery's; the gallery isn't asked again until it's off
  const starredOn = $derived(canStar && galleryFilters.starred);
  let starredCount = $state<{ total: number; matching: number } | null>(null);

  function setStarred(on: boolean | undefined) {
    galleryFilters.starred = !!on;
    if (on) starredCount = null;
    // The filters changed while Starred was on
    if (!on && yarnPaletteGalleryState.loadedFor !== galleryFilters.key)
      search();
  }

  // Leaves out the pages of people this person blocked
  onMount(() => void galleryBlocks.ensure());

  onMount(async () => {
    // The first visit, or the filters changed on the other tab (Starred
    // waits: the gallery's asked once it's off)
    if (starredOn) loading = false;
    else if (
      !yarnPaletteGalleryState.projects.length ||
      yarnPaletteGalleryState.loadedFor !== galleryFilters.key
    )
      await search();
    else {
      await ensureYarnData();
      showPalettes();
      loading = false;
    }
    const scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          showScrollToTopButton =
            !entry.isIntersecting && entry.boundingClientRect.top < 0;
        });
      },
      { threshold: 0 },
    );
    if (scrollContainer) scrollObserver.observe(scrollContainer);

    // How many there are (none shown from a gallery without palettes)
    try {
      const response = await fetch(
        `${PUBLIC_WORDPRESS_BASE_URL}/wp-json/wp/v2/palettes?per_page=1&_=${Date.now()}`,
      );
      const total = response.ok ? response.headers.get('x-wp-total') : null;
      totalPalettes = total !== null ? (+total).toLocaleString() : undefined;
    } catch {
      totalPalettes = undefined;
    }
  });

  let hasNextPage = $derived(
    yarnPaletteGalleryState.gallery?.pageInfo?.hasNextPage,
  );
  let endCursor = $derived(
    yarnPaletteGalleryState.gallery?.pageInfo?.endCursor,
  );

  /** The loaded posts as palettes, with the yarn filters applied */
  function showPalettes() {
    yarnPaletteGalleryState.palettes = getPalettesFromProjects({
      projects: yarnPaletteGalleryState.projects,
      selectedBrandId: yarnPaletteGalleryState.filteredBrandId,
      selectedYarnId: yarnPaletteGalleryState.filteredYarnId,
      palettesContainOnlyFilteredYarn:
        yarnPaletteGalleryState.palettesContainOnlyFilteredYarn,
    });
  }

  /** Adds a page after `after`; false when a newer request came first */
  async function fetchPage(id: number, after: string | null = null) {
    const results = await fetchPaletteGallery({
      first,
      after,
      search: yarnPaletteGalleryState.search,
      order: yarnPaletteGalleryState.orderBy,
      days: yarnPaletteGalleryState.popularDays,
      yarn: yarnPaletteGalleryState.getYarnSearch({
        brandId: yarnPaletteGalleryState.filteredBrandId,
        yarnId: yarnPaletteGalleryState.filteredYarnId,
      }),
    });
    if (id !== yarnPaletteGalleryState.request) return false;
    // The gallery can't sort by Popular yet (an older plugin): say Newest
    if (results.popularUnavailable) yarnPaletteGalleryState.orderBy = 'DESC';
    yarnPaletteGalleryState.gallery.pageInfo = results.pageInfo;
    yarnPaletteGalleryState.projects.push(
      ...results.edges.flatMap((item) => item.node),
    );
    // Which colors are yarns comes from the yarn data
    await ensureYarnData();
    if (id !== yarnPaletteGalleryState.request) return false;
    showPalettes();
    return true;
  }

  async function search() {
    const id = ++yarnPaletteGalleryState.request;
    yarnPaletteGalleryState.projects = [];
    yarnPaletteGalleryState.palettes = [];
    loading = true;
    try {
      if (await fetchPage(id))
        yarnPaletteGalleryState.loadedFor = galleryFilters.key;
    } catch (e) {
      if (id === yarnPaletteGalleryState.request)
        console.error('Search failed:', e);
    } finally {
      if (id === yarnPaletteGalleryState.request) loading = false;
    }
  }

  let searchTimeout: ReturnType<typeof setTimeout> | undefined;
  function debouncedSearch() {
    clearTimeout(searchTimeout);
    // Starred filters what it loaded; the gallery's asked when it's off
    if (starredOn) return;
    searchTimeout = setTimeout(search, 500);
  }

  function clearFilters() {
    galleryFilters.clear();
    search();
  }

  let grid = $derived(yarnPaletteGalleryState.layout === 'grid');
  const gridClass =
    'grid w-full grid-cols-2 items-start gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-3 xl:grid-cols-4';
  const listClass = ['w-full', PALETTE_LIST];

  // "By <name>" on the cards shown
  $effect(() => {
    galleryOwners.load(
      yarnPaletteGalleryState.palettes.map((palette) => palette.page.id),
    );
  });
</script>

{#snippet placeholders(count: number)}
  {#each Array(count) as _, i (i)}
    <div class={[CARD_BOX, 'flex w-full flex-col gap-2']} aria-hidden="true">
      <div
        class="placeholder rounded-nested h-[70px] w-full animate-pulse"
      ></div>
      <div class="placeholder h-4 w-2/3 animate-pulse"></div>
    </div>
  {/each}
{/snippet}

<!-- On the Gallery page the page's own gutter is enough; in Get Colors it pads itself -->
<div
  class={[
    'flex flex-col justify-center gap-8',
    mode === 'use' && 'px-2 lg:px-0',
  ]}
>
  <div class="inline-grid gap-2 text-center">
    <div
      bind:this={scrollContainer}
      class={[
        'flex scroll-mt-[70px] flex-col items-start gap-2',
        // Get Colors' Palette Gallery spaces its lists as My Palettes does
        mode === 'page' && 'pb-4',
      ]}
    >
      {#if starredOn}
        <p class="text-xs" aria-live="polite">
          {#if starredCount}
            {starredCount.matching === starredCount.total
              ? starredCount.total
              : `${starredCount.matching} of ${starredCount.total}`} starred
          {/if}
        </p>
      {:else if totalPalettes !== undefined}
        <p class="text-xs">{totalPalettes} total</p>
      {/if}
      <CollectionToolbar
        kind="palette"
        bind:search={yarnPaletteGalleryState.search}
        bind:brandId={yarnPaletteGalleryState.filteredBrandId}
        bind:yarnId={yarnPaletteGalleryState.filteredYarnId}
        bind:onlyThisYarn={
          yarnPaletteGalleryState.palettesContainOnlyFilteredYarn
        }
        bind:starred={
          () => (canStar ? galleryFilters.starred : undefined), setStarred
        }
        {...starredOn
          ? starredSortMenu(galleryFilters)
          : gallerySortMenu(
              yarnPaletteGalleryState.orderBy,
              (order) => {
                yarnPaletteGalleryState.orderBy = order;
                search();
              },
              {
                days: yarnPaletteGalleryState.popularDays,
                set: (days) => {
                  yarnPaletteGalleryState.popularDays = days;
                  if (yarnPaletteGalleryState.orderBy === 'POPULAR') search();
                },
              },
            )}
        bind:layout={yarnPaletteGalleryState.layout}
        onchange={debouncedSearch}
      ></CollectionToolbar>
    </div>
    {#if starredOn}
      <StarredGalleryPages
        kind="palette"
        layout={yarnPaletteGalleryState.layout}
        filters={galleryStarredFilters}
        oncount={(count) => (starredCount = count)}
        onshowall={() => setStarred(false)}
      />
    {:else}
      <div class={grid ? gridClass : listClass}>
        {#each yarnPaletteGalleryState.palettes.filter((p) => !galleryBlocks.hides(p.page.id)) as palette, i (i)}
          <GalleryPaletteCard
            {palette}
            author={galleryOwners.nameOf(palette.page.id)}
            layout={yarnPaletteGalleryState.layout}
            {mode}
            onclick={onuse ? () => onuse(palette) : undefined}
          />
        {/each}
        {#if loading}
          {@render placeholders(grid ? 12 : 8)}
        {/if}
      </div>
      {#if !yarnPaletteGalleryState.palettes.length && !loading}
        <div class="my-8 flex flex-col items-center gap-2 text-center">
          <p>No palettes match these filters.</p>
          {#if galleryFilters.active}
            <button
              type="button"
              class="btn preset-tonal-primary border-primary-600-400 border"
              onclick={clearFilters}
            >
              <XIcon />
              Clear Filters
            </button>
          {/if}
        </div>
      {:else if !loading && yarnPaletteGalleryState.palettes.length && hasNextPage}
        <button
          class="btn preset-filled m-auto my-4 flex"
          disabled={!hasNextPage}
          onclick={async () => {
            const id = ++yarnPaletteGalleryState.request;
            loading = true;
            try {
              await fetchPage(id, endCursor);
            } catch (e) {
              if (id === yarnPaletteGalleryState.request)
                console.error('Could not load more palettes', e);
            } finally {
              if (id === yarnPaletteGalleryState.request) loading = false;
            }
          }}
        >
          <PlusIcon />
          Load More
        </button>
      {/if}
    {/if}
  </div>
</div>

<!-- Get Colors' Palette Gallery has its own -->
{#if mode === 'page' && showScrollToTopButton && yarnPaletteGalleryState.projects.length}
  <ToTopButton
    onClick={() => {
      scrollContainer?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }}
  />
{/if}

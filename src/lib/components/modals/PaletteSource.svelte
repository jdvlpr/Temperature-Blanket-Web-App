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

<!-- Palettes to use on a gauge from one source, chosen in Get Colors: My
Library (saved palettes, or, by a Palettes | Stash switcher, colorways picked
from My Stash as in Choose Colorways), the Palette Gallery (when signed in, with
Starred; each with the toolbar its page has), or Gradients -->

<script module lang="ts">
  export type PaletteSourceKind = 'saved' | 'gallery' | 'gradients';
</script>

<script lang="ts">
  import ToTopButton from '#lib/components/buttons/ToTopButton.svelte';
  import ChooseColorways from '#lib/components/modals/ChooseColorways.svelte';
  import StashSignIn from '#lib/components/modals/StashSignIn.svelte';
  import PaletteSchemes from '#lib/components/PaletteSchemes.svelte';
  import SavedPalettes from '#lib/components/SavedPalettes.svelte';
  import SavedPalettesToolbar from '#lib/components/SavedPalettesToolbar.svelte';
  import YarnPaletteGallery from '#lib/components/YarnPaletteGallery.svelte';
  import { ensureYarnData } from '#lib/data/yarns/colorways.svelte.js';
  import { libraryFilters } from '#lib/state/library-filters.svelte.js';
  import { countGalleryView } from '#lib/accounts/gallery-views.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { newFeatures } from '#lib/storage/new-features.svelte.js';
  import NewMark from '#lib/components/NewMark.svelte';
  import { STASH_ON, loadStash } from '#lib/utils/stash-actions.js';
  import { yarnBall } from '@lucide/lab';
  import { Icon, PackageIcon } from '@lucide/svelte';
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import { onMount } from 'svelte';

  interface Props {
    source: PaletteSourceKind;
    /** A project's gauge; on the Yarn page, a palette's colors replace the
     * palette being made, which the dialog says */
    inProject?: boolean;
    numberOfColors: number;
    /** `_paletteId`: one of My Palettes was chosen */
    updateGauge: (update: {
      _colors: Color[];
      _schemeId?: string;
      _paletteId?: string;
    }) => void;
  }

  let {
    source,
    inProject = false,
    numberOfColors = $bindable(),
    updateGauge,
  }: Props = $props();

  let container: HTMLElement | undefined = $state();
  let top: HTMLElement | undefined = $state();
  let showScrollToTopButton = $state(false);

  // My Library's saved palettes' counts, for its toolbar
  let total = $state<number | null>(null);
  let matching = $state(0);

  /** My Library's side: saved palettes, or My Stash */
  let side = $state<'palettes' | 'stash'>('palettes');
  $effect(() => {
    if (side === 'stash') newFeatures.markSeen('stash');
  });
  const hasStash = $derived(source === 'saved' && STASH_ON);
  const stashCount = $derived(
    myStash.signedIn && myStash.ready ? myStash.count : null,
  );

  onMount(() => {
    ensureYarnData();
    if (STASH_ON) loadStash();
  });

  $effect(() => {
    if (!top) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        showScrollToTopButton =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
      },
      { threshold: 0 },
    );
    observer.observe(top);
    return () => observer.disconnect();
  });
</script>

{#snippet count(value: number | null)}
  {#if typeof value === 'number'}
    <span
      class="bg-surface-950/10 dark:bg-surface-50/15 rounded-full px-1.5 text-xs tabular-nums"
      aria-hidden="true">{value}</span
    >
    <span class="sr-only">({value})</span>
  {/if}
{/snippet}

{#if hasStash}
  <!-- Two equal halves, centered, the whole width on phones (as Mine | Starred) -->
  <SegmentedControl
    class="items-center px-2 pb-2"
    value={side}
    onValueChange={(e) => {
      if (e.value === 'palettes' || e.value === 'stash') side = e.value;
    }}
  >
    <SegmentedControl.Label class="sr-only"
      >Get colors from</SegmentedControl.Label
    >
    <SegmentedControl.Control class="grid grid-cols-2 max-sm:w-full">
      <SegmentedControl.Indicator />
      <SegmentedControl.Item value="palettes" class="min-w-0">
        <SegmentedControl.ItemText class="flex items-center gap-1">
          <Icon iconNode={yarnBall} class="shrink-0" aria-hidden="true" />
          <span>Palettes</span>
          {@render count(total)}
        </SegmentedControl.ItemText>
        <SegmentedControl.ItemHiddenInput />
      </SegmentedControl.Item>
      <SegmentedControl.Item value="stash" class="min-w-0">
        <SegmentedControl.ItemText class="flex items-center gap-1">
          <PackageIcon class="shrink-0" aria-hidden="true" />
          <span>Stash</span>
          {@render count(stashCount)}
          {#if side !== 'stash'}<NewMark feature="stash" />{/if}
        </SegmentedControl.ItemText>
        <SegmentedControl.ItemHiddenInput />
      </SegmentedControl.Item>
    </SegmentedControl.Control>
  </SegmentedControl>
{/if}

{#if hasStash && side === 'stash'}
  <!-- Choose Colorways, only My Stash: pick colorways in order, then Use -->
  {#if myStash.signedIn}
    <ChooseColorways {updateGauge} lockStash />
  {:else}
    <StashSignIn />
  {/if}
{:else}
  <!-- Out of the column below, so it adds no space -->
  <div bind:this={top}></div>
  <div
    class="flex w-full max-w-full flex-col px-2 pb-4 sm:min-h-[60svh] sm:w-[36rem] md:w-[44rem] lg:w-[62rem]"
    bind:this={container}
  >
    {#if !inProject && source !== 'gradients'}
      <p class="text-surface-700-300 px-2 pb-2 text-sm">
        Replace this palette's colors with the selected palette.
        {#if source === 'saved'}
          To edit a saved palette itself, use <span class="font-bold"
            >Palette › Open…</span
          >.
        {/if}
      </p>
    {/if}
    {#if source === 'saved'}
      <div class="flex flex-col px-2">
        <SavedPalettesToolbar {total} {matching} />
      </div>
      <SavedPalettes
        {updateGauge}
        filters={libraryFilters}
        oncount={(count) => ({ total, matching } = count)}
      />
    {:else if source === 'gallery'}
      <YarnPaletteGallery
        mode="use"
        onuse={(palette) => {
          void countGalleryView(palette.postId);
          updateGauge({ _colors: palette.colors, _schemeId: 'Custom' });
        }}
      />
    {:else}
      <PaletteSchemes {updateGauge} bind:numberOfColors />
    {/if}

    {#if showScrollToTopButton}
      <ToTopButton
        onClick={() => container?.scrollIntoView({ behavior: 'smooth' })}
        bottom="1rem"
      />
    {/if}
  </div>
{/if}

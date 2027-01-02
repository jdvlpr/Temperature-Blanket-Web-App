<!-- Copyright (c) 2026, Thomas (https://github.com/jdvlpr)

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
  My Stash's list: one card per yarn (brand - yarn, its weight and how many
  colorways, then a strip of round swatches, +N past a few), each a link to
  that yarn's screen. Sorted by name (brand, then yarn) or by what was added
  last; the search finds a brand, yarn or colorway. + Add Yarn opens a dialog:
  the yarn search, then that yarn's colorways to check off; when it's done, the
  yarn's card is scrolled into view and focused. Colorways no longer in the
  catalog stay under their yarn, counted. Coming back from a yarn's screen,
  `focusYarn` does the same.
  With `onopen` it picks colors (Get Colors › My Library › Stash): each card is
  a button that opens its yarn in place, says how many of its colorways are
  picked, and there's no Add Yarn.
-->
<script lang="ts" module>
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import type { StashYarnSort } from '#lib/storage/stash.svelte.js';

  // The search and sort stay while a yarn's screen is open, so Back finds the
  // list as it was left
  // Kept until the page reloads
  const view = $state<{
    search: string;
    sort: StashYarnSort;
    /** A yarn weight's name, or '' for any */
    weight: string;
    missingAmounts: boolean;
  }>({
    search: '',
    sort: 'name',
    weight: '',
    missingAmounts: false,
  });
</script>

<script lang="ts">
  import CollectionToolbar from '#lib/components/CollectionToolbar.svelte';
  import LibraryEmpty from '#lib/components/LibraryEmpty.svelte';
  import type { ListFilter } from '#lib/components/buttons/ListOptions.svelte';
  import { ALL_YARN_WEIGHTS } from '#lib/constants/color-constants.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import Spinner from '#lib/components/Spinner.svelte';
  import {
    CARD_BOX,
    CARD_HOVER,
    ROW_FOCUS,
  } from '#lib/constants/class-constants.js';
  import {
    stashRowId,
    stashYarnHref,
    stashYarnKey,
  } from '#lib/stash/yarn-key.js';
  import {
    myStash,
    sortStashYarns,
    type StashYarn,
  } from '#lib/storage/stash.svelte.js';
  import { FILTERS_FROM, matchesSearch } from '#lib/utils/collection-filter.js';
  import { openStashSelect } from '#lib/utils/open-stash-select.js';
  import {
    catalogYarnInfo,
    hasNoAmount,
    stashYarnGrams,
    stashYarnSummary,
  } from '#lib/utils/stash-yarn.js';
  import {
    ChevronRightIcon,
    PlusIcon,
    ScaleIcon,
    WeightIcon,
  } from '@lucide/svelte';
  import { resolve } from '$app/paths';
  import { tick } from 'svelte';

  let {
    catalogReady,
    focusYarn = null,
    onannounce,
    onopen,
    picked,
  }: {
    /** The catalog is loaded, so names, weights and swatches are the catalog's */
    catalogReady: boolean;
    /** The yarn whose card to scroll to and focus (arriving back from its screen) */
    focusYarn?: { brandId: string; yarnId: string } | null;
    /** Says something to screen readers (the page's live region) */
    onannounce: (message: string) => void;
    /** Picking colors: a card opens its yarn here instead of linking to it */
    onopen?: (yarn: StashYarn) => void;
    /** How many of a yarn's colorways are picked, while picking */
    picked?: (yarn: StashYarn) => number;
  } = $props();

  const SORTS = [
    { value: 'name', label: 'Name', details: 'Brand, then yarn, A to Z' },
    { value: 'recent', label: 'Recently Added', details: 'Newest first' },
    {
      value: 'colorways',
      label: 'Most Colorways',
      details: 'Most colorways in My Stash first',
    },
    {
      value: 'amount',
      label: 'Most Yarn by Weight',
      details: 'Most grams first; yarn with no amount last',
    },
  ] as const satisfies readonly {
    value: StashYarnSort;
    label: string;
    details: string;
  }[];

  const total = $derived(myStash.yarns.length);
  const weightOf = (yarn: StashYarn) =>
    catalogYarnInfo(yarn.brandId, yarn.yarnId)?.weightName ?? '';
  const yarns = $derived(
    sortStashYarns(myStash.yarns, view.sort, (yarn) =>
      stashYarnGrams(yarn, preferences.value.skeinSizes),
    ),
  );
  // The weights in My Stash, thinnest first
  const weights = $derived<string[]>(
    ALL_YARN_WEIGHTS.map((weight): string => weight.name).filter((name) =>
      myStash.yarns.some((yarn) => weightOf(yarn) === name),
    ),
  );
  // A weight no longer in My Stash starts over
  $effect(() => {
    if (view.weight && catalogReady && !weights.includes(view.weight))
      view.weight = '';
  });
  const filtering = $derived(
    !!view.search.trim() || !!view.weight || view.missingAmounts,
  );
  const shown = $derived(
    yarns.filter(
      (yarn) =>
        (!view.weight || weightOf(yarn) === view.weight) &&
        (!view.missingAmounts || yarn.colorways.some(hasNoAmount)) &&
        (!view.search.trim() ||
          matchesSearch(view.search, [
            yarn.brandName,
            yarn.yarnName,
            ...yarn.colorways.map(colorwayTitle),
          ])),
    ),
  );
  // Nothing to sort or filter while it's empty: then only Add Yarn
  const showFilters = $derived(
    total > 0 && (total > FILTERS_FROM || filtering || view.sort !== 'name'),
  );

  // Yarn Weight and Missing Amounts, in the View menu's Filter section
  const filters = $derived<ListFilter[]>([
    ...(weights.length > 1 || view.weight
      ? [
          {
            kind: 'choice' as const,
            label: 'Yarn Weight',
            icon: WeightIcon,
            current: view.weight,
            choices: [
              { value: '', label: 'Any Weight' },
              ...weights.map((name) => ({ value: name, label: name })),
            ],
            onchoose: (value: string) => (view.weight = value),
          },
        ]
      : []),
    {
      kind: 'toggle' as const,
      label: 'Missing Amounts',
      icon: ScaleIcon,
      checked: view.missingAmounts,
      onchange: (checked: boolean) => (view.missingAmounts = checked),
    },
  ]);
  const chips = $derived([
    ...(view.weight
      ? [{ label: view.weight, remove: () => (view.weight = '') }]
      : []),
    ...(view.missingAmounts
      ? [
          {
            label: 'Missing Amounts',
            remove: () => (view.missingAmounts = false),
          },
        ]
      : []),
  ]);

  // Swatches that fit on one line: fewer on phones (320px)
  const PHONE_SWATCHES = 7;
  const SWATCHES = 10;

  const title = (yarn: StashYarn) => `${yarn.brandName} - ${yarn.yarnName}`;
  const summary = (yarn: StashYarn) => {
    const text = stashYarnSummary({
      weightName: catalogYarnInfo(yarn.brandId, yarn.yarnId)?.weightName,
      colorways: yarn.colorways.length,
      notListed: yarn.colorways.filter((colorway) => !colorway.listed).length,
    });
    const count = picked?.(yarn) ?? 0;
    return count ? `${text}, ${count} picked` : text;
  };

  function addYarn() {
    openStashSelect({
      onfinish: ({ brandId, yarnId }) => focusRow(brandId, yarnId),
    });
  }

  // A yarn's card, in view and focused, and said aloud: back from a yarn's
  // screen, or once Add Yarn's dialog has closed
  function focusRow(brandId: string, yarnId: string) {
    // The search could hide the card
    view.search = '';
    const yarn = myStash.yarn(brandId, yarnId);
    void tick().then(() => {
      const card = document.getElementById(stashRowId(brandId, yarnId));
      const link = card?.querySelector<HTMLElement>('a, button');
      if (!card || !link) {
        // Nothing of it left in My Stash
        const info = catalogYarnInfo(brandId, yarnId);
        onannounce(
          `Back in My Stash. ${info ? `${info.brandName} - ${info.yarnName} has` : 'That yarn has'} no colorways in My Stash.`,
        );
        return;
      }
      card.scrollIntoView({ block: 'center' });
      link.focus({ preventScroll: true });
      onannounce(
        yarn
          ? `Back in My Stash, at ${title(yarn)}. ${summary(yarn)}.`
          : 'Back in My Stash.',
      );
    });
  }

  // Back from a yarn's screen: once per arrival, so sorting or searching
  // later doesn't pull focus back.
  let focusedFor = '';
  $effect(() => {
    if (!focusYarn || !catalogReady || !myStash.ready) return;
    const { brandId, yarnId } = focusYarn;
    const key = stashYarnKey(brandId, yarnId);
    if (focusedFor === key) return;
    focusedFor = key;
    focusRow(brandId, yarnId);
  });
</script>

{#snippet card(yarn: StashYarn, count: number)}
  <span class="flex min-w-0 flex-1 flex-col gap-1">
    <span class="font-semibold text-pretty">{title(yarn)}</span>
    <span class="text-surface-700-300 text-xs">{summary(yarn)}</span>
    <!-- The strip repeats the count above, so it's silent -->
    <span class="mt-1 flex flex-wrap items-center gap-1" aria-hidden="true">
      {#each yarn.colorways.slice(0, SWATCHES) as colorway, i (colorway.entryId)}
        <span
          class={[
            'size-6 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]',
            i >= PHONE_SWATCHES && 'max-sm:hidden',
          ]}
          style="background:{colorway.hex}"
        ></span>
      {/each}
      {#if count > PHONE_SWATCHES}
        <span class="text-xs font-semibold tabular-nums sm:hidden"
          >+{count - PHONE_SWATCHES}</span
        >
      {/if}
      {#if count > SWATCHES}
        <span class="text-xs font-semibold tabular-nums max-sm:hidden"
          >+{count - SWATCHES}</span
        >
      {/if}
    </span>
  </span>
  <ChevronRightIcon class="icon-sm shrink-0 opacity-50" aria-hidden="true" />
{/snippet}

{#snippet addYarnButton()}
  <button type="button" class="btn preset-tonal-primary" onclick={addYarn}>
    <PlusIcon aria-hidden="true" />
    Add Yarn
  </button>
{/snippet}

{#if !myStash.ready || !catalogReady}
  <div class="mx-auto my-6" role="status" aria-label="Loading My Stash">
    <Spinner />
  </div>
{:else}
  {#if total || !onopen}
    <!-- Shown when empty too, for Add Yarn at its end, as My Library's other
    tabs have New Project and New Palette -->
    <CollectionToolbar
      kind="colorway"
      yarn={false}
      viewMenu={false}
      searchIcon="search"
      searchLabel="Search My Stash"
      searchPlaceholder="Brand, yarn or colorway"
      bind:search={view.search}
      sortOptions={SORTS}
      sort={view.sort}
      onsort={(chosen) => (view.sort = chosen)}
      pageFilters={filters}
      pageChips={chips}
      {showFilters}
    >
      {#snippet actions()}
        {#if !onopen}{@render addYarnButton()}{/if}
      {/snippet}
    </CollectionToolbar>
  {/if}
  <p class="text-surface-700-300 text-sm" aria-live="polite">
    {#if filtering && total}
      {shown.length.toLocaleString()} of {total.toLocaleString()}
      {total === 1 ? 'yarn' : 'yarns'}
    {/if}
  </p>

  {#if !total}
    <!-- Empty: what My Stash is for (Add Yarn is the toolbar's) -->
    <LibraryEmpty kind="stash" testid="stash-empty">
      {#if onopen}
        <!-- Not over this dialog: on its own page -->
        <a class="btn preset-tonal-primary" href={resolve('/my-stash')}>
          <PlusIcon aria-hidden="true" />
          Add Yarn in My Library
        </a>
      {/if}
    </LibraryEmpty>
  {:else if shown.length}
    <ul class="flex w-full flex-col gap-2" aria-label="Yarn in My Stash">
      {#each shown as yarn (stashYarnKey(yarn.brandId, yarn.yarnId))}
        {const count = $derived(yarn.colorways.length)}
        <li id={stashRowId(yarn.brandId, yarn.yarnId)} class="scroll-mt-24">
          {#if onopen}
            <button
              type="button"
              class={[
                CARD_BOX,
                CARD_HOVER,
                'flex w-full items-center gap-3 text-left',
                ROW_FOCUS,
              ]}
              onclick={() => onopen(yarn)}
            >
              {@render card(yarn, count)}
            </button>
          {:else}
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- this page, with a query -->
            <a
              href={stashYarnHref(yarn.brandId, yarn.yarnId)}
              data-sveltekit-preload-data="tap"
              class={[
                CARD_BOX,
                CARD_HOVER,
                'flex w-full items-center gap-3',
                ROW_FOCUS,
              ]}
            >
              {@render card(yarn, count)}
            </a>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <div class="bg-warning-500/20 card my-2 w-full p-4">
      <p>No Matching Yarn</p>
      <p class="text-sm">
        {view.weight || view.missingAmounts
          ? 'Try a different search, or turn a filter off'
          : 'Try a different brand, yarn or colorway name'}
      </p>
    </div>
  {/if}
{/if}

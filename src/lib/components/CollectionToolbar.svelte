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
  Search, yarn, sort, view and filters for a list of projects or palettes:
  the Gallery's, My Library's and My Stash's. It only holds the values; the
  page finds what matches (the Gallery asks the server on `onchange`, My
  Library filters what's saved here). Search and Yarn show on the page,
  side by side on wide screens (a menu can't hold a text field). The rest is
  one View menu (ListOptions): Sort (Popular's period as a submenu, `submenu`),
  Display (Show as list), then Filter: Show (`statuses`) and Pattern Type as
  submenus, the page's own (`pageFilters`, `pageChips`), and Clear Filters. Those filters show as removable chips under
  the row while on, and count on the button ("View · 2"). With `starred`
  bound (the Gallery, signed in), a Starred toggle comes first: only the
  pages starred, apart from the filters (no chip, not counted, nor cleared:
  the toggle shows it's on). With `showFilters` off, only Display and the
  page's actions show, for short lists. `viewMenu` off drops Show as list
  (My Stash's list has no grid).
-->
<script lang="ts" generics="T extends string, S extends string = string">
  import { FIELD_GROUP } from '#lib/constants/class-constants.js';
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import ListOptions, {
    type ListFilter,
  } from '#lib/components/buttons/ListOptions.svelte';
  import FilterChips from '#lib/components/FilterChips.svelte';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import type { PageLayout } from '#lib/types/page-types.js';
  import {
    EarthIcon,
    EyeIcon,
    Grid3x3Icon,
    SearchIcon,
    StarIcon,
    XIcon,
  } from '@lucide/svelte';
  import type { ComponentProps, Snippet } from 'svelte';

  let {
    kind,
    search = $bindable(''),
    searchLabel = 'Search',
    searchPlaceholder = 'e.g., Kansas, 2003',
    searchIcon = 'earth',
    yarn = true,
    brandId = $bindable(''),
    yarnId = $bindable(''),
    onlyThisYarn = $bindable(false),
    patternType = $bindable<string | undefined>(),
    status = $bindable<S | undefined>(),
    starred = $bindable<boolean | undefined>(),
    statuses,
    sortOptions,
    sort,
    onsort,
    reversed,
    onreverse,
    canReverse,
    submenu,
    layout = $bindable('grid'),
    viewMenu = true,
    showFilters = true,
    disabled = false,
    pageFilters = [],
    pageChips = [],
    onchange,
    actions,
  }: {
    /** What's listed, for the "Only" filter's description */
    kind: 'project' | 'palette' | 'colorway';
    search?: string;
    searchLabel?: string;
    searchPlaceholder?: string;
    searchIcon?: 'earth' | 'search';
    /** Offers the brand and yarn filter */
    yarn?: boolean;
    brandId?: string;
    yarnId?: string;
    onlyThisYarn?: boolean;
    /** Offers the pattern filter when bound (projects) */
    patternType?: string;
    /** Offers the Starred toggle when bound to a boolean */
    starred?: boolean;
    /** Offers the Show filter with these choices; the first shows all */
    status?: S;
    statuses?: readonly { value: S; label: string }[];
    sortOptions: readonly { value: T; label: string; details?: string }[];
    sort: T;
    onsort: (sort: T) => void;
    reversed?: boolean;
    onreverse?: (reversed: boolean) => void;
    canReverse?: (sort: T) => boolean;
    /** One sort's own choices, e.g. Popular's period (see ListOptions) */
    submenu?: ComponentProps<typeof ListOptions<T>>['submenu'];
    layout?: PageLayout;
    /** Offers Show as list; off for a list that is only rows (My Stash) */
    viewMenu?: boolean;
    /** Off for short lists: just Display and the actions */
    showFilters?: boolean;
    disabled?: boolean;
    /** The page's own filters, after Show and Pattern Type (My Stash's Yarn
     * Weight and Missing Amounts); the page filters the list */
    pageFilters?: readonly ListFilter[];
    /** A chip for each of the page's own filters that's on */
    pageChips?: readonly { label: string; remove: () => void }[];
    /** Any search or filter changed (not sort or view) */
    onchange?: () => void;
    /** The page's buttons, at the end of the row, e.g. New Project */
    actions?: Snippet;
  } = $props();

  const id = $props.id();
  const searchId = `${id}-search`;
  const hasPattern = $derived(patternType !== undefined);
  const hasStatus = $derived(!!statuses && statuses.length > 1);

  const allStatus = $derived(statuses?.[0]?.value);
  const statusOn = $derived(hasStatus && status !== allStatus);

  // A choice no longer offered (e.g. On Ravelry on Palettes) starts over
  $effect(() => {
    if (statuses && !statuses.some(({ value }) => value === status))
      status = allStatus;
  });

  let viewOptions = $state<ListOptions<T>>();

  const patternChoices = $derived([
    { value: '', label: 'Any Pattern' },
    ...previews.all.map(({ name, wpTagSlug }) => ({
      value: wpTagSlug,
      label: name,
    })),
  ]);

  // Show and Pattern Type, in the View menu's Filter section
  const listFilters = $derived<ListFilter[]>([
    ...(hasStatus && statuses
      ? [
          {
            kind: 'choice' as const,
            label: 'Show',
            icon: EyeIcon,
            current: status ?? '',
            choices: statuses,
            onchoose: (value: string) => {
              status = value as S;
              onchange?.();
            },
          },
        ]
      : []),
    ...(hasPattern
      ? [
          {
            kind: 'choice' as const,
            label: 'Pattern Type',
            icon: Grid3x3Icon,
            current: patternType ?? '',
            choices: patternChoices,
            onchoose: (value: string) => {
              patternType = value;
              onchange?.();
            },
          },
        ]
      : []),
    ...pageFilters,
  ]);

  // Yarn shows on the page, so it has no chip (as the finder's)
  const chips = $derived([
    ...(statusOn
      ? [
          {
            label: statuses?.find(({ value }) => value === status)?.label ?? '',
            remove: () => (status = allStatus),
          },
        ]
      : []),
    ...(hasPattern && patternType
      ? [
          {
            label:
              patternChoices.find(({ value }) => value === patternType)
                ?.label ?? 'Pattern',
            remove: () => (patternType = ''),
          },
        ]
      : []),
    ...pageChips,
  ]);
</script>

<div class="flex w-full flex-col gap-2">
  {#if showFilters}
    <div class="grid w-full grid-cols-12 items-start gap-x-4 gap-y-2 text-left">
      <div class={['label col-span-12 w-full', yarn && 'lg:col-span-5']}>
        <label class="label-text" for={searchId}>{searchLabel}</label>
        <div class={[FIELD_GROUP, 'grid-cols-[auto_1fr_auto]']}>
          <span class="label label-text" aria-hidden="true"
            >{#if searchIcon === 'earth'}<EarthIcon />{:else}<SearchIcon
              />{/if}</span
          >
          <input
            id={searchId}
            type="text"
            class="input w-full truncate"
            autocomplete="off"
            placeholder={searchPlaceholder}
            bind:value={search}
            oninput={() => onchange?.()}
          />

          {#if search}
            <button
              type="button"
              class="btn hover:preset-tonal-surface"
              title="Clear Search"
              aria-label="Clear Search"
              onclick={() => {
                search = '';
                onchange?.();
              }}
            >
              <XIcon />
            </button>
          {/if}
        </div>
      </div>

      {#if yarn}
        <div class="col-span-12 w-full lg:col-span-7">
          <SelectYarn
            preselectDefaultYarn={false}
            {disabled}
            bind:selectedBrandId={brandId}
            bind:selectedYarnId={yarnId}
            onselectautocomplete={() => onchange?.()}
            bind:only={onlyThisYarn}
            ononlychange={() => onchange?.()}
            onlyKind={kind}
            showSources={false}
          />
        </div>
      {/if}
    </div>
  {/if}

  <!-- The page's actions at the end, as beside a heading (first on phones) -->
  <div
    class={[
      'my-2 flex w-full flex-wrap items-center gap-2',
      actions ? 'justify-between' : 'justify-start',
    ]}
  >
    <div class="flex flex-wrap items-center gap-2">
      {#if starred !== undefined}
        <!-- One name, the state in aria-pressed; the word hides on phones -->
        <button
          type="button"
          class={[
            'btn',
            starred ? 'preset-tonal' : 'hover:preset-tonal-surface',
          ]}
          aria-pressed={starred}
          aria-label="Starred"
          title={starred
            ? 'Showing only your starred ones: tap to show all'
            : 'Show only the ones you starred'}
          {disabled}
          onclick={() => (starred = !starred)}
          data-testid="gallery-starred-toggle"
        >
          <StarIcon
            aria-hidden="true"
            fill={starred ? 'currentColor' : 'none'}
            class={starred ? 'text-warning-600-400' : undefined}
          />
          <span class="max-sm:hidden" aria-hidden="true">Starred</span>
        </button>
      {/if}
      {#if showFilters || viewMenu}
        <!-- Show as list only with `viewMenu` -->
        <ListOptions
          bind:this={viewOptions}
          sorts={showFilters ? sortOptions : undefined}
          {sort}
          {onsort}
          {reversed}
          {onreverse}
          {canReverse}
          {submenu}
          bind:layout={
            () => (viewMenu ? layout : undefined),
            (value) => {
              if (value) layout = value;
            }
          }
          filters={showFilters ? listFilters : []}
          count={showFilters ? chips.length : 0}
          onclear={() => {
            chips.forEach((chip) => chip.remove());
            onchange?.();
          }}
          {disabled}
        />
      {/if}
    </div>
    {#if actions}
      <div class="flex flex-wrap items-center gap-2 max-md:order-first">
        {@render actions()}
      </div>
    {/if}
  </div>

  <!-- Right under the row: its margin already spaces them -->
  {#if showFilters && chips.length}
    <div class="-mt-2">
      <FilterChips
        {chips}
        {disabled}
        onremove={() => {
          onchange?.();
          viewOptions?.focus();
        }}
      />
    </div>
  {/if}
</div>

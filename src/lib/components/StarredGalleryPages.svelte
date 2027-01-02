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
  The gallery pages of one kind the account starred (the Gallery's Starred,
  and Starred in the Open and Get Colors dialogs), as the gallery's own cards
  (links to the pages, never copies), with the toolbar's `filters` applied:
  search, yarn and (projects) pattern filters, and Starred's sorts (Recently
  starred, Newest published, Most viewed). Read from the gallery once when it shows, so a star taken off here
  stays until the next visit and can be put back. Pages the gallery doesn't
  return (taken down, or hidden while in their owner's Trash) aren't shown,
  but their stars are kept in case they come back. Signed out, it asks to
  sign in. With `onuse` (Get Colors' Palette Gallery, the Palette menu's Open,
  palettes), choosing a palette uses it instead of opening its page; with
  `onopen` (the Project menu's Open, projects), a project's card links to a
  copy of it, opened by `onopen`, and has no ⋮ menu. With `layout="rows"`
  (the Open dialogs) they're compact rows, as the saved ones beside them: a
  small picture or color strip, the name, then "Published <date> by
  <name>", the whole row one control, with no star or menu.
-->
<script lang="ts">
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import { publishedDay } from '#lib/utils/date-utils.js';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { galleryStars } from '#lib/accounts/gallery-stars.svelte.js';
  import { backHereOnClick, signInHref } from '#lib/accounts/redirect.js';
  import { account } from '#lib/accounts/summary.svelte.js';
  import GalleryCardMenu from '#lib/components/GalleryCardMenu.svelte';
  import GalleryPaletteCard from '#lib/components/GalleryPaletteCard.svelte';
  import GalleryProjectCard from '#lib/components/GalleryProjectCard.svelte';
  import { ensureYarnData } from '#lib/data/yarns/colorways.svelte.js';
  import { masonry } from '#lib/state/attachments/masonry.js';
  import { galleryOwners } from '#lib/state/gallery-owners.svelte.js';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import {
    getColorsFromInput,
    type GalleryPalette,
  } from '#lib/utils/color-utils.js';
  import {
    matchesSearch,
    matchesYarn,
    patternIdOf,
    sortStarred,
    type StarredFilters,
  } from '#lib/utils/collection-filter.js';
  import {
    fetchPalettesByIds,
    fetchProjectsByIds,
    type GalleryProjectNode,
  } from '#lib/utils/gallery-utils.js';
  import { getTitleTextFromLocationsMeta } from '#lib/utils/project-utils.svelte.js';
  import {
    galleryTitleText,
    sharedPaletteFrom,
  } from '#lib/utils/shared-palette-utils.js';
  import { projectCopyHref } from '#lib/utils/open-copy.js';
  import { decodeHtmlEntities } from '#lib/utils/string-utils.js';
  import PaletteStrip from '#lib/components/PaletteStrip.svelte';
  import {
    PAGE_TEXT,
    PALETTE_LIST,
    PANEL_LIST,
    PANEL_ROW,
    PANEL_STACK_ROW,
  } from '#lib/constants/class-constants.js';
  import { LogInIcon, StarIcon, XIcon } from '@lucide/svelte';
  import { untrack } from 'svelte';

  interface Props {
    kind: 'project' | 'palette';
    /** `rows`: compact rows, as the Open dialogs list saved ones */
    layout?: 'grid' | 'list' | 'rows';
    /** The toolbar's: what shows, and in what order */
    filters?: StarredFilters;
    /** How many have loaded, once known, and how many show */
    oncount?: (count: { total: number; matching: number }) => void;
    /** Uses a palette (Get Colors) rather than opening its gallery page */
    onuse?: (palette: GalleryPalette) => void;
    /** Opens a copy of a project (its card's link) rather than its page */
    onopen?: (event: MouseEvent, href: string) => void;
    /** On the Gallery: shows everything again, from the empty state */
    onshowall?: () => void;
  }

  let {
    kind,
    layout = 'grid',
    filters,
    oncount,
    onuse,
    onopen,
    onshowall,
  }: Props = $props();

  const signedIn = $derived(Boolean(account.summary?.id));

  let projects = $state<GalleryProjectNode[] | null>(null);
  let palettes = $state<GalleryPalette[] | null>(null);
  let failed = $state(false);
  let loading = false;

  let noun = $derived(kind === 'project' ? 'projects' : 'palettes');

  $effect(() => {
    if (signedIn) return galleryStars.start();
  });

  // When each was starred, for Recently starred: as they were when the list
  // loaded, so one unstarred here keeps its place
  let starredAt = new Map<number, number>();

  async function load(ids: number[]) {
    loading = true;
    failed = false;
    starredAt = new Map(
      galleryStars.list(kind).map((star) => [star.postId, star.createdAt]),
    );
    try {
      // Colorway names, and the yarn filter, come from the yarn data
      const yarnData = ids.length ? ensureYarnData() : null;
      if (kind === 'project') {
        [projects] = await Promise.all([fetchProjectsByIds(ids), yarnData]);
      } else {
        const [nodes] = await Promise.all([fetchPalettesByIds(ids), yarnData]);
        palettes = nodes.flatMap(
          ({ databaseId, title, yarnUrls, date, views }) => {
            const palette = sharedPaletteFrom(yarnUrls);
            if (!palette) return [];
            return [
              {
                colors: palette.colors,
                postId: databaseId,
                yarns: [],
                page: {
                  id: databaseId,
                  title: galleryTitleText(title),
                  kind: 'palette' as const,
                  views,
                  date,
                },
                others: [],
              },
            ];
          },
        );
      }
      galleryOwners.load(ids);
    } catch (e) {
      console.error('Could not load starred gallery pages', e);
      failed = true;
    } finally {
      loading = false;
    }
  }

  // Once, when the stars have loaded
  $effect(() => {
    if (!galleryStars.loaded) return;
    untrack(() => {
      if ((kind === 'project' ? projects : palettes) || loading) return;
      void load(galleryStars.list(kind).map((star) => star.postId));
    });
  });

  const timeOf = (date: string | null | undefined) =>
    (date && Date.parse(date)) || 0;
  const previewIds = previews.all.map((preview) => preview.id);

  const yarnOf = (filters: StarredFilters) => ({
    brandId: filters.brandId,
    yarnId: filters.yarnId,
    only: filters.onlyThisYarn,
  });

  const projectCards = $derived.by(() => {
    if (!projects) return null;
    const all = projects.map((node) => ({
      node,
      label: node.projectName
        ? decodeHtmlEntities(node.projectName)
        : getTitleTextFromLocationsMeta(node.locations),
    }));
    if (!filters) return { all, shown: all };
    const yarnChosen = !!(filters.brandId || filters.yarnId);
    const patternId = filters.patternType
      ? (previews.all.find((p) => p.wpTagSlug === filters.patternType)?.id ??
        null)
      : null;
    const kept = all.filter(
      ({ node, label }) =>
        matchesSearch(filters.search, [
          label,
          getTitleTextFromLocationsMeta(node.locations),
        ]) &&
        // Its colors read from its link only when a yarn is chosen
        (!yarnChosen ||
          matchesYarn(
            getColorsFromInput({ string: node.projectUrl }) || [],
            yarnOf(filters),
          )) &&
        (!patternId || patternIdOf(node.projectUrl, previewIds) === patternId),
    );
    return {
      all,
      shown: sortStarred(kept, filters.starredSort, filters.starredReversed, {
        starredAt: ({ node }) => starredAt.get(node.databaseId) ?? 0,
        publishedAt: ({ node }) => timeOf(node.date),
        views: ({ node }) => node.views ?? 0,
      }),
    };
  });

  const paletteCards = $derived.by(() => {
    if (!palettes) return null;
    if (!filters) return { all: palettes, shown: palettes };
    const kept = palettes.filter(
      (palette) =>
        matchesSearch(filters.search, [
          palette.page.title,
          ...palette.colors.flatMap((color) => [
            colorwayTitle(color),
            color.brandName,
            color.yarnName,
          ]),
        ]) && matchesYarn(palette.colors, yarnOf(filters)),
    );
    return {
      all: palettes,
      shown: sortStarred(kept, filters.starredSort, filters.starredReversed, {
        starredAt: (palette) => starredAt.get(Number(palette.postId)) ?? 0,
        publishedAt: (palette) => timeOf(palette.page.date),
        views: (palette) => palette.page.views ?? 0,
      }),
    };
  });

  const counts = $derived(kind === 'project' ? projectCards : paletteCards);
  $effect(() => {
    if (counts)
      oncount?.({ total: counts.all.length, matching: counts.shown.length });
  });
</script>

{#if !signedIn}
  <div
    class={[
      PAGE_TEXT,
      'bg-surface-100-900 rounded-container my-4 flex w-full flex-wrap items-center gap-3 p-4',
    ]}
  >
    <StarIcon class="shrink-0 opacity-60" aria-hidden="true" />
    <p class="min-w-40 flex-1 text-sm">
      Sign in to star gallery pages and find them here.
    </p>
    <a
      href={signInHref(page.url)}
      onclick={backHereOnClick}
      class="btn preset-filled-primary-500"><LogInIcon />Sign In</a
    >
  </div>
{:else if failed || (galleryStars.failed && !galleryStars.loaded)}
  <p class="my-8 text-center" role="alert">
    Your starred {noun} couldn’t be loaded.
    <button
      type="button"
      class="link"
      onclick={() =>
        galleryStars.loaded
          ? load(galleryStars.list(kind).map((star) => star.postId))
          : galleryStars.load()}>Try again</button
    >
  </p>
{:else if !counts}
  <p class="text-surface-700-300 my-8 text-center text-sm" role="status">
    Loading starred {noun}…
  </p>
{:else if !counts.all.length}
  <div class="my-8 flex flex-col items-center gap-2 text-center">
    <p class="font-bold">No starred {noun} yet</p>
    {#if onshowall}
      <p class="text-surface-700-300 text-sm">
        Star the {noun} you like to find them here. Only you see your stars.
      </p>
      <button
        type="button"
        class="btn preset-tonal-primary border-primary-600-400 border"
        onclick={onshowall}
      >
        Show All {kind === 'project' ? 'Projects' : 'Palettes'}
      </button>
    {:else}
      <p class="text-surface-700-300 text-sm">
        Star {noun} in the
        <a
          class="link"
          href={kind === 'project'
            ? resolve('/gallery')
            : resolve('/gallery/palettes')}>Gallery</a
        > to find them here. Only you see your stars.
      </p>
    {/if}
  </div>
{:else if !counts.shown.length && filters}
  <div class="my-8 flex flex-col items-center gap-2 text-center">
    <p>No starred {noun} match these filters.</p>
    <button
      type="button"
      class="btn preset-tonal-primary border-primary-600-400 border"
      onclick={() => filters.clear()}
    >
      <XIcon />
      Clear Filters
    </button>
  </div>
{:else if layout === 'rows'}
  <ul
    class={PANEL_LIST}
    aria-label={kind === 'project' ? 'Starred projects' : 'Starred palettes'}
  >
    {#if kind === 'project' && projectCards}
      {#each projectCards.shown as { node, label } (node.databaseId)}
        {const image = $derived(
          node.featuredImage?.node?.mediaDetails.sizes?.[0]?.sourceUrl ||
            node.featuredImage?.node?.mediaItemUrl,
        )}
        {const copyHref = $derived(
          onopen
            ? projectCopyHref(
                node.projectUrl,
                node.projectName,
                node.databaseId,
              )
            : null,
        )}
        <li>
          <!-- eslint-disable svelte/no-navigation-without-resolve -- a copy's address -->
          <a
            href={copyHref ??
              resolve('/gallery/[id]', { id: String(node.databaseId) })}
            data-sveltekit-reload={copyHref ? '' : undefined}
            class={PANEL_ROW}
            onclick={copyHref
              ? (event) => onopen?.(event, copyHref)
              : undefined}
          >
            <!-- eslint-enable svelte/no-navigation-without-resolve -->
            {#if image}
              <img
                src={image}
                alt=""
                loading="lazy"
                class="h-14 w-12 shrink-0 object-contain"
              />
            {:else}
              <span
                class="bg-surface-200-800 rounded-base h-14 w-12 shrink-0"
                aria-hidden="true"
              ></span>
            {/if}
            {@render rowText(
              label,
              galleryOwners.nameOf(node.databaseId),
              node.date,
            )}
          </a>
        </li>
      {/each}
    {:else if paletteCards}
      {#each paletteCards.shown as palette (palette.postId)}
        {const text = $derived(palette.page.title || 'Untitled Palette')}
        <li>
          {#if onuse}
            <button
              type="button"
              class={PANEL_STACK_ROW}
              onclick={() => onuse(palette)}
            >
              {@render paletteStrip(palette)}
              {@render rowText(
                text,
                galleryOwners.nameOf(palette.postId),
                palette.page.date,
              )}
            </button>
          {:else}
            <a
              href={resolve('/gallery/palette/[id]', {
                id: String(palette.postId),
              })}
              class={PANEL_STACK_ROW}
            >
              {@render paletteStrip(palette)}
              {@render rowText(
                text,
                galleryOwners.nameOf(palette.postId),
                palette.page.date,
              )}
            </a>
          {/if}
        </li>
      {/each}
    {/if}
  </ul>
{:else if kind === 'project' && projectCards}
  <ul
    class={[
      'w-full items-start gap-2',
      layout === 'grid'
        ? 'grid grid-cols-2 justify-center md:grid-cols-3 xl:grid-cols-4'
        : 'grid grid-cols-1 md:grid-cols-2',
    ]}
    aria-label="Starred projects"
    {@attach layout === 'grid' ? masonry : undefined}
  >
    {#each projectCards.shown as { node, label } (node.databaseId)}
      {const {
        databaseId,
        featuredImage,
        locations,
        projectName,
        projectUrl,
        date,
      } = $derived(node)}
      {const copyHref = $derived(
        onopen ? projectCopyHref(projectUrl, projectName, databaseId) : null,
      )}
      {const card = $derived({
        image:
          featuredImage?.node?.mediaDetails.sizes?.[0]?.sourceUrl ||
          featuredImage?.node?.mediaItemUrl,
        label,
        date,
        title: getTitleTextFromLocationsMeta(locations),
        author: galleryOwners.nameOf(databaseId),
        layout,
      })}
      <li>
        {#if copyHref}
          <!-- A copy, opened by onopen, with no menu -->
          <GalleryProjectCard
            {...card}
            href={copyHref}
            reload
            onclick={(event) => onopen?.(event, copyHref)}
          />
        {:else}
          <GalleryProjectCard
            {...card}
            href={resolve('/gallery/[id]', { id: String(databaseId) })}
          >
            {#snippet action()}
              <GalleryCardMenu
                postId={databaseId}
                kind="project"
                name={label}
                project={{ url: projectUrl, name: projectName }}
              />
            {/snippet}
          </GalleryProjectCard>
        {/if}
      </li>
    {/each}
  </ul>
{:else if paletteCards}
  <ul
    class={[
      'w-full items-start gap-x-4 gap-y-6',
      layout === 'grid'
        ? 'grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        : PALETTE_LIST,
    ]}
    aria-label="Starred palettes"
  >
    {#each paletteCards.shown as palette (palette.postId)}
      <li class="w-full">
        <GalleryPaletteCard
          {palette}
          author={galleryOwners.nameOf(palette.postId)}
          {layout}
          mode={onuse ? 'use' : 'page'}
          onclick={onuse ? () => onuse(palette) : undefined}
        />
      </li>
    {/each}
  </ul>
{/if}

{#snippet paletteStrip(palette: GalleryPalette)}
  <!-- The row's whole width, the name under it -->
  <span class="w-full" aria-hidden="true">
    <PaletteStrip
      colors={palette.colors}
      height="40px"
      corners="small"
      insideControl
    />
  </span>
{/snippet}

<!-- A row's name, then when it was published and whose it is (each only
when known), as gallery cards say it -->
{#snippet rowText(
  name: string,
  author: string | null | undefined,
  date: string | null | undefined,
)}
  {const day = $derived(publishedDay(date))}
  {const published = $derived(day ? `Published ${day}` : '')}
  <span class="flex min-w-0 flex-1 flex-col">
    <span class="line-clamp-2 text-sm font-semibold break-words">{name}</span>
    {#if author || published}
      <span class="text-surface-700-300 line-clamp-1 text-xs"
        >{[published, author && `${published ? 'by' : 'By'} ${author}`]
          .filter(Boolean)
          .join(' ')}</span
      >
    {/if}
  </span>
{/snippet}

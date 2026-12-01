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
  One yarn in My Stash: its heading, then only the colorways you own, as the
  finder shows them (cards or rows, each with its ⋮ menu, which has Remove from
  My Stash and its Undo). Colorways the catalog no longer lists sit apart, with
  a "No longer listed" pill and a Remove button. Select More opens a dialog
  with this yarn's colorways to check off, and the focus comes back to the
  heading when it closes.
  With `pick` it picks colors (Get Colors › My Library › Stash): Back is a
  button (`onback`), every colorway is a checkbox, ones no longer listed too,
  and there's no Select More or Remove.
-->
<script lang="ts">
  import ListOptions from '#lib/components/buttons/ListOptions.svelte';
  import Spinner from '#lib/components/Spinner.svelte';
  import ColorwayCards from '#lib/components/yarn-colorways/ColorwayCards.svelte';
  import ColorwayRows from '#lib/components/yarn-colorways/ColorwayRows.svelte';
  import SelectCheck from '#lib/components/yarn-colorways/SelectCheck.svelte';
  import {
    checkboxLabel,
    type ColorwaySelection,
  } from '#lib/components/yarn-colorways/colorway-utils.js';
  import {
    CARD_BOX,
    CARD_HOVER,
    ROW_FOCUS,
  } from '#lib/constants/class-constants.js';
  import { colorwayLabel, messageForRemoveOne } from '#lib/stash/messages.js';
  import { stashListHref } from '#lib/stash/yarn-key.js';
  import { myStash, type StashColorway } from '#lib/storage/stash.svelte.js';
  import type { PageLayout } from '#lib/types/page-types.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { openStashSelect } from '#lib/utils/open-stash-select.js';
  import { runStash } from '#lib/utils/stash-actions.js';
  import { catalogYarnInfo, stashYarnSummary } from '#lib/utils/stash-yarn.js';
  import {
    ArrowLeftIcon,
    ListChecksIcon,
    PackageMinusIcon,
  } from '@lucide/svelte';
  import { tick } from 'svelte';

  let {
    brandId,
    yarnId,
    catalogReady,
    focusHeading = false,
    onfocused,
    pick,
    onback,
  }: {
    brandId: string;
    yarnId: string;
    /** The catalog is loaded, so the colorways are resolved against it */
    catalogReady: boolean;
    /** Arrived from another screen: move focus to the heading (then `onfocused`) */
    focusHeading?: boolean;
    onfocused?: () => void;
    /** Picking colors: colorways are checkboxes (`checkbox` and `pickNumber` set) */
    pick?: ColorwaySelection;
    /** Picking colors: Back goes to the yarn list in place */
    onback?: () => void;
  } = $props();

  let layout = $state<PageLayout>('grid');
  let heading = $state<HTMLElement>();

  const yarn = $derived(
    catalogReady ? myStash.yarn(brandId, yarnId) : undefined,
  );
  // Names from My Stash, else the catalog (a yarn with nothing left in it)
  const info = $derived(
    yarn
      ? {
          brandName: yarn.brandName,
          yarnName: yarn.yarnName,
          weightName: catalogYarnInfo(brandId, yarnId)?.weightName,
        }
      : catalogReady
        ? catalogYarnInfo(brandId, yarnId)
        : undefined,
  );
  const listed = $derived(
    (yarn?.colorways ?? [])
      .filter((colorway) => colorway.listed && colorway.colorway)
      .map((colorway) => colorway.colorway as Color),
  );
  const notListed = $derived((yarn?.colorways ?? []).filter((c) => !c.listed));
  const name = $derived(info ? `${info.brandName} · ${info.yarnName}` : '');

  /** A colorway the catalog no longer lists, as a color to pick: its saved name and hex */
  const asColor = (colorway: StashColorway): Color => ({
    hex: colorway.hex,
    name: colorway.name,
    brandId: colorway.brandId,
    yarnId: colorway.yarnId,
    brandName: info?.brandName,
    yarnName: info?.yarnName,
  });

  // Arriving from the list: the heading says where you are
  $effect(() => {
    if (!focusHeading || !heading || !catalogReady || !myStash.ready) return;
    heading.focus({ preventScroll: false });
    onfocused?.();
  });

  // Removing a colorway takes away the card the focus was on (its menu's
  // button): the heading takes the focus, so it isn't lost to the page's top
  let before = -1;
  $effect(() => {
    const now = yarn?.colorways.length ?? 0;
    const was = before;
    before = now;
    if (was <= now) return;
    void tick().then(() =>
      setTimeout(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected)
          heading?.focus();
      }, 50),
    );
  });

  // The colorways to check off, in a dialog: whichever way it closes, the
  // focus returns to the heading
  const selectMore = () =>
    openStashSelect({
      yarn: { brandId, yarnId },
      finalFocus: () => heading ?? null,
    });

  const removeNotListed = (colorway: StashColorway) =>
    runStash(
      () => myStash.removeEntries([colorway.entryId]),
      (done) => messageForRemoveOne(done, colorwayLabel(colorway)),
    );
</script>

{#snippet notListedInfo(colorway: StashColorway)}
  <span
    class="size-12 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
    style="background:{colorway.hex}"
    aria-hidden="true"
  ></span>
  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
    <span class="leading-tight font-semibold text-pretty">{colorway.name}</span>
    <span class="text-surface-700-300 text-xs">{colorway.hex}</span>
    <span
      class="bg-surface-200-800 text-surface-950-50 mt-0.5 w-fit rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
      >No longer listed</span
    >
  </span>
{/snippet}

{#snippet selectButton(label: string)}
  <button type="button" class="btn preset-tonal-primary" onclick={selectMore}>
    <ListChecksIcon aria-hidden="true" />
    {label}<span class="sr-only"> from {name}</span>
  </button>
{/snippet}

<div class="flex flex-col gap-4">
  {#if onback}
    <button
      type="button"
      class="btn hover:preset-tonal-surface -ml-2 w-fit"
      onclick={onback}
    >
      <ArrowLeftIcon aria-hidden="true" />
      My Stash
    </button>
  {:else}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- this page, with a hash -->
    <a
      href={stashListHref({ brandId, yarnId })}
      class="btn hover:preset-tonal-surface -ml-2 w-fit"
    >
      <ArrowLeftIcon aria-hidden="true" />
      My Stash
    </a>
  {/if}

  {#if !catalogReady || !myStash.ready}
    <div class="mx-auto my-6" role="status" aria-label="Loading My Stash">
      <Spinner />
    </div>
  {:else if !info}
    <div class="flex flex-col gap-1" data-testid="stash-yarn-missing">
      <h3 bind:this={heading} tabindex="-1" class="h3 outline-none">
        Yarn Not Found
      </h3>
      <p>That yarn isn't in the catalog.</p>
    </div>
  {:else}
    <header class="flex flex-col gap-1">
      <h3
        bind:this={heading}
        tabindex="-1"
        class="h3 mb-0 text-balance outline-none"
      >
        {name}
      </h3>
      <p class="text-surface-700-300 text-sm">
        {#if yarn}
          {stashYarnSummary({
            weightName: info.weightName,
            colorways: yarn.colorways.length,
            notListed: notListed.length,
          })}
        {:else}
          {info.weightName ? `${info.weightName} · ` : ''}No colorways in My
          Stash
        {/if}
      </p>
    </header>

    <div class="flex flex-wrap items-center gap-2">
      {#if !pick}
        {@render selectButton(yarn ? 'Select More' : 'Select Colorways')}
      {/if}
      {#if listed.length}
        <ListOptions bind:layout fillOption />
      {/if}
    </div>

    {#if !yarn}
      <p data-testid="stash-yarn-empty">
        None of this yarn's colorways are in My Stash. Select Colorways to check
        off the ones you own.
      </p>
    {/if}

    {#if listed.length}
      <section class="flex flex-col gap-2" aria-label="Colorways you own">
        {#if layout === 'grid'}
          <ColorwayCards
            colorways={listed}
            showStashBadge={false}
            selection={pick}
          />
        {:else}
          <ColorwayRows
            colorways={listed}
            showStashBadge={false}
            selection={pick}
          />
        {/if}
      </section>
    {/if}

    {#if notListed.length}
      <section
        class="flex flex-col gap-2"
        aria-labelledby="stash-not-listed"
        data-testid="stash-not-listed"
      >
        <h4 id="stash-not-listed" class="h5 mb-0">No Longer Listed</h4>
        <p class="text-surface-700-300 max-w-prose text-sm">
          These were in My Stash when you saved them, but the catalog doesn't
          list them anymore. {pick
            ? 'You can still pick their saved colors.'
            : 'Filters and matching skip them. You can still remove them.'}
        </p>
        <ul class="flex w-full flex-col gap-2">
          {#each notListed as colorway (colorway.entryId)}
            {#if pick}
              {@const color = asColor(colorway)}
              {@const checked = pick.isSelected(color)}
              {@const number = checked ? pick.pickNumber?.(color) : undefined}
              <li>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  aria-label="{checkboxLabel(color, number)}, no longer listed"
                  class={[
                    CARD_BOX,
                    CARD_HOVER,
                    ROW_FOCUS,
                    'flex w-full items-center gap-3 text-left',
                    checked && 'ring-primary-600-400 ring-2 ring-inset',
                  ]}
                  onclick={() => pick.ontoggle(color)}
                >
                  <SelectCheck selected={checked} {number} />
                  {@render notListedInfo(colorway)}
                </button>
              </li>
            {:else}
              <li class={[CARD_BOX, 'flex items-center gap-3']}>
                {@render notListedInfo(colorway)}
                <button
                  type="button"
                  class="btn hover:preset-tonal-surface shrink-0"
                  aria-label="Remove {colorwayLabel(colorway)} from My Stash"
                  onclick={() => removeNotListed(colorway)}
                >
                  <PackageMinusIcon aria-hidden="true" />
                  <span class="max-sm:sr-only">Remove</span>
                </button>
              </li>
            {/if}
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
</div>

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
  Yarn colorways as cards, like the palette's color cards: a round swatch on
  the card's top line with a "more" menu (⋮) at its end, then the name, yarn
  and match below it on the card. The ⋮ menu holds the link to buy or view
  it and the copy options. The cards share their grid row's tracks (subgrid),
  so across a row the names, yarns and matches line up.

  With View › Fill with color, the whole card takes the colorway's color,
  grown out of the swatch (which fades into it), with black or white text,
  whichever stands out on it. The match keeps its own surface.

  With `selection`, each card (but its ⋮ menu) is one toggle button (or, for
  `selection.checkbox`, a checkbox), led by a circle that's checked when it's
  selected (with its pick number, if the selection has them), beside the swatch.
  As checkboxes, Shift-click checks or unchecks the run from the one clicked
  before (RangeSelect).

  With View › Space between off, the cards meet in one block (`joined-grid`),
  and the cards at its corners round like it, so a selected or focused card's
  ring follows the block's corner rather than being cut off by it.
-->
<script lang="ts">
  import { ROW_FOCUS } from '#lib/constants/class-constants.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import ColorwayMoreMenu from './ColorwayMoreMenu.svelte';
  import SelectCheck from './SelectCheck.svelte';
  import { RangeSelect } from './range-select.svelte.js';
  import HelpIcon from '#lib/components/buttons/HelpIcon.svelte';
  import { linkUnavailableProps } from '#lib/utils/open-link-unavailable.js';
  import {
    colorwayKey,
    iconColorOn,
    rangeOn,
    matchPercent,
    selectionAttrs,
    swatchClass,
    type ColorwaySelection,
  } from './colorway-utils';
  import StashBadge from './StashBadge.svelte';
  import StashAmountButton from './StashAmountButton.svelte';
  import { STASH_ON, stashRef, loadStash } from '#lib/utils/stash-actions.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { spaced } from '#lib/components/item-spacing.js';
  import { fillFromSwatch, fillWithColor, mutedText } from './fill-with-color';

  interface Props {
    colorways: (Color & { delta?: number })[];
    selection?: ColorwaySelection;
    /** The "In My Stash" badge on owned colorways; off where everything shown is owned */
    showStashBadge?: boolean;
    /** Offers Find Similar Colors in each one's ⋮ menu */
    onfindsimilar?: (colorway: Color) => void;
    /** Offers Start a Palette with It in each one's ⋮ menu */
    onstartpalette?: (colorway: Color) => void;
    /** My Stash's amount for a colorway (the yarn's screen): its text, and the edit that opens it (a card that is itself a button shows only the text) */
    amountFor?: (
      colorway: Color,
    ) => { text: string | null; onedit: () => void } | undefined;
  }

  let {
    colorways,
    selection,
    showStashBadge = true,
    onfindsimilar,
    onstartpalette,
    amountFor,
  }: Props = $props();

  let filled = $derived(fillWithColor.on);
  // Shift-click checks or unchecks the run from the one clicked before
  const range = new RangeSelect();
  let joined = $derived(!spaced('grid'));
  // Joined, a card is a square in the block, with no border of its own
  let cardClass = $derived(joined ? '' : 'card border');

  $effect(() => {
    if (STASH_ON) loadStash();
  });
  const owned = (colorway: Color) =>
    showStashBadge && STASH_ON && myStash.has(stashRef(colorway));
  // A track for the match, "In My Stash" and "Link unavailable" only when some
  // card has one, so there's no empty track (and its gap) on every card
  let hasExtras = $derived(
    colorways.some(
      (colorway) =>
        matchPercent(colorway) !== undefined ||
        colorway.unavailable ||
        owned(colorway),
    ) || amountFor !== undefined,
  );
  // Literal, so Tailwind finds them. The card's own gap, not the grid's.
  let rows = $derived(
    `grid grid-rows-subgrid gap-y-1 ${hasExtras ? 'row-span-4' : 'row-span-3'}`,
  );

  function selectedClass(selected: boolean) {
    if (joined) {
      if (!selected) return '';
      return filled
        ? 'outline-2 -outline-offset-4 outline-current'
        : 'ring-primary-600-400 ring-2 ring-inset';
    }
    if (!selected) return 'border-surface-200-800';
    return `border-primary-600-400 ring-primary-600-400 ring-2 ${filled ? 'ring-offset-surface-50-950 ring-offset-2' : ''}`;
  }
</script>

<!-- Spans, since in a selectable card they're inside its button -->
{#snippet swatch(colorway: Color)}
  <span
    class="{swatchClass} {filled ? 'opacity-0' : ''}"
    style="background:{colorway.hex}"
    data-fill-origin
  ></span>
{/snippet}

{#snippet fillLayer(colorway: Color)}
  <span class="fill-layer" style="background:{colorway.hex}" aria-hidden="true"
  ></span>
{/snippet}

<!-- One per track: name, yarn, then match and "Link unavailable" -->
{#snippet details(colorway: Color & { delta?: number })}
  {@const match = matchPercent(colorway)}
  <span class="leading-tight font-semibold text-pretty">
    {colorway.name}
  </span>
  <span class="{mutedText(filled)} text-xs text-pretty">
    {colorway.brandName} · {colorway.yarnName}
  </span>
  <!-- Its track stays when this card has neither, if another has one -->
  {#if match !== undefined || colorway.unavailable || owned(colorway) || amountFor}
    <span class="flex flex-col items-start gap-1 pt-1">
      {#if showStashBadge}<StashBadge {colorway} />{/if}
      {#if amountFor}
        {@const amount = amountFor(colorway)}
        {#if amount}
          <StashAmountButton
            text={amount.text}
            label={colorway.name || colorway.hex || 'colorway'}
            onedit={selection ? undefined : amount.onedit}
          />
        {/if}
      {/if}
      {#if match !== undefined}
        <span
          class="bg-surface-200-800 text-surface-950-50 w-fit rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums"
        >
          {match}% match
        </span>
      {/if}
      {#if colorway.unavailable}
        <!-- Its ? only where the card isn't a button itself; there, the ⋮ menu's
        Link Unavailable… says the same -->
        <span class="{mutedText(filled)} text-xs leading-tight">
          {#if selection}
            Link unavailable
          {:else}
            <HelpIcon
              topic="link-unavailable"
              props={linkUnavailableProps(colorway)}
              title="Link unavailable: where this color came from"
            >
              {#snippet text()}Link unavailable{/snippet}
            </HelpIcon>
          {/if}
        </span>
      {/if}
    </span>
  {/if}
{/snippet}

<ul
  class="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 {joined
    ? 'joined-grid joined-corners bg-surface-50-950'
    : 'gap-3'}"
>
  {#each colorways as colorway (colorwayKey(colorway))}
    {#if selection}
      {@const selected = selection.isSelected(colorway)}
      <!-- Selected on a color: the ring stands off the card, so it shows
      even on a yarn close to the ring's own color. Joined, there's no room
      beside it, so it's inside: on a color, an outline in the text's color,
      as in ColorwayRows. -->
      <li
        class="{cardClass} bg-surface-50-950 relative isolate min-w-0 overflow-hidden {rows} {selectedClass(
          selected,
        )}"
        style:color={filled ? iconColorOn(colorway.hex) : undefined}
        data-fillable
        data-filled={filled || undefined}
        use:fillFromSwatch={filled}
      >
        {@render fillLayer(colorway)}
        <!-- The button fills the card and takes its corners, so its focus
        ring (inside it, not cut off by the card) follows them -->
        <button
          type="button"
          class="cursor-pointer rounded-[inherit] p-2 text-left {ROW_FOCUS} {rows} {filled
            ? 'hover-on-color'
            : 'hover:bg-surface-200-800/50'}"
          {...selectionAttrs(selection, colorway, selected)}
          onclick={(event) =>
            range.click(event, colorway, colorways, selection)}
          onkeydown={(event) =>
            range.key(event, colorway, colorways, selection)}
        >
          <!-- Room at the end for the ⋮ menu, which isn't part of the toggle -->
          <span class="mb-1 flex h-12 items-center gap-1 pr-12">
            <span class="flex size-8 shrink-0 items-center justify-center">
              <SelectCheck
                {selected}
                {filled}
                number={selection.pickNumber?.(colorway)}
              />
            </span>
            {@render swatch(colorway)}
          </span>
          {@render details(colorway)}
        </button>
        <!-- Over the swatch's line, a box the same height and as far down,
        so the button centers on that line whatever its own size -->
        <div class="absolute top-2 right-2 flex h-12 items-center">
          <ColorwayMoreMenu
            {colorway}
            onfindsimilar={onfindsimilar
              ? () => onfindsimilar(colorway)
              : undefined}
            onstartpalette={onstartpalette
              ? () => onstartpalette(colorway)
              : undefined}
            on={filled ? 'color' : 'surface'}
            stash={!selection.checkbox}
          />
        </div>
      </li>
    {:else}
      <li
        class="{cardClass} bg-surface-50-950 border-surface-200-800 relative isolate min-w-0 overflow-hidden p-2 {rows}"
        style:color={filled ? iconColorOn(colorway.hex) : undefined}
        data-fillable
        data-filled={filled || undefined}
        use:fillFromSwatch={filled}
      >
        {@render fillLayer(colorway)}
        <div class="mb-1 flex h-12 items-center gap-1">
          {@render swatch(colorway)}
          <span class="ml-auto flex items-center"
            ><ColorwayMoreMenu
              {colorway}
              onfindsimilar={onfindsimilar
                ? () => onfindsimilar(colorway)
                : undefined}
              onstartpalette={onstartpalette
                ? () => onstartpalette(colorway)
                : undefined}
              on={filled ? 'color' : 'surface'}
            /></span
          >
        </div>
        {@render details(colorway)}
      </li>
    {/if}
  {/each}
</ul>
{#if selection && rangeOn(selection)}
  <p class="sr-only" aria-live="polite">{range.announcement}</p>
{/if}

<!-- Joined, the block's corners (rounded, clipping the cards) fall on the
first card, the last in the first row, the first in the last row and, when
the last row is full, the last card: they take its radius too. One set per
column count, as the grid's own (2, sm 3, md 4, xl 5). -->
<style>
  .joined-corners > li:first-child {
    border-top-left-radius: var(--radius-container);
  }
  @media (width < 40rem) {
    .joined-corners > li:nth-child(2) {
      border-top-right-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(2n + 1):nth-last-child(-n + 2) {
      border-bottom-left-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(2n):last-child {
      border-bottom-right-radius: var(--radius-container);
    }
  }
  @media (width >= 40rem) and (width < 48rem) {
    .joined-corners > li:nth-child(3) {
      border-top-right-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(3n + 1):nth-last-child(-n + 3) {
      border-bottom-left-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(3n):last-child {
      border-bottom-right-radius: var(--radius-container);
    }
  }
  @media (width >= 48rem) and (width < 80rem) {
    .joined-corners > li:nth-child(4) {
      border-top-right-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(4n + 1):nth-last-child(-n + 4) {
      border-bottom-left-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(4n):last-child {
      border-bottom-right-radius: var(--radius-container);
    }
  }
  @media (width >= 80rem) {
    .joined-corners > li:nth-child(5) {
      border-top-right-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(5n + 1):nth-last-child(-n + 5) {
      border-bottom-left-radius: var(--radius-container);
    }
    .joined-corners > li:nth-child(5n):last-child {
      border-bottom-right-radius: var(--radius-container);
    }
  }
</style>

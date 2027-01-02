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
  Yarn colorways as rows, the cards laid out sideways: round swatch, name and yarn,
  match, and the same "more" menu (⋮) with the link to buy or view it and the
  copy options. The match sits at the row's end, or under the name where the
  list is narrow.

  With View › Fill with color, the whole row takes the colorway's color, as
  the cards do (see ColorwayCards), and the swatch's room closes as the color
  grows out of it, so the text moves over to the row's start.

  With `selection`, each row (but its ⋮ menu) is one toggle button (or, for
  `selection.checkbox`, a checkbox), led by a circle that's checked when it's
  selected (with its pick number, if the selection has them). As checkboxes,
  Shift-click checks or unchecks the run from the one clicked before (RangeSelect).

  With View › Space between on, each row is its own card, apart from the next.
-->
<script lang="ts">
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import ColorwayName from '#lib/components/ColorwayName.svelte';
  import { ROW_FOCUS } from '#lib/constants/class-constants.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import ColorwayMoreMenu from './ColorwayMoreMenu.svelte';
  import SelectCheck from './SelectCheck.svelte';
  import { RangeSelect } from './range-select.svelte.js';
  import HelpIcon from '#lib/components/buttons/HelpIcon.svelte';
  import { colorwayStatuses } from '#lib/utils/open-link-unavailable.js';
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
  import { STASH_ON, loadStash } from '#lib/utils/stash-actions.js';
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

  $effect(() => {
    if (STASH_ON) loadStash();
  });
  let filled = $derived(fillWithColor.on);
  // Shift-click checks or unchecks the run from the one clicked before
  const range = new RangeSelect();
  let isSpaced = $derived(spaced('list'));
  // Apart, each row is a card, rounded and bordered on its own (its
  // background is added only where a selected row's tint isn't)
  let rowClass = $derived(isSpaced ? 'card border-surface-200-800 border' : '');
</script>

{#snippet fillLayer(colorway: Color)}
  <span class="fill-layer" style="background:{colorway.hex}" aria-hidden="true"
  ></span>
{/snippet}

<!-- Spans, since in a selectable row they're inside its button -->
{#snippet matchPill(match: number, extra: string)}
  <span
    class="bg-surface-200-800 text-surface-950-50 w-fit shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums {extra}"
  >
    {match}% match
  </span>
{/snippet}

{#snippet row(colorway: Color & { delta?: number })}
  {const match = $derived(matchPercent(colorway))}
  <!-- Filled, the swatch's room closes (and its gap with it), so the text
  takes its place. The swatch inside keeps its size, so the fill grows from
  and shrinks into the same spot, open or closed. -->
  <span
    class="flex shrink-0 overflow-hidden {filled ? '-mr-3 w-0' : 'w-12'}"
    data-fill-collapse
  >
    <span
      class="{swatchClass} {filled ? 'opacity-0' : ''}"
      style="background:{colorway.hex}"
      data-fill-origin
    ></span>
  </span>
  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
    <span class="leading-tight font-semibold text-pretty"
      ><ColorwayName color={colorway} /></span
    >
    <span class="{mutedText(filled)} text-xs text-pretty">
      {colorway.brandName} - {colorway.yarnName}
    </span>
    {#each colorwayStatuses(colorway) as status (status.topic)}
      <!-- Its ? only where the row isn't a button itself; there, the ⋮ menu
      says the same -->
      <span class="{mutedText(filled)} text-left text-xs leading-4">
        {#if selection}
          {status.label}
        {:else}
          <HelpIcon
            small
            topic={status.topic}
            props={status.props}
            title={status.title}
          >
            {#snippet text()}{status.label}{/snippet}
          </HelpIcon>
        {/if}
      </span>
    {/each}
    {#if showStashBadge}<StashBadge {colorway} class="mt-0.5" />{/if}
    {#if amountFor}
      {const amount = $derived(amountFor(colorway))}
      {#if amount}
        <StashAmountButton
          text={amount.text}
          label={colorwayTitle(colorway) || colorway.hex || 'colorway'}
          onedit={selection ? undefined : amount.onedit}
        />
      {/if}
    {/if}
    <!-- Under the name where the list is narrow, so the name keeps its room -->
    {#if match !== undefined}{@render matchPill(
        match,
        'mt-0.5 @md:hidden',
      )}{/if}
  </span>
  {#if match !== undefined}{@render matchPill(match, 'hidden @md:inline')}{/if}
{/snippet}

<!-- Together, the end rows round like the list, and so do their toggle
buttons on the side they meet it, so a focused row's ring follows the list's
corners (not the ⋮ button, also right in the row). Apart, every row (and its
toggle button) rounds like a card. -->
<ul
  class="@container w-full {isSpaced
    ? '[&>li>[data-row-toggle]]:rounded-l-container flex flex-col gap-2'
    : 'rounded-container border-surface-200-800 bg-surface-50-950 divide-surface-200-800 [&>li:first-child]:rounded-t-container [&>li:first-child>[data-row-toggle]]:rounded-tl-container [&>li:last-child]:rounded-b-container [&>li:last-child>[data-row-toggle]]:rounded-bl-container divide-y overflow-hidden border'}"
>
  {#each colorways as colorway (colorwayKey(colorway))}
    {#if selection}
      {const selected = $derived(selection.isSelected(colorway))}
      <!-- Selected on a color: an outline in the text's color, which
      stands out on any yarn -->
      <li
        class="{rowClass} relative isolate flex items-center gap-1 overflow-hidden pr-2 {selected
          ? filled
            ? 'outline-2 -outline-offset-4 outline-current'
            : 'bg-primary-500/15'
          : ''} {isSpaced && !(selected && !filled) ? 'bg-surface-50-950' : ''}"
        style:color={filled ? iconColorOn(colorway.hex) : undefined}
        data-fillable
        data-filled={filled || undefined}
        {@attach fillFromSwatch(() => filled)}
      >
        {@render fillLayer(colorway)}
        <button
          type="button"
          class="{filled
            ? 'hover-on-color'
            : 'hover:bg-surface-200-800/50'} flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-2 text-left {ROW_FOCUS}"
          {...selectionAttrs(selection, colorway, selected)}
          onclick={(event) =>
            range.click(event, colorway, colorways, selection)}
          onkeydown={(event) =>
            range.key(event, colorway, colorways, selection)}
          data-row-toggle
        >
          <SelectCheck
            {selected}
            {filled}
            number={selection.pickNumber?.(colorway)}
          />
          {@render row(colorway)}
        </button>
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
      </li>
    {:else}
      <li
        class="{rowClass} relative isolate flex items-center gap-3 overflow-hidden p-2 {isSpaced
          ? 'bg-surface-50-950'
          : ''}"
        style:color={filled ? iconColorOn(colorway.hex) : undefined}
        data-fillable
        data-filled={filled || undefined}
        {@attach fillFromSwatch(() => filled)}
      >
        {@render fillLayer(colorway)}
        {@render row(colorway)}
        <ColorwayMoreMenu
          {colorway}
          onfindsimilar={onfindsimilar
            ? () => onfindsimilar(colorway)
            : undefined}
          onstartpalette={onstartpalette
            ? () => onstartpalette(colorway)
            : undefined}
          on={filled ? 'color' : 'surface'}
        />
      </li>
    {/if}
  {/each}
</ul>
{#if selection && rangeOn(selection)}
  <p class="sr-only" aria-live="polite">{range.announcement}</p>
{/if}

<!-- @component
  A colorway's yarn in the gauge's ranges (View › Yarn Details): a tile just
  before the days in each range and like them, "Yarn Needed" over what the
  project needs ("≈ 180 g"); a colorway in other gauge colors too shows this
  one's share over "of 730 g in all". In a narrow grid card (`card`) it's a row like the
  days: the label, then the figure at the end. For a color with a yarn the whole
  tile is one button opening Yarn Needed on that colorway's page (its amount in
  My Stash, or a nudge to sign in), with Back to the list; a custom color's is
  plain text. Never inside a button.
-->
<script lang="ts">
  import ApproxFigure from '#lib/components/ApproxFigure.svelte';
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import {
    formatNeededFigure,
    isCombined,
    partOf,
  } from '#lib/utils/yarn-needed.js';

  interface Props {
    line: NeedLineWithStash;
    /** The gauge color it's on: a colorway in other gauge colors too shows this one's share, of its total */
    gaugeId: string;
    index: number;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    /** In a grid card's days: a row (label, then the figure at the end) while the card is narrow, as the days are */
    card?: boolean;
    class?: string;
  }

  let {
    line,
    gaugeId,
    index,
    filled = false,
    card = false,
    class: className = '',
  }: Props = $props();

  const units = $derived(yarnNeededState.needUnits);
  const name = $derived(line.name || line.hex || 'this colorway');
  const combined = $derived(isCombined(line));
  const figure = $derived(
    formatNeededFigure(
      combined ? (partOf(line, gaugeId, index)?.padded ?? 0) : line.padded,
      units,
    ),
  );
  const total = $derived(formatNeededFigure(line.padded, units));
  // Opens Yarn Needed (for everyone) with this colorway's row highlighted
  const opens = $derived(line.inCatalog);

  // As the days' tiles beside it: in a narrow card, one row
  const layout = $derived(
    card
      ? 'min-w-0 @max-[15rem]:flex-row @max-[15rem]:items-baseline @max-[15rem]:gap-2'
      : 'self-start',
  );
</script>

<!-- A tile like the days in each range: label, then the figure -->
{#snippet tile()}
  <span
    class="{mutedText(filled)} text-xs whitespace-nowrap {card
      ? '@max-[15rem]:min-w-0 @max-[15rem]:flex-1 @max-[15rem]:truncate'
      : ''}">Yarn Needed</span
  >
  <span
    class="text-sm leading-tight font-semibold whitespace-nowrap {card
      ? '@max-[15rem]:shrink-0'
      : ''}"><ApproxFigure {figure} /></span
  >
  {#if combined}
    <span
      class="{mutedText(filled)} text-xs whitespace-nowrap {card
        ? '@max-[15rem]:shrink-0'
        : ''}">of {total} in all</span
    >
  {/if}
{/snippet}

{#if opens}
  <button
    type="button"
    class="rounded-tile {filled
      ? 'hover-on-color'
      : 'hover:preset-tonal-surface'} flex flex-col px-1.5 py-1 text-left tabular-nums {layout} {className}"
    aria-label="Yarn needed for {name}: about {figure}{combined
      ? `, of about ${total} in all`
      : ''}"
    onclick={() => openYarnNeeded(line.key)}
  >
    {@render tile()}
  </button>
{:else}
  <span class="flex flex-col px-1.5 py-1 tabular-nums {layout} {className}">
    {@render tile()}
  </span>
{/if}

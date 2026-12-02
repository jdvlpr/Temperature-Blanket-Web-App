<!-- @component
  A colorway's yarn in the gauge's ranges (View › Yarn Details): a tile just
  before the days in each range and like them, "Yarn Needed" over what the
  project needs ("≈ 180 g"). In a narrow grid card (`card`) it's a row like the
  days: the label, then the figure at the end. For a color with a yarn the whole
  tile is one button opening Yarn Needed on that colorway's page (its amount in
  My Stash, or a nudge to sign in), with Back to the list; a custom color's is
  plain text. Never inside a button.
-->
<script lang="ts">
  import ApproxFigure from '#lib/components/ApproxFigure.svelte';
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { formatNeededFigure } from '#lib/utils/yarn-needed.js';

  interface Props {
    line: NeedLineWithStash;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    /** In a grid card's days: a row (label, then the figure at the end) while the card is narrow, as the days are */
    card?: boolean;
    class?: string;
  }

  let {
    line,
    filled = false,
    card = false,
    class: className = '',
  }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
  const name = $derived(line.name || line.hex || 'this colorway');
  const figure = $derived(formatNeededFigure(line.padded, units));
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
{/snippet}

{#if opens}
  <button
    type="button"
    class="rounded-tile {filled
      ? 'hover-on-color'
      : 'hover:preset-tonal-surface'} flex flex-col px-1.5 py-1 text-left tabular-nums {layout} {className}"
    aria-label="Yarn needed for {name}: about {figure}"
    onclick={() => openYarnNeeded(line.key)}
  >
    {@render tile()}
  </button>
{:else}
  <span class="flex flex-col px-1.5 py-1 tabular-nums {layout} {className}">
    {@render tile()}
  </span>
{/if}

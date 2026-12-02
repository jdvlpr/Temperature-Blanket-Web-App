<!-- @component
  A colorway's yarn under a color in the gauge's ranges (View › Yarn Details):
  a tile like the days in each range, "Yarn Needed" over what the project needs
  ("about 180 g"). For a color with a yarn the whole tile is one button opening
  Yarn Needed on that colorway's page (its amount in My Stash, or a nudge to
  sign in), with Back to the list; a custom color's is plain text. Never inside
  a button.
-->
<script lang="ts">
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { STASH_ON } from '#lib/utils/stash-actions.js';
  import { formatNeededFigure } from '#lib/utils/yarn-needed.js';

  interface Props {
    line: NeedLineWithStash;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    class?: string;
  }

  let { line, filled = false, class: className = '' }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
  const name = $derived(line.name || line.hex || 'this colorway');
  const figure = $derived(formatNeededFigure(line.padded, units));
  const opens = $derived(STASH_ON && line.inCatalog);
</script>

<!-- A tile like the days in each range: label, then the figure -->
{#snippet tile()}
  <span class="{mutedText(filled)} text-xs whitespace-nowrap">Yarn Needed</span>
  <span class="text-sm leading-tight font-semibold whitespace-nowrap"
    >about {figure}</span
  >
{/snippet}

{#if opens}
  <button
    type="button"
    class="rounded-tile {filled
      ? 'hover-on-color'
      : 'hover:preset-tonal-surface'} flex flex-col self-start px-1.5 py-1 text-left tabular-nums {className}"
    aria-label="Yarn needed for {name}: about {figure}"
    onclick={() => openYarnNeeded(line.key)}
  >
    {@render tile()}
  </button>
{:else}
  <span class="flex flex-col self-start px-1.5 py-1 tabular-nums {className}">
    {@render tile()}
  </span>
{/if}

<!-- @component
  A colorway's yarn line under a color in the gauge's ranges (View › Yarn
  Details): a small "Yarn Needed" heading, then what the project needs ("About
  180 g"). For a color with a yarn that's a button opening Yarn Needed on that
  colorway's page (its amount in My Stash, or a nudge to sign in), with Back to
  the list; a custom color's is plain text. Never inside a button.
-->
<script lang="ts">
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { STASH_ON } from '#lib/utils/stash-actions.js';
  import { formatNeededFigure } from '#lib/utils/yarn-needed.js';
  import { ChevronRightIcon } from '@lucide/svelte';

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

<span class="flex min-w-0 flex-col items-start {className}">
  <span
    class="text-[0.6875rem] font-semibold tracking-wide uppercase {mutedText(
      filled,
    )}"
    aria-hidden="true">Yarn Needed</span
  >
  {#if opens}
    <button
      type="button"
      class="btn btn-sm -mx-2 h-auto min-h-0 gap-1 px-2 py-0.5 text-xs tabular-nums {filled
        ? 'hover-on-color'
        : 'hover:preset-tonal-surface'}"
      aria-label="Yarn needed for {name}: about {figure}"
      onclick={() => openYarnNeeded(line.key)}
    >
      <span>About <span class="font-semibold">{figure}</span></span>
      <ChevronRightIcon
        class="icon-sm shrink-0 opacity-60"
        aria-hidden="true"
      />
    </button>
  {:else}
    <span class="text-xs tabular-nums">
      <span class="sr-only">Yarn needed:</span>
      About <span class="font-semibold">{figure}</span>
    </span>
  {/if}
</span>

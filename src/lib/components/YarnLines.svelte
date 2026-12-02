<!-- @component
  A colorway's yarn line under a color in the gauge's ranges (View › Yarn
  Details): what the project needs ("Needs about 180 g"). For a color with a
  yarn it's a button opening Yarn Needed on that colorway's page (its amount in
  My Stash, or a nudge to sign in), with Back to the list; a custom color's is
  plain text. Never inside a button.
-->
<script lang="ts">
  import YarnNeedStatus from '#lib/components/YarnNeedStatus.svelte';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { STASH_ON } from '#lib/utils/stash-actions.js';
  import { formatNeeded } from '#lib/utils/yarn-needed.js';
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
  const opens = $derived(STASH_ON && line.inCatalog);
</script>

{#if opens}
  <button
    type="button"
    class="btn btn-sm h-auto min-h-0 gap-1 self-start py-0.5 {filled
      ? 'hover-on-color'
      : 'hover:preset-tonal-surface'} {className}"
    aria-label="Needs {formatNeeded(line.padded, units)} of {name}. Yarn Needed"
    onclick={() => openYarnNeeded(line.key)}
  >
    <YarnNeedStatus {line} compact {filled} />
    <ChevronRightIcon class="icon-sm shrink-0 opacity-60" aria-hidden="true" />
  </button>
{:else}
  <YarnNeedStatus {line} compact {filled} class={className} />
{/if}

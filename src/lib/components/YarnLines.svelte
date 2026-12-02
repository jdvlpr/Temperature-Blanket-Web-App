<!-- @component
  A colorway's yarn lines, the same in the Yarn Needed panel and under a color
  in the gauge's ranges (View › Yarn Details): what the project needs ("Needs
  ~180 g", with "Short by 40 g" when My Stash holds less), how much is in My
  Stash, and, for an amount in skeins, m or yd, the skein size it rests on
  ("Skein size: 100 g · 210 yd (default)" for the catalog's, "(this yarn)" for
  the person's size for the yarn, nothing after it for the colorway's own) with
  a Change button that opens that colorway's amount dialog in place. Never
  inside a button.
-->
<script lang="ts">
  import YarnNeedStatus from '#lib/components/YarnNeedStatus.svelte';
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { formatInStash } from '#lib/stash/amounts.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openStashAmount } from '#lib/utils/open-stash-amount.js';
  import { PackageIcon } from '@lucide/svelte';

  interface Props {
    line: NeedLineWithStash;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    class?: string;
  }

  let { line, filled = false, class: className = '' }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
  const held = $derived(
    line.entry ? formatInStash(line.entry, line.inStash, units) : null,
  );
  const name = $derived(line.name || line.hex || 'this colorway');
  const suffix = $derived(
    line.skeinLine?.source === 'default'
      ? ' (default)'
      : line.skeinLine?.source === 'yarn'
        ? ' (this yarn)'
        : '',
  );
</script>

<span class="flex min-w-0 flex-col items-start gap-0.5 {className}">
  <YarnNeedStatus {line} compact {filled} />
  {#if held && line.short === null}
    <span class="{mutedText(filled)} inline-flex items-center gap-1 text-xs">
      <PackageIcon class="icon-sm shrink-0" aria-hidden="true" />
      {held} in My Stash
    </span>
  {/if}
  {#if line.entry && line.skeinLine}
    <span
      class="inline-flex flex-wrap items-center gap-x-1 text-xs {mutedText(
        filled,
      )}"
    >
      <span>Skein size: {line.skeinLine.text}{suffix} ·</span>
      <button
        type="button"
        class="btn btn-sm {filled
          ? 'hover-on-color'
          : 'hover:preset-tonal-surface'}"
        aria-label="Change skein size for {name}"
        onclick={() =>
          line.entry &&
          openStashAmount(
            line.entry,
            [line.brandName, line.yarnName].filter(Boolean).join(' · '),
          )}>Change</button
      >
    </span>
  {/if}
</span>

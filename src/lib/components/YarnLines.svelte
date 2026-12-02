<!-- @component
  A colorway's yarn lines, the same in the Yarn Needed panel and under a color
  in the gauge's ranges (View › Yarn Details): what the project needs ("Needs
  about 180 g", with "Short by 40 g" when My Stash holds less), then how much is
  in My Stash with a Change button that opens that colorway's amount dialog in
  place (amount and skein size), short or not. A colorway with no amount says
  "No amount in My Stash"; one that isn't in My Stash says "None in My Stash"
  with Add, which adds it and opens the same dialog. Nothing about My Stash
  for a guest or a color with no yarn. Never inside a button.
-->
<script lang="ts">
  import YarnNeedStatus from '#lib/components/YarnNeedStatus.svelte';
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { formatInStash } from '#lib/stash/amounts.js';
  import type { StashEntry } from '#lib/storage/stash.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openStashAmount } from '#lib/utils/open-stash-amount.js';
  import { addToStash, STASH_ON } from '#lib/utils/stash-actions.js';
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
  const yarnName = $derived(
    [line.brandName, line.yarnName].filter(Boolean).join(' · '),
  );
  // Not in My Stash, as far as can be told: signed in, everything loaded
  const addable = $derived(
    STASH_ON &&
      !line.entry &&
      line.inCatalog &&
      myStash.signedIn &&
      myStash.known,
  );

  const ref = $derived({
    brandId: line.brandId ?? '',
    yarnId: line.yarnId ?? '',
    hex: line.hex ?? '',
    name: line.name ?? '',
  });

  const change = (entry: StashEntry) => openStashAmount(entry, yarnName);

  async function add() {
    const done = await addToStash(ref);
    if (!done) return;
    const entry = myStash.entryFor(ref);
    if (entry) change(entry);
  }

  const buttonClass = $derived(
    `btn btn-sm ${filled ? 'hover-on-color' : 'hover:preset-tonal-surface'}`,
  );
</script>

<span class="flex min-w-0 flex-col items-start gap-0.5 {className}">
  <YarnNeedStatus {line} compact {filled} />
  {#if line.entry || addable}
    <span
      class="inline-flex flex-wrap items-center gap-x-1 text-xs {mutedText(
        filled,
      )}"
    >
      <PackageIcon class="icon-sm shrink-0" aria-hidden="true" />
      {#if line.entry}
        <span
          >{held ? `${held} in My Stash` : 'No amount in My Stash'}<span
            aria-hidden="true"
          >
            ·</span
          ></span
        >
        <button
          type="button"
          class={buttonClass}
          aria-label="Change amount of {name} in My Stash"
          onclick={() => line.entry && change(line.entry)}>Change</button
        >
      {:else}
        <span>None in My Stash<span aria-hidden="true"> ·</span></span>
        <button
          type="button"
          class={buttonClass}
          aria-label="Add {name} to My Stash"
          onclick={add}>Add</button
        >
      {/if}
    </span>
  {/if}
</span>

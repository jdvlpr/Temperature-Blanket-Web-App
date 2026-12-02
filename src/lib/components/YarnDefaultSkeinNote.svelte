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
  Under a colorway in Yarn Needed: when the grams My Stash holds of it rest on
  the catalog's default skein size ("Uses the default skein size (100 g)"), with
  a Change button that opens that colorway's Amount in My Stash dialog in place,
  so the skein size can be set. Nothing when the colorway has its own size, a
  weight, or isn't in My Stash. Never inside a button.
-->
<script lang="ts">
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { formatWeight } from '#lib/stash/amounts.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openStashAmount } from '#lib/utils/open-stash-amount.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';

  interface Props {
    line: NeedLineWithStash;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    class?: string;
  }

  let { line, filled = false, class: className = '' }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
  const skein = $derived(
    catalogYarnInfo(line.brandId ?? '', line.yarnId ?? '')?.skein,
  );
  const name = $derived(line.name || line.hex || 'this colorway');
</script>

{#if line.entry && line.usesDefaultSkein && skein}
  <span
    class="inline-flex flex-wrap items-center gap-x-1 text-xs {mutedText(
      filled,
    )} {className}"
  >
    Uses the default skein size ({formatWeight(skein.grams, units)})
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

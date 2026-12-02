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
  What a colorway needs for the project ("about 180 g"), and a warning when My Stash
  holds less ("Short by 40 g": icon and words, never color alone). Nothing for
  how much is in My Stash when it covers it: that's the stash's to say, and a
  colorway that's fine shows no mark. Compact (a gauge's color row) says "Needs about 180 g".
-->
<script lang="ts">
  import { mutedText } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { NeedLineWithStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { formatWeight } from '#lib/stash/amounts.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { formatNeeded } from '#lib/utils/yarn-needed.js';
  import { TriangleAlertIcon } from '@lucide/svelte';

  interface Props {
    line: NeedLineWithStash;
    /** "Needs about 180 g" on one line, for a row of the gauge */
    compact?: boolean;
    /** On a yarn's color: no dimmed or tinted text, which could lose contrast */
    filled?: boolean;
    class?: string;
  }

  let {
    line,
    compact = false,
    filled = false,
    class: className = '',
  }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
</script>

<span
  class="inline-flex flex-wrap items-baseline gap-x-2 text-xs tabular-nums {className}"
>
  <span class="{mutedText(filled)} whitespace-nowrap">
    {#if compact}Needs
    {/if}<span class="font-semibold">{formatNeeded(line.padded, units)}</span>
  </span>
  {#if line.short !== null}
    <span
      class="inline-flex items-center gap-1 font-semibold {filled
        ? ''
        : 'text-warning-800-200'}"
    >
      <TriangleAlertIcon
        class="icon-sm shrink-0 self-center"
        aria-hidden="true"
      />
      Short by {formatWeight(line.short, units)}
    </span>
  {/if}
</span>

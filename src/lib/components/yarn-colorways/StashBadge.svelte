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
  "In My Stash" on a colorway's card or row: icon and words (never color alone),
  in the same pill as the match. Nothing for a colorway that isn't owned, for
  guests, or without accounts. A span, as in a selectable card it's inside its button.
-->
<script lang="ts">
  import { STASH_ON, stashRef } from '#lib/utils/stash-actions.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { PackageIcon } from '@lucide/svelte';

  let { colorway, class: className = '' }: { colorway: Color; class?: string } =
    $props();
</script>

{#if STASH_ON && myStash.has(stashRef(colorway))}
  <span
    class="bg-surface-200-800 text-surface-950-50 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap {className}"
  >
    <PackageIcon class="size-3.5 shrink-0" aria-hidden="true" />
    In My Stash
  </span>
{/if}

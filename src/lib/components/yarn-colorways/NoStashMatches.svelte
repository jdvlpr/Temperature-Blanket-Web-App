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
  What a finder says when In My Stash leaves nothing: My Stash is empty, or
  nothing in it matches the other filters, with a button that turns the filter
  off (none where it's only My Stash: Get Colors › My Library › Stash).
-->
<script lang="ts">
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { XIcon } from '@lucide/svelte';

  let {
    onclear,
  }: {
    /** Turns In My Stash off (the page then moves focus) */ onclear?: () => void;
  } = $props();

  let empty = $derived(myStash.ready && myStash.count === 0);
</script>

<div
  class="bg-warning-500/20 card my-2 flex w-full flex-col items-start gap-2 p-4"
>
  <p class="font-bold">
    {empty ? 'My Stash is empty' : 'Nothing in My Stash matches'}
  </p>
  <p class="text-sm">
    {empty
      ? 'Add colorways from the ⋮ menu on any colorway.'
      : onclear
        ? 'Try changing the other filters, or turn off In My Stash.'
        : 'Try changing the filters.'}
  </p>
  {#if onclear}
    <button
      type="button"
      class="btn preset-tonal-primary border-primary-600-400 border"
      onclick={onclear}
    >
      <XIcon aria-hidden="true" />
      Turn Off In My Stash
    </button>
  {/if}
</div>

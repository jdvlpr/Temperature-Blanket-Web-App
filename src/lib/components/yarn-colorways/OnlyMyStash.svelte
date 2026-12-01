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
  The "Only My Stash" filter's checkbox, last in a finder's Filters. Without
  accounts it isn't there. A guest who checks it is asked to sign in (My Stash
  needs an account), and it stays unchecked.
-->
<script lang="ts">
  import { myStash } from '#lib/storage/stash.svelte.js';
  import {
    STASH_ON,
    loadStash,
    promptStashSignIn,
  } from '#lib/utils/stash-actions.js';
  import type { ClassValue } from 'svelte/elements';

  let {
    checked = $bindable(false),
    class: className,
  }: { checked?: boolean; class?: ClassValue } = $props();

  $effect(() => {
    if (STASH_ON) loadStash();
  });
</script>

{#if STASH_ON}
  <label
    class={['flex w-fit cursor-pointer items-center gap-2 text-sm', className]}
  >
    <input
      type="checkbox"
      class="checkbox"
      checked={checked && myStash.signedIn}
      onchange={(event) => {
        const input = event.currentTarget;
        if (!myStash.signedIn) {
          input.checked = false;
          promptStashSignIn();
          return;
        }
        checked = input.checked;
      }}
    />
    <span>Only My Stash</span>
  </label>
{/if}

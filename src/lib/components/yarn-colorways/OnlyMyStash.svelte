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
  The "Only in My Stash" filter's switch, last in a finder's Filters. It's only
  there for someone signed in (without accounts, or signed out, there's no My
  Stash to filter by); if it was on and they sign out, it goes off.
-->
<script lang="ts">
  import ToggleSwitch from '#lib/components/buttons/ToggleSwitch.svelte';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { STASH_ON, loadStash } from '#lib/utils/stash-actions.js';
  import type { ClassValue } from 'svelte/elements';

  let {
    checked = $bindable(false),
    class: className,
  }: { checked?: boolean; class?: ClassValue } = $props();

  $effect(() => {
    if (STASH_ON) loadStash();
  });

  // Signed out, the filter is off, so it's off when they sign in again too
  $effect(() => {
    if (checked && !myStash.signedIn) checked = false;
  });
</script>

{#if STASH_ON && myStash.signedIn}
  <div class={className}>
    <ToggleSwitch label="Only in My Stash" bind:checked />
  </div>
{/if}

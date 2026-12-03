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
  Marks a feature that's new in this release until it's used (newFeatures):
  a dot, as by What's New in the navigation, where room is tight (a segment),
  or a small "New" badge. Screen readers hear ", new" either way.
-->
<script lang="ts">
  import {
    newFeatures,
    type NewFeature,
  } from '#lib/storage/new-features.svelte.js';
  import { onMount } from 'svelte';

  let {
    feature,
    badge = false,
  }: {
    feature: NewFeature;
    /** A "New" badge instead of a dot */
    badge?: boolean;
  } = $props();

  // After hydration, as the server can't know what this browser has seen
  let mounted = $state(false);
  onMount(() => (mounted = true));
</script>

{#if mounted && newFeatures.is(feature)}
  {#if badge}
    <span
      class="badge preset-filled-primary-500 px-1.5 py-0 text-xs font-semibold"
      aria-hidden="true">New</span
    >
  {:else}
    <span
      class="bg-primary-500 inline-block size-2 shrink-0 rounded-full align-middle"
      aria-hidden="true"
    ></span>
  {/if}
  <span class="sr-only">, new</span>
{/if}

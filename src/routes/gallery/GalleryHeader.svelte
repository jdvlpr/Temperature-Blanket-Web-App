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
  The top of both Gallery pages: the title with View Globe at its right, then
  Projects | Yarn Palettes with the whole gallery's count of each
  (`galleryTotals`: remembered, refreshed once a visit).
-->
<script lang="ts">
  import { resolve } from '$app/paths';
  import CollectionNav from '#lib/components/CollectionNav.svelte';
  import { galleryTotals } from '#lib/state/gallery-totals.svelte.js';
  import { EarthIcon } from '@lucide/svelte';
  import { onMount } from 'svelte';

  let { current }: { current: 'projects' | 'palettes' } = $props();

  onMount(() => galleryTotals.refresh());
</script>

<div class="mt-4 flex flex-wrap items-center justify-between gap-2">
  <h1 class="h1 text-gradient">Gallery</h1>
  <a
    href={resolve('/globe')}
    class="btn hover:preset-tonal-surface items-center gap-1"
  >
    <EarthIcon />
    View Globe
  </a>
</div>
<CollectionNav
  label="Gallery"
  {current}
  projectsHref={resolve('/gallery')}
  palettesHref={resolve('/gallery/palettes')}
  projectsCount={galleryTotals.projects}
  palettesCount={galleryTotals.palettes}
/>

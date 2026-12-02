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
  Yarn Needed in each design's settings: the saved test swatch in one line (or
  that there's none yet), and a button opening the Yarn Needed dialog, where
  it's entered and the yarn for each color is listed.
-->
<script lang="ts">
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { PackageIcon } from '@lucide/svelte';

  const measure = $derived(yarnNeededState.measure);
  const grams = $derived(
    measure ? String(Number(measure.grams.toFixed(1))) : '',
  );
</script>

<div class="flex w-full max-w-2xl flex-col items-start gap-2">
  <p class="text-pretty" data-testid="yarn-needed-summary">
    {#if measure}
      <span class="font-semibold">Test swatch:</span>
      {grams} g for {yarnNeededState.savedFor}
    {:else}
      No test swatch yet. Weigh one to see about how much yarn each color needs.
    {/if}
  </p>
  <button
    type="button"
    class="btn preset-tonal-primary"
    onclick={() => openYarnNeeded()}
  >
    <PackageIcon aria-hidden="true" />
    Yarn Needed…
  </button>
</div>

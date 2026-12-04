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
  Yarn Needed under each design's settings (rendered once by Previews.svelte),
  a card like theirs: the saved test swatch in one line and a button opening
  the Yarn Needed dialog; with no test swatch yet, a line saying what one is
  for and Add Test Swatch… (the gauge View menu's words), which opens the same
  dialog, where it's entered.
-->
<script lang="ts">
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { PackageIcon, ScaleIcon } from '@lucide/svelte';
  import NewMark from '#lib/components/NewMark.svelte';

  const measure = $derived(yarnNeededState.measure);
  // In the Yarn Needed weight (g or oz), as its dialog shows it
  const weight = $derived(
    measure ? yarnNeededState.swatchWeight(measure.grams) : '',
  );
</script>

<div
  class="preset-outlined-surface-300-700 card flex max-w-md flex-col items-start gap-4 p-4"
>
  <p class="flex items-center gap-2 text-2xl font-bold">
    Yarn Needed <NewMark feature="yarn-needed" badge />
  </p>
  <p class="text-pretty" data-testid="yarn-needed-summary">
    {#if measure}
      <span class="font-semibold">Test swatch:</span>
      {weight} for {yarnNeededState.savedFor}
    {:else}
      Weigh a test swatch to see about how much yarn each color needs.
    {/if}
  </p>
  <button
    type="button"
    class="btn preset-tonal-primary"
    onclick={() => openYarnNeeded()}
  >
    {#if measure}
      <PackageIcon aria-hidden="true" />
      Yarn Needed…
    {:else}
      <ScaleIcon aria-hidden="true" />
      Add Test Swatch…
    {/if}
  </button>
</div>

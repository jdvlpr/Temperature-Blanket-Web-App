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

<script lang="ts">
  import YarnNeededSummary from '#lib/components/YarnNeededSummary.svelte';
  import NumberInputButton from '#lib/components/buttons/NumberInputButton.svelte';
  import ToggleSwitchGroup from '#lib/components/buttons/ToggleSwitchGroup.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { capitalizeFirstLetter } from '#lib/utils/other-utils.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import Preview from './Preview.svelte';
  import { chevronsPreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());
</script>

<PreviewInfo previewTitle={chevronsPreview.name}>
  {#snippet description()}
    <p>
      Each {weather.grouping} is represented by a row of chevrons, added from top
      to bottom.
    </p>
  {/snippet}
  {#snippet details()}
    {#if chevronsPreview.details.rows}
      <p>
        There are <span class="font-semibold"
          >{chevronsPreview.details.rows}
          {pluralize('row', chevronsPreview.details.rows)}</span
        >.
      </p>
    {/if}
  {/snippet}
</PreviewInfo>

<div class="w-full"><Preview /></div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Settings</p>

  <div class="text-left">
    <ToggleSwitchGroup
      groupLabel={`Color Each Row Using the ${capitalizeFirstLetter(weather.grouping)}'s`}
      {targets}
      bind:value={chevronsPreview.settings.selectedTargets}
    />
  </div>

  <NumberInputButton
    bind:value={chevronsPreview.settings.chevronsPerRow}
    title="Chevrons Per Row"
  />

  <NumberInputButton
    bind:value={chevronsPreview.settings.chevronSideLength}
    title="Chevron Side Length"
  />
</div>

<YarnNeededSummary />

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
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { onMount } from 'svelte';
  import { dialog, toast } from '#lib/state/page-state.svelte.js';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import { LoaderCircleIcon, ScaleIcon } from '@lucide/svelte';
  import { openYarnNeeded } from '#lib/utils/open-yarn-needed.js';
  import { exportToGoogleSheet, prepareGoogleExport } from './client';
  import type { ExportOptions } from './types';

  onMount(() => {
    prepareGoogleExport().catch((err) => {
      console.error('Failed to prepare Google Export:', err);
    });
  });

  let isExporting = $state(false);

  // Data to include options
  let includeHighTemp = $state(true);
  let includeAvgTemp = $state(false);
  let includeLowTemp = $state(false);
  let includeRain = $state(false);
  let includeSnow = $state(false);
  let includeDayLength = $state(false);
  let includeMoon = $state(false);

  // Gauges to apply options
  let applyTempGauge = $state(true);
  let applyRainGauge = $state(false);
  let applySnowGauge = $state(false);
  let applyDaytimeGauge = $state(false);
  let applyMoonGauge = $state(false);

  // Additional options
  let includeDayCounts = $state(true);
  let includeYarnNeeded = $state(true);
  // Only with a test swatch (and something to weigh it against)
  let hasYarnNeeded = $derived(!!yarnNeededState.result?.lines.length);

  // Check which gauges are available
  let hasTempGauge = $derived(gauges.allCreated.some((g) => g.id === 'temp'));
  let hasRainGauge = $derived(gauges.allCreated.some((g) => g.id === 'prcp'));
  let hasSnowGauge = $derived(gauges.allCreated.some((g) => g.id === 'snow'));
  let hasDaytimeGauge = $derived(
    gauges.allCreated.some((g) => g.id === 'dayt'),
  );
  let hasMoonGauge = $derived(gauges.allCreated.some((g) => g.id === 'moon'));

  async function handleExport() {
    isExporting = true;

    const options: ExportOptions = {
      dataToInclude: {
        tmax: includeHighTemp,
        tavg: includeAvgTemp,
        tmin: includeLowTemp,
        prcp: includeRain,
        snow: includeSnow,
        dayt: includeDayLength,
        moon: includeMoon,
      },
      gaugesToApply: {
        temp: applyTempGauge && hasTempGauge,
        prcp: applyRainGauge && hasRainGauge,
        snow: applySnowGauge && hasSnowGauge,
        dayt: applyDaytimeGauge && hasDaytimeGauge,
        moon: applyMoonGauge && hasMoonGauge,
      },
      includeDayCounts,
      includeYarnNeeded: includeYarnNeeded && hasYarnNeeded,
    };

    try {
      const url = await exportToGoogleSheet(options);

      // Try to open the spreadsheet
      const opened = window.open(url, '_blank');

      if (!opened) {
        // Popup was blocked - show clickable link
        toast.trigger({
          message: `<div class="flex flex-wrap items-center justify-center gap-2">Google Sheet created! <a href="${url}" target="_blank" class="link font-bold">Click here to open</a></div>`,
          category: 'success',
          autohide: false,
        });
      } else {
        toast.trigger({
          message: `<div class="flex flex-wrap items-center justify-center gap-2">Google Sheet created successfully! <a href="${url}" target="_blank" class="link ml-2">Open again</a></div>`,
          category: 'success',
          autohide: false,
        });
      }
      dialog.close();
    } catch (error) {
      toast.trigger({
        message: `Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        category: 'error',
        autohide: false,
      });
    } finally {
      isExporting = false;
    }
  }
</script>

<div class="flex flex-col gap-4 px-4 pt-2">
  <div class="flex flex-col gap-1">
    <h3 class="font-semibold">Weather Data</h3>
    <div class="flex flex-col gap-1">
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          class="checkbox"
          bind:checked={includeHighTemp}
        />
        <span>High Temperature</span>
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="checkbox" bind:checked={includeAvgTemp} />
        <span>Average Temperature</span>
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="checkbox" bind:checked={includeLowTemp} />
        <span>Low Temperature</span>
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="checkbox" bind:checked={includeRain} />
        <span>Rain</span>
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="checkbox" bind:checked={includeSnow} />
        <span>Snow</span>
      </label>
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          class="checkbox"
          bind:checked={includeDayLength}
        />
        <span>Daytime</span>
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" class="checkbox" bind:checked={includeMoon} />
        <span>Moon Phase</span>
      </label>
    </div>
  </div>

  <div class="flex flex-col gap-1">
    <div class="flex flex-col">
      <h3 class="font-semibold">Gauges</h3>
      <p class="text-surface-700-300 text-xs">Colors & Ranges</p>
    </div>
    <div class="flex flex-col gap-1">
      {#if hasTempGauge}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={applyTempGauge}
          />
          <span>Temperature Gauge</span>
        </label>
      {/if}
      {#if hasRainGauge}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={applyRainGauge}
          />
          <span>Rain Gauge</span>
        </label>
      {/if}
      {#if hasSnowGauge}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={applySnowGauge}
          />
          <span>Snow Gauge</span>
        </label>
      {/if}
      {#if hasDaytimeGauge}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={applyDaytimeGauge}
          />
          <span>Daytime Gauge</span>
        </label>
      {/if}
      {#if hasMoonGauge}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={applyMoonGauge}
          />
          <span>Moon Gauge</span>
        </label>
      {/if}
      {#if !hasTempGauge && !hasRainGauge && !hasSnowGauge && !hasDaytimeGauge && !hasMoonGauge}
        <p class="text-surface-500 text-sm">No gauges have been created yet.</p>
      {/if}
    </div>
  </div>

  {#if (applyTempGauge || applyRainGauge || applySnowGauge || applyDaytimeGauge || applyMoonGauge) && (hasTempGauge || hasRainGauge || hasSnowGauge || hasDaytimeGauge || hasMoonGauge)}
    <div class="flex flex-col gap-1">
      <h3 class="font-semibold">Gauge Options</h3>
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          class="checkbox"
          bind:checked={includeDayCounts}
        />
        <span>Show number of days in ranges</span>
      </label>
      <!-- As the View menu: with no test swatch there's nothing to show, so
      it's shown but can't be chosen, says why, and has a way to add one -->
      {#if hasYarnNeeded}
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox"
            bind:checked={includeYarnNeeded}
          />
          <span>Show yarn needed</span>
        </label>
      {:else}
        <label class="flex items-start gap-2">
          <input
            type="checkbox"
            class="checkbox mt-0.5"
            checked={false}
            disabled
          />
          <span class="flex flex-col">
            <span>Show yarn needed</span>
            <span class="text-surface-700-300 text-xs"
              >Add a test swatch first</span
            >
          </span>
        </label>
        <button
          type="button"
          class="btn btn-sm hover:preset-tonal-surface self-start"
          onclick={() => openYarnNeeded()}
        >
          <ScaleIcon class="icon-sm" aria-hidden="true" />
          Add Test Swatch…
        </button>
      {/if}
    </div>
  {/if}

  <p class="max-w-md text-center text-sm italic">
    A new Google Sheet will be saved to your Google Drive. You may need to allow
    popups in order to authenticate with Google.
  </p>

  <DialogFooter>
    <button
      class={BTN_SECONDARY}
      onclick={dialog.dismiss}
      disabled={isExporting}
    >
      Cancel
    </button>
    <button
      class={BTN_PRIMARY}
      onclick={handleExport}
      disabled={isExporting}
      data-retry-export
    >
      {#if isExporting}
        <LoaderCircleIcon class="animate-spin" />
        Creating...
      {:else}
        Create
      {/if}
    </button>
  </DialogFooter>
</div>

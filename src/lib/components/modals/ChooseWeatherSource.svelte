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

<script>
  import { OPEN_METEO_MODELS } from '#lib/constants/weather-constants.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { locations } from '#lib/state/location-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import {
    ClockIcon,
    ExternalLinkIcon,
    Grid3X3Icon,
    InfoIcon,
  } from '@lucide/svelte';
  import ToggleSwitch from '../buttons/ToggleSwitch.svelte';
  import GettingWeatherWarnCustomWeather from './GettingWeatherWarnCustomWeather.svelte';
  import SaveAndCloseButtons from './SaveAndCloseButtons.svelte';
  import { weatherSearch } from '#lib/state/weather-search.svelte.js';

  let warnSearchAgain = $derived.by(() => {
    if (!weather.data.length) return false;

    return (
      weather.source.useSecondary !== useSecondary ||
      weather.source.name !== sourceName ||
      (weather.source.name === 'Meteostat' &&
        weather.source.settings.meteoStat.model !== meteostatModel) ||
      (weather.source.name === 'Open-Meteo' &&
        weather.source.settings.openMeteo.model !== openMeteoModel)
    );
  });

  let sourceName = $state(weather.source.name);

  let useSecondary = $state(weather.source.useSecondary);

  let meteostatModel = $state(weather.source.settings.meteoStat.model);

  let openMeteoModel = $state(weather.source.settings.openMeteo.model);

  async function _onOkay() {
    const _warnSearchAgain = warnSearchAgain; // save a copy of the current derived value

    // The settings to go back to if the new search is cancelled
    const previous = $state.snapshot(weather.source);
    const onCancel = () => Object.assign(weather.source, previous);

    weather.source.name = sourceName;
    weather.source.useSecondary = useSecondary;
    weather.source.settings.meteoStat.model = meteostatModel;
    weather.source.settings.openMeteo.model = openMeteoModel;

    dialog.close();

    if (_warnSearchAgain) {
      if (weather.isUserEdited) {
        dialog.trigger({
          type: 'component',
          component: {
            ref: GettingWeatherWarnCustomWeather,
            props: { onCancel },
          },
        });
      } else {
        weatherSearch.start({ onCancel });
      }
    }
  }
</script>

<div class="flex w-full flex-col items-start gap-2 px-2 py-2 text-left sm:px-4">
  <label class="label">
    <span class="label-text">Choose a Weather Source</span>
    <select class="select" bind:value={sourceName}>
      <option value="Open-Meteo">Open-Meteo</option>
      <option value="Meteostat">Meteostat</option>
    </select>
  </label>

  {#if sourceName === 'Open-Meteo'}
    <div class="flex w-full flex-col items-start justify-center text-sm">
      <p class="">5 day delay</p>

      <p>
        Website: <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
          class="link"
        >
          <span class="inline-flex gap-1 underline">
            open-meteo.com <ExternalLinkIcon
              class="icon-sm relative top-0.5 inline"
            />
          </span>
        </a>
      </p>

      <p class="opacity-60">
        Includes data from the <a
          href="https://cds.climate.copernicus.eu/cdsapp#!/dataset/reanalysis-era5-land?tab=overview"
          rel="noopener noreferrer"
          target="_blank"
          class="link"
          data-svelte-h="svelte-exm2vv">Copernicus Program</a
        >
        and
        <a
          href="https://open-meteo.com/en/license"
          target="_blank"
          rel="noopener noreferrer"
          class="link">others</a
        >. Licenced under
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          class="link"
          rel="noreferrer noopener">CC BY 4.0</a
        >. All weather data is subject to change if the provider updates their
        models.
      </p>
    </div>
  {:else if sourceName === 'Meteostat'}
    <div class="flex w-full flex-col items-start justify-center text-sm">
      <p class="">1 to 7 day delay</p>

      <p>
        Website: <a
          href="https://meteostat.net"
          rel="noopener noreferrer"
          class="link"
          target="_blank"
        >
          <span class="inline-flex gap-1 underline">
            meteostat.net <ExternalLinkIcon
              class="icon-sm relative top-0.5 inline"
            />
          </span>
        </a>
      </p>

      <p class="opacity-60">
        <a
          href="https://dev.meteostat.net/quality.html"
          target="_blank"
          class="link w-fit">Data Quality</a
        >.
        <a
          href="https://dev.meteostat.net/sources.html"
          target="_blank"
          class="link w-fit">Data Sources</a
        >. Raw data provided by
        <a
          href="https://www.noaa.gov/"
          target="_blank"
          rel="noopener noreferrer"
          class="link"
          data-svelte-h="svelte-1wlhtuj">NOAA</a
        >,
        <a
          href="https://www.dwd.de/"
          target="_blank"
          rel="noopener noreferrer"
          class="link">DWD</a
        >
        and
        <a
          href="https://dev.meteostat.net/sources.html"
          target="_blank"
          rel="noopener noreferrer"
          class="link">others</a
        >. Licensed under
        <a
          href="https://creativecommons.org/licenses/by-nc/4.0/"
          target="_blank"
          rel="noopener noreferrer"
          class="link">CC BY-NC 4.0.</a
        > All weather data is subject to change if the provider updates their models.
      </p>
    </div>
  {/if}
  <div class="">
    <ToggleSwitch
      bind:checked={useSecondary}
      label="If data is not available, automatically try the other weather source."
    />
  </div>

  <p class="w-full text-xl font-bold">Settings</p>

  {#if sourceName === 'Open-Meteo'}
    <div class="flex flex-col gap-2">
      <p class="font-bold">Choose a Model</p>

      {#each OPEN_METEO_MODELS as { value, title, timespan, resolution, details }, keyIndex (keyIndex)}
        <div
          class={[
            'rounded-container flex flex-col gap-1 border p-2',
            openMeteoModel === value && sourceName === 'Open-Meteo'
              ? 'border-primary-600-400 bg-primary-100/50 dark:bg-primary-950/30'
              : 'border-transparent',
          ]}
        >
          <label class="flex items-center gap-2 font-bold">
            <input
              type="radio"
              class="radio flex items-center gap-2"
              {value}
              disabled={sourceName !== 'Open-Meteo'}
              bind:group={openMeteoModel}
            />
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- the app's own model descriptions -->
            {@html title}
          </label>
          <div class="ml-4 flex flex-col gap-1 text-sm">
            <p class="">
              <ClockIcon class="icon-sm relative -top-[2px] mr-1 inline" />
              {timespan}
            </p>
            <p class="">
              <Grid3X3Icon class="relative -top-[2px] mr-1 inline size-4" />
              {resolution}
            </p>
            <p class="">
              <InfoIcon class="icon-sm relative -top-[2px] mr-1 inline" />
              <!-- eslint-disable-next-line svelte/no-at-html-tags -- the app's own model descriptions -->
              {@html details}
            </p>
          </div>
        </div>
      {/each}
    </div>
  {:else if sourceName === 'Meteostat'}
    <div class="mt-2 flex w-full flex-col gap-1">
      <label class="flex items-center gap-2 pb-1 font-bold">
        <input
          type="checkbox"
          class="checkbox"
          disabled={sourceName !== 'Meteostat'}
          bind:checked={meteostatModel}
        />
        Fill Missing Data
        <span class="badge bg-surface-200-800">On by Default</span>
      </label>
      <span class="text-sm"
        >Substitute missing records with statistically optimized model data.
      </span>
    </div>
  {/if}
</div>

<SaveAndCloseButtons
  onSave={_onOkay}
  onClose={dialog.close}
  saveText={warnSearchAgain && locations.allValid ? 'Save and Search' : 'Save'}
>
  {#snippet above()}
    {#if warnSearchAgain}
      <p class="text-warning-800-200 mx-auto text-center">
        Search again for weather data to apply weather source changes.
        {#if !locations.allValid}
          First, choose a valid location and dates.
        {/if}
      </p>
    {/if}
  {/snippet}
</SaveAndCloseButtons>

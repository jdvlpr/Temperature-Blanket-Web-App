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
  import WeatherItem from '#lib/components/WeatherItem.svelte';
  import ToggleSwitch from '#lib/components/buttons/ToggleSwitch.svelte';
  import { UNIT_LABELS } from '#lib/constants/weather-constants.js';
  import { locations } from '#lib/state/location-state.svelte.js';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import type { WeatherParam } from '#lib/types/gauge-types.js';
  import type { LocationStateType } from '#lib/types/location-types.js';
  import type { WeatherDay } from '#lib/types/weather-types.js';
  import {
    getColorInfo,
    getTextColor,
    type ColorInfo,
  } from '#lib/utils/color-utils.js';
  import { getIsRecentDate } from '#lib/utils/date-utils.js';
  import { capitalizeFirstLetter, exists } from '#lib/utils/other-utils.js';
  import { convertTime } from '#lib/utils/unit-utils.svelte.js';
  import { progress } from '#lib/state/progress-state.svelte.js';
  import { openProgress } from '#lib/utils/open-progress.js';
  import {
    CheckIcon,
    CircleArrowLeftIcon,
    CircleArrowRightIcon,
  } from '@lucide/svelte';

  let {
    data = weather.data || [],
    viewGaugeInfo = $bindable(true),
    weatherTargets,
    getTargets,
  }: {
    data?: WeatherDay[];
    viewGaugeInfo?: boolean;
    weatherTargets: WeatherParam[];
    getTargets?: (index: number) => WeatherParam[];
  } = $props();

  let rangeInput = $state();

  let navigatorElement = $state();

  let dayWeather = $derived(data[weather.currentIndex]);

  let dayLocation = $derived(
    locations.all.filter(
      (location) => location.index === dayWeather?.location,
    )[0],
  );

  let day = $derived.by(
    (): (WeatherDay & Partial<LocationStateType>) | undefined => {
      if (!dayWeather) return undefined;
      return Object.assign({}, dayWeather, dayLocation);
    },
  );

  let colorInfo = $derived(
    (
      targetId: WeatherParam['id'],
      day: (WeatherDay & Partial<LocationStateType>) | undefined,
    ): ColorInfo | null => {
      if (!day || !exists(day)) return null;
      const value =
        targetId === 'moon'
          ? day[targetId]
          : day[targetId][preferences.value.units ?? 'metric'];
      return getColorInfo({
        param: targetId,
        value,
      });
    },
  );

  let isRecentDate = $derived(
    getIsRecentDate(day?.date ? day.date.toISOString() : null),
  );

  let currentWeatherTargets = $derived(
    getTargets ? getTargets(weather.currentIndex) : weatherTargets,
  );

  let dateOutOfSeasonsRanges = $derived(
    currentWeatherTargets.length === 0 &&
      previews?.active?.settings?.useSeasonTargets,
  );
</script>

<div
  class="inline-block w-full overflow-x-hidden text-center outline-hidden sm:w-[38rem]"
  bind:this={navigatorElement}
>
  <div class="text-lg font-semibold">
    {day?.date.toLocaleDateString(undefined, {
      timeZone: 'UTC',
    })}
  </div>

  <p class="mb-2 italic">
    {capitalizeFirstLetter(weather.grouping)}
    {weather.currentIndex + 1} of {data?.length}
  </p>

  <!-- Made or not (the project's progress); the Progress dialog sets it -->
  {#if progress.lastDayAt(weather.currentIndex)}
    {const made = $derived(progress.isMadeAt(weather.currentIndex))}
    <button
      type="button"
      class={[
        'btn btn-sm mb-2',
        made ? 'preset-tonal-success' : 'hover:preset-tonal-surface',
      ]}
      title="Set how far you've made it"
      onclick={() => openProgress(progress.lastDayAt(weather.currentIndex))}
      data-testid="day-made"
    >
      {#if made}
        <CheckIcon />
        Made
      {:else}
        Not made yet
      {/if}
    </button>
  {/if}

  <div class="range-select">
    <button
      aria-label="Show Previous {capitalizeFirstLetter(
        weather.grouping,
      )}'s Weather"
      class="prev btn-icon hover:preset-tonal-surface scale-125"
      onclick={() => weather.currentIndex--}
      disabled={weather.currentIndex === 0}
      title="Show Previous {capitalizeFirstLetter(weather.grouping)}'s Weather"
    >
      <CircleArrowLeftIcon />
    </button>
    <input
      aria-label="Select {capitalizeFirstLetter(weather.grouping)}'s Weather"
      type="range"
      min="0"
      max={data?.length - 1}
      bind:this={rangeInput}
      bind:value={weather.currentIndex}
      onkeydown={(event) => {
        if (!event.cancelable) return;
        if (event.code === 'ArrowRight' || event.code === 'ArrowLeft')
          event.preventDefault();
      }}
      class="range-slider-input"
    />

    <button
      aria-label="Show Next {capitalizeFirstLetter(weather.grouping)}'s Weather"
      class="next btn-icon hover:preset-tonal-surface scale-125"
      onclick={() => weather.currentIndex++}
      disabled={weather.currentIndex === data?.length - 1}
      title="Show Next {capitalizeFirstLetter(weather.grouping)}'s Weather"
    >
      <CircleArrowRightIcon />
    </button>
  </div>

  <p class="my-2 text-lg font-bold">
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- built with GeoNames' text escaped -->
    {@html day?.result}
  </p>

  {#key weather.currentIndex}
    <div class="weather-details">
      <div class="my-2 flex flex-wrap items-start justify-center gap-x-4">
        {#each currentWeatherTargets as { id, label, icon, type }, keyIndex (keyIndex)}
          {const colorData = $derived(colorInfo(id, day))}
          {const { name, hex, index, gaugeLength, brandName, yarnName } =
            $derived(colorData ?? ({} as Partial<ColorInfo>))}
          {const value = $derived(
            id === 'moon'
              ? day?.[id]
              : day?.[id]?.[preferences.value.units ?? 'metric'],
          )}
          {#if exists(day) && value !== null}
            {#if id === 'dayt'}
              <WeatherItem
                {id}
                {label}
                {icon}
                value={convertTime(value ?? null)}
              >
                {#snippet details()}
                  <span>
                    {#if viewGaugeInfo !== false && value !== null}
                      {#if typeof index === 'number' && hex}
                        <div
                          class="rounded-container my-2 px-4 py-2 text-center"
                          style={viewGaugeInfo
                            ? `background:${hex};color:${getTextColor(hex)};`
                            : 'display:none'}
                        >
                          {#if brandName && yarnName}
                            <p class="text-xs">
                              {brandName}
                              -
                              {yarnName}
                            </p>
                          {/if}
                          {#if name}
                            <p class="text-lg">
                              {name}
                            </p>
                          {/if}
                          <p class="text-xs">
                            Color
                            {index + 1}
                            of
                            {gaugeLength}
                          </p>
                        </div>
                      {:else}
                        <p
                          class="border-surface-500 rounded-container my-2 border px-4 py-2 text-sm italic"
                        >
                          No Color Assigned
                        </p>
                      {/if}
                    {/if}
                  </span>
                {/snippet}
              </WeatherItem>
            {:else}
              <WeatherItem
                {id}
                {label}
                {icon}
                value={value ?? 0}
                units={UNIT_LABELS[type][preferences.value.units ?? 'metric']}
                {isRecentDate}
              >
                {#snippet details()}
                  <span>
                    {#if viewGaugeInfo !== false && value !== null}
                      {#if typeof index === 'number' && hex}
                        <div
                          class="rounded-container my-2 px-4 py-2 text-center"
                          style={viewGaugeInfo
                            ? `background:${hex};color:${getTextColor(hex)};`
                            : 'display:none'}
                        >
                          {#if brandName && yarnName}
                            <p class="text-xs">
                              {brandName}
                              -
                              {yarnName}
                            </p>
                          {/if}
                          {#if name}
                            <p class="text-lg">
                              {name}
                            </p>
                          {/if}
                          <p class="text-xs">
                            Color
                            {index + 1}
                            of
                            {gaugeLength}
                          </p>
                        </div>
                      {:else}
                        <p
                          class="border-surface-500 rounded-container my-2 border px-4 py-2 text-sm italic"
                        >
                          No Color Assigned
                        </p>
                      {/if}
                    {/if}
                  </span>
                {/snippet}
              </WeatherItem>
            {/if}
          {:else}
            <WeatherItem
              {id}
              {label}
              {icon}
              value="?"
              units={UNIT_LABELS[type][preferences.value.units ?? 'metric']}
            />
          {/if}
        {/each}
        {#if dateOutOfSeasonsRanges}
          <div class="p-4 text-center italic">
            It looks like this date doesn't fall within any of your assigned
            seasons. Please adjust the seasons' ranges.
          </div>
        {/if}
      </div>
    </div>
  {/key}
  {#if !dateOutOfSeasonsRanges}
    <div class="mx-auto my-2 w-fit">
      <ToggleSwitch bind:checked={viewGaugeInfo} label="Show Color Details" />
    </div>
  {/if}
</div>

<style>
  .range-select {
    display: flex;
    width: 100%;
    margin: 0 auto;
    align-items: center;
  }

  .range-select button {
    transition: all 200ms;
  }

  .range-select button.prev {
    margin: 0 10px 0 30px;
  }

  .range-select button.next {
    margin: 0 30px 0 10px;
  }

  .range-select button:disabled {
    opacity: 0.08;
    cursor: inherit;
  }

  .range-select .range-slider-input {
    flex: 1;
    -webkit-appearance: none;
    appearance: none;
    cursor: pointer;
    border-radius: 25px;
    border: 1px solid #94a3b8;
    height: 20px;
    padding: 0;
    background: transparent;
    overflow: hidden;
  }

  /* Chrome, Safari, Opera, and Edge Chromium */
  .range-select .range-slider-input::-webkit-slider-runnable-track {
    background: transparent;
    height: 20px;
  }

  /* Firefox */
  .range-select .range-slider-input::-moz-range-track {
    background: transparent;
    height: 20px;
  }

  /* Chrome, Safari, Opera, and Edge Chromium */
  .range-select .range-slider-input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    background-color: #94a3b8;
    height: 20px;
    width: 20px;
    border-radius: 10px;
    box-shadow: var(--box-shadow);
  }

  /* Firefox */
  .range-select .range-slider-input::-moz-range-thumb {
    background-color: #94a3b8;
    height: 20px;
    width: 20px;
    border-radius: 10px;
  }
</style>

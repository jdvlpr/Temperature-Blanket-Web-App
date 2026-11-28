<script lang="ts">
  import type { LocationType } from '#lib/types/location-types.js';
  import {
    featureKind,
    formatFeatureName,
  } from '#lib/utils/location-utils.svelte.js';
  import { GlobeIcon, MapPinnedIcon, PersonStandingIcon } from '@lucide/svelte';

  interface Props {
    location: LocationType;
  }
  let { location }: Props = $props();

  // Plain words (saved projects may still have an icon's markup in front)
  const featureName = $derived(formatFeatureName(location.fclName ?? ''));
  const FeatureIcon = $derived(featureKind(featureName)?.icon);
</script>

<div class="mt-8 mb-2 flex flex-col gap-4 p-2 lg:p-4">
  <div class="flex flex-col">
    <h4 class="h4">
      {#if location.flagIcon}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- the app's flag markup -->
        {@html location.flagIcon}
      {/if}
      {location.label}
    </h4>
  </div>
  <div class="flex w-full flex-col gap-4">
    {#if featureName}
      <div>
        <MapPinnedIcon class="icon-sm relative -top-[1px] mr-1 inline" /> Location
        Type:
        <p class="badge bg-surface-100-900 text-base">
          {#if FeatureIcon}<FeatureIcon
              class="icon-sm"
              aria-hidden="true"
            />{/if}
          {featureName}
        </p>
      </div>
    {/if}
    {#if location.population}
      <div>
        <PersonStandingIcon class="icon-sm relative -top-[1px] mr-1 inline" /> Population:
        <p class="badge bg-surface-100-900 text-base">{location.population}</p>
      </div>
    {/if}
    <div class="items-s flex flex-col gap-2">
      <div class="">
        <GlobeIcon class="icon-sm relative -top-[1px] mr-1 inline" /> Latitude, Longitude:
        <p class=" badge bg-surface-100-900 text-base select-all">
          {location.lat}, {location.lng}
        </p>
      </div>
    </div>

    <a
      href="https://www.geonames.org/{location.id}"
      target="_blank"
      class="link btn hover:preset-tonal-surface w-fit"
      >More info from GeoNames <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="lucide lucide-external-link relative -top-[2px] inline size-4"
        ><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path
          d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
        /></svg
      ></a
    >
  </div>
</div>

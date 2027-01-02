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

<!-- Request Yarn Colorways, or Suggest a Correction for one catalog colorway
(?correct=<brandId>-<yarnId>&hex=…&name=…, a direct link; its ⋮ menu opens the
same form in a dialog, CorrectionDialog). -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { PUBLIC_BASE_URL } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import YarnRequestForm from '#lib/components/yarn-colorways/YarnRequestForm.svelte';
  import { PAGE, PAGE_TEXT } from '#lib/constants/class-constants.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { findCatalogColorway } from '#lib/utils/catalog-colorway.js';
  import { stringToBrandAndYarnDetails } from '#lib/utils/yarn-utils.js';
  import {
    ArrowLeftIcon,
    CircleCheckIcon,
    CircleMinusIcon,
    LoaderCircleIcon,
  } from '@lucide/svelte';
  import { onMount } from 'svelte';

  /** The colorway a correction is about */
  let correcting = $state<Color | null>(null);
  let loading = $state(false);
  let title = $derived(
    correcting ? 'Suggest a Correction' : 'Request Yarn Colorways',
  );

  // The page is prerendered, so its address is read in the browser
  onMount(async () => {
    const params = new URLSearchParams(location.search);
    const yarn = params.get('correct');
    if (!yarn) return;
    loading = true;
    try {
      correcting = await findCatalogColorway({
        ...stringToBrandAndYarnDetails(yarn),
        hex: `#${params.get('hex')}`,
        name: params.get('name') ?? undefined,
      });
    } catch {
      // The yarn list didn't load: the request form still works
    } finally {
      loading = false;
    }
  });
</script>

<svelte:head>
  <title>Request Yarn Colorways</title>
  <meta
    name="description"
    content="Request yarn colorways to be added to the site."
  />

  <meta property="og:title" content="Request Yarn Colorways" />

  <meta
    property="og:description"
    content="Request yarn colorways to be added to the site."
  />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/yarn-search-request" />
  <meta property="og:type" content="website" />
</svelte:head>

<AppShell pageName={title}>
  {#snippet main()}
    <main class={[PAGE, PAGE_TEXT, 'mb-4 flex flex-col gap-4 lg:mt-4']}>
      <a
        href="/contact"
        class="btn hover:preset-tonal-surface w-fit max-lg:mt-2"
        ><ArrowLeftIcon /> Contact</a
      >

      <h2 class="h2 text-gradient">{title}</h2>
      {#if !correcting && !loading}
        <div
          class="rounded-container bg-surface-50-950 flex flex-wrap items-end justify-center gap-2 p-4 text-left"
        >
          <p>
            Making a request for a yarn to be included in the search results
            does not guarantee its inclusion. Requests will be processed based
            the order the request was received, the availability of the yarn,
            and the web app developer’s schedule.
          </p>
          <div class="flex flex-wrap gap-2">
            <div class="card flex flex-col gap-2 p-4">
              <p class="font-bold">Do Request</p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> Yarn with solid or single-color colorways
              </p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> Yarn for which a public webpage featuring images and names of every
                colorway is available
              </p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> A suggestion for correcting or updating existing yarn colorways
                on temperature-blanket.com
              </p>
            </div>
            <div class="card flex flex-col gap-2 p-4">
              <p class="font-bold">Do Not Request</p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Yarn with all variegated or multi-colored colorways*
              </p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Custom-dyed yarn
              </p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Yarn which is only available for a limited time or in limited quantities
              </p>
            </div>
          </div>
          <p class="text-sm">
            *Variegated colorways cannot be processed; only yarn colorways of a
            single color can be included in the search results. If a yarn has
            variegated colorways as well as solid colorways, only solid
            colorways will be considered.
          </p>
        </div>
      {/if}

      {#if loading}
        <p class="flex items-center gap-2" role="status">
          <LoaderCircleIcon class="animate-spin" aria-hidden="true" /> Loading…
        </p>
      {:else}
        <YarnRequestForm
          {correcting}
          onsent={() => goto('/yarn-search-request/thank-you')}
        />
      {/if}
    </main>
  {/snippet}
</AppShell>

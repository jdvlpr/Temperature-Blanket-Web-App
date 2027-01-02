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

<!-- Suggest a Correction for one colorway, from its ⋮ menu: the form from
/yarn-search-request, in a dialog so people stay where they were. Over an open
dialog it shows in that dialog's place, with Back (openCorrection). -->
<script lang="ts">
  import YarnRequestForm from '#lib/components/yarn-colorways/YarnRequestForm.svelte';
  import { toast } from '#lib/state/page-state.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { findCatalogColorway } from '#lib/utils/catalog-colorway.js';
  import { LoaderCircleIcon } from '@lucide/svelte';

  let { colorway, onclose }: { colorway: Color; onclose: () => void } =
    $props();

  // A palette's color may lack its yarn's names and link, so it's looked up;
  // without the yarn list, what it has is sent
  const found = $derived(
    findCatalogColorway(colorway)
      .then((match) => match ?? colorway)
      .catch(() => colorway),
  );
</script>

{#await found}
  <p class="flex items-center gap-2 px-4 pb-6" role="status">
    <LoaderCircleIcon class="animate-spin" aria-hidden="true" /> Loading…
  </p>
{:then correcting}
  <YarnRequestForm
    {correcting}
    oncancel={onclose}
    onsent={() => {
      onclose();
      toast.trigger({
        message: 'Thanks. Your correction was sent.',
        category: 'success',
      });
    }}
  />
{/await}

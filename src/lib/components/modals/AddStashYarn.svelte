<!-- Copyright (c) 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation,
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
If not, see <https://www.gnu.org/licenses/>. -->

<!-- Add Yarn, on My Stash: search for a yarn, and picking one opens the
Yarn Colorway Finder on it in Select mode (owned colorways already checked),
returning to the Stash list at that yarn when it's done. -->

<script lang="ts">
  import { goto } from '$app/navigation';
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import { BTN_SECONDARY } from '#lib/constants/class-constants.js';
  import { selectModeHref } from '#lib/stash/select-entry.js';
  import { stashListHref } from '#lib/stash/yarn-key.js';
  import { dialog } from '#lib/state/page-state.svelte.js';

  let selectedBrandId = $state<string | undefined>();
  let selectedYarnId = $state<string | undefined>();

  // A brand alone isn't a yarn: it waits for one
  const brandOnly = $derived(!!selectedBrandId && !selectedYarnId);

  function picked(detail: {
    selectedBrandId: string | undefined;
    selectedYarnId: string | undefined;
  }) {
    const { selectedBrandId: brandId, selectedYarnId: yarnId } = detail;
    if (!brandId || !yarnId) return;
    dialog.close();
    void goto(
      selectModeHref({
        brandId,
        yarnId,
        returnTo: stashListHref({ brandId, yarnId }),
      }),
    );
  }
</script>

<div class="flex flex-col gap-4 px-4 pt-2 text-left">
  <p>
    Search for a yarn you own. Next you'll check off its colorways that are in
    your stash.
  </p>
  <SelectYarn
    preselectDefaultYarn={false}
    showSources={false}
    bind:selectedBrandId
    bind:selectedYarnId
    onselectautocomplete={picked}
  />
  <p class="text-surface-700-300 min-h-5 text-sm" aria-live="polite">
    {#if brandOnly}Pick one of this brand's yarns.{/if}
  </p>
  <DialogFooter>
    <button type="button" class={BTN_SECONDARY} onclick={() => dialog.close()}
      >Cancel</button
    >
  </DialogFooter>
</div>

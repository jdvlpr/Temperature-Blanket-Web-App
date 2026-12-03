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

<!-- Choosing a yarn's colorways for My Stash, all in this dialog. Add Yarn
(My Library › Stash) starts at the search: pick a yarn (a brand alone waits for
one) and its colorways follow, as checkboxes with the ones in My Stash already
checked, the count of changes under them, and Cancel / Done in the footer. Done
saves every add and remove as one change with one Undo. A yarn's own screen
(Choose Colorways) opens straight at its colorways, with no search to go back to.
Back (the header's) returns to the search and drops the picks. -->

<script lang="ts">
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import Spinner from '#lib/components/Spinner.svelte';
  import ColorwayCards from '#lib/components/yarn-colorways/ColorwayCards.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import {
    ensureYarnData,
    getColorwaysWithAffiliateLinks,
  } from '#lib/data/yarns/colorways.svelte.js';
  import { selectSummary } from '#lib/stash/messages.js';
  import { StashPicks } from '#lib/stash/stash-picks.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import {
    afterAddAsked,
    applyToStash,
    promptStashSignIn,
    type StashChange,
  } from '#lib/utils/stash-actions.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
  import { LoaderCircleIcon } from '@lucide/svelte';
  import { onMount, tick } from 'svelte';
  import { askAddedAmount } from '#lib/utils/open-stash-amount.js';

  type YarnRef = { brandId: string; yarnId: string };

  let {
    yarn,
    onfinish,
  }: {
    /** Open at this yarn's colorways (a yarn's own screen), with no search to go back to */
    yarn?: YarnRef;
    /** Done has closed the dialog (after saving, or with nothing to save): the yarn it was for */
    onfinish?: (yarn: YarnRef) => void;
  } = $props();

  const picks = new StashPicks();

  let step = $state<'search' | 'colorways'>('search');
  let target = $state<YarnRef | null>(null);
  let colorways = $state<Color[]>([]);
  let loading = $state(false);
  let loadFailed = $state(false);
  let busy = $state(false);
  let selectedBrandId = $state<string | undefined>();
  let selectedYarnId = $state<string | undefined>();
  let searchBox = $state<HTMLElement>();
  let heading = $state<HTMLElement>();

  // A brand alone isn't a yarn: it waits for one
  const brandOnly = $derived(!!selectedBrandId && !selectedYarnId);
  const info = $derived(
    target && !loading ? catalogYarnInfo(target.brandId, target.yarnId) : null,
  );
  const name = $derived(info ? `${info.brandName} · ${info.yarnName}` : '');
  const summary = $derived(
    selectSummary(picks.adding.length, picks.removing.length),
  );

  // The colorways need room: wide on a large screen, a full-width sheet on a phone
  $effect(() => {
    dialog.options.size = step === 'colorways' || yarn ? 'large' : 'small';
  });

  // The header's Back returns to the search, unless the dialog opened at the colorways
  $effect(() => {
    dialog.backAction = step === 'colorways' && !yarn ? goBack : null;
  });

  // Signed out meanwhile (the session ended): this closes, and the usual
  // sign-in prompt follows. As a dialog it would only be a toast inside this one.
  let left = false;
  function leaveForSignIn() {
    if (left) return;
    left = true;
    dialog.closeThen(promptStashSignIn);
  }
  $effect(() => {
    if (!myStash.signedIn) leaveForSignIn();
  });

  onMount(() => {
    if (yarn) void showColorways(yarn);
    return () => {
      if (dialog.backAction === goBack) dialog.backAction = null;
    };
  });

  /** After the dialog's own focus has settled, so it can't take it back */
  const focusLater = (element: () => HTMLElement | undefined | null) =>
    setTimeout(() => element()?.focus({ preventScroll: true }), 60);

  async function showColorways(chosen: YarnRef) {
    picks.clear();
    target = chosen;
    colorways = [];
    loadFailed = false;
    loading = true;
    step = 'colorways';
    try {
      // The owned ones are checked from the start, which needs the catalog
      await Promise.all([ensureYarnData(), myStash.load()]);
    } catch (e) {
      console.warn("Can't load the yarn's colorways", e);
      loadFailed = true;
      loading = false;
      return;
    }
    colorways = getColorwaysWithAffiliateLinks().filter(
      (colorway) =>
        colorway.brandId === chosen.brandId &&
        colorway.yarnId === chosen.yarnId,
    );
    loading = false;
    await tick();
    // Where you are: the yarn's name
    focusLater(() => heading);
  }

  function picked(detail: {
    selectedBrandId: string | undefined;
    selectedYarnId: string | undefined;
  }) {
    const { selectedBrandId: brandId, selectedYarnId: yarnId } = detail;
    if (!brandId || !yarnId) return;
    void showColorways({ brandId, yarnId });
  }

  // Back: the search, empty, and what was checked is dropped. Once the
  // header's button and any open menu have settled, so nothing's torn down mid-tap.
  function goBack() {
    setTimeout(async () => {
      picks.clear();
      selectedBrandId = undefined;
      selectedYarnId = undefined;
      target = null;
      colorways = [];
      step = 'search';
      await tick();
      focusLater(() =>
        searchBox?.querySelector<HTMLElement>(
          '[role="combobox"], button[aria-haspopup="dialog"]',
        ),
      );
    });
  }

  async function finish() {
    if (busy || !target) return;
    const chosen = target;
    if (!myStash.signedIn) {
      leaveForSignIn();
      return;
    }
    let change: StashChange | null = null;
    // Its toast waits for the dialog to close, and for the amount dialog after it
    let showToast = () => {};
    if (!picks.isEmpty) {
      busy = true;
      const done = await applyToStash(
        {
          add: picks.adding,
          remove: picks.removing,
        },
        (show) => (showToast = show),
      );
      busy = false;
      // An error (it said so) keeps the dialog and the picks to try again; a
      // guest is handled by leaveForSignIn
      if (!done) return;
      change = done;
    }
    // The page says where it landed once the dialog has closed, then the
    // amount of what was added is asked (after the page has moved the focus,
    // which then comes back there)
    dialog.closeThen(() => {
      onfinish?.(chosen);
      void tick().then(() => {
        if (change && askAddedAmount(change.addedIds))
          dialog.afterClose = afterAddAsked(change, showToast);
        else showToast();
      });
    });
  }
</script>

<div class="flex flex-col gap-4 text-left">
  <!-- Kept (hidden) behind the colorways rather than torn down, so Back finds
  the search as it was and nothing in it unmounts while it closes -->
  <div class="flex flex-col gap-4 px-4 pt-2" hidden={step !== 'search'}>
    <p>
      Search for a yarn to add to My Stash. Next you'll check off its colorways
      to keep track of.
    </p>
    <div bind:this={searchBox}>
      <SelectYarn
        preselectDefaultYarn={false}
        showSources={false}
        bind:selectedBrandId
        bind:selectedYarnId
        onselectautocomplete={picked}
      />
    </div>
    <p class="text-surface-700-300 min-h-5 text-sm" aria-live="polite">
      {#if brandOnly}Pick one of this brand's yarns.{/if}
    </p>
  </div>

  {#if step === 'colorways'}
    <section class="flex flex-col gap-4 px-4 pt-2" aria-label="Colorways">
      {#if loading}
        <div class="mx-auto my-6" role="status" aria-label="Loading colorways">
          <Spinner />
        </div>
      {:else if loadFailed}
        <div class="bg-warning-500/20 card w-full p-4" role="alert">
          <p>Couldn't load the colorways</p>
          <p class="text-sm">
            The yarn catalog didn't load. Check your connection and try again.
          </p>
        </div>
      {:else if !info || !colorways.length}
        <div class="flex flex-col gap-1">
          <h3
            bind:this={heading}
            tabindex="-1"
            class="h4 mb-0 outline-none"
            data-testid="stash-dialog-missing"
          >
            Yarn Not Found
          </h3>
          <p>That yarn isn't in the catalog.</p>
        </div>
      {:else}
        <header class="flex flex-col gap-1">
          <h3
            bind:this={heading}
            tabindex="-1"
            class="h4 mb-0 text-balance outline-none"
          >
            {name}
          </h3>
          <p class="text-surface-700-300 text-sm">
            {colorways.length.toLocaleString()}
            {colorways.length === 1 ? 'colorway' : 'colorways'}. Checked ones
            are in your stash.
          </p>
        </header>
        <ColorwayCards
          {colorways}
          selection={picks.selection}
          showStashBadge={false}
        />
      {/if}
    </section>
  {/if}

  <DialogFooter>
    {#snippet above()}
      {#if step === 'colorways' && info && colorways.length}
        <p class="text-center text-sm" role="status" aria-live="polite">
          {summary}
        </p>
      {/if}
    {/snippet}
    <button type="button" class={BTN_SECONDARY} onclick={() => dialog.close()}
      >Cancel</button
    >
    {#if step === 'colorways'}
      <button
        type="button"
        class={BTN_PRIMARY}
        disabled={busy || loading || loadFailed}
        onclick={finish}
      >
        {#if busy}<LoaderCircleIcon
            class="animate-spin"
            aria-hidden="true"
          />{/if}
        Done
      </button>
    {/if}
  </DialogFooter>
</div>

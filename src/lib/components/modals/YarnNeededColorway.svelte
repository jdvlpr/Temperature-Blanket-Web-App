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
  A colorway's amount in My Stash, inside Yarn Needed (utils/open-yarn-needed.ts):
  in the side pane beside the list on wide screens, or on its own page in place
  of the list (Back to it) on narrow ones. Only My Stash, no figures (the
  list's row has them): the colorway, then the amount and skein size form
  (StashAmount, embedded, without its own buttons), Add to My Stash for a
  colorway that isn't in it (then the form), or, for a guest, a nudge to sign
  in. On its page, one pinned Save; Back, Close and Escape with changes not
  saved ask first (DiscardChanges). In the pane, Yarn Needed draws the
  buttons (Save with `form={formId}`) from `onstate`. `onleave` is where Save
  goes.
-->
<script lang="ts">
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import ColorwayName from '#lib/components/ColorwayName.svelte';
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import StashAmount from '#lib/components/modals/StashAmount.svelte';
  import { yarnNeededStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { stashAmountProps } from '#lib/utils/open-stash-amount.js';
  import {
    afterAddAsked,
    loadStash,
    runStash,
    STASH_ON,
  } from '#lib/utils/stash-actions.js';
  import { colorwayLabel, messageForAddOne } from '#lib/stash/messages.js';
  import DiscardChanges from '#lib/components/modals/DiscardChanges.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import { BTN_PRIMARY } from '#lib/constants/class-constants.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { onDestroy, onMount } from 'svelte';

  interface Props {
    /** The line's key (needKey) in Yarn Needed */
    lineKey: string;
    /** After Save */
    onleave: () => void;
    /** In the side pane: Yarn Needed draws its buttons */
    pane?: boolean;
    /** The form's id, for a Save button outside it */
    formId?: string;
    /** Whether the form has changes not saved, and whether Save can save */
    onstate?: (state: { dirty: boolean; canSave: boolean }) => void;
  }

  let {
    lineKey,
    onleave,
    pane = false,
    formId = 'yarn-needed-amount',
    onstate,
  }: Props = $props();

  let form = $state({ dirty: false, canSave: false });
  function changed(state: { dirty: boolean; canSave: boolean }) {
    form = state;
    onstate?.(state);
  }

  // Its own page: Back, Close and Escape ask first while there are changes
  let asking = $state<(() => void) | null>(null);
  const ask = (go: () => void) => {
    if (form.dirty) asking = go;
    else go();
  };
  const backAction = () => ask(() => dialog.back());
  const beforeClose = () => {
    if (!form.dirty) return true;
    asking = () => {
      dialog.beforeClose = null;
      dialog.close();
    };
    return false;
  };
  onMount(() => {
    if (pane) return;
    dialog.backAction = backAction;
    dialog.beforeClose = beforeClose;
  });
  onDestroy(() => {
    if (dialog.backAction === backAction) dialog.backAction = null;
    if (dialog.beforeClose === beforeClose) dialog.beforeClose = null;
  });

  const line = $derived(
    yarnNeededStash.lines.find((each) => each.key === lineKey),
  );
  const name = $derived(colorwayTitle(line) || line?.hex || 'This color');
  const yarnName = $derived(
    [line?.brandName, line?.yarnName].filter(Boolean).join(' - '),
  );

  $effect(() => loadStash());

  /** Not in My Stash yet: it goes in when an amount is saved (no toast of its own; the amount's says it) */
  async function addFirst(): Promise<string | null> {
    if (!line) return null;
    const ref = {
      brandId: line.brandId ?? '',
      yarnId: line.yarnId ?? '',
      hex: line.hex ?? '',
      name: line.name ?? '',
    };
    // Its toast waits: an amount's Save says both, with one Undo; else it shows on leaving
    let show: (() => void) | undefined;
    const done = await runStash(
      () => myStash.add([ref]),
      (d) => messageForAddOne(d, colorwayLabel({ ...ref, shade: line.shade })),
      undefined,
      (s) => (show = s),
    );
    if (!done) return null;
    if (show) addedToast = afterAddAsked(done, show);
    return myStash.entryFor(ref)?.entryId ?? null;
  }

  /** The add's own toast, unless an amount's Save said it */
  let addedToast: (() => void) | null = null;
  function left() {
    addedToast?.();
    addedToast = null;
    onleave();
  }
</script>

<div
  class={[
    'flex w-full flex-col gap-4 text-left',
    !pane && 'mx-auto max-w-md px-4 pt-1',
  ]}
>
  {#if !line}
    <p class="text-pretty">
      This color isn't in the project's estimate anymore.
    </p>
  {:else}
    <div class="flex items-center gap-3">
      <ColorSwatch hex={line.hex} small />
      <p class="flex min-w-0 flex-col leading-tight">
        <span class="font-semibold text-pretty break-words"
          ><ColorwayName color={line} /></span
        >
        {#if yarnName}
          <span class="text-surface-700-300 text-xs text-pretty"
            >{yarnName}</span
          >
        {/if}
      </p>
    </div>

    {#if line.entry}
      {#key line.entry.entryId}
        <StashAmount
          {...stashAmountProps(line.entry, yarnName)}
          embedded
          buttons={false}
          {formId}
          onleave={() => onleave()}
          onstate={changed}
        />
      {/key}
    {:else if myStash.known}
      <!-- Not in My Stash: the same form; Save adds it (with no amount when none's entered) -->
      <StashAmount
        {...stashAmountProps(
          {
            entryId: '',
            brandId: line.brandId ?? '',
            yarnId: line.yarnId ?? '',
            name: line.name ?? '',
            shade: line.shade,
            hex: line.hex ?? '',
          },
          yarnName,
        )}
        beforeSave={addFirst}
        embedded
        buttons={false}
        {formId}
        onleave={left}
        onstate={changed}
      />
    {:else}
      <p class="text-surface-700-300" role="status">Loading My Stash…</p>
    {/if}
  {/if}
</div>

<!-- Its own page: one pinned Save, or asking before leaving with changes -->
{#if !pane && line && myStash.known && STASH_ON}
  {#if asking}
    <DiscardChanges
      what="{name}'s amount"
      onkeep={() => (asking = null)}
      ondiscard={() => {
        const go = asking;
        asking = null;
        form = { ...form, dirty: false };
        go?.();
      }}
    />
  {:else}
    <DialogFooter>
      <button
        type="submit"
        form={formId}
        class={BTN_PRIMARY}
        disabled={!form.canSave}>Save</button
      >
    </DialogFooter>
  {/if}
{/if}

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

<!-- @component
  One yarn in My Stash: its heading, then only its colorways in My Stash, as
  the finder shows them (cards or rows, each with its ⋮ menu, which has Remove
  from My Stash and its Undo). Colorways the catalog no longer lists sit apart,
  with a "No longer listed" pill and a Remove button. Choose Colorways opens a
  dialog with this yarn's colorways to check off, and the focus comes back to
  the heading when it closes. Under the heading, the skein size this yarn
  uses (the catalog's default, or the person's own) with Change or Set, which
  opens Skein Size for This Yarn. Select picks colorways here, ones no longer
  listed too (Select All / Deselect All picks or clears every one), then
  Actions (the finder's menu, less Add to My Stash) or Cancel.
  With `pick` it picks colors (Get Colors › My Library › Stash): Back is a
  button (`onback`), every colorway is a checkbox, ones no longer listed too,
  and there's no Choose Colorways, Select or Remove.
  The sort and Show as list are shared by every yarn's page, so opening
  another yarn shows it the same way (kept until the page reloads).
-->
<script lang="ts" module>
  import type { PageLayout } from '#lib/types/page-types.js';
  import type { StashColorwaySort } from '#lib/utils/stash-yarn.js';

  const view = $state<{ sort: StashColorwaySort; layout: PageLayout }>({
    sort: 'name',
    layout: 'grid',
  });
</script>

<script lang="ts">
  import ListOptions from '#lib/components/buttons/ListOptions.svelte';
  import MoreMenu from '#lib/components/buttons/MoreMenu.svelte';
  import { menuTriggerClass } from '#lib/components/menu-styles.js';
  import Spinner from '#lib/components/Spinner.svelte';
  import ColorwayCards from '#lib/components/yarn-colorways/ColorwayCards.svelte';
  import ColorwayRows from '#lib/components/yarn-colorways/ColorwayRows.svelte';
  import SelectCheck from '#lib/components/yarn-colorways/SelectCheck.svelte';
  import StashAmountButton from '#lib/components/yarn-colorways/StashAmountButton.svelte';
  import {
    checkboxLabel,
    colorwayKey,
    type ColorwaySelection,
  } from '#lib/components/yarn-colorways/colorway-utils.js';
  import {
    CARD_BOX,
    CARD_HOVER,
    ROW_FOCUS,
  } from '#lib/constants/class-constants.js';
  import { formatAmount, formatSkein } from '#lib/stash/amounts.js';
  import { yarnUnits } from '#lib/state/yarn-units.svelte.js';
  import { FinderPicks } from '#lib/stash/finder-picks.svelte.js';
  import {
    colorwayLabel,
    messageForRemoveAll,
    messageForRemoveOne,
  } from '#lib/stash/messages.js';
  import { selectedCount } from '#lib/stash/pick-actions.js';
  import { pickMenuItems } from '#lib/stash/pick-menu.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
  import { stashListHref } from '#lib/stash/yarn-key.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { myStash, type StashColorway } from '#lib/storage/stash.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import {
    openStashAmount,
    openStashAmounts,
    openYarnSkeinSize,
  } from '#lib/utils/open-stash-amount.js';
  import { openStashSelect } from '#lib/utils/open-stash-select.js';
  import { loadStash, runStash } from '#lib/utils/stash-actions.js';
  import {
    catalogYarnInfo,
    sortStashColorways,
    STASH_COLORWAY_SORTS,
    stashYarnSummary,
  } from '#lib/utils/stash-yarn.js';
  import {
    ArrowLeftIcon,
    CheckCheckIcon,
    ChevronDownIcon,
    ListChecksIcon,
    PackageMinusIcon,
    PackagePlusIcon,
    SquareXIcon,
    XIcon,
  } from '@lucide/svelte';
  import { tick } from 'svelte';

  let {
    brandId,
    yarnId,
    catalogReady,
    focusHeading = false,
    onfocused,
    pick,
    onback,
  }: {
    brandId: string;
    yarnId: string;
    /** The catalog is loaded, so the colorways are resolved against it */
    catalogReady: boolean;
    /** Arrived from another screen: move focus to the heading (then `onfocused`) */
    focusHeading?: boolean;
    onfocused?: () => void;
    /** Picking colors: colorways are checkboxes (`checkbox` and `pickNumber` set) */
    pick?: ColorwaySelection;
    /** Picking colors: Back goes to the yarn list in place */
    onback?: () => void;
  } = $props();

  let heading = $state<HTMLElement>();

  const yarn = $derived(
    catalogReady ? myStash.yarn(brandId, yarnId) : undefined,
  );
  // Names from My Stash, else the catalog (a yarn with nothing left in it)
  const info = $derived(
    yarn
      ? {
          brandName: yarn.brandName,
          yarnName: yarn.yarnName,
          weightName: catalogYarnInfo(brandId, yarnId)?.weightName,
        }
      : catalogReady
        ? catalogYarnInfo(brandId, yarnId)
        : undefined,
  );
  // In the chosen sort; ones no longer listed too, in their own section
  const sorted = $derived(
    sortStashColorways(
      yarn?.colorways ?? [],
      view.sort,
      preferences.value.skeinSizes,
    ),
  );
  const listed = $derived(
    sorted
      .filter((colorway) => colorway.listed && colorway.colorway)
      .map((colorway) => colorway.colorway as Color),
  );
  const notListed = $derived(sorted.filter((c) => !c.listed));
  const name = $derived(info ? `${info.brandName} · ${info.yarnName}` : '');

  /** A colorway the catalog no longer lists, as a color to pick: its saved name and hex */
  const asColor = (colorway: StashColorway): Color => ({
    hex: colorway.hex,
    name: colorway.name,
    brandId: colorway.brandId,
    yarnId: colorway.yarnId,
    brandName: info?.brandName,
    yarnName: info?.yarnName,
  });

  // Arriving from the list: the heading says where you are
  $effect(() => {
    if (!focusHeading || !heading || !catalogReady || !myStash.ready) return;
    heading.focus({ preventScroll: false });
    onfocused?.();
  });

  // Removing a colorway takes away the card the focus was on (its menu's
  // button): the heading takes the focus, so it isn't lost to the page's top
  let before = -1;
  $effect(() => {
    const now = yarn?.colorways.length ?? 0;
    const was = before;
    before = now;
    if (was <= now) return;
    void tick().then(() =>
      setTimeout(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected)
          heading?.focus();
      }, 50),
    );
  });

  // ---- The skein size every colorway of this yarn uses, unless it has its own ----
  const units = $derived(yarnUnits());
  const mySize = $derived(
    skeinSizeOf(preferences.value.skeinSizes, brandId, yarnId),
  );
  const catalogSkein = $derived(catalogYarnInfo(brandId, yarnId)?.skein);
  // Each part from the person's size, else the catalog's default
  const skeinLine = $derived.by(() => {
    if (mySize) {
      const size = {
        grams: mySize.grams ?? catalogSkein?.grams ?? null,
        yards: mySize.yards ?? catalogSkein?.yards ?? null,
      };
      return {
        text: formatSkein(size, units, {
          weight: mySize.weightUnit,
          length: mySize.lengthUnit,
        }),
        isDefault: false,
      };
    }
    return catalogSkein
      ? { text: formatSkein(catalogSkein, units), isDefault: true }
      : null;
  });
  let skeinButton = $state<HTMLButtonElement>();
  const changeSkein = () =>
    openYarnSkeinSize({
      brandId,
      yarnId,
      yarnName: name,
      colorways: yarn?.colorways ?? [],
      finalFocus: () => skeinButton ?? heading ?? null,
    });

  // The colorways to check off, in a dialog: whichever way it closes, the
  // focus returns to the heading
  const editColorways = () =>
    openStashSelect({
      yarn: { brandId, yarnId },
      finalFocus: () => heading ?? null,
    });

  // ---- Select: pick colorways here, then choose what to do with them ----
  // As the finder's: picks keep the order they were ticked in, an action
  // ends Select, Cancel (or Escape) clears the picks
  let selecting = $state(false);
  const picks = new FinderPicks();
  let selectButton = $state<HTMLButtonElement>();
  // Wraps the Actions button, which Select moves focus to
  let actionsHolder = $state<HTMLElement>();

  // The checkboxes: picking colors for Get Colors, else Select's picks
  const selection = $derived(pick ?? (selecting ? picks.selection : undefined));

  async function startSelecting() {
    loadStash();
    picks.clear();
    selecting = true;
    await tick();
    actionsHolder?.querySelector('button')?.focus();
  }

  async function endSelecting() {
    selecting = false;
    picks.clear();
    await tick();
    // Select is gone when nothing's left in this yarn
    (selectButton ?? heading)?.focus();
  }

  // Select All: every colorway here, ones no longer listed too
  const allColors = $derived([...listed, ...notListed.map(asColor)]);
  const allPicked = $derived(
    allColors.length > 0 && allColors.every((color) => picks.has(color)),
  );
  const toggleAll = () => {
    if (allPicked) picks.clear();
    else picks.addAll(allColors);
  };

  /** Leaving for another page: nothing to focus, and the picks aren't kept */
  function leaveSelecting() {
    selecting = false;
    picks.clear();
  }

  // Escape ends Select, unless it was closing a menu or dialog, or leaving a field
  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !selecting || event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (
      dialog.opened ||
      target?.closest('[role="menu"], input, textarea, select, [role="dialog"]')
    )
      return;
    void endSelecting();
  }

  // Each colorway's entry, by its key as a pick (ones no longer listed by
  // their saved name and hex), so Remove takes both kinds at once
  const entryIds = $derived(
    new Map(
      (yarn?.colorways ?? []).map((c) => [
        colorwayKey(
          c.listed && c.colorway ? (c.colorway as Color) : asColor(c),
        ),
        c.entryId,
      ]),
    ),
  );

  // Set Amount… and Set Skein Size… for the picks, in the amount dialog; a save ends Select
  function setPicks(kind: 'amount' | 'skein') {
    const picked = new Set(
      picks.colors
        .map((color) => entryIds.get(colorwayKey(color)))
        .filter((id): id is string => !!id),
    );
    const colorways = (yarn?.colorways ?? []).filter((c) =>
      picked.has(c.entryId),
    );
    if (!colorways.length) return;
    openStashAmounts({
      colorways,
      kind,
      yarnName: name,
      defaultSkein: catalogYarnInfo(brandId, yarnId)?.skein,
      onsaved: () => void endSelecting(),
      finalFocus: () => selectButton ?? heading ?? null,
    });
  }

  async function removePicks() {
    const ids = picks.colors
      .map((color) => entryIds.get(colorwayKey(color)))
      .filter((id): id is string => !!id);
    const done = await runStash(
      () => myStash.removeEntries(ids),
      messageForRemoveAll,
    );
    if (done) await endSelecting();
  }

  const actionItems = $derived(
    pickMenuItems({
      colors: picks.colors,
      // Everything here is in My Stash: Remove, and no Add
      stash: {
        inStash: picks.size,
        onremove: () => void removePicks(),
        onsetamount: () => setPicks('amount'),
        onsetskein: () => setPicks('skein'),
      },
      onleave: leaveSelecting,
      oncopied: () => void endSelecting(),
    }),
  );

  // ---- Amounts: shown on every colorway here (not when picking colors), each
  // the button that opens its editor ----
  const byKey = $derived(
    new Map(
      (yarn?.colorways ?? []).map((c) => [
        colorwayKey(
          c.listed && c.colorway ? (c.colorway as Color) : asColor(c),
        ),
        c,
      ]),
    ),
  );
  const amountFor = $derived(
    pick
      ? undefined
      : (color: Color) => {
          const c = byKey.get(colorwayKey(color));
          return c
            ? {
                text: formatAmount(c),
                onedit: () => openStashAmount(c, name),
              }
            : undefined;
        },
  );
  const editAmount = (colorway: StashColorway) =>
    openStashAmount(colorway, name);

  const removeNotListed = (colorway: StashColorway) =>
    runStash(
      () => myStash.removeEntries([colorway.entryId]),
      (done) => messageForRemoveOne(done, colorwayLabel(colorway)),
    );
</script>

{#snippet notListedInfo(colorway: StashColorway, editable = false)}
  <span
    class="size-12 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
    style="background:{colorway.hex}"
    aria-hidden="true"
  ></span>
  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
    <span class="leading-tight font-semibold text-pretty">{colorway.name}</span>
    <span class="text-surface-700-300 text-xs">{colorway.hex}</span>
    <span
      class="bg-surface-200-800 text-surface-950-50 mt-0.5 w-fit rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
      >No longer listed</span
    >
    {#if !pick}
      <StashAmountButton
        text={formatAmount(colorway)}
        label={colorway.name}
        onedit={editable ? () => editAmount(colorway) : undefined}
      />
    {/if}
  </span>
{/snippet}

{#snippet editButton(label: string)}
  <button
    type="button"
    class="btn preset-tonal-primary"
    onclick={editColorways}
  >
    <PackagePlusIcon aria-hidden="true" />
    {label}<span class="sr-only"> of {name}</span>
  </button>
{/snippet}

<svelte:window {onkeydown} />

<div class="flex flex-col gap-4">
  {#if onback}
    <button
      type="button"
      class="btn hover:preset-tonal-surface -ml-2 w-fit"
      onclick={onback}
    >
      <ArrowLeftIcon aria-hidden="true" />
      My Stash
    </button>
  {:else}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- this page, with a hash -->
    <a
      href={stashListHref({ brandId, yarnId })}
      class="btn hover:preset-tonal-surface -ml-2 w-fit"
    >
      <ArrowLeftIcon aria-hidden="true" />
      My Stash
    </a>
  {/if}

  {#if !catalogReady || !myStash.ready}
    <div class="mx-auto my-6" role="status" aria-label="Loading My Stash">
      <Spinner />
    </div>
  {:else if !info}
    <div class="flex flex-col gap-1" data-testid="stash-yarn-missing">
      <h3 bind:this={heading} tabindex="-1" class="h3 outline-none">
        Yarn Not Found
      </h3>
      <p>That yarn isn't in the catalog.</p>
    </div>
  {:else}
    <header class="flex flex-col gap-1">
      <h3
        bind:this={heading}
        tabindex="-1"
        class="h3 mb-0 text-balance outline-none"
      >
        {name}
      </h3>
      <p class="text-surface-700-300 text-sm">
        {#if yarn}
          {stashYarnSummary({
            weightName: info.weightName,
            colorways: yarn.colorways.length,
            notListed: notListed.length,
          })}
        {:else}
          {info.weightName ? `${info.weightName} · ` : ''}No colorways in My
          Stash
        {/if}
      </p>
      {#if !pick}
        <p
          class="text-surface-700-300 flex flex-wrap items-center gap-x-1 text-sm"
          data-testid="stash-skein-size"
        >
          <span
            >Skein size: {skeinLine?.text ?? 'not set'}{skeinLine?.isDefault
              ? ' (default)'
              : ''} ·</span
          >
          <button
            bind:this={skeinButton}
            type="button"
            class="btn btn-sm hover:preset-tonal-surface"
            aria-label="{skeinLine ? 'Change' : 'Set'} skein size for {name}"
            onclick={changeSkein}>{skeinLine ? 'Change' : 'Set'}</button
          >
        </p>
      {/if}
    </header>

    <!-- While selecting, under the top bar as the page scrolls, so Actions
    and Cancel stay in reach. Negative margins cancel its padding and border,
    and each pair that swaps (Choose Colorways / Actions, Select / Cancel)
    shares one slot as wide as the wider of the two, so starting or ending
    Select never moves or resizes the row. -->
    <div
      class={[
        'flex flex-wrap items-center gap-2',
        selecting &&
          'bg-surface-50 dark:bg-surface-950 border-surface-200-800 sticky top-(--top-bar-height,0px) z-10 -mt-2 -mb-[calc(0.5rem+1px)] border-b py-2',
      ]}
    >
      {#if !pick && yarn}
        <span class="grid *:col-start-1 *:row-start-1">
          <span class={[selecting && 'invisible']} inert={selecting}>
            {@render editButton('Choose Colorways')}
          </span>
          <span
            bind:this={actionsHolder}
            class={[!selecting && 'invisible']}
            inert={!selecting}
          >
            <MoreMenu
              items={actionItems}
              label="Actions"
              title="Actions"
              triggerClass="btn preset-tonal-primary w-full"
            >
              <span
                >Actions <span class="tabular-nums"
                  >({picks.size.toLocaleString()})</span
                ></span
              >
              <ChevronDownIcon class="icon-sm" aria-hidden="true" />
            </MoreMenu>
          </span>
        </span>
      {:else if !pick}
        {@render editButton('Add Colorways')}
      {/if}
      {#if listed.length}
        <ListOptions
          sorts={STASH_COLORWAY_SORTS}
          sort={view.sort}
          onsort={(chosen) => (view.sort = chosen)}
          bind:layout={view.layout}
          fillOption
        />
      {/if}
      {#if !pick && yarn}
        <span class="grid *:col-start-1 *:row-start-1">
          <button
            bind:this={selectButton}
            type="button"
            class={[menuTriggerClass, selecting && 'invisible']}
            inert={selecting}
            onclick={() => void startSelecting()}
          >
            <ListChecksIcon aria-hidden="true" />
            <span>Select</span>
          </button>
          <button
            type="button"
            class={[menuTriggerClass, !selecting && 'invisible']}
            inert={!selecting}
            onclick={endSelecting}
            ><XIcon aria-hidden="true" /><span>Cancel</span></button
          >
        </span>
        <!-- Always the width of its wider label, so Select never resizes the row -->
        <button
          type="button"
          class={[menuTriggerClass, !selecting && 'invisible']}
          inert={!selecting}
          onclick={toggleAll}
        >
          <span class="grid *:col-start-1 *:row-start-1">
            <span class={['flex items-center gap-2', allPicked && 'invisible']}
              ><CheckCheckIcon aria-hidden="true" />Select All</span
            >
            <span class={['flex items-center gap-2', !allPicked && 'invisible']}
              ><SquareXIcon aria-hidden="true" />Deselect All</span
            >
          </span>
        </button>
      {/if}
    </div>

    {#if !yarn}
      <p data-testid="stash-yarn-empty">
        None of this yarn's colorways are in My Stash. Add Colorways to check
        off the ones to keep track of.
      </p>
    {/if}

    {#if listed.length}
      <section class="flex flex-col gap-2" aria-label="Colorways in My Stash">
        {#if view.layout === 'grid'}
          <ColorwayCards
            colorways={listed}
            showStashBadge={false}
            {selection}
            {amountFor}
          />
        {:else}
          <ColorwayRows
            colorways={listed}
            showStashBadge={false}
            {selection}
            {amountFor}
          />
        {/if}
      </section>
    {/if}

    {#if notListed.length}
      <section
        class="flex flex-col gap-2"
        aria-labelledby="stash-not-listed"
        data-testid="stash-not-listed"
      >
        <h4 id="stash-not-listed" class="h5 mb-0">No Longer Listed</h4>
        <p class="text-surface-700-300 max-w-prose text-sm">
          These were in My Stash when you saved them, but the catalog doesn't
          list them anymore. {pick
            ? 'You can still pick their saved colors.'
            : 'Filters and matching skip them. You can still remove them.'}
        </p>
        <ul class="flex w-full flex-col gap-2">
          {#each notListed as colorway (colorway.entryId)}
            {#if selection}
              {const color = $derived(asColor(colorway))}
              {const checked = $derived(selection.isSelected(color))}
              {const number = $derived(
                checked ? selection.pickNumber?.(color) : undefined,
              )}
              <li>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  aria-label="{checkboxLabel(color, number)}, no longer listed"
                  class={[
                    CARD_BOX,
                    CARD_HOVER,
                    ROW_FOCUS,
                    'flex w-full items-center gap-3 text-left',
                    checked && 'ring-primary-600-400 ring-2 ring-inset',
                  ]}
                  onclick={() => selection.ontoggle(color)}
                >
                  <SelectCheck selected={checked} {number} />
                  {@render notListedInfo(colorway)}
                </button>
              </li>
            {:else}
              <li class={[CARD_BOX, 'flex items-center gap-3']}>
                {@render notListedInfo(colorway, true)}
                <button
                  type="button"
                  class="btn hover:preset-tonal-surface shrink-0"
                  aria-label="Remove {colorwayLabel(colorway)} from My Stash"
                  onclick={() => removeNotListed(colorway)}
                >
                  <PackageMinusIcon aria-hidden="true" />
                  <span class="max-sm:sr-only">Remove</span>
                </button>
              </li>
            {/if}
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
  <!-- The count is on the Actions button; said here as it changes -->
  <p class="sr-only" role="status" aria-live="polite">
    {selecting ? selectedCount(picks.size) : ''}
  </p>
</div>

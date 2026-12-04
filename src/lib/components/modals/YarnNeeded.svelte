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
  The Yarn Needed dialog (utils/open-yarn-needed.ts; large, wide enough for a pane,
  from design Settings, the Project menu, or a gauge color's Yarn Needed tile,
  which passes `highlight`: that row highlighted and scrolled to). Across the
  top, the weight of a test swatch (the first unit of the project, or the
  first few when they're small; or the days already made), entered in g or oz
  (the person's Yarn Needed weight, which "Show in" above the list also sets,
  synced; every figure is in it), kept in grams with how many units it covers in the project's link as `&y=`.
  Then a note on how it's worked out, and a list in columns: each colorway, what
  it needs (≈ 180 g, big, with skeins under it), and, signed in, what My
  Stash holds (and what's still needed when that's less), or Add Amount / Add
  to My Stash. Picking a colorway with a yarn shows its amount in My Stash
  (YarnNeededColorway): in a pane beside the list on wide screens, or on a
  page of its own in place of the list on narrow ones, which comes back here
  with its row highlighted. Done saves a weight typed but not saved. The sums
  are in $lib/utils/yarn-needed.ts.
-->
<script lang="ts">
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
    FIELD_GROUP,
    ROW_FOCUS,
  } from '#lib/constants/class-constants.js';
  import DiscardChanges from '#lib/components/modals/DiscardChanges.svelte';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { openYarnNeededColorway } from '#lib/utils/open-yarn-needed.js';
  import { page } from '$app/state';
  import { backHereOnClick, signInHref } from '#lib/accounts/redirect.js';
  import ApproxFigure from '#lib/components/ApproxFigure.svelte';
  import YarnNeededColorway from '#lib/components/modals/YarnNeededColorway.svelte';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
  import { motion } from '#lib/utils/feedback.svelte.js';
  import { PackageIcon, PencilIcon, PlusIcon } from '@lucide/svelte';
  import { fly } from 'svelte/transition';
  import { MediaQuery } from 'svelte/reactivity';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import {
    yarnNeededStash,
    type NeedLineWithStash,
  } from '#lib/state/yarn-needed-stash.svelte.js';
  import { formatInStash, gramsFrom, gramsTo } from '#lib/stash/amounts.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { addToStash, loadStash, STASH_ON } from '#lib/utils/stash-actions.js';
  import {
    colorwayNeed,
    formatNeededFigure,
    MAX_YARN_SWATCH,
    YARN_MARGIN,
  } from '#lib/utils/yarn-needed.js';
  import { swatchHint } from '#lib/utils/yarn-swatch.js';
  import { onMount, tick, untrack } from 'svelte';

  interface Props {
    /** A line's key: its row highlighted and scrolled to (from a gauge color's tile, or back from its page) */
    highlight?: string;
  }

  let { highlight }: Props = $props();

  type WeightUnit = 'g' | 'oz';

  const result = $derived(yarnNeededState.result);
  const measure = $derived(yarnNeededState.measure);
  const swatchUnits = $derived(yarnNeededState.swatchUnits);
  const madeUnits = $derived(yarnNeededState.madeUnits);
  const unitNoun = (count: number) => pluralize(weather.grouping, count);

  // The unit the swatch's weight is entered in and every figure is shown in:
  // the person's choice (synced, g until changed), which the swatch's unit
  // picker and "Show in" above the list both change
  const weightUnit = $derived<WeightUnit>(yarnNeededState.weightUnit);
  let text = $state('');
  let error = $state('');
  // How many units the swatch being entered covers, and whether the field is open
  let enteredUnits = $state(untrack(() => yarnNeededState.swatchUnits));
  let editing = $state(untrack(() => !yarnNeededState.measure));

  const shown = (grams: number | undefined, unit: WeightUnit = weightUnit) =>
    grams
      ? String(Number(gramsTo(grams, unit).toFixed(unit === 'oz' ? 2 : 1)))
      : '';

  // The field follows the stored value when it changes elsewhere (Undo, another
  // project), and a project with none is entered, not summarized. Keyed on the
  // value, so typing (which only writes on Save) isn't undone.
  $effect(() => {
    const grams = measure?.grams;
    const units = measure?.units;
    untrack(() => {
      editing = !grams;
      text = shown(grams);
      error = '';
      enteredUnits = units ?? yarnNeededState.swatchUnits;
    });
  });

  // With nothing entered, the swatch follows the design (its size can change)
  $effect(() => {
    const units = swatchUnits;
    untrack(() => {
      if (!measure) enteredUnits = units;
    });
  });

  // My Stash, for what's short, once there's an estimate to compare
  $effect(() => {
    if (measure) loadStash();
  });

  const maxShown = $derived(
    Number(gramsTo(MAX_YARN_SWATCH, weightUnit).toFixed(0)),
  );

  function changeUnit(next: WeightUnit) {
    const typed = Number(text.trim().replace(',', '.'));
    if (text.trim() && Number.isFinite(typed) && typed > 0)
      text = shown(gramsFrom(typed, weightUnit), next);
    yarnNeededState.setWeightUnit(next);
    error = '';
  }

  function save(event?: Event): boolean {
    event?.preventDefault();
    const preview = previews.active;
    if (!preview) return false;
    const typed = text.trim().replace(',', '.');
    const value = Number(typed);
    if (typed === '' || !Number.isFinite(value) || value <= 0) {
      error = 'Enter the weight of your test swatch.';
      return false;
    }
    if (value > maxShown) {
      error = `Enter a weight up to ${maxShown} ${weightUnit}.`;
      return false;
    }
    // To tenths of a gram, as the link holds it, so it comes back the same
    const grams = Math.round(gramsFrom(value, weightUnit) * 10) / 10;
    if (grams <= 0) {
      error = 'That is too small. Enter the weight of your test swatch.';
      return false;
    }
    error = '';
    preview.settings.yarnTest = { grams, units: enteredUnits };
    text = shown(grams);
    editing = false;
    return true;
  }

  // Done: a weight typed and not saved is saved first (an error keeps it
  // open); back to the Project menu when opened from it, else closed
  function finish() {
    if (editing && text.trim() && !save()) return;
    dialog.dismiss();
  }

  const units = $derived(yarnNeededState.needUnits);
  const signedIn = $derived(STASH_ON && myStash.signedIn);
  const stashColumn = $derived(signedIn);

  // Phones: the name on top, then needed (its own width) and My Stash (wrapping
  // in what's left) side by side; wider: three columns
  const COLUMNS = $derived([
    'grid grid-cols-[auto_minmax(0,1fr)] gap-x-4',
    stashColumn
      ? 'sm:grid-cols-[minmax(0,1fr)_8rem_10rem]'
      : 'sm:grid-cols-[minmax(0,1fr)_8rem]',
  ]);

  /** A line's skeins and what's still needed, against what My Stash holds */
  const needOf = (line: NeedLineWithStash) =>
    colorwayNeed({
      padded: line.padded,
      units,
      fields: signedIn ? line.entry : null,
      yarn: catalogYarnInfo(line.brandId ?? '', line.yarnId ?? ''),
      own: skeinSizeOf(
        preferences.value.skeinSizes,
        line.brandId ?? '',
        line.yarnId ?? '',
      ),
    });

  // Wide screens: a colorway's amount in My Stash in a pane beside the list
  const wide = new MediaQuery('(min-width: 1024px)');
  let chosen = $state<string | null>(null);
  const pane = $derived(wide.current && !!chosen);
  let paneTitle = $state<HTMLElement | null>(null);
  // The row highlighted: the one in the pane while it's open, else the one
  // asked for, for a moment (it fades: see onMount)
  let marked = $state(untrack(() => highlight ?? null));
  const markedKey = $derived(pane ? chosen : marked);

  // The pane's form: its buttons are this dialog's footer while it's open
  const PANE_FORM = 'yarn-needed-pane-amount';
  let paneForm = $state({ dirty: false, canSave: false });
  // Leaving the pane's form with changes not saved: asked first
  let asking = $state<(() => void) | null>(null);
  const ask = (go: () => void) => {
    if (pane && paneForm.dirty) asking = go;
    else go();
  };
  const beforeClose = () => {
    if (!pane || !paneForm.dirty) return true;
    asking = () => {
      dialog.beforeClose = null;
      dialog.close();
    };
    return false;
  };
  onMount(() => {
    dialog.beforeClose = beforeClose;
    return () => {
      if (dialog.beforeClose === beforeClose) dialog.beforeClose = null;
    };
  });
  const chosenName = $derived(
    (() => {
      const line = yarnNeededStash.lines.find((each) => each.key === chosen);
      return line?.name || line?.hex || 'this colorway';
    })(),
  );

  const rowOf = (key: string) =>
    dialog.scrollElement?.querySelector<HTMLElement>(
      `[data-line-key="${CSS.escape(key)}"]`,
    ) ?? null;
  /** A row's button (Edit Amount, Add Amount or Add to My Stash), if it has one */
  const rowButton = (key: string) =>
    rowOf(key)?.querySelector<HTMLElement>('button') ?? null;

  function choose(key: string) {
    if (!wide.current) {
      openYarnNeededColorway(key);
      return;
    }
    if (key === chosen) return;
    ask(async () => {
      paneForm = { dirty: false, canSave: false };
      chosen = key;
      await tick();
      paneTitle?.focus({ preventScroll: true });
    });
  }

  function closePane() {
    const key = chosen;
    chosen = null;
    paneForm = { dirty: false, canSave: false };
    if (key) tick().then(() => rowButton(key)?.focus({ preventScroll: true }));
  }

  // Add to My Stash, then its amount (once it's in)
  let adding = $state<string | null>(null);
  async function addThenChoose(line: NeedLineWithStash) {
    if (adding) return;
    adding = line.key;
    await addToStash({
      brandId: line.brandId ?? '',
      yarnId: line.yarnId ?? '',
      hex: line.hex ?? '',
      name: line.name ?? '',
    });
    adding = null;
    if (yarnNeededStash.lines.find((each) => each.key === line.key)?.entry)
      void choose(line.key);
  }

  // Opened from a gauge color, or back from a colorway's page: its row in
  // view with the focus on it, once the dialog has opened (and Back has put
  // the list back where it was), highlighted for a moment. The first time,
  // My Stash is still loading, and its lines make the rows above taller as
  // it comes in, so the scroll waits for it (but not for long)
  onMount(() => {
    const key = untrack(() => highlight);
    if (!key) return;
    let fade: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    const stashIn =
      STASH_ON && myStash.signedIn && !myStash.known
        ? Promise.race([
            myStash.load().catch(() => {}),
            new Promise((done) => setTimeout(done, 1500)),
          ]).then(() => tick())
        : Promise.resolve();
    void stashIn.then(() =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (gone) return;
          rowButton(key)?.focus({ preventScroll: true });
          rowOf(key)?.scrollIntoView({
            block: 'center',
            behavior: motion.reduced ? 'auto' : 'smooth',
          });
          fade = setTimeout(() => (marked = null), 2500);
        }),
      ),
    );
    return () => {
      gone = true;
      clearTimeout(fade);
    };
  });

  function remove() {
    if (previews.active) previews.active.settings.yarnTest = undefined;
  }

  function edit(units: number) {
    if (units !== measure?.units) text = '';
    enteredUnits = units;
    error = '';
    editing = true;
  }

  const days = $derived(result?.days ?? 0);
  const noun = $derived(pluralize(weather.grouping, days));

  // The swatch being entered: the one the design suggests, or the days made
  const isSuggested = $derived(enteredUnits === swatchUnits);
  const hint = $derived(
    swatchHint(
      yarnNeededState.datesFor(swatchUnits, true),
      yarnNeededState.detailFor(swatchUnits),
    ),
  );
  const madeWhich = $derived(
    enteredUnits === madeUnits
      ? `the ${enteredUnits} ${unitNoun(enteredUnits)} you've made`
      : `the first ${enteredUnits} ${unitNoun(enteredUnits)}`,
  );

  // The saved swatch, in words
  const savedFor = $derived(yarnNeededState.savedFor);
  // A saved swatch of days made, and more made since
  const reweigh = $derived(
    !!measure && measure.units > swatchUnits && madeUnits > measure.units,
  );
</script>

<div class="flex flex-col items-start gap-4 px-4 pt-1 text-left">
  {#if measure && !editing}
    <div class="flex w-full flex-col gap-1">
      <p class="text-pretty" data-testid="yarn-test-summary">
        <span class="font-semibold"
          >Test swatch: {shown(measure.grams)}
          {weightUnit} for {savedFor}</span
        >
        <span aria-hidden="true">·</span>
        <button type="button" class="link" onclick={() => edit(measure.units)}
          >Edit</button
        >
        <span aria-hidden="true">·</span>
        <button type="button" class="link" onclick={remove}>Remove</button>
      </p>
      {#if reweigh}
        <p class="text-surface-700-300 text-sm text-pretty">
          You've made {madeUnits}
          {unitNoun(madeUnits)} now. Weigh them for a closer estimate.
          <button type="button" class="link" onclick={() => edit(madeUnits)}
            >Update</button
          >
        </p>
      {/if}
    </div>
  {:else}
    <form class="flex w-full max-w-sm flex-col gap-2" onsubmit={save}>
      {#if isSuggested}
        <p id="yarn-test-hint" class="text-pretty">{hint}</p>
        {#if madeUnits > 0 && madeUnits !== swatchUnits}
          <p class="text-surface-700-300 text-sm text-pretty">
            Or weigh the {madeUnits}
            {unitNoun(madeUnits)} you've made and enter that instead.
            <button
              type="button"
              class="link"
              onclick={() => (enteredUnits = madeUnits)}
              >Use the {madeUnits} {unitNoun(madeUnits)}</button
            >
          </p>
        {/if}
      {:else}
        <p id="yarn-test-hint" class="text-pretty">
          Weigh {madeWhich} ({yarnNeededState.datesFor(enteredUnits)}) and enter
          their weight here.
        </p>
        <p class="text-surface-700-300 text-sm text-pretty">
          Or make a smaller test swatch instead.
          <button
            type="button"
            class="link"
            onclick={() => (enteredUnits = swatchUnits)}
            >Use a test swatch</button
          >
        </p>
      {/if}

      <label class="sr-only" for="yarn-test-weight">Test swatch weight</label>
      <div class="flex w-full items-start gap-2">
        <div
          class={[FIELD_GROUP, 'min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto]']}
        >
          <input
            id="yarn-test-weight"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="input min-w-0"
            bind:value={text}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby="yarn-test-hint{error ? ' yarn-test-error' : ''}"
          />
          <select
            class="select w-auto"
            aria-label="Weight unit"
            value={weightUnit}
            onchange={(e) => changeUnit(e.currentTarget.value as WeightUnit)}
          >
            <option value="g">g</option>
            <option value="oz">oz</option>
          </select>
        </div>
        <button type="submit" class="btn btn-sm preset-filled-primary-500"
          >Save</button
        >
      </div>
      {#if error}
        <p id="yarn-test-error" class="text-error-700-300 text-sm" role="alert">
          {error}
        </p>
      {/if}
      {#if measure}
        <p>
          <button
            type="button"
            class="link text-sm"
            onclick={() => (editing = false)}>Cancel</button
          >
        </p>
      {/if}
    </form>
  {/if}

  <p class="text-surface-700-300 text-sm text-pretty">
    Yarn needed is an estimation. The calculated amounts include {Math.round(
      YARN_MARGIN * 100,
    )}% extra for tails and tension. Border and joining yarn aren't included.
  </p>

  {#if result && yarnNeededStash.lines.length}
    <div
      class={[
        'grid w-full items-start gap-4',
        pane && 'grid-cols-[minmax(0,1fr)_22rem]',
      ]}
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div
          class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
        >
          <p class="font-bold">
            {#if yarnNeededState.soFar}
              For the {days} {noun} so far
            {:else}
              For all {days} {noun}
            {/if}
          </p>
          <!-- The weight every figure is in (and the swatch's): remembered;
          small, as the Project menu's Units and Grouping switches -->
          <div class="flex items-center gap-2">
            <span class="text-sm" id="yarn-needed-show-in">Show in</span>
            <span
              class="bg-surface-200-800 flex shrink-0 gap-0.5 rounded-full p-0.5"
              role="group"
              aria-labelledby="yarn-needed-show-in"
            >
              {#each ['g', 'oz'] as const as value (value)}
                <button
                  type="button"
                  class={[
                    'rounded-full px-3 py-1 text-sm transition-colors',
                    ROW_FOCUS,
                    value === weightUnit
                      ? 'bg-surface-50-950 shadow-sm'
                      : 'hover:bg-surface-300-700',
                  ]}
                  aria-pressed={value === weightUnit}
                  onclick={() => changeUnit(value)}>{value}</button
                >
              {/each}
            </span>
          </div>
        </div>
        <!-- The columns' names, stuck under the dialog's header as the list
        scrolls (each cell also says what it is to screen readers) -->
        <div
          aria-hidden="true"
          class={[
            COLUMNS,
            'text-surface-700-300 border-surface-200-800 bg-surface-50 dark:bg-surface-950 sticky top-(--dialog-top-bar) z-10 hidden border-b px-2 py-1 text-xs font-semibold sm:grid',
          ]}
        >
          <span>Yarn</span>
          <span>Needed</span>
          {#if stashColumn}<span>In My Stash</span>{/if}
        </div>
        <ul
          class="divide-surface-200-800 flex flex-col divide-y"
          aria-label="Yarn needed by colorway"
        >
          {#each yarnNeededStash.lines as line (line.key)}
            {@render row(line)}
          {/each}
        </ul>
        {#if STASH_ON && !myStash.signedIn}
          <p class="text-surface-700-300 text-sm text-pretty">
            <a
              class="link"
              href={signInHref(page.url)}
              onclick={backHereOnClick}>Sign in</a
            > to see what's in My Stash beside each yarn.
          </p>
        {/if}
      </div>

      {#if pane && chosen}
        <aside
          class="card preset-outlined-surface-200-800 sticky top-[calc(var(--dialog-top-bar)+0.5rem)] flex flex-col gap-3 p-4"
          aria-labelledby="yarn-needed-pane-title"
          in:fly={{ x: 24, duration: motion.reduced ? 0 : 200 }}
        >
          <h3
            id="yarn-needed-pane-title"
            tabindex="-1"
            bind:this={paneTitle}
            class="text-lg font-bold outline-none"
          >
            Amount in My Stash
          </h3>
          {#key chosen}
            <YarnNeededColorway
              lineKey={chosen}
              pane
              formId={PANE_FORM}
              onstate={(state) => (paneForm = state)}
              onleave={closePane}
            />
          {/key}
        </aside>
      {/if}
    </div>
  {/if}
</div>

<!-- The pane's form's buttons while it's open (one filled button at a time),
else Done -->
{#if pane && asking}
  <DiscardChanges
    what="{chosenName}'s amount"
    onkeep={() => (asking = null)}
    ondiscard={() => {
      const go = asking;
      asking = null;
      paneForm = { ...paneForm, dirty: false };
      go?.();
    }}
  />
{:else if pane}
  <DialogFooter>
    <!-- Under the pane (as wide as it), right of the list -->
    <div class="ml-auto flex w-88 max-w-full justify-center gap-2">
      <button type="button" class={BTN_SECONDARY} onclick={() => ask(closePane)}
        >Cancel</button
      >
      <button
        type="submit"
        form={PANE_FORM}
        class={BTN_PRIMARY}
        disabled={!paneForm.canSave}>Save</button
      >
    </div>
  </DialogFooter>
{:else}
  <DialogFooter>
    <button type="button" class={BTN_PRIMARY} onclick={finish}>Done</button>
  </DialogFooter>
{/if}

{#snippet row(line: NeedLineWithStash)}
  {@const need = needOf(line)}
  {@const held = line.entry
    ? formatInStash(line.entry, line.inStash, units)
    : null}
  {@const marked = line.key === markedKey}
  <li
    class={[
      COLUMNS,
      'items-center gap-y-1 px-2 py-3 transition-[background-color,box-shadow] duration-700 motion-reduce:transition-none',
      marked &&
        'bg-primary-500/10 shadow-[inset_3px_0_0_var(--color-primary-500)]',
    ]}
    aria-current={marked ? 'true' : undefined}
    data-line-key={line.key}
  >
    <span class="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
      <ColorSwatch hex={line.hex} small />
      <span class="flex min-w-0 flex-1 flex-col leading-tight">
        {@render names(line)}
      </span>
    </span>

    <span class="flex flex-col tabular-nums">
      <span class="sr-only">Needs</span>
      <span class="text-xl leading-tight font-semibold"
        ><ApproxFigure
          figure={formatNeededFigure(line.padded, units)}
          iconClass="size-[0.7em]"
        /></span
      >
      {#if need.skeins}
        <span class="text-surface-700-300 text-xs">{need.skeins}</span>
      {/if}
    </span>

    {#if stashColumn}
      <!-- Its button opens the colorway's amount in My Stash (the pane, or its page) -->
      <span
        class="flex min-w-0 flex-col items-end gap-1 text-right text-sm tabular-nums sm:items-start sm:text-left"
      >
        {#if !line.inCatalog}
          <!-- No yarn: nothing to keep in My Stash -->
        {:else if line.entry && held}
          {@render inStash(held)}
          {#if need.stillNeed}
            <span class="text-surface-700-300 text-xs"
              >Still need <ApproxFigure
                figure={need.stillNeedSkeins ?? need.stillNeed}
              /></span
            >
          {/if}
          <button
            type="button"
            class="btn btn-sm preset-tonal-surface"
            onclick={() => choose(line.key)}
          >
            <PencilIcon />
            Edit Amount<span class="sr-only"> for {line.name || line.hex}</span>
          </button>
        {:else if line.entry}
          {@render inStash('No amount')}
          <button
            type="button"
            class="btn btn-sm preset-tonal-primary"
            onclick={() => choose(line.key)}
          >
            <PlusIcon />
            Add Amount<span class="sr-only"> for {line.name || line.hex}</span>
          </button>
        {:else if myStash.known}
          <button
            type="button"
            class="btn btn-sm preset-tonal-primary"
            disabled={adding === line.key}
            onclick={() => void addThenChoose(line)}
          >
            <PlusIcon />
            Add<span class="sr-only"> {line.name || line.hex}</span> to My Stash
          </button>
        {/if}
      </span>
    {/if}
  </li>
{/snippet}

<!-- In My Stash: its icon, and on phones (no column names) the words -->
{#snippet inStash(text: string)}
  <!-- The icon in the text's line, so it stays beside the first word when the text wraps -->
  <span class="text-pretty"
    ><PackageIcon
      class="icon-sm mr-1.5 inline align-[-0.15em] opacity-70"
      aria-hidden="true"
    /><span class="sr-only hidden sm:inline">In My Stash:&nbsp;</span
    >{text}<span class="sm:hidden">&nbsp;in My Stash</span></span
  >
{/snippet}

{#snippet names(line: NeedLineWithStash)}
  <span class="font-semibold text-pretty break-words">
    {line.name || line.hex}
  </span>
  {#if line.brandName && line.yarnName}
    <span class="text-surface-700-300 text-xs text-pretty">
      {line.brandName} · {line.yarnName}
    </span>
  {/if}
{/snippet}

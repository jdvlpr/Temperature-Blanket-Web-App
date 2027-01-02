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
  it needs (≈ 180 g, big, with skeins under it), and its My Stash button (Edit
  Amount, Add Amount or Add to My Stash). Once days are made (Progress: every
  row) or My Stash has an amount, a bar under the figures shows the need as made, in My
  Stash (what's left) and still needed, named in a line under it. Picking a colorway with a yarn shows its amount in My Stash
  (YarnNeededColorway): in a pane beside the list on wide screens, or on a
  page of its own in place of the list on narrow ones, which comes back here
  with its row highlighted. Done saves a weight typed but not saved. The sums
  are in $lib/utils/yarn-needed.ts.
-->
<script lang="ts">
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import ColorwayName from '#lib/components/ColorwayName.svelte';
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import ProgressBar from '#lib/components/ProgressBar.svelte';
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
  import ApproxFigure from '#lib/components/ApproxFigure.svelte';
  import YarnNeededColorway from '#lib/components/modals/YarnNeededColorway.svelte';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
  import { motion } from '#lib/utils/feedback.svelte.js';
  import {
    CircleCheckIcon,
    PackageIcon,
    PencilIcon,
    PlusIcon,
  } from '@lucide/svelte';
  import { fly } from 'svelte/transition';
  import { MediaQuery } from 'svelte/reactivity';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import {
    yarnNeededStash,
    type NeedLineWithStash,
  } from '#lib/state/yarn-needed-stash.svelte.js';
  import {
    formatInStash,
    formatWeight,
    gramsFrom,
    gramsTo,
  } from '#lib/stash/amounts.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { loadStash, STASH_ON } from '#lib/utils/stash-actions.js';
  import {
    colorwayNeed,
    formatNeededFigure,
    MAX_YARN_SWATCH,
    needBar,
    roundUpWeight,
    toMake,
    usedIn,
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

  const units = $derived(yarnNeededState.yarnUnits);
  // My Stash, the account's or signed out this browser's, beside each yarn
  const stashColumn = STASH_ON;

  // Phones: the name on top, what it needs under it; wider: Yarn | Needed,
  // the bar and its lines under the figure
  const COLUMNS =
    'grid grid-cols-1 gap-x-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]';

  /** The whole project's figure, and (once days are made) what's made of it: each rounded up as shown */
  const totals = $derived.by(() => {
    const total = roundUpWeight(result?.total ?? 0, units);
    if (!(madeUnits > 0)) return { total, made: null };
    const left = roundUpWeight(
      yarnNeededStash.lines.reduce((sum, line) => sum + toMake(line), 0),
      units,
    );
    return { total, made: Math.max(0, total - left) };
  });

  /** A line's skeins and what's still needed, against what My Stash holds */
  const needOf = (line: NeedLineWithStash) =>
    colorwayNeed({
      padded: line.padded,
      made: line.made,
      units,
      fields: stashColumn ? line.entry : null,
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
      return colorwayTitle(line) || line?.hex || 'this colorway';
    })(),
  );

  const rowOf = (key: string) =>
    dialog.scrollElement?.querySelector<HTMLElement>(
      `[data-line-key="${CSS.escape(key)}"]`,
    ) ?? null;
  /** A row's button (its amount in My Stash), if it has one */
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
      STASH_ON && !myStash.known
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
        <button
          type="button"
          class="link ml-2"
          onclick={() => edit(measure.units)}>Edit</button
        >
        <button type="button" class="link ml-2" onclick={remove}>Remove</button>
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
          <div class="flex min-w-0 flex-col gap-1">
            <p class="font-bold">
              {#if yarnNeededState.soFar}
                For the {days} {noun} so far
              {:else}
                For all {days} {noun}
              {/if}
            </p>
            <!-- The whole project, as the iPhone app: once days are made a bar
            filled by the yarn made, "720 g made of ≈ 2,860 g"; before, its total -->
            {#if totals.made === null}
              <p class="tabular-nums">
                Total <ApproxFigure
                  figure={formatWeight(totals.total, units)}
                />
              </p>
            {:else}
              <p class="tabular-nums">
                {formatWeight(totals.made, units)} made of
                <ApproxFigure figure={formatWeight(totals.total, units)} />
              </p>
              <ProgressBar
                class="w-full min-w-48"
                percent={totals.total > 0
                  ? (totals.made / totals.total) * 100
                  : 0}
              />
            {/if}
          </div>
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
        </div>
        <ul
          class="divide-surface-200-800 flex flex-col divide-y"
          aria-label="Yarn needed by colorway"
        >
          {#each yarnNeededStash.lines as line (line.key)}
            {@render row(line)}
          {/each}
        </ul>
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
  {const need = $derived(needOf(line))}
  {const held = $derived(
    line.entry ? formatInStash(line.entry, line.inStash, units) : null,
  )}
  {const marked = $derived(line.key === markedKey)}
  {const bar = $derived(
    needBar({
      padded: line.padded,
      made: need.made,
      have: stashColumn && need.hasAmount ? need.have : null,
      started: true,
    }),
  )}
  <li
    class={[
      COLUMNS,
      'items-start gap-y-2 px-2 py-3 transition-[background-color,box-shadow] duration-700 motion-reduce:transition-none',
      marked &&
        'bg-primary-500/10 shadow-[inset_3px_0_0_var(--color-primary-500)]',
    ]}
    aria-current={marked ? 'true' : undefined}
    data-line-key={line.key}
  >
    <span class="flex min-w-0 items-center gap-3">
      <ColorSwatch hex={line.hex} small />
      <span class="flex min-w-0 flex-1 flex-col leading-tight">
        {@render names(line)}
      </span>
    </span>

    <!-- What it needs, then the bar: made, in My Stash and still needed (the
    lines under it say the same in words; the My Stash one is its button) -->
    <span class="flex min-w-0 flex-col gap-1.5 tabular-nums">
      <span class="flex flex-col">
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
      {#if bar}
        <!-- As tall as ProgressBar -->
        <span
          class="bg-surface-200-800 flex h-1.5 w-full overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <span class="bg-primary-500" style:width="{bar.made * 100}%"></span>
          <span class="bg-primary-500/40" style:width="{bar.stash * 100}%"
          ></span>
          {#if bar.short > 0}
            <span
              class="bg-warning-500/50 dark:bg-warning-500/40"
              style:width="{bar.short * 100}%"
            ></span>
          {/if}
        </span>
      {/if}
      <span
        class="text-surface-700-300 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
      >
        {#if need.made > 0}
          <span class="whitespace-nowrap"
            >{@render key('bg-primary-500')}Made <ApproxFigure
              figure={formatNeededFigure(need.made, units)}
            /></span
          >
        {:else if madeUnits > 0}
          <!-- The project's started, none of this made yet: when it's first used -->
          <span class="whitespace-nowrap"
            >Not started{#if yarnNeededState.dayAt(line.firstDay)}, first used {yarnNeededState.dayAt(
                line.firstDay,
              )}{/if}</span
          >
        {/if}
        {#if stashColumn && line.inCatalog && (line.entry || myStash.known)}
          <!-- What My Stash holds is the button to change it (the pane, or
          its page); with no amount, Add amount in My Stash; not in My Stash,
          Add to My Stash (it goes in when an amount is saved). Each opens the
          amount form. -->
          <button
            type="button"
            class="hover:preset-tonal-surface -mx-1.5 rounded-md px-1.5 py-1 text-left text-pretty {ROW_FOCUS}"
            onclick={() => choose(line.key)}
            aria-label={held && need.have !== null
              ? `${held} of ${colorwayTitle(line) || line.hex} in My Stash. Edit amount`
              : line.entry
                ? `Add an amount of ${colorwayTitle(line) || line.hex} in My Stash`
                : `Add ${colorwayTitle(line) || line.hex} to My Stash`}
          >
            {#if held && need.have !== null}
              {@render key('bg-primary-500/40')}{held} in My Stash<PencilIcon
                class="icon-sm ml-1 inline align-[-0.15em] opacity-70"
                aria-hidden="true"
              />
            {:else if line.entry}
              <PackageIcon
                class="icon-sm mr-1 inline align-[-0.15em] opacity-70"
                aria-hidden="true"
              />Add amount in My Stash
            {:else}
              <PlusIcon
                class="icon-sm mr-1 inline align-[-0.15em] opacity-70"
                aria-hidden="true"
              />Add to My Stash
            {/if}
          </button>
        {/if}
        {#if need.stillNeed}
          <span class="text-surface-950-50 font-semibold whitespace-nowrap"
            >{@render key('bg-warning-500/50 dark:bg-warning-500/40')}Still need <ApproxFigure
              figure={need.stillNeedSkeins
                ? `${need.stillNeed} (${need.stillNeedSkeins})`
                : need.stillNeed}
            /></span
          >
        {:else if need.enough && need.toMake > 0}
          <span class="text-success-700-300 whitespace-nowrap"
            ><CircleCheckIcon
              class="icon-sm mr-1 inline align-[-0.15em]"
              aria-hidden="true"
            />Enough to finish</span
          >
        {:else if need.made > 0 && need.toMake > 0 && need.have === null}
          <span class="whitespace-nowrap"
            ><ApproxFigure figure={formatNeededFigure(need.toMake, units)} /> to go</span
          >
        {:else if need.made > 0 && need.toMake <= 0}
          <span class="text-success-700-300 whitespace-nowrap"
            ><CircleCheckIcon
              class="icon-sm mr-1 inline align-[-0.15em]"
              aria-hidden="true"
            />All made</span
          >
        {/if}
      </span>
    </span>
  </li>
{/snippet}

<!-- A bar part's color, before its words -->
{#snippet key(color: string)}
  <span
    class="mr-1 inline-block size-2 rounded-full align-[0.05em] {color}"
    aria-hidden="true"
  ></span>
{/snippet}

{#snippet names(line: NeedLineWithStash)}
  <span class="font-semibold text-pretty break-words">
    <ColorwayName color={line} />
  </span>
  {#if line.brandName && line.yarnName}
    <span class="text-surface-700-300 text-xs text-pretty">
      {line.brandName} - {line.yarnName}
    </span>
  {/if}
  <!-- A colorway in several gauge colors: where, since its figure adds them up -->
  {const where = $derived(usedIn(line, (id) => yarnNeededState.gaugeName(id)))}
  {#if where}
    <span class="text-surface-700-300 text-xs text-pretty">{where}</span>
  {/if}
{/snippet}

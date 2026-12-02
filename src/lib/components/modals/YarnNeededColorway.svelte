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
  One colorway's page in Yarn Needed (utils/open-yarn-needed.ts), in place of
  the list with Back to it: opened from a row of the list, or straight from a
  gauge color's "Yarn Needed ≈ 180 g". The colorway and what it needs, then In My
  Stash: its need in skeins too, and what's still needed when My Stash holds
  less (or that there's none in My Stash yet), following the fields as they're
  typed; the amount and skein size form (StashAmount, embedded: Save and
  Cancel go back to the list), Add for a colorway that isn't in My Stash
  (then the form), or, for a guest, a nudge to sign in.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { backHereOnClick, signInHref } from '#lib/accounts/redirect.js';
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import StashAmount from '#lib/components/modals/StashAmount.svelte';
  import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
  import { yarnNeededStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { stashAmountProps } from '#lib/utils/open-stash-amount.js';
  import { addToStash, loadStash, STASH_ON } from '#lib/utils/stash-actions.js';
  import ApproxFigure from '#lib/components/ApproxFigure.svelte';
  import {
    colorwayNeed,
    formatNeededFigure,
    YARN_MARGIN,
  } from '#lib/utils/yarn-needed.js';
  import type { StashAmountFields } from '#lib/stash/amounts.js';
  import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
  import { LogInIcon, PlusIcon } from '@lucide/svelte';

  interface Props {
    /** The line's key (needKey) in Yarn Needed */
    lineKey: string;
  }

  let { lineKey }: Props = $props();

  const units = $derived(preferences.value.units ?? 'metric');
  const line = $derived(
    yarnNeededStash.lines.find((each) => each.key === lineKey),
  );
  const name = $derived(line?.name || line?.hex || 'This color');
  const yarnName = $derived(
    [line?.brandName, line?.yarnName].filter(Boolean).join(' · '),
  );

  // The amount and skein size as typed in the form below, before Save
  let draft = $state<StashAmountFields | null>(null);
  const signedIn = $derived(STASH_ON && myStash.signedIn);
  const need = $derived(
    line
      ? colorwayNeed({
          padded: line.padded,
          units,
          fields: signedIn && line.entry ? (draft ?? line.entry) : null,
          yarn: catalogYarnInfo(line.brandId ?? '', line.yarnId ?? ''),
          own: skeinSizeOf(
            preferences.value.skeinSizes,
            line.brandId ?? '',
            line.yarnId ?? '',
          ),
        })
      : null,
  );
  // Nothing in My Stash yet: not added, or no amount (signed in, My Stash loaded)
  const noneYet = $derived(
    !line || !signedIn || !line.inCatalog || need?.stillNeed
      ? ''
      : !line.entry
        ? myStash.known
          ? 'None in My Stash yet'
          : ''
        : !need?.hasAmount
          ? 'No amount in My Stash yet'
          : '',
  );

  // Straight from a gauge color, the list never loaded My Stash
  $effect(() => loadStash());

  let adding = $state(false);
  async function add() {
    if (!line || adding) return;
    adding = true;
    await addToStash({
      brandId: line.brandId ?? '',
      yarnId: line.yarnId ?? '',
      hex: line.hex ?? '',
      name: line.name ?? '',
    });
    adding = false;
  }
</script>

<div class="flex flex-col gap-4 px-4 pt-1 pb-4 text-left">
  {#if !line}
    <p class="text-pretty">
      This color isn't in the project's estimate anymore.
    </p>
  {:else}
    <div class="flex items-center gap-3">
      <ColorSwatch hex={line.hex} small />
      <p class="flex min-w-0 flex-col leading-tight">
        <span class="font-semibold text-pretty break-words">{name}</span>
        {#if yarnName}
          <span class="text-surface-700-300 text-xs text-pretty"
            >{yarnName}</span
          >
        {/if}
        <span class="mt-1 text-sm tabular-nums">
          Needs <span class="font-semibold"
            ><ApproxFigure
              figure={formatNeededFigure(line.padded, units)}
            /></span
          >
          {#if need?.skeins}
            <span class="font-semibold">({need.skeins})</span>{/if}
          {yarnNeededState.soFar ? 'for the days so far' : ''}
        </span>
        <span class="text-surface-700-300 text-xs"
          >Includes {Math.round(YARN_MARGIN * 100)}% extra.</span
        >
        <!-- Follows the fields as they're typed -->
        <span class="text-sm tabular-nums" aria-live="polite">
          {#if need?.stillNeed}
            Still need <span class="font-semibold"
              ><ApproxFigure figure={need.stillNeed} /></span
            >{#if need.stillNeedSkeins}
              <span aria-hidden="true">·</span>
              <span class="font-semibold">{need.stillNeedSkeins}</span>{/if}
          {:else if noneYet}
            {noneYet}
          {/if}
        </span>
      </p>
    </div>

    {#if STASH_ON && line.inCatalog}
      <section
        class="flex flex-col gap-3"
        aria-labelledby="yarn-colorway-stash"
      >
        <h3 id="yarn-colorway-stash" class="text-lg font-bold">In My Stash</h3>
        {#if !myStash.signedIn}
          <p class="text-pretty">
            Sign in to keep track of the yarn you have in My Stash and see it
            beside what your project needs.
          </p>
          <a
            href={signInHref(page.url)}
            onclick={backHereOnClick}
            class="btn preset-tonal-primary self-start"
          >
            <LogInIcon />
            Sign In
          </a>
        {:else if line.entry}
          {#key line.entry.entryId}
            <StashAmount
              {...stashAmountProps(line.entry, yarnName)}
              embedded
              ondraft={(fields) => (draft = fields)}
            />
          {/key}
        {:else if myStash.known}
          <button
            type="button"
            class="btn preset-tonal-primary self-start"
            disabled={adding}
            onclick={add}
          >
            <PlusIcon />
            Add to My Stash
          </button>
        {:else}
          <p class="text-surface-700-300" role="status">Loading My Stash…</p>
        {/if}
      </section>
    {/if}
  {/if}
</div>

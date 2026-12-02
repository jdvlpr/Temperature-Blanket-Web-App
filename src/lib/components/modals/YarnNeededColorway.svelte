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
  (StashAmount, embedded), Add to My Stash for a colorway that isn't in it
  (then the form), or, for a guest, a nudge to sign in. `onleave` is where
  Save and Cancel go.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { backHereOnClick, signInHref } from '#lib/accounts/redirect.js';
  import ColorSwatch from '#lib/components/ColorSwatch.svelte';
  import StashAmount from '#lib/components/modals/StashAmount.svelte';
  import { yarnNeededStash } from '#lib/state/yarn-needed-stash.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { stashAmountProps } from '#lib/utils/open-stash-amount.js';
  import { addToStash, loadStash, STASH_ON } from '#lib/utils/stash-actions.js';
  import { LogInIcon, PlusIcon } from '@lucide/svelte';

  interface Props {
    /** The line's key (needKey) in Yarn Needed */
    lineKey: string;
    /** Save (`saved`) or Cancel */
    onleave: (saved: boolean) => void;
    /** In the side pane: its buttons stay with it, not pinned to the dialog's bottom */
    pane?: boolean;
  }

  let { lineKey, onleave, pane = false }: Props = $props();

  const line = $derived(
    yarnNeededStash.lines.find((each) => each.key === lineKey),
  );
  const name = $derived(line?.name || line?.hex || 'This color');
  const yarnName = $derived(
    [line?.brandName, line?.yarnName].filter(Boolean).join(' · '),
  );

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
        <span class="font-semibold text-pretty break-words">{name}</span>
        {#if yarnName}
          <span class="text-surface-700-300 text-xs text-pretty"
            >{yarnName}</span
          >
        {/if}
      </p>
    </div>

    {#if !STASH_ON || !myStash.signedIn}
      <p class="text-pretty">
        Sign in to keep track of the yarn you have in My Stash and see it beside
        what your project needs.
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
          {onleave}
          stickyFooter={!pane}
        />
      {/key}
    {:else if myStash.known}
      <p class="text-pretty">This colorway isn't in My Stash yet.</p>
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
  {/if}
</div>

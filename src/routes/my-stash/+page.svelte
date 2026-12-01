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

<!-- My Library's Stash page: the yarn whose colorways are owned, one card per
yarn, or one yarn's screen (`?yarn=<brandId>-<yarnId>`). Accounts only. -->

<script lang="ts">
  import { browser } from '$app/env';
  import { PUBLIC_BASE_URL } from '$app/env/public';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { account } from '#lib/accounts/summary.svelte.js';
  import AppShell from '#lib/components/AppShell.svelte';
  import MyLibrary from '#lib/components/MyLibrary.svelte';
  import StashYarnList from '#lib/components/stash/StashYarnList.svelte';
  import StashYarnScreen from '#lib/components/stash/StashYarnScreen.svelte';
  import { CARD_BOX } from '#lib/constants/class-constants.js';
  import { parseStashRowHash, parseStashYarnKey } from '#lib/stash/yarn-key.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
  import { PackageIcon } from '@lucide/svelte';

  // The account's summary comes a moment after this device knows who's signed in
  const signedIn = $derived(
    __ACCOUNTS_ENABLED__ && (Boolean(account.summary?.id) || myStash.signedIn),
  );

  // One yarn's screen when the address names a yarn
  const yarnParam = $derived(page.url.searchParams.get('yarn'));
  const yarn = $derived(parseStashYarnKey(yarnParam));
  // The list scrolls to this yarn's card when the address's hash names one
  const rowTarget = $derived(
    !browser || yarn ? null : parseStashRowHash(page.url.hash),
  );

  // The catalog resolves the entries; the page waits for it
  let catalogReady = $state(false);
  let loadFailed = $state(false);
  $effect(() => {
    if (!browser || !signedIn || !myStash.signedIn) return;
    myStash.load().then(
      () => (catalogReady = true),
      (e) => {
        console.warn("Can't load My Stash", e);
        loadFailed = true;
      },
    );
  });

  // Arriving from another screen (not the first load): the yarn's screen
  // takes focus on its heading
  let arrived = $state(false);
  afterNavigate(({ type }) => {
    if (type !== 'enter') arrived = true;
  });

  // For screen readers: where Select mode or a yarn's screen left them
  let announcement = $state('');

  const name = $derived(
    yarn && catalogReady
      ? (() => {
          const info =
            myStash.yarn(yarn.brandId, yarn.yarnId) ??
            catalogYarnInfo(yarn.brandId, yarn.yarnId);
          return info ? `${info.brandName} · ${info.yarnName}` : '';
        })()
      : '',
  );
  const title = $derived(name ? `${name} · My Stash` : 'My Stash');
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content="The yarn colorways you own" />
  <meta name="robots" content="noindex" />

  <meta property="og:title" content="My Stash" />
  <meta property="og:description" content="The yarn colorways you own" />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/my-stash" />
  <meta property="og:type" content="website" />
</svelte:head>

<AppShell pageName="My Library">
  {#snippet main()}
    <MyLibrary current="stash">
      <!-- Always there, so what's put in it is read out -->
      <p class="sr-only" role="status" aria-live="polite">{announcement}</p>
      {#if browser}
        {#if !signedIn}
          <!-- Guests see the page, and what an account adds (the sign-in line is above) -->
          <div
            class={[CARD_BOX, 'flex flex-col items-start gap-3 p-4!']}
            data-testid="stash-guest"
          >
            <PackageIcon class="opacity-70" aria-hidden="true" />
            <p class="max-w-prose">
              My Stash is the yarn you own. Add a yarn, check off its colorways,
              and the Yarn Colorway Finder can show only what you have.
            </p>
          </div>
        {:else if loadFailed}
          <div class="bg-warning-500/20 card w-full p-4" role="alert">
            <p>Couldn't load My Stash</p>
            <p class="text-sm">
              The yarn catalog didn't load. Check your connection and reload the
              page.
            </p>
          </div>
        {:else if yarn}
          <StashYarnScreen
            brandId={yarn.brandId}
            yarnId={yarn.yarnId}
            {catalogReady}
            focusHeading={arrived}
            onfocused={() => (arrived = false)}
          />
        {:else}
          {#if yarnParam}
            <p class="text-surface-700-300 text-sm">
              That isn't a yarn address, so here is your list.
            </p>
          {/if}
          <StashYarnList
            {catalogReady}
            focusYarn={rowTarget}
            onannounce={(message) => (announcement = message)}
          />
        {/if}
      {/if}
    </MyLibrary>
  {/snippet}
</AppShell>

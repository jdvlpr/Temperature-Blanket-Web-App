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
  My Library's frame, around its Projects, Yarn Palettes or Stash page: where
  things are kept, whose name gallery pages show, Sign In, Projects | Yarn
  Palettes | Stash (with accounts on) with how many of each, and the Trash. Only what's saved here:
  starred gallery pages are in the Gallery, under its Starred toggle (old
  `?show=starred` links go there). Signed in, projects, palettes
  and the Trash sync to the account, and each project and palette can be
  published to the gallery as a snapshot, with the account's name or without.
-->
<script lang="ts" module>
  // Projects | Yarn Palettes | Stash switches pages, so these ask the server once per
  // account while the app is open, not on every switch: requests are shared
  // by everyone on the free plan. Changes still reload the gallery pages, and
  // the Trash dialog refreshes its own list.
  let galleryLoadedFor: string | null = null;
  let trashRefreshedFor: string | null = null;
</script>

<script lang="ts">
  import { browser } from '$app/env';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { backHereOnClick, signInHref } from '#lib/accounts/redirect.js';
  import { DISPLAY_NAME_HREF } from '#lib/accounts/display-name-link.js';
  import { account } from '#lib/accounts/summary.svelte.js';
  import { galleryPages } from '#lib/accounts/gallery-pages.svelte.js';
  import { firstLoad, firstLoadFor } from '#lib/sync/first-load.svelte.js';
  import { sync } from '#lib/sync/status.svelte.js';
  import CollectionNav from '#lib/components/CollectionNav.svelte';
  import Trash from '#lib/components/Trash.svelte';
  import { showsStarred, withStarred } from '#lib/state/library-scope.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { librarySection } from '#lib/storage/library-section.svelte.js';
  import { savedPalettes } from '#lib/storage/palettes.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { newFeatures } from '#lib/storage/new-features.svelte.js';
  import {
    ProjectStorage,
    savedProjects,
  } from '#lib/storage/projects.svelte.js';
  import {
    accountTrash,
    loadProjectTrash,
    refreshAccountTrash,
  } from '#lib/storage/account-trash.svelte.js';
  import { onMount, type Snippet } from 'svelte';
  import {
    PAGE,
    PAGE_TEXT,
    PAGE_WIDE,
    PANEL_LIST,
    PANEL_ROW,
  } from '#lib/constants/class-constants.js';
  import { TRASH_DAYS } from '#lib/storage/trash.js';
  import {
    ChevronRightIcon,
    ExternalLinkIcon,
    GlobeIcon,
    LoaderCircleIcon,
    LogInIcon,
    PencilIcon,
    Trash2Icon,
  } from '@lucide/svelte';

  let {
    current,
    currentTotal,
    children,
  }: {
    current: 'projects' | 'palettes' | 'stash';
    /** How many the list on this page has, once it knows */
    currentTotal?: number | null;
    children: Snippet;
  } = $props();

  // The sidebar's My Library link comes back to this side next time
  $effect(() => {
    librarySection.value = current;
  });

  let trashedProjectCount = $state(0);
  // Each page's Trash has only its own kind
  let trashCount = $derived(
    current === 'projects'
      ? trashedProjectCount
      : current === 'palettes'
        ? savedPalettes.deleted.length
        : 0,
  );

  const signedIn = $derived(
    __ACCOUNTS_ENABLED__ && Boolean(account.summary?.id),
  );

  // Links from when Starred was here: the Gallery has it now
  // My Stash has been seen: its "New" marks go
  $effect(() => {
    if (current === 'stash') newFeatures.markSeen('stash');
  });

  onMount(() => {
    if (!showsStarred(page.url)) return;
    const gallery =
      current === 'palettes'
        ? resolve('/gallery/palettes')
        : resolve('/gallery');
    goto(withStarred(gallery), { replaceState: true });
  });
  // The account's first sync in this browser: its list waits until all is
  // here, Projects' until every project's picture is drawn too (see
  // first-load.svelte.ts)
  const loading = $derived.by(() => {
    if (!__ACCOUNTS_ENABLED__ || !browser) return null;
    const phase = firstLoadFor(account.summary?.id);
    return phase === 'pictures' && current !== 'projects' ? null : phase;
  });
  const loadingWhat = $derived(
    current === 'projects'
      ? 'projects'
      : current === 'palettes'
        ? 'yarn palettes'
        : 'yarn stash',
  );

  // For screen readers, in a live region that's always there: each step of
  // the wait, then that the list is here
  let loadingNews = $state('');
  let wasLoading = false;
  $effect(() => {
    if (loading === 'downloading')
      loadingNews = `Getting your ${loadingWhat} from your account…`;
    else if (loading === 'pictures')
      loadingNews = 'Making pictures of your projects…';
    else if (wasLoading)
      loadingNews =
        current === 'stash'
          ? 'Your yarn stash is ready.'
          : `Your ${loadingWhat} are ready.`;
    wasLoading = Boolean(loading);
  });

  // Signed in with sync on: projects are kept in the account
  const synced = $derived(signedIn && sync.active);
  const showGallery = $derived(signedIn && galleryPages.shown);

  // Signed in: the account's gallery pages, shown on each project and
  // palette they came from (once for the page, not per row)
  $effect(() => {
    const id = account.summary?.id;
    // My Stash has no gallery pages to show, so it doesn't ask for them
    if (!signedIn || !id || current === 'stash') return;
    const load = !galleryPages.loaded || galleryLoadedFor !== id;
    galleryLoadedFor = id;
    return galleryPages.start({ load });
  });

  let ownerName = $derived(
    (galleryPages.name ?? account.summary?.name ?? '').trim(),
  );
  let anyWithName = $derived(galleryPages.pages.some((p) => p.showOwner));

  // How many of each, for Projects | Yarn Palettes: saved here
  let projectIds = $state<string[] | null>(null);
  let palettesLoaded = $state(false);
  const projectsCount = $derived(
    projectIds === null ? null : projectIds.length,
  );
  const palettesCount = $derived(
    palettesLoaded ? savedPalettes.items.length : null,
  );
  // My Stash's colorways (signed in; read from this device, no catalog needed)
  const stashCount = $derived(
    __ACCOUNTS_ENABLED__ && myStash.signedIn && myStash.ready
      ? myStash.count
      : null,
  );
  $effect(() => {
    if (__ACCOUNTS_ENABLED__ && browser && myStash.signedIn && !myStash.ready)
      void myStash.refresh().catch(() => {
        // No count until the next try
      });
  });

  // The account's Trash once (and again in the dialog), not on every change
  onMount(async () => {
    const id = account.summary?.id;
    if (signedIn && id && trashRefreshedFor !== id) {
      trashRefreshedFor = id;
      refreshAccountTrash();
    }
    await savedPalettes.refresh();
    palettesLoaded = true;
  });

  $effect(() => {
    // Again whenever saved projects change (here, in the Trash or by a sync),
    // and when someone signs in or out
    void savedProjects.version;
    void sync.version;
    void accountTrash.list;
    void account.summary?.id;
    if (!browser) return;
    loadProjectTrash().then((trash) => (trashedProjectCount = trash.length));
    ProjectStorage.getProjectsForDisplay().then((projects) => {
      projectIds = projects.map((project) => project.id);
      // So either page can tell which gallery pages have a project here
      galleryPages.projectIds = projectIds;
    });
  });
</script>

<main class={[PAGE, PAGE_WIDE, 'mt-2 mb-12 flex flex-col gap-6']}>
  <h1 class="h1 text-gradient mt-2">My Library</h1>

  <div class="-mt-2 flex flex-col gap-2">
    <p class={[PAGE_TEXT, 'text-surface-700-300 text-sm']}>
      {#if synced}
        Your projects, yarn palettes, and yarn stash are saved to your account
        and show up on every device where you're signed in.
      {:else}
        Your saved projects, yarn palettes, and yarn stash are stored in this
        browser, so they won't show up on other devices. If this browser's site
        data is cleared, they'll be lost.
      {/if}
    </p>
  </div>

  <!-- Signed out: an account keeps them safe, and on every device -->
  {#if browser && __ACCOUNTS_ENABLED__ && !signedIn}
    <div
      class={[
        PAGE_TEXT,
        'bg-surface-100-900 rounded-container flex w-full flex-wrap items-center gap-3 p-4',
      ]}
    >
      <p class="min-w-48 flex-1 text-sm">
        Sign in to keep your projects, yarn palettes, and yarn stash on all your
        devices.
      </p>

      <a
        href={signInHref(page.url)}
        onclick={backHereOnClick}
        class="btn preset-filled-primary-500"><LogInIcon />Sign In</a
      >
    </div>
  {/if}

  <div class="flex flex-col items-start gap-2">
    <CollectionNav
      label="My Library"
      {current}
      projectsHref={resolve('my-projects')}
      palettesHref={resolve('my-palettes')}
      stashHref={__ACCOUNTS_ENABLED__ ? resolve('my-stash') : undefined}
      projectsCount={loading === 'downloading'
        ? null
        : current === 'projects'
          ? (currentTotal ?? projectsCount)
          : projectsCount}
      palettesCount={loading === 'downloading'
        ? null
        : current === 'palettes'
          ? (currentTotal ?? palettesCount)
          : palettesCount}
      stashCount={loading === 'downloading'
        ? null
        : current === 'stash'
          ? (currentTotal ?? stashCount)
          : stashCount}
    />
  </div>

  <section class="flex flex-col gap-2" aria-labelledby="library-list">
    <h2 id="library-list" class="sr-only">
      {current === 'projects'
        ? 'Projects'
        : current === 'palettes'
          ? 'Yarn Palettes'
          : 'Stash'}
    </h2>
    {#if loading}
      <div class="flex flex-col items-center gap-3 py-16 text-center">
        <LoaderCircleIcon
          class="spinner text-primary-500 size-10 animate-spin"
          aria-hidden="true"
        />
        <!-- Read out by the live region below, without the count as it climbs -->
        <p class="font-bold">
          {#if loading === 'downloading'}
            Getting your {loadingWhat} from your account…
          {:else}
            Making pictures of your projects…
          {/if}
        </p>
        {#if loading === 'pictures' && firstLoad.total}
          <p class="text-surface-700-300 text-sm">
            {firstLoad.done} of {firstLoad.total}
          </p>
        {/if}
      </div>
    {:else}
      {@render children()}
    {/if}
    <p role="status" class="sr-only">{loadingNews}</p>
  </section>

  <!-- Out of the way, below the list, as rows like the Project menu's: whose
  name gallery pages show (it's changed in Profile settings), where those pages
  are listed, and deleted things, in a dialog. Trash only shows when there's
  something in it. -->
  {#if browser && current !== 'stash' && (showGallery || trashCount)}
    <ul class={[PANEL_LIST, 'w-full']}>
      {#if showGallery}
        {#if ownerName}
          {#if anyWithName && galleryPages.publicId}
            <li>
              <a
                href={resolve('/gallery/by/[ownerId]', {
                  ownerId: galleryPages.publicId,
                })}
                target="_blank"
                class={PANEL_ROW}
                data-testid="gallery-owner-page"
              >
                <GlobeIcon class="shrink-0 opacity-70" />
                <span class="flex flex-1 flex-col">
                  <span>Your Gallery</span>
                  <span class="text-xs opacity-70"
                    >Everything you've published with your name, for anyone to
                    see</span
                  >
                </span>
                <ExternalLinkIcon class="icon-sm shrink-0 opacity-50" />
              </a>
            </li>
          {/if}
          <li data-testid="gallery-name-status">
            <a href={DISPLAY_NAME_HREF} class={PANEL_ROW}>
              <PencilIcon class="shrink-0 opacity-70" />
              <span class="flex flex-1 flex-col">
                <span>Your Gallery Name</span>
                <span class="text-xs opacity-70"
                  >Pages you publish say “By {ownerName}” unless they're
                  Anonymous. Change it in Profile settings.</span
                >
              </span>
            </a>
          </li>
        {:else}
          <li data-testid="gallery-name-status">
            <a href={DISPLAY_NAME_HREF} class={PANEL_ROW}>
              <PencilIcon class="shrink-0 opacity-70" />
              <span class="flex flex-1 flex-col">
                <span>Add a Name for Gallery Pages</span>
                <span class="text-xs opacity-70"
                  >Get credit for what you publish, in Profile settings</span
                >
              </span>
            </a>
          </li>
        {/if}
      {/if}
      {#if trashCount}
        <li>
          <button
            type="button"
            class={PANEL_ROW}
            onclick={() =>
              dialog.trigger({
                type: 'component',
                component: {
                  ref: Trash,
                  props: {
                    kind: current === 'projects' ? 'project' : 'palette',
                  },
                },
                options: { size: 'large', title: 'Trash' },
              })}
          >
            <Trash2Icon class="shrink-0 opacity-70" />
            <span class="flex flex-1 flex-col">
              <span>Trash ({trashCount})</span>
              <span class="text-xs opacity-70"
                >Restore what you deleted. It's gone for good after {TRASH_DAYS}
                days.</span
              >
            </span>
            <ChevronRightIcon class="icon-sm shrink-0 opacity-50" />
          </button>
        </li>
      {/if}
    </ul>
  {/if}
</main>

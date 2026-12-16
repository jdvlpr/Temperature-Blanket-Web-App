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

<!-- Tells a signed-in person who hasn't used the iPhone and iPad app that it's
on the App Store; the server decides who ($lib/server/app-note). A note at the
top of every page until closed or followed, which the synced `appStoreNote`
preference remembers. The site's admins always see it, and closing it hides it
only until the next page load, so they can check it. Everyone also has the
sidebar's card (to /app) and, in Safari on an iPhone or iPad, Apple's banner.
It waits until signing in's own dialogs (welcome, "Add to your account?") have
been checked, and never shows in a page load that had those dialogs: it
comes on a later visit.
Mounted once, in the root layout. -->

<script lang="ts">
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { account } from '#lib/accounts/summary.svelte.js';
  import {
    appNote,
    askAppNote,
    closeAppNote,
    signInSetup,
  } from '#lib/accounts/app-note.svelte.js';
  import AppStoreBadge from '#lib/components/AppStoreBadge.svelte';
  import { BTN_SECONDARY } from '#lib/constants/class-constants.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { isThumbnailFrame } from '#lib/storage/thumbnails.js';
  import { motionDuration } from '#lib/utils/feedback.svelte.js';
  import { fly } from 'svelte/transition';

  const frame = browser && isThumbnailFrame();

  // An admin's close, for this page load only
  let closedHere = $state(false);

  $effect(() => {
    const userId = account.summary?.id;
    appNote.value = null;
    if (!browser || frame || !userId) return;
    let current = true;
    void askAppNote(userId).then((found) => {
      if (current) appNote.value = found;
    });
    return () => (current = false);
  });

  function close() {
    closeAppNote();
    closedHere = true;
  }

  let shown = $derived(
    !!appNote.value &&
      !closedHere &&
      signInSetup.checkedFor === account.summary?.id &&
      !signInSetup.shown &&
      // Admins always: a test account's close, left in this browser, is
      // taken up by the next account signed in here
      (appNote.value.admin || preferences.value.appStoreNote !== 'closed') &&
      !dialog.opened &&
      !page.url.pathname.startsWith('/auth/') &&
      !page.url.pathname.startsWith('/app'),
  );
</script>

{#if shown}
  <div
    class="pointer-events-none fixed inset-x-0 top-0 z-9998 flex justify-center p-2 sm:p-4"
  >
    <section
      class="preset-filled-surface-100-900 rounded-container pointer-events-auto flex w-full max-w-[640px] flex-col gap-3 p-4 shadow-lg"
      aria-labelledby="app-store-note-title"
      transition:fly={{ y: -40, duration: motionDuration(250) }}
    >
      <div class="flex items-start gap-3 text-left">
        <!-- The app's icon as on a home screen: its mark on a white tile -->
        <div
          class="flex size-12 shrink-0 items-center justify-center rounded-[22%] bg-white p-1 ring-1 ring-black/10"
        >
          <img
            src="/images/apple-icon-180.png"
            alt=""
            width="180"
            height="180"
            class="size-full"
          />
        </div>
        <div class="flex min-w-0 flex-col gap-1">
          <h2 id="app-store-note-title" class="text-base font-bold">
            Now on the App Store
          </h2>
          <p class="text-sm">
            The free Temperature Blanket app for iPhone and iPad keeps your
            projects, palettes and stash in sync with this website. <a
              href="/app"
              class="link"
              onclick={close}>More about the app</a
            > - Thomas
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button type="button" class={BTN_SECONDARY} onclick={close}
          >No Thanks</button
        >
        <AppStoreBadge onclick={close} />
      </div>
    </section>
  </div>
{/if}

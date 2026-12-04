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

<!-- Invites someone who uses the website on an iPhone to try the app's test
version (TestFlight); the server decides who ($lib/server/testflight-invite).
A note at the top of every page until closed or followed, which the synced
`testFlightInvite` preference remembers; the sidebar's card offers it after.
The site's admins always see it, and closing it hides it only until the next
page load, so they can check it. Mounted once, in the root layout, which asks
for the invite ($lib/accounts/testflight-invite). -->

<script lang="ts">
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { account } from '#lib/accounts/summary.svelte.js';
  import {
    askTestFlightInvite,
    closeTestFlightNote,
    testFlightInvite,
  } from '#lib/accounts/testflight-invite.svelte.js';
  import TestFlightInviteText from '#lib/components/TestFlightInviteText.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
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
    testFlightInvite.value = null;
    if (!browser || frame || !userId) return;
    let current = true;
    void askTestFlightInvite(userId).then((found) => {
      if (current) testFlightInvite.value = found;
    });
    return () => (current = false);
  });

  function close() {
    closeTestFlightNote();
    closedHere = true;
  }

  let invite = $derived(testFlightInvite.value);

  let shown = $derived(
    !!invite &&
      !closedHere &&
      preferences.value.testFlightInvite !== 'closed' &&
      !dialog.opened &&
      !page.url.pathname.startsWith('/auth/'),
  );
</script>

{#if shown && invite}
  <div
    class="pointer-events-none fixed inset-x-0 top-0 z-9998 flex justify-center p-2 sm:p-4"
  >
    <section
      class="preset-filled-surface-100-900 rounded-container pointer-events-auto flex w-full max-w-[640px] flex-col gap-3 p-4 shadow-lg"
      aria-labelledby="testflight-invite-title"
      transition:fly={{ y: -40, duration: motionDuration(250) }}
    >
      <TestFlightInviteText titleId="testflight-invite-title" />
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button type="button" class={BTN_SECONDARY} onclick={close}
          >No Thanks</button
        >
        <a
          class={BTN_PRIMARY}
          href={invite.url}
          target="_blank"
          rel="noopener noreferrer"
          onclick={close}
          >Try It<span class="sr-only">
            (opens TestFlight in a new tab)</span
          ></a
        >
      </div>
    </section>
  </div>
{/if}

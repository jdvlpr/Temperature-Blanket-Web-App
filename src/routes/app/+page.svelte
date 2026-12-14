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

<!-- The iPhone and iPad app: what it is, its App Store badge, and TestFlight
for trying new versions before they're released. Reached from the sidebar's
card and the App Store note (AppStoreNote.svelte) -->

<script lang="ts">
  import { PUBLIC_BASE_URL } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import AppStoreBadge from '#lib/components/AppStoreBadge.svelte';
  import { TESTFLIGHT_URL } from '#lib/constants/app-store.js';
  import {
    BTN_SECONDARY,
    PAGE,
    PAGE_TEXT,
  } from '#lib/constants/class-constants.js';
  import { ExternalLinkIcon } from '@lucide/svelte';

  const FEATURES = [
    'Weather history for almost anywhere, as a chart or a table',
    'Thousands of real yarn colorways, found by color, brand, weight or from a photo',
    '14 patterns to preview your project before you buy yarn',
    'Keep your place while you make it, with widgets and a Lock Screen view for today’s colors',
    'My Stash and Yarn Needed, to know what yarn you have and what you still need',
    'The Gallery and its globe, publishing, and posting to Ravelry',
  ];
</script>

<svelte:head>
  <title>iPhone & iPad App</title>
  <meta
    name="description"
    content="Temperature Blanket for iPhone and iPad: plan, preview and make temperature projects. Free on the App Store."
  />
  <meta property="og:title" content="Temperature Blanket for iPhone & iPad" />
  <meta
    property="og:description"
    content="Plan, preview and make temperature projects. Free on the App Store."
  />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/app" />
  <meta property="og:type" content="website" />
</svelte:head>

<AppShell pageName="iPhone & iPad App">
  {#snippet main()}
    <main class={[PAGE, PAGE_TEXT, 'flex flex-col gap-8 pb-8']}>
      <h2 class="h2 text-gradient mt-2 max-lg:hidden">iPhone & iPad App</h2>

      <section class="flex flex-col gap-4" aria-labelledby="app-title">
        <div class="flex items-center gap-4">
          <!-- The app's icon as on a home screen: its mark on a white tile -->
          <div
            class="flex size-20 shrink-0 items-center justify-center rounded-[22%] bg-white p-1.5 ring-1 ring-black/10"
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
            <h3 id="app-title" class="text-xl font-bold">
              Temperature Blanket
            </h3>
            <p class="text-surface-700-300 text-sm">
              Free for iPhone and iPad (iOS 26.4 or later)
            </p>
          </div>
        </div>
        <p>
          Plan, preview and make temperature projects on your iPhone and iPad.
          Sign in with the same account, and your projects, palettes, My Stash
          and settings stay in sync between the app and this website. An account
          is optional.
        </p>
        <AppStoreBadge />
      </section>

      <section class="flex flex-col gap-3" aria-labelledby="app-features">
        <h3 id="app-features" class="text-lg font-bold">In the App</h3>
        <ul class="list-disc space-y-1 pl-6">
          {#each FEATURES as feature (feature)}
            <li>{feature}</li>
          {/each}
        </ul>
      </section>

      <section
        class="rounded-container bg-surface-100-900 flex flex-col gap-3 p-4"
        aria-labelledby="app-beta"
      >
        <h3 id="app-beta" class="text-lg font-bold">Try New Versions Early</h3>
        <p>
          Want to help test what's coming next? Join the beta through
          TestFlight, Apple's app for trying apps before they're released.
        </p>
        <ul class="list-disc space-y-1 pl-6">
          <li>
            A beta version takes the place of the App Store version on that
            iPhone or iPad.
          </li>
          <li>Your account, projects and palettes stay: they sync as usual.</li>
          <li>
            Each beta version stops working after 90 days. To go back, install
            the app again from the App Store.
          </li>
          <li>
            To send feedback, take a screenshot in the app and choose Share Beta
            Feedback, or <a href="/contact" class="link">contact me</a>.
          </li>
        </ul>
        <a
          href={TESTFLIGHT_URL}
          target="_blank"
          rel="noopener noreferrer"
          class={[BTN_SECONDARY, 'preset-outlined-surface-500 w-fit']}
        >
          Join the Beta on TestFlight
          <ExternalLinkIcon class="icon-sm" />
          <span class="sr-only">(opens in a new tab)</span>
        </a>
      </section>
    </main>
  {/snippet}
</AppShell>

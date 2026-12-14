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
  import { PAGE, PAGE_TEXT } from '#lib/constants/class-constants.js';
  import {
    BellIcon,
    CircleCheckIcon,
    ExternalLinkIcon,
    SmartphoneIcon,
  } from '@lucide/svelte';

  // What only the app does; the rest it shares with this website
  const ONLY_IN_APP = [
    {
      Icon: SmartphoneIcon,
      title: 'Today’s colors on your Lock Screen',
      text: 'Widgets, and a Lock Screen and Dynamic Island view while you make a project.',
    },
    {
      Icon: BellIcon,
      title: 'A daily reminder',
      text: 'The next day’s colors and stitches, at a time you choose.',
    },
    {
      Icon: CircleCheckIcon,
      title: 'Mark a day made without opening the app',
      text: 'From the widget or the Lock Screen, or ask Siri “What’s next?”',
    },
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
          <div class="flex min-w-0 flex-col items-start gap-2">
            <div>
              <h3 id="app-title" class="text-xl font-bold">
                Temperature Blanket
              </h3>
              <p class="text-surface-700-300 text-sm">
                Free for iPhone and iPad
              </p>
            </div>
            <div class="flex flex-col gap-1">
              <AppStoreBadge />
              <p class="text-surface-700-300 text-xs">
                Needs iOS 26.4 or later
              </p>
            </div>
          </div>
        </div>
        <p>
          The app has most of what this website does: plan a project, choose
          yarn and preview it. Sign in with the same account and your projects,
          palettes and stash stay in sync.
        </p>
      </section>

      <section class="flex flex-col gap-4" aria-labelledby="only-in-app">
        <h3 id="only-in-app" class="text-lg font-bold">Only in the App</h3>
        <ul class="flex flex-col gap-4">
          {#each ONLY_IN_APP as { Icon, title, text } (title)}
            <li class="flex items-start gap-3">
              <Icon class="text-surface-600-400 mt-0.5 shrink-0" />
              <div>
                <p class="font-bold">{title}</p>
                <p>{text}</p>
              </div>
            </li>
          {/each}
        </ul>
      </section>

      <section
        class="border-surface-200-800 flex flex-col gap-1 border-t pt-6 text-sm"
        aria-labelledby="app-beta"
      >
        <h3 id="app-beta" class="font-bold">Try new versions early</h3>
        <p>
          <a
            href={TESTFLIGHT_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="link"
            >Join the beta on TestFlight<ExternalLinkIcon
              class="icon-sm relative -top-px ml-1 inline"
            /><span class="sr-only"> (opens in a new tab)</span></a
          >. A beta version replaces the App Store one, and your projects stay
          synced.
        </p>
      </section>
    </main>
  {/snippet}
</AppShell>

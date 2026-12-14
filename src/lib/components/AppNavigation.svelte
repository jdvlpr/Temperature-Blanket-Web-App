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

<script lang="ts">
  import {
    menuContentClass,
    menuItemClass,
    menuPositioning,
  } from '#lib/components/menu-styles.js';
  import { SMALL_LINK } from '#lib/constants/class-constants.js';
  import { VERSION_7_POST_HREF } from '#lib/constants/version-7-post.js';
  import { alignIconInk } from '#lib/state/attachments/align-icon-ink.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { project } from '#lib/state/project-state.svelte.js';
  import {
    gallerySection,
    librarySection,
  } from '#lib/storage/library-section.svelte.js';
  import { whatsNew } from '#lib/storage/whats-new.svelte.js';
  import { PUBLIC_GITHUB_LINK } from '$app/env/public';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { yarnBall } from '@lucide/lab';
  import {
    ChevronDownIcon,
    ExternalLinkIcon,
    HeartIcon,
    Icon,
    LayoutGridIcon,
    LibraryBigIcon,
    NotebookPenIcon,
    ThermometerSunIcon,
    TriangleAlertIcon,
  } from '@lucide/svelte';
  import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
  import { onMount } from 'svelte';
  import LegacyMigrationError from './modals/LegacyMigrationError.svelte';

  const pathname = $derived(page.url.pathname);
  const library = $derived(
    ['/my-projects', '/my-palettes', '/my-stash'].includes(pathname),
  );
  const gallery = $derived(
    ['/gallery', '/gallery/palettes'].includes(pathname),
  );
  const whatsNewPage = $derived(pathname.startsWith('/whats-new'));
  // Reading what's new counts as seeing it
  $effect(() => {
    if (pathname === '/whats-new' || pathname === VERSION_7_POST_HREF)
      whatsNew.markSeen();
  });
  const docs = $derived(pathname.startsWith('/documentation'));
  const create = $derived(['/', '/yarn'].includes(pathname));

  const LINK = 'btn hover:preset-tonal-surface w-fit';
  const CURRENT = 'preset-tonal-secondary';
  // Create asks which kind to make
  const MENUS = {
    create: {
      icon: NotebookPenIcon,
      label: 'Create',
      options: [
        {
          href: '/',
          label: 'Project',
          description: 'Plan a whole project from weather data',
          yarn: false,
        },
        {
          href: '/yarn',
          label: 'Palette',
          description: 'Just pick yarn colors',
          yarn: true,
        },
      ],
    },
  };
  const SMALL_CURRENT = 'text-secondary-700-300 opacity-100!';
  const SMALL_LIST = 'flex flex-col items-start px-3 text-sm';
  // Lines as far apart as the list's, labels kept whole
  const SMALL_ROW = 'flex flex-wrap gap-x-4 px-3 text-sm whitespace-nowrap';

  // After loading, so the server's page (which can't know) doesn't differ
  let mounted = $state(false);
  onMount(() => (mounted = true));
</script>

<!-- Asks which kind, rather than guessing from the last one -->
{#snippet navMenu(menu: (typeof MENUS)[keyof typeof MENUS], current: boolean)}
  <Menu
    positioning={menuPositioning('bottom-start')}
    onSelect={(details) => goto(details.value)}
  >
    <Menu.Trigger
      class={[LINK, current && CURRENT]}
      aria-current={current ? 'page' : undefined}
    >
      <menu.icon />
      {menu.label}
      <ChevronDownIcon class="icon-sm" aria-hidden="true" />
    </Menu.Trigger>
    <Portal>
      <Menu.Positioner>
        <Menu.Content class={menuContentClass}>
          {#each menu.options as option (option.href)}
            <Menu.Item value={option.href} class={menuItemClass}>
              {#if option.yarn}
                <Icon iconNode={yarnBall} class="shrink-0" aria-hidden="true" />
              {:else}
                <ThermometerSunIcon class="shrink-0" aria-hidden="true" />
              {/if}
              <div class="flex min-w-0 flex-col text-left">
                <span>{option.label}</span>
                <span class="text-surface-700-300 text-xs"
                  >{option.description}</span
                >
              </div>
            </Menu.Item>
          {/each}
        </Menu.Content>
      </Menu.Positioner>
    </Portal>
  </Menu>
{/snippet}

<!-- Icons line up by what's drawn, with the site logo's edge -->
<nav
  aria-label="Site"
  class="my-2 flex w-fit min-w-[278px] grow flex-col items-start justify-start gap-1 text-left lg:pr-2 lg:pl-3"
  data-sveltekit-preload-data="hover"
  {@attach alignIconInk}
>
  {#if project.status.temporaryProjectsBackup && project.status.temporaryProjectsBackup.length && project.status.temporaryUid}
    <!--Access backups for project storage migration error, added in version 5.35.0 -->
    <button
      class="btn preset-filled-error-500"
      onclick={() => {
        dialog.trigger({
          type: 'component',
          component: {
            ref: LegacyMigrationError,
            props: {
              uid: project.status.temporaryUid,
            },
          },
          options: {
            size: 'large',
          },
        });
      }}><TriangleAlertIcon /> Save Your Projects</button
    >
  {/if}

  {@render navMenu(MENUS.create, create)}
  <!-- Back to the side that was open last (after loading: a link's address
  isn't updated from the server's) -->
  <a
    href={!mounted
      ? resolve('/my-projects')
      : librarySection.value === 'palettes'
        ? resolve('/my-palettes')
        : librarySection.value === 'stash'
          ? resolve('/my-stash')
          : resolve('/my-projects')}
    class={[LINK, library && CURRENT]}
    aria-current={library ? 'page' : undefined}
  >
    <LibraryBigIcon />
    My Library
  </a>

  <a
    href={mounted && gallerySection.value === 'palettes'
      ? resolve('/gallery/palettes')
      : resolve('/gallery')}
    class={[LINK, gallery && CURRENT]}
    aria-current={gallery ? 'page' : undefined}
  >
    <LayoutGridIcon />
    Gallery
  </a>

  <a
    href="/yarn-colorway-finder"
    class={[LINK, pathname === '/yarn-colorway-finder' && CURRENT]}
    aria-current={pathname === '/yarn-colorway-finder' ? 'page' : undefined}
  >
    <Icon iconNode={yarnBall} />
    Yarn Colorways
  </a>

  <a
    href="/supporters"
    class={[LINK, pathname === '/supporters' && CURRENT, 'mt-4']}
    aria-current={pathname === '/supporters' ? 'page' : undefined}
  >
    <HeartIcon fill="#EE6E6C" color="#EE6E6C" />
    Supporters
  </a>

  <!-- Small links, kept to the bottom when the sidebar is taller than them:
  help as a list, then about the site as a row that wraps. The row takes the
  sidebar's width rather than setting it -->
  <div class="mt-auto flex flex-col gap-1 self-stretch">
    <!-- The iPhone and iPad app, for everyone: its page (/app) has the App
    Store badge and TestFlight for trying versions early -->
    <a
      href="/app"
      class={[
        'rounded-container bg-surface-100-900 hover:bg-surface-200-800 mb-3 flex items-center gap-3 p-3 text-left transition-colors',
        pathname === '/app' && 'ring-secondary-500 ring-2',
      ]}
      aria-current={pathname === '/app' ? 'page' : undefined}
    >
      <!-- The app's icon as on a home screen: its mark on a white tile -->
      <span
        class="flex size-9 shrink-0 items-center justify-center rounded-[22%] bg-white p-0.5 ring-1 ring-black/10"
      >
        <img
          src="/images/apple-icon-180.png"
          alt=""
          width="180"
          height="180"
          class="size-full"
        />
      </span>
      <span class="flex min-w-0 flex-col">
        <span class="font-medium">iPhone & iPad App</span>
        <span class="text-surface-700-300 text-xs">Free on the App Store</span>
      </span>
    </a>
    <div class={SMALL_LIST}>
      <a
        href="/documentation"
        class={['py-1', SMALL_LINK, docs && SMALL_CURRENT]}
        aria-current={pathname === '/documentation' ? 'page' : undefined}
        >Guides & Help</a
      >
      <a
        href="/whats-new"
        class={['py-1', SMALL_LINK, whatsNewPage && SMALL_CURRENT]}
        aria-current={pathname === '/whats-new' ? 'page' : undefined}
      >
        What's New
        <!-- A dot while there's news to see -->
        {#if mounted && whatsNew.show}
          <span
            class="bg-primary-500 inline-block size-2 rounded-full align-middle"
            aria-hidden="true"
          ></span><span class="sr-only">, new</span>
        {/if}
      </a>
      <a
        href="/contact"
        class={['py-1', SMALL_LINK, pathname === '/contact' && SMALL_CURRENT]}
        aria-current={pathname === '/contact' ? 'page' : undefined}>Contact</a
      >
      <a
        href="/preferences"
        class={[
          'py-1',
          SMALL_LINK,
          pathname === '/preferences' && SMALL_CURRENT,
        ]}
        aria-current={pathname === '/preferences' ? 'page' : undefined}
        >Preferences</a
      >
    </div>
    <div class={[SMALL_ROW, 'mt-5 w-0 min-w-full']}>
      <a href="/documentation/credits" class={['py-1', SMALL_LINK]}
        >Data Sources & Credits</a
      >
      <a
        href="/privacy"
        class={['py-1', SMALL_LINK, pathname === '/privacy' && SMALL_CURRENT]}
        aria-current={pathname === '/privacy' ? 'page' : undefined}>Privacy</a
      >
      <a
        href="/terms"
        class={['py-1', SMALL_LINK, pathname === '/terms' && SMALL_CURRENT]}
        aria-current={pathname === '/terms' ? 'page' : undefined}>Terms</a
      >
      <a
        href="/api/yarn-colorways"
        class={[
          'py-1',
          SMALL_LINK,
          pathname === '/api/yarn-colorways' && SMALL_CURRENT,
        ]}
        aria-current={pathname === '/api/yarn-colorways' ? 'page' : undefined}
        >API</a
      >
      {#if PUBLIC_GITHUB_LINK}
        <a
          href={PUBLIC_GITHUB_LINK}
          class={['inline-flex items-center gap-1 py-1', SMALL_LINK]}
          target="_blank"
          rel="noopener"
        >
          GitHub
          <ExternalLinkIcon class="icon-sm" aria-hidden="true" />
          <span class="sr-only">(opens in a new tab)</span>
        </a>
      {/if}
    </div>
  </div>
</nav>

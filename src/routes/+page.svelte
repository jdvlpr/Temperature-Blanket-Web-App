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
  import { browser } from '$app/env';
  import { beforeNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { signInHref } from '#lib/accounts/redirect.js';
  import { account } from '#lib/accounts/summary.svelte.js';
  import { PUBLIC_BASE_URL, PUBLIC_SITE_TITLE } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import { escapeHtml } from '#lib/utils/string-utils.js';
  import Gauges from '#lib/components/Gauges.svelte';
  import Locations from '#lib/components/Locations.svelte';
  import Navigation from '#lib/components/Navigation.svelte';
  import Previews from '#lib/components/Previews.svelte';
  import WeatherSearchOverlay from '#lib/components/WeatherSearchOverlay.svelte';
  import WeatherSection from '#lib/components/WeatherSection.svelte';
  import DonateButton from '#lib/components/buttons/DonateButton.svelte';
  import SectionNavigationButtons from '#lib/components/buttons/SectionNavigationButtons.svelte';
  import LegacyNotification from '#lib/components/modals/LegacyNotification.svelte';
  import UndoRedoButtons from '#lib/components/buttons/UndoRedoButtons.svelte';
  import ProjectMenuButton from '#lib/components/buttons/ProjectMenuButton.svelte';
  import ProjectTitle from '#lib/components/ProjectTitle.svelte';
  import SaveNote from '#lib/components/SaveNote.svelte';
  import { leftPage } from '#lib/sync/join-on-sign-in.js';
  import { addToAccountWithToast } from '#lib/utils/add-to-account-toast.js';
  import { locations } from '#lib/state/location-state.svelte.js';
  import { saveProject } from '#lib/utils/save-project.svelte.js';
  import {
    PAGE,
    PAGE_TEXT,
    PAGE_WIDE,
  } from '#lib/constants/class-constants.js';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import {
    dialog,
    isDesktop,
    pageSections,
    toast,
  } from '#lib/state/page-state.svelte.js';
  import { project } from '#lib/state/project-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import {
    addOpenProjectToAccount,
    autosave,
    changedElsewhereMessage,
    leavingOnPurpose,
    saveCopy,
    saveNow,
    unsavedWork,
  } from '#lib/storage/autosave.svelte.js';
  import { ProjectStorage } from '#lib/storage/projects.svelte.js';
  import { takeJustTrashed } from '#lib/storage/trash.js';
  import {
    startingPalette,
    takeStartingPalette,
  } from '#lib/state/starting-palette.js';
  import {
    loadFromHistory,
    updateHistory,
  } from '#lib/utils/history-utils.svelte.js';
  import { loadSavedProject } from '#lib/utils/open-saved-project.js';
  import { upToDate } from '#lib/utils/other-utils.js';
  import {
    FROM_GALLERY_PARAM,
    GALLERY_PARAM,
    parseFromGallery,
    parseGalleryRequest,
    type GalleryRequest,
  } from '#lib/utils/gallery-request.js';
  import AddToGallery from '#lib/components/modals/AddToGallery.svelte';
  import LinkHasSavedProject from '#lib/components/modals/LinkHasSavedProject.svelte';
  import { linkMatchesSaved } from '#lib/utils/link-matches-saved.js';
  import { newProjectId } from '#lib/utils/project-id-utils.js';
  import { setUnitsFromNavigator } from '#lib/utils/unit-utils.svelte.js';
  import { onMount, untrack } from 'svelte';

  // A new project saves itself at its first change. A quiet line at the top
  // says when it's saved only in this browser (with Sign in to sync, or Add
  // to Account), or that another account's project, here signed out, has
  // changes that can't save by themselves. Saved to the account: nothing
  // (the Project button shows how saving goes).
  const saveNote = $derived.by(() => {
    if (project.status.loading) return null;
    if (!weather.data.length || !locations.allValid) return null;
    if (autosave.on) return autosave.account ? null : 'browser';
    return autosave.stored && !project.status.saved ? 'not-saved' : null;
  });

  let debounceTimer: number;

  const debounce = (callback: TimerHandler, time: number) => {
    if (!browser) return;
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(callback, time);
  };

  async function loadProject() {
    // Check if the project needs to show a legacy notification
    // Use this to display warnings about backwards compatibility if the project is incompatible
    if (!upToDate(project.onLoaded.version, '0.98'))
      dialog.trigger({
        type: 'component',
        component: { ref: LegacyNotification, props: { v: 'v0.98' } },
      });

    await loadSavedProject(undefined, { fromGallery: fromGalleryParam() });
  }

  // Leaving for another page of the site: a change waiting to save saves now
  beforeNavigate(({ shallow, type, to }) => {
    if (shallow && type === 'goto') return;

    leftPage('project', to?.url);
    return void saveNow();
  });
  $effect(() => {
    if (autosave.state !== 'conflict') return;
    untrack(() =>
      toast.trigger({
        message: `${changedElsewhereMessage()} Duplicate them, or reload to get the latest version.`,
        category: 'warning',
        autohide: false,
        action: {
          label: 'Duplicate',
          response: async () => {
            await saveCopy();
            toast.trigger({
              message: 'Duplicated. You’re now working on the copy.',
              category: 'success',
            });
          },
        },
      }),
    );
  });

  $effect(() => {
    const hash = project.url.hash;
    const loading = project.status.loading;
    // Skip mid-restore: loadProjectFromURL changes project.url.hash across
    // several awaited steps, so this could otherwise debounce on an
    // intermediate (e.g. preview-less) hash and push it to history.
    if (hash && !loading) debounce(() => updateHistory(), 300);
  });

  // Opened from My Projects to add or update its gallery page (?gallery=):
  // the dialog shows once the project is loaded, and gets its weather if needed
  let galleryRequest = $state<GalleryRequest | null>(null);
  $effect(() => {
    const request = galleryRequest;
    if (!request || project.status.loading) return;
    untrack(() => {
      galleryRequest = null;
      dialog.trigger({
        type: 'component',
        component: { ref: AddToGallery, props: { request } },
        options: {
          title:
            request.action === 'replace'
              ? 'Edit Gallery Page'
              : 'Publish to Gallery',
          size: 'medium',
        },
      });
    });
  });

  // Once: reloading or sharing the address doesn't open it again
  function takeGalleryRequest() {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(GALLERY_PARAM)) return null;
    const request = parseGalleryRequest(url.searchParams.get(GALLERY_PARAM));
    url.searchParams.delete(GALLERY_PARAM);
    history.replaceState(history.state, '', url);
    return request;
  }

  // The gallery page this copy was opened from. Kept in the address, so
  // reloading loads its weather again; saving puts the project's own there.
  function fromGalleryParam() {
    return parseFromGallery(
      new URL(window.location.href).searchParams.get(FROM_GALLERY_PARAM),
    );
  }

  // A link to a project saved here that holds something else (a gallery
  // page's copy edited since, a shared link changed since): asks which to
  // open, then opens it afresh, before anything of either loads. Whether it
  // reloads.
  async function chooseSavedOrCopy() {
    const url = new URL(window.location.href);
    const saved = await ProjectStorage.getById(url.searchParams.get('project'));
    if (!saved || linkMatchesSaved(saved.href, url.href)) return false;
    const choice = await new Promise<'mine' | 'copy'>((resolve) => {
      dialog.trigger({
        type: 'component',
        component: {
          ref: LinkHasSavedProject,
          props: {
            name: saved.name || saved.title,
            fromGallery: fromGalleryParam() !== null,
            onchoose: (choice: 'mine' | 'copy') => {
              resolve(choice);
              dialog.close();
            },
          },
        },
        options: { title: 'You Have This Project' },
      });
      // Closed without choosing: the saved one, as before
      dialog.afterClose = () => resolve('mine');
    });
    let href = url;
    if (choice === 'mine') {
      // On this site, wherever it was saved from
      const mine = new URL(saved.href, url);
      href = new URL(`${mine.pathname}${mine.search}${mine.hash}`, url);
    } else href.searchParams.set('project', newProjectId());
    // A change of hash alone wouldn't load the page again
    history.replaceState(history.state, '', href);
    window.location.reload();
    return true;
  }

  // Started over after moving a project to the Trash: offer to put it back
  function showUndoTrash() {
    const trashed = takeJustTrashed();
    if (!trashed) return;
    toast.trigger({
      message: `Moved ${escapeHtml(trashed.label)} to the Trash`,
      category: 'success',
      action: {
        label: 'Undo',
        response: async () => {
          try {
            await ProjectStorage.restoreFromTrash(trashed.id);
            window.location.assign(trashed.href);
          } catch {
            toast.trigger({
              message: 'Unable to restore the project',
              category: 'error',
            });
          }
        },
      },
    });
  }

  onMount(async () => {
    const isProject = new URL(window.location.href).searchParams.has('project');

    if (isProject) {
      if (await chooseSavedOrCopy()) return;
      const request = takeGalleryRequest();
      // Load a project from the URL
      await loadProject();
      galleryRequest = request;
    } else {
      // Setup up a new project
      // Load the default units based on window.navigator
      setUnitsFromNavigator();
      showUndoTrash();
      // Started from a palette: it's used once there's weather
      await takeStartingPalette();
      if (startingPalette.colors)
        toast.trigger({
          message:
            'Choose a location and dates to start your project. Your palette goes on the Temperature gauge.',
          category: 'success',
        });
    }

    project.status.loading = false;
  });
</script>

<svelte:window
  onbeforeunload={(event) => {
    if (leavingOnPurpose() || !unsavedWork()) return;
    // A change still waiting: save it now, while the page asks
    void saveNow();
    event.preventDefault();
    event.returnValue = 'Unsaved Project';
  }}
/>

<svelte:head>
  <title
    >Weather History Visualization for Crochet and Knitting Projects | {PUBLIC_SITE_TITLE}</title
  >
  <meta
    name="description"
    content="Weather Data + Art! Visualize your city's historical climate data, create color gauges, and preview your pattern for your crochet or knitting temperature project. Save the information as PDF, CSV, or PNG files."
  />
  <meta
    property="og:title"
    content="Weather History Visualization for Crochet and Knitting Projects | {PUBLIC_SITE_TITLE}"
  />
  <meta
    property="og:description"
    content="Weather Data + Art! Visualize your city's historical climate data, create color gauges, and preview your pattern for your crochet or knitting temperature project. Save the information as PDF, CSV, or PNG files."
  />
  <meta property="og:url" content={PUBLIC_BASE_URL} />
  <meta property="og:type" content="website" />
  <meta
    property="og:image"
    content="{PUBLIC_BASE_URL}/images/temperature-blanket-og-image-5.0.0.jpg"
  />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
</svelte:head>

<AppShell pageName="">
  {#snippet stickyHeader()}
    <div class="flex min-w-0 flex-1 justify-between gap-2 sm:justify-end">
      {#if weather.data.length}
        <!-- The project's name and whether it's saved, in the space wider
        screens have spare -->
        {#if isDesktop.current}
          <div class="flex min-w-0 flex-1 items-center gap-0.5">
            <ProjectTitle />
          </div>
        {/if}
        <UndoRedoButtons
          canUndo={!project.history.isFirst && !project.history.isUpdating}
          canRedo={!project.history.isLast && !project.history.isUpdating}
          onUndo={() => loadFromHistory({ action: 'Undo' })}
          onRedo={() => loadFromHistory({ action: 'Redo' })}
        />
      {/if}
    </div>

    <ProjectMenuButton />
  {/snippet}

  {#snippet main()}
    <main class={[PAGE, PAGE_WIDE, 'pb-18']} id="main-page">
      {#if saveNote === 'not-saved'}
        <div class="py-1.5">
          <SaveNote
            message="Changes not saved"
            action="Save"
            actionLabel="Save Project"
            onaction={saveProject}
            focusAfter="[data-testid='project-button']"
            testid="unsaved-project-note"
          />
        </div>
      {:else if saveNote === 'browser'}
        <div class="py-1.5">
          {#if account.summary?.id}
            <SaveNote
              message="Saved in this browser"
              action="Add to Account"
              onaction={() => addToAccountWithToast(addOpenProjectToAccount)}
              focusAfter="[data-testid='project-button']"
              testid="browser-project-note"
            />
          {:else}
            <SaveNote
              message="Saved in this browser"
              action="Sign in to sync"
              href={signInHref(page.url)}
              testid="browser-project-note"
            />
          {/if}
        </div>
      {/if}
      <div
        id="page-section-location"
        class={[
          'scroll-mt-[76px]',
          pageSections.items[1].active === false && 'hidden',
        ]}
      >
        <!-- The planner's front door: one centered column; the other steps
        use the page's whole width, their content centered too -->
        <div class={[PAGE_TEXT, 'mx-auto']}>
          <div class="flex flex-col gap-2 py-4 text-center">
            <h1 class="h1 text-gradient mb-0">Weather Data + Art</h1>
            <p>
              Get historical weather data, choose yarn colors, and visualize
              your crochet or knitting project. <a
                href="/documentation/basics/what-is-a-temperature-blanket"
                class="link whitespace-pre-wrap"
                rel="noreferrer"
              >
                What's a Temperature Blanket?</a
              >
            </p>
          </div>

          <div
            class="md:bg-surface-50 dark:md:bg-surface-950 md:rounded-container md:card-border mb-2 md:p-4 md:shadow-lg"
          >
            <Locations />
          </div>

          {#if weather.data.length}
            <SectionNavigationButtons thisSectionIndex={1} />
          {/if}
        </div>
      </div>

      {#if weather.data.length}
        <div
          id="page-section-weather-data"
          class={[
            'w-full scroll-mt-[76px]',
            pageSections.items[2].active === false && 'hidden',
          ]}
        >
          <WeatherSection />
          {#if weather.data.length}
            <SectionNavigationButtons thisSectionIndex={2} />
          {/if}
        </div>

        <div
          id="page-section-gauges"
          class={[
            'w-full scroll-mt-[76px]',
            pageSections.items[3].active === false && 'hidden',
          ]}
        >
          <!-- Rebuilt when a gauge is added or removed, not on every edit:
          rebuilding the colors under a drop made iOS jump the page -->
          {#key gauges.allCreated.map((gauge) => gauge.id).join()}
            <Gauges />
          {/key}
          {#if weather.data.length}
            <SectionNavigationButtons thisSectionIndex={3} />
            <p class="my-4 text-center text-sm">
              Real yarn colors will look different than what's on the screen.
              Any trademarked yarn or colorway details are owned by their
              respective companies.
            </p>
          {/if}
        </div>

        <div
          id="page-section-preview"
          class={[
            'w-full scroll-mt-[76px]',
            pageSections.items[4].active === false && 'hidden',
          ]}
        >
          <div class={[PAGE_TEXT, 'mx-auto text-center']}>
            <p class="my-2">
              Is this web app worth a cup of coffee to you? Your support enables
              ongoing development, keeps the site ad-free, and helps make this
              service available to craftspeople all around the world. Thanks!
            </p>
            <DonateButton />
          </div>

          {#key weather.grouping}
            <Previews />
          {/key}

          <SectionNavigationButtons thisSectionIndex={4} />

          <p class="my-4 text-center text-sm">
            Real projects will look different than the preview. Patterns not
            provided.
          </p>
        </div>
      {/if}
    </main>
  {/snippet}

  {#snippet footer()}
    <Navigation />
  {/snippet}
</AppShell>

<WeatherSearchOverlay />

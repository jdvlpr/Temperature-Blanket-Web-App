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

<!-- Project, in the top bar: opens the Project menu. Once the project saves by
itself (and Save is gone), its icon shows the save state only when there's
something to see: a slow, dimmed spinner while a change waits to save; red for
a problem (a cloud for the account or a screen for this browser only), which
the menu explains. Saved is the usual state, so it's the plain menu icon (the
label still says where it's saved).
A new project saves itself at its first change, so the only thing a dot (in
the menu's Save Project color) still marks is another account's project, here
signed out, with changes that can't save by themselves. -->

<script lang="ts">
  import { openProjectMenu } from '#lib/state/page-state.svelte.js';
  import { locations } from '#lib/state/location-state.svelte.js';
  import { project } from '#lib/state/project-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { autosave } from '#lib/storage/autosave.svelte.js';
  import SaveStateIcon from '#lib/components/SaveStateIcon.svelte';

  const problem = $derived(
    autosave.state === 'error' || autosave.state === 'conflict',
  );
  const saved = $derived(autosave.state === 'saved');

  /** The save state, for the label */
  const status = $derived(
    !autosave.on
      ? null
      : problem
        ? 'Not saved'
        : saved
          ? autosave.account
            ? 'Saved to your account'
            : 'Saved in this browser'
          : 'Saving…',
  );

  // Changes to another account's project, here signed out, wait for the
  // menu's Save Project
  const unsaved = $derived(
    !autosave.on &&
      weather.data.length > 0 &&
      locations.allValid &&
      autosave.stored &&
      !project.status.saved,
  );

  const label = $derived(
    status
      ? `Project Options (${status})`
      : unsaved
        ? 'Project Options (Not saved)'
        : 'Project Options',
  );
</script>

<button
  aria-label={label}
  title={label}
  class="btn hover:preset-tonal-surface relative gap-1"
  onclick={() => openProjectMenu()}
  data-testid="project-button"
  data-save-status={status}
>
  <SaveStateIcon
    on={autosave.on}
    saveState={autosave.state}
    account={autosave.account}
  />
  <span>Project</span>
  {#if unsaved}
    <span
      class="bg-primary-500 absolute top-1 right-1 size-2 rounded-full"
      aria-hidden="true"
      data-testid="unsaved-dot"
    ></span>
  {/if}
</button>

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

<!-- A quiet line while a project or palette isn't saved, as in the iOS app:
"Not in My Projects · Save". It can't be hidden; saving is what removes it.
Save does what the Project or Palette menu's Save does. -->

<script lang="ts">
  import { LoaderCircleIcon } from '@lucide/svelte';

  let {
    message,
    saveLabel,
    onsave,
    testid,
  }: {
    /** What's not saved, e.g. "Not in My Projects" */
    message: string;
    /** The button's full name for screen readers, e.g. "Save to My Projects" */
    saveLabel: string;
    /** Saves it (or opens what saves it) */
    onsave: () => void | Promise<unknown>;
    testid: string;
  } = $props();

  let saving = $state(false);
  async function save() {
    saving = true;
    try {
      await onsave();
    } finally {
      saving = false;
    }
  }
</script>

<p
  class="flex flex-wrap items-center justify-center gap-x-1 text-sm"
  data-testid={testid}
>
  <span class="opacity-70">{message}</span>
  <span class="opacity-70" aria-hidden="true">·</span>
  <button
    type="button"
    class="hover:preset-tonal-surface rounded-base text-primary-700-300 inline-flex min-h-11 min-w-11 items-center justify-center gap-1 px-1 font-bold"
    aria-label={saveLabel}
    disabled={saving}
    onclick={save}
  >
    {#if saving}
      <LoaderCircleIcon class="icon-sm animate-spin" aria-hidden="true" />
    {/if}
    Save
  </button>
</p>

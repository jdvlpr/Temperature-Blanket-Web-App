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

<!-- A link to a project saved here that holds something else (Open a Copy of
a gallery page whose copy was edited since, a shared link changed since):
open the saved one, or a new copy of what the link holds. Closing it opens the
saved one. -->

<script lang="ts">
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import { CopyPlusIcon, FolderOpenIcon } from '@lucide/svelte';

  let {
    name,
    fromGallery,
    onchoose,
  }: {
    /** The saved project's name, or its title */
    name: string;
    /** Opened from a gallery page (Open a Copy) */
    fromGallery: boolean;
    onchoose: (choice: 'mine' | 'copy') => void;
  } = $props();
</script>

<div class="flex flex-col gap-4 px-4 pt-2 text-left">
  <p>
    <span class="font-bold">{name}</span> is already in My Library, with changes
    {fromGallery ? 'made since you copied it' : 'this link doesn’t have'}.
  </p>
  <p>
    Open yours, or a new copy of {fromGallery
      ? 'the gallery page'
      : 'what this link shows'}?
  </p>
  <DialogFooter>
    <button
      type="button"
      class={BTN_SECONDARY}
      data-testid="link-open-copy"
      onclick={() => onchoose('copy')}
    >
      <CopyPlusIcon />
      Open a New Copy
    </button>
    <button
      type="button"
      class={BTN_PRIMARY}
      data-testid="link-open-mine"
      onclick={() => onchoose('mine')}
    >
      <FolderOpenIcon />
      Open Mine
    </button>
  </DialogFooter>
</div>

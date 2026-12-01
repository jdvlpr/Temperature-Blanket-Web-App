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

<!-- Shown to a signed-out visitor who tries My Stash (Add to My Stash, Only My
Stash, Select): it needs an account. Sign In comes back to this page. -->

<script lang="ts">
  import { signInHref } from '#lib/accounts/redirect.js';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import { STASH_SIGN_IN_MESSAGE } from '#lib/stash/messages.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { LogInIcon } from '@lucide/svelte';

  // Read when it's pressed, as the Project Planner's hash changes as a project is edited
  function backHere(event: MouseEvent) {
    (event.currentTarget as HTMLAnchorElement).href = signInHref(
      window.location,
    );
  }
</script>

<div class="flex flex-col gap-4 px-4 pt-2 text-left">
  <p>{STASH_SIGN_IN_MESSAGE}</p>
  <DialogFooter>
    <button type="button" class={BTN_SECONDARY} onclick={() => dialog.close()}
      >Cancel</button
    >
    <!-- eslint-disable svelte/no-navigation-without-resolve -- the sign-in page, with a path on this site to return to -->
    <a
      class={BTN_PRIMARY}
      href="/auth/sign-in"
      onclick={backHere}
      data-sveltekit-reload
    >
      <LogInIcon aria-hidden="true" />
      Sign In
    </a>
    <!-- eslint-enable svelte/no-navigation-without-resolve -->
  </DialogFooter>
</div>

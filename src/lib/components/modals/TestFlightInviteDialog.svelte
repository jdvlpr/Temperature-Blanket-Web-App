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

<!-- The TestFlight invite, opened from the sidebar's Try the iPhone App card
($lib/accounts/testflight-invite) -->

<script lang="ts">
  import { closeTestFlightNote } from '#lib/accounts/testflight-invite.svelte.js';
  import TestFlightInviteText from '#lib/components/TestFlightInviteText.svelte';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
  import { dialog } from '#lib/state/page-state.svelte.js';

  interface Props {
    /** The TestFlight link */
    url: string;
  }

  let { url }: Props = $props();
</script>

<div class="flex flex-col gap-4 px-4 pt-2">
  <TestFlightInviteText />
  <DialogFooter>
    <button type="button" class={BTN_SECONDARY} onclick={() => dialog.close()}
      >Cancel</button
    >
    <a
      class={BTN_PRIMARY}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onclick={() => {
        closeTestFlightNote();
        dialog.close();
      }}>Try It<span class="sr-only"> (opens TestFlight in a new tab)</span></a
    >
  </DialogFooter>
</div>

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

<!-- @component
  Leaving a form with changes not saved: in the dialog's footer, in place of
  its buttons, "Discard your changes to …?" with Keep Editing (focused) and
  Discard Changes, as Edit Weather Data asks. Used by Yarn Needed's amount
  form (its side pane, or its page on narrow screens).
-->
<script lang="ts">
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import { BTN_SECONDARY } from '#lib/constants/class-constants.js';
  import type { Attachment } from 'svelte/attachments';

  interface Props {
    /** What the changes are to, e.g. "Raspberry's amount" */
    what: string;
    onkeep: () => void;
    ondiscard: () => void;
    class?: string;
  }

  let { what, onkeep, ondiscard, class: className }: Props = $props();

  const takeFocus: Attachment<HTMLButtonElement> = (button) => {
    button.focus();
  };
</script>

<DialogFooter class={className}>
  {#snippet above()}
    <p class="text-center text-sm text-pretty" role="alert">
      Discard your changes to {what}?
    </p>
  {/snippet}
  <button
    type="button"
    class={BTN_SECONDARY}
    onclick={onkeep}
    {@attach takeFocus}
  >
    Keep Editing
  </button>
  <button type="button" class="btn preset-filled-error-500" onclick={ondiscard}>
    Discard Changes
  </button>
</DialogFooter>

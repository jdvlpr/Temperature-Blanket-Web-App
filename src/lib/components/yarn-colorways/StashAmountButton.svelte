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
  A colorway's amount in My Stash on its card or row ("2 skeins", "150 g"), which
  is also the button that edits it (`onedit`); with no amount it reads "Add
  Amount". Without `onedit` (the card is itself a button, as in Select) it's
  only text, and nothing when there's no amount. Takes the card's text color,
  so it reads on a filled card too.
-->
<script lang="ts">
  import { PencilIcon } from '@lucide/svelte';

  interface Props {
    /** "2 skeins"; null: no amount entered */
    text: string | null;
    /** The colorway's name, for screen readers */
    label: string;
    onedit?: () => void;
  }

  let { text, label, onedit }: Props = $props();
</script>

{#if onedit}
  <button
    type="button"
    class="rounded-base -ml-1.5 inline-flex min-h-8 items-center gap-1 px-1.5 text-left text-xs font-semibold hover:bg-[color-mix(in_oklab,currentColor_12%,transparent)] focus-visible:outline-2 focus-visible:outline-current {text
      ? ''
      : 'opacity-75'}"
    onclick={onedit}
  >
    <span class="tabular-nums">{text ?? 'Add Amount'}</span>
    <PencilIcon class="icon-sm shrink-0" aria-hidden="true" />
    <span class="sr-only"
      >{text ? `, edit amount for ${label}` : ` for ${label}`}</span
    >
  </button>
{:else if text}
  <span class="text-xs font-semibold tabular-nums">{text}</span>
{/if}

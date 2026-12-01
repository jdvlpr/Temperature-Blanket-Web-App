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

<!-- @component
  The circle that leads a selectable colorway card or row: checked when it's
  selected. When the order picked matters (`number`), the pick's number sits on
  its corner, on a surface of its own so it reads on any yarn color. It's for
  the eyes: the card's checkbox says "picked 2" in its name.
-->
<script lang="ts">
  import { CircleCheckIcon, CircleIcon } from '@lucide/svelte';

  interface Props {
    selected: boolean;
    /** The pick's number, from 1 */
    number?: number;
    /** The card or row is filled with the colorway's color (so the check takes its text color) */
    filled?: boolean;
    class?: string;
  }

  let {
    selected,
    number,
    filled = false,
    class: className = '',
  }: Props = $props();
</script>

<span class="relative inline-flex shrink-0 {className}">
  {#if selected}
    <CircleCheckIcon
      class={filled ? '' : 'text-primary-700-300'}
      aria-hidden="true"
    />
  {:else}
    <CircleIcon aria-hidden="true" />
  {/if}
  {#if selected && number}
    <span
      class="bg-surface-950-50 text-surface-50-950 absolute -top-2 -right-2 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-bold tabular-nums"
      aria-hidden="true">{number}</span
    >
  {/if}
</span>

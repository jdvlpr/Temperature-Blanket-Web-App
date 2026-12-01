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
  A menu's Portal, drawn only while the menu is open. Use it in place of
  `<Portal>` inside every `<Menu>`: a dialog hides from screen readers
  whatever is outside it when it opens (`aria-hidden`), and a portal is
  outside it, so a menu drawn before then (one in a dialog, from the start)
  stays hidden. One drawn as it opens never is.
-->
<script lang="ts">
  import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
  import type { Snippet } from 'svelte';

  let { children: content }: { children: Snippet } = $props();
</script>

<Menu.Context>
  {#snippet children(menu)}
    {#if menu().open}
      <Portal>
        {@render content()}
      </Portal>
    {/if}
  {/snippet}
</Menu.Context>

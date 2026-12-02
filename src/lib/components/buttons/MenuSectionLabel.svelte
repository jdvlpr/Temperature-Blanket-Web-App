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
  A menu section's name, very small, set into the line above it (Sort,
  Display, Filter in a View menu; every menu's group headings). Goes first
  inside a `Menu.ItemGroup`, in place of a separator.
-->
<script lang="ts">
  import { Menu } from '@skeletonlabs/skeleton-svelte';

  let { text }: { text: string } = $props();
</script>

<Menu.ItemGroupLabel
  class="text-surface-700-300 flex items-center gap-2 px-2 pt-2 pb-1 text-[0.6875rem] leading-none font-semibold tracking-wider uppercase"
>
  <span>{text}</span>
  <span aria-hidden="true" class="bg-surface-300-700 h-px flex-1"></span>
</Menu.ItemGroupLabel>

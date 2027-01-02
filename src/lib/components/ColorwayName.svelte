<!-- Copyright (c) 2027, Thomas (https://github.com/jdvlpr)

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
  A colorway's name, its shade number lighter after it ("Violet 25", said as
  "Violet shade number 25"). Without a name, its hex code, or `fallback`.
-->
<script lang="ts">
  import type { Color } from '#lib/types/yarn-types.js';

  let {
    color,
    fallback = color.hex,
  }: { color: Pick<Color, 'name' | 'shade' | 'hex'>; fallback?: string } =
    $props();
</script>

{color.name || fallback}
{#if color.name && color.shade}
  <span class="font-normal opacity-75"
    ><span class="sr-only">shade number </span>{color.shade}</span
  >
{/if}

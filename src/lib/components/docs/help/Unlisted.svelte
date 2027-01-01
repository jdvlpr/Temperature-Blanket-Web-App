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
<!-- Help text, shown in a help dialog and on its Guides & Help page. Opened
for one colorway (its ⋮ menu, or the ? beside its "Unlisted"), it takes that colorway's source and starts with where its colors came
from and when it was found missing. -->

<script lang="ts">
  import { stringToDate } from '#lib/utils/date-utils.js';
  import type { TISO8601DateString } from '#lib/types/weather-types.js';

  let {
    site,
    accessed,
    href,
    added,
    missing,
  }: {
    /** The site the colors were read from, e.g. "svartafaret.se" */
    site?: string;
    /** The day they were read (YYYY-MM-DD) */
    accessed?: TISO8601DateString;
    /** The webpage, still working */
    href?: string;
    /** The day it was added (YYYY-MM-DD), if not read with the page's other colors */
    added?: TISO8601DateString;
    /** The day the colorway was found missing from it (YYYY-MM-DD) */
    missing?: TISO8601DateString;
  } = $props();

  const day = (date: TISO8601DateString) =>
    stringToDate(date).toLocaleDateString(undefined, {
      timeZone: 'UTC',
      dateStyle: 'medium',
    });
</script>

<div class="flex flex-col gap-2">
  {#if site}
    <p>
      {#if added}
        Color added on {day(added)}.
      {:else if accessed}
        Colors read from {site} on {day(accessed)}.
      {:else}
        Colors read from {site}.
      {/if}
      {#if missing}
        {#if href}
          On {day(missing)} this colorway was no longer on
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the yarn maker's own page -->
          <a {href} class="link" target="_blank" rel="noopener noreferrer"
            >the webpage</a
          >.
        {:else}
          On {day(missing)} this colorway was no longer on the webpage.
        {/if}
      {/if}
    </p>
  {/if}
  <p>
    The webpage still works, but this colorway isn't on it any more. It may be
    sold out, renamed, or no longer made.
  </p>
  <p>The color stays here, so projects that use it keep working.</p>
</div>

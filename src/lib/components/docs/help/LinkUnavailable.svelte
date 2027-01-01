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
for one colorway (its ⋮ menu, or the ? beside its "Link unavailable"), it
takes that colorway's source and starts with where its colors came from.
Yarn Sources opens in place in a dialog (Back returns to what was open), and
goes to Data Sources & Credits from the page. -->

<script lang="ts">
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { openYarnSources } from '#lib/utils/open-yarn-sources.js';
  import { stringToDate } from '#lib/utils/date-utils.js';
  import type { TISO8601DateString } from '#lib/types/weather-types.js';

  let {
    site,
    accessed,
    href,
    added,
  }: {
    /** The site the colors were read from, e.g. "cascadeyarns.com" */
    site?: string;
    /** The day they were read (YYYY-MM-DD) */
    accessed?: TISO8601DateString;
    /** The page they came from, gone now */
    href?: string;
    /** The day it was added (YYYY-MM-DD), if not read with the page's other colors */
    added?: TISO8601DateString;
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
      {#if href}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the yarn maker's own (old) page -->
        <a {href} class="link" target="_blank" rel="noopener noreferrer"
          >The webpage</a
        > is no longer available.
      {:else}
        The webpage is no longer available.
      {/if}
    </p>
  {/if}
  <p>
    The webpage these colors came from has moved or been taken down. One or more
    colorways may have been renamed, or the yarn may no longer be made.
  </p>
  <p>The colors stay here, so projects that use them keep working.</p>
  {#if !site}
    <p>
      Each yarn's source and the day its colors were found are in
      <a
        href="/documentation/credits#yarn-sources"
        class="link"
        onclick={(event) => {
          if (!dialog.opened || !event.currentTarget.closest('[role="dialog"]'))
            return;
          event.preventDefault();
          openYarnSources({ opener: event.currentTarget });
        }}>Yarn Sources</a
      >.
    </p>
  {/if}
</div>

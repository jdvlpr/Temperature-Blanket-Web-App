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
  Projects | Yarn Palettes (| Stash, in My Library with accounts on), between
  pages that list the same kind of things (My Library, the Gallery, an owner's
  gallery page). Two or three links, each
  to its own page, that look like a segmented control (`.segments`, main.css):
  the current one a raised piece on the track. Links, not a choice, so they
  open in a new tab and say they're pages. Equal widths, so the semibold
  current one moves nothing; the whole width on phones. A count, when given,
  follows each label, shortened on phones (15K).
  It sits in the page at the top on every screen size.
-->
<script lang="ts">
  import { yarnBall } from '@lucide/lab';
  import { Icon, PackageIcon, ThermometerSunIcon } from '@lucide/svelte';

  let {
    current,
    projectsHref,
    palettesHref,
    stashHref,
    projectsCount,
    palettesCount,
    stashCount,
    label,
  }: {
    current: 'projects' | 'palettes' | 'stash';
    projectsHref: string;
    palettesHref: string;
    /** Offers Stash as a third link (My Library) */
    stashHref?: string;
    projectsCount?: number | null;
    palettesCount?: number | null;
    stashCount?: number | null;
    /** Names the links for screen readers, e.g. "My Library" */
    label: string;
  } = $props();

  // 15,039 → 15K, 8,322 → 8.3K; under 1,000 as is
  const shortCount = new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  const items = $derived([
    {
      key: 'projects',
      href: projectsHref,
      text: 'Projects',
      count: projectsCount,
    },
    {
      key: 'palettes',
      href: palettesHref,
      text: 'Yarn Palettes',
      count: palettesCount,
    },
    ...(stashHref
      ? [{ key: 'stash', href: stashHref, text: 'Stash', count: stashCount }]
      : []),
  ]);
  const three = $derived(items.length === 3);
</script>

<nav aria-label={label}>
  <ul
    class={[
      'segments inline-grid max-sm:grid max-sm:w-full',
      three ? 'grid-cols-3' : 'grid-cols-2',
    ]}
  >
    {#each items as { key, href, text, count } (key)}
      {@const isCurrent = key === current}
      <!-- The smallest phones: a count in the thousands takes the icon's room -->
      {@const iconClass = three
        ? 'max-sm:hidden'
        : typeof count === 'number' && count >= 1000
          ? 'max-[22.5rem]:hidden'
          : ''}
      <li class="flex min-w-0">
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the page -->
        <a
          {href}
          data-sveltekit-preload-data="hover"
          aria-current={isCurrent ? 'page' : undefined}
          class={[
            'segment btn w-full gap-1',
            three && 'max-sm:px-1 max-sm:[--btn-size:var(--text-sm)]',
          ]}
        >
          {#if key === 'palettes'}
            <!-- The yarn ball, as in Create › Palette -->
            <Icon iconNode={yarnBall} aria-hidden="true" class={iconClass} />
          {:else if key === 'stash'}
            <PackageIcon aria-hidden="true" class={iconClass} />
          {:else}
            <ThermometerSunIcon aria-hidden="true" class={iconClass} />
          {/if}
          <span
            class={[
              'flex items-center gap-1',
              three && 'max-sm:flex-col max-sm:gap-0.5',
            ]}
          >
            <span>
              {#if key === 'palettes'}<span class="max-sm:hidden">Yarn</span>
                Palettes{:else}{text}{/if}
            </span>
            {#if typeof count === 'number'}
              <!-- Phones: short ("15K", "8.3K"), so a big count fits half the width -->
              <span
                class="bg-surface-950/10 dark:bg-surface-50/15 rounded-full px-1.5 text-xs tabular-nums"
                aria-hidden="true"
                ><span class="max-sm:hidden">{count.toLocaleString()}</span
                ><span class="sm:hidden">{shortCount.format(count)}</span></span
              >
              <span class="sr-only">({count.toLocaleString()})</span>
            {/if}
          </span>
        </a>
      </li>
    {/each}
  </ul>
</nav>

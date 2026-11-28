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
  Mine | Starred in a dialog (the Open picker, Get Colors' My Palettes):
  what's saved, or gallery pages starred to find again. A segmented control
  (one Tab stop, arrow keys between the two; its look is shared, main.css),
  centered, its two sides equal so the semibold chosen one moves nothing, the
  whole width on phones. Each side has a count when known. (My Library's pages
  have no Starred: the Gallery's Starred toggle has those.)
-->
<script lang="ts">
  import { StarIcon, UserRoundIcon } from '@lucide/svelte';
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte';

  let {
    starred,
    onselect,
    mineCount,
    starredCount,
    label,
  }: {
    /** Starred is showing */
    starred: boolean;
    /** Chooses a side */
    onselect: (starred: boolean) => void;
    mineCount?: number | null;
    starredCount?: number | null;
    /** Names the choice for screen readers, e.g. "Projects to show" */
    label: string;
  } = $props();

  const items = $derived([
    { value: 'mine', icon: UserRoundIcon, text: 'Mine', count: mineCount },
    {
      value: 'starred',
      icon: StarIcon,
      text: 'Starred',
      count: starredCount,
    },
  ]);
</script>

<SegmentedControl
  class="items-center px-2"
  value={starred ? 'starred' : 'mine'}
  onValueChange={(e) => {
    if (e.value === 'mine' || e.value === 'starred')
      onselect(e.value === 'starred');
  }}
>
  <SegmentedControl.Label class="sr-only">{label}</SegmentedControl.Label>
  <SegmentedControl.Control class="grid grid-cols-2 max-sm:w-full">
    <SegmentedControl.Indicator />
    {#each items as { value, icon: Icon, text, count } (value)}
      <SegmentedControl.Item {value} class="min-w-0">
        <SegmentedControl.ItemText class="flex items-center gap-1">
          <Icon class="shrink-0" aria-hidden="true" />
          <span>{text}</span>
          {#if typeof count === 'number'}
            <span
              class="bg-surface-950/10 dark:bg-surface-50/15 rounded-full px-1.5 text-xs tabular-nums"
              aria-hidden="true">{count}</span
            >
            <span class="sr-only">({count})</span>
          {/if}
        </SegmentedControl.ItemText>
        <SegmentedControl.ItemHiddenInput />
      </SegmentedControl.Item>
    {/each}
  </SegmentedControl.Control>
</SegmentedControl>

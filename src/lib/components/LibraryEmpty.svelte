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
  An empty My Library tab, the same for Projects, Yarn Palettes and Stash (and
  the iOS app's): its icon (CollectionNav's), a title and one sentence,
  centered. No button: each tab's toolbar has its own (New Project, New
  Palette, Add Yarn). `children` goes under the sentence, for a place with no
  toolbar (Get Colors' Stash side links to My Library).
-->
<script lang="ts">
  import { yarnBall } from '@lucide/lab';
  import { Icon, PackageIcon, ThermometerSunIcon } from '@lucide/svelte';
  import type { Snippet } from 'svelte';

  let {
    kind,
    testid,
    children,
  }: {
    kind: 'projects' | 'palettes' | 'stash';
    testid?: string;
    children?: Snippet;
  } = $props();

  // The iOS app's words
  const TEXT = {
    projects: {
      title: 'No Projects Yet',
      message:
        'Pick a place and dates, get its weather, choose colors and see your project.',
    },
    palettes: {
      title: 'No Palettes Yet',
      message:
        'Put together colors from real yarns, a photo or a color scheme, and save them to use in your projects.',
    },
    stash: {
      title: 'No Yarn in My Stash',
      message:
        'Save yarn colorways, track amounts, and see them in your projects and palettes.',
    },
  };
  const text = $derived(TEXT[kind]);
  const ICON = 'text-surface-600-400 size-10';
</script>

<div
  class="mx-auto my-10 flex max-w-prose flex-col items-center gap-2 px-4 text-center"
  data-testid={testid}
>
  {#if kind === 'projects'}
    <ThermometerSunIcon class={ICON} aria-hidden="true" />
  {:else if kind === 'palettes'}
    <Icon iconNode={yarnBall} class={ICON} aria-hidden="true" />
  {:else}
    <PackageIcon class={ICON} aria-hidden="true" />
  {/if}
  <h3 class="h4">{text.title}</h3>
  <p class="text-surface-700-300 text-pretty">{text.message}</p>
  {#if children}
    <div class="mt-2">{@render children()}</div>
  {/if}
</div>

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

<script lang="ts">
  import PreviewSelect from '#lib/components/previews/PreviewSelect.svelte';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import {
    previewHighlight,
    previews,
  } from '#lib/state/preview-state.svelte.js';
  import { project } from '#lib/state/project-state.svelte.js';
  import { progress } from '#lib/state/progress-state.svelte.js';
  import { progressStyle, UNMADE_FILTER } from '#lib/utils/progress-preview.js';
  import ProgressLine from './ProgressLine.svelte';
  import { downloadPreviewPNG } from '#lib/utils/preview-utils.svelte.js';
  import { exists } from '#lib/utils/other-utils.js';
  import { getProjectParametersFromURLHash } from '#lib/utils/project-utils.svelte.js';
  import { ImageIcon } from '@lucide/svelte';
  import type { MoreMenuItem } from './buttons/MoreMenu.svelte';
  import { historyChange } from '#lib/utils/feedback.svelte.js';
  import { onMount } from 'svelte';
  import SendToGalleryButton from './buttons/SendToGalleryButton.svelte';
  import YarnNeededSummary from './YarnNeededSummary.svelte';

  function initDefaultPreview() {
    if (previews.activeId) return;

    // If this is a saved/shared project whose URL hash names a preview,
    // don't default to Rows here — loadProjectFromURL's restore path will
    // load and activate the right one. Racing both loads could let whichever
    // dynamic import resolves last win, clobbering the real preview.
    const params = getProjectParametersFromURLHash(
      window.location.hash.substring(1),
    );
    const hasPreviewParam = previews.all.some((p) => exists(params[p.id]));
    if (project.onLoaded.isProject && hasPreviewParam) return;

    previews.load('rows');
  }

  onMount(() => {
    initDefaultPreview();
  });

  // The Share menu's first item
  const downloadImage: MoreMenuItem = {
    value: 'download-png',
    label: 'Download Image',
    detail: 'The preview, as a PNG',
    icon: ImageIcon,
    onselect: () => {
      const active = previews.active;
      if (!active?.width || !active?.height || !active?.svg) return;
      downloadPreviewPNG(active.width, active.height, active.svg);
    },
  };

  // While a gauge color is pointed at or focused, every part of the preview in
  // another color fades back, so the days knit in that yarn stand out
  let highlightStyle = $derived.by(() => {
    const hex = previewHighlight.hex;
    if (!hex || !/^#[0-9a-f]{3,8}$/i.test(hex)) return '';
    return `<style>#preview-svg-image :is(rect, path, polygon, polyline, circle, line):not([fill="${hex}" i]):not([stroke="${hex}" i]) { opacity: 0.15; }</style>`;
  });

  // My Progress: the days not made yet fade back in gray (a highlighted color wins)
  let progressDim = $derived(
    previewHighlight.hex ? '' : progressStyle(progress.unmade),
  );
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- built from a validated hex code -->
  {@html highlightStyle}
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- built from day indexes (numbers) -->
  {@html progressDim}
</svelte:head>

<div
  class={[
    'preset-tonal-surface card mt-4 p-2 md:p-4 md:shadow-lg',
    historyChange.preview && 'history-flash-card',
  ]}
>
  <PreviewSelect>
    {#snippet actions()}
      {#if gauges.activeGauge?.colors && previews.active?.settingsComponent}
        <div class="flex flex-wrap items-center gap-2">
          <!-- Progress: once set, a menu with Edit Progress… and Show my progress -->
          {#if progress.dates.length}
            <ProgressLine />
          {/if}

          <!-- Download Image first, then Copy Link and the gallery page -->
          <SendToGalleryButton isPrimary={true} before={[downloadImage]} />
        </div>
      {/if}
    {/snippet}
  </PreviewSelect>

  {#if progressDim}
    <!-- My Progress's gray, for progressDim's days not made yet -->
    <svg class="absolute size-0" aria-hidden="true" focusable="false">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- a constant -->
      <defs>{@html UNMADE_FILTER}</defs>
    </svg>
  {/if}

  {#if gauges.activeGauge?.colors && previews.active?.settingsComponent}
    {#key previews.active}
      <div class="flex w-full flex-wrap items-start justify-center gap-4">
        <previews.active.settingsComponent />
        <!-- The same for every design, after its own settings cards -->
        <YarnNeededSummary />
      </div>
    {/key}
  {/if}
</div>

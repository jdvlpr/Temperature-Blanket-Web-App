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
  Get Colors › My Library › Stash: My Stash as My Library shows it, to pick
  colors from. The yarn list first (each card says how many of its colorways
  are picked); a yarn opens in place, its colorways (ones no longer listed too)
  checked off in the order picked, and Back returns to its card. Picks are
  kept across yarns. Choose Colorways' footer shows and uses them.
-->
<script lang="ts">
  import StashYarnList from '#lib/components/stash/StashYarnList.svelte';
  import StashYarnScreen from '#lib/components/stash/StashYarnScreen.svelte';
  import type { ColorwaySelection } from '#lib/components/yarn-colorways/colorway-utils.js';
  import { ensureYarnData } from '#lib/data/yarns/colorways.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { loadStash } from '#lib/utils/stash-actions.js';
  import { onMount } from 'svelte';

  /** As many as a palette holds */
  const MOST = 40;

  let {
    selectedColors = $bindable(),
    onSelection,
  }: {
    /** The colorways picked, in order */
    selectedColors: Color[];
    onSelection?: (colors: Color[]) => void;
  } = $props();

  type YarnRef = { brandId: string; yarnId: string };

  let catalogReady = $state(false);
  /** The yarn open, or null for the list */
  let open = $state<YarnRef | null>(null);
  /** The yarn just left, whose card takes the focus */
  let backTo = $state<YarnRef | null>(null);
  let announcement = $state('');

  onMount(() => {
    void ensureYarnData().then(() => (catalogReady = true));
    void loadStash();
  });

  /** Tells colorways apart, as the finder does */
  const pickId = ({ hex, name, brandId, yarnId }: Color) =>
    `${hex}${name}${brandId}${yarnId}`;
  const ids = $derived(selectedColors.map(pickId));

  function toggle(colorway: Color) {
    const at = ids.indexOf(pickId(colorway));
    if (at >= 0) {
      selectedColors = selectedColors.filter((_, i) => i !== at);
    } else {
      if (selectedColors.length >= MOST) return;
      const {
        hex,
        name,
        brandId,
        yarnId,
        brandName,
        yarnName,
        variant_href,
        shade,
        multipleVersions,
      } = colorway;
      selectedColors = [
        ...selectedColors,
        {
          hex,
          name,
          brandId,
          yarnId,
          brandName,
          yarnName,
          variant_href,
          shade,
          multipleVersions,
        },
      ];
    }
    onSelection?.(selectedColors);
  }

  const pick: ColorwaySelection = {
    checkbox: true,
    isSelected: (colorway) => ids.includes(pickId(colorway)),
    pickNumber: (colorway) => {
      const at = ids.indexOf(pickId(colorway));
      return at < 0 ? undefined : at + 1;
    },
    ontoggle: toggle,
  };

  const pickedIn = ({ brandId, yarnId }: YarnRef) =>
    selectedColors.filter(
      (color) => color.brandId === brandId && color.yarnId === yarnId,
    ).length;
</script>

<p class="sr-only" aria-live="polite">{announcement}</p>
{#if open}
  <StashYarnScreen
    brandId={open.brandId}
    yarnId={open.yarnId}
    {catalogReady}
    focusHeading
    {pick}
    onback={() => {
      backTo = open;
      open = null;
    }}
  />
{:else}
  <StashYarnList
    {catalogReady}
    focusYarn={backTo}
    onannounce={(message) => (announcement = message)}
    onopen={({ brandId, yarnId }) => (open = { brandId, yarnId })}
    picked={pickedIn}
  />
{/if}

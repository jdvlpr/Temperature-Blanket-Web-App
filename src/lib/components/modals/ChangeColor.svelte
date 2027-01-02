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
  import ColorSearchField from '#lib/components/ColorSearchField.svelte';
  import PickColorFromImage from '#lib/components/modals/PickColorFromImage.svelte';
  import SaveAndCloseButtons from '#lib/components/modals/SaveAndCloseButtons.svelte';
  import YarnGridSelect from '#lib/components/modals/YarnGridSelect.svelte';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { tick } from 'svelte';

  interface Props {
    index?: number | null;
    hex: Color['hex'];
    name: Color['name'];
    brandId: Color['brandId'];
    yarnId: Color['yarnId'];
    brandName: Color['brandName'];
    yarnName: Color['yarnName'];
    variant_href: Color['variant_href'];
    shade?: Color['shade'];
    multipleVersions?: Color['multipleVersions'];
    onChangeColor: (color: Color & { index?: number }) => void;
  }

  let {
    index = null,
    hex,
    name,
    brandId,
    yarnId,
    brandName,
    yarnName,
    variant_href,
    shade,
    multipleVersions,
    onChangeColor,
  }: Props = $props();

  let container: HTMLElement | undefined = $state();

  /** The color the colorways are matched to. Choosing one of them doesn't
   * change it, so the list stays where it is while they're compared; typing
   * a color or picking one from a photo does. */
  // svelte-ignore state_referenced_locally
  let matchTarget = $state<string>(hex ?? '');

  // Copies, so that choosing a colorway doesn't change the filters
  // svelte-ignore state_referenced_locally
  const brandIdCopy = brandId;
  // svelte-ignore state_referenced_locally
  const yarnIdCopy = yarnId;

  /** Picking a color from a photo, shown in this dialog's place */
  let pickingFromPhoto = $state(false);

  let selectedColors = $derived([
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
  ]);

  /** Use a colorway, or (without one) a color of the user's own */
  function setColor(value: string, color?: Color) {
    name = color?.name;
    brandId = color?.brandId;
    yarnId = color?.yarnId;
    brandName = color?.brandName;
    yarnName = color?.yarnName;
    variant_href = color?.variant_href;
    shade = color?.shade;
    multipleVersions = color?.multipleVersions;
    hex = value;
  }

  async function closePhoto() {
    pickingFromPhoto = false;
    await tick();
    container
      ?.querySelector<HTMLElement>('[data-photo-button]')
      ?.focus({ preventScroll: true });
  }

  function _onOkay() {
    const color = {
      hex,
      name,
      brandId,
      yarnId,
      brandName,
      yarnName,
      variant_href,
      shade,
      multipleVersions,
    };
    if (index !== null) onChangeColor({ index, ...color });
    else onChangeColor(color);
  }
</script>

{#if pickingFromPhoto}
  <PickColorFromImage
    onPick={(picked: string) => {
      setColor(picked);
      matchTarget = picked;
    }}
    onBack={closePhoto}
  />
{/if}

<div class="p-4" bind:this={container} hidden={pickingFromPhoto}>
  <ColorSearchField
    label="Color"
    bind:hex={
      () => hex ?? '',
      (value: string) => {
        setColor(value);
        matchTarget = value;
      }
    }
    onphoto={() => (pickingFromPhoto = true)}
  />

  <YarnGridSelect
    limit={true}
    bind:selectedColors
    selectedBrandId={brandIdCopy}
    selectedYarnId={yarnIdCopy}
    matchHex={matchTarget}
    onfindsimilar={(colorway) => {
      // The search field is the chosen color: choose it, and match to it
      if (!colorway.hex) return;
      setColor(colorway.hex, colorway);
      matchTarget = colorway.hex;
    }}
    onClickScrollToTop={() => {
      container?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }}
    onSelection={(colors: Color[]) => {
      const color = colors[0];
      setColor(color.hex ?? '#ffffff', color);
    }}
    scrollToTopButtonBottom="4rem"
  />
</div>

{#if !pickingFromPhoto}
  <SaveAndCloseButtons onSave={_onOkay} onClose={dialog.close} disabled={!hex}>
    {#snippet above()}
      {#if !hex}
        <p class="card bg-warning-500/20 p-4">Please enter a valid color</p>
      {/if}
    {/snippet}
  </SaveAndCloseButtons>
{/if}

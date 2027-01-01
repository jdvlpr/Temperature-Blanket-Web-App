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
  A yarn colorway's "more" menu (⋮), in the iOS app's order and words. For a
  colorway being browsed: Add to / Remove from My Stash (signed out, this
  browser's own) and, under Remove, Add Amount… or Edit Amount… (with the
  amount) for one in My Stash, outside an open dialog, Find Similar Colors (`onfindsimilar`, in a list with a
  color search) and Start a Palette with It (`onstartpalette`), View at its site (or, when that page is gone, Link
  Unavailable: where its colors came from) and Suggest a Correction (the
  request form, in a new tab so an open dialog stays), then Copy Name and Copy Color
  Code, each showing what it copies. For a color in a palette (`oninsert` or
  `onremove` given): Add a Color Before / After first, then the site, the
  copies and My Stash, and Remove last. `stash={false}` leaves My Stash out
  (a checkbox card, where the check or the bar's Actions decide).
  On the page's surface the trigger is a plain icon button. On the yarn's
  color (a card or row filled with it), it's the same size, with a black or
  white icon, whichever stands out on that color, and a tint of that on
  hover. Either way it stays tinted while its menu is open, so a tap on a
  phone (which has no hover) shows it too.
-->
<script lang="ts">
  import MenuPortal from '#lib/components/buttons/MenuPortal.svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import {
    ContrastIcon,
    CopyIcon,
    CopyPlusIcon,
    EllipsisVerticalIcon,
    ExternalLinkIcon,
    Link2OffIcon,
    MessageCircleWarningIcon,
    SearchXIcon,
    PackageMinusIcon,
    PackagePlusIcon,
    PaletteIcon,
    ScaleIcon,
    Trash2Icon,
  } from '@lucide/svelte';
  import InsertColorIcon from '#lib/components/buttons/InsertColorIcon.svelte';
  import { Menu } from '@skeletonlabs/skeleton-svelte';
  import {
    menuContentClass,
    menuPositioning,
    menuItemClass,
  } from '#lib/components/menu-styles.js';
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from 'svelte/elements';
  import {
    STASH_ON,
    addToStash,
    isStashable,
    loadStash,
    removeFromStash,
    stashRef,
  } from '#lib/utils/stash-actions.js';
  import { correctionHref } from '#lib/forms/yarn-request.js';
  import { formatAmount } from '#lib/stash/amounts.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { openStashAmount } from '#lib/utils/open-stash-amount.js';
  import {
    openLinkUnavailable,
    openMultipleVersions,
    openUnlisted,
  } from '#lib/utils/open-link-unavailable.js';
  import {
    colorwayLink,
    copyColorwayText,
    iconColorOn,
  } from './colorway-utils';

  interface Props {
    colorway: Color;
    /** What the trigger sits on: the page's surface, or the colorway's color */
    on?: 'surface' | 'color';
    /** Offers Add a Color Before and After, for a new color next to this one */
    oninsert?: (where: 'before' | 'after') => void;
    /** How the palette's colors run, for the Add items' icons: side by side (a grid) or one under another */
    insertAxis?: 'row' | 'column';
    /** Offers Remove, e.g. "Remove Color 3" */
    onremove?: () => void;
    removeLabel?: string;
    /** Offers Add to / Remove from My Stash for a catalog colorway (default on) */
    stash?: boolean;
    /** Offers Find Similar Colors: the list's color search, set to this colorway's color */
    onfindsimilar?: () => void;
    /** Offers Start a Palette with It: a new palette of just this colorway */
    onstartpalette?: () => void;
  }

  let {
    colorway,
    on = 'surface',
    oninsert,
    insertAxis = 'column',
    onremove,
    removeLabel = 'Remove Color',
    stash = true,
    onfindsimilar,
    onstartpalette,
  }: Props = $props();
  let stashItem = $derived(STASH_ON && stash && isStashable(colorway));
  let owned = $derived(stashItem && myStash.has(stashRef(colorway)));
  // Its amount, under Remove: Add Amount… or Edit Amount… with what's there.
  // Not inside an open dialog (Change Color, Choose Colorways): the amount
  // dialog would replace it and lose what is in it.
  let entry = $derived(owned ? myStash.entryFor(stashRef(colorway)) : null);
  let amountText = $derived(entry ? formatAmount(entry) : null);
  let amountItem = $derived(!!entry && !dialog.opened);

  // Grid places colors side by side (rows of tiles), list stacks them
  let insertLayout = $derived<'grid' | 'list'>(
    insertAxis === 'row' ? 'grid' : 'list',
  );

  let link = $derived.by(() => {
    const link = colorwayLink(colorway);
    if (!link) return null;
    return {
      ...link,
      label: `View at ${link.site ?? "the Maker's Site"}`,
    };
  });

  let copies = $derived(
    [
      { value: 'copy-name', label: 'Copy Name', text: colorway.name },
      { value: 'copy-hex', label: 'Copy Color Code', text: colorway.hex },
    ].filter((copy): copy is typeof copy & { text: string } =>
      Boolean(copy.text),
    ),
  );

  // A color in a palette: Add Before / After first and Remove last
  let inPalette = $derived(Boolean(oninsert || onremove));
  // Corrections are for catalog colorways only
  let correctable = $derived(isStashable(colorway));
  let hasLink = $derived(Boolean(link || colorway.unavailable || correctable));

  // The menu's groups in order, with a line between each
  let groups = $derived.by(() => {
    const groups: (
      'stash' | 'similar' | 'link' | 'copy' | 'insert' | 'remove'
    )[] = [];
    if (inPalette) {
      if (oninsert) groups.push('insert');
      if (hasLink) groups.push('link');
      if (copies.length || stashItem) groups.push('copy');
      if (onremove) groups.push('remove');
    } else {
      if (stashItem) groups.push('stash');
      if (onfindsimilar || onstartpalette) groups.push('similar');
      if (hasLink) groups.push('link');
      if (copies.length) groups.push('copy');
    }
    return groups;
  });

  // For Back from Link Unavailable to return to (the menu item is gone by then)
  let trigger = $state<HTMLButtonElement>();
</script>

<Menu
  positioning={menuPositioning('bottom-end')}
  onOpenChange={(details) => {
    if (details.open && stashItem) loadStash();
  }}
  onSelect={(details) => {
    const copy = copies.find((c) => c.value === details.value);
    if (copy) copyColorwayText(copy.text);
    else if (details.value === 'stash')
      void (owned ? removeFromStash(colorway) : addToStash(colorway, {}));
    else if (details.value === 'stash-amount') {
      if (entry)
        openStashAmount(
          entry,
          [colorway.brandName, colorway.yarnName].filter(Boolean).join(' - '),
        );
    } else if (details.value === 'find-similar') onfindsimilar?.();
    else if (details.value === 'start-palette') onstartpalette?.();
    else if (details.value === 'insert-before') oninsert?.('before');
    else if (details.value === 'insert-after') oninsert?.('after');
    else if (details.value === 'remove') onremove?.();
    else if (details.value === 'link-unavailable')
      openLinkUnavailable(colorway, trigger);
    else if (details.value === 'unlisted') openUnlisted(colorway, trigger);
    else if (details.value === 'multiple-versions')
      openMultipleVersions(trigger);
  }}
>
  <Menu.Trigger
    class={on === 'color'
      ? 'btn-icon hover-on-color shrink-0 focus-visible:outline-2 focus-visible:outline-current active:bg-[color-mix(in_oklab,currentColor_18%,transparent)] data-[state=open]:bg-[color-mix(in_oklab,currentColor_18%,transparent)]'
      : 'btn-icon hover:preset-tonal-surface active:bg-surface-200-800 data-[state=open]:bg-surface-200-800 shrink-0'}
    style={on === 'color' ? `color:${iconColorOn(colorway.hex)}` : undefined}
    aria-label="More for {colorway.name || colorway.hex}"
    title="More"
  >
    {#snippet element(attributes)}
      <button {...attributes as HTMLButtonAttributes} bind:this={trigger}>
        <EllipsisVerticalIcon aria-hidden="true" />
      </button>
    {/snippet}
  </Menu.Trigger>
  <MenuPortal>
    <Menu.Positioner>
      <Menu.Content class={menuContentClass}>
        {#each groups as group, i (group)}
          <!-- My Stash, here or after the copies -->
          {#snippet stashEntry()}
            <Menu.Item value="stash" class={menuItemClass}>
              {#if owned}
                <PackageMinusIcon aria-hidden="true" />
                <span>Remove from My Stash</span>
              {:else}
                <PackagePlusIcon aria-hidden="true" />
                <span>Add to My Stash</span>
              {/if}
            </Menu.Item>
            {#if amountItem}
              <Menu.Item value="stash-amount" class={menuItemClass}>
                <ScaleIcon aria-hidden="true" />
                <span>{amountText ? 'Edit Amount…' : 'Add Amount…'}</span>
                {#if amountText}
                  <span
                    class="text-surface-700-300 ml-auto truncate pl-4 text-xs"
                    >{amountText}</span
                  >
                {/if}
              </Menu.Item>
            {/if}
          {/snippet}
          {#if i > 0}<Menu.Separator />{/if}
          {#if group === 'stash'}
            {@render stashEntry()}
          {:else if group === 'similar'}
            {#if onfindsimilar}
              <Menu.Item value="find-similar" class={menuItemClass}>
                <ContrastIcon aria-hidden="true" />
                <span>Find Similar Colors</span>
              </Menu.Item>
            {/if}
            {#if onstartpalette}
              <Menu.Item value="start-palette" class={menuItemClass}>
                <PaletteIcon aria-hidden="true" />
                <span>Start a Palette with It</span>
              </Menu.Item>
            {/if}
          {:else if group === 'link'}
            {#if link}
              <Menu.Item value="link" class={menuItemClass}>
                {#snippet element(attributes)}
                  <!-- eslint-disable svelte/no-navigation-without-resolve -- yarn shops' and makers' own pages -->
                  <!-- The item's menu behavior, typed for its default div -->
                  <a
                    {...attributes as HTMLAnchorAttributes}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLinkIcon class="icon-sm" aria-hidden="true" />
                    <span>{link.label}</span>
                    <span class="sr-only">(opens in a new tab)</span>
                  </a>
                  <!-- eslint-enable svelte/no-navigation-without-resolve -->
                {/snippet}
              </Menu.Item>
            {:else if colorway.unavailable}
              <!-- In its link's place: where its colors came from, and why the page is gone -->
              <Menu.Item value="link-unavailable" class={menuItemClass}>
                <Link2OffIcon aria-hidden="true" />
                <span>Link Unavailable…</span>
              </Menu.Item>
            {/if}
            {#if colorway.unlisted && !colorway.unavailable}
              <!-- After its (working) link: why it isn't on that page -->
              <Menu.Item value="unlisted" class={menuItemClass}>
                <SearchXIcon aria-hidden="true" />
                <span>Unlisted…</span>
              </Menu.Item>
            {/if}
            {#if colorway.multipleVersions}
              <Menu.Item value="multiple-versions" class={menuItemClass}>
                <CopyPlusIcon aria-hidden="true" />
                <span>Multiple Versions…</span>
              </Menu.Item>
            {/if}
            {#if correctable}
              <Menu.Item value="correction" class={menuItemClass}>
                {#snippet element(attributes)}
                  <!-- eslint-disable svelte/no-navigation-without-resolve -- the address is built by correctionHref -->
                  <a
                    {...attributes as HTMLAnchorAttributes}
                    href={correctionHref(colorway)}
                    target="_blank"
                  >
                    <MessageCircleWarningIcon aria-hidden="true" />
                    <span>Suggest a Correction</span>
                    <span class="sr-only">(opens in a new tab)</span>
                  </a>
                  <!-- eslint-enable svelte/no-navigation-without-resolve -->
                {/snippet}
              </Menu.Item>
            {/if}
          {:else if group === 'copy'}
            {#each copies as copy (copy.value)}
              <Menu.Item value={copy.value} class={menuItemClass}>
                <CopyIcon aria-hidden="true" />
                <span>{copy.label}</span>
                <span
                  class="text-surface-700-300 ml-auto truncate pl-4 text-xs {copy.value ===
                  'copy-hex'
                    ? 'font-mono'
                    : ''}">{copy.text}</span
                >
              </Menu.Item>
            {/each}
            {#if inPalette && stashItem}
              {@render stashEntry()}
            {/if}
          {:else if group === 'insert'}
            <Menu.Item value="insert-before" class={menuItemClass}>
              <InsertColorIcon
                where="before"
                layout={insertLayout}
                aria-hidden="true"
              />
              <span>Add a Color Before</span>
            </Menu.Item>
            <Menu.Item value="insert-after" class={menuItemClass}>
              <InsertColorIcon
                where="after"
                layout={insertLayout}
                aria-hidden="true"
              />
              <span>Add a Color After</span>
            </Menu.Item>
          {:else if group === 'remove'}
            <Menu.Item value="remove" class={menuItemClass}>
              <Trash2Icon aria-hidden="true" />
              <span>{removeLabel}</span>
            </Menu.Item>
          {/if}
        {/each}
      </Menu.Content>
    </Menu.Positioner>
  </MenuPortal>
</Menu>

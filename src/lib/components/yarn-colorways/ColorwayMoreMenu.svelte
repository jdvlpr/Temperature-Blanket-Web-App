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
  A yarn colorway's "more" menu (⋮): view it on the site it's listed on (or, when that page is
  gone, Link Unavailable: where its colors came from), then copy its name or hex
  code, each showing what it copies, then Where This Color Is From (Yarn
  Sources, searched for its yarn). On the page's surface it's a plain icon
  button. On the yarn's color (a card or row filled with it), it's the same
  size, with a black or white icon, whichever stands out on that color, and
  a tint of that on hover. Either way it stays tinted while its menu is open, so a tap on a
  phone (which has no hover) shows it too.
  With My Stash on (accounts), a catalog colorway's menu has Add to My Stash /
  Remove from My Stash (a guest is asked to sign in); `stash={false}` leaves it
  out (a checkbox card, where the check or the bar's Actions decide).
  With `oninsert`, it offers Add color before / after, and with `onremove`,
  it ends with Remove, for a color in a palette.
-->
<script lang="ts">
  import MenuPortal from '#lib/components/buttons/MenuPortal.svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import {
    CopyIcon,
    EllipsisVerticalIcon,
    ExternalLinkIcon,
    InfoIcon,
    Link2OffIcon,
    PackageMinusIcon,
    PackagePlusIcon,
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
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { openYarnSources } from '#lib/utils/open-yarn-sources.js';
  import { openLinkUnavailable } from '#lib/utils/open-link-unavailable.js';
  import { yarnSourcesSearch } from '#lib/utils/yarn-sources.js';
  import {
    colorwayLink,
    copyColorwayText,
    iconColorOn,
  } from './colorway-utils';

  interface Props {
    colorway: Color;
    /** What the trigger sits on: the page's surface, or the colorway's color */
    on?: 'surface' | 'color';
    /** Offers Add Color Before and After, for a new color next to this one */
    oninsert?: (where: 'before' | 'after') => void;
    /** How the palette's colors run, for the Add items' icons: side by side (a grid) or one under another */
    insertAxis?: 'row' | 'column';
    /** Offers Remove, e.g. "Remove color 3" */
    onremove?: () => void;
    removeLabel?: string;
    /** Offers Add to / Remove from My Stash for a catalog colorway (default on) */
    stash?: boolean;
  }

  let {
    colorway,
    on = 'surface',
    oninsert,
    insertAxis = 'column',
    onremove,
    removeLabel = 'Remove',
    stash = true,
  }: Props = $props();
  let stashItem = $derived(STASH_ON && stash && isStashable(colorway));
  let owned = $derived(stashItem && myStash.has(stashRef(colorway)));

  // Grid places colors side by side (rows of tiles), list stacks them
  let insertLayout = $derived<'grid' | 'list'>(
    insertAxis === 'row' ? 'grid' : 'list',
  );

  let link = $derived.by(() => {
    const link = colorwayLink(colorway);
    if (!link) return null;
    return {
      ...link,
      label: link.site ? `View on ${link.site}` : 'View this colorway',
    };
  });

  let copies = $derived(
    [
      { value: 'copy-name', label: 'Copy name', text: colorway.name },
      { value: 'copy-hex', label: 'Copy hex', text: colorway.hex },
    ].filter((copy): copy is typeof copy & { text: string } =>
      Boolean(copy.text),
    ),
  );

  // A yarn's colorway (not a color of one's own) has a source
  let sourceSearch = $derived(
    yarnSourcesSearch(colorway.brandName, colorway.yarnName),
  );

  // For Back from Yarn Sources to return to (the menu item is gone by then)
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
      void (owned ? removeFromStash(colorway) : addToStash(colorway));
    else if (details.value === 'insert-before') oninsert?.('before');
    else if (details.value === 'insert-after') oninsert?.('after');
    else if (details.value === 'remove') onremove?.();
    else if (details.value === 'yarn-sources')
      openYarnSources({ search: sourceSearch, opener: trigger });
    else if (details.value === 'link-unavailable')
      openLinkUnavailable(colorway, trigger);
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
          <Menu.Separator />
        {:else if colorway.unavailable}
          <!-- In its link's place: where its colors came from, and why the page is gone -->
          <Menu.Item value="link-unavailable" class={menuItemClass}>
            <Link2OffIcon aria-hidden="true" />
            <span>Link Unavailable…</span>
          </Menu.Item>
          <Menu.Separator />
        {/if}
        {#if stashItem}
          <Menu.Item value="stash" class={menuItemClass}>
            {#if owned}
              <PackageMinusIcon aria-hidden="true" />
              <span>Remove from My Stash</span>
            {:else}
              <PackagePlusIcon aria-hidden="true" />
              <span>Add to My Stash</span>
            {/if}
          </Menu.Item>
          <Menu.Separator />
        {/if}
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
        {#if sourceSearch}
          <Menu.Separator />
          <Menu.Item value="yarn-sources" class={menuItemClass}>
            <InfoIcon aria-hidden="true" />
            <span>Where This Color Is From…</span>
          </Menu.Item>
        {/if}
        {#if oninsert}
          <Menu.Separator />
          <Menu.Item value="insert-before" class={menuItemClass}>
            <InsertColorIcon
              where="before"
              layout={insertLayout}
              aria-hidden="true"
            />
            <span>Add color before</span>
          </Menu.Item>
          <Menu.Item value="insert-after" class={menuItemClass}>
            <InsertColorIcon
              where="after"
              layout={insertLayout}
              aria-hidden="true"
            />
            <span>Add color after</span>
          </Menu.Item>
        {/if}
        {#if onremove}
          {#if !oninsert}<Menu.Separator />{/if}
          <Menu.Item value="remove" class={menuItemClass}>
            <Trash2Icon aria-hidden="true" />
            <span>{removeLabel}</span>
          </Menu.Item>
        {/if}
      </Menu.Content>
    </Menu.Positioner>
  </MenuPortal>
</Menu>

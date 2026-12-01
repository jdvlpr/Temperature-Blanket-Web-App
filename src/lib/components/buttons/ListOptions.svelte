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

<script module lang="ts">
  /** A filter in the View menu: one that's on or off, or a few choices (in a
   * submenu, as Yarn Weight) */
  export type ListFilter =
    | {
        kind: 'toggle';
        label: string;
        checked: boolean;
        onchange: (checked: boolean) => void;
      }
    | {
        kind: 'choice';
        label: string;
        current: string;
        choices: readonly { value: string; label: string }[];
        onchoose: (value: string) => void;
      };
</script>

<!-- @component
  One View menu for a list, as the iPhone's pull-down menus: Grid | List on
  top, then the sorts (choosing the current one again reverses it, with an
  arrow beside it), Fill backgrounds and Space between, then the page's
  `filters` and Clear Filters. A menu, so it opens over the page and never
  moves the list; text searches stay on the page, since a menu can't hold a
  text field. `focus()` is for after a chip removes a filter.
-->
<script lang="ts" generics="T extends string">
  import MenuCheckbox from '#lib/components/buttons/MenuCheckbox.svelte';
  import MenuSubmenu from '#lib/components/buttons/MenuSubmenu.svelte';
  import { setSpaced, spaced } from '#lib/components/item-spacing.js';
  import {
    drillPositionerClass,
    provideMenuDrill,
  } from '#lib/components/menu-drill.svelte.js';
  import {
    menuContentClass,
    menuItemClass,
    menuPositioning,
    menuTriggerClass,
  } from '#lib/components/menu-styles.js';
  import { fillWithColor } from '#lib/components/yarn-colorways/fill-with-color.js';
  import type { PageLayout } from '#lib/types/page-types.js';
  import {
    ArrowDownIcon,
    ArrowUpIcon,
    CheckIcon,
    ChevronDownIcon,
    LayoutGridIcon,
    LayoutListIcon,
    ListFilterIcon,
  } from '@lucide/svelte';
  import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';

  let {
    label = 'View',
    sorts,
    sort,
    onsort,
    reversed = false,
    onreverse,
    canReverse = () => true,
    layout = $bindable('grid'),
    fillOption = false,
    filters = [],
    count = 0,
    onclear,
  }: {
    label?: string;
    /** Offers the sorts when given */
    sorts?: readonly { value: T; label: string }[];
    sort?: T;
    onsort?: (sort: T) => void;
    reversed?: boolean;
    /** Lets the current sort be chosen again to reverse it */
    onreverse?: (reversed: boolean) => void;
    /** Whether a sort can be reversed; all can by default */
    canReverse?: (sort: T) => boolean;
    layout: PageLayout;
    /** Offers Fill backgrounds and Space between */
    fillOption?: boolean;
    filters?: readonly ListFilter[];
    /** Filters on */
    count?: number;
    /** Turns every filter off */
    onclear?: () => void;
  } = $props();

  const drill = provideMenuDrill();
  let uid = $props.id();
  let holder = $state<HTMLElement>();

  const layouts = [
    { value: 'grid', label: 'Grid', icon: LayoutGridIcon },
    { value: 'list', label: 'List', icon: LayoutListIcon },
  ] as const;

  let isReversed = $derived(
    !!onreverse && !!sort && reversed && canReverse(sort),
  );
  let isSpaced = $derived(spaced(layout));

  export function focus() {
    holder?.querySelector('button')?.focus();
  }

  // As the app's segmented switchers (see main.css), on the menu's own
  // surface-100 / 900: the track a step lighter, the chosen piece white (700
  // dark) with its 1px edge
  const segmentClass = [
    'rounded-base flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 font-medium',
    'text-surface-800 dark:text-surface-200 data-highlighted:bg-surface-200-800',
    // The keyboard's place shows on the chosen piece too
    'data-highlighted:outline-primary-600-400 data-highlighted:outline-2 data-highlighted:outline-offset-1',
    'data-[state=checked]:text-surface-950 dark:data-[state=checked]:text-surface-50 data-[state=checked]:font-semibold',
    'data-[state=checked]:bg-white dark:data-[state=checked]:bg-surface-700',
    'data-[state=checked]:shadow-[0_0_0_1px_var(--color-surface-600),0_1px_3px_rgb(0_0_0/0.18)]',
    'dark:data-[state=checked]:shadow-[0_0_0_1px_var(--color-surface-300),0_1px_3px_rgb(0_0_0/0.5)]',
  ].join(' ');
</script>

<span bind:this={holder} class="contents">
  <Menu
    positioning={menuPositioning('bottom-start')}
    onOpenChange={({ open }) => {
      if (!open) drill.reset();
    }}
    onSelect={({ value }) => {
      if (value === 'clear-filters') onclear?.();
    }}
  >
    <Menu.Trigger class={menuTriggerClass}>
      <ListFilterIcon aria-hidden="true" />
      <span
        >{label}{#if count}<span aria-hidden="true"> · {count}</span><span
            class="sr-only"
            >, {count} {count === 1 ? 'filter' : 'filters'} on</span
          >{/if}</span
      >
      <ChevronDownIcon class="icon-sm" aria-hidden="true" />
    </Menu.Trigger>
    <Portal>
      <Menu.Positioner class={drillPositionerClass}>
        <Menu.Content class="{menuContentClass} pointer-events-auto min-w-64">
          {#if drill.showsMenu}
            <Menu.ItemGroup
              aria-label="Layout"
              class="bg-surface-50 dark:bg-surface-950 border-surface-200-800 rounded-base mb-1 flex gap-1 border p-1"
            >
              {#each layouts as choice (choice.value)}
                <Menu.OptionItem
                  type="radio"
                  value="layout-{choice.value}"
                  checked={layout === choice.value}
                  onCheckedChange={() => (layout = choice.value)}
                  closeOnSelect={false}
                  class={segmentClass}
                >
                  <choice.icon class="shrink-0" aria-hidden="true" />
                  <span>{choice.label}</span>
                </Menu.OptionItem>
              {/each}
            </Menu.ItemGroup>
          {/if}

          {#if sorts?.length && sort && onsort && drill.showsMenu}
            <Menu.Separator />
            <Menu.ItemGroup aria-label="Sort">
              <span id="{uid}-reverse" class="sr-only"
                >Choose again to reverse</span
              >
              {#each sorts as option (option.value)}
                {@const current = option.value === sort}
                {@const reversible = !!onreverse && canReverse(option.value)}
                <!-- The current one again reverses it, as on the iPhone -->
                <Menu.OptionItem
                  type="radio"
                  value="sort-{option.value}"
                  checked={current}
                  onCheckedChange={() => {
                    if (current && reversible) onreverse?.(!isReversed);
                    else onsort(option.value);
                  }}
                  class={menuItemClass}
                  aria-describedby={current && reversible
                    ? `${uid}-reverse`
                    : undefined}
                  aria-label={current && isReversed
                    ? `${option.label}, reversed`
                    : undefined}
                  title={current && reversible
                    ? 'Choose again to reverse'
                    : undefined}
                >
                  <CheckIcon
                    class="shrink-0 {current ? '' : 'invisible'}"
                    aria-hidden="true"
                  />
                  <span class="min-w-0 flex-1">{option.label}</span>
                  {#if current && reversible}
                    {#if isReversed}
                      <ArrowUpIcon
                        class="icon-sm shrink-0"
                        aria-hidden="true"
                      />
                    {:else}
                      <ArrowDownIcon
                        class="icon-sm shrink-0"
                        aria-hidden="true"
                      />
                    {/if}
                  {/if}
                </Menu.OptionItem>
              {/each}
            </Menu.ItemGroup>
          {/if}

          {#if fillOption && drill.showsMenu}
            <Menu.Separator />
            <!-- Stay open, so the check shows it took -->
            <Menu.OptionItem
              type="checkbox"
              value="fill"
              checked={fillWithColor.on}
              closeOnSelect={false}
              onCheckedChange={(checked) => (fillWithColor.on = checked)}
              class={menuItemClass}
            >
              <span class="min-w-0 flex-1">Fill backgrounds</span>
              <MenuCheckbox checked={fillWithColor.on} />
            </Menu.OptionItem>
            <!-- For the layout shown: a grid and a list each keep their own -->
            <Menu.OptionItem
              type="checkbox"
              value="spaced"
              checked={isSpaced}
              closeOnSelect={false}
              onCheckedChange={(checked) => setSpaced(layout, checked)}
              class={menuItemClass}
            >
              <span class="min-w-0 flex-1">Space between</span>
              <MenuCheckbox checked={isSpaced} />
            </Menu.OptionItem>
          {/if}

          {#if filters.length}
            {#if drill.showsMenu}
              <Menu.Separator />
            {/if}
            <Menu.ItemGroup aria-label="Filters">
              {#each filters as filter (filter.label)}
                {#if filter.kind === 'choice'}
                  <MenuSubmenu
                    label={filter.label}
                    current={filter.choices.find(
                      (choice) => choice.value === filter.current,
                    )?.label ?? ''}
                  >
                    {#each filter.choices as choice (choice.value)}
                      {@const checked = choice.value === filter.current}
                      <Menu.OptionItem
                        type="radio"
                        value="{filter.label}-{choice.value}"
                        {checked}
                        onCheckedChange={() => filter.onchoose(choice.value)}
                        class={menuItemClass}
                      >
                        <span class="min-w-0 flex-1">{choice.label}</span>
                        <CheckIcon
                          class="shrink-0 {checked ? '' : 'invisible'}"
                          aria-hidden="true"
                        />
                      </Menu.OptionItem>
                    {/each}
                  </MenuSubmenu>
                {:else if drill.showsMenu}
                  <Menu.OptionItem
                    type="checkbox"
                    value={filter.label}
                    checked={filter.checked}
                    closeOnSelect={false}
                    onCheckedChange={(checked) => filter.onchange(checked)}
                    class={menuItemClass}
                  >
                    <span class="min-w-0 flex-1">{filter.label}</span>
                    <MenuCheckbox checked={filter.checked} />
                  </Menu.OptionItem>
                {/if}
              {/each}
            </Menu.ItemGroup>
            {#if count && onclear && drill.showsMenu}
              <Menu.Item value="clear-filters" class={menuItemClass}>
                <span class="min-w-0 flex-1">Clear Filters</span>
              </Menu.Item>
            {/if}
          {/if}
        </Menu.Content>
      </Menu.Positioner>
    </Portal>
  </Menu>
</span>

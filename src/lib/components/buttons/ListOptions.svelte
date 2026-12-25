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
  import type { CheckIcon as LucideIcon } from '@lucide/svelte';

  /** A filter in the View menu: one that's on or off, or a few choices (in a
   * submenu, as Yarn Weight) */
  export type ListFilter =
    | {
        kind: 'toggle';
        label: string;
        /** Before the label, as every Display and Filter row has */
        icon?: typeof LucideIcon;
        checked: boolean;
        onchange: (checked: boolean) => void;
      }
    | {
        kind: 'choice';
        label: string;
        icon?: typeof LucideIcon;
        current: string;
        choices: readonly { value: string; label: string }[];
        onchoose: (value: string) => void;
      };
</script>

<!-- @component
  One View menu for a list, as the iPhone's pull-down menus, in three
  sections named in their divider lines (MenuSectionLabel): Sort (choosing
  the current one again reverses it, with an arrow beside it; `submenu` gives
  one sort its own choices, e.g. Popular's period), Display (Show as list
  when `layout` is bound, Fill backgrounds, Space between, then the page's
  own rows, `children`), then Filter: the page's `filters` and Clear Filters.
  A menu, so it opens over the page and never moves the list; text searches
  and the yarn picker stay on the page, since a menu can't hold a text field.
  `focus()` is for after a chip removes a filter.
-->
<script lang="ts" generics="T extends string">
  import MenuPortal from '#lib/components/buttons/MenuPortal.svelte';
  import MenuCheckbox from '#lib/components/buttons/MenuCheckbox.svelte';
  import MenuSectionLabel from '#lib/components/buttons/MenuSectionLabel.svelte';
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
    LayoutListIcon,
    ListFilterIcon,
    PaintBucketIcon,
    SeparatorHorizontalIcon,
    SeparatorVerticalIcon,
  } from '@lucide/svelte';
  import { Menu } from '@skeletonlabs/skeleton-svelte';
  import type { Snippet } from 'svelte';

  let {
    label = 'View',
    sorts,
    sort,
    onsort,
    reversed = false,
    onreverse,
    canReverse = () => true,
    submenu,
    layout = $bindable(),
    fillOption = false,
    filters = [],
    count = 0,
    onclear,
    disabled = false,
    onselect,
    children,
  }: {
    label?: string;
    /** Offers the sorts when given */
    /** Each sort (any `details` aren't shown: the names say enough) */
    sorts?: readonly { value: T; label: string; details?: string }[];
    sort?: T;
    onsort?: (sort: T) => void;
    reversed?: boolean;
    /** Lets the current sort be chosen again to reverse it */
    onreverse?: (reversed: boolean) => void;
    /** Whether a sort can be reversed; all can by default */
    canReverse?: (sort: T) => boolean;
    /** One sort's own choices, in a submenu on its row; choosing one also
     * chooses that sort */
    submenu?: {
      option: T;
      current: string;
      choices: readonly { value: string; label: string }[];
      onchoose: (value: string) => void;
    };
    /** Offers Show as list when bound */
    layout?: PageLayout;
    /** Offers Fill backgrounds and Space between */
    fillOption?: boolean;
    filters?: readonly ListFilter[];
    /** Filters on */
    count?: number;
    /** Turns every filter off */
    onclear?: () => void;
    disabled?: boolean;
    /** The page's own Display rows, after the built-in ones */
    children?: Snippet;
    /** A page's own row (a `Menu.Item` in `children`) chosen, by its value */
    onselect?: (value: string) => void;
  } = $props();

  const drill = provideMenuDrill();
  let uid = $props.id();
  let holder = $state<HTMLElement>();
  let isReversed = $derived(
    !!onreverse && !!sort && reversed && canReverse(sort),
  );
  let isSpaced = $derived(spaced(layout ?? 'grid'));
  let hasDisplay = $derived(layout !== undefined || fillOption || !!children);
  // A menu of one section needs no name for it: the button says View
  let hasSort = $derived(!!(sorts?.length && sort && onsort));
  let labelSections = $derived(
    [hasSort, hasDisplay, filters.length > 0].filter(Boolean).length > 1,
  );
  let submenuLabel = $derived(
    submenu?.choices.find((choice) => choice.value === submenu.current)
      ?.label ?? '',
  );

  export function focus() {
    holder?.querySelector('button')?.focus();
  }
</script>

<span bind:this={holder} class="contents">
  <Menu
    positioning={menuPositioning('bottom-start')}
    onOpenChange={({ open }) => {
      if (!open) drill.reset();
    }}
    onSelect={({ value }) => {
      if (value === 'clear-filters') onclear?.();
      else onselect?.(value);
    }}
  >
    <Menu.Trigger class={menuTriggerClass} {disabled}>
      <ListFilterIcon aria-hidden="true" />
      <span
        >{label}{#if count}<span aria-hidden="true"> · {count}</span><span
            class="sr-only"
            >, {count} {count === 1 ? 'filter' : 'filters'} on</span
          >{/if}</span
      >
      <ChevronDownIcon class="icon-sm" aria-hidden="true" />
    </Menu.Trigger>
    <MenuPortal>
      <Menu.Positioner class={drillPositionerClass}>
        <Menu.Content class="{menuContentClass} pointer-events-auto min-w-64">
          {#if sorts?.length && sort && onsort}
            <Menu.ItemGroup>
              {#if drill.showsMenu && labelSections}
                <MenuSectionLabel text="Sort" />
              {/if}
              <span id="{uid}-reverse" class="sr-only"
                >Choose again to reverse</span
              >
              {#each sorts as option (option.value)}
                {const current = $derived(option.value === sort)}
                {const reversible = $derived(
                  !!onreverse && canReverse(option.value),
                )}
                {#if submenu?.option === option.value}
                  <!-- A check where the other sorts have theirs -->
                  <MenuSubmenu
                    label={option.label}
                    current={submenuLabel}
                    icon={CheckIcon}
                    iconClass={current ? '' : 'invisible'}
                  >
                    {#each submenu.choices as choice (choice.value)}
                      {const checked = $derived(
                        current && choice.value === submenu.current,
                      )}
                      <Menu.OptionItem
                        type="radio"
                        value="sort-{option.value}-{choice.value}"
                        {checked}
                        onCheckedChange={() => {
                          // The choice first, so the sort is found with it
                          submenu.onchoose(choice.value);
                          if (!current) onsort(option.value);
                        }}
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
                {/if}
              {/each}
            </Menu.ItemGroup>
          {/if}

          {#if hasDisplay && drill.showsMenu}
            <Menu.ItemGroup>
              {#if labelSections}
                <MenuSectionLabel text="Display" />
              {/if}
              <!-- Stay open, so the check shows it took -->
              {#if layout !== undefined}
                <Menu.OptionItem
                  type="checkbox"
                  value="list"
                  checked={layout === 'list'}
                  closeOnSelect={false}
                  onCheckedChange={(checked) =>
                    (layout = checked ? 'list' : 'grid')}
                  class={menuItemClass}
                >
                  <LayoutListIcon class="shrink-0" aria-hidden="true" />
                  <span class="min-w-0 flex-1">Show as list</span>
                  <MenuCheckbox checked={layout === 'list'} />
                </Menu.OptionItem>
              {/if}
              {#if fillOption}
                <Menu.OptionItem
                  type="checkbox"
                  value="fill"
                  checked={fillWithColor.on}
                  closeOnSelect={false}
                  onCheckedChange={(checked) => (fillWithColor.on = checked)}
                  class={menuItemClass}
                >
                  <PaintBucketIcon class="shrink-0" aria-hidden="true" />
                  <span class="min-w-0 flex-1">Fill backgrounds</span>
                  <MenuCheckbox checked={fillWithColor.on} />
                </Menu.OptionItem>
                <!-- For the layout shown: a grid and a list each keep their own -->
                <Menu.OptionItem
                  type="checkbox"
                  value="spaced"
                  checked={isSpaced}
                  closeOnSelect={false}
                  onCheckedChange={(checked) =>
                    setSpaced(layout ?? 'grid', checked)}
                  class={menuItemClass}
                >
                  {#if layout === 'list'}
                    <SeparatorHorizontalIcon
                      class="shrink-0"
                      aria-hidden="true"
                    />
                  {:else}
                    <SeparatorVerticalIcon
                      class="shrink-0"
                      aria-hidden="true"
                    />
                  {/if}
                  <span class="min-w-0 flex-1">Space between</span>
                  <MenuCheckbox checked={isSpaced} />
                </Menu.OptionItem>
              {/if}
              {@render children?.()}
            </Menu.ItemGroup>
          {/if}

          {#if filters.length}
            <Menu.ItemGroup>
              {#if drill.showsMenu && labelSections}
                <MenuSectionLabel text="Filter" />
              {/if}
              {#each filters as filter (filter.label)}
                {#if filter.kind === 'choice'}
                  <MenuSubmenu
                    label={filter.label}
                    icon={filter.icon}
                    current={filter.choices.find(
                      (choice) => choice.value === filter.current,
                    )?.label ?? ''}
                  >
                    {#each filter.choices as choice (choice.value)}
                      {const checked = $derived(
                        choice.value === filter.current,
                      )}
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
                    {#if filter.icon}
                      <filter.icon class="shrink-0" aria-hidden="true" />
                    {/if}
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
    </MenuPortal>
  </Menu>
</span>

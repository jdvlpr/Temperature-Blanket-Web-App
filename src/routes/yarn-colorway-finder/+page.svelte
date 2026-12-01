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
  import {
    FIELD_GROUP,
    PAGE,
    PAGE_WIDE,
  } from '#lib/constants/class-constants.js';
  import type { ColorwaySort } from '#lib/components/yarn-colorways/colorway-utils.js';

  class YarnColorwayFinderState {
    selectedBrandId = $state('');
    selectedYarnId = $state('');
    selectedYarnWeightId: YarnWeight['id'] | '' = $state('');
    search = $state('');
    /** Leave out colorways whose source page is gone */
    hideUnavailable = $state(false);
    hex = $state('');
    /** The chosen sort; null follows the search (best match with a color) */
    sort = $state<ColorwaySort | null>(null);
    /** Reverse the sort (any but Best match); stays on across sorts */
    reversed = $state(false);
    /** Only colorways in My Stash (never in a link: it is personal) */
    onlyStash = $state(false);
  }

  const yarnColorwayFinderState = new YarnColorwayFinderState();
</script>

<script lang="ts">
  import { browser, version } from '$app/env';
  import { PUBLIC_BASE_URL } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import Card from '#lib/components/Card.svelte';
  import Footer from '#lib/components/Footer.svelte';
  import FilterChips from '#lib/components/FilterChips.svelte';
  import ListOptions, {
    type ListFilter,
  } from '#lib/components/buttons/ListOptions.svelte';
  import NoStashMatches from '#lib/components/yarn-colorways/NoStashMatches.svelte';
  import ColorSearchField from '#lib/components/ColorSearchField.svelte';
  import SelectYarn from '#lib/components/SelectYarn.svelte';
  import ColorwayCards from '#lib/components/yarn-colorways/ColorwayCards.svelte';
  import ColorwayRows from '#lib/components/yarn-colorways/ColorwayRows.svelte';
  import {
    canReverse,
    closeMatches,
    colorwaySortOptions,
    defaultColorwaySort,
    isColorwaySort,
    sortColorways,
  } from '#lib/components/yarn-colorways/colorway-utils.js';
  import Share from '#lib/components/Share.svelte';
  import Spinner from '#lib/components/Spinner.svelte';
  import YarnSourcesNote from '#lib/components/YarnSourcesNote.svelte';
  import ToTopButton from '#lib/components/buttons/ToTopButton.svelte';
  import { menuTriggerClass } from '#lib/components/menu-styles.js';
  import { resolve } from '$app/paths';
  import MoreMenu, {
    type MoreMenuItem,
  } from '#lib/components/buttons/MoreMenu.svelte';
  import { FinderPicks } from '#lib/stash/finder-picks.svelte.js';
  import {
    NONE_OF_SHOWN_IN_STASH,
    hexCodesText,
    messageForCopiedHexes,
    messageForCopiedNames,
    namesText,
    needsPicks,
    paletteReason,
    selectAllReason,
    selectedCount,
  } from '#lib/stash/pick-actions.js';
  import { parseSelectEntry } from '#lib/stash/select-entry.js';
  import { startingPaletteSearch } from '#lib/state/starting-palette.js';
  import { dialog, toast } from '#lib/state/page-state.svelte.js';
  import { myStash } from '#lib/storage/stash.svelte.js';
  import { getYarnPageURL } from '#lib/utils/color-utils.js';
  import { changedAny } from '#lib/stash/messages.js';
  import {
    STASH_ON,
    addAllToStash,
    loadStash,
    promptStashSignIn,
    removeAllFromStash,
    stashRef,
  } from '#lib/utils/stash-actions.js';
  import {
    ALL_YARN_WEIGHTS,
    YARN_COLORWAYS_PER_PAGE,
  } from '#lib/constants/color-constants.js';
  import {
    ensureYarnData,
    getBrands,
    getColorwaysWithAffiliateLinks,
  } from '#lib/data/yarns/colorways.svelte.js';
  import { safeSlide } from '#lib/features/transitions/safeSlide.js';
  import type { Color, YarnWeight } from '#lib/types/yarn-types.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { currentYarnId } from '#lib/utils/yarn-utils.js';
  import {
    ChevronDownIcon,
    CircleQuestionMarkIcon,
    HashIcon,
    LayoutGridIcon,
    ListChecksIcon,
    PackageCheckIcon,
    PackageMinusIcon,
    PackagePlusIcon,
    PaletteIcon,
    PlusIcon,
    SearchIcon,
    SquareCheckBigIcon,
    SquareIcon,
    TypeIcon,
    XIcon,
  } from '@lucide/svelte';
  import { Accordion } from '@skeletonlabs/skeleton-svelte';
  import chroma from 'chroma-js';
  import { onMount, tick } from 'svelte';

  let urlParams: URLSearchParams | undefined;
  let isLoaded = $state(false);
  let filtersContainer: HTMLDivElement | undefined = $state();
  let showScrollToTopButton = $state(false);
  let itemsToShow = $state(YARN_COLORWAYS_PER_PAGE);

  let layout = $state<'grid' | 'list'>('grid');

  let accordionState: string[] = $state([]);

  // Grid or List, Sort and the filters (Yarn Weight, Hide Unavailable Links,
  // Only in My Stash) are all in the View menu; Colorway Name, a search, is
  // on the page beside Yarn
  let viewOptions = $state<{ focus: () => void }>();
  // Yarn Weight only shows until a yarn is chosen
  const weightShown = $derived(
    !(
      yarnColorwayFinderState.selectedBrandId &&
      yarnColorwayFinderState.selectedYarnId
    ),
  );
  /** Only in My Stash is on (a guest's is refused, so never on for one) */
  const stashOnly = $derived(
    STASH_ON && yarnColorwayFinderState.onlyStash && myStash.signedIn,
  );

  const chips = $derived([
    ...(weightShown && yarnColorwayFinderState.selectedYarnWeightId
      ? [
          {
            label: `${ALL_YARN_WEIGHTS.find((weight) => weight.id === yarnColorwayFinderState.selectedYarnWeightId)?.name} weight`,
            remove: () => (yarnColorwayFinderState.selectedYarnWeightId = ''),
          },
        ]
      : []),
    ...(yarnColorwayFinderState.hideUnavailable
      ? [
          {
            label: 'Hide unavailable links',
            remove: () => (yarnColorwayFinderState.hideUnavailable = false),
          },
        ]
      : []),
    ...(stashOnly
      ? [
          {
            label: 'Only in My Stash',
            remove: () => (yarnColorwayFinderState.onlyStash = false),
          },
        ]
      : []),
  ]);

  /** The yarn weights of the yarns on offer (the chosen brand's, or all) */
  const yarnWeights = $derived.by(() => {
    if (!isLoaded) return [];
    const ids = new Set(
      getBrands()
        .filter(
          (brand) =>
            !yarnColorwayFinderState.selectedBrandId ||
            brand.id === yarnColorwayFinderState.selectedBrandId,
        )
        .flatMap((brand) => brand.yarns.map((yarn) => yarn.weightId)),
    );
    return ALL_YARN_WEIGHTS.filter((weight) => weight.id && ids.has(weight.id));
  });

  // My Stash loads for Only in My Stash; signed out it's off, so it's off
  // when they sign in again too (as OnlyMyStash)
  $effect(() => {
    if (STASH_ON) loadStash();
  });
  $effect(() => {
    if (yarnColorwayFinderState.onlyStash && !myStash.signedIn)
      yarnColorwayFinderState.onlyStash = false;
  });

  // A weight the chosen brand doesn't have would hide every colorway: off
  // (once loaded, so a link's weight isn't lost before the yarns are known)
  $effect(() => {
    const weightId = yarnColorwayFinderState.selectedYarnWeightId;
    if (
      isLoaded &&
      weightId &&
      !yarnWeights.some((weight) => weight.id === weightId)
    )
      yarnColorwayFinderState.selectedYarnWeightId = '';
  });

  const viewFilters = $derived<ListFilter[]>([
    ...(weightShown && yarnWeights.length
      ? [
          {
            kind: 'choice' as const,
            label: 'Yarn Weight',
            current: yarnColorwayFinderState.selectedYarnWeightId ?? '',
            choices: [
              { value: '', label: 'All' },
              ...yarnWeights.map((weight) => ({
                value: weight.id as string,
                label: weight.name,
              })),
            ],
            onchoose: (value: string) =>
              (yarnColorwayFinderState.selectedYarnWeightId = value as
                YarnWeight['id'] | ''),
          },
        ]
      : []),
    {
      kind: 'toggle',
      label: 'Hide unavailable links',
      checked: yarnColorwayFinderState.hideUnavailable,
      onchange: (checked) =>
        (yarnColorwayFinderState.hideUnavailable = checked),
    },
    ...(STASH_ON && myStash.signedIn
      ? [
          {
            kind: 'toggle' as const,
            label: 'Only in My Stash',
            checked: yarnColorwayFinderState.onlyStash,
            onchange: (checked: boolean) =>
              (yarnColorwayFinderState.onlyStash = checked),
          },
        ]
      : []),
  ]);

  // ---- Select mode: pick colorways, then choose what to do with them ----
  // Select starts empty. Picks keep the order they were ticked in (see
  // FinderPicks), and the Actions menu in the bar says what they become: a
  // palette, a project, My Stash, or text to copy. An action ends Select; the
  // helpers (Select All Shown, Select My Stash, Clear Selection) don't.
  let selecting = $state(false);
  const picks = new FinderPicks();
  let selectButton = $state<HTMLButtonElement>();
  // Wraps the Actions button, which Select moves focus to
  let actionsHolder = $state<HTMLElement>();
  let selectBarHeight = $state(0);

  async function startSelecting(focus = true) {
    loadStash();
    picks.clear();
    selecting = true;
    if (focus) {
      await tick();
      actionsHolder?.querySelector('button')?.focus();
    }
  }

  async function endSelecting() {
    selecting = false;
    picks.clear();
    await tick();
    selectButton?.focus();
  }

  // Escape ends Select, unless it was closing a menu or dialog, or leaving a field
  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !selecting || event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (
      dialog.opened ||
      target?.closest('[role="menu"], input, textarea, select, [role="dialog"]')
    )
      return;
    void endSelecting();
  }

  /** Leaving for another page: nothing to focus, and the picks aren't kept */
  function leaveSelecting() {
    selecting = false;
    picks.clear();
  }

  // Which picks are in My Stash (it has to be loaded to say)
  const ownedPicks = $derived(
    STASH_ON && myStash.signedIn
      ? picks.colors.filter((color) => myStash.has(stashRef(color)))
      : [],
  );

  /** The new palette's link on the Yarn page: the picks' hex codes in the order picked, with their yarns, so they stay catalog colorways */
  const picksYarnPageLink = (origin: string) =>
    getYarnPageURL({ colors: picks.colors, origin });

  // A palette in the Yarn Palette Creator, unsaved, from the picks
  function createPalette() {
    const href = picksYarnPageLink('');
    leaveSelecting();
    window.location.assign(resolve('/yarn') + href.slice('/yarn'.length));
  }

  // A new project in the planner with the picks on its Temperature gauge, the
  // way the Yarn page's Start a Project with It does it. That one asks to save
  // its palette first; the picks aren't a palette yet, so there's nothing to save.
  function startProject() {
    const link = picksYarnPageLink(window.location.origin);
    leaveSelecting();
    window.location.assign(resolve('/') + startingPaletteSearch(link));
  }

  async function addPicksToStash() {
    const done = await addAllToStash(picks.colors);
    // A guest gets the sign-in prompt, and a full My Stash an error: the picks stay to try again
    if (done && !(done.refusedForLimit && !changedAny(done)))
      await endSelecting();
  }

  async function removePicksFromStash() {
    const done = await removeAllFromStash(ownedPicks);
    if (done) await endSelecting();
  }

  // Writes the clipboard before anything is awaited (Safari wants that), and
  // says what was copied. Select ends only if it worked.
  async function copyPicks(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.trigger({
        message: 'Unable to copy to clipboard',
        category: 'error',
      });
      return;
    }
    toast.trigger({ message });
    await endSelecting();
  }

  // The helpers go by the colorways matching the filters (all of "Showing 100 of 1,234")
  function selectAllShown() {
    picks.addAll(sorted);
  }

  async function selectMyStash() {
    if (!myStash.signedIn) {
      promptStashSignIn();
      return;
    }
    // It can't say what's owned until the catalog is loaded
    if (!myStash.ready) await myStash.load().catch(() => {});
    const owned = sorted.filter((colorway) => myStash.has(stashRef(colorway)));
    if (owned.length) picks.addAll(owned);
    else toast.trigger({ message: NONE_OF_SHOWN_IN_STASH, timeout: 5000 });
  }

  const actionItems = $derived.by((): MoreMenuItem[] => {
    const count = picks.size;
    const none = needsPicks(count);
    const palette = paletteReason(count);
    const pick = (item: MoreMenuItem, reason: string | null): MoreMenuItem =>
      reason ? { ...item, disabled: true, detail: reason } : item;
    const shownReason = selectAllReason(sorted.length);
    return [
      pick(
        {
          value: 'create-palette',
          label: 'Create Palette',
          icon: PaletteIcon,
          detail: 'In the Yarn Palette Creator',
          onselect: createPalette,
        },
        palette,
      ),
      pick(
        {
          value: 'start-project',
          label: 'Start a Project with Them',
          icon: LayoutGridIcon,
          detail: 'In the Project Planner, on the Temperature gauge',
          onselect: startProject,
        },
        palette,
      ),
      ...(STASH_ON
        ? [
            pick(
              {
                value: 'add-stash',
                label: 'Add to My Stash',
                icon: PackagePlusIcon,
                separate: true,
                onselect: () => void addPicksToStash(),
              },
              none,
            ),
            ...(ownedPicks.length
              ? [
                  {
                    value: 'remove-stash',
                    label: 'Remove from My Stash',
                    icon: PackageMinusIcon,
                    detail: `${ownedPicks.length.toLocaleString()} of ${count.toLocaleString()} picked ${ownedPicks.length === 1 ? 'is' : 'are'} in it`,
                    onselect: () => void removePicksFromStash(),
                  },
                ]
              : []),
          ]
        : []),
      pick(
        {
          value: 'copy-hex',
          label: 'Copy Hex Codes',
          icon: HashIcon,
          separate: true,
          detail: 'Separated by commas',
          onselect: () =>
            void copyPicks(
              hexCodesText(picks.colors),
              messageForCopiedHexes(count),
            ),
        },
        none,
      ),
      pick(
        {
          value: 'copy-names',
          label: 'Copy Names',
          icon: TypeIcon,
          detail: 'Brand, yarn and name, one a line',
          onselect: () =>
            void copyPicks(
              namesText(picks.colors),
              messageForCopiedNames(count),
            ),
        },
        none,
      ),
      pick(
        {
          value: 'select-all',
          label: 'Select All Shown',
          icon: SquareCheckBigIcon,
          separate: true,
          detail: `Every colorway matching the filters (${sorted.length.toLocaleString()})`,
          onselect: selectAllShown,
        },
        shownReason,
      ),
      ...(STASH_ON
        ? [
            {
              value: 'select-stash',
              label: 'Select My Stash',
              icon: PackageCheckIcon,
              detail: 'The shown colorways you own',
              onselect: () => void selectMyStash(),
            },
          ]
        : []),
      {
        value: 'clear',
        label: 'Clear Selection',
        icon: SquareIcon,
        onselect: () => picks.clear(),
      },
    ];
  });

  $effect(() => {
    if (STASH_ON) loadStash();
  });

  onMount(() => {
    initPage();
  });

  async function initPage() {
    await ensureYarnData();

    urlParams = new URLSearchParams(window.location.search);
    const entry = parseSelectEntry(urlParams);
    if (entry.select) {
      // Opened to pick colorways (?select=1): start clean, on the yarn it
      // names
      yarnColorwayFinderState.selectedBrandId = '';
      yarnColorwayFinderState.selectedYarnId = '';
      yarnColorwayFinderState.selectedYarnWeightId = '';
      yarnColorwayFinderState.search = '';
      yarnColorwayFinderState.hex = '';
      yarnColorwayFinderState.onlyStash = false;
    }
    // Load URL
    if (urlParams.has('f')) {
      const f = urlParams.get('f');
      if (f) getURLYarnParams(f);
    }

    if (urlParams.has('fw')) {
      const weightId = urlParams.get('fw');
      if (weightId && ALL_YARN_WEIGHTS.some((n) => n.id === weightId)) {
        yarnColorwayFinderState.selectedYarnWeightId =
          weightId as YarnWeight['id'];
      }
    }

    if (urlParams.has('c')) {
      const color = urlParams.get('c');
      if (color && chroma.valid(color))
        yarnColorwayFinderState.hex = chroma(color).hex('rgb');
    }
    if (urlParams.has('n'))
      yarnColorwayFinderState.search = urlParams.get('n') ?? '';
    yarnColorwayFinderState.hideUnavailable = urlParams.get('hu') === '1';
    const sort = urlParams.get('s');
    if (isColorwaySort(sort)) yarnColorwayFinderState.sort = sort;
    yarnColorwayFinderState.reversed = urlParams.get('r') === '1';

    const scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.intersectionRatio != 1) {
            showScrollToTopButton = true;
          } else {
            showScrollToTopButton = false;
          }
        });
      },
      { threshold: 1 },
    );
    if (filtersContainer) scrollObserver.observe(filtersContainer);
    isLoaded = true;
    if (entry.select) void startSelecting(false);
  }

  /** The sort when none is chosen: best match during a color search,
   * otherwise by yarn */
  const finderDefaultSort = (hasColor: boolean): ColorwaySort =>
    hasColor ? defaultColorwaySort(true) : 'by-yarn';

  function getShareableURL({
    selectedBrandId,
    selectedYarnId,
    selectedYarnWeightId,
    search,
    hideUnavailable,
    hex,
    sort,
    reversed,
  }: {
    selectedBrandId: string;
    selectedYarnId: string;
    selectedYarnWeightId: YarnWeight['id'] | '';
    search: string;
    hideUnavailable: boolean;
    hex: string;
    sort: ColorwaySort | null;
    reversed: boolean;
  }) {
    if (!browser) return;

    let url = `${window.location.origin}${window.location.pathname}`;

    const params: Record<string, string> = {};

    if (selectedBrandId && selectedYarnId)
      params.f = `${selectedBrandId}-${selectedYarnId}`;
    else if (selectedBrandId) params.f = selectedBrandId;
    else if (selectedYarnId) params.f = selectedYarnId;

    if (selectedYarnWeightId) params.fw = selectedYarnWeightId;

    if (hex) params.c = hex.includes('#') ? hex.substring(1) : hex;
    if (search) params.n = search;
    if (hideUnavailable) params.hu = '1';
    if (sort && sort !== finderDefaultSort(!!hex)) params.s = sort;
    if (reversed) params.r = '1';

    if (
      params.f ||
      params.fw ||
      params.c ||
      params.n ||
      params.hu ||
      params.s ||
      params.r
    ) {
      params.v = version;
      url += '?';
      url += new URLSearchParams(params).toString();
    }
    const href = new URL(url).href;
    return href;
  }

  /** Reads `f`: `brandId-yarnId`, `brandId` or `yarnId`. Ids never hold a
   * dash, but yarn ids from before a rename may (`LEGACY_YARN_IDS`). */
  function getURLYarnParams(paramString: string) {
    const brands = getBrands();
    const separator = paramString.indexOf('-');
    const brandPart =
      separator === -1 ? paramString : paramString.slice(0, separator);
    const brand = brands.find((brand) => brand.id === brandPart);

    if (brand) {
      yarnColorwayFinderState.selectedBrandId = brand.id;
      if (separator === -1) return;
      const yarnId = currentYarnId(brand.id, paramString.slice(separator + 1));
      if (brand.yarns.some((yarn) => yarn.id === yarnId))
        yarnColorwayFinderState.selectedYarnId = yarnId;
      return;
    }

    // A yarn on its own
    for (const brand of brands) {
      const yarnId = currentYarnId(brand.id, paramString);
      if (brand.yarns.some((yarn) => yarn.id === yarnId)) {
        yarnColorwayFinderState.selectedYarnId = yarnId;
        return;
      }
    }
  }

  /** The colorways that pass the filters and the name search, in catalog order */
  let filtered = $derived.by(() => {
    if (!isLoaded) return [];
    const {
      selectedBrandId,
      selectedYarnId,
      selectedYarnWeightId,
      hideUnavailable,
    } = yarnColorwayFinderState;
    const find = yarnColorwayFinderState.search.toLowerCase();
    return getColorwaysWithAffiliateLinks().filter(
      (colorway) =>
        (!selectedBrandId || colorway.brandId === selectedBrandId) &&
        (!selectedYarnId || colorway.yarnId === selectedYarnId) &&
        (!selectedYarnWeightId ||
          colorway.yarnWeightId === selectedYarnWeightId) &&
        (!hideUnavailable || !colorway.unavailable) &&
        (!find || (colorway.name ?? '').toLowerCase().includes(find)) &&
        (!stashOnly || myStash.has(stashRef(colorway))),
    );
  });

  /** During a color search, just its close matches, each with its delta */
  let matched = $derived<(Color & { delta?: number })[]>(
    yarnColorwayFinderState.hex
      ? closeMatches(filtered, yarnColorwayFinderState.hex)
      : filtered,
  );

  let sort = $derived(
    yarnColorwayFinderState.sort === 'best-match' &&
      !yarnColorwayFinderState.hex
      ? finderDefaultSort(false)
      : (yarnColorwayFinderState.sort ??
          finderDefaultSort(!!yarnColorwayFinderState.hex)),
  );

  /** Sorted once per search and sort, so Show More only adds to the end */
  let sorted = $derived(
    sortColorways(matched, sort, yarnColorwayFinderState.reversed),
  );
  let results = $derived(sorted.slice(0, itemsToShow));

  // A new search or sort starts again from the first page
  $effect.pre(() => {
    void matched;
    void sort;
    void yarnColorwayFinderState.reversed;
    itemsToShow = YARN_COLORWAYS_PER_PAGE;
  });

  /** What the cards and rows need while picking: checkboxes with the pick's number, named by their colorway */
  const selection = $derived(selecting ? picks.selection : undefined);

  let shareableURL = $derived(
    getShareableURL({
      selectedBrandId: yarnColorwayFinderState.selectedBrandId,
      selectedYarnId: yarnColorwayFinderState.selectedYarnId,
      selectedYarnWeightId: yarnColorwayFinderState.selectedYarnWeightId,
      search: yarnColorwayFinderState.search,
      hideUnavailable: yarnColorwayFinderState.hideUnavailable,
      hex: yarnColorwayFinderState.hex,
      sort: yarnColorwayFinderState.sort,
      reversed: yarnColorwayFinderState.reversed && canReverse(sort),
    }),
  );
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>Yarn Colorway Finder</title>
  <meta
    name="description"
    content="Browse a collection of yarn colorways. Filter by brand or yarn name, and search by HTML color name, hex code, or a color picked from a photo to find matching yarn colorways."
  />

  <meta property="og:title" content="Yarn Colorway Finder" />
  <meta
    property="og:description"
    content="Browse yarn colorways, filter by brand or yarn, and search by hex color code or a color from a photo."
  />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/yarn-colorway-finder" />
  <meta property="og:type" content="website" />
  <meta
    property="og:image"
    content="{PUBLIC_BASE_URL}/images/temperature-blanket-og-image-5.0.0.jpg"
  />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
</svelte:head>

<AppShell pageName="Yarn Colorway Finder">
  {#snippet stickyHeader()}
    <Share href={shareableURL} />
  {/snippet}
  {#snippet main()}
    <main class={[PAGE, PAGE_WIDE, 'pb-6']}>
      <div class="py-4">
        <div class="flex flex-col gap-2">
          <h2 class="h1 text-gradient mb-0">Find Yarn by Color</h2>
          <p>
            Browse yarn colorways, filter by brand or yarn, and search by hex
            color code or a color picked from a photo.
          </p>
        </div>
      </div>
      <Card stickyContent>
        {#snippet content()}
          <div class="my-2 flex flex-col items-start">
            <div
              bind:this={filtersContainer}
              class="my-2 grid w-full scroll-mt-[66px] grid-cols-12 items-start justify-between gap-4"
            >
              <div class="col-span-full">
                <ColorSearchField bind:hex={yarnColorwayFinderState.hex} />
              </div>

              {#key isLoaded}
                <div class="col-span-12 w-full md:col-span-7">
                  <SelectYarn
                    preselectDefaultYarn={false}
                    bind:selectedBrandId={
                      yarnColorwayFinderState.selectedBrandId
                    }
                    bind:selectedYarnId={yarnColorwayFinderState.selectedYarnId}
                    selectedYarnWeightId={yarnColorwayFinderState.selectedYarnWeightId}
                  />
                </div>
              {/key}
              <div class="label col-span-12 w-full md:col-span-5">
                <label class="label-text" for="yarn-select-search-input">
                  Colorway Name
                </label>
                <div class={[FIELD_GROUP, 'w-full grid-cols-[auto_1fr_auto]']}>
                  <span class="label label-text" aria-hidden="true"
                    ><SearchIcon /></span
                  >
                  <input
                    id="yarn-select-search-input"
                    autocomplete="off"
                    placeholder="e.g., Wisteria, Cream"
                    type="text"
                    class="input truncate"
                    bind:value={yarnColorwayFinderState.search}
                  />
                  {#if yarnColorwayFinderState.search}
                    <button
                      aria-label="Clear Search"
                      class="btn hover:preset-tonal-surface"
                      onclick={() => {
                        yarnColorwayFinderState.search = '';
                      }}
                      ><XIcon />
                    </button>
                  {/if}
                </div>
              </div>
            </div>

            {#if results.length}
              <p class="my-2">
                {#if sorted.length > results.length}
                  Showing {results.length.toLocaleString()}
                  of
                {/if}
                {sorted.length.toLocaleString()}
                {yarnColorwayFinderState.hex
                  ? pluralize('close match', sorted.length, 'es')
                  : pluralize('Colorway', sorted.length)}
              </p>
            {/if}
            <!-- While selecting, under the top bar as the page scrolls, so
            Actions and Cancel stay in reach -->
            <div
              class={[
                'flex flex-wrap items-center gap-2',
                selecting &&
                  'bg-surface-50 dark:bg-surface-950 border-surface-200-800 sticky top-(--top-bar-height,0px) z-10 -mx-2 w-[calc(100%+1rem)] border-b px-2 py-2 lg:-mx-4 lg:w-[calc(100%+2rem)] lg:px-4',
              ]}
            >
              <ListOptions
                bind:this={viewOptions}
                sorts={colorwaySortOptions(!!yarnColorwayFinderState.hex)}
                {sort}
                {canReverse}
                reversed={yarnColorwayFinderState.reversed}
                onsort={(chosen) => (yarnColorwayFinderState.sort = chosen)}
                onreverse={(reversed) =>
                  (yarnColorwayFinderState.reversed = reversed)}
                bind:layout
                fillOption
                count={chips.length}
                onclear={() => chips.forEach((chip) => chip.remove())}
                filters={viewFilters}
              />
              {#if STASH_ON && isLoaded}
                {#if selecting}
                  <span bind:this={actionsHolder} class="contents">
                    <MoreMenu
                      items={actionItems}
                      label="Actions"
                      title="Actions"
                      triggerClass={menuTriggerClass}
                      onopen={loadStash}
                    >
                      Actions
                      <ChevronDownIcon class="icon-sm" aria-hidden="true" />
                    </MoreMenu>
                  </span>
                  <button
                    type="button"
                    class={menuTriggerClass}
                    onclick={endSelecting}>Cancel</button
                  >
                {:else}
                  <button
                    bind:this={selectButton}
                    type="button"
                    class={menuTriggerClass}
                    onclick={() => startSelecting()}
                  >
                    <ListChecksIcon aria-hidden="true" />
                    <span>Select</span>
                  </button>
                {/if}
              {/if}
            </div>

            {#if chips.length}
              <div class="my-2">
                <FilterChips {chips} onremove={() => viewOptions?.focus()} />
              </div>
            {/if}

            {#if results.length}
              <div class="my-4 w-full">
                {#if layout === 'grid'}
                  <ColorwayCards colorways={results} {selection} />
                {:else}
                  <ColorwayRows colorways={results} {selection} />
                {/if}
              </div>
            {:else if !isLoaded || (stashOnly && !myStash.ready)}
              <div class="mx-auto my-6">
                <Spinner />
              </div>
            {:else if stashOnly}
              <NoStashMatches
                onclear={() => {
                  yarnColorwayFinderState.onlyStash = false;
                  viewOptions?.focus();
                }}
              />
            {:else}
              <div class="bg-warning-500/20 card my-2 w-full p-4">
                <p>No Matching Colorways</p>
                <p class="text-sm">Try changing the filters above</p>
              </div>
            {/if}
            {#if sorted.length > results.length}
              <div class="mx-auto flex w-full justify-center">
                <button
                  class="btn rounded-container bg-primary-200-800 mb-2"
                  onclick={() => (itemsToShow += YARN_COLORWAYS_PER_PAGE)}
                  ><PlusIcon />Show More</button
                >
              </div>
            {/if}
          </div>
        {/snippet}
      </Card>
      {#if selecting}
        <!-- Outside the card, which clips: pinned to the bottom of the screen
        while picking. The Actions menu and Cancel are in the toolbar. -->
        <div
          bind:clientHeight={selectBarHeight}
          class="bg-surface-50 dark:bg-surface-950 border-surface-200-800 sticky bottom-0 z-20 border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4"
        >
          <p
            class="text-center text-sm font-semibold tabular-nums"
            role="status"
            aria-live="polite"
          >
            {selectedCount(picks.size)}
          </p>
        </div>
      {/if}
    </main>
  {/snippet}
  {#snippet footer()}
    <Footer>
      {#snippet about()}
        <span>
          <Accordion
            value={accordionState}
            onValueChange={(e) => (accordionState = e.value)}
            collapsible
            multiple
          >
            <Accordion.Item value="accurate">
              <Accordion.ItemTrigger
                class="flex items-center justify-between gap-2"
              >
                <div class="flex items-center gap-2">
                  <CircleQuestionMarkIcon />

                  <p class="font-bold">Are the colors accurate?</p>
                </div>

                <Accordion.ItemIndicator class="group">
                  <ChevronDownIcon
                    class="icon-sm transition group-data-[state=open]:rotate-180"
                  />
                </Accordion.ItemIndicator>
              </Accordion.ItemTrigger>
              <Accordion.ItemContent>
                {#snippet element(attributes)}
                  {#if !attributes.hidden}
                    <div {...attributes} transition:safeSlide>
                      Colors on a screen will always look different from actual
                      yarn colorways. The colors used for this site are meant to
                      be an approximation. They also might not be up-to-date;
                      some colorways might have changed or not be available.
                      These results do not represent official colorway
                      information from their respective companies. The process
                      used to obtain colorway information is described here: <a
                        href="/documentation/colors-and-yarn#getting-yarn-colorway-data"
                        class="link">Getting Yarn Colorway Data</a
                      >. If you find an inaccuracy, send an email to
                      hello@temperature-blanket.com.
                    </div>
                  {/if}
                {/snippet}
              </Accordion.ItemContent>
            </Accordion.Item>
            <Accordion.Item value="find">
              <Accordion.ItemTrigger
                class="flex items-center justify-between gap-2"
              >
                <div class="flex items-center gap-2">
                  <CircleQuestionMarkIcon />
                  <p class="font-bold">
                    What if I can't find the yarn I'm looking for?
                  </p>
                </div>

                <Accordion.ItemIndicator class="group">
                  <ChevronDownIcon
                    class="icon-sm transition group-data-[state=open]:rotate-180"
                  />
                </Accordion.ItemIndicator>
              </Accordion.ItemTrigger>
              <Accordion.ItemContent>
                {#snippet element(attributes)}
                  {#if !attributes.hidden}
                    <div {...attributes} transition:safeSlide>
                      Requests for yarn to be included in these results can be
                      made by anyone using <a
                        href="/yarn-search-request"
                        rel="noreferrer"
                        class="link">this request form</a
                      >.
                    </div>
                  {/if}
                {/snippet}
              </Accordion.ItemContent>
            </Accordion.Item>
          </Accordion>
        </span>
      {/snippet}

      {#snippet sources()}
        <YarnSourcesNote />
      {/snippet}
    </Footer>
  {/snippet}
</AppShell>
{#if showScrollToTopButton}
  <ToTopButton
    bottom="{selecting ? selectBarHeight + 10 : 10}px"
    onClick={() =>
      filtersContainer?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })}
  />
{/if}

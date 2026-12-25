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

<!-- Guides & Help's front page: search, getting started, every page (Basics as two big
pictures, Guides as cards by stage, Reference as a list), and the common questions (the FAQ was folded in here; /faq
redirects to #common-questions, and its questions keep their ids).
Links to the old single-page documentation (/documentation#weather-sources)
are sent on to where each section is now, replacing the old address so
Back doesn't return to it. -->

<script lang="ts">
  import { goto } from '$app/navigation';
  import { PUBLIC_BASE_DOMAIN_NAME } from '$app/env/public';
  import DocsSearch from '#lib/components/docs/DocsSearch.svelte';
  import {
    CARD_BOX,
    CARD_HOVER,
    PAGE_TEXT,
  } from '#lib/constants/class-constants.js';
  import {
    BASICS,
    DOCS_TITLE,
    GUIDES,
    GUIDE_STAGES,
    KIND_HEADINGS,
    OLD_ANCHORS,
    REFERENCE,
    START_HERE,
    docsCardImage,
    docsHref,
    type DocsPage,
  } from '#lib/docs/docs-index.js';
  import { yarnBall } from '@lucide/lab';
  import {
    CompassIcon,
    DownloadIcon,
    HeartHandshakeIcon,
    Icon,
    type IconNode,
    LayoutGridIcon,
    LibraryBigIcon,
    MapPinIcon,
    PaletteIcon,
    Rows3Icon,
    RulerIcon,
    ThermometerSunIcon,
  } from '@lucide/svelte';
  import { onMount } from 'svelte';

  onMount(() => {
    const target = OLD_ANCHORS[decodeURIComponent(location.hash.slice(1))];
    if (target && target !== '/documentation')
      goto(target, { replaceState: true });
  });

  const guide = (slug: string) => `/documentation/guides/${slug}`;

  /** A card that opens a page: its picture runs to the edges */
  const CARD_LINK = [
    CARD_BOX,
    CARD_HOVER,
    'flex w-full flex-col overflow-hidden p-0!',
  ];

  /** Each reference page's icon: the sidebar's, where it has one */
  const REFERENCE_ICONS: Record<
    string,
    { component?: typeof MapPinIcon; lab?: IconNode }
  > = {
    'location-and-dates': { component: MapPinIcon },
    weather: { component: ThermometerSunIcon },
    'gauges-and-ranges': { component: RulerIcon },
    'colors-and-yarn': { lab: yarnBall },
    preview: { component: Rows3Icon },
    download: { component: DownloadIcon },
    'palette-creator': { component: PaletteIcon },
    'library-and-account': { component: LibraryBigIcon },
    'gallery-and-ravelry': { component: LayoutGridIcon },
    explore: { component: CompassIcon },
    credits: { component: HeartHandshakeIcon },
  };
</script>

{#snippet picture(page: DocsPage, edge = '')}
  <!-- Light and dark, like DocsShot: only the shown one loads -->
  {const image = $derived(docsCardImage(page))}
  {#each [{ src: image.light, show: 'dark:hidden' }, { src: image.dark, show: 'hidden dark:block' }] as { src, show } (show)}
    <img
      {src}
      alt=""
      width={image.width}
      height={image.height}
      loading="lazy"
      class={[
        'border-surface-200-800 aspect-[40/21] h-auto w-full border-b object-cover object-top',
        edge,
        show,
      ]}
    />
  {/each}
{/snippet}

<div class="flex flex-col gap-8" data-pagefind-body>
  <header class={[PAGE_TEXT, 'flex flex-col gap-4']}>
    <h1 class="h2 text-gradient" data-pagefind-meta="title">{DOCS_TITLE}</h1>
    <p class="text-lg opacity-80">
      Step-by-step guides, and help with the site.
    </p>
    <div data-pagefind-ignore>
      <DocsSearch />
    </div>
  </header>

  <section id="getting-started" class={[PAGE_TEXT, 'flex flex-col gap-3']}>
    <h2 class="text-2xl font-bold">Quick Start</h2>
    <p>
      The <a href="/" class="link">Project Planner</a> turns the weather of a place
      and dates into a project, with one row or square for each day, colored by its
      weather.
    </p>
    <ol class="ml-6 list-decimal space-y-1">
      <li>Choose a place and the dates your blanket covers.</li>
      <li>Search for the weather.</li>
      <li>
        Make a gauge: the colors of your yarn, and the ranges of weather each
        one stands for.
      </li>
      <li>See your blanket in the preview.</li>
      <li>Save your project, and download the data.</li>
    </ol>
    <p>
      You don't need an account. Without one, projects are saved in this
      browser. With one, they're also on every device you sign in on, and you
      can publish to the gallery and post to Ravelry.
    </p>
    <p>
      New here? Start with
      <a href={guide('plan-a-blanket')} class="link"
        >Plan a Blanket, Start to Finish</a
      >.
    </p>
  </section>

  <!-- Each kind looks like what it's for: Basics, two big pictures about the
  craft; Guides, picture cards by stage of a project, the first one wide;
  Reference, a compact list like a manual's contents.
  Not id="basics": /documentation#basics is an old anchor (OLD_ANCHORS) -->
  <section id="blanket-basics" class="flex flex-col gap-3" data-pagefind-ignore>
    <h2 class="text-2xl font-bold">{KIND_HEADINGS.basics}</h2>
    <p class="opacity-80">About temperature blankets and yarn weights.</p>
    <ul class="grid gap-4 sm:grid-cols-2">
      {#each BASICS as page (page.slug)}
        <li class="flex">
          <a href={docsHref(page)} class={[CARD_LINK, 'gap-1']}>
            {@render picture(page)}
            <span class="px-4 pt-2 text-xl font-bold">{page.title}</span>
            <span class="px-4 pb-4 opacity-80">{page.summary}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section id="guides" class="flex flex-col gap-3" data-pagefind-ignore>
    <h2 class="text-2xl font-bold">{KIND_HEADINGS.guide}</h2>
    <p class="opacity-80">
      Step-by-step help for the things people most often want to do, in the
      order a project goes.
    </p>
    {#each GUIDE_STAGES as { stage, heading } (stage)}
      <div class="flex flex-col gap-2">
        <h3 class="mt-2 text-lg font-bold">{heading}</h3>
        <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {#each GUIDES.filter((page) => page.stage === stage) as page (page.slug)}
            {#if page.slug === START_HERE}
              <li class="flex sm:col-span-full">
                <a
                  href={docsHref(page)}
                  class={[CARD_LINK, 'sm:flex-row sm:items-center']}
                >
                  <span class="block sm:w-1/2 sm:shrink-0">
                    {@render picture(page, 'sm:border-b-0 sm:border-r')}
                  </span>
                  <span class="flex flex-col items-start gap-1 p-3 sm:p-6">
                    <span class="badge preset-tonal-primary">Start here</span>
                    <span class="text-xl font-bold">{page.title}</span>
                    <span class="opacity-80">{page.summary}</span>
                  </span>
                </a>
              </li>
            {:else}
              <li class="flex">
                <a href={docsHref(page)} class={[CARD_LINK, 'gap-1']}>
                  {@render picture(page)}
                  <span class="px-3 pt-1 font-bold">{page.title}</span>
                  <span class="px-3 pb-3 text-sm opacity-80"
                    >{page.summary}</span
                  >
                </a>
              </li>
            {/if}
          {/each}
        </ul>
      </div>
    {/each}
  </section>

  <section id="reference" class="flex flex-col gap-3" data-pagefind-ignore>
    <h2 class="text-2xl font-bold">{KIND_HEADINGS.reference}</h2>
    <p class="opacity-80">Every part of the site, and what each option does.</p>
    <ul class="grid gap-x-4 gap-y-1 md:grid-cols-2">
      {#each REFERENCE as page (page.slug)}
        {const icon = $derived(REFERENCE_ICONS[page.slug])}
        <li class="flex">
          <a
            href={docsHref(page)}
            class="rounded-container hover:preset-tonal-surface flex w-full items-start gap-3 p-2 transition-colors"
          >
            <span
              class="preset-tonal-primary flex size-10 shrink-0 items-center justify-center rounded-full"
            >
              {#if icon?.lab}
                <Icon iconNode={icon.lab} aria-hidden="true" />
              {:else if icon?.component}
                <icon.component aria-hidden="true" />
              {/if}
            </span>
            <span class="flex min-w-0 flex-col">
              <span class="font-bold">{page.title}</span>
              <span class="text-sm opacity-80">{page.summary}</span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section id="common-questions" class={[PAGE_TEXT, 'flex flex-col gap-4']}>
    <h2 class="text-2xl font-bold">Common Questions</h2>

    <div id="what-is-temperature-blanket" class="space-y-1">
      <h3 class="font-bold">What is a temperature blanket?</h3>
      <p>
        A blanket that records the weather: each row or square is one day, in
        the color of that day's temperature (or rain, snow or daylight).
        <a
          href="/documentation/basics/what-is-a-temperature-blanket"
          class="link">More about temperature blankets</a
        >.
      </p>
    </div>

    <div id="weather-data-inaccurate" class="space-y-1">
      <h3 class="font-bold">Why does the weather change, or look wrong?</h3>
      <p>
        The newest days can take up to a week to be complete, and older days are
        sometimes corrected. The weather also comes from a station or model near
        you, so it can differ from your own thermometer.
        <a href={guide('weather-doesnt-match')} class="link"
          >What to do about it</a
        >.
      </p>
    </div>

    <div id="how-do-the-range-values-work" class="space-y-1">
      <h3 class="font-bold">
        Why do the range numbers repeat (0 → 10, 10 → 20…)?
      </h3>
      <p>
        By default, each range includes its first number but not its last, so a
        day is never in two ranges: 10° is in 10 → 20, not 0 → 10. You can
        change which ends a range includes.
        <a href={guide('choose-ranges')} class="link">How ranges work</a>.
      </p>
    </div>

    <div id="no-weather" class="space-y-1">
      <h3 class="font-bold">What if there's no weather for my place?</h3>
      <p>
        Try other dates (no days in the future), a nearby place, or the other
        weather source. You can also import weather you have yourself.
        <a href={guide('weather-doesnt-match')} class="link">More help</a>.
      </p>
    </div>

    <div id="specific-date-over-multiple-years" class="space-y-1">
      <h3 class="font-bold">
        Can I make a blanket of one date over many years?
      </h3>
      <p>
        Technically, yes. You can add one location per year, each set to that
        single day with a Custom duration. But the Project Planner isn't built
        for this, since every year is its own weather search, which uses far
        more requests than a blanket of one stretch of days, so it isn't
        recommended or supported.
      </p>
    </div>

    <div id="yarn-not-listed" class="space-y-1">
      <h3 class="font-bold">Why isn't the yarn I want here?</h3>
      <p>
        Probably because nobody has asked for it yet!
        <a href="/yarn-search-request" class="link"
          >Ask for a yarn to be added</a
        >.
      </p>
    </div>

    <div id="is-there-an-app" class="space-y-1">
      <h3 class="font-bold">Is there an app?</h3>
      <p>
        Yes, there's a free <a href="/app" class="link"
          >app for iPhone and iPad</a
        >. You can also
        <a
          href="https://support.google.com/chrome/answer/9658361"
          target="_blank"
          rel="noopener noreferrer"
          class="link"
          >install {PUBLIC_BASE_DOMAIN_NAME} as a Progressive Web App (PWA)</a
        > on your phone, tablet or computer.
      </p>
    </div>

    <div id="is-it-free" class="space-y-1">
      <h3 class="font-bold">Is it free?</h3>
      <p>Yep!</p>
    </div>

    <p>
      Have another question? <a href="/contact" class="link">Get in touch</a>.
    </p>
  </section>

  <p class="opacity-80" data-pagefind-ignore>
    To see what's changed lately, check <a href="/whats-new" class="link"
      >What's New</a
    > for every version's release post and changes.
  </p>
</div>

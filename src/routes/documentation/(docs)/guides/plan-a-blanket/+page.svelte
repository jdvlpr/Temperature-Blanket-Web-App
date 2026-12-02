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

<!-- Plan a Blanket, Start to Finish: the whole Project Planner once, in
order, each step pointing to its reference page. Replaces the 2024 how-to
post (which links here). The old anchor about-the-project-planner lands
here. -->

<script lang="ts">
  import DocsClip from '#lib/components/docs/DocsClip.svelte';
  import DocsShot from '#lib/components/docs/DocsShot.svelte';
  import RelatedReference from '#lib/components/docs/RelatedReference.svelte';
  import { MAXIMUM_DAYS_PER_LOCATION } from '#lib/constants/location-constants.js';
</script>

<p>
  This guide walks through a whole project, from choosing a place and dates to
  getting the weather, picking your colors and ranges, previewing it, and saving
  and printing the project. Each step links to more detail if you want it.
</p>

<DocsClip
  src="plan-a-blanket/four-steps"
  alt="On the Location step, London is typed in the place search and London, England, United Kingdom is chosen from the list, with the dates left at One Year from January 1, 2025. Get Weather Data is pressed and Searching for Weather Data shows, then the Weather step: the year's highs and lows, its chart and the table. Colors in the bar at the bottom shows the Temperature Gauge's colors and ranges, and Preview shows the year as rows."
  caption="The four steps, from a place to a preview."
/>

<section class="flex flex-col gap-3">
  <h2 id="what-you-need" class="text-2xl font-bold">What You Need</h2>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      A project you're likely to finish. A year of rows is a big commitment, so
      a scarf, shawl, socks or a shorter stretch of days are good choices too.
      The planner works the same way for all of them.
    </li>
    <li>
      The place your blanket is about, like your town, and its dates: a year, a
      trip, or any stretch up to {MAXIMUM_DAYS_PER_LOCATION} days.
    </li>
    <li>
      Yarn, if you've picked it. If not, you can choose colors first and match
      them to yarn later.
    </li>
    <li>
      That's it! You don't need an account{#if __ACCOUNTS_ENABLED__}, though
        signing in keeps your project on all your devices{/if}.
    </li>
  </ul>
</section>

<section class="flex flex-col gap-3">
  <h2 id="place-and-dates" class="text-2xl font-bold">
    1. Choose a Place and Dates
  </h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Open the Project Planner: <span class="font-bold">Create</span>, then
      <span class="font-bold">Project</span>, in the site menu.
    </li>
    <li>Type your place in the search box, and choose it from the list.</li>
    <li>
      Choose a <span class="font-bold">Duration</span>:
      <span class="font-bold">One Year</span> (then the year, month and day it
      starts) or <span class="font-bold">Custom</span> (any
      <span class="font-bold">From</span> and <span class="font-bold">To</span> dates).
    </li>
  </ol>
  <p>
    If you're making a blanket for this year as it happens, choose the whole
    year anyway. The days that haven't happened yet get filled in as they pass.
    <a href="/documentation/guides/knit-along-all-year" class="link"
      >Crocheting or knitting along all year</a
    >.
  </p>
  <DocsShot
    src="location-and-dates/location"
    alt="The Location step of a loaded project: London, England, United Kingdom chosen in the search box, From 2025-01-01 and To 2025-12-31 with Duration set to Custom; 365 Days with Details beside it; Add another location; and the Check for Updates button."
    caption="A place and a year of dates."
  />
</section>

<section class="flex flex-col gap-3">
  <h2 id="get-the-weather" class="text-2xl font-bold">2. Get the Weather</h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Press <span class="font-bold">Get Weather Data</span>. It takes a few
      seconds, then the planner moves on to the
      <span class="font-bold">Weather</span> step.
    </li>
    <li>
      Look it over: the summary at the top has your hottest and coldest days,
      the chart shows the whole year, and the table below it lists every day.
    </li>
    <li>
      To switch to °F and inches, press <span class="font-bold">Units</span> in the
      toolbar above the weather.
    </li>
  </ol>
  <p>
    For one row a week instead of one a day, choose <span class="font-bold"
      >Grouping</span
    >, then <span class="font-bold">Weekly</span>. See
    <a href="/documentation/weather" class="link">Weather</a>.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="choose-colors" class="text-2xl font-bold">3. Choose Your Colors</h2>
  <p>
    The <span class="font-bold">Colors</span> step shows the
    <span class="font-bold">Temperature Gauge</span>. It's the key to your
    blanket: a list of colors, each standing for a range of temperatures. It
    starts with some colors to try, which you can change:
  </p>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Choose how many colors you want in the toolbar at the top of the gauge,
      beside <span class="font-bold">Get Colors</span> (like
      <span class="font-bold">12 Colors</span>). More colors means smaller
      ranges, and a more detailed blanket.
    </li>
    <li>
      Press <span class="font-bold">Get Colors</span>, then
      <span class="font-bold">Choose Colorways</span> to pick real yarn, or
      <span class="font-bold">Preset Gradients</span>,
      <span class="font-bold">From an Image</span> and more.
    </li>
    <li>To change one color, press its swatch.</li>
  </ol>
  <DocsShot
    src="colors-and-yarn/get-colors"
    alt="The Get Colors menu: Choose Colorways, From an Image and Random; then My Library, Palette Gallery and Preset Gradients; then Paste Colors or Code, each with a short description."
    caption="Get Colors."
  />
  <p>
    <a href="/documentation/guides/match-your-yarn" class="link"
      >Matching yarn you have, or a photo</a
    >.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="set-ranges" class="text-2xl font-bold">4. Set the Ranges</h2>
  <p>
    Each color's range is shown beside it, like 30 → 25. To start with, the
    ranges are based on your weather, so every day gets a color. To change them:
  </p>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      <span class="font-bold">One number:</span> press it, type the new one, and
      press <span class="font-bold">Save</span>. The next range follows along.
    </li>
    <li>
      <span class="font-bold">All of them:</span> press
      <span class="font-bold">Ranges</span>. Choose
      <span class="font-bold">Equal days</span> to use every color about as
      often, or <span class="font-bold">Manual steps…</span> for round steps like
      every 5°.
    </li>
  </ul>
  <DocsShot
    src="gauges-and-ranges/edit-range"
    alt="The Temperature Gauge as a list of ten colors, each with its range and how many days fall in it. The third color's range, 23° → 20°, has its To number open for typing, with ✕ and Save beside it."
    caption="Changing one range."
  />
  <p>
    <a href="/documentation/guides/choose-ranges" class="link"
      >Choosing ranges for your yarn</a
    >.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="preview" class="text-2xl font-bold">5. Preview Your Blanket</h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      On the <span class="font-bold">Preview</span> step, choose a
      <span class="font-bold">Pattern</span> in the toolbar above the preview.
      <span class="font-bold">Rows</span> is the classic pattern, with one row for
      each day.
    </li>
    <li>
      Set it up in the settings below it, like the number of stitches in a row,
      or squares across.
    </li>
    <li>Touch or click a row to see its date and weather.</li>
  </ol>
  <DocsShot
    src="preview/rows"
    alt="A Rows preview of a year of London's weather: one thin stripe per day from top to bottom, purples and blues in winter, warming through yellows and oranges to deep reds in summer, and back to blues and purples in December."
    caption="Rows, a year of London."
  />
  <p>
    See every pattern in <a href="/documentation/preview" class="link"
      >Preview</a
    >.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="save" class="text-2xl font-bold">6. Save Your Project</h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Press <span class="font-bold">Project</span> at the top, then
      <span class="font-bold">Save Project</span>.
    </li>
    <li>
      To give it a name, press its name at the top of the page, type a new one,
      and press Enter.
    </li>
  </ol>
  <p>
    After that, your changes save automatically. Your project is in
    <span class="font-bold">My Library</span>, in this browser{#if __ACCOUNTS_ENABLED__},
      and in your account when you're signed in{/if}.
    <a href="/documentation/guides/move-or-back-up" class="link"
      >Keeping your projects safe</a
    >.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="download" class="text-2xl font-bold">7. Download Your Project</h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Press <span class="font-bold">Project</span>, then
      <span class="font-bold">Download</span>, then
      <span class="font-bold">PDF</span>.
    </li>
    <li>
      Choose what's in it, beside a preview of its pages, then press
      <span class="font-bold">Download</span>.
    </li>
  </ol>
  <p>
    The PDF has your colors and ranges, and every day's weather in its color.
    <a href="/documentation/guides/print-and-track" class="link"
      >Printing and keeping your place</a
    >.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="yarn-needed" class="text-2xl font-bold">
    Optional: Estimate the Yarn You Need
  </h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Under your preview's settings, press <span class="font-bold"
        >Yarn Needed…</span
      >
      (it's in the <span class="font-bold">Project</span> menu too). It names a
      test swatch to make: the project's first day (or its first few days or
      rounds, when each one is small), such as one row of 300 stitches. Make it,
      weigh it, choose <span class="font-bold">g</span> or
      <span class="font-bold">oz</span>, enter its weight and press
      <span class="font-bold">Save</span>. If part of your project is already
      made, you can weigh those days and enter that instead.
    </li>
    <li>
      The list shows how much of each colorway the project needs. Each colorway
      is added up across all your gauges, and each amount includes 10% extra for
      tails and tension. Days that are bigger in your design, like later rounds,
      count for more. If you weighed days you've made and have made more since, <span
        class="font-bold">Update</span
      > lets you weigh them for a closer estimate.
    </li>
    <li>
      Each color in your gauges also shows what it needs{#if __ACCOUNTS_ENABLED__};
        press it to open that color in Yarn Needed{/if}. The PDF has a
      <span class="font-bold">Yarn</span> column beside the days in each range.
    </li>
  </ol>
  <p>
    Until every day's weather is in, the amounts are for the days so far and say
    so. Border and joining yarn aren't included.
    {#if __ACCOUNTS_ENABLED__}
      If you keep track of how much yarn you have in
      <a href="/documentation/guides/my-stash" class="link">My Stash</a>, each
      colorway shows how much you have beside what it needs. Press a colorway to
      change its amount and skein size, or to
      <span class="font-bold">Add</span> it to My Stash if it isn't there.
    {/if}
    The estimate is saved in your project's link.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="if-something-goes-wrong" class="text-2xl font-bold">
    If Something Goes Wrong
  </h2>
  <h3 class="text-lg font-bold">My place isn't in the list</h3>
  <p>Choose a nearby town. The weather covers an area around a place anyway.</p>
  <h3 class="text-lg font-bold">Get Weather Data can't be pressed</h3>
  <p>
    Choose your place from the list (typing it isn't enough), and check for a
    message under the dates. See
    <a href="/documentation/location-and-dates#location-errors" class="link"
      >Location & Dates</a
    >.
  </p>
  <h3 class="text-lg font-bold">The weather doesn't come, or looks wrong</h3>
  <p>
    <a href="/documentation/guides/weather-doesnt-match" class="link"
      >When the weather doesn't match your thermometer</a
    >, and
    <a href="/documentation/weather#weather-errors" class="link"
      >weather messages</a
    >.
  </p>
  <h3 class="text-lg font-bold">Some colors are hardly used</h3>
  <p>
    Your weather spends more time in some ranges than others. Choose
    <span class="font-bold">Ranges</span>, then
    <span class="font-bold">Equal days</span>.
  </p>
</section>

<RelatedReference
  slugs={[
    'location-and-dates',
    'weather',
    'gauges-and-ranges',
    'colors-and-yarn',
    'preview',
    'download',
  ]}
/>

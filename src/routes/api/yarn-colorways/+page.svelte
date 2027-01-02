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

<script module>
  import { TableOfContentsIcon } from '@lucide/svelte';
  let selectedVersion = $state({ value: 'v3' });
</script>

<script>
  import { PUBLIC_BASE_DOMAIN_NAME, PUBLIC_BASE_URL } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import { PAGE, PAGE_WIDE } from '#lib/constants/class-constants.js';
  import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';

  let openTableOfContents = $state(false);

  // The following animations are optional.
  // These may also be included inline.
  const animBackdrop =
    'transition transition-discrete opacity-0 starting:data-[state=open]:opacity-0 data-[state=open]:opacity-100';
  const animModal =
    'transition transition-discrete opacity-0 translate-x-full starting:data-[state=open]:opacity-0 starting:data-[state=open]:translate-x-full data-[state=open]:opacity-100 data-[state=open]:translate-x-0';
</script>

<svelte:head>
  <title>Yarn Colorways JSON API</title>
  <meta
    name="description"
    content="Find yarn colorways by HTML hex color code."
  />

  <meta property="og:title" content="Yarn Colorways JSON API" />

  <meta
    property="og:description"
    content="Find yarn colorways by HTML hex color code."
  />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/api/yarn-colorways" />
  <meta property="og:type" content="website" />
  <meta
    property="og:image"
    content="{PUBLIC_BASE_URL}/images/api-images/yarn-colorways-api.png"
  />
  <meta property="og:image:width" content="1366" />
  <meta property="og:image:height" content="768" />
</svelte:head>

<svelte:document
  onclick={(event) => {
    const target = event.target;
    if (target instanceof Element && target.classList.contains('toc-anchor')) {
      openTableOfContents = false;
    }
  }}
></svelte:document>

{#snippet tableOfContents()}
  <nav data-testid="toc" class="toc max-w-[60vw] space-y-4 p-4">
    <div class="font-bold">Table of Contents</div>
    <ul class="toc-list space-y-2">
      <li class="toc-list-item block">
        <a
          href="#yarn-colorways-api"
          class="toc-anchor opacity-60 hover:opacity-100">Yarn Colorways API</a
        >
      </li>
      <li class="toc-list-item block">
        <a href="#using-the-api" class="toc-anchor opacity-60 hover:opacity-100"
          >Using the API</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#sign-up" class="toc-anchor opacity-60 hover:opacity-100"
          >Sign Up</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#version" class="toc-anchor opacity-60 hover:opacity-100"
          >Choosing a Version</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a
          href="#making-a-request"
          class="toc-anchor opacity-60 hover:opacity-100">Making a Request</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a
          href="#reading-a-response"
          class="toc-anchor opacity-60 hover:opacity-100">Reading a Response</a
        >
      </li>
      <li class="toc-list-item block">
        <a href="#endpoints" class="toc-anchor opacity-60 hover:opacity-100"
          >Endpoints</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a
          href="#find-yarn-by-color"
          class="toc-anchor opacity-60 hover:opacity-100">Find Yarn by Color</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#colorways" class="toc-anchor opacity-60 hover:opacity-100"
          >Colorways</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#brands" class="toc-anchor opacity-60 hover:opacity-100"
          >Brands</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#yarns" class="toc-anchor opacity-60 hover:opacity-100"
          >Yarns</a
        >
      </li>
      <li class="toc-list-item ml-4 block">
        <a href="#yarn-weights" class="toc-anchor opacity-60 hover:opacity-100"
          >Yarn Weights</a
        >
      </li>
      <li class="toc-list-item block">
        <a href="#status-codes" class="toc-anchor opacity-60 hover:opacity-100"
          >Status Codes</a
        >
      </li>
      <li class="toc-list-item block">
        <a
          href="#terms-and-license"
          class="toc-anchor opacity-60 hover:opacity-100">Terms & License</a
        >
      </li>
    </ul>
  </nav>
{/snippet}

<AppShell pageName="API">
  {#snippet stickyHeader()}
    <div class="mr-auto sm:hidden">
      <Dialog
        open={openTableOfContents}
        onOpenChange={(e) => {
          openTableOfContents = e.open;
        }}
      >
        <Dialog.Trigger
          class="btn hover:preset-tonal-surface my-2"
          aria-label="Content Menu"
        >
          <div class="flex flex-wrap items-center gap-1">
            <TableOfContentsIcon />

            <span class="">Content</span>
          </div>
        </Dialog.Trigger>
        <Portal>
          <Dialog.Backdrop
            class="bg-surface-50-950/50 fixed inset-0 z-50 {animBackdrop}"
          />
          <Dialog.Positioner class="fixed inset-0 z-50 flex justify-end">
            <Dialog.Content
              class="bg-surface-50 dark:bg-surface-950 h-screen w-fit space-y-4 overflow-auto p-4 shadow-xl {animModal}"
            >
              <div class="mb-20">
                {@render tableOfContents()}
              </div>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog>
    </div>
  {/snippet}

  {#snippet main()}
    <main class={[PAGE, PAGE_WIDE, 'mb-4 pt-2']}>
      <img
        src="/images/api-images/yarn-colorways-api.png"
        class="rounded-container mb-4 h-56 w-full object-cover"
        alt="Yarn Colorways API"
      />
      <div class="flex gap-4 pb-4 text-left">
        <div class="flex w-full flex-col gap-8">
          <div class="flex flex-col gap-4">
            <h2
              class="h2 text-gradient scroll-mt-[58px]"
              id="yarn-colorways-api"
            >
              Yarn Colorways API
            </h2>

            <section
              class="card preset-tonal-surface rounded-container mt-2 flex flex-col gap-2 p-4 lg:mt-0"
            >
              <p>Find yarn colorways by HTML hex color code.</p>

              <p>
                The <a
                  href="https://rapidapi.com/temperature-blanket-temperature-blanket-default/api/yarn-colorways/"
                  target="_blank"
                  class="link">Yarn Colorways API</a
                >
                is a JSON API providing access to the yarn database from
                {PUBLIC_BASE_DOMAIN_NAME}.
              </p>

              <p>
                Yarn details and HTML hex color codes are added by the developer
                of {PUBLIC_BASE_DOMAIN_NAME}
                at the request of users using
                <a href="/yarn-search-request" class="link">this form</a>.
              </p>
              <p class="">
                HTML hex colors are approximations of fiber colors. Real yarn
                colors will look different than what’s on a screen. Any
                trademarked yarn or colorway details are owned by their
                respective companies.
              </p>
              <p class="">
                The data is provided “as is” and without any guarantees of
                quality, performance, or suitability for any purpose.
              </p>
              <p class="">
                <a href="#terms-and-license" class="link"
                  >See the terms of use and license.</a
                >
              </p>
            </section>
          </div>

          <h2 class="text-2xl font-bold" id="using-the-api">Using the API</h2>

          <section id="sign-up" class="flex scroll-mt-[58px] flex-col gap-2">
            <h3 class="text-xl font-bold">Sign Up</h3>
            <p class="first-letter:capitalize">
              {PUBLIC_BASE_DOMAIN_NAME} uses
              <a
                href="https://rapidapi.com/temperature-blanket-temperature-blanket-default/api/yarn-colorways/"
                target="_blank"
                class="link">RapidAPI</a
              >
              for delivering the
              <a
                href="https://rapidapi.com/temperature-blanket-temperature-blanket-default/api/yarn-colorways/"
                target="_blank"
                class="link">Yarn Colorways API</a
              >.
            </p>

            <p>
              Access to the API requires users to send their RapidAPI key along
              with every request. <a
                href="https://rapidapi.com/temperature-blanket-temperature-blanket-default/api/yarn-colorways/"
                target="_blank"
                class="link">Create an account</a
              >
              and
              <a
                href="https://rapidapi.com/temperature-blanket-temperature-blanket-default/api/yarn-colorways/pricing"
                target="_blank"
                class="link">subscribe to one of the plans</a
              > to get a key for accessing the Yarn Colorways API. The free plan allows
              up to 50 calls per month.
            </p>
          </section>

          <section id="version" class="flex scroll-mt-[58px] flex-col gap-2">
            <h3 class="text-xl font-bold">Choosing a Version</h3>

            <p>
              Unless you have a specific reason to use a previous version, you
              should use the latest (v3) version. Selecting a version below will
              update this page to show the relevant documentation.
            </p>

            <label for="version-select" class="label">
              <span class="label-text">API Version</span>
              <select
                id="version-select"
                class="select w-fit"
                bind:value={selectedVersion.value}
              >
                <option value="v1">v1</option>
                <option value="v2" disabled>v2 (unavailable)</option>
                <option value="v3">v3 (Latest)</option>
              </select>
            </label>

            {#if selectedVersion.value === 'v1'}
              <p>This is the original version of the API.</p>
            {:else if selectedVersion.value === 'v3'}
              <p class="font-bold">Updates</p>
              <p>
                {new Date('2027-01-02').toLocaleDateString(undefined, {
                  timeZone: 'UTC',
                })} - added parameter:
              </p>
              <ul class="list-disc pl-8 text-sm">
                <li>
                  The <a href="#colorways" class="link">Colorways</a> and
                  <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >
                  endpoints also return <span class="code px-2">shade</span>,
                  the colorway's shade number, when it's known. Names are
                  unchanged.
                </li>
              </ul>
              <p>
                {new Date('2027-01-01').toLocaleDateString(undefined, {
                  timeZone: 'UTC',
                })} - added parameters:
              </p>
              <ul class="list-disc pl-8 text-sm">
                <li>
                  The <a href="#colorways" class="link">Colorways</a> and
                  <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >
                  endpoints also return
                  <span class="code px-2">multipleVersions</span> for a colorway
                  that has
                  <a
                    href="/documentation/colors-and-yarn#multiple-versions"
                    target="_blank"
                    class="link">multiple versions</a
                  >
                  (the same name with another hex), and
                  <span class="code px-2">added</span> for one added apart from its
                  source's other colorways.
                </li>
              </ul>
              <p>
                {new Date('2026-12-14').toLocaleDateString(undefined, {
                  timeZone: 'UTC',
                })} - added parameter:
              </p>
              <ul class="list-disc pl-8 text-sm">
                <li>
                  The <a href="#colorways" class="link">Colorways</a> and
                  <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >
                  endpoints also return
                  <span class="code px-2">unlisted</span> and
                  <span class="code px-2">unlistedDate</span> for a colorway
                  that is
                  <a
                    href="/documentation/colors-and-yarn#unlisted"
                    target="_blank"
                    class="link">unlisted</a
                  > (no longer on its webpage, though the webpage still works).
                </li>
              </ul>
              <p>
                {new Date('2026-04-09').toLocaleDateString(undefined, {
                  timeZone: 'UTC',
                })} - v3 released. Compared to the previous version, the changes are:
              </p>
              <ul class="list-disc pl-8 text-sm">
                <li>
                  For the <a href="#colorways" class="link">Colorways</a>
                  endpoint, the default behavior of the
                  <span class="code px-2">name</span>
                  parameter is now 'contains' instead of 'exact match'. So for example,
                  a request with
                  <span class="code px-2">?name=blue</span> will now return all colorways
                  with 'blue' in the name, instead of only colorways with the exact
                  name 'blue'.
                </li>
                <li>
                  The <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >
                  endpoint also accepts a <span class="code px-2">name</span> parameter
                  to filter the results by colorway name.
                </li>
                <li>
                  The <a href="#colorways" class="link">Colorways</a> and
                  <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >
                  endpoints accept an optional
                  <span class="code px-2">exactName</span> parameter for exact matching.
                </li>
                <li>
                  The <a href="#colorways" class="link">Colorways</a>,
                  <a href="#find-yarn-by-color" class="link"
                    >Find Yarn by Color</a
                  >, and <a href="#yarns" class="link">Yarns</a> endpoints now
                  return <span class="code px-2">unavailable</span> and
                  <span class="code px-2">unavailableDate</span>
                  if the
                  <a
                    href="/documentation/colors-and-yarn#link-unavailable"
                    target="_blank"
                    class="link">yarn link is no longer available</a
                  >.
                </li>
              </ul>
            {/if}
          </section>

          <section
            id="making-a-request"
            class="flex scroll-mt-[58px] flex-col gap-2"
          >
            <h3 class="text-xl font-bold">Making a Request</h3>
            <p>This is the base URL for all endpoints:</p>
            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              https://yarn-colorways.p.rapidapi.com/{selectedVersion.value}
            </p>

            <p>Include the following headers:</p>
            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`"X-RapidAPI-Key": "your-rapidapi-key"
"X-RapidAPI-Host": "yarn-colorways.p.rapidapi.com"`}
            </p>
            <p>
              All requests should use the <span class="code px-2">GET</span> method.
            </p>
          </section>

          <section
            id="reading-a-response"
            class="flex scroll-mt-[58px] flex-col gap-2"
          >
            <h3 class="text-xl font-bold">Reading a Response</h3>
            <p>
              A successful response will return a JSON object that contains two
              properties: <span class="font-bold">meta</span>
              and
              <span class="font-bold">data</span>. The meta object provides
              general information about the data. The data property is an array
              that contains the actual data output.
            </p>
            <p>
              Here's an example of a successful response from the <a
                href="#colorways"
                class="link">/colorways</a
              > endpoint.
            </p>
            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`{
      "meta": {
          "limit": 50, // the maximum number of results
          "offset": 0, // the starting index of the results
          "total": 6743 // the total number of results
      },
      "data": [
          {
              "name": "Olive"
              "hex": "#665e3f"
              "brandId": "bernat"
              "brandName": "Bernat"
              "yarnId": "blanket"
              "yarnName": "Blanket"
              "yarnWeightId": 'sb'
              "dateAccessed": "2024-01-19"
              "href": "https://www.yarnspirations.com/products/bernat-blanket-yarn-300g-10-5oz-1"
          },
          ...
      ]
  }`}
            </p>
            <p>
              If you encouter an error, look at the <a
                href="#status-codes"
                class="link">Status Codes</a
              >
              to find out why.
            </p>
          </section>

          <h2 class="text-2xl font-bold" id="endpoints">Endpoints</h2>

          <section
            id="find-yarn-by-color"
            class="card bg-surface-200 dark:bg-surface-800 flex scroll-mt-[58px] flex-col gap-2 p-4"
          >
            <h3 class="text-xl font-bold">Find Yarn by Color</h3>
            <p>Get best-matching yarn colorways for a specified color.</p>

            <p>
              <span class="font-bold">Method</span>
              <span class="code px-2">GET</span>
            </p>
            <p>
              <span class="font-bold">URL</span>
              <span class="code px-2">/match/[color]</span>
            </p>

            <p class="font-bold">Parameters</p>
            <p>
              When calling this endpoint, refer to the following parameters.
            </p>
            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>color</td>
                    <td
                      >An HTML hex color code, or any string that can be
                      correctly parsed as a color by
                      <a
                        href="https://gka.github.io/chroma.js/"
                        target="_blank"
                        class="link">chroma.js</a
                      >
                      (just make sure the string is URL encoded).</td
                    >
                    <td>String</td>
                    <td><span class="">Yes</span></td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  {#if selectedVersion.value === 'v3'}
                    <tr>
                      <td>name</td>
                      <td
                        >A colorway name, or a comma-separated list of colorway
                        names to filter the results by. Text case is ignored. By
                        default, it performs a partial (containing) match, so
                        for example <span class="code px-2">blue</span> will include
                        'Royal Blue' and 'Dark Blue'.</td
                      >
                      <td>String</td>
                      <td>No</td>
                      <td><span class="italic">undefined</span></td>
                    </tr>
                    <tr>
                      <td>exactName</td>
                      <td
                        >Set to <span class="code px-2">true</span> to require an
                        exact match instead of a partial match for the name parameter.</td
                      >
                      <td>Boolean</td>
                      <td>No</td>
                      <td><span class="code px-2">false</span></td>
                    </tr>
                  {/if}
                  <tr>
                    <td>brand</td>
                    <td
                      >A <a href="#brands" class="link">brand ID or name</a>, or
                      a comma-separated list of brand IDs or brand names to
                      filter the results by.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>yarn</td>
                    <td
                      >A <a href="#yarns" class="link">yarn ID or name</a>, or a
                      comma-separated list of yarn IDs or yarn names to filter
                      the results by.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>weight</td>
                    <td
                      >A <a href="#yarn-weights" class="link"
                        >yarn weight ID or name</a
                      >.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>limit</td>
                    <td
                      >The maximum number of yarn colorways to include in the
                      results. Maximum is
                      <span class="code px-2">250</span>.</td
                    >
                    <td>Number</td>
                    <td>No</td>
                    <td><span class="code px-2">50</span></td>
                  </tr>
                  <tr>
                    <td>offset</td>
                    <td>The starting index of the data to return.</td>
                    <td>Number</td>
                    <td>No</td>
                    <td><span class="code px-2">0</span></td>
                  </tr>
                  <tr>
                    <td>threshold</td>
                    <td
                      >The minimum percentage amount the yarn colorway must
                      match the supplied color, between
                      <span class="code px-2">0</span>
                      and
                      <span class="code px-2">100</span>.</td
                    >
                    <td>Number</td>
                    <td>No</td>
                    <td><span class="code px-2">75</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p class="font-bold">Examples</p>

            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`// get colorways matching an HTML hex code without the # hash 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/match/665e3f 

// get colorways matching a URL encoded HTML hex code #665e3f
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/match/%23665e3f 

// get colorways matching a standard HTML color name 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/match/green 

// get colorways matching a URL encoded RGB color code rgb(102,94,63)
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/match/rgb%28102%2C94%2C63%29

// get matches only from a specified brand and yarn
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/match/665e3f?brand=cascade&yarn=anchor_bay`}

              {#if selectedVersion.value === 'v3'}
                {`

// get matches by name
GET https://yarn-colorways.p.rapidapi.com/v3/match/665e3f?name=blue`}
              {/if}
            </p>

            <p class="font-bold">Response</p>

            <p>
              A successful response's <span class="font-bold">data</span> property
              will contain an array of colorway objects with the following properties:
            </p>

            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>name</td>
                    <td>The name of the colorway.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>hex</td>
                    <td>The HTML hex color code of the colorway.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnId</td>
                    <td>The ID of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnName</td>
                    <td>The name of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnWeightId</td>
                    <td>The id of the yarn weight.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandId</td>
                    <td>The ID of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandName</td>
                    <td>The name of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>dateAccessed</td>
                    <td
                      >YYYY-MM-DD date when the colorway was added to the
                      database.</td
                    >
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>href</td>
                    <td>The webpage where the colorway was found.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>delta</td>
                    <td
                      >The calculated difference between the specified color and
                      the yarn colorway hex, between 0 (most similar) and 100
                      (most different).</td
                    >
                    <td>Number</td>
                  </tr>
                  <tr>
                    <td>percentMatch</td>
                    <td
                      >The percentage that the supplied color matches the
                      colorway hex, rounded down to the nearest integer.</td
                    >
                    <td>Number</td>
                  </tr>
                  {#if selectedVersion.value === 'v3'}
                    <tr>
                      <td>unavailable</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>unavailableDate</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. The YYYY-MM-DD date when the
                        colorway's yarn was marked as unavailable. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>String</td>
                    </tr>
                    <tr>
                      <td>unlisted</td>
                      <td
                        >This property is only returned if the colorway's
                        webpage still works but no longer lists it. See <a
                          href="/documentation/colors-and-yarn#unlisted"
                          class="link"
                          target="_blank">unlisted colorways</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>unlistedDate</td>
                      <td
                        >This property is only returned with unlisted. The
                        YYYY-MM-DD date when the colorway was found missing from
                        its webpage.</td
                      >
                      <td>String</td>
                    </tr>
                    <tr>
                      <td>shade</td>
                      <td
                        >This property is only returned if it's known. The shade
                        number the maker or shop gives the colorway, as text
                        ("09", "2178-01"). Some names have the number in them
                        too.</td
                      >
                      <td>String</td>
                    </tr>
                    <tr>
                      <td>multipleVersions</td>
                      <td
                        >This property is only returned if the yarn has this
                        colorway more than once, with the same name and another
                        hex. See <a
                          href="/documentation/colors-and-yarn#multiple-versions"
                          class="link"
                          target="_blank">multiple versions</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>added</td>
                      <td
                        >This property is only returned if the colorway was
                        added apart from its source's other colorways. The
                        YYYY-MM-DD date when it was added.</td
                      >
                      <td>String</td>
                    </tr>
                  {/if}
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="colorways"
            class="card bg-surface-200 dark:bg-surface-800 flex scroll-mt-[58px] flex-col gap-2 p-4"
          >
            <h3 class="text-xl font-bold">Colorways</h3>
            <p>Get yarn colorways.</p>

            <p>
              <span class="font-bold">Method</span>
              <span class="code px-2">GET</span>
            </p>
            <p>
              <span class="font-bold">URL</span>
              <span class="code px-2">/colorways</span>
            </p>

            <p class="font-bold">Parameters</p>
            <p>
              When calling this endpoint, refer to the following parameters.
            </p>
            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>color</td>
                    <td
                      >An HTML hex color code, or any string that can be
                      correctly parsed as a color by
                      <a
                        href="https://gka.github.io/chroma.js/"
                        target="_blank"
                        class="link">chroma.js</a
                      >
                      (just make sure the string is URL encoded).</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  {#if selectedVersion.value === 'v1'}
                    <tr>
                      <td>name</td>
                      <td>Any colorway name. Text case is ignored.</td>
                      <td>String</td>
                      <td>No</td>
                      <td><span class="italic">undefined</span></td>
                    </tr>
                  {:else if selectedVersion.value === 'v3'}
                    <tr>
                      <td>name</td>
                      <td
                        >A colorway name, or a comma-separated list of colorway
                        names to filter the results by. Text case is ignored. By
                        default, it performs a partial (containing) match, so
                        for example <span class="code px-2">blue</span> will include
                        'Royal Blue' and 'Dark Blue'.</td
                      >
                      <td>String</td>
                      <td>No</td>
                      <td><span class="italic">undefined</span></td>
                    </tr>
                    <tr>
                      <td>exactName</td>
                      <td
                        >Set to <span class="code px-2">true</span> to require an
                        exact match instead of a partial match for the name parameter.</td
                      >
                      <td>Boolean</td>
                      <td>No</td>
                      <td><span class="code px-2">false</span></td>
                    </tr>
                  {/if}
                  <tr>
                    <td>brand</td>
                    <td
                      >A <a href="#brands" class="link">brand ID or name</a>, or
                      a comma-separated list of brand IDs or brand names to
                      filter the results by.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>yarn</td>
                    <td
                      >A <a href="#yarns" class="link">yarn ID or name</a>, or a
                      comma-separated list of yarn IDs or yarn names to filter
                      the results by.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>weight</td>
                    <td
                      >A <a href="#yarn-weights" class="link"
                        >yarn weight ID or name</a
                      >.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                  <tr>
                    <td>limit</td>
                    <td
                      >The maximum number of yarn colorways to include in the
                      results. Maximum is 250.</td
                    >
                    <td>Number</td>
                    <td>No</td>
                    <td><span class="code px-2">50</span></td>
                  </tr>
                  <tr>
                    <td>offset</td>
                    <td>The starting index of the data to return.</td>
                    <td>Number</td>
                    <td>No</td>
                    <td><span class="code px-2">0</span></td>
                  </tr>
                  <tr>
                    <td>sortBy</td>
                    <td
                      >The property to sort the results by. Accepted values are
                      <span class="code px-2">default</span>,
                      <span class="code px-2">lightness</span>, or
                      <span class="code px-2">name</span>.
                    </td>
                    <td>String</td>
                    <td>No</td>
                    <td><span class="code px-2">default</span></td>
                  </tr>
                  <tr>
                    <td>direction</td>
                    <td
                      >The direction to sort the results. Accepted values are
                      <span class="code px-2">ASC</span>
                      (ascending) or
                      <span class="code px-2">DESC</span>
                      (descending).
                    </td>
                    <td>String</td>
                    <td>No</td>
                    <td><span class="code px-2">ASC</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p class="font-bold">Example</p>

            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`// get all colorways 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/colorways

// get all colorways from a specified brand and yarn, sorted by lightest-to-darkest 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/colorways?brand=premire&yarn=afternoon_cotton&sortBy=lightness

// get all colorways with a specified name 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/colorways?name=peach`}
            </p>

            <p class="font-bold">Response</p>

            <p>
              A successful response's <span class="font-bold">data</span> property
              will contain an array of colorway objects with the following properties:
            </p>

            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>name</td>
                    <td>The name of the colorway.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>hex</td>
                    <td>The HTML hex color code of the colorway.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnId</td>
                    <td>The ID of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnName</td>
                    <td>The name of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnWeightId</td>
                    <td>The id of the yarn weight.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandId</td>
                    <td>The ID of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandName</td>
                    <td>The name of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>dateAccessed</td>
                    <td
                      >YYYY-MM-DD date when the colorway was added to the
                      database.</td
                    >
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>href</td>
                    <td>The webpage where the colorway was found.</td>
                    <td>String</td>
                  </tr>
                  {#if selectedVersion.value === 'v3'}
                    <tr>
                      <td>unavailable</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>unavailableDate</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. The YYYY-MM-DD date when the
                        colorway's yarn was marked as unavailable. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>String</td>
                    </tr>
                    <tr>
                      <td>unlisted</td>
                      <td
                        >This property is only returned if the colorway's
                        webpage still works but no longer lists it. See <a
                          href="/documentation/colors-and-yarn#unlisted"
                          class="link"
                          target="_blank">unlisted colorways</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>unlistedDate</td>
                      <td
                        >This property is only returned with unlisted. The
                        YYYY-MM-DD date when the colorway was found missing from
                        its webpage.</td
                      >
                      <td>String</td>
                    </tr>
                    <tr>
                      <td>multipleVersions</td>
                      <td
                        >This property is only returned if the yarn has this
                        colorway more than once, with the same name and another
                        hex. See <a
                          href="/documentation/colors-and-yarn#multiple-versions"
                          class="link"
                          target="_blank">multiple versions</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>added</td>
                      <td
                        >This property is only returned if the colorway was
                        added apart from its source's other colorways. The
                        YYYY-MM-DD date when it was added.</td
                      >
                      <td>String</td>
                    </tr>
                  {/if}
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="brands"
            class="card bg-surface-200 dark:bg-surface-800 flex scroll-mt-[58px] flex-col gap-2 p-4"
          >
            <h3 class="text-xl font-bold">Brands</h3>
            <p>
              Get all brand IDs and names, useful to filter <a
                href="#find-yarn-by-color"
                class="link">/match</a
              >
              or
              <a href="#colorways" class="link">/colorways</a> results.
            </p>

            <p>
              <span class="font-bold">Method</span>
              <span class="code px-2">GET</span>
            </p>
            <p>
              <span class="font-bold">URL</span>
              <span class="code px-2">/brands</span>
            </p>

            <p class="font-bold">Parameters</p>
            <p>There are no parameters when calling this request.</p>

            <p class="font-bold">Example</p>

            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`// get all brands 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/brands`}
            </p>

            <p class="font-bold">Response</p>

            <p>
              A successful response's <span class="font-bold">data</span> property
              will contain an array of brand objects with the following properties:
            </p>

            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>brandName</td>
                    <td>The name of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandId</td>
                    <td>The ID of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarns</td>
                    <td>The number of yarns in this brand.</td>
                    <td>Number</td>
                  </tr>
                  <tr>
                    <td>colorways</td>
                    <td>The number of colorways in this brand.</td>
                    <td>Number</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="yarns"
            class="card bg-surface-200 dark:bg-surface-800 flex scroll-mt-[58px] flex-col gap-2 p-4"
          >
            <h3 class="text-xl font-bold">Yarns</h3>
            <p>
              Get all yarn IDs and names, useful to filter <a
                href="#find-yarn-by-color"
                class="link">/match</a
              >
              or
              <a href="#colorways" class="link">/colorways</a> results.
            </p>

            <p>
              <span class="font-bold">Method</span>
              <span class="code px-2">GET</span>
            </p>
            <p>
              <span class="font-bold">URL</span>
              <span class="code px-2">/yarns</span>
            </p>

            <p class="font-bold">Parameters</p>
            <p>
              When calling this endpoint, refer to the following parameters.
            </p>
            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>brand</td>
                    <td
                      >The brand ID or name, or a comma-separated list of brand
                      IDs or brand names to filter the results by.</td
                    >
                    <td>String</td>
                    <td>No</td>
                    <td><span class="italic">undefined</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p class="font-bold">Example</p>

            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`// get all yarns 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/yarns

// filter by brand 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/yarns?brand=hobbii 

// filter by multiple brands 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/yarns?brand=bernat,loops_and_threads,plymouth_yarn`}
            </p>

            <p class="font-bold">Response</p>

            <p>
              A successful response's <span class="font-bold">data</span> property
              will contain an array of yarn objects with the following properties:
            </p>

            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>brandName</td>
                    <td>The name of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>brandId</td>
                    <td>The ID of the brand.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnId</td>
                    <td>The ID of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnName</td>
                    <td>The name of the yarn.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarnWeightId</td>
                    <td>The id of the yarn weight.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>colorways</td>
                    <td>The number of colorways in this yarn.</td>
                    <td>Number</td>
                  </tr>
                  {#if selectedVersion.value === 'v3'}
                    <tr>
                      <td>unavailable</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>Boolean</td>
                    </tr>
                    <tr>
                      <td>unavailableDate</td>
                      <td
                        >This property is only returned if the yarn link is no
                        longer available. The YYYY-MM-DD date when the
                        colorway's yarn was marked as unavailable. See <a
                          href="/documentation/colors-and-yarn#link-unavailable"
                          class="link"
                          target="_blank">yarn link unavailable</a
                        > for more information.</td
                      >
                      <td>String</td>
                    </tr>
                  {/if}
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="yarn-weights"
            class="card bg-surface-200 dark:bg-surface-800 flex scroll-mt-[58px] flex-col gap-2 p-4"
          >
            <h3 class="text-xl font-bold">Yarn Weights</h3>
            <p>
              Get all yarn weight IDs and names, useful to filter <a
                href="#find-yarn-by-color"
                class="link">/match</a
              >
              or
              <a href="#colorways" class="link">/colorways</a> results.
            </p>

            <p>
              <span class="font-bold">Method</span>
              <span class="code px-2">GET</span>
            </p>
            <p>
              <span class="font-bold">URL</span>
              <span class="code px-2">/weights</span>
            </p>

            <p class="font-bold">Parameters</p>
            <p>There are no parameters when calling this request.</p>

            <p class="font-bold">Example</p>

            <p class="pre rounded-tile w-fit max-w-full font-mono break-all">
              {`// get all yarn weights 
GET https://yarn-colorways.p.rapidapi.com/${selectedVersion.value}/weights`}
            </p>

            <p class="font-bold">Response</p>

            <p>
              A successful response's <span class="font-bold">data</span> property
              will contain an array of yarn weight objects with the following properties:
            </p>

            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Description</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr>
                    <td>id</td>
                    <td>The id of the yarn weight.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>name</td>
                    <td>The name of the yarn weight.</td>
                    <td>String</td>
                  </tr>
                  <tr>
                    <td>yarns</td>
                    <td>The number of yarns in this weight</td>
                    <td>String</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="status-codes"
            class="flex scroll-mt-[58px] flex-col gap-2"
          >
            <h2 class="text-xl font-bold">Status Codes</h2>
            <p>Responses will have one of the following status codes:</p>
            <div class="max-w-[80vw] overflow-scroll sm:max-w-[90vw]">
              <table
                class="border-surface-300-700 rounded-container w-full border-separate border-spacing-0 overflow-hidden border"
              >
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody
                  class="[&>tr:nth-child(odd)]:bg-surface-50 [&>tr:nth-child(odd)]:dark:bg-surface-950 [&>tr:nth-child(even)]:bg-surface-100 [&>tr:nth-child(even)]:dark:bg-surface-900"
                >
                  <tr><td>200</td><td>Success: All is fine</td></tr>

                  <tr>
                    <td>400</td>
                    <td>Bad Request: Please check the query parameters</td>
                  </tr>
                  <tr>
                    <td>401</td>
                    <td>Unauthorized: Make sure to send a valid RapidAPI key</td
                    >
                  </tr>
                  <tr>
                    <td>403</td>
                    <td
                      >Forbidden: You're not allowed to access this endpoint</td
                    >
                  </tr>
                  <tr>
                    <td>404</td>
                    <td>Not Found: This endpoint doesn't exist</td>
                  </tr>
                  <tr>
                    <td>429</td>
                    <td>Too Many Requests: You've exceeded the quota</td>
                  </tr>
                  <tr>
                    <td>503</td>
                    <td
                      >Service Temporarily Unavailable: The API is currently
                      down</td
                    >
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <div class="flex flex-col gap-4">
            <h2
              class="scroll-mt-[58px] text-2xl font-bold"
              id="terms-and-license"
            >
              Terms & License
            </h2>
            <section class="mt-2 flex flex-col gap-2 lg:mt-0">
              <p class="">
                Data is provided under the terms of the <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  class="link"
                  >CC BY 4.0 DEED Attribution 4.0 International license</a
                >.
              </p>
              <div class="">
                <p>You are free to:</p>
                <p class="ml-4">
                  <span class="font-bold">Share</span> — copy and redistribute the
                  material in any medium or format for any purpose, even commercially.
                </p>
                <p class="ml-4">
                  <span class="font-bold">Adapt</span> — remix, transform, and build
                  upon the material for any purpose, even commercially.
                </p>

                <p class="mt-4">Under the following terms:</p>
                <p class="ml-4">
                  <span class="font-bold">Attribution</span>
                  — You must give appropriate credit, provide a link to
                  <a
                    href="https://creativecommons.org/licenses/by/4.0/"
                    target="_blank"
                    class="link">this license</a
                  >, and indicate if changes were made. You may do so in any
                  reasonable manner, but not in any way that suggests the
                  licensor endorses you or your use.
                </p>
              </div>
              <p class="font-bold">Example Attribution:</p>
              <p
                class=" preset-tonal-tertiary rounded-container w-fit max-w-[90vw] p-4 break-all"
              >
                Yarn colorways from
                <a href={PUBLIC_BASE_URL} target="_blank" class="link"
                  >{PUBLIC_BASE_DOMAIN_NAME}</a
                >
                licensed under
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  class="link">CC BY 4.0 DEED</a
                >.
              </p>
              <p class="">
                HTML hex colors are approximations of fiber colors. Real yarn
                colors will look different than what’s on a screen. Any
                trademarked yarn or colorway details are owned by their
                respective companies.
              </p>
              <p class="">
                The data is provided “as is” and without any guarantees of
                quality, performance, or suitability for any purpose.
              </p>
            </section>
          </div>
        </div>
        <div
          class="sticky top-16 hidden h-auto w-1/5 min-w-[200px] self-start sm:inline-block"
        >
          <div class=" max-h-[90svh] overflow-auto pb-20">
            {@render tableOfContents()}
          </div>
        </div>
      </div>
    </main>
  {/snippet}
</AppShell>

<style>
  table th,
  table td {
    padding: 8px;
  }
</style>

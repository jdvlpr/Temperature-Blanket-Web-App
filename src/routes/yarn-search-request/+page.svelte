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

<!-- Request Yarn Colorways, or Suggest a Correction for one catalog colorway
(correctionHref: ?correct=<brandId>-<yarnId>&hex=…&name=…, from its ⋮ menu). -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { PUBLIC_BASE_DOMAIN_NAME, PUBLIC_BASE_URL } from '$app/env/public';
  import AppShell from '#lib/components/AppShell.svelte';
  import { swatchClass } from '#lib/components/yarn-colorways/colorway-utils.js';
  import Turnstile from '#lib/components/Turnstile.svelte';
  import { PAGE, PAGE_TEXT } from '#lib/constants/class-constants.js';
  import {
    ensureYarnData,
    getColorwaysWithAffiliateLinks,
  } from '#lib/data/yarns/colorways.svelte.js';
  import { sendForm } from '#lib/forms/send-form.js';
  import {
    COLORWAY_PROBLEMS,
    mailtoHref,
    YARN_REQUEST_MAX,
    yarnRequestSubject,
    yarnRequestText,
    type ColorwayProblem,
    type YarnRequest,
  } from '#lib/forms/yarn-request.js';
  import type { Color } from '#lib/types/yarn-types.js';
  import { stringToBrandAndYarnDetails } from '#lib/utils/yarn-utils.js';
  import {
    ArrowLeftIcon,
    CircleCheckIcon,
    CircleMinusIcon,
    LoaderCircleIcon,
  } from '@lucide/svelte';
  import { onMount } from 'svelte';

  let brandName = $state('');
  let yarnName = $state('');
  let colorwayName = $state('');
  let webAddress = $state('');
  let comments = $state('');
  let email = $state('');
  let honey = $state('');
  let turnstile = $state<Turnstile>();
  let problem = $state<ColorwayProblem | null>(null);

  /** The colorway a correction is about */
  let correcting = $state<Color | null>(null);
  let loading = $state(false);
  let sending = $state(false);
  let failed = $state<string | null>(null);

  let asked = $derived(COLORWAY_PROBLEMS.find((p) => p.value === problem));
  /** What a correction still needs before it can be sent */
  let missing = $derived(
    !correcting
      ? ''
      : !problem
        ? 'Choose what’s wrong to send this.'
        : asked?.required && !comments.trim()
          ? `Answer “${asked.ask}” to send this.`
          : '',
  );
  let title = $derived(
    correcting ? 'Suggest a Correction' : 'Request Yarn Colorways',
  );

  let request = $derived<YarnRequest>(
    correcting
      ? {
          kind: 'correction',
          brandName: correcting.brandName ?? '',
          yarnName: correcting.yarnName ?? '',
          colorway: correcting.name
            ? `${correcting.name} (${correcting.hex})`
            : (correcting.hex ?? ''),
          webAddress: correcting.variant_href || correcting.href || '',
          problem,
          comments,
          email,
        }
      : {
          kind: 'new',
          brandName,
          yarnName,
          colorway: colorwayName,
          webAddress,
          problem: null,
          comments,
          email,
        },
  );

  // The page is prerendered, so its address is read in the browser
  onMount(async () => {
    const params = new URLSearchParams(location.search);
    const yarn = params.get('correct');
    if (!yarn) return;
    loading = true;
    try {
      await ensureYarnData();
      const { brandId, yarnId } = stringToBrandAndYarnDetails(yarn);
      const hex = `#${params.get('hex')}`.toLowerCase();
      const name = params.get('name');
      const matches = getColorwaysWithAffiliateLinks().filter(
        (c) =>
          c.brandId === brandId &&
          c.yarnId === yarnId &&
          c.hex?.toLowerCase() === hex,
      );
      correcting = matches.find((c) => c.name === name) ?? matches[0] ?? null;
    } catch {
      // The yarn list didn't load: the request form still works
    } finally {
      loading = false;
    }
  });

  async function send(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    sending = true;
    failed = null;
    const { kind, ...answers } = request;
    failed = await sendForm(
      {
        form: kind === 'correction' ? 'yarn-correction' : 'yarn-request',
        ...answers,
        _honey: honey,
      },
      turnstile,
    );
    sending = false;
    if (!failed) await goto('/yarn-search-request/thank-you');
  }
</script>

<svelte:head>
  <title>Request Yarn Colorways</title>
  <meta
    name="description"
    content="Request yarn colorways to be added to the site."
  />

  <meta property="og:title" content="Request Yarn Colorways" />

  <meta
    property="og:description"
    content="Request yarn colorways to be added to the site."
  />
  <meta property="og:url" content="{PUBLIC_BASE_URL}/yarn-search-request" />
  <meta property="og:type" content="website" />
</svelte:head>

<AppShell pageName={title}>
  {#snippet main()}
    <main class={[PAGE, PAGE_TEXT, 'mb-4 flex flex-col gap-4 lg:mt-4']}>
      <a
        href="/contact"
        class="btn hover:preset-tonal-surface w-fit max-lg:mt-2"
        ><ArrowLeftIcon /> Contact</a
      >

      <h2 class="h2 text-gradient">{title}</h2>
      {#if !correcting && !loading}
        <div
          class="rounded-container bg-surface-50-950 flex flex-wrap items-end justify-center gap-2 p-4 text-left"
        >
          <p>
            Making a request for a yarn to be included in the search results
            does not guarantee its inclusion. Requests will be processed based
            the order the request was received, the availability of the yarn,
            and the web app developer’s schedule.
          </p>
          <div class="flex flex-wrap gap-2">
            <div class="card flex flex-col gap-2 p-4">
              <p class="font-bold">Do Request</p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> Yarn with solid or single-color colorways
              </p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> Yarn for which a public webpage featuring images and names of every
                colorway is available
              </p>
              <p>
                <CircleCheckIcon
                  class="inline"
                  style="color:var(--color-success-500)"
                /> A suggestion for correcting or updating existing yarn colorways
                on temperature-blanket.com
              </p>
            </div>
            <div class="card flex flex-col gap-2 p-4">
              <p class="font-bold">Do Not Request</p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Yarn with all variegated or multi-colored colorways*
              </p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Custom-dyed yarn
              </p>
              <p>
                <CircleMinusIcon
                  class="inline"
                  style="color:var(--color-error-500)"
                /> Yarn which is only available for a limited time or in limited quantities
              </p>
            </div>
          </div>
          <p class="text-sm">
            *Variegated colorways cannot be processed; only yarn colorways of a
            single color can be included in the search results. If a yarn has
            variegated colorways as well as solid colorways, only solid
            colorways will be considered.
          </p>
        </div>
      {/if}

      {#if loading}
        <p class="flex items-center gap-2" role="status">
          <LoaderCircleIcon class="animate-spin" aria-hidden="true" /> Loading…
        </p>
      {:else}
        <form
          method="POST"
          onsubmit={send}
          class="m-2 mb-4 flex flex-col gap-4 text-left"
        >
          {#if correcting}
            <div class="flex items-center gap-3">
              <span
                class={swatchClass}
                style="background:{correcting.hex}"
                aria-hidden="true"
              ></span>
              <div class="min-w-0">
                <p class="font-bold break-words">
                  {correcting.name || correcting.hex}
                </p>
                <p class="text-sm break-words">
                  {correcting.brandName} - {correcting.yarnName}
                </p>
              </div>
            </div>

            <fieldset class="flex flex-col gap-2">
              <legend class="mb-2 font-bold">What’s wrong?</legend>
              {#each COLORWAY_PROBLEMS as option (option.value)}
                <label class="flex items-center gap-2">
                  <input
                    type="radio"
                    class="radio"
                    name="problem"
                    value={option.value}
                    bind:group={problem}
                    required
                  />
                  {option.label}
                </label>
              {/each}
            </fieldset>

            {#if asked}
              <div class="flex flex-col items-start gap-1">
                <label for="comments" class="label"
                  >{asked.ask}{asked.required ? '' : ' (optional)'}</label
                >
                {#if asked.hint}
                  <p id="comments-hint" class="text-sm">{asked.hint}</p>
                {/if}
                <textarea
                  id="comments"
                  class="textarea"
                  rows="3"
                  bind:value={comments}
                  maxlength={YARN_REQUEST_MAX.comments}
                  required={asked.required}
                  aria-describedby={asked.hint ? 'comments-hint' : undefined}
                ></textarea>
              </div>
            {/if}
          {:else}
            <div class="flex flex-col items-start gap-1">
              <label for="brand-name" class="label">Brand Name</label>
              <p id="brand-name-hint" class="text-sm">
                For example, Red Heart.
              </p>
              <input
                id="brand-name"
                class="input"
                type="text"
                bind:value={brandName}
                maxlength={YARN_REQUEST_MAX.name}
                aria-describedby="brand-name-hint"
                required
              />
            </div>

            <div class="flex flex-col items-start gap-1">
              <label for="yarn-name" class="label">Yarn Name</label>
              <p id="yarn-name-hint" class="text-sm">
                The yarn’s name, not the color. For example, Super Saver.
              </p>
              <input
                id="yarn-name"
                class="input"
                type="text"
                bind:value={yarnName}
                maxlength={YARN_REQUEST_MAX.name}
                aria-describedby="yarn-name-hint"
                required
              />
            </div>

            <div class="flex flex-col items-start gap-1">
              <label for="colorway-name" class="label"
                >Colorway (optional)</label
              >
              <p id="colorway-name-hint" class="text-sm">
                If you need a certain color. For example, Petal Pink. Leave it
                empty for the whole yarn.
              </p>
              <input
                id="colorway-name"
                class="input"
                type="text"
                bind:value={colorwayName}
                maxlength={YARN_REQUEST_MAX.name}
                aria-describedby="colorway-name-hint"
              />
            </div>

            <div class="flex flex-col items-start gap-1">
              <label for="web-address" class="label">Web Address</label>
              <p id="web-address-hint" class="text-sm">
                Please include a URL to the brand's own webpage for the yarn.
                The webpage should contain the yarn's details including images
                and names of its colorways.
              </p>
              <input
                id="web-address"
                class="input"
                type="url"
                bind:value={webAddress}
                maxlength={YARN_REQUEST_MAX.webAddress}
                placeholder="https://"
                aria-describedby="web-address-hint"
                required
              />
            </div>

            <div class="flex flex-col items-start gap-1">
              <label for="comments" class="label"
                >Other Comments (optional)</label
              >
              <textarea
                id="comments"
                class="textarea"
                rows="3"
                bind:value={comments}
                maxlength={YARN_REQUEST_MAX.comments}></textarea>
            </div>
          {/if}

          <div class="flex flex-col items-start gap-1">
            <label for="your-email" class="label"
              >Your email (if you want a reply)</label
            >
            <input
              id="your-email"
              class="input"
              type="email"
              bind:value={email}
              maxlength={YARN_REQUEST_MAX.email}
              autocomplete="email"
            />
          </div>

          <!-- Only a bot sees and fills this in -->
          <input
            type="text"
            bind:value={honey}
            class="hidden"
            tabindex="-1"
            autocomplete="off"
            aria-hidden="true"
          />

          <Turnstile bind:this={turnstile} />

          {#if failed}
            <p class="text-error-700-300" role="alert">
              {failed} Or
              <!-- eslint-disable svelte/no-navigation-without-resolve -- mailto -->
              <a
                href={mailtoHref(
                  `hello@${PUBLIC_BASE_DOMAIN_NAME}`,
                  yarnRequestSubject(request),
                  yarnRequestText(request),
                )}
                class="link">email it instead</a
              >.
              <!-- eslint-enable svelte/no-navigation-without-resolve -->
            </p>
          {/if}

          {#if missing}
            <p id="missing" class="text-sm">{missing}</p>
          {/if}

          <button
            class="btn preset-filled-primary-500 w-fit shadow-sm"
            type="submit"
            disabled={sending || !!missing}
            aria-describedby={missing ? 'missing' : undefined}
          >
            {#if sending}
              <LoaderCircleIcon class="animate-spin" aria-hidden="true" />
            {/if}
            {correcting ? 'Send Correction' : 'Send Yarn Request'}
          </button>

          <p>Expect up to a few weeks for your request to be processed.</p>
        </form>
      {/if}
    </main>
  {/snippet}
</AppShell>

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

<!-- The yarn request form's fields, or Suggest a Correction's for one catalog
colorway (`correcting`). On /yarn-search-request, and in a dialog
(CorrectionDialog), where `oncancel` gives it the dialog's footer. -->
<script lang="ts">
  import { colorwayTitle } from '#lib/utils/colorway-name.js';
  import ColorwayName from '#lib/components/ColorwayName.svelte';
  import { PUBLIC_BASE_DOMAIN_NAME } from '$app/env/public';
  import DialogFooter from '#lib/components/modals/DialogFooter.svelte';
  import Turnstile from '#lib/components/Turnstile.svelte';
  import { swatchClass } from '#lib/components/yarn-colorways/colorway-utils.js';
  import {
    BTN_PRIMARY,
    BTN_SECONDARY,
  } from '#lib/constants/class-constants.js';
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
  import { LoaderCircleIcon } from '@lucide/svelte';

  interface Props {
    /** The colorway a correction is about; null for a yarn request */
    correcting?: Color | null;
    /** It's sent */
    onsent: () => void;
    /** In a dialog: its Cancel button */
    oncancel?: () => void;
  }

  let { correcting = null, onsent, oncancel }: Props = $props();

  const uid = $props.id();

  let brandName = $state('');
  let yarnName = $state('');
  let colorwayName = $state('');
  let webAddress = $state('');
  let comments = $state('');
  let email = $state('');
  let honey = $state('');
  let turnstile = $state<Turnstile>();
  let problem = $state<ColorwayProblem | null>(null);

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

  let request = $derived<YarnRequest>(
    correcting
      ? {
          kind: 'correction',
          brandName: correcting.brandName ?? '',
          yarnName: correcting.yarnName ?? '',
          colorway: correcting.name
            ? `${colorwayTitle(correcting)} (${correcting.hex})`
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
    if (!failed) onsent();
  }
</script>

<form
  method="POST"
  onsubmit={send}
  class={['flex flex-col gap-4 text-left', oncancel ? 'px-4 pt-2' : 'm-2 mb-4']}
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
          <ColorwayName color={correcting} />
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
        <label for="{uid}-comments" class="label"
          >{asked.ask}{asked.required ? '' : ' (optional)'}</label
        >
        {#if asked.hint}
          <p id="{uid}-comments-hint" class="text-sm">{asked.hint}</p>
        {/if}
        <textarea
          id="{uid}-comments"
          class="textarea"
          rows="3"
          bind:value={comments}
          maxlength={YARN_REQUEST_MAX.comments}
          required={asked.required}
          aria-describedby={asked.hint ? `${uid}-comments-hint` : undefined}
        ></textarea>
      </div>
    {/if}
  {:else}
    <div class="flex flex-col items-start gap-1">
      <label for="{uid}-brand-name" class="label">Brand Name</label>
      <p id="{uid}-brand-name-hint" class="text-sm">For example, Red Heart.</p>
      <input
        id="{uid}-brand-name"
        class="input"
        type="text"
        bind:value={brandName}
        maxlength={YARN_REQUEST_MAX.name}
        aria-describedby="{uid}-brand-name-hint"
        required
      />
    </div>

    <div class="flex flex-col items-start gap-1">
      <label for="{uid}-yarn-name" class="label">Yarn Name</label>
      <p id="{uid}-yarn-name-hint" class="text-sm">
        The yarn’s name, not the color. For example, Super Saver.
      </p>
      <input
        id="{uid}-yarn-name"
        class="input"
        type="text"
        bind:value={yarnName}
        maxlength={YARN_REQUEST_MAX.name}
        aria-describedby="{uid}-yarn-name-hint"
        required
      />
    </div>

    <div class="flex flex-col items-start gap-1">
      <label for="{uid}-colorway-name" class="label">Colorway (optional)</label>
      <p id="{uid}-colorway-name-hint" class="text-sm">
        If you need a certain color. For example, Petal Pink. Leave it empty for
        the whole yarn.
      </p>
      <input
        id="{uid}-colorway-name"
        class="input"
        type="text"
        bind:value={colorwayName}
        maxlength={YARN_REQUEST_MAX.name}
        aria-describedby="{uid}-colorway-name-hint"
      />
    </div>

    <div class="flex flex-col items-start gap-1">
      <label for="{uid}-web-address" class="label">Web Address</label>
      <p id="{uid}-web-address-hint" class="text-sm">
        Please include a URL to the brand's own webpage for the yarn. The
        webpage should contain the yarn's details including images and names of
        its colorways.
      </p>
      <input
        id="{uid}-web-address"
        class="input"
        type="url"
        bind:value={webAddress}
        maxlength={YARN_REQUEST_MAX.webAddress}
        placeholder="https://"
        aria-describedby="{uid}-web-address-hint"
        required
      />
    </div>

    <div class="flex flex-col items-start gap-1">
      <label for="{uid}-comments" class="label">Other Comments (optional)</label
      >
      <textarea
        id="{uid}-comments"
        class="textarea"
        rows="3"
        bind:value={comments}
        maxlength={YARN_REQUEST_MAX.comments}></textarea>
    </div>
  {/if}

  <div class="flex flex-col items-start gap-1">
    <label for="{uid}-your-email" class="label"
      >Your email (if you want a reply)</label
    >
    <input
      id="{uid}-your-email"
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

  <p>Expect up to a few weeks for your request to be processed.</p>

  {#snippet missingNote()}
    {#if missing}
      <p id="{uid}-missing" class="text-sm">{missing}</p>
    {/if}
  {/snippet}
  {#snippet submit()}
    <button
      class={[BTN_PRIMARY, !oncancel && 'w-fit shadow-sm']}
      type="submit"
      disabled={sending || !!missing}
      aria-describedby={missing ? `${uid}-missing` : undefined}
    >
      {#if sending}
        <LoaderCircleIcon class="animate-spin" aria-hidden="true" />
      {/if}
      {correcting ? 'Send Correction' : 'Send Yarn Request'}
    </button>
  {/snippet}

  {#if oncancel}
    <DialogFooter>
      {#snippet above()}
        <div class="text-center">{@render missingNote()}</div>
      {/snippet}
      <button type="button" class={BTN_SECONDARY} onclick={oncancel}
        >Cancel</button
      >
      {@render submit()}
    </DialogFooter>
  {:else}
    {@render missingNote()}
    {@render submit()}
  {/if}
</form>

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

<script lang="ts">
  import {
    accountErrorMessage,
    reconfirmOptions,
    clearSignedInHint,
    deleteAccount,
    needsFreshSession,
    sendSignInCode,
    signInWithCode,
    signInWithProvider,
    SIGN_IN_PROVIDERS,
    type SignInProvider,
  } from '#lib/accounts/client.js';
  import { safeSlide } from '#lib/features/transitions/safeSlide.js';
  import { ProjectStorage } from '#lib/storage/projects.svelte.js';
  import { LoaderCircleIcon, Trash2Icon } from '@lucide/svelte';
  import CodeInput from './CodeInput.svelte';
  import AppleIcon from './AppleIcon.svelte';
  import EmailText from './EmailText.svelte';
  import GoogleIcon from './GoogleIcon.svelte';

  const ICONS = { google: GoogleIcon, apple: AppleIcon };

  let {
    email,
    galleryPageCount = 0,
    ondeleted,
  }: {
    email: string;
    /** Gallery pages published from the account: ask whether to keep them */
    galleryPageCount?: number;
    ondeleted: () => void;
  } = $props();

  let galleryPages: 'keep' | 'remove' = $state('keep');

  // Deleting keeps every project saved in this browser (the account's too) as
  // the browser's own: say so only when there are some
  let browserProjects = $state(0);
  function countBrowserProjects() {
    ProjectStorage.getIndex()
      .then((index) => (browserProjects = index.length))
      .catch(() => (browserProjects = 0));
  }
  countBrowserProjects();
  let keptNote = $derived(
    browserProjects === 1
      ? 'The project saved in this browser stays here.'
      : browserProjects
        ? 'Projects saved in this browser stay here.'
        : '',
  );

  let step: 'idle' | 'confirm' | 'reconfirm' = $state('idle');
  let code = $state('');
  let busy = $state(false);
  let errorMessage = $state('');
  // Confirming it's you: with each linked provider (no email used), until a
  // code is asked for instead
  let confirmWith: { id: SignInProvider; name: string }[] = $state([]);
  // Whether "Email me a code instead" is offered (emailed codes are off in production)
  let emailCodes = $state(false);

  async function remove() {
    busy = true;
    errorMessage = '';
    try {
      if (galleryPageCount) {
        // The server removes or keeps them as the account is deleted
        const { updateGallerySettings } =
          await import('#lib/accounts/gallery.js');
        const removeOnDelete = galleryPages === 'remove';
        await updateGallerySettings({ removeOnDelete }).catch((e) => {
          // Keeping them needs nothing saved, unless removal was chosen before
          if (removeOnDelete) throw e;
        });
      }
      await deleteAccount();
      clearSignedInHint();
      ondeleted();
    } catch (e) {
      if (needsFreshSession(e)) {
        // More than 10 minutes since sign-in: confirm it's you first
        const options = await reconfirmOptions();
        emailCodes = options.email;
        confirmWith = SIGN_IN_PROVIDERS.filter((p) =>
          options.providers.includes(p.id),
        );
        if (confirmWith.length) step = 'reconfirm';
        else await sendCode();
      } else {
        errorMessage = accountErrorMessage(e);
      }
    } finally {
      busy = false;
    }
  }

  async function sendCode() {
    busy = true;
    errorMessage = '';
    try {
      await sendSignInCode(email);
      code = '';
      confirmWith = [];
      step = 'reconfirm';
    } catch (e) {
      errorMessage = accountErrorMessage(e);
    } finally {
      busy = false;
    }
  }

  // Signing in with the provider again makes a fresh session; back on the
  // account page, deleting works without a code
  async function confirmWithProvider(provider: SignInProvider) {
    busy = true;
    errorMessage = '';
    try {
      await signInWithProvider(provider, '/account', '/account');
    } catch (e) {
      errorMessage = accountErrorMessage(e);
      busy = false;
    }
  }

  async function reconfirm(event: Event) {
    event.preventDefault();
    busy = true;
    errorMessage = '';
    try {
      await signInWithCode(email, code.trim());
    } catch (e) {
      errorMessage = accountErrorMessage(e);
      busy = false;
      return;
    }
    await remove();
  }
</script>

<div class="flex flex-col gap-3">
  {#if step === 'idle'}
    <p class="text-sm opacity-80">
      Permanently deletes your account and signs you out everywhere. {keptNote}
    </p>
    <button
      type="button"
      class="btn preset-tonal-error w-fit max-sm:w-full"
      onclick={() => {
        countBrowserProjects();
        step = 'confirm';
      }}
    >
      <Trash2Icon /> Delete account
    </button>
  {:else if step === 'confirm'}
    <div class="flex flex-col gap-3" in:safeSlide>
      <p class="font-bold">Delete your account for good?</p>
      <p class="text-sm opacity-80">
        This can’t be undone. {keptNote}
      </p>
      {#if galleryPageCount}
        <fieldset class="flex flex-col gap-2 text-sm">
          <legend class="mb-1 font-bold">
            Your {galleryPageCount === 1
              ? 'gallery page'
              : `${galleryPageCount} gallery pages`}
          </legend>
          <label class="flex items-start gap-2">
            <input
              type="radio"
              class="radio mt-0.5"
              value="keep"
              bind:group={galleryPages}
            />
            <span>Keep in the gallery, without your name</span>
          </label>
          <label class="flex items-start gap-2">
            <input
              type="radio"
              class="radio mt-0.5"
              value="remove"
              bind:group={galleryPages}
            />
            <span>Remove from the gallery</span>
          </label>
        </fieldset>
      {/if}
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn preset-filled-error-500 max-sm:w-full"
          onclick={remove}
          disabled={busy}
          >{#if busy}<LoaderCircleIcon class="animate-spin" />{/if}
          Yes, delete my account</button
        >
        <button
          type="button"
          class="btn preset-tonal-surface max-sm:w-full"
          onclick={() => (step = 'idle')}
          disabled={busy}>Cancel</button
        >
      </div>
    </div>
  {:else if confirmWith.length}
    <div class="flex flex-col gap-3" in:safeSlide>
      <p>
        To delete your account, confirm it’s you with {confirmWith
          .map((p) => p.name)
          .join(' or ')}, then choose Delete account again.
      </p>
      <div class="flex flex-wrap gap-2">
        {#each confirmWith as provider (provider.id)}
          {const Icon = $derived(ICONS[provider.id])}
          <button
            type="button"
            class="btn preset-outlined-surface-300-700 hover:preset-tonal-surface max-sm:w-full"
            onclick={() => confirmWithProvider(provider.id)}
            disabled={busy}><Icon /> Confirm with {provider.name}</button
          >
        {/each}
        <button
          type="button"
          class="btn preset-tonal-surface max-sm:w-full"
          onclick={() => (step = 'idle')}
          disabled={busy}>Cancel</button
        >
      </div>
      {#if emailCodes}
        <button
          type="button"
          class="btn btn-sm hover:preset-tonal-surface w-fit"
          onclick={sendCode}
          disabled={busy}>Email me a code instead</button
        >
      {/if}
    </div>
  {:else}
    <form class="flex flex-col gap-3" onsubmit={reconfirm} in:safeSlide>
      <p>
        To delete your account, confirm it’s you: we sent a code to
        <EmailText {email} />.
      </p>
      <CodeInput bind:value={code} disabled={busy} />
      <div class="flex flex-wrap gap-2">
        <button
          type="submit"
          class="btn preset-filled-error-500 max-sm:w-full"
          disabled={busy}
          >{#if busy}<LoaderCircleIcon class="animate-spin" />{/if}
          Confirm and delete</button
        >
        <button
          type="button"
          class="btn preset-tonal-surface max-sm:w-full"
          onclick={() => (step = 'idle')}
          disabled={busy}>Cancel</button
        >
      </div>
    </form>
  {/if}
  {#if errorMessage}
    <p class="text-error-700-300" role="alert">{errorMessage}</p>
  {/if}
</div>

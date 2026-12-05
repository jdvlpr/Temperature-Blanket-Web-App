<!-- Copyright (c) 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation,
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
If not, see <https://www.gnu.org/licenses/>. -->

<!-- A quiet line about where the open project or palette is saved, as in the
iOS app, with one action: "Saved in this browser · Sign in to sync" (a link
to sign in, back here after), "Saved in this browser · Add to Account", or,
for another account's project changed here signed out, "Changes not saved ·
Save". It can't be hidden; the action is what changes it. A link to look at,
with a tap area of 44px you can't see. Done in place, focus goes to
`focusAfter` (the top bar's Project button), as the line is gone. -->

<script lang="ts">
  import { backHereOnClick } from '#lib/accounts/redirect.js';
  import { LoaderCircleIcon } from '@lucide/svelte';
  import { tick } from 'svelte';

  let {
    message,
    action,
    actionLabel,
    onaction,
    href,
    focusAfter,
    testid,
  }: {
    /** Where it's saved, or what's not, e.g. "Saved in this browser" */
    message: string;
    /** The action's text, e.g. "Sign in to sync" */
    action: string;
    /** Its full name for screen readers, when the text alone isn't enough */
    actionLabel?: string;
    /** Does it (a button) */
    onaction?: () => void | Promise<unknown>;
    /** Or goes here (a link to sign in, coming back to this page as it is) */
    href?: string;
    /** Where focus goes once the action removes the line: a selector */
    focusAfter?: string;
    testid: string;
  } = $props();

  const ACTION =
    "text-primary-700-300 relative inline-flex items-center gap-1 font-bold underline-offset-2 after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:underline focus-visible:underline";

  let busy = $state(false);
  let button = $state<HTMLButtonElement>();
  async function act() {
    busy = true;
    try {
      await onaction?.();
    } finally {
      busy = false;
    }
    await tick();
    if (focusAfter && !button?.isConnected)
      document.querySelector<HTMLElement>(focusAfter)?.focus();
  }
</script>

<p
  class="flex flex-wrap items-center justify-center gap-x-1 text-sm"
  data-testid={testid}
>
  <span class="opacity-70">{message}</span>
  <span class="opacity-70" aria-hidden="true">·</span>
  {#if href}
    <a {href} class={ACTION} aria-label={actionLabel} onclick={backHereOnClick}
      >{action}</a
    >
  {:else}
    <button
      type="button"
      bind:this={button}
      class={ACTION}
      aria-label={actionLabel}
      disabled={busy}
      onclick={act}
    >
      {#if busy}
        <LoaderCircleIcon class="icon-sm animate-spin" aria-hidden="true" />
      {/if}
      {action}
    </button>
  {/if}
</p>

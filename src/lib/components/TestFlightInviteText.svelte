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

<!-- The TestFlight invite's icon and words, shared by the note at the top of
the page and the sidebar card's dialog (which has its own title) -->

<script lang="ts">
  interface Props {
    /** The title's id, when it's shown (the note's label) */
    titleId?: string;
  }

  let { titleId }: Props = $props();
</script>

<div class="flex items-start gap-3 text-left">
  <!-- The app's icon as on a home screen: its mark on a white tile -->
  <div
    class="flex size-12 shrink-0 items-center justify-center rounded-[22%] bg-white p-1 ring-1 ring-black/10"
  >
    <img
      src="/images/apple-icon-180.png"
      alt=""
      width="180"
      height="180"
      class="size-full"
    />
  </div>
  <div class="flex min-w-0 flex-col gap-1">
    {#if titleId}
      <h2 id={titleId} class="text-base font-bold">
        Try the new iPhone app early
      </h2>
    {/if}
    <p class="text-sm">
      You're invited to test a free preview of a Temperature Blanket app for
      iPhone! It installs through TestFlight, Apple's program for trying apps
      before they're in the App Store. - Thomas
    </p>
  </div>
</div>

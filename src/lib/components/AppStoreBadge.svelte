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

<!-- Apple's "Download on the App Store" badge, linking to the app's page:
Apple's own artwork, unchanged (black in light mode, white in dark), at least
40px tall as Apple's badge rules ask; `large` is 56px (the /app page) -->

<script lang="ts">
  import { APP_STORE_URL } from '#lib/constants/app-store.js';

  interface Props {
    /** Also when it's followed (the note closes) */
    onclick?: () => void;
    /** 56px tall instead of 40px */
    large?: boolean;
  }

  let { onclick, large = false }: Props = $props();
</script>

<a
  href={APP_STORE_URL}
  target="_blank"
  rel="noopener noreferrer"
  class="inline-block w-fit shrink-0 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2"
  {onclick}
>
  <img
    src="/images/app-store-badge-black.svg"
    alt="Download on the App Store"
    width="120"
    height="40"
    class={[large ? 'h-14' : 'h-10', 'w-auto dark:hidden']}
  />
  <img
    src="/images/app-store-badge-white.svg"
    alt="Download on the App Store"
    width="120"
    height="40"
    class={[large ? 'h-14' : 'h-10', 'hidden w-auto dark:block']}
  />
  <span class="sr-only"> (opens in a new tab)</span>
</a>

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

<script>
  import { PUBLIC_KOFI_LINK } from '$app/env/public';
  import { SUPPORTERS } from '#lib/constants/supporter-constants.js';
  import { AwardIcon } from '@lucide/svelte';
  import { Avatar } from '@skeletonlabs/skeleton-svelte';
</script>

{#if SUPPORTERS}
  <!-- when there are more items, add these classes: sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-4 -->
  <div class="flex flex-col items-center gap-4">
    <div class="grid w-full grid-cols-1 gap-4 rounded-none md:grid-cols-2">
      {#if SUPPORTERS?.gold?.length}
        {#each SUPPORTERS?.gold as { name, href, linkText, imageSrc, date }, keyIndex (keyIndex)}
          {const monthAndYear = $derived(
            new Date(date).toLocaleString('default', {
              month: 'long',
              year: 'numeric',
            }),
          )}
          <div
            class="bg-surface-50 dark:bg-surface-950 rounded-container card-border flex w-full flex-col justify-center px-2 py-4"
          >
            {#if imageSrc}
              <Avatar
                class="mx-auto size-24 shrink-0 rounded-[5px] bg-transparent"
              >
                <Avatar.Image src={imageSrc} alt={name} />
                <Avatar.Fallback>{name}</Avatar.Fallback>
              </Avatar>
            {/if}
            <div class="flex flex-col items-center justify-center">
              <h4 class="h4">
                {name}
              </h4>
              <p class="text-surface-500 mb-1 text-xs">
                <AwardIcon class="icon-sm inline text-yellow-500" />
                <a
                  href="{PUBLIC_KOFI_LINK}/tiers"
                  class="anchor"
                  target="_blank">Gold Supporter</a
                >
                since {monthAndYear}
              </p>

              <a {href} target="_blank" class="anchor break-all">{linkText}</a>
            </div>
          </div>
        {/each}
      {/if}

      {#if SUPPORTERS?.silver?.length}
        {#each SUPPORTERS.silver as { name, href, linkText, date }, keyIndex (keyIndex)}
          {const monthAndYear = $derived(
            new Date(date).toLocaleString('default', {
              month: 'long',
              year: 'numeric',
            }),
          )}

          <div
            class="bg-surface-50 dark:bg-surface-950 rounded-container card-border flex h-fit flex-col items-center p-4"
          >
            <h4 class="h4">{name}</h4>
            <p class="text-surface-500 text-xs">
              <AwardIcon class="icon-sm inline text-slate-500" />
              <a href="{PUBLIC_KOFI_LINK}/tiers" class="anchor" target="_blank"
                >Silver Supporter</a
              >
              since {monthAndYear}
            </p>
            <a {href} target="_blank" class="anchor">{linkText}</a>
          </div>
        {/each}
      {/if}

      {#if SUPPORTERS?.bronze?.length}
        {#each SUPPORTERS?.bronze as { name, date }, keyIndex (keyIndex)}
          {const monthAndYear = $derived(
            new Date(date).toLocaleString('default', {
              month: 'long',
              year: 'numeric',
            }),
          )}
          <div
            class="bg-surface-50 dark:bg-surface-950 rounded-container card-border flex h-fit flex-col items-center p-4"
          >
            <h4 class="h4">{name}</h4>
            <p class="text-surface-500 text-xs">
              <AwardIcon class="icon-sm inline text-yellow-700" />
              <a href="{PUBLIC_KOFI_LINK}/tiers" class="anchor" target="_blank"
                >Bronze Supporter</a
              >
              since {monthAndYear}
            </p>
          </div>
        {/each}
      {/if}
    </div>
  </div>
{/if}

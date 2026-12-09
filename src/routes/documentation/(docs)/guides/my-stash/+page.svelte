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

<!-- My Stash: the colorway menus' Add to / Remove from My Stash, the finder's
Select (pick, then Actions in the toolbar: palette, project, My Stash, copy), Add All to My Stash (Palette panel, My Palettes cards), My Library's
Stash page (StashYarnList, StashYarnScreen, Add Yarn), the In My Stash filter
(finder, Change Color, Choose Colorways), Get Colors › My Library › Stash,
GetPaletteFromImage's My Stash Only
and RandomPalette's Use My Stash. Works signed out too: then it's kept in the
browser only (My Library's Sign In card says so), and the first sign-in offers
to add it to the account.
TODO: screenshots (DocsShot) of the Select bar with its Actions menu and the Stash page. -->

<script lang="ts">
  import RelatedReference from '#lib/components/docs/RelatedReference.svelte';
</script>

<p>
  My Stash is a list of yarn colorways you keep track of. Add the ones you want,
  and the Yarn Colorway Finder can show only those, and a palette can be made
  from them.
</p>

<section class="flex flex-col gap-3">
  <h2 id="what-you-need" class="text-2xl font-bold">What You Need</h2>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      Yarn from the catalog. Custom colors, and yarn that isn't listed, can't go
      in My Stash.
      <a href="/yarn-search-request" class="link">Ask for a yarn to be added</a
      >.
    </li>
  </ul>
  <p>
    You don't need an account. Without one, My Stash is saved in this browser
    only, so it won't show up on your other devices, and it's lost if the
    browser's site data is cleared. Sign in with a free account to keep it safe
    and the same on every phone and computer you sign in on, even if you add
    yarn while offline. The first time you sign in, you can add the yarn you
    saved in this browser to your account.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="add" class="text-2xl font-bold">Add Yarn to My Stash</h2>
  <h3 class="text-lg font-bold">One Colorway at a Time</h3>
  <p>
    On any colorway, in the Yarn Colorway Finder, in
    <span class="font-bold">Change Color</span> and
    <span class="font-bold">Choose Colorways</span>, or on a color in a palette,
    press its <span class="font-bold">⋮</span> menu and choose
    <span class="font-bold">Add to My Stash</span>.
    <span class="font-bold">Amount in My Stash</span> opens next, so you can say
    how much you have, or press <span class="font-bold">Skip</span> to leave it
    for later (not in Change Color or Choose Colorways, which stay open).
    Colorways in My Stash show
    <span class="font-bold">In My Stash</span>. To take one out, choose
    <span class="font-bold">Remove from My Stash</span>.
  </p>
  <h3 class="text-lg font-bold">Many at Once With Select</h3>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Open the <a href="/yarn-colorway-finder" class="link"
        >Yarn Colorway Finder</a
      >, choose your yarn, and press <span class="font-bold">Select</span>.
    </li>
    <li>
      Check every colorway to add. Select starts with nothing picked, and each
      one you check shows its number. The
      <span class="font-bold">Actions</span> button counts them, like "Actions
      (3)". Your picks stay as you scroll or change filters. To check a run of
      them, click the first and hold <kbd class="kbd">Shift</kbd> as you click the
      last. Shift-clicking after an uncheck unchecks the run instead.
    </li>
    <li>
      Press <span class="font-bold">Actions</span> in the toolbar (where
      <span class="font-bold">Select</span> was), then
      <span class="font-bold">Add to My Stash</span>.
      <span class="font-bold">Set Amount</span> opens next for the colorways
      just added (when they're all one yarn), to give them all one amount, or
      press <span class="font-bold">Skip</span> to leave it for later. To take
      colorways out, pick them and choose
      <span class="font-bold">Remove from My Stash</span>, which shows when some
      of your picks are in it.
    </li>
  </ol>
  <p>
    The same <span class="font-bold">Actions</span> menu can also make a palette
    from your picks (<span class="font-bold">Create Palette</span>), start a
    project with them (<span class="font-bold">Start a Project with Them</span
    >), or copy them as text (<span class="font-bold">Copy Names</span> or
    <span class="font-bold">Copy Hex Codes</span>). Palettes and projects hold
    up to 40 colors, in the order you picked them. When you choose an action,
    Select ends. <span class="font-bold">Cancel</span>, next to Actions (or the
    Escape key), leaves everything as it was.
  </p>
  <h3 class="text-lg font-bold">From a Palette</h3>
  <p>
    To add every catalog colorway in a palette, choose
    <span class="font-bold">Add All to My Stash</span> in the
    <span class="font-bold">Palette</span> menu, or in the ⋮ menu of a palette
    in <span class="font-bold">My Library</span>. Colors that aren't catalog
    yarn are skipped, and you're told how many.
  </p>
  <h3 class="text-lg font-bold">By Yarn, in My Library</h3>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Open <span class="font-bold">My Library</span>, then
      <span class="font-bold">Stash</span>.
    </li>
    <li>
      Press <span class="font-bold">Add Yarn</span>, and search for the yarn by
      brand, yarn or colorway name.
    </li>
    <li>
      That yarn's colorways open in the same dialog. Check the ones to keep
      track of (<kbd class="kbd">Shift</kbd>-click to check a run of them) and
      press <span class="font-bold">Done</span>. Your Stash list shows the yarn.
    </li>
  </ol>
  <p>
    Every change shows what happened, with <span class="font-bold">Undo</span>.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="your-stash" class="text-2xl font-bold">See Your Stash</h2>
  <p>
    <span class="font-bold">My Library</span>,
    <span class="font-bold">Stash</span>
    lists your yarns, each with swatches of their colorways in My Stash. The
    <span class="font-bold">View</span> menu sorts them by name,
    <span class="font-bold">Recently Added</span>,
    <span class="font-bold">Most Colorways</span> or
    <span class="font-bold">Most Yarn by Weight</span>, and its filters show
    only one <span class="font-bold">Yarn Weight</span> or only yarns
    <span class="font-bold">Missing Amounts</span>. Press a yarn to see only its
    colorways in My Stash; its View menu sorts them the same ways, with
    <span class="font-bold">Color</span> in place of Most Colorways, and the
    sort you choose stays as you open other yarns. There, press
    <span class="font-bold">Choose Colorways</span> to check off more or uncheck
    some, or press <span class="font-bold">Select</span> to pick colorways, then
    choose <span class="font-bold">Actions</span>: remove them, make a palette
    or a project from them, or copy their names or hex codes.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="amounts" class="text-2xl font-bold">Say How Much You Have</h2>
  <p>
    In <span class="font-bold">My Library</span>,
    <span class="font-bold">Stash</span>, open a yarn and press
    <span class="font-bold">Add Amount</span>
    on a colorway (or its amount, to change it). Enter how much you have and choose
    its unit: skeins, grams, ounces, meters or yards. Then press
    <span class="font-bold">Save</span>. For skeins, meters and yards, the
    default skein size comes from the catalog when it has one, and you can enter
    your own, since the same yarn can come in different sizes. It's used to work
    out how much yarn you have in grams. If you always buy a yarn in a different
    size, press <span class="font-bold">Change</span> beside
    <span class="font-bold">Skein size</span> at the top of the yarn's page and
    set it once for the yarn; its colorways use it unless they have a size of
    their own. Skein sizes start in your
    <span class="font-bold">Yarn Units</span> (Preferences): grams or ounces,
    and meters or yards, apart from the weather's units. In
    <span class="font-bold">Select</span>,
    <span class="font-bold">Select All</span> picks every colorway of the yarn.
  </p>
  <p>
    When you've entered how much yarn your project takes in
    <a href="/documentation/guides/yarn-needed" class="link">Yarn Needed</a>,
    each colorway shows how much of it is in My Stash beside what your project
    needs. Press <span class="font-bold">Edit Amount</span> beside a colorway to
    change it, or <span class="font-bold">Add Amount</span> or
    <span class="font-bold">Add to My Stash</span> when it has none.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="only-my-stash" class="text-2xl font-bold">Show Only Your Yarn</h2>
  <p>
    In the Yarn Colorway Finder, press <span class="font-bold">View</span>
    and turn on <span class="font-bold">In My Stash</span>. It works with the
    brand, weight and color filters, and shows as a chip you can remove. The
    same choice is in the View menu of
    <span class="font-bold">Change Color</span>
    and
    <span class="font-bold">Choose Colorways</span>, so you can build a palette
    from what you have. The filter only shows once you're signed in.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="use-in-palettes" class="text-2xl font-bold">
    Make a Palette From Your Stash
  </h2>
  <h3 class="text-lg font-bold">Pick From Your Stash</h3>
  <p>
    Press <span class="font-bold">Get Colors</span>, then
    <span class="font-bold">My Library</span>, then
    <span class="font-bold">Stash</span> at the top. Your yarns are listed as in
    My Library; open one and check its colorways in the order you want them,
    then go back to pick from another yarn. Colorways no longer listed can be
    picked too. Press <span class="font-bold">Save</span> when you're done.
  </p>
  <h3 class="text-lg font-bold">Match a Photo to Your Yarn</h3>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      Press <span class="font-bold">Get Colors</span>, then
      <span class="font-bold">From an Image</span>, and choose a photo.
    </li>
    <li>
      Press <span class="font-bold">Yarn</span>, turn on
      <span class="font-bold">Match to Yarn Colors</span>, then turn on
      <span class="font-bold">My Stash Only</span>.
    </li>
  </ol>
  <p>
    Each color shows the closest colorway in My Stash. To use only some of your
    yarn, pick a yarn, brand or weight below the switch: the lists show only
    what's in My Stash. If My Stash has fewer colorways than the palette has
    colors, Auto Palette picks fewer colors, and colors you pick by hand may
    share a colorway. The switch says so.
  </p>
  <h3 class="text-lg font-bold">Random Colors From Your Stash</h3>
  <p>
    Press <span class="font-bold">Get Colors</span>, then
    <span class="font-bold">Random</span>, and turn on
    <span class="font-bold">Use My Stash</span>. Locked colors stay. The yarn
    and weight lists then show only what's in My Stash, so you can pick from one
    yarn, brand or weight in My Stash. If there are fewer colorways than colors,
    some repeat.
  </p>
  <p>
    If a switch is dimmed, it says why underneath: you're not signed in, My
    Stash is empty, or none of its colorways are still listed.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="limit" class="text-2xl font-bold">The 2,000 Limit</h2>
  <p>
    My Stash holds up to 2,000 colorways. After that, adding says "My Stash
    holds up to 2,000 colorways" and nothing more is added. Remove some to make
    room.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="no-longer-listed" class="text-2xl font-bold">No Longer Listed</h2>
  <p>
    Yarn catalogs change. If a colorway is renamed or its swatch is updated, My
    Stash still finds it. If a colorway is taken out of the catalog altogether,
    it stays in your Stash, shown with a
    <span class="font-bold">No longer listed</span> note and its saved name and color.
    It isn't used by the filter or in a palette, and you can remove it.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="if-something-goes-wrong" class="text-2xl font-bold">
    If Something Goes Wrong
  </h2>
  <h3 class="text-lg font-bold">I added something by mistake</h3>
  <p>
    Press <span class="font-bold">Undo</span> in the message that follows.
  </p>
  <h3 class="text-lg font-bold">A colorway I added isn't in the list</h3>
  <p>
    <span class="font-bold">In My Stash</span> works together with the other filters,
    so a brand, weight or color filter can hide it. Remove the chips to see everything
    in My Stash. Signed in, My Stash is saved to your account, so a change can take
    a moment to show on another device. Signed out, it's saved in this browser only,
    and your account's My Stash shows again when you sign in.
  </p>
  <h3 class="text-lg font-bold">My yarn isn't in the catalog</h3>
  <p>
    <a href="/yarn-search-request" class="link">Ask for it to be added</a>.
    Until then it can't go in My Stash, but you can still pick its colors by
    hand.
  </p>
</section>

<RelatedReference slugs={['colors-and-yarn', 'library-and-account']} />

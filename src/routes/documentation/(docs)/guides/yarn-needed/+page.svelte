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

<!-- Estimate the Yarn You Need: the Yarn Needed dialog (modals/YarnNeeded,
YarnNeededColorway, StashAmount), its summary under each design's Settings
(YarnNeededSummary), the gauge's tiles and View menu (YarnLines, Gauge), and
the exports (PdfOptions' Yarn needed, ExportToGoogleSheetModal's Show yarn
needed). The estimate: utils/yarn-needed.ts and utils/yarn-pieces.ts. Plan a
Blanket's #yarn-needed points here. My Stash parts work signed out too (the browser's own). -->

<script lang="ts">
  import RelatedReference from '#lib/components/docs/RelatedReference.svelte';
</script>

<p>
  Weigh a small test swatch, and Yarn Needed works out about how much of each
  colorway your whole project takes, and how that compares with the yarn in My
  Stash.
</p>

<section class="flex flex-col gap-3">
  <h2 id="what-you-need" class="text-2xl font-bold">What You Need</h2>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      A project with weather, colors and a preview design.
      <a href="/documentation/guides/plan-a-blanket" class="link"
        >Planning a project</a
      >.
    </li>
    <li>
      The yarn and hook or needles you'll use, and a kitchen or postal scale
      that weighs in grams or ounces.
    </li>
  </ul>
</section>

<section class="flex flex-col gap-3">
  <h2 id="test-swatch" class="text-2xl font-bold">
    1. Make and Weigh a Test Swatch
  </h2>
  <ol class="ml-6 list-decimal space-y-1">
    <li>
      In the <span class="font-bold">Yarn Needed</span> card under your
      preview's settings, press <span class="font-bold">Add Test Swatch…</span>
      (<span class="font-bold">Yarn Needed…</span> once there's one). It's in
      the <span class="font-bold">Project</span> menu too.
    </li>
    <li>
      It names the test swatch to make for your design: usually the project's
      first day, such as one row of 300 stitches. When each day is small, like a
      round or a square, it asks for the first few days instead.
    </li>
    <li>
      Make it with your yarn, the way you'll make the project, and weigh it.
    </li>
    <li>
      Choose <span class="font-bold">g</span> or
      <span class="font-bold">oz</span>, enter its weight and press
      <span class="font-bold">Save</span>.
    </li>
  </ol>
  <p>
    Already started? Press <span class="font-bold">Use the 3 days</span> (or
    however many you've made) and weigh those instead. More days give a closer
    estimate. If you make more later, Yarn Needed offers to
    <span class="font-bold">Update</span> it with the days you've made since.
  </p>
  <p>
    To change the weight, press <span class="font-bold">Edit</span> beside
    <span class="font-bold">Test swatch</span>. To start over, press
    <span class="font-bold">Remove</span>. The test swatch is saved in your
    project's link, so it comes with the project wherever you open it.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="read-the-list" class="text-2xl font-bold">2. Read the List</h2>
  <p>
    Under the test swatch, each colorway in your project is listed with about
    how much of it you need, in grams or ounces, and in skeins when its skein
    size is known.
  </p>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      Choose <span class="font-bold">g</span> or
      <span class="font-bold">oz</span>
      beside <span class="font-bold">Show in</span> above the list. Your choice
      is remembered for every project, the PDF and Google Sheets, and on your
      other devices when you're signed in. It's the weight in Preferences'
      <span class="font-bold">Yarn Units</span>, which My Stash uses too.
    </li>
    <li>Each amount includes 10% extra for tails and tension.</li>
    <li>
      A colorway used for more than one color, in one gauge or several, is added
      up into one line, which says where it's used: "Colors 1 and 2", or
      "Temperature color 3 · Rain color 2".
    </li>
    <li>
      Days that are bigger in your design count for more, like the later rounds
      of a round design.
    </li>
    <li>
      Until every day's weather is in, the amounts are for the days so far, and
      the list says so.
    </li>
  </ul>
  <p>
    You can open the list from any range in your gauge too: press its
    <span class="font-bold">Yarn Needed</span> tile, and the list opens with that
    colorway highlighted.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="my-stash" class="text-2xl font-bold">3. Compare With My Stash</h2>
  <p>
    Each colorway has a bar under its amount that shows how its yarn splits up:
    what you've already made (once you've marked days as made with Progress),
    what's in
    <a href="/documentation/guides/my-stash" class="link">My Stash</a>, and
    <span class="font-bold">Still need</span> when you don't have enough. Your amount
    in My Stash counts as the yarn you have left, so what you've made isn't taken
    off it again. A colorway you haven't started yet says when it's first used. The
    top of the list shows the whole project's total, and how much of it you've made.
  </p>
  <p>
    To change how much you have, press the
    <span class="font-bold">in My Stash</span> line under the bar. With no
    amount yet it says <span class="font-bold">Add amount in My Stash</span>,
    and if the colorway isn't in My Stash,
    <span class="font-bold">Add to My Stash</span>. Either one opens the amount;
    with Add to My Stash, pressing
    <span class="font-bold">Save</span> adds the colorway even if you leave the amount
    empty.
  </p>
  <p>
    On a wide screen the amount opens beside the list; otherwise it opens on its
    own page. Enter the amount, choose its unit (skeins, grams, ounces, meters
    or yards) and press <span class="font-bold">Save</span>. Leave it empty to
    remove the amount. If you leave with changes you haven't saved, you're asked
    whether to keep editing or discard them.
  </p>
  <p>
    For skeins, meters and yards, the <span class="font-bold">Skein size</span>
    line shows the size used to work out grams: the default skein size from the catalog,
    or one you set for this yarn or this colorway. Press
    <span class="font-bold">Change</span> (or
    <span class="font-bold">Add</span>, when it isn't known) to set your own.
    Turn on
    <span class="font-bold"
      >Use this skein size for all colorways of this yarn</span
    > to set it once for the whole yarn.
  </p>
  <p>
    Colors that aren't matched to a yarn are listed with what they need, but
    can't be kept in My Stash.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="in-your-gauges-and-downloads" class="text-2xl font-bold">
    In Your Gauges and Downloads
  </h2>
  <ul class="ml-6 list-disc space-y-1">
    <li>
      <span class="font-bold">Gauges:</span> each range shows a
      <span class="font-bold">Yarn Needed</span> tile beside its days. When its
      colorway is used for other colors too, the tile shows this color's share,
      and the colorway's total under it ("of 1,225 g in all"). To hide or show
      the tiles, press <span class="font-bold">View</span> above the gauge's
      colors and turn <span class="font-bold">Yarn Needed</span> off or on.
      Before there's a test swatch, it can't be turned on;
      <span class="font-bold">Add Test Swatch…</span> is there instead.
    </li>
    <li>
      <span class="font-bold">PDF:</span> turn on
      <span class="font-bold">Yarn needed</span> under
      <span class="font-bold">Look</span> to add each colorway's amount beside
      its range (its share, "of" the total, as in the gauge).
      <a href="/documentation/download" class="link">Downloading a PDF</a>.
    </li>
    <li>
      <span class="font-bold">Google Sheet:</span> turn on
      <span class="font-bold">Show yarn needed</span> for a column of amounts in grams
      or ounces (each color's share, with the colorway's total in its Yarn Info).
    </li>
  </ul>
</section>

<section class="flex flex-col gap-3">
  <h2 id="what-isnt-counted" class="text-2xl font-bold">What Isn't Counted</h2>
  <p>
    The estimate is for your days' own yarn. It leaves out border and joining
    yarn, and extra rounds or squares that aren't days, like accent, filler or
    padding. In Square Rounds and Hexagon Rounds, the last days are drawn as the
    border, so they're left out too. Plan some extra yarn for these.
  </p>
</section>

<section class="flex flex-col gap-3">
  <h2 id="if-something-goes-wrong" class="text-2xl font-bold">
    If Something Goes Wrong
  </h2>
  <h3 class="text-lg font-bold">The amounts look far too high or low</h3>
  <p>
    Check that <span class="font-bold">g</span> or
    <span class="font-bold">oz</span> matches your scale, and that the swatch is the
    one Yarn Needed asked for. Weighing more days, once you've made them, gives a
    closer estimate.
  </p>
  <h3 class="text-lg font-bold">The amounts changed</h3>
  <p>
    They follow your project: new weather, other ranges or colors, or a change
    to the design's size all change what each colorway needs. If the design's
    size changes, make and weigh a new test swatch.
  </p>
  <h3 class="text-lg font-bold">A colorway is missing from the list</h3>
  <p>
    If two colors in your gauges are exactly the same color, all of it is
    counted under the first one. Make them a little different to see each on its
    own line.
  </p>
  <h3 class="text-lg font-bold">Yarn Needed can't be turned on in View</h3>
  <p>
    Add a test swatch first: choose <span class="font-bold"
      >Add Test Swatch…</span
    > in the same menu.
  </p>
  <h3 class="text-lg font-bold">My Stash looks empty</h3>
  <p>
    Signed in, you see your account's My Stash; signed out, the one saved in
    this browser. Check that you're signed in to the account you added your yarn
    with.
  </p>
</section>

<RelatedReference slugs={['gauges-and-ranges', 'preview', 'download']} />

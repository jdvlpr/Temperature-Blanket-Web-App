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

<!-- @component
  Under a gallery card's name, in the same order as everywhere a published
  page is described (its gallery page, My Library's cards): "Published
  <date>", then "By <name>". No views on browsing cards: those show only on
  the page itself (and on My Library's own pages). Each part only when known:
  a name only for pages showing their owner.
-->
<script lang="ts">
  interface Props {
    /** When it was published (the gallery post's date) */
    date?: string | null;
    /** Who published it, when their name shows on its gallery page */
    author?: string | null;
  }

  let { date, author }: Props = $props();

  let dateLine = $derived(
    date && !isNaN(new Date(date).getTime())
      ? `Published ${new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
      : '',
  );
</script>

{#if dateLine}
  <span class="text-surface-700-300 flex items-center gap-1 text-xs">
    <span class="line-clamp-2">{dateLine}</span>
  </span>
{/if}
{#if author}
  <span class="text-surface-700-300 block truncate text-xs">By {author}</span>
{/if}

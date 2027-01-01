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
  Under a gallery card's name, as the iOS app's cards say it: "Published
  <date> by <name>", one line when it fits, else two. Each part only when
  known: a name only for pages showing their owner. No views on cards: those
  show only on the page itself (and on My Library's own pages). A palette
  card's "8 colors in yarns" line sits above (PaletteCard).
-->
<script lang="ts">
  import { publishedDay } from '#lib/utils/date-utils.js';

  interface Props {
    /** When it was published (the gallery post's date) */
    date?: string | null;
    /** Who published it, when their name shows on its gallery page */
    author?: string | null;
  }

  let { date, author }: Props = $props();

  let day = $derived(publishedDay(date));
  let text = $derived(
    [day && `Published ${day}`, author && `${day ? 'by' : 'By'} ${author}`]
      .filter(Boolean)
      .join(' '),
  );
</script>

{#if day || author}
  <span class="text-surface-700-300 line-clamp-2 text-xs">{text}</span>
{/if}

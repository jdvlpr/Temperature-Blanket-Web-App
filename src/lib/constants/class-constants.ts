// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

// For rows that run edge to edge inside a rounded list with overflow-hidden.
// The browser's focus outline is drawn outside the element, so the list cuts
// it off. This draws it inside the row instead.
export const ROW_FOCUS =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-600-400';

// A palette or project as a card, wherever they're listed: a box in the page's
// own color, outlined by its border. Its colors take rounded-*-nested corners,
// so they follow the box's, less its padding; a picture takes them where it
// reaches the box's (cardCorners, measured, since its size varies; the box
// needs data-card). CARD_HOVER steps it darker, when it opens something (its
// buttons' usual hover, surface 200/800, is a step further still).
export const CARD_BOX =
  'bg-surface-50 dark:bg-surface-950 rounded-container card-border p-2';
export const CARD_HOVER =
  'hover:bg-surface-100 dark:hover:bg-surface-900 transition-colors';

// For the list itself: its first row rounds its top corners and its last row
// its bottom ones, like the list does, so a focused row's ring follows the
// list's shape. Rows can be the list's children or sit in its <li>s.
export const LIST_ENDS =
  '[&>:first-child]:rounded-t-container [&>:last-child]:rounded-b-container [&>li:first-child>*]:rounded-t-container [&>li:last-child>*]:rounded-b-container';

// The Project menu's lists and their rows, shared by the screens it opens.
// A row's trailing icon says where it goes: a chevron opens a screen in the
// panel, an external-link icon opens a new tab, and none acts in place (or
// goes to another page in this tab, as My Projects: it lists this project
// too, which shouldn't be open in two tabs).
export const PANEL_LIST = `bg-surface-50 dark:bg-surface-950 rounded-container card-border divide-surface-200-800 flex flex-col divide-y overflow-hidden ${LIST_ENDS}`;
export const PANEL_ROW = `hover:bg-surface-200-800 flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors ${ROW_FOCUS}`;
/** A PANEL_ROW that isn't a control (the open one, on the Open screens) */
export const OPEN_NOW_ROW =
  'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left';
/** A PANEL_ROW stacked: something the row's whole width (a palette's
strip), the text under it */
export const PANEL_STACK_ROW = `hover:bg-surface-200-800 flex w-full flex-col items-stretch gap-2 px-4 py-3 text-left transition-colors ${ROW_FOCUS}`;
/** OPEN_NOW_ROW stacked, as PANEL_STACK_ROW */
export const OPEN_NOW_STACK_ROW =
  'flex w-full flex-col items-stretch gap-2 px-4 py-3 text-left';

// A Skeleton field group drawn as one field: a single border around the icon,
// input and buttons (its children drop their own), in the theme's roundness.
// Drawn as an outline, which paints over the children's backgrounds (an inset
// ring would sit under them).
// The border thickens in the primary color while anything inside has focus,
// since the input inside no longer shows its own focus ring. While its field is
// disabled the whole group fades, not just the field (whose own fade is undone
// so it isn't faded twice).
export const FIELD_GROUP =
  'field-group gap-0 [&>.label:first-child]:pr-0! overflow-hidden rounded-base bg-surface-50-950 outline-1 -outline-offset-1 outline-surface-300-700 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary-600-400 *:rounded-none! *:[box-shadow:none]! has-[>.input:disabled]:cursor-not-allowed has-[>.input:disabled]:opacity-50 has-[>.input:disabled]:*:opacity-100!';

// An icon at the start of a select (or any field), as far in as a field
// group's icon cell puts its icon. The select needs pl-11, so its text starts
// where a field group's does. Inside a `relative flex items-center` wrapper.
export const FIELD_ICON = 'pointer-events-none absolute left-3';

// A row of small text links that wraps, spaced apart with no separators (a dot
// would dangle at the end of a wrapped line): the sidebar's footer links and
// the Project menu's Help links.
export const SMALL_LINKS = 'flex flex-wrap gap-x-4 gap-y-2 text-sm';
export const SMALL_LINK = 'hover:underline opacity-80 hover:opacity-100';

/** Palettes as rows (List view): two side by side on large screens, so the
 * colors beside each name don't sit in a mostly empty row */
export const PALETTE_LIST =
  'grid grid-cols-1 items-start gap-x-6 gap-y-6 lg:grid-cols-2';

/** A dialog's action buttons, pinned to its bottom on its own background:
 * centered, any secondary actions first and the one filled action last.
 * Clear of the iPhone's home bar */
export const DIALOG_FOOTER =
  'bg-surface-50 dark:bg-surface-950 sticky bottom-0 z-20 flex flex-col gap-2 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4';
export const DIALOG_BUTTONS =
  'flex flex-wrap items-center justify-center gap-2';
// Cancel, Close and other secondary actions: no icon unless it says more
export const BTN_SECONDARY = 'btn hover:preset-tonal-surface';
export const BTN_PRIMARY = 'btn preset-filled-primary-500';
// Destructive, in the primary's place
export const BTN_DANGER = 'btn preset-filled-error-500';

// Every page's <main>: a column centered in the width AppShell leaves beside
// the sidebar, with the same gutter, and one of the three widths below, chosen
// by what the page holds. Its title starts at the column's left edge.
export const PAGE = 'mx-auto w-full px-2';
// Reading, settings and forms (Preferences, Account, Contact, What's New):
// a comfortable line length. Also a block of text inside a wider page, kept at
// its left edge.
export const PAGE_TEXT = 'max-w-(--breakpoint-md)';
// One task on one thing (Weather Forecast, a gallery page, a palette)
export const PAGE_TOOL = 'max-w-4xl';
// Collections and big data (Gallery, My Library, Yarn Colorways, the
// planner's steps): all the width
export const PAGE_WIDE = 'max-w-none';

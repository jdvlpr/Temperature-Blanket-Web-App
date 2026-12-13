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

import HelpView from '#lib/components/docs/HelpView.svelte';
import { linkSite } from '#lib/components/yarn-colorways/colorway-utils.js';
import { dialog } from '#lib/state/page-state.svelte.js';
import type { TISO8601DateString } from '#lib/types/weather-types.js';
import type { Color } from '#lib/types/yarn-types.js';

/** What Link Unavailable shows for one colorway: where its colors came from */
export const linkUnavailableProps = (colorway: Color) => {
  // The finder's colorways carry their page as variant_href, others as href
  const href = colorway.href || colorway.variant_href || undefined;
  return {
    site: href ? linkSite(href) : undefined,
    // A colorway's source date is always YYYY-MM-DD
    accessed: colorway.dateAccessed as TISO8601DateString | undefined,
    href,
  };
};

/**
 * Link Unavailable (the help topic) for one colorway whose page is gone:
 * where its colors came from, then what that means. Over an open dialog it
 * shows in that dialog's place with Back, like Yarn Sources (a colorway's ⋮
 * menu sits outside the dialog's element, in a portal).
 */
export function openLinkUnavailable(
  colorway: Color,
  opener: HTMLElement | null = null,
) {
  const props = linkUnavailableProps(colorway);
  if (dialog.opened && dialog.type === 'component')
    dialog.showHelp('link-unavailable', opener, props);
  else
    dialog.trigger({
      type: 'component',
      component: {
        ref: HelpView,
        props: { topic: 'link-unavailable', props },
      },
      options: { title: 'Link Unavailable' },
    });
}

/** What Unlisted Colorway shows for one colorway */
export const unlistedProps = (colorway: Color) => ({
  ...linkUnavailableProps(colorway),
  missing: colorway.unlistedDate,
});

/**
 * The note a colorway shows under its name, if any: "Link unavailable" (its
 * page is gone) or "Unlisted" (the webpage works but doesn't
 * list it), with the help topic its ? opens.
 */
export function colorwayStatus(colorway: Color) {
  if (colorway.unavailable)
    return {
      label: 'Link unavailable',
      title: 'Link unavailable: where this color came from',
      topic: 'link-unavailable' as const,
      props: linkUnavailableProps(colorway),
    };
  if (colorway.unlisted)
    return {
      label: 'Unlisted',
      title: 'Unlisted: where this color came from',
      topic: 'unlisted' as const,
      props: unlistedProps(colorway),
    };
  return null;
}

/** Unlisted Colorway (the help topic) for one colorway, opened the
 * way Link Unavailable is */
export function openUnlisted(
  colorway: Color,
  opener: HTMLElement | null = null,
) {
  const props = unlistedProps(colorway);
  if (dialog.opened && dialog.type === 'component')
    dialog.showHelp('unlisted', opener, props);
  else
    dialog.trigger({
      type: 'component',
      component: {
        ref: HelpView,
        props: { topic: 'unlisted', props },
      },
      options: { title: 'Unlisted Colorway' },
    });
}

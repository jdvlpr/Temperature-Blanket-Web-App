/** Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation,
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
If not, see <https://www.gnu.org/licenses/>. */

// How many projects and palettes the whole gallery holds (never narrowed by a
// search or filter), shown in the Gallery's Projects | Yarn Palettes switcher.
// The last counts this browser saw show at once; WordPress is asked once a
// visit to the site and the counts update quietly when it answers.

import { PUBLIC_WORDPRESS_BASE_URL } from '$app/env/public';

const KEY = 'gallery_totals';

type Totals = { projects: number | null; palettes: number | null };

function stored(): Totals {
  const none = { projects: null, palettes: null };
  if (typeof localStorage === 'undefined') return none;
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const count = (n: unknown) =>
      typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
    return value
      ? { projects: count(value.projects), palettes: count(value.palettes) }
      : none;
  } catch {
    return none;
  }
}

/** One kind's total from the REST API's `X-WP-Total`, or null (a gallery
 * without that kind, offline, or WordPress unreachable). */
async function fetchTotal(kind: 'projects' | 'palettes') {
  try {
    const response = await fetch(
      `${PUBLIC_WORDPRESS_BASE_URL}/wp-json/wp/v2/${kind}?per_page=1&_fields=id&_=${Date.now()}`,
    );
    const total = response.ok ? response.headers.get('x-wp-total') : null;
    return total !== null && Number.isFinite(+total) ? +total : null;
  } catch {
    return null;
  }
}

class GalleryTotals {
  projects = $state<number | null>(null);
  palettes = $state<number | null>(null);
  #asked = false;

  constructor() {
    const { projects, palettes } = stored();
    this.projects = projects;
    this.palettes = palettes;
  }

  /** Ask WordPress for both counts, once a visit. A count it can't give
   * keeps the one remembered. */
  refresh() {
    if (this.#asked || typeof window === 'undefined') return;
    this.#asked = true;
    void Promise.all([fetchTotal('projects'), fetchTotal('palettes')]).then(
      ([projects, palettes]) => {
        if (projects !== null) this.projects = projects;
        if (palettes !== null) this.palettes = palettes;
        try {
          localStorage.setItem(
            KEY,
            JSON.stringify({
              projects: this.projects,
              palettes: this.palettes,
            }),
          );
        } catch {
          // Private browsing: asked again next visit
        }
      },
    );
  }
}

export const galleryTotals = new GalleryTotals();

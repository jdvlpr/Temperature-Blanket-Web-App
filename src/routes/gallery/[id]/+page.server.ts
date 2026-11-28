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

import {
  fetchPalettePagesForLinks,
  queryGallery,
} from '#lib/utils/gallery-utils.js';
import { yarnLinksOf } from '#lib/utils/gallery-link-utils.js';
import type { GalleryOwner } from '#lib/server/gallery/store.js';
import type { PageServerLoad } from './$types';
import { getPlatform } from '#lib/server/cloudflare.js';
import { getBlockable } from '#lib/server/gallery/blockable.js';

export const load: PageServerLoad = async (event) => {
  const project = getProject(event).then(
    ({ project }) => project,
    (e) => {
      console.error('Could not load gallery project', e);
      return null;
    },
  );
  const [owner, made, blockable] = await Promise.all([
    getOwner(event),
    getMade(event),
    getBlockable(Number(event.params.id)),
  ]);
  return {
    // Published from an account, so Block This Person… is offered
    blockable,
    // Streamed on a move within the app, so the page shows at once; whole on
    // a full load, for its title and link preview
    project: event.isDataRequest ? project : await project,
    owner,
    // How much of it is made, when its owner shows that
    made,
    // Its Ravelry photos, streamed, when its owner linked the project there.
    // Only on a page that shows its owner: the photos and link name their
    // Ravelry account
    ravelry: owner ? getRavelryPhotos(event) : null,
    // Its palettes' own pages, streamed: the page never waits for them, and
    // shows none if they can't be found
    palettePages: project.then((found) =>
      found ? fetchPalettePagesForLinks(yarnLinksOf(found.yarnUrls)) : [],
    ),
  };
};

/** The Ravelry project (and its kept photos) of the project behind this page, if any. */
async function getRavelryPhotos(event: Parameters<PageServerLoad>[0]) {
  const env = getPlatform()?.env;
  const id = Number(event.params.id);
  if (!env?.DB || !Number.isSafeInteger(id)) return null;
  try {
    const { photosForGalleryPost } =
      await import('#lib/server/ravelry/store.js');
    const found = await photosForGalleryPost(env.DB, id);
    return found?.photos.length || found?.notes ? found : null;
  } catch (e) {
    // Before migration 0011: the page shows without them
    console.error('Could not look up Ravelry photos', e);
    return null;
  }
}

/** The account that published this page, if its owner chose to show their name. */
async function getOwner(
  event: Parameters<PageServerLoad>[0],
): Promise<GalleryOwner | null> {
  const env = getPlatform()?.env;
  const id = Number(event.params.id);
  if (env?.ACCOUNTS_ENABLED !== 'true' || !env.DB || !Number.isSafeInteger(id))
    return null;
  try {
    const { ownerForPost } = await import('#lib/server/gallery/store.js');
    return await ownerForPost(env.DB, id);
  } catch (e) {
    // Before migration 0004, or D1 unavailable: the page renders without a name
    console.error('Could not look up gallery page owner', e);
    return null;
  }
}

/** How much of the project is made (percent), if its owner chose to show it. */
async function getMade(
  event: Parameters<PageServerLoad>[0],
): Promise<number | null> {
  const env = getPlatform()?.env;
  const id = Number(event.params.id);
  if (env?.ACCOUNTS_ENABLED !== 'true' || !env.DB || !Number.isSafeInteger(id))
    return null;
  try {
    const { madeForPost } = await import('#lib/server/gallery/store.js');
    return await madeForPost(env.DB, id);
  } catch (e) {
    // Before migration 0016: the page shows without it
    console.error('Could not look up gallery page progress', e);
    return null;
  }
}

async function getProject(event: Parameters<PageServerLoad>[0]) {
  const id = +event.params.id;

  if (!Number.isSafeInteger(id) || id < 1) return { project: null };

  const { response, result: project } = await queryGallery(
    `query GET_PROJECT_BY_ID($id: ID!) {
                project(id: $id, idType: DATABASE_ID) {
                    title
                    projectName
                    date
                    modified
                    views
                    projectUrl
                    yarnUrls
                    totalDays
                    weatherSources
                    missingDays
                    locations
                    featuredImage {
                        node {
                            mediaItemUrl
                        }
                    }
                    projectTags {
                      nodes {
                        description
                        name
                        
                      }
                    }
                }
            }`,
    { id },
  );

  if (!response.ok || !project?.data?.project) {
    return { project: null };
  }

  // Views are counted by the page in the browser (countGalleryView does nothing
  // on the server)

  // Modify the project url origin to match the event url's origin
  // For example https://temperature-blanket.com gets changed to http://localhost:5173 in dev
  const projectURL = new URL(project?.data?.project?.projectUrl);
  const newUrl = `${event.url.origin}${projectURL.pathname}${projectURL.search}${projectURL.hash}`;
  project.data.project.projectUrl = newUrl;

  return { project: project?.data?.project };
}

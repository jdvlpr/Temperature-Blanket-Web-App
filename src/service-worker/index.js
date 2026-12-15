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

import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

// Create a unique cache name for this deployment
const CACHE = `cache-${version}`;

// Manifest paths are relative to the base path; the fetch handler compares pathnames
const ASSETS = [
  ...immutable, // the app itself
  // everything in `static`, but Guides & Help's screenshots: only a reader
  // needs them, one theme of each, and they load (and are cached) as read
  ...assets.filter(({ path }) => !path.includes('images/docs/')),
].map(({ path }) => new URL(path, self.registration.scope).pathname);

self.addEventListener('install', (event) => {
  // Create a new cache and add all files to it
  async function addFilesToCache() {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
  }

  event.waitUntil(addFilesToCache());
});

self.addEventListener('activate', (event) => {
  // Remove previous cached data from disk
  async function deleteOldCaches() {
    for (const key of await caches.keys()) {
      if (key !== CACHE) await caches.delete(key);
    }
  }

  event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
  // ignore POST requests etc
  if (event.request.method !== 'GET') return;

  if (event.request.url.includes('clarity.ms')) return;

  async function respond() {
    const url = new URL(event.request.url);
    // Safari can lose or break Cache Storage (e.g. after an OS update) while the
    // worker stays registered: never let a missing cache stop the page loading
    const cache = await caches.open(CACHE).catch(() => undefined);

    // `build`/`files` are served from the cache, or the network if it lost them
    if (cache && ASSETS.includes(url.pathname)) {
      const cached = await cache.match(url.pathname).catch(() => undefined);
      if (cached) return cached;
    }

    // for everything else, try the network first, but
    // fall back to the cache if we're offline
    try {
      const response = await fetch(event.request);

      if (
        cache &&
        response &&
        response.status === 200 &&
        response.type === 'basic' &&
        !event.request.url.includes('?') &&
        !event.request.url.includes('#') &&
        !event.request.url.includes('wp-content')
      ) {
        cache.put(event.request, response.clone()).catch(() => {});
      }

      return response;
    } catch {
      return cache?.match(event.request, {
        ignoreSearch: true,
      });
    }
  }

  // Nothing cached and offline: a network error, as before the typed service worker
  event.respondWith(respond().then((response) => response ?? Response.error()));
});

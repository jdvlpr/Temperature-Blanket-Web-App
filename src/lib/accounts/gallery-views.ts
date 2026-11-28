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

// Gallery views, counted as the iOS app counts them: a page's view counts when
// it's opened, when its palette is used, when Open a Copy is chosen from a
// card's menu, and when a star saves. Never for the signed-in account's own
// pages, and at most once a day in this browser (WordPress Popular Posts keeps
// the totals: all time on cards, per day for Popular).
import { browser, dev } from '$app/env';
import { galleryStars } from '#lib/accounts/gallery-stars.svelte.js';
import { account } from '#lib/accounts/summary.svelte.js';
import { recordPageView } from '#lib/utils/gallery-utils.js';

const KEY = 'galleryViewDays';

/** This browser's day, as "YYYY-MM-DD" */
function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Notes today's view of a page (posts' ids, projects and palettes alike),
 * keeping only today's. False when it was counted today already; true when
 * the browser can't keep it (private browsing), so it counts.
 */
function markViewed(postId: number) {
  const day = today();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<
      string,
      string
    >;
    if (saved[postId] === day) return false;
    const marks = Object.fromEntries(
      Object.entries(saved).filter(([, seen]) => seen === day),
    );
    marks[postId] = day;
    localStorage.setItem(KEY, JSON.stringify(marks));
  } catch {
    // Counted
  }
  return true;
}

/** Counts a view of a gallery page, unless it's the account's own or it was counted here today. */
export async function countGalleryView(id: string | number) {
  if (dev || !browser) return;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) return;
  if (__ACCOUNTS_ENABLED__ && account.summary?.id) {
    // Unknown (the stars didn't load): counted
    if (!galleryStars.loaded) await galleryStars.load();
    if (galleryStars.isOwn(postId)) return;
  }
  // Marked before the request starts, so a page load that follows (Open a Copy) can't count it twice
  if (!markViewed(postId)) return;
  await recordPageView(postId);
}

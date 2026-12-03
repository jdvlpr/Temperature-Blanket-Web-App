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

// The first time an account is synced in this browser, My Library waits
// behind a loading message until everything is here: first the account's
// projects, palettes and My Stash come down (`downloading`), then every
// project gets its picture (`pictures`, drawn app-wide by AccountSync, so
// leaving My Library and coming back shows the same progress). Kept in Local
// Storage so a reload partway through keeps waiting, and so other tabs
// follow along. Kept apart from the sync code so pages can read it without
// loading that code for guests.

import { browser } from '$app/env';

const KEY = 'tb_library_first_load';

export type FirstLoadPhase = 'downloading' | 'pictures';

type Stored = { userId: string; phase: FirstLoadPhase };

export const firstLoad = $state({
  userId: null as string | null,
  phase: null as FirstLoadPhase | null,
  /** Pictures done (drawn, or given up on) and to do, while `pictures` */
  done: 0,
  total: 0,
});

function read(): Stored | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (
      typeof stored?.userId === 'string' &&
      (stored.phase === 'downloading' || stored.phase === 'pictures')
    )
      return stored;
  } catch {
    // Unreadable: nothing to wait for
  }
  return null;
}

function show(stored: Stored | null) {
  if (firstLoad.userId !== stored?.userId || firstLoad.phase !== stored?.phase)
    firstLoad.done = firstLoad.total = 0;
  firstLoad.userId = stored?.userId ?? null;
  firstLoad.phase = stored?.phase ?? null;
}

function write(stored: Stored | null) {
  show(stored);
  try {
    if (stored) localStorage.setItem(KEY, JSON.stringify(stored));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage refused: this page still knows
  }
}

if (browser) {
  show(read());
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) show(read());
  });
}

/** What My Library is waiting for with this account, if anything */
export function firstLoadFor(
  userId: string | null | undefined,
): FirstLoadPhase | null {
  return userId && firstLoad.userId === userId ? firstLoad.phase : null;
}

/** The account's first sync in this browser is starting */
export function beginFirstLoad(userId: string) {
  write({ userId, phase: 'downloading' });
}

/** Everything came down: the projects' pictures are next */
export function firstLoadPictures(userId: string) {
  if (firstLoad.userId === userId) write({ userId, phase: 'pictures' });
}

export function firstLoadProgress(done: number, total: number) {
  firstLoad.done = done;
  firstLoad.total = total;
}

/** Done, or given up (failed, offline, signed out): My Library shows */
export function endFirstLoad(userId?: string) {
  if (!firstLoad.userId) return;
  if (userId && firstLoad.userId !== userId) return;
  write(null);
}

// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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

// Signed out, with an account's synced items still in this browser: the
// session ended without signing out here (its cookie ran out, cookies were
// cleared, or it ended while no page was open). Small on purpose, since every
// signed-out page load asks; the sync code loads only when there's something
// to leave.

import { PaletteStorage } from '#lib/storage/palettes.svelte.js';
import { ProjectStorage } from '#lib/storage/projects.svelte.js';
import { GUEST_OWNER, StashStorage } from '#lib/storage/stash.svelte.js';

/** The project open in this tab's planner, if any */
export function openProjectHere(): string | null {
  if (typeof location === 'undefined' || location.pathname !== '/') return null;
  return new URLSearchParams(location.search).get('project');
}

/**
 * Accounts with synced items still here. Ones with changes that hadn't synced
 * are kept on purpose (they sync at the account's next sign-in), and so is the
 * project open here (see leaveAccount), so neither counts.
 */
export async function leftoverAccounts(): Promise<Set<string>> {
  const owners = new Set<string>();
  const open = openProjectHere();
  for (const item of await ProjectStorage.getIndex())
    if (item.sync && !item.sync.dirty && !item.sync.error && item.id !== open)
      owners.add(item.sync.ownerUserId);
  for (const p of await PaletteStorage.getAll())
    if (p.sync && (p.purged || !p.sync.dirty)) owners.add(p.sync.ownerUserId);
  for (const e of await StashStorage.getAll())
    if (e.sync.ownerUserId !== GUEST_OWNER && !e.sync.dirty)
      owners.add(e.sync.ownerUserId);
  return owners;
}

/**
 * Leaves every account the session ended for, as signing out does.
 * `remembered`: the account this browser last knew was signed in, which also
 * says so ("You've been signed out"); others go quietly.
 */
export async function leaveEndedSessions(remembered: string | null) {
  const owners = await leftoverAccounts();
  if (remembered) owners.add(remembered);
  if (!owners.size) return false;
  const { leaveAccount, leaveEndedSession } =
    await import('#lib/sync/sync.svelte.js');
  for (const owner of owners) {
    if (owner === remembered) await leaveEndedSession(owner);
    else
      await leaveAccount(owner, false).catch((e) =>
        console.error('Leaving the account failed', e),
      );
  }
  return true;
}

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

// Saving My Stash entries to the account, up to MAX_STASH_PER_UPLOAD a request
// (see $lib/sync/protocol). Each gets its own result, so one bad entry doesn't
// hold up the rest. Entries come back to devices in the changes feed.

import { MAX_STASH_PER_UPLOAD } from '#lib/sync/protocol.js';
import type { StashInput, StashUploadResult } from '#lib/sync/protocol.js';
import type { RequestHandler } from './$types';

export const prerender = false;

export const PUT: RequestHandler = async (event) => {
  const { requireSync, syncError, cleanUpAfterWrite } =
    await import('#lib/server/sync/index.js');
  const { saveStash } = await import('#lib/server/sync/store.js');
  const { isProjectId, parseStashInput } =
    await import('#lib/server/sync/request.js');

  const sync = await requireSync(event);
  if (sync instanceof Response) return sync;

  const body = await event.request.json().catch(() => null);
  const entries: unknown[] = Array.isArray(body?.entries) ? body.entries : [];
  if (!entries.length || entries.length > MAX_STASH_PER_UPLOAD)
    return syncError(
      400,
      'INVALID_REQUEST',
      `Send 1 to ${MAX_STASH_PER_UPLOAD} entries`,
    );

  const valid: StashInput[] = [];
  const invalid: StashUploadResult[] = [];
  for (const item of entries) {
    const parsed = parseStashInput(item);
    if (parsed.ok) valid.push(parsed.value);
    else {
      // Named so the device can drop it; one with no usable ID can't be answered
      const id = (item as { entryId?: unknown } | null)?.entryId;
      if (typeof id === 'string' && isProjectId(id))
        invalid.push({
          entryId: id,
          error: 'INVALID_REQUEST',
          message: parsed.message,
        });
    }
  }

  const saved = await saveStash(sync.db, sync.userId, valid);

  cleanUpAfterWrite(sync);
  return Response.json(
    { results: [...saved.results, ...invalid], liveCount: saved.liveCount },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};

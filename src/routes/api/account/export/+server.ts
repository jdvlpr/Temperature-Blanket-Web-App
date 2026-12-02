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

// Download everything the account holds, as JSON, including saved palettes, My
// Stash and preferences. The page adds synced projects.

import type { D1Database } from '@cloudflare/workers-types';
import type { RequestHandler } from './$types';
import { getPlatform } from '#lib/server/cloudflare.js';

export const prerender = false;

export const GET: RequestHandler = async (event) => {
  const { requireAccount } = await import('#lib/server/auth/index.js');
  const account = await requireAccount(event);
  if (account instanceof Response) return account;

  const headers = event.request.headers;
  const [
    signInMethods,
    sessions,
    gallery,
    stars,
    palettes,
    stash,
    preferences,
    ravelry,
  ] = await Promise.all([
    account.auth.api.listUserAccounts({ headers }),
    account.auth.api.listSessions({ headers }),
    galleryPages(getPlatform()?.env?.DB, account.user.id, event.url.origin),
    galleryStars(getPlatform()?.env?.DB, account.user.id, event.url.origin),
    savedPalettes(getPlatform()?.env?.DB, account.user.id),
    savedStash(getPlatform()?.env?.DB, account.user.id),
    savedPreferences(getPlatform()?.env?.DB, account.user.id),
    ravelryLinks(getPlatform()?.env?.DB, account.user.id),
  ]);

  const data = {
    exportedAt: new Date().toISOString(),
    account: account.user,
    // A linked Ravelry account isn't a way to sign in; it's under `ravelry`
    signInMethods: signInMethods
      .filter((method) => method.providerId !== 'ravelry')
      .map((method) => ({
        provider: method.providerId,
        linkedAt: method.createdAt,
      })),
    sessions: sessions.map((session) => ({
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      userAgent: session.userAgent,
    })),
    gallery,
    stars,
    palettes,
    stash,
    preferences,
    ravelry,
  };

  return Response.json(data, {
    headers: {
      'Content-Disposition':
        'attachment; filename="temperature-blanket-account.json"',
      'Cache-Control': 'no-store',
    },
  });
};

/** The linked Ravelry account's username, and the projects posted there with their photos. */
async function ravelryLinks(db: D1Database | undefined, userId: string) {
  if (!db) return null;
  try {
    const { ravelryUsername, listProjectLinks, listPhotos, ravelryProjectUrl } =
      await import('#lib/server/ravelry/store.js');
    const username = await ravelryUsername(db, userId);
    const links = await listProjectLinks(db, userId);
    if (!username && !links.length) return null;
    return {
      username,
      projects: await Promise.all(
        links.map(async (link) => ({
          projectId: link.projectId,
          url: ravelryProjectUrl(link),
          postedAt: new Date(link.postedAt).toISOString(),
          photos: (await listPhotos(db, userId, link.projectId)).map(
            (photo) => photo.medium2Url ?? photo.mediumUrl,
          ),
        })),
      ),
    };
  } catch {
    // Not set up yet (migration 0011)
    return null;
  }
}

/** Palettes saved to the account, including ones in the Trash. */
async function savedPalettes(db: D1Database | undefined, userId: string) {
  if (!db) return null;
  try {
    const { results } = await db
      .prepare(
        `select "paletteId", "name", "code", "createdAt", "updatedAt", "deletedAt"
         from "palette" where "userId" = ? and "purgedAt" is null order by "createdAt"`,
      )
      .bind(userId)
      .all<{
        paletteId: string;
        name: string;
        code: string;
        createdAt: number;
        updatedAt: number;
        deletedAt: number | null;
      }>();
    return results.map((p) => ({
      id: p.paletteId,
      name: p.name,
      code: p.code,
      createdAt: new Date(p.createdAt).toISOString(),
      updatedAt: new Date(p.updatedAt).toISOString(),
      deletedAt:
        p.deletedAt === null ? null : new Date(p.deletedAt).toISOString(),
    }));
  } catch {
    // Not set up yet (migration 0006)
    return null;
  }
}

/** The colorways in My Stash, by yarn. */
async function savedStash(db: D1Database | undefined, userId: string) {
  if (!db) return null;
  try {
    const { results } = await db
      .prepare(
        `select "brandId", "yarnId", "name", "hex", "addedAt", "amount",
           "amountUnit", "skeinGrams", "skeinYards", "skeinWeightUnit",
           "skeinLengthUnit" from "stashColorway"
         where "userId" = ? and "deletedAt" is null
         order by "brandId", "yarnId", "name"`,
      )
      .bind(userId)
      .all<{
        brandId: string;
        yarnId: string;
        name: string;
        hex: string;
        addedAt: number;
        amount: number | null;
        amountUnit: string | null;
        skeinGrams: number | null;
        skeinYards: number | null;
        skeinWeightUnit: string | null;
        skeinLengthUnit: string | null;
      }>();
    return results.map((c) => ({
      brandId: c.brandId,
      yarnId: c.yarnId,
      name: c.name,
      hex: c.hex,
      addedAt: new Date(c.addedAt).toISOString(),
      ...(c.amount !== null && { amount: c.amount, amountUnit: c.amountUnit }),
      ...(c.skeinGrams !== null && { skeinGrams: c.skeinGrams }),
      ...(c.skeinYards !== null && { skeinYards: c.skeinYards }),
      ...(c.skeinWeightUnit !== null && {
        skeinWeightUnit: c.skeinWeightUnit,
      }),
      ...(c.skeinLengthUnit !== null && {
        skeinLengthUnit: c.skeinLengthUnit,
      }),
    }));
  } catch {
    // Not set up yet (migrations 0019 to 0021)
    return null;
  }
}

/** Preferences saved to the account, each with when it was changed. */
async function savedPreferences(db: D1Database | undefined, userId: string) {
  if (!db) return null;
  try {
    const row = await db
      .prepare(`select "values" from "userPreferences" where "userId" = ?`)
      .bind(userId)
      .first<{ values: string }>();
    if (!row) return {};
    const values: Record<string, { value: unknown; updatedAt: number }> =
      JSON.parse(row.values);
    return Object.fromEntries(
      Object.entries(values).map(([key, { value, updatedAt }]) => [
        key,
        { value, updatedAt: new Date(updatedAt).toISOString() },
      ]),
    );
  } catch {
    // Not set up yet (migration 0008)
    return null;
  }
}

/** The gallery pages the account starred, newest first. */
async function galleryStars(
  db: D1Database | undefined,
  userId: string,
  origin: string,
) {
  if (!db) return null;
  const { listStars } = await import('#lib/server/gallery/stars.js');
  try {
    return (await listStars(db, userId)).map((star) => ({
      kind: star.kind,
      url:
        star.kind === 'palette'
          ? `${origin}/gallery/palette/${star.postId}`
          : `${origin}/gallery/${star.postId}`,
      starredAt: new Date(star.createdAt).toISOString(),
    }));
  } catch (e) {
    // Before migration 0015
    console.error('Could not export gallery stars', e);
    return null;
  }
}

/** Gallery pages published from the account, with the gallery settings. */
async function galleryPages(
  db: D1Database | undefined,
  userId: string,
  origin: string,
) {
  if (!db) return null;
  const { listPosts, getSettings } =
    await import('#lib/server/gallery/store.js');
  try {
    const [posts, settings] = await Promise.all([
      listPosts(db, userId),
      getSettings(db, userId),
    ]);
    return {
      settings,
      pages: posts.map((post) => ({
        kind: post.kind ?? 'project',
        title: post.title,
        url:
          post.kind === 'palette'
            ? `${origin}/gallery/palette/${post.postId}`
            : `${origin}/gallery/${post.postId}`,
        projectId: post.projectId,
        publishedAt: new Date(post.publishedAt).toISOString(),
        // Shown with the account's display name, on its public gallery page
        onPublicGallery: post.showOwner ?? false,
      })),
    };
  } catch (e) {
    // Before migration 0004
    console.error('Could not export gallery pages', e);
    return null;
  }
}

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

// The app's record of gallery pages published from accounts (migration 0004).
// The pages themselves live on WordPress.

import type { D1Database } from '@cloudflare/workers-types';
import { nameAllowed } from './words';

export type GalleryPostKind = 'project' | 'palette';

export type GalleryPost = {
  postId: number;
  /** The saved project's ID, or for a palette the saved palette's */
  projectId: string;
  title: string;
  publishedAt: number;
  /** Since migration 0007; older rows are projects */
  kind?: GalleryPostKind;
  /** A palette's Yarn Palette Creator link, or a project's link as published */
  link?: string | null;
  /**
   * Included on the owner's public gallery: the page says "By" and the owner's
   * display name, and their owner page lists it (migration 0009)
   */
  showOwner?: boolean;
  /** When it was last updated in place, or null (migration 0012) */
  updatedAt?: number | null;
  /** How much of a project is made (percent), shown on its page; null when
   * not shown (migration 0016) */
  made?: number | null;
};

export type GallerySettings = {
  /** Whether the next page starts out included on the owner's public gallery:
   * their last choice, shown (by name) until they've made one */
  showOwnerDefault: boolean;
  /** When the account is deleted, remove its gallery pages instead of keeping them */
  removeOnDelete: boolean;
};

const DEFAULT_SETTINGS: GallerySettings = {
  // By name, so a Ravelry project (which needs the name shown) is offered
  showOwnerDefault: true,
  removeOnDelete: false,
};

export async function recordPost(
  db: D1Database,
  userId: string,
  post: GalleryPost,
) {
  await db
    .prepare(
      `insert or ignore into "galleryPost" ("postId", "userId", "projectId", "title", "publishedAt", "kind", "link", "showOwner")
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      post.postId,
      userId,
      post.projectId,
      post.title,
      post.publishedAt,
      post.kind ?? 'project',
      post.link ?? null,
      Number(post.showOwner ?? false),
    )
    .run();
}

// Pages hidden because their project or palette is in the Trash (migration 0014)
// are left out everywhere until it's restored.
const LIVE = `"hiddenAt" is null`;

/** The user's gallery pages, newest first; not those hidden with their item in the Trash. */
export async function listPosts(
  db: D1Database,
  userId: string,
): Promise<GalleryPost[]> {
  const { results } = await db
    .prepare(
      `select "postId", "projectId", "title", "publishedAt", "kind", "link", "showOwner", "updatedAt", "made" from "galleryPost"
       where "userId" = ? and ${LIVE} order by "publishedAt" desc`,
    )
    .bind(userId)
    .all<Omit<GalleryPost, 'showOwner'> & { showOwner: number }>();
  return results.map((post) => ({ ...post, showOwner: post.showOwner === 1 }));
}

/**
 * Includes one of the user's pages on their public gallery, or takes it off.
 * False when the user has no such page.
 */
export async function setPostShowOwner(
  db: D1Database,
  userId: string,
  postId: number,
  showOwner: boolean,
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `update "galleryPost" set "showOwner" = ? where "postId" = ? and "userId" = ? and ${LIVE}`,
    )
    .bind(Number(showOwner), postId, userId)
    .run();
  if (!meta.changes) return false;
  if (showOwner) await ensurePublicId(db, userId);
  return true;
}

/** The most a project can be made */
const MADE_MAX = 100;

/** A percent made, or null when it isn't one */
export const madeOf = (value: unknown): number | null =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= MADE_MAX
    ? value
    : null;

/**
 * Shows how much of one of the user's project pages is made (a percent), or
 * stops showing it (null). False when the user has no such page.
 */
export async function setPostMade(
  db: D1Database,
  userId: string,
  postId: number,
  made: number | null,
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `update "galleryPost" set "made" = ? where "postId" = ? and "userId" = ? and "kind" = 'project' and ${LIVE}`,
    )
    .bind(madeOf(made), postId, userId)
    .run();
  return meta.changes > 0;
}

/** How much of a gallery page's project is made, when its owner shows it */
export async function madeForPost(
  db: D1Database,
  postId: number,
): Promise<number | null> {
  const row = await db
    .prepare(`select "made" from "galleryPost" where "postId" = ? and ${LIVE}`)
    .bind(postId)
    .first<{ made: number | null }>();
  return madeOf(row?.made ?? null);
}

/**
 * Moves a palette page, with its other versions, to another of this user's
 * saved palettes: one saved again after the first was deleted for good, so
 * the page shows on it. Returns whether there was such a page.
 */
export async function relinkPalettePages(
  db: D1Database,
  userId: string,
  postId: number,
  paletteId: string,
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `update "galleryPost" set "projectId" = ?
       where "userId" = ? and "kind" = 'palette' and "projectId" = (
         select "projectId" from "galleryPost"
         where "postId" = ? and "userId" = ? and "kind" = 'palette'
       )`,
    )
    .bind(paletteId, userId, postId, userId)
    .run();
  return meta.changes > 0;
}

/** What kind of page this is, when this user published it from their account. */
export async function postKind(
  db: D1Database,
  userId: string,
  postId: number,
): Promise<GalleryPostKind | null> {
  const row = await db
    .prepare(
      `select "kind" from "galleryPost" where "postId" = ? and "userId" = ? and ${LIVE}`,
    )
    .bind(postId, userId)
    .first<{ kind: GalleryPostKind }>();
  return row?.kind ?? null;
}

/** Records a palette page's new name. False when the user has no such palette page. */
export async function renamePost(
  db: D1Database,
  userId: string,
  postId: number,
  title: string,
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `update "galleryPost" set "title" = ? where "postId" = ? and "userId" = ? and "kind" = 'palette'`,
    )
    .bind(title, postId, userId)
    .run();
  return meta.changes > 0;
}

/** After a page is updated in place: its name, link and when. */
export async function updatePost(
  db: D1Database,
  userId: string,
  postId: number,
  update: { title: string; link: string | null; updatedAt: number },
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `update "galleryPost" set "title" = ?, "link" = ?, "updatedAt" = ? where "postId" = ? and "userId" = ?`,
    )
    .bind(update.title, update.link, update.updatedAt, postId, userId)
    .run();
  return meta.changes > 0;
}

/** Whether this user published this page from their account. */
export async function ownsPost(
  db: D1Database,
  userId: string,
  postId: number,
): Promise<boolean> {
  const row = await db
    .prepare(
      `select 1 as "owned" from "galleryPost" where "postId" = ? and "userId" = ? and ${LIVE}`,
    )
    .bind(postId, userId)
    .first();
  return row !== null;
}

/** How many palettes the user has shared since this time (a daily limit). */
export async function countPalettesSince(
  db: D1Database,
  userId: string,
  since: number,
): Promise<number> {
  const row = await db
    .prepare(
      `select count(*) as "count" from "galleryPost"
       where "userId" = ? and "kind" = 'palette' and "publishedAt" >= ?`,
    )
    .bind(userId, since)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

export async function forgetPost(
  db: D1Database,
  userId: string,
  postId: number,
) {
  await db
    .prepare(`delete from "galleryPost" where "postId" = ? and "userId" = ?`)
    .bind(postId, userId)
    .run();
}

/** A saved project's live gallery page, newest first, if it has one. */
export async function projectPage(
  db: D1Database,
  userId: string,
  projectId: string,
): Promise<{ postId: number; showOwner: boolean } | null> {
  const row = await db
    .prepare(
      `select "postId", "showOwner" from "galleryPost"
       where "userId" = ? and "projectId" = ? and coalesce("kind", 'project') = 'project'
         and ${LIVE}
       order by "publishedAt" desc limit 1`,
    )
    .bind(userId, projectId)
    .first<{ postId: number; showOwner: number }>();
  return row ? { postId: row.postId, showOwner: row.showOwner === 1 } : null;
}

/**
 * A project's or palette's pages, live or hidden, for hiding or restoring them
 * with it. `moderated`: hidden by the site's owner after a report (migration
 * 0018), never brought back with its item.
 */
export async function postsForItem(
  db: D1Database,
  userId: string,
  kind: GalleryPostKind,
  itemId: string,
): Promise<{ postId: number; hidden: boolean; moderated: boolean }[]> {
  const { results } = await db
    .prepare(
      `select "postId", "hiddenAt", "moderatedAt" from "galleryPost"
       where "userId" = ? and "projectId" = ? and coalesce("kind", 'project') = ?`,
    )
    .bind(userId, itemId, kind)
    .all<{
      postId: number;
      hiddenAt: number | null;
      moderatedAt: number | null;
    }>();
  return results.map((r) => ({
    postId: r.postId,
    hidden: r.hiddenAt !== null,
    moderated: r.moderatedAt !== null,
  }));
}

/** Hides a page with its item in the Trash (a time), or shows it again (null). */
export async function setPostHidden(
  db: D1Database,
  userId: string,
  postId: number,
  hiddenAt: number | null,
) {
  await db
    .prepare(
      `update "galleryPost" set "hiddenAt" = ? where "postId" = ? and "userId" = ?`,
    )
    .bind(hiddenAt, postId, userId)
    .run();
}

/**
 * The settings, the owner page's ID once a page has shown their name, whether
 * they've agreed to the Gallery terms (/terms, asked at their first publish) and
 * whether the site's owner stopped them publishing (migration 0018).
 */
export type GalleryOwnerSettings = GallerySettings & {
  publicId: string | null;
  termsAccepted: boolean;
  publishingStopped: boolean;
};

const PUBLIC_ID_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const PUBLIC_ID_LENGTH = 12;
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9]{12}$/;

/** A random ID for an owner page, e.g. /gallery/by/Xk3pQ9aZr2Lm. */
export function newPublicId() {
  const bytes = crypto.getRandomValues(new Uint8Array(PUBLIC_ID_LENGTH));
  // 62 letters, so 248 = 4 × 62 keeps every letter equally likely
  let id = '';
  while (id.length < PUBLIC_ID_LENGTH) {
    for (const byte of bytes)
      if (byte < 248 && id.length < PUBLIC_ID_LENGTH)
        id += PUBLIC_ID_ALPHABET[byte % 62];
    crypto.getRandomValues(bytes);
  }
  return id;
}

export async function getSettings(
  db: D1Database,
  userId: string,
): Promise<GalleryOwnerSettings> {
  const row = await db
    .prepare(
      // The column kept its old name (migration 0009)
      `select "showName" as "showOwnerDefault", "removeOnDelete", "publicId",
         "termsAcceptedAt", "bannedAt" from "galleryOwner" where "userId" = ?`,
    )
    .bind(userId)
    .first<{
      showOwnerDefault: number;
      removeOnDelete: number;
      publicId: string | null;
      termsAcceptedAt: number | null;
      bannedAt: number | null;
    }>();
  return row
    ? {
        showOwnerDefault: row.showOwnerDefault === 1,
        removeOnDelete: row.removeOnDelete === 1,
        publicId: row.publicId,
        termsAccepted: row.termsAcceptedAt !== null,
        publishingStopped: row.bannedAt !== null,
      }
    : {
        ...DEFAULT_SETTINGS,
        publicId: null,
        termsAccepted: false,
        publishingStopped: false,
      };
}

/**
 * Changes the settings given; the rest keep their current values. The owner
 * page ID is kept as it is: see ensurePublicId.
 */
export async function updateSettings(
  db: D1Database,
  userId: string,
  changes: Partial<GallerySettings>,
): Promise<GalleryOwnerSettings> {
  const current = await getSettings(db, userId);
  const settings = { ...current, ...changes };
  await db
    .prepare(
      `insert into "galleryOwner" ("userId", "showName", "removeOnDelete")
       values (?, ?, ?)
       on conflict ("userId") do update set "showName" = excluded."showName",
         "removeOnDelete" = excluded."removeOnDelete"`,
    )
    .bind(
      userId,
      Number(settings.showOwnerDefault),
      Number(settings.removeOnDelete),
    )
    .run();
  return settings;
}

/**
 * The owner page's ID, made the first time a page is included on the owner's
 * public gallery. It never changes after that, so links to it keep working.
 */
export async function ensurePublicId(
  db: D1Database,
  userId: string,
): Promise<string> {
  await db
    .prepare(
      // A new row starts by name, as DEFAULT_SETTINGS (the column's default is 0)
      `insert into "galleryOwner" ("userId", "publicId", "showName") values (?, ?, 1)
       on conflict ("userId") do update set
         "publicId" = coalesce("galleryOwner"."publicId", excluded."publicId")`,
    )
    .bind(userId, newPublicId())
    .run();
  return (await getSettings(db, userId)).publicId!;
}

/** Records that the account agreed to the Gallery terms (once; the first time is kept) */
export async function acceptTerms(
  db: D1Database,
  userId: string,
  now = Date.now(),
) {
  await db
    .prepare(
      // A new row starts by name, as DEFAULT_SETTINGS (the column's default is 0)
      `insert into "galleryOwner" ("userId", "termsAcceptedAt", "showName") values (?, ?, 1)
       on conflict ("userId") do update set
         "termsAcceptedAt" = coalesce("galleryOwner"."termsAcceptedAt", excluded."termsAcceptedAt")`,
    )
    .bind(userId, now)
    .run();
}

/** Whether the site's owner stopped this account publishing */
export async function publishingStopped(
  db: D1Database,
  userId: string,
): Promise<boolean> {
  const row = await db
    .prepare(`select "bannedAt" from "galleryOwner" where "userId" = ?`)
    .bind(userId)
    .first<{ bannedAt: number | null }>();
  return row?.bannedAt != null;
}

/**
 * Whether a page was published from an account, so its publisher can be
 * blocked. Pages from guest publishing (before it needed an account) have no
 * publisher: they can be reported, not blocked. Says nothing about who.
 */
export async function postHasPublisher(
  db: D1Database,
  postId: number,
): Promise<boolean> {
  const row = await db
    .prepare(`select 1 as "found" from "galleryPost" where "postId" = ?`)
    .bind(postId)
    .first();
  return row !== null;
}

export type GalleryOwner = { name: string; publicId: string };

// Owners with an owner page and a name to show
const NAMED_OWNER = `"galleryOwner"."publicId" is not null and trim("user"."name") != ''`;

/**
 * Who published a gallery page, when it's included on their public gallery:
 * null for anonymous pages, pages not included and owners without a display
 * name. Read at render time, so a rename updates every page.
 */
export async function ownerForPost(
  db: D1Database,
  postId: number,
): Promise<GalleryOwner | null> {
  const row = await db
    .prepare(
      `select "user"."name" as "name", "galleryOwner"."publicId" as "publicId"
       from "galleryPost"
       join "galleryOwner" on "galleryOwner"."userId" = "galleryPost"."userId"
       join "user" on "user"."id" = "galleryPost"."userId"
       where "galleryPost"."postId" = ? and "galleryPost"."showOwner" = 1
         and "galleryPost"."hiddenAt" is null and ${NAMED_OWNER}`,
    )
    .bind(postId)
    .first<GalleryOwner>();
  // A display name the gallery's name filter refuses shows as no name
  return row && nameAllowed(row.name)
    ? { name: row.name.trim(), publicId: row.publicId }
    : null;
}

/** As `ownerForPost`, for a page of gallery cards (at most 100): only those with an owner to show. */
export async function ownersForPosts(
  db: D1Database,
  postIds: number[],
): Promise<Record<number, GalleryOwner>> {
  const ids = [...new Set(postIds)].slice(0, 100);
  if (!ids.length) return {};
  const { results } = await db
    .prepare(
      `select "galleryPost"."postId" as "postId", "user"."name" as "name",
         "galleryOwner"."publicId" as "publicId"
       from "galleryPost"
       join "galleryOwner" on "galleryOwner"."userId" = "galleryPost"."userId"
       join "user" on "user"."id" = "galleryPost"."userId"
       where "galleryPost"."postId" in (${ids.map(() => '?').join(', ')})
         and "galleryPost"."showOwner" = 1
         and "galleryPost"."hiddenAt" is null and ${NAMED_OWNER}`,
    )
    .bind(...ids)
    .all<GalleryOwner & { postId: number }>();
  return Object.fromEntries(
    results
      .filter((row) => nameAllowed(row.name))
      .map((row) => [
        row.postId,
        { name: row.name.trim(), publicId: row.publicId },
      ]),
  );
}

/**
 * An owner's page: their name and the gallery pages (projects and palettes)
 * included on it, newest first, or null when there are none to show.
 */
export async function ownerPage(
  db: D1Database,
  publicId: string,
): Promise<{
  name: string;
  postIds: number[];
  paletteIds: number[];
} | null> {
  const owner = await db
    .prepare(
      `select "user"."id" as "userId", "user"."name" as "name" from "galleryOwner"
       join "user" on "user"."id" = "galleryOwner"."userId"
       where "galleryOwner"."publicId" = ? and ${NAMED_OWNER}`,
    )
    .bind(publicId)
    .first<{ userId: string; name: string }>();
  if (!owner || !nameAllowed(owner.name)) return null;
  const posts = (await listPosts(db, owner.userId)).filter((p) => p.showOwner);
  if (!posts.length) return null;
  const ids = (kind: GalleryPostKind) =>
    posts.filter((p) => (p.kind ?? 'project') === kind).map((p) => p.postId);
  return {
    name: owner.name.trim(),
    postIds: ids('project'),
    paletteIds: ids('palette'),
  };
}

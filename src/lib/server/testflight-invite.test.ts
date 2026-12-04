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

import { createTestD1 } from '#lib/server/test-d1.js';
import { describe, expect, it } from 'vitest';
import { isTestFlightCandidate } from './testflight-invite';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_000 * DAY;
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

function setUp() {
  const { d1, sqlite } = createTestD1();
  sqlite.exec(
    `insert into "user" values ('u1', '', 'u1@example.test', 1, null, '0', '0')`,
  );
  let sessions = 0;
  const session = (userAgent: string | null) =>
    sqlite
      .prepare(
        `insert into "session" values (?, '0', ?, '0', '0', null, ?, 'u1')`,
      )
      .run(`s${++sessions}`, `t${sessions}`, userAgent);
  const project = (
    id: string,
    updatedAt: number,
    deletedAt: number | null = null,
  ) =>
    sqlite
      .prepare(
        `insert into "project" values ('u1', ?, 1, ?, 0, ?, 1, 1, '', null, null)`,
      )
      .run(id, deletedAt, updatedAt);
  const palette = (id: string, updatedAt: number) =>
    sqlite
      .prepare(
        `insert into "palette" values ('u1', ?, 1, '', 'c', 1, ?, null, null)`,
      )
      .run(id, updatedAt);
  const check = () => isTestFlightCandidate(d1, 'u1', NOW);
  return { session, project, palette, check };
}

describe('isTestFlightCandidate', () => {
  it('invites an iPhone user with a recent project and palette', async () => {
    const t = setUp();
    t.session(IPHONE);
    t.project('a', NOW - DAY);
    t.palette('b', NOW - 59 * DAY);
    expect(await t.check()).toBe(true);
  });

  it('needs 2 or more recent ones, not in the Trash', async () => {
    const t = setUp();
    t.session(IPHONE);
    t.project('a', NOW - DAY);
    t.project('old', NOW - 61 * DAY);
    t.project('trashed', NOW - DAY, NOW);
    expect(await t.check()).toBe(false);
  });

  it('needs an iPhone or iPad browser', async () => {
    const t = setUp();
    t.session(MAC);
    t.project('a', NOW - DAY);
    t.project('b', NOW - DAY);
    expect(await t.check()).toBe(false);
  });

  it('skips someone already signed in to the app', async () => {
    const t = setUp();
    t.session(IPHONE);
    t.session('');
    t.project('a', NOW - DAY);
    t.project('b', NOW - DAY);
    expect(await t.check()).toBe(false);
  });
});

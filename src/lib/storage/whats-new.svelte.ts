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

// Pointing out what's new in a feature release (7.3, not 7.3.1), once: a dot
// by What's New in the navigation, until What's New or a release post is
// opened. Shown to everyone, new visitors included.

import { version } from '$app/env';

const KEY = 'whats_new_seen';

/** "7.3.1" → 7003: a feature release's number, comparable; patches don't count */
export function featureRelease(v: string | null): number {
  if (!v) return 0;
  const [major = 0, minor = 0] = v.split('.').map((n) => parseInt(n, 10) || 0);
  return major * 1000 + minor;
}

function readSeen(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writeSeen(value: string) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Private browsing: it shows again next time
  }
}

class WhatsNew {
  /** The last version whose news was seen */
  seen = $state<string | null>(version);

  constructor() {
    // On the server, nothing to show
    if (typeof localStorage === 'undefined') return;
    this.seen = readSeen();
  }

  /** Whether this feature release's news is still to be seen */
  get show() {
    return featureRelease(this.seen) < featureRelease(version);
  }

  markSeen() {
    if (!this.show) return;
    this.seen = version;
    writeSeen(version);
  }
}

export const whatsNew = new WhatsNew();

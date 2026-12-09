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

// The person's Yarn Units preference (Preferences › Yarn): the weight and
// length yarn is shown in across My Stash and Yarn Needed, apart from the
// weather's units. Weight starts at g; length follows the weather's units (yd
// with imperial) until one is chosen.

import { yarnUnitsFrom, type YarnUnits } from '#lib/stash/amounts.js';
import { preferences } from '#lib/storage/preferences.svelte.js';

/** The yarn units now; reactive where preferences are */
export const yarnUnits = (): YarnUnits =>
  yarnUnitsFrom(
    preferences.value.yarnWeightUnit,
    preferences.value.yarnLengthUnit,
    preferences.value.units,
  );

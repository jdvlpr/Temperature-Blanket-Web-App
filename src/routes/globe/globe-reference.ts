/** Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation,
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
If not, see <https://www.gnu.org/licenses/>. */

/**
 * Place names and borders over the globe's imagery, like a satellite map's
 * "hybrid" view (the iPhone app's globe is Apple's hybrid map).
 *
 * Both come from NASA GIBS, the imagery's own host: `Reference_Features`
 * (borders, coastlines, roads) and `Reference_Labels` (place names), drawn
 * from OpenStreetMap data, as see-through PNG tiles in the same Web Mercator
 * grid as the imagery. Their `_15m` versions go deeper but served only blank
 * tiles or 500s when this was built (2026-11-29); these stop at level 9.
 *
 * Each layer is a second copy of three-globe's tile engine, a shell at the
 * globe's radius beside the imagery's own, with three changes:
 *
 * - Its tiles are see-through and drawn without a depth test, after the
 *   imagery and before the dots (`DISC_RENDER_ORDER` in globe-discs.ts). Only
 *   the half of the sphere facing the camera is drawn (front faces), so the
 *   far side never shows through, and there's no depth to fight over where a
 *   shell tile and an imagery tile curve slightly differently.
 * - Only tiles of its current level show. The engine keeps coarser tiles
 *   under finer ones as you zoom in, which is invisible for photos but would
 *   draw every name twice, blurry and sharp, on see-through tiles.
 * - It picks finer levels than the imagery, so a tile's 256 pixels cover
 *   about 256 on screen and the names read at their own size; past twice
 *   that size (close in, beyond level 9) the layers hide rather than blur.
 */

import type { GlobeInstance } from 'globe.gl';
import type { Camera, Material, Mesh, Object3D, SphereGeometry } from 'three';

const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';

/** Both layers' deepest level (their `GoogleMapsCompatible_Level9`). */
const MAX_LEVEL = 9;

/** Past this level the level-9 tiles would be shown over twice their size. */
const HIDE_PAST_LEVEL = MAX_LEVEL + 1;

/** Borders under names; both after the imagery (0) and before the dots. */
const LAYERS = [
  { id: 'Reference_Features', renderOrder: 1 },
  { id: 'Reference_Labels', renderOrder: 2 },
] as const;

/** Shown under the globe: OpenStreetMap's licence asks for it. */
export const REFERENCE_ATTRIBUTION = {
  text: 'Names and borders © OpenStreetMap contributors',
  href: 'https://www.openstreetmap.org/copyright',
};

/** The parts of three-slippy-map-globe's engine used here. It's only a
 * dependency of three-globe, so its class is reached through the imagery's
 * own engine rather than imported. */
interface TileEngine extends Object3D {
  maxLevel: number;
  thresholds: number[];
  level: number;
  curvatureResolution: number;
  updatePov(camera: Camera): void;
}

type TileEngineClass = new (
  radius: number,
  options: {
    tileUrl: (x: number, y: number, level: number) => string;
    maxLevel: number;
  },
) => TileEngine;

/** three-globe's imagery engine: in the group it tags `'globe'`. */
function findImageryEngine(globe: GlobeInstance): TileEngine | undefined {
  let engine: TileEngine | undefined;
  globe.scene().traverse((object) => {
    if (engine) return;
    if ((object as { __globeObjType?: string }).__globeObjType !== 'globe')
      return;
    engine = object.children.find(
      (child) => 'updatePov' in child && 'thresholds' in child,
    ) as TileEngine | undefined;
  });
  return engine;
}

/** A tile's level, from how much longitude its sphere segment spans. */
function tileLevel(tile: Mesh): number {
  const { phiLength } = (tile.geometry as SphereGeometry).parameters;
  return Math.round(Math.log2((2 * Math.PI) / phiLength));
}

/**
 * How many levels finer than the imagery the layers load, for a globe this
 * many pixels tall, so tiles show at about their own size. The engine picks
 * level L when a tile is 42–84% of the view's height (globe.gl's 50° field of
 * view); ~60% of the height over 256 pixels, in powers of two.
 */
function levelBoost(heightPx: number): number {
  if (!(heightPx > 0)) return 0;
  return Math.min(
    3,
    Math.max(0, Math.round(Math.log2((0.6 * heightPx) / 256))),
  );
}

/** The level a shell's thresholds pick at this camera distance (in globe
 * radii from the surface), as the engine does but before its clamp. */
function wantedLevel(thresholds: number[], distance: number): number {
  const index = thresholds.findIndex((t) => t && t <= distance);
  return index < 0 ? thresholds.length : index;
}

/** Make a loaded tile see-through and drawn in the shell's order, shown only
 * while it's of the shell's current level. */
function prepareTile(tile: Mesh, renderOrder: number, level: number) {
  const materials = (
    Array.isArray(tile.material) ? tile.material : [tile.material]
  ) as Material[];
  for (const material of materials) {
    material.transparent = true;
    // The engine sets depthWrite on the current level's tiles; see-through
    // tiles must never write depth, or they'd hide the dots behind them.
    material.depthWrite = false;
    material.depthTest = false;
  }
  tile.renderOrder = renderOrder;
  tile.visible = tileLevel(tile) === level;
}

/**
 * Add the names and borders layers to a globe whose imagery is already set
 * (`applyImagery`). Safe to call again: a globe gets them once. three-globe
 * puts its imagery in the scene on its first update, a frame or so after the
 * globe is made, so this waits for it (up to ~2 seconds).
 */
export function addReferenceLayers(
  globe: GlobeInstance,
  framesLeft = 120,
): void {
  const imagery = findImageryEngine(globe);
  if (!imagery?.parent) {
    if (framesLeft > 0)
      requestAnimationFrame(() => addReferenceLayers(globe, framesLeft - 1));
    return;
  }
  if (imagery.userData.referenceLayers) return;
  imagery.userData.referenceLayers = true;

  const Engine = imagery.constructor as TileEngineClass;
  const radius = globe.getGlobeRadius();

  const shells = LAYERS.map(({ id, renderOrder }) => {
    const shell = new Engine(radius, {
      maxLevel: MAX_LEVEL,
      tileUrl: (x, y, level) =>
        `${GIBS}/${id}/default/GoogleMapsCompatible_Level9/${level}/${y}/${x}.png`,
    });
    shell.curvatureResolution = imagery.curvatureResolution;
    // The engine parks a black sphere under its tiles, there for opaque
    // imagery: under see-through tiles it would black out the globe.
    const blackSphere = shell.children[0];
    if (blackSphere) shell.remove(blackSphere);

    // The engine adds each tile once its image loads
    const add = shell.add.bind(shell);
    shell.add = (...objects: Object3D[]) => {
      for (const object of objects) {
        if ((object as Mesh).isMesh)
          prepareTile(object as Mesh, renderOrder, shell.level);
      }
      return add(...objects);
    };

    imagery.parent!.add(shell);
    return { shell, renderOrder, shownLevel: -1, boost: -1 };
  });

  // three-globe hands the imagery engine every camera change (drags, zooms
  // and pointOfView flights alike), so the shells follow from there.
  const updateImagery = imagery.updatePov.bind(imagery);
  imagery.updatePov = (camera: Camera) => {
    updateImagery(camera);
    const boost = levelBoost(globe.height());
    for (const layer of shells) {
      const { shell } = layer;
      if (layer.boost !== boost) {
        layer.boost = boost;
        shell.thresholds = imagery.thresholds.map((t) => t * 2 ** boost);
      }
      const distance =
        (camera.position.distanceTo(
          shell.getWorldPosition(shell.position.clone()),
        ) -
          radius) /
        radius;
      // Too close for its tiles to stay sharp: hidden, and nothing fetched
      shell.visible =
        wantedLevel(shell.thresholds, distance) <= HIDE_PAST_LEVEL;
      if (!shell.visible) continue;
      shell.updatePov(camera);
      if (shell.level !== layer.shownLevel) {
        layer.shownLevel = shell.level;
        for (const child of shell.children) {
          if ((child as Mesh).isMesh)
            prepareTile(child as Mesh, layer.renderOrder, shell.level);
        }
      }
    }
  };
  imagery.updatePov(globe.camera());
}

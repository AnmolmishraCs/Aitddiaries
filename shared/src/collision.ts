import type { CampusMap } from './map';

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  w: number;
  h: number;
}

/** The minimum a collision query needs, so the server can reuse it without the full map. */
export type CollisionGrid = Pick<CampusMap, 'width' | 'height' | 'tileSize' | 'solid'>;

const EPS = 1e-6;

/** Out-of-bounds counts as solid, so players can never leave the map. */
export function isSolidTile(grid: CollisionGrid, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= grid.width || ty >= grid.height) return true;
  return grid.solid[ty * grid.width + tx] === 1;
}

export function isSolidAt(grid: CollisionGrid, px: number, py: number): boolean {
  return isSolidTile(grid, Math.floor(px / grid.tileSize), Math.floor(py / grid.tileSize));
}

/** True when the pixel rectangle (top-left x,y, size w,h) overlaps any solid tile. */
export function rectCollides(
  grid: CollisionGrid,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const ts = grid.tileSize;
  const left = Math.floor(x / ts);
  const right = Math.floor((x + w - EPS) / ts);
  const top = Math.floor(y / ts);
  const bottom = Math.floor((y + h - EPS) / ts);
  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isSolidTile(grid, tx, ty)) return true;
    }
  }
  return false;
}

/**
 * Move a centered hitbox by (dx, dy), resolving each axis separately so the player slides along walls.
 * Deltas must stay below one tile per call (true at 60 fps), otherwise fast movers could skip tiles.
 */
export function moveWithCollision(
  grid: CollisionGrid,
  pos: Point,
  dx: number,
  dy: number,
  box: Size,
): Point {
  let nx = pos.x + dx;
  if (rectCollides(grid, nx - box.w / 2, pos.y - box.h / 2, box.w, box.h)) nx = pos.x;
  let ny = pos.y + dy;
  if (rectCollides(grid, nx - box.w / 2, ny - box.h / 2, box.w, box.h)) ny = pos.y;
  return { x: nx, y: ny };
}

/** Flood-fill over walkable tiles (4-connected). Returns tile indices (ty * width + tx). */
export function reachableTiles(grid: CollisionGrid, startTx: number, startTy: number): Set<number> {
  const seen = new Set<number>();
  if (isSolidTile(grid, startTx, startTy)) return seen;
  const queue: Array<[number, number]> = [[startTx, startTy]];
  seen.add(startTy * grid.width + startTx);
  while (queue.length > 0) {
    const [cx, cy] = queue.pop() as [number, number];
    const neighbours: Array<[number, number]> = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbours) {
      const key = ny * grid.width + nx;
      if (!isSolidTile(grid, nx, ny) && !seen.has(key)) {
        seen.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return seen;
}

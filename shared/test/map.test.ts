import { describe, expect, it } from 'vitest';
import {
  PLAYER_HITBOX,
  TILE_SIZE,
  isSolidAt,
  moveWithCollision,
  parseCampusMap,
  reachableTiles,
  validateCampusMap,
} from '../src';
import { readJson } from './helpers';

const raw = readJson('content/map/campus.tmj');
const map = parseCampusMap(raw);

describe('campus map', () => {
  it('parses and passes semantic validation', () => {
    expect(validateCampusMap(map)).toEqual([]);
  });

  it('is 16px tiles with a matching collision grid', () => {
    expect(map.tileSize).toBe(TILE_SIZE);
    expect(map.solid.length).toBe(map.width * map.height);
  });

  it('spawns on a walkable tile near the south canteen', () => {
    expect(isSolidAt(map, map.spawn.x, map.spawn.y)).toBe(false);
    const canteen = map.zones.find((z) => z.id === 'canteen_south');
    expect(canteen).toBeDefined();
    const distance = Math.abs(map.spawn.x - (canteen!.rect.x + canteen!.rect.w / 2));
    expect(distance).toBeLessThan(10 * TILE_SIZE);
  });

  it('can reach every interactable from spawn', () => {
    const reachable = reachableTiles(
      map,
      Math.floor(map.spawn.x / TILE_SIZE),
      Math.floor(map.spawn.y / TILE_SIZE),
    );
    for (const item of map.interactables) {
      const key = Math.floor(item.y / TILE_SIZE) * map.width + Math.floor(item.x / TILE_SIZE);
      expect(reachable.has(key), `unreachable: ${item.id}`).toBe(true);
    }
  });

  it('has exactly one guard, one big map and a south exit', () => {
    expect(map.interactables.filter((i) => i.kind === 'guard')).toHaveLength(1);
    expect(map.interactables.filter((i) => i.kind === 'bigmap')).toHaveLength(1);
    expect(map.triggers.some((t) => t.kind === 'exit')).toBe(true);
    expect(map.triggers.some((t) => t.kind === 'block')).toBe(true);
  });

  it('rejects maps without a required layer', () => {
    const broken = { ...(raw as object), layers: [] };
    expect(() => parseCampusMap(broken)).toThrow(/collision/);
  });
});

describe('collision movement', () => {
  const start = { x: 30.5 * TILE_SIZE, y: 17.5 * TILE_SIZE }; // doorstep south of the north hostel

  it('stops the player at a building wall', () => {
    let pos = { ...start };
    for (let i = 0; i < 40; i++) pos = moveWithCollision(map, pos, 0, -2, PLAYER_HITBOX);
    expect(pos.y).toBeLessThan(start.y);
    expect(pos.y - PLAYER_HITBOX.h / 2).toBeGreaterThanOrEqual(17 * TILE_SIZE - 1e-6);
  });

  it('lets the player walk in open space', () => {
    let pos = { x: map.spawn.x, y: map.spawn.y };
    for (let i = 0; i < 10; i++) pos = moveWithCollision(map, pos, -1, 0, PLAYER_HITBOX);
    expect(pos.x).toBeCloseTo(map.spawn.x - 10);
  });

  it('slides along a wall instead of sticking', () => {
    let pos = { ...start };
    for (let i = 0; i < 10; i++) pos = moveWithCollision(map, pos, 2, -2, PLAYER_HITBOX);
    expect(pos.x).toBeGreaterThan(start.x);
  });

  it('never leaves the map', () => {
    let pos = { x: map.spawn.x, y: map.spawn.y };
    for (let i = 0; i < 400; i++) pos = moveWithCollision(map, pos, 0, 3, PLAYER_HITBOX);
    expect(pos.y).toBeLessThan(map.height * TILE_SIZE);
  });
});

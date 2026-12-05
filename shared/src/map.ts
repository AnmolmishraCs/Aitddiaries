import { z } from 'zod';
import { TILE_SIZE } from './constants';
import { isSolidAt, isSolidTile } from './collision';

export const INTERACTABLE_KINDS = [
  'guard',
  'bigmap',
  'cycle',
  'npc',
  'stage',
  'spot',
  'egg',
] as const;
export type InteractableKind = (typeof INTERACTABLE_KINDS)[number];

export const TRIGGER_KINDS = ['block', 'exit'] as const;
export type TriggerKind = (typeof TRIGGER_KINDS)[number];

export const ZONE_TYPES = ['open', 'building', 'restricted', 'road'] as const;
export type ZoneType = (typeof ZONE_TYPES)[number];

// ---- Raw Tiled JSON (only the subset we rely on) ----------------------------------------
const tileLayerSchema = z.object({
  type: z.literal('tilelayer'),
  name: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  data: z.array(z.number().int().nonnegative()),
});

const mapObjectSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  type: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
});

const objectLayerSchema = z.object({
  type: z.literal('objectgroup'),
  name: z.string(),
  objects: z.array(mapObjectSchema),
});

const layerSchema = z.discriminatedUnion('type', [tileLayerSchema, objectLayerSchema]);
type Layer = z.infer<typeof layerSchema>;
type MapObject = z.infer<typeof mapObjectSchema>;

const tiledMapSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  tilewidth: z.number().int().positive(),
  tileheight: z.number().int().positive(),
  layers: z.array(layerSchema),
});

// ---- Parsed, game-friendly shape ---------------------------------------------------------
/** Rectangle in pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface MapZone {
  id: string;
  type: ZoneType;
  rect: Rect;
}
export interface MapInteractable {
  id: string;
  kind: InteractableKind;
  x: number; // pixel center
  y: number;
}
export interface MapTrigger {
  id: string;
  kind: TriggerKind;
  rect: Rect;
}
export interface CampusMap {
  width: number; // in tiles
  height: number;
  tileSize: number;
  /** 1 = solid, 0 = walkable. Index = ty * width + tx. */
  solid: Uint8Array;
  zones: MapZone[];
  interactables: MapInteractable[];
  triggers: MapTrigger[];
  spawn: { x: number; y: number };
}

function tileLayer(layers: Layer[], name: string) {
  const layer = layers.find((l) => l.name === name);
  if (!layer || layer.type !== 'tilelayer') throw new Error(`Map is missing tile layer "${name}"`);
  return layer;
}

function objectLayer(layers: Layer[], name: string) {
  const layer = layers.find((l) => l.name === name);
  if (!layer || layer.type !== 'objectgroup')
    throw new Error(`Map is missing object layer "${name}"`);
  return layer;
}

const rectOf = (o: MapObject): Rect => ({ x: o.x, y: o.y, w: o.width ?? 0, h: o.height ?? 0 });

/** Parse Tiled JSON into a CampusMap. Throws on structural problems. */
export function parseCampusMap(raw: unknown): CampusMap {
  const map = tiledMapSchema.parse(raw);
  if (map.tilewidth !== map.tileheight) throw new Error('Map tiles must be square');

  const collision = tileLayer(map.layers, 'collision');
  if (
    collision.width !== map.width ||
    collision.height !== map.height ||
    collision.data.length !== map.width * map.height
  ) {
    throw new Error('Collision layer size does not match the map size');
  }

  const zones = objectLayer(map.layers, 'zones').objects.map((o) => ({
    id: o.name,
    type: z.enum(ZONE_TYPES).parse(o.type),
    rect: rectOf(o),
  }));
  const interactables = objectLayer(map.layers, 'interactables').objects.map((o) => ({
    id: o.name,
    kind: z.enum(INTERACTABLE_KINDS).parse(o.type),
    x: o.x,
    y: o.y,
  }));
  const triggers = objectLayer(map.layers, 'triggers').objects.map((o) => ({
    id: o.name,
    kind: z.enum(TRIGGER_KINDS).parse(o.type),
    rect: rectOf(o),
  }));
  const spawnObject = objectLayer(map.layers, 'spawn').objects[0];
  if (!spawnObject) throw new Error('Map has no spawn point');

  return {
    width: map.width,
    height: map.height,
    tileSize: map.tilewidth,
    solid: Uint8Array.from(collision.data, (gid) => (gid > 0 ? 1 : 0)),
    zones,
    interactables,
    triggers,
    spawn: { x: spawnObject.x, y: spawnObject.y },
  };
}

function duplicates(ids: string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) !== i);
}

/** Semantic checks. Returns a list of human-readable problems (empty = valid). */
export function validateCampusMap(map: CampusMap): string[] {
  const errors: string[] = [];
  const pxW = map.width * map.tileSize;
  const pxH = map.height * map.tileSize;

  if (map.tileSize !== TILE_SIZE)
    errors.push(`Tile size must be ${TILE_SIZE}, got ${map.tileSize}`);

  for (const id of duplicates(map.zones.map((z) => z.id))) errors.push(`Duplicate zone id: ${id}`);
  for (const id of duplicates(map.interactables.map((i) => i.id)))
    errors.push(`Duplicate interactable id: ${id}`);
  for (const id of duplicates(map.triggers.map((t) => t.id)))
    errors.push(`Duplicate trigger id: ${id}`);

  if (isSolidAt(map, map.spawn.x, map.spawn.y)) errors.push('Spawn point is on a solid tile');

  for (const i of map.interactables) {
    if (i.x < 0 || i.y < 0 || i.x >= pxW || i.y >= pxH)
      errors.push(`Interactable out of bounds: ${i.id}`);
    else if (isSolidAt(map, i.x, i.y)) errors.push(`Interactable on a solid tile: ${i.id}`);
  }

  const rects = [
    ...map.zones.map((z) => ({ id: z.id, rect: z.rect })),
    ...map.triggers.map((t) => ({ id: t.id, rect: t.rect })),
  ];
  for (const { id, rect } of rects) {
    if (rect.w <= 0 || rect.h <= 0) errors.push(`Empty rectangle: ${id}`);
    if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > pxW || rect.y + rect.h > pxH)
      errors.push(`Rectangle out of bounds: ${id}`);
  }

  for (const t of map.triggers) {
    let hasWalkable = false;
    const x0 = Math.floor(t.rect.x / map.tileSize);
    const y0 = Math.floor(t.rect.y / map.tileSize);
    const x1 = Math.ceil((t.rect.x + t.rect.w) / map.tileSize);
    const y1 = Math.ceil((t.rect.y + t.rect.h) / map.tileSize);
    for (let ty = y0; ty < y1 && !hasWalkable; ty++)
      for (let tx = x0; tx < x1; tx++)
        if (!isSolidTile(map, tx, ty)) {
          hasWalkable = true;
          break;
        }
    if (!hasWalkable) errors.push(`Trigger covers no walkable tile: ${t.id}`);
  }

  return errors;
}

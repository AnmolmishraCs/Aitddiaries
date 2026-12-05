import { TILE_SIZE, type CampusMap } from '@aitd/shared';
import { loadCampus, loadZoneNames } from './campus';
import { applyCopy, t } from './copy';

applyCopy();

const SCALE = 8; // preview pixels per tile
const COLORS = {
  walkable: '#5fb83f',
  solid: '#b23a52',
  solidHidden: '#1f2133',
  trigger: '#ffd23f',
  zone: 'rgba(244, 241, 232, 0.8)',
  interactable: '#ffffff',
  spawn: '#4fa3ff',
};

interface Layers {
  solid: boolean;
  triggers: boolean;
  interactables: boolean;
  zones: boolean;
}

const toggle = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement;
const read = (): Layers => ({
  solid: toggle('toggle-solid').checked,
  triggers: toggle('toggle-triggers').checked,
  interactables: toggle('toggle-interactables').checked,
  zones: toggle('toggle-zones').checked,
});

const toPreview = (pixels: number): number => (pixels / TILE_SIZE) * SCALE;

function draw(ctx: CanvasRenderingContext2D, map: CampusMap, layers: Layers): void {
  ctx.clearRect(0, 0, map.width * SCALE, map.height * SCALE);

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const isSolid = map.solid[ty * map.width + tx] === 1;
      ctx.fillStyle = !isSolid ? COLORS.walkable : layers.solid ? COLORS.solid : COLORS.solidHidden;
      ctx.fillRect(tx * SCALE, ty * SCALE, SCALE, SCALE);
    }
  }

  ctx.font = '10px system-ui, sans-serif';
  ctx.textBaseline = 'top';

  if (layers.zones) {
    ctx.strokeStyle = COLORS.zone;
    ctx.fillStyle = COLORS.zone;
    ctx.lineWidth = 1;
    for (const zone of map.zones) {
      const { x, y, w, h } = zone.rect;
      ctx.strokeRect(toPreview(x) + 0.5, toPreview(y) + 0.5, toPreview(w), toPreview(h));
      ctx.fillText(zone.id, toPreview(x) + 3, toPreview(y) + 3);
    }
  }

  if (layers.triggers) {
    ctx.strokeStyle = COLORS.trigger;
    ctx.fillStyle = COLORS.trigger;
    ctx.lineWidth = 2;
    for (const trigger of map.triggers) {
      const { x, y, w, h } = trigger.rect;
      ctx.strokeRect(toPreview(x), toPreview(y), toPreview(w), toPreview(h));
      ctx.fillText(trigger.kind, toPreview(x) + 3, toPreview(y) + 3);
    }
  }

  const dot = (px: number, py: number, color: string): void => {
    ctx.beginPath();
    ctx.arc(toPreview(px), toPreview(py), 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000';
    ctx.stroke();
  };

  if (layers.interactables) {
    for (const item of map.interactables) dot(item.x, item.y, COLORS.interactable);
  }
  dot(map.spawn.x, map.spawn.y, COLORS.spawn);
}

function renderLists(map: CampusMap): void {
  const names = loadZoneNames();
  const list = document.getElementById('zone-list') as HTMLElement;
  list.replaceChildren();
  for (const zone of map.zones) {
    const item = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = names.get(zone.id) ?? zone.id;
    item.append(strong, ` (${zone.type})`);
    list.append(item);
  }
  for (const spot of map.interactables) {
    const item = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = spot.id;
    item.append(strong, ` (${spot.kind})`);
    list.append(item);
  }
}

function tryLoadCampus(summary: HTMLElement): CampusMap | undefined {
  try {
    return loadCampus();
  } catch (error) {
    summary.textContent = error instanceof Error ? error.message : String(error);
    return undefined;
  }
}

function main(): void {
  const canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  const summary = document.getElementById('summary') as HTMLElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    summary.textContent = 'Canvas is not supported in this browser.';
    return;
  }

  const map = tryLoadCampus(summary);
  if (!map) return;

  canvas.width = map.width * SCALE;
  canvas.height = map.height * SCALE;

  const solidCount = map.solid.reduce((sum, v) => sum + v, 0);
  summary.textContent = t('preview.summary', {
    walkable: map.solid.length - solidCount,
    solid: solidCount,
    zones: map.zones.length,
    interactables: map.interactables.length,
  });

  const redraw = (): void => draw(ctx, map, read());
  for (const id of ['toggle-solid', 'toggle-triggers', 'toggle-interactables', 'toggle-zones']) {
    toggle(id).addEventListener('change', redraw);
  }
  renderLists(map);
  redraw();
}

main();

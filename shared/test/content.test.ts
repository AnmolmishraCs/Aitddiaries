import { describe, expect, it } from 'vitest';
import {
  captionsSchema,
  collegeInfoFileSchema,
  copySchema,
  missionsFileSchema,
  npcsFileSchema,
  parseCampusMap,
  servableCollegeInfo,
  zonesFileSchema,
  type CollegeInfoEntry,
} from '../src';
import { listFiles, readJson, readText } from './helpers';

const map = parseCampusMap(readJson('content/map/campus.tmj'));
const zones = zonesFileSchema.parse(readJson('content/zones.json'));

describe('content files', () => {
  it('zones.json matches the zones drawn on the map', () => {
    expect(zones.map((z) => z.id).sort()).toEqual(map.zones.map((z) => z.id).sort());
  });

  it('zone types in zones.json match the map', () => {
    for (const z of zones) expect(map.zones.find((m) => m.id === z.id)?.type).toBe(z.type);
  });

  it('npcs point at real zones and the guard is an agent', () => {
    const npcs = npcsFileSchema.parse(readJson('content/npcs.json'));
    for (const n of npcs)
      expect(
        zones.some((z) => z.id === n.zoneId),
        n.id,
      ).toBe(true);
    expect(npcs.find((n) => n.id === 'gate_guard')?.kind).toBe('agent');
  });

  it('copy.json has every key the UI needs', () => {
    const copy = copySchema.parse(readJson('content/copy.json'));
    for (const key of [
      'home.title',
      'home.play',
      'nodata.title',
      'nodata.button',
      'guard.unknown',
      'quit.stay',
    ]) {
      expect(copy[key], key).toBeTruthy();
    }
  });

  it('captions and missions files are valid', () => {
    expect(() => captionsSchema.parse(readJson('content/captions.json'))).not.toThrow();
    expect(() => missionsFileSchema.parse(readJson('content/missions.json'))).not.toThrow();
  });
});

describe('college info rules', () => {
  const base: CollegeInfoEntry = {
    id: 'x',
    kind: 'office',
    name: 'Admin Office',
    summary: 'Admissions and records.',
    tags: [],
    consent: false,
    source: 'owner',
    verified: true,
    updatedAt: '2026-01-01',
  };

  it('ships valid (initially empty) data', () => {
    expect(() => collegeInfoFileSchema.parse(readJson('content/college-info.json'))).not.toThrow();
  });

  it('only serves verified entries, and people only with consent', () => {
    const entries: CollegeInfoEntry[] = [
      { ...base, id: 'office_ok' },
      { ...base, id: 'office_unverified', verified: false },
      { ...base, id: 'person_no_consent', kind: 'person', consent: false },
      { ...base, id: 'person_ok', kind: 'person', consent: true },
    ];
    expect(servableCollegeInfo(entries).map((e) => e.id)).toEqual(['office_ok', 'person_ok']);
  });
});

describe('assets', () => {
  it('lists every file under client/public/assets in content/ASSETS.md', () => {
    const doc = readText('content/ASSETS.md');
    for (const file of listFiles('client/public/assets')) {
      expect(doc.includes(file), `missing license entry for ${file}`).toBe(true);
    }
  });
});

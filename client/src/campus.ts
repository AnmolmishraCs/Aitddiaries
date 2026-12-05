import { parseCampusMap, validateCampusMap, zonesFileSchema, type CampusMap } from '@aitd/shared';
import campusRaw from '@content/map/campus.tmj?raw';
import zonesRaw from '@content/zones.json?raw';

/** Load and validate the campus map. Throws with a readable message when the data is broken. */
export function loadCampus(): CampusMap {
  const map = parseCampusMap(JSON.parse(campusRaw));
  const problems = validateCampusMap(map);
  if (problems.length > 0) throw new Error(`Invalid campus map:\n- ${problems.join('\n- ')}`);
  return map;
}

export function loadZoneNames(): Map<string, string> {
  const zones = zonesFileSchema.parse(JSON.parse(zonesRaw));
  return new Map(zones.map((z) => [z.id, z.name]));
}

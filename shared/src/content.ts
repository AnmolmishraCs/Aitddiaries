import { z } from 'zod';
import { ZONE_TYPES } from './map';

const idSchema = z
  .string()
  .regex(/^[a-z0-9_]+$/, 'ids use lowercase letters, digits and underscores');

export const zoneSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  type: z.enum(ZONE_TYPES),
  description: z.string().max(300).optional(),
});
export const zonesFileSchema = z.array(zoneSchema);
export type ZoneInfo = z.infer<typeof zoneSchema>;

const npcBase = {
  id: idSchema,
  name: z.string().min(1),
  zoneId: idSchema,
  sprite: z.string().min(1),
};
export const npcSchema = z.discriminatedUnion('kind', [
  z.object({ ...npcBase, kind: z.literal('scripted'), lines: z.array(z.string().min(1)).min(1) }),
  z.object({
    ...npcBase,
    kind: z.literal('agent'),
    agent: z.object({ persona: z.string().min(1), tools: z.array(z.string().min(1)) }),
  }),
]);
export const npcsFileSchema = z.array(npcSchema);
export type Npc = z.infer<typeof npcSchema>;

/** Person entries need `consent: true` to be served (see `servableCollegeInfo`). */
export const collegeInfoEntrySchema = z.object({
  id: idSchema,
  kind: z.enum(['person', 'office', 'place', 'faq']),
  name: z.string().min(1),
  role: z.string().optional(),
  zoneId: idSchema.optional(),
  summary: z.string().min(1).max(400),
  hours: z.string().optional(),
  tags: z.array(z.string()),
  consent: z.boolean(),
  source: z.string().min(1),
  verified: z.boolean(),
  updatedAt: z.string(),
});
export const collegeInfoFileSchema = z.array(collegeInfoEntrySchema);
export type CollegeInfoEntry = z.infer<typeof collegeInfoEntrySchema>;

/** The only entries the guard may use: verified, and consented when they describe a person. */
export function servableCollegeInfo(entries: CollegeInfoEntry[]): CollegeInfoEntry[] {
  return entries.filter((e) => e.verified && (e.kind !== 'person' || e.consent));
}

export const copySchema = z.record(z.string(), z.string());
export type Copy = z.infer<typeof copySchema>;

export const captionsSchema = z.record(z.string(), z.string());

/** Placeholder: missions are planned, not built. The shape is reserved so content can start. */
export const missionsFileSchema = z.object({
  version: z.literal(1),
  missions: z.array(
    z.object({ id: idSchema, title: z.string().min(1), zoneId: idSchema.optional() }),
  ),
});

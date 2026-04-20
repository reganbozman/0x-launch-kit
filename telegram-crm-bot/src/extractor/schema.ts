import { z } from 'zod';

export const StatusEnum = z.enum(['Meeting', "Didn't Engage", 'Lead']);
export type Status = z.infer<typeof StatusEnum>;

export const SourceKindEnum = z.enum([
  'introduction',
  'direct',
  'inbound',
  'cold',
  'unknown',
]);
export type SourceKind = z.infer<typeof SourceKindEnum>;

export const DeckPlatformEnum = z.enum([
  'docsend',
  'notion',
  'drive',
  'other',
]);
export type DeckPlatform = z.infer<typeof DeckPlatformEnum>;

export const SourceSchema = z.object({
  kind: SourceKindEnum,
  intro_from_name: z.string().nullable(),
  intro_from_org: z.string().nullable(),
  intro_from_kind: z.enum(['fund', 'individual']).nullable(),
});
export type Source = z.infer<typeof SourceSchema>;

export const DealSchema = z.object({
  company_name: z.string().min(1),
  company_summary: z.string(),
  deck_url: z.string().url().nullable(),
  deck_platform: DeckPlatformEnum.nullable(),
  source: SourceSchema,
  status: StatusEnum,
  ignored_urls: z.array(z.string()),
});
export type Deal = z.infer<typeof DealSchema>;

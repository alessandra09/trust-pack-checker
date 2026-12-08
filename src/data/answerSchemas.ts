import { z } from 'zod'

// Data for answer statuses, owners and overclaim warnings (improvement brief, 2026-12-08).
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const OWNER_GROUPS = ['IT', 'Legal', 'DPO', 'Management', 'Other'] as const
export const ownerGroup = z.enum(OWNER_GROUPS)
export type OwnerGroup = z.infer<typeof ownerGroup>

export const ownersFileSchema = z.object({
  owner: z.string().min(1),
  source: z.string().min(1),
  lastVerified: isoDate,
  topics: z.record(
    z.string().regex(/^T\d{2}$/),
    z.object({ group: ownerGroup, need: z.string().min(3) }),
  ),
  personFacts: z.array(
    z.object({
      id: z.string().min(1),
      patterns: z.array(z.string().min(2)).min(1),
      owner: z.string().min(2),
      group: ownerGroup,
      note: z.string().min(3),
    }),
  ),
})
export type OwnersFile = z.infer<typeof ownersFileSchema>

export const overclaimsFileSchema = z.object({
  owner: z.string().min(1),
  source: z.string().min(1),
  lastVerified: isoDate,
  claims: z.array(
    z.object({
      id: z.string().min(1),
      terms: z.array(z.string().min(2)).min(1),
      /** always: flag every time. evidence: flag unless the documents contain an evidence word.
       *  quote: flag unless the sentence is copied from the documents. */
      check: z.enum(['always', 'evidence', 'quote']),
      evidence: z.array(z.string().min(2)).optional(),
      reason: z.string().min(3),
      safer: z.string().min(3),
    }),
  ),
})
export type OverclaimsFile = z.infer<typeof overclaimsFileSchema>

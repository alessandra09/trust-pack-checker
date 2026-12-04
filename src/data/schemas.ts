import { z } from 'zod'

// Every data file is validated at startup (SPEC 9.1). Legal content carries source and lastVerified.
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const docType = z.enum(['dpa', 'privacy', 'security', 'ropa'])
const topicId = z.string().regex(/^T\d{2}$/)

export const ruleSchema = z.object({
  id: z.string().regex(/^(A28|P)-[A-Z0-9-]+$|^A28-[0-9a-z-]+$/),
  article: z.string().min(1),
  class: z.enum(['core', 'practice']),
  topic: topicId,
  title: z.string().min(1),
  requirement: z.string().min(20),
  elements: z.array(z.string().min(1)).min(1),
  hints: z.array(z.string().min(2)).min(1),
  negativeHints: z.array(z.string().min(2)),
  severityIfMissing: z.enum(['HIGH', 'MEDIUM', 'LOW', 'INFO']),
  whyItMatters: z.string().min(20),
  suggestedAsk: z.string().min(10),
  source: z.url(),
  lastVerified: isoDate,
})

export const rulesFileSchema = z.object({
  owner: z.string().min(1),
  source: z.url(),
  lastVerified: isoDate,
  reviewedByLawyer: z.boolean(),
  rules: z.array(ruleSchema).min(1),
})

// "What to ask for" (SPRINT3 task 1): plain-English drafts per Art. 28 rule, never legal advice.
export const askSchema = z.object({
  id: z.string().min(1),
  why: z.string().min(20),
  ask: z.string().min(10),
  draftWording: z.string().min(40),
  fallback: z.string().startsWith('Business choice:'),
  source: z.url(),
  lastVerified: isoDate,
})

export const asksFileSchema = z.object({
  owner: z.string().min(1),
  note: z.string().min(1),
  source: z.url(),
  lastVerified: isoDate,
  reviewedByLawyer: z.boolean(),
  asks: z.array(askSchema).min(1),
})

// AI vendor addendum check (SPRINT3 task 3): same shape as the Art. 28 rules, plus kind.
// "core" only where the rule restates Art. 28 text; everything else is good practice.
export const aiVendorRuleSchema = ruleSchema
  .extend({
    id: z.string().regex(/^AIV-[A-Z]+$/),
    kind: z.enum(['core', 'good practice']),
  })
  .refine((r) => (r.kind === 'core') === (r.class === 'core'), 'kind and class must agree')

export const aiVendorFileSchema = z.object({
  owner: z.string().min(1),
  note: z.string().min(1),
  source: z.url(),
  lastVerified: isoDate,
  reviewedByLawyer: z.boolean(),
  rules: z.array(aiVendorRuleSchema).min(1),
})

// "On the web" (SPRINT3 task 4): real quotes only, each with the date written permission was given.
export const onWebFileSchema = z.object({
  owner: z.string().min(1),
  note: z.string().min(1),
  quotes: z.array(
    z.object({
      quote: z.string().min(10),
      name: z.string().min(1),
      role: z.string().min(1),
      permissionDate: isoDate,
      link: z.url().optional(),
    }),
  ),
})

export const topicsFileSchema = z.object({
  owner: z.string().min(1),
  source: z.string().min(1),
  lastVerified: isoDate,
  topics: z
    .array(
      z.object({
        id: topicId,
        name: z.string().min(1),
        hints: z.array(z.string().min(2)),
        answerableFrom: z.array(docType),
      }),
    )
    .min(1),
})

export const consistencyFileSchema = z.object({
  owner: z.string().min(1),
  source: z.string().min(1),
  lastVerified: isoDate,
  rules: z.array(
    z.object({
      id: z.string().regex(/^C-[A-Z-]+$/),
      compares: z.string().min(1),
      method: z.enum(['duration', 'names', 'locations', 'keywords', 'polarity']),
      result: z.string().min(1),
      title: z.string().min(1),
      whyItMatters: z.string().min(1),
      suggestedAsk: z.string().min(1),
    }),
  ),
})

export const aiQuestionsFileSchema = z.object({
  owner: z.string().min(1),
  source: z.url(),
  lastVerified: isoDate,
  questions: z.array(
    z.object({
      id: z.string().regex(/^Q\d+$/),
      text: z.string().min(1),
      type: z.enum([
        'yesno',
        'yesnounknown',
        'systems',
        'frequency',
        'text',
        'interaction',
        'emotion',
      ]),
    }),
  ),
  flags: z.array(
    z.object({
      id: z.string().regex(/^F-[A-Z-]+$/),
      trigger: z.string().min(1),
      text: z.string().min(1),
      dateId: z.string().regex(/^D-[A-Z0-9-]+$/),
    }),
  ),
})

export const datesFileSchema = z.object({
  owner: z.string().min(1),
  source: z.url(),
  amendedBy: z
    .object({ title: z.string().min(1), source: z.url(), lastVerified: isoDate })
    .optional(),
  dates: z.array(
    z.object({
      id: z.string().regex(/^D-[A-Z0-9-]+$/),
      label: z.string().min(1),
      date: isoDate,
      source: z.url(),
      // null until checked against the official text; the UI then shows "not yet verified".
      lastVerified: isoDate.nullable(),
      note: z.string().optional(),
    }),
  ),
})

export type Rule = z.infer<typeof ruleSchema>
export type Topic = z.infer<typeof topicsFileSchema>['topics'][number]
export type ConsistencyRule = z.infer<typeof consistencyFileSchema>['rules'][number]
export type AiQuestion = z.infer<typeof aiQuestionsFileSchema>['questions'][number]
export type AiFlag = z.infer<typeof aiQuestionsFileSchema>['flags'][number]
export type ActDate = z.infer<typeof datesFileSchema>['dates'][number]
export type Ask = z.infer<typeof askSchema>
export type AiVendorRule = z.infer<typeof aiVendorRuleSchema>

// "5 red flags in a DPA" landing block: each flag points to an existing Art. 28 check (ruleId).
export const redFlagsFileSchema = z.object({
  owner: z.string().min(1),
  source: z.url(),
  lastVerified: isoDate,
  note: z.string().min(1),
  flags: z
    .array(
      z.object({
        id: z.string().regex(/^RF-[A-Z-]+$/),
        ruleId: z.string().min(1),
        flag: z.string().min(10),
        lookFor: z.string().min(20),
        source: z.url(),
        lastVerified: isoDate,
      }),
    )
    .length(5),
})

// Paid review offers (SPRINT4): prices are hypotheses, shown only as "from" and only behind the flag.
export const offersFileSchema = z.object({
  owner: z.string().min(1),
  decided: isoDate,
  note: z.string().min(1),
  currency: z.enum(['EUR']),
  offers: z
    .array(
      z.object({
        id: z.enum(['dpa-review', 'batch-10', 'readiness']),
        fromPrice: z.number().int().positive(),
        unit: z.enum(['document', 'batch']),
        documents: z.number().int().positive(),
        turnaroundHours: z.number().int().positive().nullable(),
      }),
    )
    .length(3),
  /** The owner confirmed the retention wording for paid reviews (docs/OWNER_TODO.md). */
  retentionConfirmed: z.boolean(),
})

// Case studies (SPRINT4 task 3): real paid or pilot reviews only, each shown only once approved.
const caseFindingSchema = z.object({
  check: z.string().min(3),
  status: z.enum(['FOUND', 'PARTIAL', 'NOT_FOUND', 'CONFLICT']),
  quote: z.string().min(10),
  page: z.number().int().positive(),
})

export const caseSchema = z
  .object({
    id: z.string().regex(/^case-\d{3}$/),
    /** The client agreed in writing that this case may be shown. */
    approved: z.boolean(),
    clientType: z.string().min(5),
    documents: z.number().int().positive(),
    /** Measured by the tool ("Analysed in N seconds"). */
    toolRunSeconds: z.number().positive(),
    /** Measured by the owner, in minutes. */
    ownerReviewMinutes: z.number().int().positive(),
    /** Empty, or two to three findings the client agreed to show. */
    findings: z.array(caseFindingSchema).max(3),
    nextStep: z.string().min(10),
    quote: z
      .object({
        text: z.string().min(10),
        name: z.string().min(1),
        role: z.string().min(1),
        permissionDate: isoDate,
      })
      .optional(),
    /** Where the written permission is kept (e.g. "email 2027-01-12"). Never rendered. */
    permissionRef: z.string().min(3),
    date: isoDate,
  })
  .refine((c) => c.findings.length === 0 || c.findings.length >= 2, {
    message: 'A case shows no findings or two to three findings.',
    path: ['findings'],
  })

export const casesFileSchema = z.array(caseSchema)
export type Case = z.infer<typeof caseSchema>

// Procurement Readiness Pack (SPRINT4 task 8). The RoPA field list follows Art. 30(2) GDPR.
const supplied = z.object({ text: z.string().min(3), source: z.string().min(3) })
export type Supplied = z.infer<typeof supplied>

export const euDealsFileSchema = z.object({
  owner: z.string().min(1),
  decided: isoDate,
  note: z.string().min(1),
  price: z.object({
    currency: z.enum(['USD', 'EUR']),
    pilotFrom: z.number().int().positive(),
    from: z.number().int().positive(),
  }),
  turnaroundWorkingDays: z.object({ min: z.number().int().positive(), max: z.number().int() }),
  gapText: z.string().min(10),
  ropa: z.object({
    article: z.string().min(5),
    source: z.url(),
    lastVerified: isoDate,
    fields: z.array(z.object({ id: z.string().min(2), label: z.string().min(10) })).min(1),
  }),
  registerColumns: z.array(z.enum(['name', 'purpose', 'location', 'safeguard', 'contract'])),
  questions: z
    .array(
      z.object({ id: z.string().regex(/^EQ\d+$/), text: z.string().min(10), fact: z.string() }),
    )
    .min(1),
})

/** What a client supplied for the pack: only these facts may appear as answers. */
export const packIntakeSchema = z.object({
  synthetic: z.boolean(),
  note: z.string().min(1),
  company: z.string().min(1),
  ropa: z.record(z.string(), supplied),
  subprocessors: z.array(
    z.object({
      name: z.string().min(2),
      purpose: z.string().optional(),
      location: z.string().optional(),
      safeguard: z.string().optional(),
      contract: z.string().optional(),
    }),
  ),
  facts: z.record(z.string(), supplied),
})
export type PackIntake = z.infer<typeof packIntakeSchema>
export type EuDeals = z.infer<typeof euDealsFileSchema>

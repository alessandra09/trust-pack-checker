import { overclaimsFileSchema, ownersFileSchema } from './answerSchemas.ts'
import overclaimsRaw from './overclaims.json'
import ownersRaw from './owners.json'
import aiRaw from './ai.questions.json'
import aiVendorRaw from './aivendor.rules.json'
import onWebRaw from './onweb.json'
import art28AsksRaw from './art28.asks.json'
import art28Raw from './art28.rules.json'
import consistencyRaw from './consistency.rules.json'
import datesRaw from './dates.json'
import redFlagsRaw from './redflags.json'
import casesRaw from './cases.json'
import offersRaw from './offers.json'
import euDealsRaw from './eudeals.json'
import sampleEuPackRaw from './sample-eu-pack.json'
import {
  aiQuestionsFileSchema,
  aiVendorFileSchema,
  casesFileSchema,
  euDealsFileSchema,
  packIntakeSchema,
  offersFileSchema,
  type Case,
  onWebFileSchema,
  asksFileSchema,
  consistencyFileSchema,
  datesFileSchema,
  redFlagsFileSchema,
  rulesFileSchema,
  topicsFileSchema,
} from './schemas.ts'
import topicsRaw from './topics.json'

// Parsed once at import; a malformed data file fails loudly at startup and in tests.
export const art28 = rulesFileSchema.parse(art28Raw)
/** How many checks come from Art. 28 itself and how many are good practice. Every count on the site,
 *  in the reports and in the README comes from here (owner, 2026-12-01: one wording everywhere). */
export const RULE_COUNTS = {
  core: String(art28.rules.filter((r) => r.class === 'core').length),
  practice: String(art28.rules.filter((r) => r.class !== 'core').length),
}
export const aiVendor = aiVendorFileSchema.parse(aiVendorRaw)
export const onWeb = onWebFileSchema.parse(onWebRaw)
export const art28Asks = asksFileSchema.parse(art28AsksRaw)
export const topics = topicsFileSchema.parse(topicsRaw)
export const consistency = consistencyFileSchema.parse(consistencyRaw)
export const aiQuestions = aiQuestionsFileSchema.parse(aiRaw)
export const dates = datesFileSchema.parse(datesRaw)
export const redFlags = redFlagsFileSchema.parse(redFlagsRaw)
export const offers = offersFileSchema.parse(offersRaw)
export const cases = casesFileSchema.parse(casesRaw)
export const euDeals = euDealsFileSchema.parse(euDealsRaw)
/** The fictional client behind the Procurement Readiness Pack sample (SPRINT4 task 8). */
export const sampleEuPack = packIntakeSchema.parse(sampleEuPackRaw)

/** Cases the client agreed to show (SPRINT4 task 3). The /cases page and its links need one or more. */
export const approvedCases = (list: Case[] = cases): Case[] => list.filter((c) => c.approved)

/** The "What to ask for" entry for an Art. 28 rule, if there is one. */
export const askFor = (ruleId: string) => art28Asks.asks.find((a) => a.id === ruleId)

/** Who answers what, and the overclaim list (improvement brief, 2026-12-08). */
export const owners = ownersFileSchema.parse(ownersRaw)
export const overclaims = overclaimsFileSchema.parse(overclaimsRaw)

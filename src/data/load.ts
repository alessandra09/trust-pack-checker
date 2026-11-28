import aiRaw from './ai.questions.json'
import aiVendorRaw from './aivendor.rules.json'
import onWebRaw from './onweb.json'
import art28AsksRaw from './art28.asks.json'
import art28Raw from './art28.rules.json'
import consistencyRaw from './consistency.rules.json'
import datesRaw from './dates.json'
import {
  aiQuestionsFileSchema,
  aiVendorFileSchema,
  onWebFileSchema,
  asksFileSchema,
  consistencyFileSchema,
  datesFileSchema,
  rulesFileSchema,
  topicsFileSchema,
} from './schemas.ts'
import topicsRaw from './topics.json'

// Parsed once at import; a malformed data file fails loudly at startup and in tests.
export const art28 = rulesFileSchema.parse(art28Raw)
export const aiVendor = aiVendorFileSchema.parse(aiVendorRaw)
export const onWeb = onWebFileSchema.parse(onWebRaw)
export const art28Asks = asksFileSchema.parse(art28AsksRaw)
export const topics = topicsFileSchema.parse(topicsRaw)
export const consistency = consistencyFileSchema.parse(consistencyRaw)
export const aiQuestions = aiQuestionsFileSchema.parse(aiRaw)
export const dates = datesFileSchema.parse(datesRaw)

/** The "What to ask for" entry for an Art. 28 rule, if there is one. */
export const askFor = (ruleId: string) => art28Asks.asks.find((a) => a.id === ruleId)

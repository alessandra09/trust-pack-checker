// AI vendor addendum check, held-out evaluation (SPRINT3 task 3). Runs the no-AI engine with the AI vendor
// rules on eval/aivendor/<pack>, compares with the key written first, and prints the result.
// A planted missing item counts as detected only when its rule is NOT_FOUND; a present item reported
// NOT_FOUND is a false alarm. Usage: tsx eval/run-aivendor.ts [pack]
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chunkDoc } from '../src/core/chunk/chunker.ts'
import { ingestPasted } from '../src/core/ingest/index.ts'
import { evaluateAllNoAi } from '../src/core/rules/engine.ts'
import { aiVendor } from '../src/data/load.ts'

type KeyItem = { expected: 'present' | 'missing'; quote?: string; defect?: string; decoy?: string }

export type AiVendorResult = {
  documents: number
  missing: number
  detected: number
  present: number
  falseAlarms: number
  misses: string[]
  alarms: string[]
}

/** Short reference for a miss, as published: "<pack> <document stem> <rule>". */
const ref = (pack: string, file: string, ruleId: string) =>
  `aivendor-${pack.replace('pack-', '')} ${file.replace(/^docs\//, '').split('-')[0]} ${ruleId}`

export function evalAiVendor(pack = 'pack-v1'): AiVendorResult {
  const dir = join('eval/aivendor', pack)
  const key = JSON.parse(readFileSync(join(dir, 'key/key.json'), 'utf8')) as {
    documents: Record<string, Record<string, KeyItem>>
  }
  const out: AiVendorResult = {
    documents: 0,
    missing: 0,
    detected: 0,
    present: 0,
    falseAlarms: 0,
    misses: [],
    alarms: [],
  }
  for (const [file, items] of Object.entries(key.documents)) {
    out.documents++
    const doc = ingestPasted('v', file, 'dpa', readFileSync(join(dir, file), 'utf8')).doc
    const results = evaluateAllNoAi(aiVendor.rules, chunkDoc(doc), { v: file })
    for (const [ruleId, k] of Object.entries(items)) {
      const status = results.find((r) => r.ruleId === ruleId)?.status
      if (k.expected === 'missing') {
        out.missing++
        if (status === 'NOT_FOUND') out.detected++
        else out.misses.push(ref(pack, file, ruleId))
      } else {
        out.present++
        if (status === 'NOT_FOUND') {
          out.falseAlarms++
          out.alarms.push(ref(pack, file, ruleId))
        }
      }
    }
  }
  return out
}

if (process.argv[1]?.endsWith('run-aivendor.ts'))
  process.stdout.write(`${JSON.stringify(evalAiVendor(process.argv[2]), null, 2)}\n`)

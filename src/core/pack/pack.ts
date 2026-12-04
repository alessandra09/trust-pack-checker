import type { EuDeals, PackIntake } from '../../data/schemas.ts'

// Procurement Readiness Pack (SPRINT4 task 8): parts 2 to 4 are built ONLY from what the client
// supplied. Anything not supplied is a gap with the fixed gap text; nothing is inferred or invented.
export type PackCell = { text: string; source?: string; gap: boolean }
export type Pack = {
  company: string
  ropa: { label: string; value: PackCell }[]
  register: { name: string; cells: Record<string, PackCell> }[]
  answers: { id: string; question: string; answer: PackCell }[]
  gaps: number
}

export function buildPack(intake: PackIntake, config: EuDeals): Pack {
  const gap: PackCell = { text: config.gapText, gap: true }
  const cell = (s: { text: string; source: string } | undefined): PackCell =>
    s ? { text: s.text, source: s.source, gap: false } : gap
  const ropa = config.ropa.fields.map((f) => ({ label: f.label, value: cell(intake.ropa[f.id]) }))
  const register = intake.subprocessors.map((s) => ({
    name: s.name,
    cells: Object.fromEntries(
      config.registerColumns
        .filter((c) => c !== 'name')
        .map((c) => {
          const v = s[c]
          return [c, v ? { text: v, gap: false } : gap]
        }),
    ),
  }))
  const answers = config.questions.map((q) => ({
    id: q.id,
    question: q.text,
    answer: cell(intake.facts[q.fact]),
  }))
  const all = [
    ...ropa.map((r) => r.value),
    ...register.flatMap((r) => Object.values(r.cells)),
    ...answers.map((a) => a.answer),
  ]
  return { company: intake.company, ropa, register, answers, gaps: all.filter((c) => c.gap).length }
}

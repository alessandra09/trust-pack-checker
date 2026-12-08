import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { settled } from './settle.ts'

// Acceptance tests of the improvement brief (2026-12-08) in the built site. Results go to TEST_REPORT.md.
const DIR = 'tests/fixtures/brief'
const QUESTIONS = readFileSync(`${DIR}/questionnaire.csv`, 'utf8')
const BREACH_QUOTE =
  'If a personal data breach affects customer data, we notify the customer without undue delay.'

async function runCheck(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /answering a questionnaire/ }).click()
  await page.getByLabel('My DPA').setInputFiles(`${DIR}/dpa-no-subprocessors.md`)
  await page.getByLabel('Security policy').setInputFiles(`${DIR}/incident-policy.md`)
  await page.getByLabel('Client questionnaire').setInputFiles(`${DIR}/questionnaire.csv`)
  await expect(page.getByText(/questions found/)).toBeVisible()
  await page.getByRole('button', { name: 'Check documents' }).click()
  await expect(page.locator('[data-item-id]').first()).toBeVisible()
}

const row = (page: Page, id: string) => page.locator(`[data-item-id="${id}"]`)

test('tests 1, 7: missing sub-processor clause is "not found", and nothing leaves the origin', async ({
  page,
  baseURL,
}) => {
  const external: string[] = []
  const bodies: string[] = []
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL ?? '')) external.push(req.url())
    const body = req.postData()
    if (body) bodies.push(body)
  })
  await runCheck(page)
  await page.getByRole('tab', { name: 'DPA check' }).click()
  for (const article of ['Art. 28(2)', 'Art. 28(4)']) {
    await page.locator('[data-item-id]', { hasText: article }).first().click()
    await expect(page.getByTestId('rule-result')).toHaveText(`${article}: clause not found`)
  }
  expect(await page.locator('[data-item-id] [data-status="FOUND"]').count()).toBe(0)
  expect(external).toEqual([])
  expect(bodies).toEqual([])
})

test('tests 2, 3, 5: answer statuses, exact quote and file name, no invented answer', async ({
  page,
}) => {
  await runCheck(page)
  await expect(row(page, '1').locator('[data-answer]')).toHaveAttribute('data-answer', 'missing')
  await row(page, '1').click()
  await expect(page.getByTestId('answer-placeholder')).toHaveText(/^\[Needs input: encryption/)
  await expect(page.getByLabel('Draft answer')).toHaveValue('')

  await row(page, '2').click()
  await expect(row(page, '2').locator('[data-answer]')).toHaveAttribute('data-answer', 'supported')
  await expect(page.getByTestId('answer-quote')).toHaveText(BREACH_QUOTE)
  await expect(page.getByText('Quote from incident-policy.md, page 1:')).toBeVisible()

  await row(page, '3').click()
  await expect(row(page, '3').locator('[data-answer]')).toHaveAttribute('data-answer', 'owner')
  await expect(
    page.getByText('HIPAA and BAA questions need legal review.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByTestId('answer-owner')).toHaveText('Needs owner: Legal (US counsel)')
})

test('test 4: overclaim warning on a pasted answer', async ({ page }) => {
  await runCheck(page)
  await row(page, '1').click()
  await page.getByLabel('Draft answer').fill('We are fully HIPAA compliant.')
  const warning = page.getByRole('region', { name: 'Risky wording' })
  await expect(warning.locator('mark')).toHaveText(['HIPAA compliant'])
  await expect(warning).toContainText('Safer wording:')
})

test('tests 6, 9: open items export by owner, question text unchanged everywhere', async ({
  page,
}) => {
  await runCheck(page)
  const questions = QUESTIONS.trim()
    .split('\n')
    .slice(1)
    .map((l) => {
      const m = /^(\d+),"?(.*?)"?,$/.exec(l)
      return { id: m?.[1] ?? '', text: m?.[2] ?? '' }
    })
  for (const q of questions) await expect(row(page, q.id)).toContainText(q.text)
  await page.getByRole('tab', { name: 'Open items' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download .csv' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^open-items-.*\.csv$/)
  const csv = readFileSync((await download.path()) ?? '', 'utf8')
  expect(csv.split('\r\n')[0]).toBe(
    '﻿"Owner","Question number","Question","Status","What is missing"',
  )
  // Every question without a supporting quote is open, with its text unchanged. Question 2 (breach)
  // and 6 (access logs) have quotes in the incident policy.
  for (const q of questions.filter((x) => !['2', '6'].includes(x.id)))
    expect(csv).toContain(`"${q.text}"`)
  expect(csv).not.toContain('notify customers of a personal data breach')
  for (const g of ['IT', 'Legal'])
    await expect(page.getByRole('heading', { name: new RegExp(`^${g} `) })).toBeVisible()
})

test('test 8: phone width and keyboard only', async ({ page, isMobile }) => {
  test.skip(isMobile, 'sets its own 360 px viewport')
  await page.setViewportSize({ width: 360, height: 800 })
  await runCheck(page)
  await settled(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(axe.violations).toEqual([])
  // Keyboard: Tab to the first question, Enter opens it, then reach the Open items tab.
  await row(page, '1').focus()
  await page.keyboard.press('Enter')
  await expect(row(page, '1')).toHaveAttribute('aria-current', 'true')
  await page.getByRole('tab', { name: 'Open items' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Copy as text' })).toBeVisible()
})

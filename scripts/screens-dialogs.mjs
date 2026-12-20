// Wave 0: open the sensitive-change pair on /ds and shoot both steps (AR + EN, 1440).
import { chromium } from '@playwright/test'
const BASE = 'http://localhost:3601/nabdi-new-portal-nextjs'
const b = await chromium.launch()
for (const locale of ['ar', 'en']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  await p.goto(`${BASE}/${locale}/ds/`, { waitUntil: 'networkidle' })
  await p.locator('#flow-sensitive-change button').first().click()
  await p.waitForTimeout(400)
  await p.screenshot({ path: `screenshots/dlg-edit-${locale}.png` })
  const dlg = p.getByRole('alertdialog').or(p.getByRole('dialog')).first()
  const note = dlg.locator('textarea')
  if (await note.count()) await note.first().fill(locale === 'ar' ? 'تحديث العقد' : 'Contract update')
  await dlg.getByRole('button', { name: locale === 'ar' ? 'راجع التغيير' : /^Review/ }).click()
  await p.waitForTimeout(400)
  await p.screenshot({ path: `screenshots/dlg-confirm-${locale}.png` })
  await p.close()
}
await b.close()

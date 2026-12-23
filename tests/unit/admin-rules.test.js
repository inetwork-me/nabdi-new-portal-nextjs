// Wave 0 pure rules (review S8): refund ladder, growth rules, channel rules, roles matrix, Hijri spot dates.
import { describe, expect, it } from 'vitest'
import { refundLevel } from '@/components/portal/compositions/flow/refund-ladder'
import {
  smsLength,
  campaignCost,
  checkBannerImage,
  moveItem,
  fillTemplate,
  insertAtCaret,
} from '@/components/portal/compositions/growth/rules'
import { maskMobile, maskEmail, lockedTextChannel, hasTextChannel } from '@/components/portal/compositions/ops/channels'
import { withRequired } from '@/components/portal/compositions/ops/send-to-user'
import { ROLES, ADMIN_ROLES, ADMIN_AREAS, ADMIN_ROLE_CELLS, roleOverride } from '@/lib/domain/roles'
import { toHijri, formatHijri, weekdayName, DEMO_TODAY } from '@/lib/dates'

const strip = (s) => s.replace(/[‪-‮⁦-⁩]/g, '')

describe('refund ladder (brief §6c)', () => {
  it('automatic refunds need no one', () => expect(refundLevel(999999, { automatic: true })).toBe(0))
  it('support up to 500 SAR inclusive', () => {
    expect(refundLevel(1)).toBe(1)
    expect(refundLevel(50000)).toBe(1)
  })
  it('finance above 500 up to 2,000 SAR', () => {
    expect(refundLevel(50001)).toBe(2)
    expect(refundLevel(200000)).toBe(2)
  })
  it('finance manager above 2,000 SAR', () => expect(refundLevel(200001)).toBe(3))
})

describe('smsLength', () => {
  it('GSM-7 single and split', () => {
    expect(smsLength('a'.repeat(160))).toMatchObject({ encoding: 'gsm', segments: 1, limit: 160 })
    expect(smsLength('a'.repeat(161))).toMatchObject({ segments: 2, limit: 306 })
  })
  it('extension characters count twice', () => expect(smsLength('€').units).toBe(2))
  it('Arabic is UCS-2: 70 then 67 per part', () => {
    expect(smsLength('م'.repeat(70))).toMatchObject({ encoding: 'ucs2', segments: 1, limit: 70 })
    expect(smsLength('م'.repeat(71))).toMatchObject({ segments: 2, limit: 134 })
  })
  it('empty text is one segment', () => expect(smsLength('').segments).toBe(1))
})

describe('campaignCost (halalas)', () => {
  it('WhatsApp 5 + SMS 8 per message', () => {
    const c = campaignCost({ whatsapp: 100, sms: 10 })
    expect(c.whatsapp.amount).toBe(500)
    expect(c.sms.amount).toBe(80)
    expect(c.total).toBe(580)
  })
  it('ignores bad counts', () => expect(campaignCost({ whatsapp: -3, sms: 'x' }).total).toBe(0))
})

describe('checkBannerImage', () => {
  it('accepts a small png', () => expect(checkBannerImage({ name: 'a.png', type: 'image/png', size: 1000 })).toBeNull())
  it('rejects other types', () => expect(checkBannerImage({ name: 'a.gif', type: 'image/gif', size: 1 })).toBe('type'))
  it('app limit 300 KB, web 500 KB', () => {
    const f = { name: 'a.jpg', type: 'image/jpeg', size: 300 * 1024 + 1 }
    expect(checkBannerImage(f, 'app')).toBe('size')
    expect(checkBannerImage(f, 'web')).toBeNull()
  })
})

describe('never app-only', () => {
  it('lockedTextChannel / hasTextChannel', () => {
    expect(lockedTextChannel(['sms', 'app'])).toBe('sms')
    expect(lockedTextChannel({ sms: true, whatsapp: true })).toBeNull()
    expect(hasTextChannel(['app', 'email'])).toBe(false)
  })
  it('withRequired adds required channels that are available', () => {
    const rows = [{ key: 'sms' }, { key: 'whatsapp', disabledReason: 'x' }, { key: 'app' }]
    expect(withRequired(rows, ['app'], ['sms', 'whatsapp'])).toEqual(['app', 'sms'])
  })
  it('masks contacts', () => {
    expect(strip(maskMobile('0501236614'))).toBe('+966 50 ••• 6614')
    expect(strip(maskMobile('+966501236614'))).toBe('+966 50 ••• 6614')
    expect(maskMobile('123')).toBe('')
    expect(strip(maskEmail('noura@mail.com'))).toBe('n•••@mail.com')
  })
})

describe('templates and reorder', () => {
  it('fills Arabic and English tokens', () =>
    expect(fillTemplate('{اسم_المريض} / {patient_name}', { patient_name: 'نورة' })).toBe('نورة / نورة'))
  it('inserts at caret', () => expect(insertAtCaret('ab', 'X', 1)).toEqual({ text: 'aXb', caret: 2 }))
  it('moveItem clamps', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1])
    expect(moveItem([1, 2, 3], 2, 9)).toEqual([1, 2, 3])
  })
})

describe('roles', () => {
  it('matrix uses the domain role keys, super locked', () => {
    expect(ADMIN_ROLES.map((r) => r.key)).toEqual(ROLES)
    expect(ADMIN_ROLES[0].locked).toBe(true)
  })
  it('13 areas (V1.5 home visit tracking), every cell filled', () => {
    expect(ADMIN_AREAS).toHaveLength(13)
    for (const a of ADMIN_AREAS) for (const r of ROLES) expect(ADMIN_ROLE_CELLS[a.key][r]).toBeTruthy()
  })
  it('only the finance manager approves settlements', () => {
    expect(ADMIN_ROLE_CELLS.settlements.financeManager.en).toBe('Approve')
    expect(ADMIN_ROLE_CELLS.settlements.finance.en).toBe('Prepare')
  })
  it('?as= accepts role keys only', () => {
    expect(roleOverride('support')).toEqual({ role: 'support' })
    expect(roleOverride('admin')).toBeNull()
  })
})

describe('Hijri spot dates (Umm al-Qura)', () => {
  it('demo today is Thursday 8 Rajab 1448', () => {
    expect(DEMO_TODAY).toBe('2026-12-17')
    expect(toHijri('2026-12-17')).toMatchObject({ year: 1448, month: 7, day: 8 })
    expect(weekdayName('2026-12-17', 'en', 'long')).toBe('Thursday')
  })
  it('1 Shaaban 1448 reads in Arabic and English', () => {
    expect(formatHijri('2027-01-09', 'ar')).toContain('شعبان')
    expect(formatHijri('2027-01-09', 'en')).toContain('Shaaban')
  })
})

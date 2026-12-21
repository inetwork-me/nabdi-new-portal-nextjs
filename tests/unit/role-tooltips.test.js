// One role tooltip for every role-only action (WAVE10 §3.3e, src/lib/domain/role-tooltips.js).
import { describe, expect, test } from 'vitest'
import { createTranslator } from 'use-intl'
import ar from '../../messages/ar/pages.json'
import en from '../../messages/en/pages.json'
import { ACTIONS, ADMIN_ROLE_CELLS, ROLES, can } from '@/lib/domain/roles'
import { roleListText, roleTooltip, roleTooltipText, TOOLTIP_ACTIONS, TOOLTIP_ROLE_ORDER } from '@/lib/domain/role-tooltips'
import { auditLogHref, auditQueryFilters } from '@/lib/domain/audit-log'

const tr = (locale) => createTranslator({ locale, messages: locale === 'ar' ? ar : en, namespace: 'roleTips' })
const text = (action, role, locale, matrix = ADMIN_ROLE_CELLS) => roleTooltipText(action, role, matrix, tr(locale), locale)

describe('role tooltips', () => {
  test('one message group, AR + EN, every role named, a verb for every action', () => {
    for (const m of [ar, en]) {
      expect(typeof m.roleTips.only).toBe('string')
      expect(m.roleTips.auditor).toBeUndefined() // the auditor reads the who-can sentence too (WAVE10_REVIEW M1)
      expect(typeof m.roleTips.nobody).toBe('string')
      for (const r of ROLES) expect(m.roleTips.names[r]).toBeTruthy()
      for (const a of TOOLTIP_ACTIONS) expect(typeof a.split('.').reduce((o, p) => o?.[p], m.roleTips.verbs), a).toBe('string')
    }
    expect(ar.roleTips.names.operations).toBe('التشغيل') // as Figma draws it («التشغيل والمشرف العام بس يدعون مزودين»)
  })

  test('Figma pattern: who can + the action; the AR verb agrees with the role count', () => {
    expect(roleTooltip('provider.invite', 'operations', ADMIN_ROLE_CELLS)).toBeNull()
    expect(TOOLTIP_ROLE_ORDER.at(-1)).toBe('super')
    // Dashboard Auditor view A 58:12149 / EN 59:13218, word for word.
    expect(text('provider.invite', 'auditor', 'ar')).toBe('التشغيل والمشرف العام بس يدعون مزودين')
    expect(text('provider.invite', 'auditor', 'en')).toBe('Only operations and the super admin can invite providers')
    expect(text('provider.invite', 'support', 'ar')).toBe('التشغيل والمشرف العام بس يدعون مزودين')
    expect(text('ticket.handle', 'finance', 'ar')).toBe('التشغيل والدعم والمشرف العام بس يفتحون تذاكر')
    expect(text('ticket.handle', 'finance', 'en')).toBe('Only operations, support and the super admin can open tickets')
    expect(text('settlement.approve', 'finance', 'ar')).toBe('المدير المالي بس يعتمد التسوية')
    expect(text('settlement.approve', 'finance', 'en')).toBe('Only the finance manager can approve the settlement')
    expect(text('admin.invite', 'auditor', 'ar')).toBe('المشرف العام بس يدعو مشرفين')
    expect(text('supplier.review', 'finance', 'ar')).toBe('إدارة التوريد والمشرف العام بس يعتمدون طلبات المزوّدين أو يرفضونها')
    expect(text('audit.open', 'support', 'ar')).toBe('المدير المالي والمدقق والمشرف العام بس يفتحون سجل التدقيق')
    expect(text('audit.open', 'support', 'en')).toBe('Only the finance manager, auditors and the super admin can open the audit log')
    expect(text('audit.open', 'auditor', 'ar')).toBeUndefined()
  })

  test('every tooltip key yields a sentence (or null) for every role, AR + EN', () => {
    for (const a of Object.keys(ACTIONS))
      for (const r of ROLES)
        for (const l of ['ar', 'en']) {
          const s = text(a, r, l)
          if (can(r, a, ADMIN_ROLE_CELLS)) expect(s).toBeUndefined()
          else expect(s && !s.includes('{')).toBeTruthy()
        }
  })

  test('the list follows the matrix in force; keys outside ACTIONS are left to the module', () => {
    const matrix = { ...ADMIN_ROLE_CELLS, reports: { ...ADMIN_ROLE_CELLS.reports, marketing: 'full' } }
    expect(roleTooltip('report.export', 'support', matrix).roles).toContain('marketing')
    expect(roleTooltip('supply.export', 'support', ADMIN_ROLE_CELLS)).toBeNull()
    expect(roleListText([], 'ar', (r) => r)).toBe('')
  })
})

describe('audit log deep links', () => {
  test('href + filters', () => {
    expect(auditLogHref('PR-0142')).toBe('/settings/audit?q=PR-0142')
    expect(auditLogHref(null, 'finance')).toBe('/settings/audit?section=finance')
    expect(auditLogHref()).toBe('/settings/audit')
    expect(auditQueryFilters(new URLSearchParams('q=ZN-01'))).toEqual({ q: 'ZN-01', section: 'all', period: 'all' })
    expect(auditQueryFilters(new URLSearchParams('id=AU-20917&q=x'))).toMatchObject({ q: 'AU-20917' })
    expect(auditQueryFilters(new URLSearchParams('section=nope'))).toBeNull()
    expect(auditQueryFilters(new URLSearchParams(''))).toBeNull()
  })
})

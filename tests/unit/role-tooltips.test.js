// One role tooltip for every role-only action (WAVE10 §3.3e, src/lib/domain/role-tooltips.js).
import { describe, expect, test } from 'vitest'
import ar from '../../messages/ar/pages.json'
import en from '../../messages/en/pages.json'
import { ACTIONS, ADMIN_ROLE_CELLS, ROLES, can } from '@/lib/domain/roles'
import { roleListText, roleTooltip, roleTooltipText, TOOLTIP_ROLE_ORDER } from '@/lib/domain/role-tooltips'
import { auditLogHref, auditQueryFilters } from '@/lib/domain/audit-log'

const tr = (m) => (key, values = {}) => {
  let s = key.split('.').reduce((o, p) => o?.[p], m.roleTips)
  for (const [k, v] of Object.entries(values)) s = s.replace(`{${k}}`, v)
  return s
}
const text = (action, role, locale) => roleTooltipText(action, role, ADMIN_ROLE_CELLS, tr(locale === 'ar' ? ar : en), locale)

describe('role tooltips', () => {
  test('one message group, AR + EN, every role named', () => {
    for (const m of [ar, en]) {
      expect(typeof m.roleTips.only).toBe('string')
      expect(typeof m.roleTips.auditor).toBe('string')
      expect(typeof m.roleTips.nobody).toBe('string')
      for (const r of ROLES) expect(m.roleTips.names[r]).toBeTruthy()
    }
    expect(ar.roleTips.names.operations).toBe('العمليات') // roles matrix label, never «التشغيل»
  })

  test('null when the role can do it; super admin last; auditor reads view-only', () => {
    expect(roleTooltip('provider.invite', 'operations', ADMIN_ROLE_CELLS)).toBeNull()
    expect(TOOLTIP_ROLE_ORDER.at(-1)).toBe('super')
    expect(text('provider.invite', 'support', 'ar')).toBe('هذا الإجراء للعمليات والمشرف العام بس')
    expect(text('provider.invite', 'support', 'en')).toBe('Only operations and the super admin can do this')
    expect(text('ticket.handle', 'finance', 'ar')).toBe('هذا الإجراء للعمليات والدعم والمشرف العام بس')
    expect(text('ticket.handle', 'finance', 'en')).toBe('Only operations, support and the super admin can do this')
    expect(text('settlement.approve', 'finance', 'ar')).toBe('هذا الإجراء للمدير المالي بس')
    expect(text('supplier.review', 'finance', 'ar')).toBe('هذا الإجراء لإدارة التوريد والمشرف العام بس')
    expect(text('provider.invite', 'auditor', 'ar')).toBe('المدقق يشوف بس')
    expect(text('provider.invite', 'auditor', 'en')).toBe('Auditors can only view')
  })

  test('every ACTIONS key yields a sentence (or null) for every role, AR + EN', () => {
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

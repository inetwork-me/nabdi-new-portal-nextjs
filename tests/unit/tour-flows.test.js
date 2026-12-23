import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { ACTIONS, ADMIN_ROLE_CELLS, MODULE_AREAS, ROLES, canOpen } from '@/lib/domain/roles'
import { TOUR_FLOWS, TOUR_FLOW_BY_KEY, flowRoles, flowScope } from '@/lib/domain/tour-flows'
import { TOURS, TOUR_MODULES, TOUR_STEPS, S, SUGGESTED, fillTokens, planTour, tourAccess, tourRoles, toursFor } from '@/lib/domain/tours'
import { clickCompletes, matchRoute, tourProblems } from '@/components/portal/tours/logic'
import { NAMESPACES, PARTS } from '@/i18n/request'

const json = (p) => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../messages', p), 'utf8'))

describe('tour-flows: the 27-flow table', () => {
  it('has 27 flows, ids 1–27 in order, unique keys', () => {
    expect(TOUR_FLOWS).toHaveLength(27)
    expect(TOUR_FLOWS.map((f) => f.id)).toEqual(Array.from({ length: 27 }, (_, i) => i + 1))
    expect(new Set(TOUR_FLOWS.map((f) => f.key)).size).toBe(27)
  })

  it.each(TOUR_FLOWS.map((f) => [f.id, f.key, f]))('flow %i %s: roles, scopes, abilities, module and routes are real', (_, key, f) => {
    expect(f.roles.length).toBeGreaterThanOrEqual(1)
    for (const r of f.roles) expect(ROLES).toContain(r)
    expect(new Set(f.roles).size).toBe(f.roles.length)
    for (const r of Object.keys(f.scopes)) expect(f.roles).toContain(r)
    for (const a of f.abilities) expect(Object.keys(ACTIONS)).toContain(a)
    expect(Object.keys(MODULE_AREAS)).toContain(f.opens)
    expect(TOUR_MODULES).toContain(f.module)
    expect(f.routes.length).toBeGreaterThanOrEqual(1)
    for (const r of f.routes) expect(r.startsWith('/')).toBe(true)
    // At least one listed role opens the flow's module with the seed matrix.
    expect(f.roles.some((r) => canOpen(r, f.opens, ADMIN_ROLE_CELLS))).toBe(true)
    expect(flowRoles(key)).toBe(f.roles)
  })

  it('flows 1, 25 and 26 are for everyone; scopes read as DESIGN_LOG', () => {
    for (const k of ['sign-in', 'alerts-help', 'dashboard']) expect(TOUR_FLOW_BY_KEY[k].roles).toEqual(ROLES)
    expect(flowScope('settlement-approve', 'finance')).toBe('read')
    expect(flowScope('team', 'auditor')).toBe('read')
    expect(flowScope('refund', 'support')).toBe('upTo500')
    expect(flowScope('ticket', 'support')).toBeNull()
    expect(flowScope('ticket', 'marketing')).toBeUndefined()
  })

  it('flow 27 (V1.5) tracks a home visit: super, operations, support; never the auditor', () => {
    const f = TOUR_FLOW_BY_KEY['home-visit']
    expect(f.id).toBe(27)
    expect(f.module).toBe('bookings')
    expect(f.roles).toEqual(['super', 'operations', 'support'])
    expect(f.abilities).toEqual(['homeVisit.messageProvider', 'homeVisit.sendLink'])
    expect(f.routes).toEqual(['/bookings?tab=home-visits', '/bookings/:id'])
    expect(flowScope('home-visit', 'auditor')).toBeUndefined()
  })
})

describe('tours registry skeleton', () => {
  const reem = { id: 'AD-01', role: 'super' }

  it('one tour per flow, steps arrays to fill, nothing offered while empty', () => {
    expect(TOURS.map((t) => t.key)).toEqual(TOUR_FLOWS.map((f) => f.key))
    expect(Object.keys(TOUR_STEPS)).toEqual(TOUR_FLOWS.map((f) => f.key))
    for (const t of TOURS) expect(Array.isArray(t.steps)).toBe(true)
    if (TOURS.every((t) => !t.steps.length)) expect(toursFor(reem, ADMIN_ROLE_CELLS)).toEqual([])
  })

  it('tours with steps pass tourProblems', () => {
    for (const t of TOURS.filter((x) => x.steps.length)) expect(tourProblems(t), t.key).toEqual([])
  })

  it('access follows the flow roles, the module and the scope', () => {
    const tour = { ...TOURS.find((t) => t.key === 'settlement-approve'), steps: [S('open', 'manual', { route: '/finance/settlements/:openSettlement' })] }
    expect(tourAccess({ role: 'financeManager' }, tour, ADMIN_ROLE_CELLS)).toBe('full')
    expect(tourAccess({ role: 'finance' }, tour, ADMIN_ROLE_CELLS)).toBe('read')
    expect(tourAccess({ role: 'marketing' }, tour, ADMIN_ROLE_CELLS)).toBe('none')
    expect(tourProblems(tour)).toEqual([])
  })

  it('planTour drops steps the role cannot do and marks a missing token noRow', () => {
    const tour = {
      ...TOURS.find((t) => t.key === 'settlement-approve'),
      steps: [S('open', 'manual', { route: '/finance/settlements/:openSettlement' }), S('approve', 'click', { target: 'run-approve', needs: 'full' })],
    }
    expect(planTour(tour, { role: 'finance' }, {}, ADMIN_ROLE_CELLS).map((s) => s.key)).toEqual(['open'])
    const plan = planTour(tour, { role: 'financeManager' }, { tokens: { openSettlement: 'ST-1448-28' } }, ADMIN_ROLE_CELLS)
    expect(plan.map((s) => s.key)).toEqual(['open', 'approve'])
    expect(plan[0].route).toBe('/finance/settlements/ST-1448-28')
    expect(planTour(tour, { role: 'financeManager' }, {}, ADMIN_ROLE_CELLS)[0].noRow).toBe(true)
    expect(fillTokens('/x/:nope', {})).toBe('/x/:nope')
  })

  it('role badges: everyone → one «all» badge, else roles with scopes', () => {
    expect(tourRoles('dashboard')).toEqual([{ role: 'all', scope: null }])
    expect(tourRoles('team')).toEqual([
      { role: 'super', scope: null },
      { role: 'auditor', scope: 'read' },
    ])
  })

  it('SUGGESTED names real tours each role is in', () => {
    for (const role of ROLES) for (const k of SUGGESTED[role]) expect(TOUR_FLOW_BY_KEY[k].roles, `${role} ${k}`).toContain(role)
  })

  it('logic: routes and clicks', () => {
    expect(matchRoute('/finance', '?tab=weekly&x=1', '/finance?tab=weekly')).toBe(true)
    expect(matchRoute('/providers/requests/PR-0142', '', '/providers/requests/*')).toBe(true)
    const steps = [S('a', 'manual'), S('b', 'click', { target: 'page-primary' })]
    expect(clickCompletes(steps, 0, (t) => t === 'page-primary', false)).toBe(2)
  })
})

describe('messages: dashboard + tours namespaces', () => {
  it('are registered, with every part file in both locales', () => {
    expect(NAMESPACES).toEqual(expect.arrayContaining(['dashboard', 'tours']))
    for (const loc of ['ar', 'en']) {
      json(`${loc}/dashboard.json`)
      const tours = json(`${loc}/tours.json`)
      for (const m of TOUR_MODULES) expect(tours.card.modules[m], `${loc} ${m}`).toBeTruthy()
      for (const scope of new Set(TOUR_FLOWS.flatMap((f) => Object.values(f.scopes)))) expect(tours.ui.scope[scope], `${loc} ${scope}`).toBeTruthy()
      for (const part of PARTS.tours) json(`${loc}/tours/${part}.json`)
    }
  })
})

// Wave 10 guided tours (brief §6j, docs/WAVE10_MAP.md §2, WAVE10_PLUMBING) + V1.5 tour 27: the 27 tours are defined (do-it steps on
// real anchors), tokens resolve on the seed for every role that runs the tour, role filtering (?as= views, auditor =
// read walk-throughs), the Help card model, «جولة سريعة», and the AR + EN copy (Saudi tone, singular, no «تم»).
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { seedState } from '@/lib/store/store'
import { ACTIONS, ADMIN_ROLE_CELLS, ROLES, can } from '@/lib/domain/roles'
import { adminForRole, currentUser } from '@/lib/domain/session'
import { TOUR_FLOWS } from '@/lib/domain/tour-flows'
import {
  TOURS,
  TOUR_BY_KEY,
  TOUR_TOKENS,
  SUGGESTED,
  planTour,
  quickTourFor,
  stepsFor,
  suggestedFor,
  tokensOf,
  tourAccess,
  tourCard,
  tourKeysFor,
  tourTokens,
  tourUserKey,
  toursFor,
} from '@/lib/domain/tours'
import { isRawTarget, tourProblems } from '@/components/portal/tours/logic'

const ROOT = path.resolve(import.meta.dirname, '../..')
const json = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'messages', p), 'utf8'))
const PARTS = ['ops', 'money', 'growth', 'platform']
const copyOf = (loc) => Object.assign({}, ...PARTS.map((p) => json(`${loc}/tours/${p}.json`)))
const COPY = { ar: copyOf('ar'), en: copyOf('en') }

/* ------------------------------------------------------------------ anchors in src */

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(p)
  }
  return out
}
const SRC = walk(path.join(ROOT, 'src')).filter((f) => !/[\\/]lib[\\/]domain[\\/]tour|[\\/]portal[\\/]tours[\\/]/.test(f))
const TEXT = SRC.map((f) => fs.readFileSync(f, 'utf8')).join('\n')
const LITERALS = new Set()
const PREFIXES = new Set()
const SUFFIXES = new Set()
for (const line of TEXT.split('\n')) {
  if (!/tour/i.test(line)) continue
  for (const m of line.matchAll(/['"]([a-z][a-z0-9]*(?:-[a-z0-9]+)+)['"]/g)) LITERALS.add(m[1])
  for (const m of line.matchAll(/data-tour(?:-fallback)?="([a-z0-9-]+)"/g)) LITERALS.add(m[1])
  for (const m of line.matchAll(/tour="([a-z0-9-]+)"/g)) LITERALS.add(m[1])
  for (const m of line.matchAll(/`([a-z][a-z0-9-]*-)\$\{/g)) PREFIXES.add(m[1])
  for (const m of line.matchAll(/\}(-[a-z0-9-]+)`/g)) SUFFIXES.add(m[1])
}
/** Template ids anywhere in src (data-testid={`rules-edit-${group}`}). */
const ALL_PREFIXES = new Set([...TEXT.matchAll(/`([a-z][a-z0-9-]*-)\$\{/g)].map((m) => m[1]))
const inSrc = (n) => TEXT.includes(n) || [...ALL_PREFIXES].some((p) => n.startsWith(p) && n.length > p.length)
// Generated ids: TabsRow `tab-<value>`, sidebar / rail `nav-<module>`, PageActions slots, the user menu items.
const SLOTS = ['page-primary', 'page-secondary', 'page-export', 'page-after', 'page-more', 'greeting-primary', 'greeting-secondary', 'greeting-more', 'user-menu', 'nav', 'identity']
const knownAnchor = (id) =>
  SLOTS.includes(id) || LITERALS.has(id) || [...PREFIXES].some((p) => id.startsWith(p) && id.length > p.length) || [...SUFFIXES].some((x) => id.endsWith(x) && id.length > x.length)
/** Raw selectors: every data-testid / data-slot value they name is in src. */
const rawNames = (sel) => [...sel.matchAll(/data-(?:testid|slot)=["']?([a-z0-9-]+)/g)].map((m) => m[1]).filter((n) => !n.startsWith('alert-dialog') && !n.startsWith('dialog-') && !n.startsWith('drawer-'))

/* ------------------------------------------------------------------ helpers */

const seed = () => seedState()
const userFor = (s, role) => adminForRole(s.data.admins, role)
const allSteps = TOURS.flatMap((t) => t.steps.map((st) => ({ tour: t.key, ...st })))

describe('tours: the 27 tours are defined', () => {
  it('one tour per flow, every tour has steps and passes tourProblems', () => {
    expect(TOURS).toHaveLength(27)
    expect(TOURS.map((t) => t.key)).toEqual(TOUR_FLOWS.map((f) => f.key))
    for (const t of TOURS) {
      expect(t.steps.length, t.key).toBeGreaterThanOrEqual(5)
      expect(tourProblems(t), t.key).toEqual([])
    }
  })

  it('every target is a known data-tour anchor (or fallback / generated id) or a raw selector on real attributes', () => {
    const bad = []
    for (const st of allSteps) {
      for (const field of ['target', 'avoid']) {
        const target = st[field]
        if (!target) continue
        const plain = target.replace(/:([a-zA-Z]+)/g, 'X')
        if (isRawTarget(plain)) {
          for (const n of rawNames(plain)) if (!inSrc(n)) bad.push(`${st.tour}.${st.key}: ${n}`)
        } else if (!knownAnchor(plain)) bad.push(`${st.tour}.${st.key}: ${target}`)
      }
      if (st.selector) for (const n of rawNames(st.selector)) if (!inSrc(n)) bad.push(`${st.tour}.${st.key} selector: ${n}`)
    }
    expect(bad).toEqual([])
  })

  it('needs names an ACTIONS ability; when names a fact tourTokens computes', () => {
    const { facts } = tourTokens(seed(), userFor(seed(), 'super'))
    for (const st of allSteps) {
      if (st.needs) expect(Object.keys(ACTIONS), `${st.tour}.${st.key}`).toContain(st.needs.replace(/^!/, ''))
      if (st.when) expect(Object.keys(facts), `${st.tour}.${st.key}`).toContain(st.when.replace(/^!/, ''))
    }
  })

  const PSEUDO = ['disabled', 'checked', 'visible', 'focus', 'hover', 'empty']
  it('every :token in a step is a TOUR_TOKENS name, and every TOUR_TOKENS name is used', () => {
    const used = new Set()
    for (const st of allSteps)
      for (const f of ['route', 'path', 'target']) {
        // CSS pseudo-classes in raw selectors (:not(…), :disabled, :last-child) are not tokens.
        for (const m of String(st[f] ?? '').matchAll(/:([a-zA-Z]+)(?![a-zA-Z(-])/g)) {
          if (PSEUDO.includes(m[1])) continue
          expect(TOUR_TOKENS, `${st.tour}.${st.key} ${f}`).toContain(m[1])
          used.add(m[1])
        }
      }
    expect([...used].sort()).toEqual([...TOUR_TOKENS].sort())
  })
})

describe('tours: tokens from live data', () => {
  it('every token resolves at seed load (drawn records)', () => {
    const s = seed()
    const { tokens } = tourTokens(s, userFor(s, 'super'))
    expect(tokens).toMatchObject({
      providerRequest: 'PR-0142',
      reviewRequest: 'PR-0146',
      readyRequest: 'PR-0143',
      taiba: 'PR-0009',
      charityRequest: 'CHR-0031',
      wasl: 'CHR-0007',
      noura: 'U-20417',
      booking: 'BK-48172',
      ticket: 'NB-T-2304',
      order: 'OR-11846',
      openSettlement: 'ST-1448-28',
      template: 'TP-021',
      lateShipment: 'SH-90377',
      supplierRequest: 'SP-0318',
      dispute: 'DR-0142',
      admin: 'AD-07',
      homeVisit: 'HC-3316',
    })
    for (const k of TOUR_TOKENS) expect(tokens[k], k).toBeTruthy()
  })

  it('the refund token follows the role’s ladder; support is shown one it can’t approve', () => {
    const s = seed()
    const of = (role) => tourTokens(s, userFor(s, role))
    expect(of('support').tokens.refund).toBe('RF-0912')
    expect(of('support').facts.canApproveRefund).toBe(false)
    expect(of('finance').facts.canApproveRefund).toBe(true)
    expect(of('financeManager').tokens.refund).toBe('RF-0914')
    expect(of('financeManager').facts.canApproveRefund).toBe(true)
  })

  it('tokens move with the data, never stuck on a used row (null → the step is explained)', () => {
    const s = seed()
    s.data.tickets = s.data.tickets.map((t) => (t.id === 'NB-T-2304' ? { ...t, status: 'resolved' } : t))
    const after = tourTokens(s, userFor(s, 'super')).tokens.ticket
    expect(after).toBeTruthy()
    expect(after).not.toBe('NB-T-2304')
    s.data.disputes = []
    expect(tourTokens(s, userFor(s, 'super')).tokens.dispute).toBeNull()
    const plan = planTour(TOUR_BY_KEY['supply-ops'], userFor(s, 'super'), tourTokens(s, userFor(s, 'super')), ADMIN_ROLE_CELLS)
    expect(plan.find((p) => p.key === 'decision').noRow).toBe(true)
  })

  it('tour 27: homeVisit = the most-late live visit, else the first live one; hasLateVisit follows', () => {
    const s = seed()
    expect(tourTokens(s, userFor(s, 'support')).facts.hasLateVisit).toBe(true)
    // HC-3316 arrives: no late visit left → a live visit is still offered, the late step is dropped.
    s.data.bookings = s.data.bookings.map((b) =>
      b.id === 'HC-3316' ? { ...b, tracking: { ...b.tracking, events: [...b.tracking.events, { step: 'arrived', at: '2026-12-17T16:29:00+03:00' }] } } : b,
    )
    const { tokens, facts } = tourTokens(s, userFor(s, 'support'))
    expect(facts.hasLateVisit).toBe(false)
    expect(tokens.homeVisit).toBeTruthy()
    expect(stepsFor(TOUR_BY_KEY['home-visit'], userFor(s, 'support'), facts, s.data.roleMatrix).map((p) => p.key)).not.toContain('late')
  })

  it('facts read the seed: run stages ahead, audit section by role', () => {
    const s = seed()
    const f = (role) => tourTokens(s, userFor(s, role)).facts
    expect(f('financeManager')).toMatchObject({ runNeedsStart: true, runNeedsWafeq: true, runSent: false, runAtApprove: false, ibanException: true })
    expect(f('super').hasAuditSection).toBe(true)
    expect(f('auditor').hasAuditSection).toBe(true)
    expect(f('support').hasAuditSection).toBe(false)
  })
})

describe('tours: roles', () => {
  const s = seed()
  const keys = (role) => tourKeysFor(userFor(s, role), s.data.roleMatrix)

  it('each role sees exactly the tours of its flows (DESIGN_LOG «Flow → roles»)', () => {
    for (const role of ROLES) {
      const expected = TOUR_FLOWS.filter((f) => f.roles.includes(role)).map((f) => f.key)
      expect(keys(role), role).toEqual(expected)
    }
    expect(keys('auditor')).toEqual(['sign-in', 'team', 'reports', 'alerts-help', 'dashboard']) // flow 4 = finance manager, super (WAVE10_REVIEW m8)
    expect(keys('marketing')).toEqual(['sign-in', 'banner', 'template', 'campaign', 'alerts-help', 'dashboard'])
  })

  it('every role that runs a tour gets ≥ 3 steps, its first step has a route and no token is missing at seed', () => {
    for (const role of ROLES) {
      const u = userFor(s, role)
      const tok = tourTokens(s, u)
      for (const t of toursFor(u, s.data.roleMatrix)) {
        const plan = planTour(t, u, tok, s.data.roleMatrix)
        expect(plan.length, `${role} ${t.key}`).toBeGreaterThanOrEqual(3)
        expect(plan[0].route, `${role} ${t.key}`).toBeTruthy()
        expect(plan.filter((p) => p.noRow).map((p) => p.key), `${role} ${t.key}`).toEqual([])
      }
    }
  })

  it('read roles walk through: no confirm (gone) steps and nothing they can’t do', () => {
    const reads = [
      ['auditor', 'team'],
      ['operations', 'user'],
      ['finance', 'settlement-approve'],
    ]
    for (const [role, key] of reads) {
      const u = userFor(s, role)
      expect(tourAccess(u, key, s.data.roleMatrix), `${role} ${key}`).toBe('read')
      const plan = planTour(TOUR_BY_KEY[key], u, tourTokens(s, u), s.data.roleMatrix)
      expect(plan.filter((p) => p.advanceOn === 'gone').map((p) => p.key), `${role} ${key}`).toEqual([])
      for (const p of plan) if (p.needs && !p.needs.startsWith('!')) expect(can(role, p.needs, s.data.roleMatrix), `${role} ${key}.${p.key}`).toBe(true)
      // Never «اضغط» on a locked control: a read walk-through has no click steps on role-gated controls (m8).
      expect(plan.filter((p) => p.advanceOn === 'click' && p.key !== 'row').map((p) => p.key), `${role} ${key}`).toEqual([])
    }
  })

  it('limited roles get their part only', () => {
    const plan = (role, key) => stepsFor(TOUR_BY_KEY[key], userFor(s, role), tourTokens(s, userFor(s, role)).facts, s.data.roleMatrix).map((p) => p.key)
    expect(plan('support', 'provider-message-suspend')).toEqual(['message', 'messageSend', 'suspendRead'])
    expect(plan('financeManager', 'shipping')).not.toContain('notify')
    expect(plan('financeManager', 'shipping')).toContain('fee')
    expect(plan('operations', 'shipping')).not.toContain('fee')
    expect(plan('finance', 'rules')).not.toContain('edit')
    expect(plan('finance', 'rules')).toContain('report')
    expect(plan('support', 'noof')).toContain('rulesRead')
    expect(plan('support', 'refund')).not.toContain('approveConfirm')
    expect(plan('finance', 'refund')).toContain('approveConfirm')
    expect(plan('auditor', 'dashboard')).toContain('changes')
    expect(plan('marketing', 'dashboard')).toContain('changesLocked')
    // m7: no stat cards / rows for marketing → the tour starts at the (empty) Needs attention card.
    expect(plan('marketing', 'dashboard').slice(0, 2)).toEqual(['attentionEmpty', 'integrations'])
    expect(plan('marketing', 'dashboard')).toContain('inviteRead')
    expect(plan('super', 'dashboard').slice(0, 4)).toEqual(['stats', 'attention', 'row', 'back'])
    expect(plan('support', 'refund')).toContain('approveRead')
    expect(plan('auditor', 'team')).toEqual(expect.arrayContaining(['inviteRead', 'roleRead', 'matrixRead']))
    // V1.5 tour 27: the whole walk for support (late visit at seed → the «متأخرة» step); nothing for the auditor.
    expect(plan('support', 'home-visit')).toEqual(['live', 'map', 'late', 'track', 'detail', 'timeline', 'practitioner', 'message', 'messageSend', 'link', 'linkSend'])
    expect(tourAccess(userFor(s, 'auditor'), 'home-visit', s.data.roleMatrix)).toBe('none')
    expect(tourAccess(userFor(s, 'marketing'), 'home-visit', s.data.roleMatrix)).toBe('none')
  })

  it('a role switched with ?as= sees its own list', () => {
    const st = seed()
    st.session.asRole = 'support'
    const u = currentUser(st)
    expect(u.role).toBe('support')
    expect(tourKeysFor(u, st.data.roleMatrix)).toEqual(keys('support'))
    expect(tourUserKey(st)).toBe(`${st.session.userId}:support`)
  })
})

describe('tours: Help card and «جولة سريعة»', () => {
  it('suggested: 4 runnable tours per role, super as the lead decided', () => {
    const s = seed()
    for (const role of ROLES) {
      const u = userFor(s, role)
      const sug = suggestedFor(u, s.data.roleMatrix).map((t) => t.key)
      expect(sug.length, role).toBe(4)
      for (const k of sug) expect(tourAccess(u, k, s.data.roleMatrix), `${role} ${k}`).not.toBe('none')
      expect(sug.slice(0, SUGGESTED[role].length).filter((k) => SUGGESTED[role].includes(k)).length, role).toBeGreaterThanOrEqual(3)
    }
    expect(suggestedFor(userFor(s, 'super'), s.data.roleMatrix).map((t) => t.key)).toEqual(['dashboard', 'provider-request', 'rules', 'team'])
  })

  it('the card lists the role’s tours with roles, steps and progress; super vs auditor', () => {
    const s = seed()
    const sup = tourCard(s)
    expect(sup.total).toBe(24)
    expect(sup.suggested.map((r) => r.key)).toEqual(['dashboard', 'provider-request', 'rules', 'team'])
    const team = sup.suggested.find((r) => r.key === 'team')
    expect(team.roles).toEqual([
      { role: 'super', scope: null },
      { role: 'auditor', scope: 'read' },
    ])
    expect(team.steps).toBe(12)
    const s2 = seed()
    s2.session.asRole = 'auditor'
    const aud = tourCard(s2)
    expect(aud.total).toBe(5)
    expect(aud.groups.flatMap((g) => g.tours.map((r) => r.key))).toEqual(['sign-in', 'team', 'reports', 'alerts-help', 'dashboard'])
    expect(aud.groups.flatMap((g) => g.tours).find((r) => r.key === 'team').steps).toBeLessThan(team.steps)
  })

  it('«جولة سريعة» = the first suggested tour not done yet', () => {
    const s = seed()
    expect(quickTourFor(s)).toBe('dashboard')
    s.tours = { [tourUserKey(s)]: { done: { dashboard: 'x' }, dismissed: {} } }
    expect(quickTourFor(s)).toBe('provider-request')
    expect(tourCard(s).suggested.find((r) => r.key === 'dashboard').done).toBe(true)
    s.session.asRole = 'marketing'
    expect(quickTourFor(s)).toBe('dashboard')
  })
})

describe('tours: copy (AR + EN)', () => {
  const FORMAL = /(^|[^\u0621-\u064A])تم($|[^\u0621-\u064A])/
  const PLURAL = /(اضغطوا|اختاروا|اكتبوا|كمّلوا|افتحوا|شوفوا|ارجعوا|رجّعوا|سوّوا)/

  it('every tour has a title, summary and done text; every step a title and text, in both locales', () => {
    for (const loc of ['ar', 'en']) {
      for (const t of TOURS) {
        const c = COPY[loc][t.key]
        expect(c, `${loc} ${t.key}`).toBeTruthy()
        for (const f of ['title', 'summary', 'done']) expect(c[f], `${loc} ${t.key}.${f}`).toBeTruthy()
        for (const st of t.steps) {
          expect(c.steps?.[st.key]?.title, `${loc} ${t.key}.${st.key}.title`).toBeTruthy()
          expect(c.steps?.[st.key]?.text, `${loc} ${t.key}.${st.key}.text`).toBeTruthy()
        }
        expect(Object.keys(c.steps).sort(), `${loc} ${t.key} has no stray steps`).toEqual(t.steps.map((st) => st.key).sort())
      }
    }
  })

  it('Arabic: Saudi tone, singular, never the formal «تم»', () => {
    const strings = []
    const collect = (v) => (typeof v === 'string' ? strings.push(v) : v && typeof v === 'object' && Object.values(v).forEach(collect))
    collect(COPY.ar)
    collect(json('ar/tours.json'))
    for (const s of strings) {
      expect(FORMAL.test(s), s).toBe(false)
      expect(PLURAL.test(s), s).toBe(false)
    }
  })

  it('the tours card + ui copy exists in both locales with the same keys', () => {
    const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]))
    expect(keys(json('en/tours.json')).sort()).toEqual(keys(json('ar/tours.json')).sort())
  })

  it('tokens are only used where tokensOf finds them (copy never names a seed id that may move)', () => {
    for (const st of allSteps) for (const f of ['route', 'path']) if (st[f]) expect(tokensOf(st[f]).every((k) => TOUR_TOKENS.includes(k))).toBe(true)
    const ids = /\b(PR-0142|PR-0143|PR-0146|NB-T-2304|RF-0912|RF-0914|OR-11846|BK-48172|SP-0318|DR-0142|AD-07|NF-88190)\b/
    for (const loc of ['ar', 'en']) for (const t of TOURS) expect(ids.test(JSON.stringify(COPY[loc][t.key])), `${loc} ${t.key}`).toBe(false)
  })
})

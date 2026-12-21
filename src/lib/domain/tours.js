// Guided tours registry (Main brief §6j, docs/WAVE10_MAP.md §2). Pure: the client runner (components/portal/tours/**),
// tour-actions.js (start / step / end, through write()) and the unit tests read it. Ported from charity-portal-web
// @ f97c7a8 with the registry rewritten for the Main 26-flow table (tour-flows.js).
//
// TOURS = 26 entries, one per flow (id = DESIGN_LOG flow number, key = flow key = the tour id used by entry points and
// copy: messages/<loc>/tours.json + tours/<part>.json › <key>.{title, summary?, done?, steps.<step>.{title, text, missing?}}).
//
// LEAD PLUMBING (Wave 10): the steps are empty. Builder B fills TOUR_STEPS (one array per key, S(...) steps), TOUR_TOKENS
// / tourTokens and SUGGESTED stays as the map proposes unless B changes it. A tour with no steps is not offered to anyone
// (toursFor), so the runner and every entry point stay idle until its steps land.
import { ROLES, can, canOpen } from './roles'
import { currentUser, roleMatrix } from './session'
import { TOUR_FLOWS, TOUR_FLOW_BY_KEY } from './tour-flows'

/**
 * @typedef {'click'|'input'|'route'|'open'|'gone'|'manual'} AdvanceOn
 * @typedef {Object} TourStep
 * @property {string} key          unique in the tour; copy at tours › <tour>.steps.<key>
 * @property {AdvanceOn} advanceOn  how the step is done (logic.js header)
 * @property {string} [route]       the page the runner takes the user to first (may hold :tokens; first step needs one)
 * @property {string} [target]      a data-tour id or a raw CSS selector (may hold :tokens)
 * @property {string} [path]        route steps: the URL to wait for (':tokens', trailing '*' = prefix, '?k=v' must match)
 * @property {string} [selector]    open steps: the CSS selector that shows up
 * @property {string} [match]       input steps: RegExp source the value must match
 * @property {boolean} [optional]   skipped (not explained) when it can't be done
 * @property {string} [needs]       an ACTIONS key (roles.js) the role must be able to do; 'full' = the tour's ability;
 *                                  '!<ability>' = only for roles WITHOUT it (read-only explanations)
 * @property {string} [when]        a fact name from tourTokens ('!fact' = when false)
 * @property {number} [waitFor]     ms before a missing target is explained (default 6000)
 * @property {string} [avoid]       a target the card must keep clear of
 * @property {'bottom'|'top'|'start'|'end'} [placement]
 *
 * @typedef {Object} Tour
 * @property {number} id
 * @property {string} key
 * @property {string} flow          = key (TOUR_FLOWS)
 * @property {string} module        TOUR_MODULES group
 * @property {string|null} ability  the first gating ability of the flow ('full' steps use it)
 * @property {boolean} seed
 * @property {string[]} pages       quick-tour page patterns (no query)
 * @property {number} minutes
 * @property {TourStep[]} steps
 */

/** Step helper: S('open-row', 'route', { target: 'provider-row', path: '/providers/requests/*' }). */
export const S = (key, advanceOn, rest = {}) => ({ key, advanceOn, ...rest })

/**
 * The steps of each tour, by key. BUILDER B fills these (inline, or imported from per-area files). Keep every key.
 * @type {Record<string, TourStep[]>}
 */
export const TOUR_STEPS = Object.fromEntries(TOUR_FLOWS.map((f) => [f.key, []]))

const minutesOf = (n) => (n <= 4 ? 2 : n <= 7 ? 3 : 4)
const pagesOf = (routes) => [...new Set(routes.map((r) => r.split('?')[0]))]

/** @type {Tour[]} */
export const TOURS = TOUR_FLOWS.map((f) => {
  const steps = TOUR_STEPS[f.key] ?? []
  return {
    id: f.id,
    key: f.key,
    flow: f.key,
    module: f.module,
    ability: f.abilities[0] ?? null,
    seed: f.seed,
    pages: pagesOf(f.routes),
    minutes: minutesOf(steps.length),
    steps,
  }
})

export const TOUR_BY_KEY = Object.fromEntries(TOURS.map((t) => [t.key, t]))
export const TOUR_KEYS = TOURS.map((t) => t.key)

/** Module order of the «كل الجولات» Sheet (WAVE10_MAP §2.3; copy tours.card.modules.<module>). */
export const TOUR_MODULES = ['account', 'providers', 'users', 'charities', 'bookings', 'money', 'growth', 'platform', 'settings', 'reports', 'help', 'shell']

/* ------------------------------------------------------------------ who sees a tour */

const roleOf = (user) => user?.role ?? null

/**
 * 'full' | 'part' | 'read' | 'none' for this admin (role + matrix in force). A tour is offered when it has steps, the
 * role is in its flow's roles, and the role opens the flow's module. 'read' = a walk-through (lead decision 7): the
 * steps with `needs` the role can't do are dropped by planTour, disabled controls are explained.
 */
export function tourAccess(user, tourOrKey, matrix) {
  const tour = typeof tourOrKey === 'string' ? TOUR_BY_KEY[tourOrKey] : tourOrKey
  const role = roleOf(user)
  const flow = tour && TOUR_FLOW_BY_KEY[tour.flow]
  if (!role || !tour || !flow || !tour.steps?.length) return 'none'
  if (!flow.roles.includes(role) || !canOpen(role, flow.opens, matrix)) return 'none'
  const scope = flow.scopes[role]
  return scope === 'read' ? 'read' : scope ? 'part' : 'full'
}

/** The tours this admin can run (registry order). */
export const toursFor = (user, matrix) => TOURS.filter((t) => tourAccess(user, t, matrix) !== 'none')
export const tourKeysFor = (user, matrix) => toursFor(user, matrix).map((t) => t.key)

/** May this admin run the step? needs = ability ('full' = the tour's) or '!ability' (only admins without it). */
export function stepAllowed(step, user, tour, matrix) {
  if (!step.needs) return true
  const role = roleOf(user)
  if (step.needs.startsWith('!')) return !can(role, step.needs.slice(1), matrix)
  const ability = step.needs === 'full' ? tour?.ability : step.needs
  return ability ? can(role, ability, matrix) : true
}
const factOk = (when, facts) => !when || (when.startsWith('!') ? !facts[when.slice(1)] : !!facts[when])
/** The steps an admin runs (role-limited admins get the shorter list), before tokens. */
export const stepsFor = (tour, user, facts = {}, matrix) => (tour ? tour.steps.filter((st) => stepAllowed(st, user, tour, matrix) && factOk(st.when, facts)) : [])

/** Role badges: [{ role, scope }]; every role with no scope → [{ role: 'all', scope: null }] («الكل»). */
export function tourRoles(key) {
  const f = TOUR_FLOW_BY_KEY[key]
  if (!f) return []
  const scoped = Object.keys(f.scopes)
  if (f.roles.length === ROLES.length && !scoped.length) return [{ role: 'all', scope: null }]
  return f.roles.map((role) => ({ role, scope: f.scopes[role] ?? null }))
}

/** The Help card's 4 suggested tours per role (WAVE10_MAP §2.3; topped up from the admin's other tours). */
export const SUGGESTED = {
  // super: the map proposed settlement-prepare, but flow 12 is finance + finance manager only (DESIGN_LOG) → rules.
  super: ['dashboard', 'provider-request', 'rules', 'team'],
  operations: ['dashboard', 'provider-request', 'ticket', 'shipping'],
  support: ['dashboard', 'ticket', 'refund', 'noof'],
  finance: ['dashboard', 'settlement-prepare', 'refund', 'reports'],
  financeManager: ['dashboard', 'settlement-approve', 'rules', 'provider-commission'],
  marketing: ['dashboard', 'banner', 'campaign', 'template'],
  supply: ['dashboard', 'supplier', 'supply-ops', 'alerts-help'],
  auditor: ['dashboard', 'reports', 'team', 'alerts-help'],
}
export function suggestedFor(user, matrix) {
  if (!user) return []
  const mine = toursFor(user, matrix)
  const keys = new Set(mine.map((t) => t.key))
  const picked = (SUGGESTED[user.role] ?? []).filter((k) => keys.has(k))
  for (const t of mine) if (picked.length < 4 && !picked.includes(t.key)) picked.push(t.key)
  return picked.slice(0, 4).map((k) => TOUR_BY_KEY[k])
}

/* ------------------------------------------------------------------ tokens (WAVE10_MAP §2.4) */

/** Token names a step's route / path / target may hold as `:name` (BUILDER B: resolve them in tourTokens). */
export const TOUR_TOKENS = [
  'providerRequest',
  'readyRequest',
  'taiba',
  'charityRequest',
  'wasl',
  'noura',
  'booking',
  'ticket',
  'refund',
  'openSettlement',
  'template',
  'lateShipment',
  'zone',
  'handover',
  'supplierRequest',
  'dispute',
  'admin',
]

/**
 * Token values + facts for this admin, read from the live store at tour-start: { tokens: { name: id | null }, facts:
 * { name: boolean } } (facts: runAtApprove, tamaraSoon, hasAuditSection, …). BUILDER B: compute each from the domain
 * helpers (map §2.4). Until then every token is null (a step that names one is explained, never stuck).
 */
export function tourTokens(state, user = currentUser(state)) {
  return { tokens: Object.fromEntries(TOUR_TOKENS.map((k) => [k, null])), facts: {} }
}

const TOKEN_RE = /:([a-zA-Z]+)/g
export const tokensOf = (s) => [...String(s ?? '').matchAll(TOKEN_RE)].map((m) => m[1]).filter((k) => TOUR_TOKENS.includes(k))
/** Fill the :tokens of `s` (a route, a path or a target) from `values`; a token without a value → null. */
export function fillTokens(s, values, { encode = true } = {}) {
  if (s == null) return s
  let missing = false
  const out = String(s).replace(TOKEN_RE, (m, k) => {
    if (!TOUR_TOKENS.includes(k)) return m
    const v = values?.[k]
    if (v == null) missing = true
    return v == null ? '' : encode ? encodeURIComponent(v) : String(v)
  })
  return missing ? null : out
}

/**
 * The plan of a tour for this admin: its steps with tokens filled. A step whose route / path / target names a row that
 * isn't there gets `noRow` (explained at once; the runner offers «رجّع بيانات التجربة» on a `seed` tour).
 */
export function planTour(tour, user, { tokens = {}, facts = {} } = {}, matrix) {
  return stepsFor(tour, user, facts, matrix).map((st) => {
    const out = { ...st }
    delete out.when
    let noRow = false
    for (const f of ['route', 'path', 'target']) {
      if (out[f] == null || !tokensOf(out[f]).length) continue
      const v = fillTokens(out[f], tokens, { encode: f !== 'target' })
      if (v == null) noRow = true
      out[f] = v
    }
    if (noRow) out.noRow = true
    return out
  })
}

/* ------------------------------------------------------------------ progress (store top-level `tours`, kept by reset) */

/** Progress key: the signed-in admin + the ?as= view (each view keeps its own runs). */
export const tourUserKey = (state) => `${state.session?.userId ?? 'anon'}:${state.session?.asRole ?? 'me'}`

/** { pending, step, steps, startedAt, runId, done, dismissed } for the current admin key. */
export function tourProgress(state, key = tourUserKey(state)) {
  const t = state.tours?.[key] ?? {}
  const pending = t.pending && TOUR_BY_KEY[t.pending] ? t.pending : null
  return {
    pending,
    step: pending && Number.isInteger(t.step) ? t.step : pending ? 0 : null,
    steps: pending && Array.isArray(t.steps) ? t.steps : null,
    startedAt: t.startedAt ?? null,
    runId: t.runId ?? null,
    done: t.done ?? {},
    dismissed: t.dismissed ?? {},
  }
}

/** The running tour of the current admin ({ tour, step, steps, startedAt, runId }) or null. */
export function activeTour(state) {
  const p = tourProgress(state)
  return p.pending && p.steps?.length ? { tour: p.pending, step: p.step, steps: p.steps, startedAt: p.startedAt, runId: p.runId } : null
}

/** Has this admin finished or dismissed the tour (Dashboard first-visit Alert: `seenTour(state, 'dashboard')`)? */
export function seenTour(state, key) {
  const p = tourProgress(state)
  return Boolean(p.done[key] || p.dismissed[key])
}

/**
 * The Help card model: { suggested: Row[], groups: [{ module, tours: Row[] }], total }.
 * Row = { key, minutes, steps (their step count), roles, done, pending }.
 */
export function tourCard(state, user = currentUser(state)) {
  const matrix = roleMatrix(state)
  const p = tourProgress(state)
  const { facts } = tourTokens(state, user)
  const row = (t) => ({
    key: t.key,
    minutes: t.minutes,
    steps: stepsFor(t, user, facts, matrix).length,
    roles: tourRoles(t.key),
    done: !!p.done[t.key],
    pending: p.pending === t.key,
  })
  const mine = toursFor(user, matrix)
  return {
    suggested: suggestedFor(user, matrix).map(row),
    groups: TOUR_MODULES.map((module) => ({ module, tours: mine.filter((t) => t.module === module).map(row) })).filter((g) => g.tours.length),
    total: mine.length,
  }
}

/** «جولة سريعة»: the admin's first suggested tour not done yet (else the first suggested); null when none. */
export function quickTourFor(state, user = currentUser(state)) {
  const p = tourProgress(state)
  const list = suggestedFor(user, roleMatrix(state))
  return (list.find((t) => !p.done[t.key]) ?? list[0])?.key ?? null
}

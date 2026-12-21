// Guided tours · progress actions (browser only; ported from charity-portal-web @ f97c7a8, WAVE10_MAP §2.1). Everything
// goes through write(): progress lives in the store's top-level `tours` (outside `data`, so sign-in, ?reset=1 and
// «رجّع بيانات التجربة» keep it), keyed by tourUserKey (admin id + ?as= view):
//   tours[userKey] = { pending, step, steps (the plan: tokens filled), startedAt, runId, done: { key: at }, dismissed }
import { DEMO_NOW } from '@/lib/clock'
import { getState, logEvent, reset, write } from '@/lib/store/store'
import { currentUser, roleMatrix } from './session'
import { TOUR_BY_KEY, planTour, tourAccess, tourTokens, tourUserKey } from './tours'

const slot = (s) => {
  const key = tourUserKey(s)
  s.tours ??= {}
  s.tours[key] ??= { done: {}, dismissed: {} }
  return s.tours[key]
}

let seq = 0
const newRunId = () => `run-${Date.now().toString(36)}-${(++seq).toString(36)}`

/**
 * Start a tour for the signed-in admin: checks access, plans the steps for their role and resolves the tokens from the
 * live data. → { ok: true, tour, steps, startedAt, runId } | { ok: false, reason: 'unknown' | 'role' }.
 */
export function startTour(key) {
  const tour = TOUR_BY_KEY[key]
  if (!tour) return { ok: false, reason: 'unknown' }
  const state = getState()
  const user = currentUser(state)
  const matrix = roleMatrix(state)
  if (tourAccess(user, tour, matrix) === 'none') return { ok: false, reason: 'role' }
  const steps = planTour(tour, user, tourTokens(state, user), matrix)
  if (!steps.length) return { ok: false, reason: 'role' }
  const runId = newRunId()
  write((s) => {
    Object.assign(slot(s), { pending: key, step: 0, steps, startedAt: DEMO_NOW, runId })
    logEvent(s, { type: 'tourStart', tour: key })
  })
  return { ok: true, tour: key, steps, startedAt: DEMO_NOW, runId }
}

/** The run moved to step i (the resume point). */
export function stepTour(key, i) {
  const s0 = getState()
  const cur = s0.tours?.[tourUserKey(s0)]
  if (!cur || cur.pending !== key || cur.step === i) return
  write((s) => void (slot(s).step = i))
}

/** End the run: 'done' marks it finished; 'closed' (ended half-way, or «مو الحين» on the Dashboard Alert) dismisses it. */
export function endTour(key, outcome = 'closed') {
  write((s) => {
    const p = slot(s)
    if (p.pending === key) Object.assign(p, { pending: null, step: null, steps: null, runId: null })
    if (outcome === 'done') p.done = { ...p.done, [key]: DEMO_NOW }
    else p.dismissed = { ...p.dismissed, [key]: DEMO_NOW }
    logEvent(s, { type: 'tourEnd', tour: key, outcome })
  })
}

/** «رجّع بيانات التجربة»: reseed the demo (tour progress survives reset) and keep the ?as= view, so the tour restarts. */
export function restoreDemo() {
  const as = getState().session?.asRole ?? null
  reset()
  if (as) write((s) => void (s.session.asRole = as))
}

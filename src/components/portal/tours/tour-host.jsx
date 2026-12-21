'use client'

// Guided tours · runner + context (Main brief §6j, docs/WAVE10_MAP.md §2.1). Ported from charity-portal-web @ f97c7a8
// (itself the Provider Portal tours v2). Main: RUN_KEY 'na.tour.run', CROSS_USER = sign-in only, Main role labels. A ring on the next real control (dim around it) and a
// card that says what to do. The user does it; the tour notices (click, filled field, page change, dialog opened /
// closed) and moves on, across pages and dialogs, until the task is done. It takes the user to each step's page, never
// stops half-way (a step it can't show is explained and Next carries on) and saves progress per user + ?as= view in the
// browser store (tour-actions.js: startTour · stepTour · endTour). A step whose seed row has moved on offers «رجّعوا
// بيانات التجربة» (D4: reset, progress kept, the tour restarts).
// DS parts only: the card is a Popover surface (bg-popover, border, shadow-lg, rounded-xl) with IconTile, Badge,
// Progress and Button (Outline for every non-primary button). Arabic: primary rightmost; English: primary last.
//
// Mounted once by the locale layout (<TourProvider>, above both the (auth) and (app) route groups). Start one with
// useTourStart() or useTours().start(key). The run lives in sessionStorage (survives page changes and reloads in this
// tab). A tour found only in the store (another tab, a new session) sleeps until the user is on its step's page or
// presses «كمّل» in Help: it never hijacks the Dashboard.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { createPortal } from 'react-dom'
import { DismissableLayer } from 'radix-ui/internal'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'
import { pick } from '@/lib/format'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { currentUser, roleMatrix } from '@/lib/domain/session'
import { TOURS, TOUR_BY_KEY, activeTour, tourAccess, tourKeysFor, tourRoles, tourUserKey } from '@/lib/domain/tours'
import { endTour, restoreDemo, startTour, stepTour } from '@/lib/domain/tour-actions'
import { useStore, useHydrated } from '@/lib/store/use-store'
import { IconTile } from '@/components/portal/icon-tile'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ToursContext, useTours } from './context'
import {
  advanceRun,
  backRun,
  canPressNext,
  clickCompletes,
  dockSide,
  isFilled,
  matchRoute,
  onMissing,
  pillSpot,
  placeCard,
  progressOf,
  restoreRun,
  roleBadges,
  runFromStore,
  showRing as ringShows,
  stepAside,
  targetSelector,
  targetSelectors,
  tourForPage,
  wakeRoute,
} from './logic'

export const RUN_KEY = 'na.tour.run'
/** Tours that walk the sign-in pages: their run survives a change of ?as= view (same real user). */
const CROSS_USER = ['sign-in']

/* ------------------------------------------------------------------ context */

export { useTours }

/** Copy of a tour (tours › <key>). Step copy: title, text, missing (optional: the note when the step is explained). */
export function useTourText(key) {
  const t = useTranslations('tours')
  if (!key) return null
  return {
    summary: t.has(`${key}.summary`) ? t(`${key}.summary`) : null,
    title: t(`${key}.title`),
    done: t.has(`${key}.done`) ? t(`${key}.done`) : t('ui.finished.body'),
    // What the role actually did (WAVE10_REVIEW m1): a read walk-through / a part run never claims the full task's writes.
    doneRead: t.has(`${key}.doneRead`) ? t(`${key}.doneRead`) : t('ui.doneRead'),
    donePart: t.has(`${key}.donePart`) ? t(`${key}.donePart`) : t('ui.donePart'),
    step: (k) => ({
      title: t.has(`${key}.steps.${k}.title`) ? t(`${key}.steps.${k}.title`) : t(`${key}.title`),
      text: t.has(`${key}.steps.${k}.text`) ? t(`${key}.steps.${k}.text`) : '',
      missing: t.has(`${key}.steps.${k}.missing`) ? t(`${key}.steps.${k}.missing`) : null,
    }),
  }
}

/**
 * Role badges of a tour ({ role, scope }[] from tourRoles) as labels: «الكل» for everyone, else the role label, with
 * the scope word for partial roles («المالية · قراءة»).
 */
export function useRoleBadges() {
  const locale = useLocale()
  const t = useTranslations('tours.ui')
  return React.useCallback(
    (roles) =>
      roleBadges(roles, {
        labels: {
          ...Object.fromEntries(Object.entries(ROLE_LABELS).map(([k, v]) => [k, pick(v, locale)])),
          all: t('everyone'),
        },
        scopeWord: (s) => (t.has(`scope.${s}`) ? t(`scope.${s}`) : s),
      }),
    [locale, t],
  )
}

const readRun = () => {
  try {
    return JSON.parse(sessionStorage.getItem(RUN_KEY) ?? 'null')
  } catch {
    return null
  }
}
const saveRun = (r) => {
  try {
    if (r) sessionStorage.setItem(RUN_KEY, JSON.stringify(r))
    else sessionStorage.removeItem(RUN_KEY)
  } catch {}
}

/** The store side of the tours: who runs them (user + ?as= view), which keys they may run, the saved run. */
function useTourSource() {
  const hydrated = useHydrated()
  const userKey = useStore(tourUserKey)
  const available = useStore((s) => tourKeysFor(currentUser(s), roleMatrix(s)).join(','))
  const active = useStore(activeTour)
  return { userKey: hydrated ? userKey : null, available, active }
}

/** Tours for the signed-in user (+ ?as= view). Without a user (prerender) tours stay idle. */
export function TourProvider({ children }) {
  const { userKey: userId, available: availableKey, active: initial } = useTourSource()
  const keys = React.useMemo(() => (availableKey ? availableKey.split(',') : []), [availableKey])
  const router = useRouter()
  const [run, setRunState] = React.useState(null)
  const cur = React.useRef(null)
  const save = React.useCallback((name, body) => {
    try {
      if (name === 'tour-step') stepTour(body.tour, body.step)
      else if (name === 'tour-end') endTour(body.tour, body.outcome)
    } catch {
      /* a failed save only costs the resume point; the run goes on */
    }
  }, [])

  const apply = React.useCallback((r) => {
    cur.current = r
    saveRun(r)
    setRunState(r)
  }, [])

  // Mount (and the dev ?as= switch): this tab's run when the store still runs the same tour (or it just finished: the
  // done card stays), else the store's run, asleep. Later store changes never reset a run in progress.
  const boot = React.useRef({ initial, keys })
  React.useLayoutEffect(() => {
    boot.current = { initial, keys }
  })
  React.useEffect(() => {
    if (!userId) return
    const { initial: stored, keys: mine } = boot.current
    const saved = restoreRun(readRun(), mine)
    const realUser = (k) => String(k ?? '').split(':')[0]
    // Sign-in may change the view mid-run: same real user is enough for it.
    const sameUser = saved && (saved.userId === userId || (CROSS_USER.includes(saved.key) && realUser(saved.userId) === realUser(userId)))
    const same =
      sameUser &&
      (saved.status === 'done'
        ? !stored || stored.tour === saved.key
        : CROSS_USER.includes(saved.key) || (stored && stored.tour === saved.key && !!stored.runId && stored.runId === saved.runId))
    const r = same ? { ...saved, userId, asleep: false } : runFromStore(stored, userId)
    cur.current = r
    saveRun(r)
    setRunState(r)
  }, [userId])

  const set = React.useCallback(
    (r) => {
      const was = cur.current
      if (!was || was.key !== r.key) return
      if (r.status === 'done' && was.status !== 'done') save('tour-end', { tour: r.key, outcome: 'done' })
      else if (r.status === 'active' && r.i !== was.i) save('tour-step', { tour: r.key, step: r.i })
      // at = the page the current step was last shown on («كمّل» goes back there); a stale run object keeps it.
      apply({ ...r, at: r.at?.i === r.i ? r.at : was.at, userId })
    },
    [apply, save, userId],
  )
  const end = React.useCallback(
    (how) => {
      const was = cur.current
      if (how === 'exit' && was && was.status === 'active') save('tour-end', { tour: was.key, outcome: 'closed' })
      apply(null)
    },
    [apply, save],
  )

  const start = React.useCallback(
    (key) => {
      const res = startTour(key)
      if (!res?.ok) return null
      const r = {
        key: res.tour,
        i: 0,
        status: 'active',
        steps: res.steps,
        startedAt: res.startedAt ?? '',
        runId: res.runId ?? '',
        userId,
        explain: null,
        quick: false,
        partial: false,
        asleep: false,
      }
      apply(r)
      return res
    },
    [apply, userId],
  )
  // D4: reseed the demo (progress kept, same ?as= view), then start the tour again on seed data.
  const restore = React.useCallback(
    (key) => {
      apply(null)
      restoreDemo()
      return start(key)
    },
    [apply, start],
  )
  const wake = React.useCallback(() => {
    const was = cur.current
    if (was?.asleep) apply({ ...was, asleep: false })
  }, [apply])
  const noteAt = React.useCallback(
    (i, path) => {
      const was = cur.current
      if (was && was.status === 'active' && was.i === i && was.at?.path !== path) apply({ ...was, at: { i, path } })
    },
    [apply],
  )
  // «كمّل» on a running tour: carry on from its step (awake, on the page it was shown on), never from step 1.
  const resume = React.useCallback(
    (key) => {
      const was = cur.current
      if (!was || was.key !== key || was.status !== 'active') return start(key)
      const route = was.at?.i === was.i ? was.at.path : wakeRoute(was.steps, was.i)
      apply({ ...was, asleep: false })
      if (route) router.push(route)
      return { tour: key }
    },
    [apply, router, start],
  )

  const api = React.useMemo(
    () => ({
      ready: !!userId,
      available: keys,
      start,
      resume,
      restore,
      pending: false,
      active: run && run.status === 'active' ? { tour: run.key, step: run.i, total: run.steps.length } : null,
      forPage: (pathname) => tourForPage(TOURS, keys, pathname),
    }),
    [userId, keys, start, resume, restore, run],
  )

  return (
    <ToursContext.Provider value={api}>
      {children}
      {userId && run && <TourGate run={run} set={set} end={end} wake={wake} start={start} restore={restore} noteAt={noteAt} />}
    </ToursContext.Provider>
  )
}

/** An asleep run shows only once the user is on its step's page (path only; the query may differ). */
function TourGate({ run, set, end, wake, start, restore, noteAt }) {
  const pathname = usePathname()
  const route = run.asleep ? wakeRoute(run.steps, run.i) : null
  const onPage = !run.asleep || (route != null && matchRoute(pathname, '', route.split('?')[0]))
  React.useEffect(() => {
    if (run.asleep && onPage) wake()
  }, [run.asleep, onPage, wake])
  if (run.asleep) return null
  return <TourRunner key={`${run.key}:${run.runId || run.startedAt}`} run={run} set={set} end={end} start={start} restore={restore} noteAt={noteAt} />
}

/* ------------------------------------------------------------------ DOM helpers */

const visible = (el) => {
  if (!el || !(el instanceof HTMLElement)) return false
  const r = el.getBoundingClientRect()
  // Next keeps left routes alive in a hidden <Activity> (display: none): their copies have no box and never match.
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}
const findSel = (selector) => {
  try {
    return [...document.querySelectorAll(selector)].find(visible) ?? null
  } catch {
    return null
  }
}
/** The step's target on screen: the first visible match of the target, its stand-ins, then the ⋯ that holds it. */
const findTarget = (target) => {
  for (const sel of targetSelectors(target)) {
    const el = findSel(sel)
    if (el) return el
  }
  return null
}
/** The nearest earlier step whose target is on screen now (the button that opened a dialog), or null. */
function lastShown(steps, i) {
  for (let j = i - 1; j >= 0; j--) if (steps[j].target && findTarget(steps[j].target)) return j
  return null
}
const FIELD = 'input:not([type=hidden]), textarea, button[role=combobox], button[aria-haspopup=dialog], [role=checkbox], [role=switch]'
/** What an input step's target holds: the field itself or the first field inside it (a radio group: any picked). */
function fieldOf(el) {
  const group = el.matches('[role=radiogroup]') ? el : el.querySelector('[role=radiogroup]')
  if (group)
    return {
      kind: 'check',
      checked: !!group.querySelector('[role=radio][aria-checked="true"]'),
    }
  const f = el.matches(FIELD) ? el : el.querySelector(FIELD)
  if (!f) return { kind: 'none' }
  if (f instanceof HTMLInputElement && (f.type === 'checkbox' || f.type === 'radio')) return { kind: 'check', checked: f.checked }
  if (f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement) return { kind: 'text', value: f.value }
  const role = f.getAttribute('role')
  if (role === 'checkbox' || role === 'switch')
    return {
      kind: 'check',
      checked: f.getAttribute('aria-checked') === 'true' || f.dataset.state === 'checked',
    }
  if (f.hasAttribute('data-placeholder')) return { kind: 'select', placeholder: true }
  const value = (f.textContent ?? '').trim()
  return { kind: 'select', placeholder: !value, value }
}
const OFF = ':disabled, [aria-disabled="true"]'
/** A disabled control, or a wrapper (data-tour on a box round the button) whose every button is disabled. */
function isOff(el) {
  if (el.matches(OFF)) return true
  if (el.matches('button, a, input, select, textarea')) return false
  const btns = [...el.querySelectorAll('button')]
  return btns.length > 0 && btns.every((b) => b.matches(OFF))
}
const sameRect = (a, b) => !!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
/** Overlays the tour must never paint over: sheets, dialogs (Radix + vaul), and anything in a Radix popper. */
const LAYERS = '[role=dialog], [role=alertdialog], [data-vaul-drawer], [data-radix-popper-content-wrapper]'
const boxOf = (r) => ({
  left: r.left,
  top: r.top,
  right: r.right,
  bottom: r.bottom,
})
function openLayers(target) {
  // A layer playing its close animation (data-state=closed) no longer counts.
  const closing = (n) => n.getAttribute('data-state') === 'closed' || !!n.querySelector(':scope > [data-state=closed]')
  const all = [...document.querySelectorAll(LAYERS)].filter((n) => visible(n) && !n.closest('[data-tour-host]') && !closing(n))
  const outer = all.filter((n) => !all.some((o) => o !== n && o.contains(n)))
  return outer.map((n) => ({
    box: boxOf(n.getBoundingClientRect()),
    holdsTarget: !!target && n.contains(target),
  }))
}
/** Something other than the target is on top of its middle: no ring over it. */
function coveredAt(el) {
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > window.innerHeight) return false
  const x = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1)
  const y = Math.min(Math.max(r.top + r.height / 2, 1), window.innerHeight - 1)
  const hit = document.elementsFromPoint(x, y).find((n) => !n.closest('[data-tour-host]'))
  return !!hit && !el.contains(hit) && !hit.contains(el)
}
const DIALOGS = '[role=dialog], [role=alertdialog], [data-vaul-drawer]'
const HEADERS = '[data-slot=dialog-header], [data-slot=sheet-header], [data-slot=alert-dialog-header], [data-slot=drawer-header]'
const TITLES = '[data-slot=dialog-title], [data-slot=sheet-title], [data-slot=alert-dialog-title], [data-slot=drawer-title]'
function dialogFrame(el) {
  const d = el?.parentElement?.closest(DIALOGS)
  if (!d || d.closest('[data-tour-host]')) return null
  const head = d.querySelector(HEADERS) ?? d.querySelector(TITLES)
  const header = head && visible(head) && !head.contains(el) ? boxOf(head.getBoundingClientRect()) : null
  return { box: boxOf(d.getBoundingClientRect()), header }
}
const toastBoxes = () => [...document.querySelectorAll('[data-sonner-toast]')].filter(visible).map((n) => boxOf(n.getBoundingClientRect()))
/** Opens a list on pointerdown (Radix Select, menus, popovers): the click that follows never lands on it. */
const POPUP_TRIGGER = '[role=combobox], [aria-haspopup]'
// Events that show the user worked a field themselves (an input step's value change counts only after one).
const TOUCH_EVENTS = ['pointerdown', 'keydown', 'input', 'change', 'click']
// Controls that use the arrow keys themselves: the tour leaves them alone.
const ARROW_WIDGETS = '[role=radiogroup], [role=listbox], [role=menu], [role=tablist], [role=slider], [role=grid]'
const offSideways = (r) => r.left < 0 || r.right > window.innerWidth
/** The nearest box that scrolls sideways (a wide table's wrapper), or null. */
function sideScroller(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX
    if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return p
  }
  return null
}
/** A row wider than its scroller: ring only its visible part. */
function clipTo(r, box) {
  const b = box.getBoundingClientRect()
  const left = Math.max(r.left, b.left)
  const right = Math.min(r.right, b.right)
  return {
    left,
    right,
    top: r.top,
    bottom: r.bottom,
    width: Math.max(0, right - left),
    height: r.height,
    x: left,
    y: r.top,
  }
}

/* ------------------------------------------------------------------ runner */

const CARD_W = 340
const GAP = 12
const PAD = 6

function TourRunner({ run, set, end, start, restore, noteAt }) {
  const t = useTranslations('tours.ui')
  const text = useTourText(run.key)
  const badgesOf = useRoleBadges()
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const steps = run.steps
  const step = steps[run.i]
  const access = useStore((st) => tourAccess(currentUser(st), run.key, roleMatrix(st)))
  const [rect, setRect] = React.useState(null)
  // On the way to the step's page: the card waits (hidden, no «التالي») until the page is there.
  const [moving, setMoving] = React.useState(false)
  const [filled, setFilled] = React.useState(false)
  const [aside, setAside] = React.useState(false)
  const [avoid, setAvoid] = React.useState([])
  const [keep, setKeep] = React.useState([])
  const [frame, setFrame] = React.useState(null)
  // The modal (dialog/sheet) holding the target: aria-modal hides the card from assistive tech, so the step is mirrored inside it.
  const [modal, setModal] = React.useState(null)
  const [covered, setCovered] = React.useState(false)
  const [cardH, setCardH] = React.useState(220)
  const [cardW, setCardW] = React.useState(CARD_W)
  const [vp, setVp] = React.useState({ w: 1440, h: 900 })
  const cardRef = React.useRef(null)
  const hostRef = React.useRef(null)
  React.useEffect(() => {
    const el = hostRef.current
    if (!el) return
    el.dispatchEvent(
      new Event('radix-aria-hidden-exclude-mount', {
        bubbles: true,
        composed: true,
      }),
    )
    return () =>
      el.dispatchEvent(
        new Event('radix-aria-hidden-exclude-unmount', {
          bubbles: true,
          composed: true,
        }),
      )
  }, [])
  const live = React.useRef({ run, filled, pathname })
  // A press on the NEXT step's `gone` button made from a manual / filled-input step moves the tour on first; the gone
  // step's own listener isn't there yet, so the press is remembered here (step index) and the gone step starts pressed.
  const prePressed = React.useRef(null)
  // The page the runner is taking the user to for this step: until the URL matches, the step must not ring (or count as
  // missing) a control with the same data-tour on the page being left (Help's own page-primary while router.push runs).
  const routing = React.useRef(null)
  React.useLayoutEffect(() => {
    live.current = { run, filled, pathname }
  })
  const routed = React.useRef(null)
  const active = run.status === 'active'

  const go = React.useCallback(
    (by) => {
      // Not before the step's page is there (a press on the old page would skip a step nobody saw).
      if (routing.current && routing.current.i === live.current.run.i) return
      set(advanceRun(live.current.run, by))
    },
    [set],
  )
  // Next on an explained step: a step that would have changed the page opens that page, then the tour moves on.
  const nextExplained = React.useCallback(() => {
    const s = live.current.run.steps[live.current.run.i]
    if (s?.advanceOn === 'route' && s.path) router.push(s.path)
    go(1)
  }, [go, router])

  React.useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // A step whose route or path names a row that isn't there (a :token with no live data): explained at once.
  React.useEffect(() => {
    const r = live.current.run
    if (active && step?.noRow && r.explain !== r.i) set(onMissing(r))
  }, [run.i, active, step, set])

  // Take the user to the step's page (once per step).
  React.useEffect(() => {
    if (!active || !step?.route) return
    const id = `${run.i}`
    if (routed.current === id) return
    // Marked even when the user is already there: leaving the page as part of the step (a click that opens another
    // page) must not send them back.
    routed.current = id
    const take = () => {
      const here = live.current.pathname
      const search = window.location.search
      if (live.current.run.i !== run.i || matchRoute(here, search, step.route)) return
      // Already where this page-changing step leads (an entry point that navigates as it starts the tour, e.g. the
      // Dashboard checklist's «أضف مستفيد»): the step counts as done, no trip back to its start page.
      if (step.advanceOn === 'route' && step.path && matchRoute(here, search, step.path)) return
      routing.current = { i: run.i, route: step.route, at: Date.now() }
      setMoving(true)
      router.push(step.route)
    }
    // The first step waits a moment, so a link that started the tour can land first.
    if (run.i === 0 && step.advanceOn === 'route') window.setTimeout(take, 600)
    else take()
  }, [run.i, active, step?.route, step?.advanceOn, step?.path, pathname, router])

  // Follow the target: find it, track its box, and watch for the step being done.
  React.useEffect(() => {
    if (!active || !step) return
    const sel = step.target ? targetSelector(step.target) : null
    let started = Date.now()
    // Right after an explained step (its data wasn't there) the next ones don't make the user wait the full time.
    const wait = live.current.run.quick ? Math.min(1500, step.waitFor ?? 6000) : (step.waitFor ?? 6000)
    let seen = false
    let goneTicks = 0
    let wasOn = false
    let scrolled = false
    let initial = null
    let touched = false
    let last = undefined
    let lastAvoid = ''
    let lastKeep = ''
    let lastFrame = ''
    let sideScroll = 0
    // The target sat in a dialog / sheet: when that overlay closes (Esc, Cancel) with the step not done, the tour steps
    // back to the step that opened it (WAVE10_REVIEW m2). `gone` steps have their own rule below.
    let inLayer = false
    let closedTicks = 0
    const next = steps[run.i + 1]
    const avoidSel = step.avoid ? targetSelector(step.avoid) : null
    const tick = () => {
      const rt = routing.current
      if (rt && rt.i !== run.i) {
        routing.current = null
        setMoving(false)
      }
      if (rt && rt.i === run.i) {
        if (matchRoute(live.current.pathname, window.location.search, rt.route) || Date.now() - rt.at > 15000) {
          routing.current = null
          setMoving(false)
          started = Date.now() // the wait for the target starts on the new page
        } else {
          if (last !== null) {
            last = null
            setRect(null)
          }
          return
        }
      }
      if (step.advanceOn === 'route' && step.path && matchRoute(live.current.pathname, window.location.search, step.path)) return go(1)
      if (step.advanceOn === 'open' && findSel(step.selector)) return go(1)
      const el = step.target ? findTarget(step.target) : null
      const layers = openLayers(el)
      const out = layers.filter((l) => !l.holdsTarget).map((l) => l.box)
      const key = JSON.stringify(out)
      if (key !== lastAvoid) {
        lastAvoid = key
        setAvoid(out)
      }
      setAside(stepAside(layers))
      setCovered(!!el && coveredAt(el))
      const nx = next?.target ? findTarget(next.target) : null
      const av = avoidSel ? findSel(avoidSel) : null
      const kept = [
        ...(nx && nx !== el && !nx.contains(el) && !(el?.contains(nx) ?? false) ? [boxOf(nx.getBoundingClientRect())] : []),
        ...(av && av !== el ? [boxOf(av.getBoundingClientRect())] : []),
        ...toastBoxes(),
      ]
      const kk = JSON.stringify(kept)
      if (kk !== lastKeep) {
        lastKeep = kk
        setKeep(kept)
      }
      const fr = dialogFrame(el)
      const fk = JSON.stringify(fr)
      if (fk !== lastFrame) {
        lastFrame = fk
        setFrame(fr)
      }
      setModal(el?.closest?.('[aria-modal="true"]') ?? null)
      if (!el) {
        if (step.advanceOn !== 'gone' && inLayer && ++closedTicks >= 3 && !openLayers(null).length) {
          inLayer = false
          const back = lastShown(steps, run.i)
          if (back !== null) return set({ ...live.current.run, i: back, status: 'active', explain: null, quick: false })
        }
        if (step.advanceOn === 'gone' && seen && ++goneTicks >= 2) {
          if (pressed) return go(1)
          // Closed some other way (Cancel, Esc): nothing was saved. Back to the step that opened it.
          const back = lastShown(steps, run.i)
          return back === null ? set(onMissing(live.current.run)) : set({ ...live.current.run, i: back, status: 'active' })
        }
        if (last !== null) {
          last = null
          setRect(null)
        }
        // Steps without a target (route/open/manual explanations) never go missing.
        // Not there (no data for it): the step is explained instead, and the tour carries on.
        if (sel && !seen && live.current.run.explain !== live.current.run.i && Date.now() - started > wait) set(onMissing(live.current.run))
        return
      }
      if (!seen) noteAt(run.i, live.current.pathname + window.location.search)
      seen = true
      inLayer = !!el.closest(DIALOGS)
      closedTicks = 0
      // A save that didn't close its dialog (an error, a field to fix): the button is usable again, so the press didn't
      // count; closing with Cancel after it is not a save.
      if (pressed && step.advanceOn === 'gone' && Date.now() - pressedAt > 1500 && !isOff(el)) pressed = false
      goneTicks = 0
      // A click step whose button is disabled (role-gated, nothing to act on): optional steps move on, others say so.
      // Only when it has been disabled since the step began: a button that turns disabled after its own click is the
      // step being done, and the click already moves on.
      const off = isOff(el)
      if (!off) wasOn = true
      const blocked = step.advanceOn === 'click' && off && !wasOn
      const cur = live.current.run
      // Explained because the ROLE is blocked (not because data is missing): the done card says which (m1).
      if (blocked && cur.explain !== cur.i && (step.optional || Date.now() - started > wait))
        return set({ ...onMissing(cur), partial: cur.partial, roleExplained: !step.optional || cur.roleExplained, blockedAt: cur.i })
      // The real thing is here: back to doing the step (ring, waiting for the click). A step with no live row stays explained.
      if (!blocked && !step.noRow && (cur.quick || cur.explain === cur.i)) set({ ...cur, quick: false, explain: null })
      if (!scrolled) {
        scrolled = true
        const smooth = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        const tall = window.innerWidth < 768 && el.getBoundingClientRect().height > window.innerHeight * 0.4
        if (tall) {
          const prev = el.style.scrollMarginTop
          el.style.scrollMarginTop = '72px'
          el.scrollIntoView({
            block: 'start',
            inline: 'nearest',
            behavior: smooth,
          })
          el.style.scrollMarginTop = prev
        } else {
          const r0 = el.getBoundingClientRect()
          // Already in view (below the sticky header): leave the page where it is.
          if (r0.top < 64 || r0.bottom > window.innerHeight - 16)
            el.scrollIntoView({
              block: 'center',
              inline: 'nearest',
              behavior: smooth,
            })
        }
      }
      let r = el.getBoundingClientRect()
      const scroller = sideScroller(el)
      if (scroller && r.width > scroller.clientWidth) r = clipTo(r, scroller)
      else if (offSideways(r) && Date.now() - sideScroll > 1000) {
        sideScroll = Date.now()
        el.scrollIntoView({
          block: 'nearest',
          inline: 'center',
          behavior: 'auto',
        })
        r = el.getBoundingClientRect()
      }
      if (!sameRect(r, last ?? null)) {
        last = r
        setRect(r)
      }
      if (step.advanceOn === 'input') {
        const f = fieldOf(el)
        const ok = isFilled(f, step.match)
        setFilled(ok)
        // Picking from a list or ticking a box is a finished action; typed text waits for Enter or Next.
        const sig = JSON.stringify(f)
        if (initial === null) initial = sig
        // Only after the user touched the field: a list that loads with a preset value is not the step done.
        else if (ok && touched && f.kind !== 'text' && sig !== initial) return go(1)
      }
    }
    // A `gone` step is done only when its button was pressed (or its form sent): a closed dialog alone is not a save.
    let pressed = prePressed.current === run.i
    let pressedAt = pressed ? Date.now() : 0
    prePressed.current = null
    const onPress = (e) => {
      if (!sel || !(e.target instanceof Element)) return
      if (e.type === 'submit' ? e.target.querySelector(sel) : e.target.closest(sel)) {
        pressed = true
        pressedAt = Date.now()
      }
    }
    const watch = step.advanceOn === 'gone'
    if (watch) for (const ev of ['click', 'submit']) document.addEventListener(ev, onPress, true)
    const onTouch = (e) => {
      if (sel && e.target instanceof Element && e.target.closest(sel)) touched = true
    }
    const feel = step.advanceOn === 'input'
    if (feel) for (const ev of TOUCH_EVENTS) document.addEventListener(ev, onTouch, true)
    tick()
    const id = window.setInterval(tick, 150)
    return () => {
      window.clearInterval(id)
      if (watch) for (const ev of ['click', 'submit']) document.removeEventListener(ev, onPress, true)
      if (feel) for (const ev of TOUCH_EVENTS) document.removeEventListener(ev, onTouch, true)
    }
  }, [run.i, active, step, steps, go, set, noteAt])

  // Clicks on the target (or the next step's target after a filled field) and keys.
  React.useEffect(() => {
    if (!active) return
    let handled = null
    const onPress = (el, popupOnly) => {
      if (!el || el.closest('[data-tour-host]')) return
      if (popupOnly && !el.closest(POPUP_TRIGGER)) return
      const { run: r, filled: ok } = live.current
      if (handled && handled.i === r.i && Date.now() - handled.at < 800) return
      const hits = (target) =>
        targetSelectors(target).some((sel) => {
          try {
            return !!el.closest(sel)
          } catch {
            return false
          }
        })
      const n = clickCompletes(r.steps, r.i, hits, ok)
      if (!n) return
      const cur = r.steps[r.i]
      const nxt = r.steps[r.i + 1]
      const onCur = cur?.advanceOn === 'click' && cur.target && hits(cur.target)
      if (!onCur && nxt?.advanceOn === 'gone' && nxt.target && hits(nxt.target)) prePressed.current = r.i + 1
      handled = { i: r.i, at: Date.now() }
      // Let the app handle the click first (open the dialog, send the action), then move on.
      window.setTimeout(() => go(n), 80)
    }
    const onClick = (e) => onPress(e.target instanceof Element ? e.target : null, false)
    const onDown = (e) => {
      if (e.pointerType !== 'touch') onPress(e.target instanceof Element ? e.target : null, true)
    }
    const onKey = (e) => {
      const { run: r, filled: ok } = live.current
      const s = r.steps[r.i]
      const typing = e.target instanceof Element && e.target.closest('input, textarea, [contenteditable=true], [role=combobox]')
      const forward = e.key === (document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      // Inside a modal the card can't take focus (the modal traps it), so the arrow key moves on from there too.
      const inModal = e.target instanceof Element && e.target.closest('[aria-modal="true"]') && !e.target.closest(ARROW_WIDGETS)
      if (e.key === 'Escape' && !openLayers(null).length && (!typing || e.target.closest('[data-tour-card]'))) end('exit')
      else if (
        (s?.advanceOn === 'manual' || r.explain === r.i) &&
        !typing &&
        e.target instanceof Element &&
        ((e.key === 'Enter' && (e.target.matches('[data-tour-card]') || e.target === document.body)) ||
          (forward && (e.target.closest('[data-tour-card]') || e.target === document.body || inModal)))
      ) {
        e.preventDefault()
        if (r.explain === r.i) nextExplained()
        else go(1)
      } else if (
        e.key === 'Enter' &&
        s?.advanceOn === 'input' &&
        r.explain !== r.i &&
        ok &&
        s.target &&
        e.target instanceof Element &&
        e.target.closest(targetSelector(s.target))
      ) {
        // Enter in a field moves the tour on; it must not also send the form before the later steps.
        e.preventDefault()
        window.setTimeout(() => go(1), 80)
      }
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [active, go, end, nextExplained])

  // Escape on the done card closes it.
  React.useEffect(() => {
    if (active) return
    const onKey = (e) => {
      if (e.key === 'Escape') end('close')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, end])

  React.useLayoutEffect(() => {
    if (cardRef.current) {
      setCardH(cardRef.current.offsetHeight)
      setCardW(cardRef.current.offsetWidth)
    }
  }, [run.i, run.status, aside, filled, rect, vp])

  // Focus moves to the card on the first step, and after that only when focus was on the card (Next/Back) or nowhere.
  // A click on the page keeps its focus: taking it would close a menu that is just opening.
  const focusedOnce = React.useRef(false)
  React.useEffect(() => {
    if (aside) return
    const el = cardRef.current
    const a = document.activeElement
    const fromCard = !a || a === document.body || !!a.closest?.('[data-tour-host]')
    if (el && (!focusedOnce.current || fromCard) && !el.contains(a) && !a?.closest?.(LAYERS)) el.focus({ preventScroll: true })
    focusedOnce.current = true
  }, [run.i, run.status, aside])

  const rtl = locale === 'ar'
  const mobile = vp.w < 768
  const { n, total, pct } = progressOf(run)
  const s = text.step(step.key)
  // Explained step: its data isn't there right now, so the card says what happens here and Next carries on.
  const explaining = active && run.explain === run.i
  const waitingForUser = !explaining && step.advanceOn !== 'manual' && !(step.advanceOn === 'input' && filled)
  const pill = aside && active
  const ring = ringShows(active, !!rect, aside, covered)
  const titleId = React.useId()
  const bodyId = React.useId()
  const badges = badgesOf(tourRoles(run.key))
  const stepOf = t('stepOf', { n: String(n), total: String(total) })

  let style = {}
  let place = ''
  if (pill) style = pillSpot(avoid, cardW, cardH, vp.w, vp.h, rtl, mobile)
  else if (!active) place = mobile ? 'inset-x-3 bottom-3' : 'top-1/2 left-1/2 w-95 -translate-x-1/2 -translate-y-1/2'
  else if (mobile) place = dockSide(rect && boxOf(rect), keep, cardH, vp.h) === 'top' ? 'inset-x-3 top-3' : 'inset-x-3 bottom-3'
  else if (!rect) place = 'bottom-6 w-85 end-6'
  else {
    place = 'w-85'
    style = placeCard(boxOf(rect), keep, CARD_W, cardH, vp.w, vp.h, rtl, frame, step.placement ?? null, GAP, PAD)
  }

  const btn = 'max-lg:min-h-11'
  const badgeRow = badges.length > 0 && (
    <ul className="flex flex-wrap gap-1" aria-label={t('rolesLabel')}>
      {badges.map((b) => (
        <li key={b.key}>
          <Badge variant="secondary">{b.label}</Badge>
        </li>
      ))}
    </ul>
  )
  const waitDot = (
    <span className="relative flex size-2 shrink-0" aria-hidden="true">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  )
  const row = (buttons) => (
    <div className="flex flex-wrap items-center justify-end gap-2 pt-1 max-md:*:flex-1">{primaryRightmost(buttons.filter(Boolean), locale)}</div>
  )

  let body
  if (pill) {
    body = (
      <>
        {waitDot}
        <span id={titleId} className="truncate type-caption text-foreground">
          <span className="font-medium tabular-nums">{stepOf}</span>
          <span className="text-muted-foreground"> · {t('waiting')}</span>
        </span>
        <span id={bodyId} className="sr-only">
          {s.title}
        </span>
        <Button variant="outline" size="sm" className={btn} onClick={() => end('exit')}>
          {t('end')}
        </Button>
      </>
    )
  } else if (run.status === 'done') {
    body = (
      <>
        <div className="flex items-start gap-3">
          <IconTile icon="tick-circle" tone="success" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 id={titleId} className="type-title text-foreground">
              {t('doneTitle')}
            </h2>
            <span className="type-caption text-muted-foreground">{text.title}</span>
          </div>
        </div>
        <p id={bodyId} className="type-body-sm text-muted-foreground">
          {access === 'read' ? text.doneRead : access === 'part' ? text.donePart : text.done}
        </p>
        {run.partial && <p className="type-caption text-muted-foreground">{t('explainedData')}</p>}
        {run.roleExplained && access === 'full' && <p className="type-caption text-muted-foreground">{t('explainedRole')}</p>}
        {row([
          <Button key="close" variant="outline" size="sm" className={btn} onClick={() => end('close')}>
            {t('close')}
          </Button>,
          <Button
            key="again"
            variant="outline"
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              start(run.key)
            }}
          >
            {t('again')}
          </Button>,
          <Button
            key="all"
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              router.push('/help')
            }}
          >
            {t('allTours')}
          </Button>,
        ])}
      </>
    )
  } else {
    body = (
      <>
        <div className="flex items-center gap-3">
          <IconTile icon="video" size={32} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate type-label-sm text-foreground">{text.title}</span>
            <span className="type-caption text-muted-foreground tabular-nums">{stepOf}</span>
          </div>
        </div>
        <Progress value={pct} aria-label={stepOf} />
        {badgeRow}
        <h2 id={titleId} className="type-title text-foreground">
          {s.title}
        </h2>
        {s.text && (
          <p id={bodyId} className="type-body-sm text-muted-foreground">
            {s.text}
          </p>
        )}
        {explaining && (
          <div className="flex flex-col items-start gap-2 rounded-lg bg-info-soft px-3 py-2" data-tour-explain="">
            <p className="type-caption text-info-soft-foreground">
              {run.blockedAt === run.i && !step.noRow ? t('blockedNote') : (s.missing ?? (step.noRow ? t('nothingHere') : t('explainNote')))}
            </p>
            {step.noRow && TOUR_BY_KEY[run.key]?.seed && (
              <>
                <p className="type-caption text-info-soft-foreground">{t('restoreNote')}</p>
                <Button variant="outline" size="sm" className={btn} data-tour-restore="" onClick={() => restore(run.key)}>
                  {t('restore')}
                </Button>
              </>
            )}
          </div>
        )}
        {waitingForUser && (
          <span className="flex items-center gap-2 type-caption text-primary" role="status" aria-live="polite" data-tour-waiting="">
            {waitDot}
            {rect ? t('waiting') : t('looking')}
          </span>
        )}
        {row([
          <Button key="end" variant="outline" size="sm" className={btn} onClick={() => end('exit')}>
            {t('end')}
          </Button>,
          run.i > 0 && (
            <Button key="back" variant="outline" size="sm" className={btn} onClick={() => set(backRun(run))}>
              {t('back')}
            </Button>
          ),
          (explaining || step.advanceOn === 'manual' || step.advanceOn === 'input') && (
            <Button
              key="next"
              size="sm"
              className={btn}
              disabled={!explaining && !canPressNext(step, filled)}
              onClick={() => (explaining ? nextExplained() : go(1))}
            >
              {n === total ? t('finish') : t('next')}
            </Button>
          ),
        ])}
      </>
    )
  }

  const card = (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      tabIndex={-1}
      data-tour-card={pill ? 'pill' : run.status}
      data-tour-step={`${run.key}:${step.key}`}
      className={cn(
        'pointer-events-auto absolute border border-border bg-popover text-popover-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        pill ? 'flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-full py-1.5 ps-3 pe-1.5' : 'flex flex-col gap-3 rounded-xl p-5',
        place,
        moving && 'invisible',
      )}
      style={style}
    >
      {body}
    </div>
  )

  return (
    // Radix modals hide everything else from assistive tech (aria-hidden); `data-radix-aria-hidden-exclude` keeps the
    // tour readable while a dialog is open (hostRef tells an already-open modal that we mounted).
    <div ref={hostRef} className="pointer-events-none fixed inset-0 z-[80] print:hidden" data-tour-host="" data-radix-aria-hidden-exclude="">
      {ring && rect ? (
        <div
          aria-hidden="true"
          data-tour-ring=""
          className="pointer-events-none absolute rounded-xl transition-[left,top,width,height] duration-200 motion-reduce:transition-none"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            // The ring, then the dim around the cut-out. Never drawn while an overlay is open over the target (stepAside).
            boxShadow: '0 0 0 2px var(--ring), 0 0 0 9999px var(--overlay)',
          }}
        />
      ) : !active ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-overlay" />
      ) : null}
      {/* A dialog under the tour must not close when its card is used (Radix "outside" clicks): the card is a branch of it. */}
      <DismissableLayer.Branch asChild>{card}</DismissableLayer.Branch>
      {modal &&
        active &&
        !pill &&
        createPortal(
          <p role="status" aria-live="polite" className="sr-only" data-tour-mirror="">
            {`${stepOf}: ${s.title}. ${s.text}${step.advanceOn === 'manual' ? ` ${t('keysHint')}` : ''}`}
          </p>,
          modal,
        )}
      <p role="status" aria-live="polite" className="sr-only">
        {/* Inside a modal the mirror above speaks the step: one announcement, not two. */}
        {run.status === 'done' ? t('doneTitle') : modal && active && !pill ? '' : `${stepOf}: ${s.title}`}
      </p>
    </div>
  )
}

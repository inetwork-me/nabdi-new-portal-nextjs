// The browser store (brief §3): every page reads and writes ONE localStorage document.
//   key    nabdi-admin:v1 (bump SCHEMA when the seed shape changes: an older document is dropped and reseeded)
//   shape  { schema, session, prefs, data, log }
//            session: who is signed in ({ signedIn, userId, asRole, signIn, reset })
//            prefs:   per-browser UI choices ({ sidebarCollapsed })
//            data:    the platform's records, seeded from src/data/seed
//            log:     what the demo did (sent messages, mocked sends), newest first
//            tours:   guided-tour progress per admin (+ ?as= role), outside `data` so sign-in / reset keep it
// Every change goes through write(): it clones, applies the mutator, saves, then notifies subscribers.
// Changes survive a reload and are per browser. reset() (or ?reset=1, see StoreBoot) drops them and reseeds.
// No server: on the build (prerender) the store is the seed, read-only.
import { SEED } from '@/data/seed'
import { DEMO_NOW } from '@/lib/clock'
import { registerMatrixSource } from '@/lib/domain/roles'

export const STORAGE_KEY = 'nabdi-admin:v1'
export const SCHEMA = 11

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)))

/** A fresh document from the seed. */
export function seedState() {
  return {
    schema: SCHEMA,
    session: { signedIn: true, userId: SEED.session.userId, asRole: null, signIn: { failed: 0, lockedUntil: null }, reset: null },
    prefs: { sidebarCollapsed: false },
    data: clone(SEED.data),
    log: [],
    tours: {},
  }
}

const SERVER_STATE = seedState()
let state = null
const listeners = new Set()
const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

function load() {
  if (!isBrowser()) return SERVER_STATE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const doc = JSON.parse(raw)
      if (doc?.schema === SCHEMA && doc.data) return doc
    }
  } catch {
    /* corrupt or blocked storage → reseed */
  }
  return seedState()
}

function save() {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep the in-memory state for this tab */
  }
}

/** The current document (browser), or the seed (prerender). */
export function getState() {
  if (!isBrowser()) return SERVER_STATE
  if (!state) state = load()
  return state
}
export const getServerState = () => SERVER_STATE

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
const emit = () => listeners.forEach((fn) => fn())

/**
 * The ONE write path. mutator(draft) changes a clone of the document (or returns a new one).
 * Returns the new document. Throws nothing on storage errors (the tab keeps working).
 */
export function write(mutator) {
  const draft = clone(getState())
  const out = mutator(draft)
  state = out && typeof out === 'object' && out.schema ? out : draft
  save()
  emit()
  return state
}

/** Drop every change and reseed (?reset=1, Settings › demo). */
export function reset() {
  const prev = getState()
  const tours = prev?.tours ?? {} // tour progress survives «restore demo data»
  const seed = seedState()
  // «خلّ الإيميل محفوظ على هالجهاز» is a device choice, not demo data: it survives the reset too.
  const rememberedEmail = prev?.prefs?.rememberedEmail
  state = { ...seed, tours, ...(rememberedEmail ? { prefs: { ...seed.prefs, rememberedEmail } } : {}) }
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }
  save()
  emit()
  return state
}

/** Append to the demo log (mocked sends, messages). */
export function logEvent(draft, event) {
  // `by` = who acted (the signed-in user; ?as= views keep the real user id) unless the event names someone.
  draft.log.unshift({ at: DEMO_NOW, by: draft.session?.userId ?? null, ...event })
  if (draft.log.length > 200) draft.log.length = 200
}

// Another tab changed the document → pick it up.
if (isBrowser()) {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return
    state = load()
    emit()
  })
}

// Wave 9: access reads the roles matrix from the live document (Settings › Roles «يطبّق الحين», roles.js).
registerMatrixSource(() => getState()?.data?.roleMatrix)

/** Test hook: forget the in-memory document. */
export function __resetForTests() {
  state = null
  listeners.clear()
}

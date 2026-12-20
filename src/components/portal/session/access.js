// Page access for the signed-in role (brief §6i). One rule for the role switcher and the route guard in ShellRoot:
// a page belongs to the sidebar module its path sits under (nav-config findNavItem); pages outside the sidebar
// (My alerts, Help) are open to every role, and so is the admin's own profile /settings/team/<own id>.
// Wave 9 (WAVE9_MAP §17.2): Settings sections open per their own matrix area — /settings/<section>[/<id>] needs that
// section's area (team · roles · cities · vat · integrations = «الفريق والإعدادات», audit = «سجل التدقيق»); bare
// /settings opens with the module and shows the role's first section. matrix: the roles matrix in force (optional).
import { findNavItem } from '@/components/portal/nav-config'
import { canOpen, canOpenSettingsSection, canOpenAdminPage } from '@/lib/domain/roles'
import { PLACEHOLDER } from '@/lib/id-fallback'

const trim = (p) => (p && p.length > 1 ? p.replace(/\/$/, '') : p || '/')

/** The sidebar module a (locale-less) pathname belongs to, or null. */
export function moduleForPath(pathname) {
  return findNavItem(trim(pathname))?.module ?? null
}

const decode = (v) => {
  try {
    return decodeURIComponent(v)
  } catch {
    return v
  }
}

/** Can `role` open `pathname`? selfId = the current admin's id (their own profile is always open). */
export function canOpenPath(role, pathname, selfId, matrix) {
  const p = trim(pathname)
  // The 404 id fallback's `_` placeholder: RestorePath puts the real URL back first; judge that one.
  if (p.split('/').includes(PLACEHOLDER)) return true
  const admin = /^\/settings\/team\/([^/]+)$/.exec(p)
  if (admin) return canOpenAdminPage(role, decode(admin[1]), selfId, matrix)
  const section = /^\/settings\/([^/]+)(?:\/|$)/.exec(p)
  if (section) return canOpenSettingsSection(role, section[1], matrix)
  const mod = moduleForPath(p)
  return mod ? canOpen(role, mod, matrix) : true
}

// The role switcher shows one toast for «switched + sent to the Dashboard»; the guard stays quiet for that moment.
let quietUntil = 0
export const quietGuard = (ms = 2000) => void (quietUntil = Date.now() + ms)
export const guardIsQuiet = () => Date.now() < quietUntil

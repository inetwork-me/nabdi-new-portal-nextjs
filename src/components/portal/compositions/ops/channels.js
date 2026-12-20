// Shared channel rules for every message to a patient or user (brief §6g "Never app-only").
// Order everywhere (reading order): SMS · WhatsApp · Email · Nabdi app.
export const USER_CHANNELS = ['sms', 'whatsapp', 'email', 'app']
export const TEXT_CHANNELS = ['sms', 'whatsapp']

const LRE = '‪'
const PDF = '‬'

/** "+966501236614" / "0501236614" → "+966 50 ••• 6614" in an LTR embed (Noof user card style). '' when missing. */
export function maskMobile(phone) {
  const d = String(phone ?? '').replace(/\D/g, '')
  if (d.length < 9) return ''
  const local = d.startsWith('966') ? d.slice(3) : d.replace(/^0/, '')
  return `${LRE}+966 ${local.slice(0, 2)} ••• ${local.slice(-4)}${PDF}`
}

/** "noura@mail.com" → "n•••@mail.com" in an LTR embed. '' when missing. */
export function maskEmail(email) {
  const [user, domain] = String(email ?? '').split('@')
  if (!user || !domain) return ''
  return `${LRE}${user[0]}•••@${domain}${PDF}`
}

/**
 * The text channel that may not be switched off: when exactly one of SMS / WhatsApp is on, it is locked so the
 * message never goes by the app alone. selected: string[] or { sms: bool, … }. → 'sms' | 'whatsapp' | null.
 */
export function lockedTextChannel(selected) {
  const on = (k) => (Array.isArray(selected) ? selected.includes(k) : !!selected?.[k])
  const active = TEXT_CHANNELS.filter(on)
  return active.length === 1 ? active[0] : null
}

/** true when at least one of SMS / WhatsApp is on. */
export function hasTextChannel(selected) {
  const on = (k) => (Array.isArray(selected) ? selected.includes(k) : !!selected?.[k])
  return TEXT_CHANNELS.some(on)
}

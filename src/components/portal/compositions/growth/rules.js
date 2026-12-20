// Growth rules as pure functions (brief §6f): SMS length, campaign cost, banner image limits, template variables.
// No React here, so pages, tests and the store can share them.

/* ------------------------------------------------------------------ SMS length */

// GSM 03.38 basic set (1 unit each) and the extension table (2 units: escape + char).
const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'
const GSM_EXT = '^{}\\[~]|€\f'
const BASIC = new Set(GSM_BASIC)
const EXT = new Set(GSM_EXT)

/**
 * SMS length of a message as it is sent (fill the variables first).
 * GSM-7: 160 per single SMS, 153 per part when split. Anything outside GSM-7 (Arabic, «·», emoji) is UCS-2:
 * 70 per single SMS, 67 per part. Characters outside the BMP (emoji) count as 2 UCS-2 units.
 * Returns { encoding: 'gsm' | 'ucs2', units, segments, perSegment, limit } — limit = the room in the segments used
 * (160 / 70 for one SMS, segments × 153 / 67 when split).
 */
export function smsLength(text = '') {
  const chars = Array.from(String(text))
  const gsm = chars.every((c) => BASIC.has(c) || EXT.has(c))
  let units
  if (gsm) units = chars.reduce((n, c) => n + (EXT.has(c) ? 2 : 1), 0)
  else units = String(text).length // UTF-16 code units = UCS-2 units
  const single = gsm ? 160 : 70
  const part = gsm ? 153 : 67
  const segments = units === 0 ? 1 : units <= single ? 1 : Math.ceil(units / part)
  const perSegment = segments === 1 ? single : part
  return { encoding: gsm ? 'gsm' : 'ucs2', units, segments, perSegment, limit: segments * perSegment }
}

/* ------------------------------------------------------------------ template variables */

/** The 4 template variables: Arabic token (used in the Arabic text), English token, sample value per language. */
export const TEMPLATE_VARIABLES = [
  { key: 'patient_name', ar: '{اسم_المريض}', en: '{patient_name}' },
  { key: 'provider_name', ar: '{اسم_المزود}', en: '{provider_name}' },
  { key: 'appointment', ar: '{الموعد}', en: '{appointment}' },
  { key: 'booking_link', ar: '{رابط_الحجز}', en: '{booking_link}' },
]

/** Replace every variable token (Arabic or English form) with samples[key]. Unknown tokens stay as they are. */
export function fillTemplate(text = '', samples = {}) {
  let out = String(text)
  for (const v of TEMPLATE_VARIABLES) {
    if (samples[v.key] == null) continue
    out = out.split(v.ar).join(samples[v.key]).split(v.en).join(samples[v.key])
  }
  return out
}

/** Insert `token` into `text` over the selection [start, end). Returns { text, caret } (caret after the token). */
export function insertAtCaret(text = '', token = '', start = text.length, end = start) {
  const s = Math.max(0, Math.min(start ?? text.length, text.length))
  const e = Math.max(s, Math.min(end ?? s, text.length))
  return { text: text.slice(0, s) + token + text.slice(e), caret: s + token.length }
}

/**
 * Patient messages never go by the app alone (§6g): at least one of SMS / WhatsApp stays on.
 * Returns true when `channel` may be switched off given the current `channels` ({ app, sms, whatsapp, email }).
 */
export function canTurnOff(channel, channels, recipient = 'patient') {
  if (recipient !== 'patient') return true
  if (channel === 'sms') return !!channels.whatsapp
  if (channel === 'whatsapp') return !!channels.sms
  return true
}

/* ------------------------------------------------------------------ campaign cost */

/** Price per message in halalas (brief §6f): WhatsApp 0.05 SAR, SMS 0.08 SAR. */
export const MESSAGE_RATES = { whatsapp: 5, sms: 8 }

/**
 * Expected campaign cost from the reach split. reach = { whatsapp: users with WhatsApp, sms: SMS-only users }.
 * Each user gets one message on one channel (WhatsApp first, SMS when no WhatsApp). All amounts in halalas.
 * → { whatsapp: { count, rate, amount }, sms: { count, rate, amount }, total }
 */
export function campaignCost(reach = {}, rates = MESSAGE_RATES) {
  const line = (k) => {
    const count = Math.max(0, Math.floor(Number(reach[k]) || 0))
    return { count, rate: rates[k], amount: count * rates[k] }
  }
  const whatsapp = line('whatsapp')
  const sms = line('sms')
  return { whatsapp, sms, total: whatsapp.amount + sms.amount }
}

/* ------------------------------------------------------------------ banner images */

/** Banner image specs (brief §6f): app 1080×480 under 300 KB, website 2400×660 under 500 KB. KB = 1024 bytes. */
export const BANNER_IMAGE_SPECS = {
  app: { width: 1080, height: 480, maxBytes: 300 * 1024 },
  web: { width: 2400, height: 660, maxBytes: 500 * 1024 },
}
export const BANNER_IMAGE_TYPES = ['image/jpeg', 'image/png']

/** Check picked-file metadata ({ name, size, type }) for a slot. → null (ok) | 'type' | 'size'. */
export function checkBannerImage(file, slot = 'app') {
  if (!file) return null
  const spec = BANNER_IMAGE_SPECS[slot] ?? BANNER_IMAGE_SPECS.app
  const ext = String(file.name ?? '').split('.').pop()?.toLowerCase()
  const okType = file.type ? BANNER_IMAGE_TYPES.includes(file.type) : ['jpg', 'jpeg', 'png'].includes(ext)
  if (!okType) return 'type'
  if (Number(file.size) > spec.maxBytes) return 'size'
  return null
}

/* ------------------------------------------------------------------ reorder */

/** Move the item at `from` to `to` (both clamped). Returns a new array. */
export function moveItem(list, from, to) {
  const next = [...list]
  const f = Math.max(0, Math.min(from, next.length - 1))
  const t = Math.max(0, Math.min(to, next.length - 1))
  const [it] = next.splice(f, 1)
  next.splice(t, 0, it)
  return next
}

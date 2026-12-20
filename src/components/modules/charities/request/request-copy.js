// Text helpers for the charity request page (WAVE3_MAP §4): Figma's «7 رجب · 11:40 ص» / "7 Rajab · 11:40 am" and the
// activity lines. Pure (unit-testable), no React. Moments outside 1448 keep their year («20 ربيع الأول 1447 · 9:15 ص»).
import { formatHijri, toHijri } from '@/lib/dates'
import { pick } from '@/lib/format'
import { docSummary, requestPhase } from '@/lib/domain/charity-requests'

const clean = (s) => String(s).replace(/ʻ/g, '')

/** «11:40 ص» / "11:40 am" from an ISO time with the Riyadh offset (stored as wall time). */
export function clockText(iso, locale) {
  const [h, m] = String(iso).slice(11, 16).split(':').map(Number)
  const am = h < 12
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${locale === 'ar' ? (am ? 'ص' : 'م') : am ? 'am' : 'pm'}`
}

/** «7 رجب» / "7 Rajab" in 1448 (the demo year), with the year otherwise. */
export function dayText(iso, locale) {
  const day = String(iso).slice(0, 10)
  return clean(formatHijri(day, locale, { year: toHijri(day).year !== 1448 }))
}

/** «7 رجب · 11:40 ص» / "7 Rajab · 11:40 am". */
export const whenText = (iso, locale) => `${dayText(iso, locale)} · ${clockText(iso, locale)}`

/**
 * The Activity card «السجل» (A 34:9391 side): stored events (done dots) + «بانتظار الاعتماد» (clock dot, no meta) while
 * the request is open. t = useTranslations('charities.request'). → [{ key, title, desc, state }].
 */
export function activitySteps(c, t, locale) {
  const when = (iso) => whenText(iso, locale)
  const done = (c?.request?.events ?? [])
    .map((e, i) => {
      const w = when(e.at)
      const by = e.by ? pick(e.by, locale) : ''
      const step = { key: `e${i}`, state: 'done' }
      const byLine = by ? t('activity.byWho', { when: w, by }) : w
      switch (e.type) {
        case 'received':
          return { ...step, title: t('activity.received'), desc: t('activity.receivedVia', { when: w }) }
        case 'licenceChecked':
          return { ...step, title: t('activity.licenceChecked'), desc: t('activity.automatic', { when: w }) }
        case 'licenceExpired':
          return { ...step, title: t('activity.licenceExpired'), desc: t('activity.automatic', { when: w }) }
        case 'docsReviewed':
          return { ...step, title: t('activity.docsReviewed'), desc: byLine }
        case 'approved':
          return { ...step, title: t('activity.approved'), desc: byLine }
        case 'rejected':
          return { ...step, title: t('activity.rejected'), desc: byLine }
        default:
          return null
      }
    })
    .filter(Boolean)
  const phase = requestPhase(c)
  if (phase === 'ready') done.push({ key: 'waiting', title: t('activity.waiting'), state: 'current' })
  else if (phase === 'docs') {
    done.push({ key: 'waitingDocs', title: t('activity.waitingDocs'), state: 'current' })
    done.push({ key: 'waiting', title: t('activity.waiting'), state: 'future' })
  }
  return done
}

/** The approve alert body follows the settings switches: offOn (drawn) · offOff · onOn · onOff. */
export const approveBodyKey = ({ commission, hold }) => `${commission ? 'on' : 'off'}${hold ? 'On' : 'Off'}`

/** Count for the documents card («4 من 4»). */
export const docsCount = (c) => {
  const s = docSummary(c)
  return { done: s.done, total: s.total }
}

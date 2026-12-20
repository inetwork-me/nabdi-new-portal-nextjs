// The Activity card «السجل» (A 19:13331 PR-0142, 20:7557 / 20:8227 / 20:8938 PR-0143): stored events (done dots) +
// the current step (clock dot) + what is left (empty dots), as drawn per phase.
// Figma rules kept: from Contract sent on, «وصل الطلب» and «اكتملت المستندات» lose their detail lines (conflict 13);
// while documents are missing the current entry is «بانتظار مستندين» with the last reminder under it (PR-0142), and only
// «إصدار العقد» is shown after it; once documents are complete every later step is listed.
import { pick } from '@/lib/format'
import { docSummary, requestPhase } from '@/lib/domain/provider-requests'
import { whenText } from './request-copy'

/** t = useTranslations('providers.request'). → [{ key, title, desc, state }]. */
export function activitySteps(p, t, locale) {
  const phase = requestPhase(p)
  const compact = ['contract', 'signed', 'active'].includes(phase)
  const when = (iso) => whenText(iso, locale)
  const name = (k) => t(`docs.names.${k}`)
  const steps = (p.events ?? []).map((e, i) => {
    const w = when(e.at)
    const by = e.by ? pick(e.by, locale) : ''
    const step = { key: `e${i}`, state: 'done' }
    switch (e.type) {
      case 'received':
        return { ...step, title: t('activity.received'), desc: compact ? w : t('activity.receivedVia', { when: w }) }
      case 'crChecked':
        return { ...step, title: t('activity.crChecked'), desc: t('activity.automatic', { when: w }) }
      case 'docVerified':
        return { ...step, title: t('activity.docVerified', { doc: name(e.doc) }), desc: by ? t('activity.byWho', { when: w, by }) : w }
      case 'docReturned':
        return { ...step, title: t('activity.docReturned', { doc: name(e.doc) }), desc: by ? t('activity.byWho', { when: w, by }) : w }
      case 'docsComplete':
        return { ...step, title: t('activity.docsComplete'), desc: compact || !by ? w : t('activity.reviewedBy', { when: w, by }) }
      case 'contractIssued':
        return { ...step, title: t('activity.contractIssued'), desc: by ? t('activity.byWho', { when: w, by }) : w }
      case 'eSigned':
        return { ...step, title: t('activity.eSigned'), desc: w }
      case 'signed':
        return { ...step, title: t('activity.signed'), desc: t('activity.viaNafath', { when: w }) }
      case 'activated':
        return { ...step, title: t('activity.activated'), desc: by ? t('activity.byWho', { when: w, by }) : w }
      case 'rejected':
        return { ...step, title: t('activity.rejected'), desc: by ? t('activity.byWho', { when: w, by }) : w }
      default:
        return null
    }
  })
  const done = steps.filter(Boolean)
  const next = []
  const lastReminder = (kind) => [...(p.reminders ?? [])].reverse().find((r) => r.kind === kind)
  if (phase === 'docs') {
    const s = docSummary(p)
    if (s.toSend.length) {
      const r = lastReminder('docs')
      const desc = r
        ? t(r.channels.includes('whatsapp') ? 'activity.reminderWhatsapp' : 'activity.reminderSms', { when: when(r.at) })
        : t('activity.noReminder')
      next.push({ key: 'waiting', title: t('activity.waiting', { count: s.toSend.length, n: String(s.toSend.length) }), desc, state: 'current' })
    } else {
      next.push({ key: 'review', title: t('activity.review'), desc: t('activity.waitingYou'), state: 'current' })
    }
    next.push({ key: 'issue', title: t('activity.issue'), state: 'future' })
  } else if (phase === 'ready') {
    next.push({ key: 'issue', title: t('activity.issue'), desc: t('activity.waitingYou'), state: 'current' })
    next.push({ key: 'signature', title: t('activity.signature'), state: 'future' })
    next.push({ key: 'activation', title: t('activity.activation'), state: 'future' })
  } else if (phase === 'contract') {
    const r = lastReminder('contract')
    const desc = r ? t('activity.contractReminder', { when: when(r.at) }) : p.contract?.status === 'awaitingStamp' ? t('activity.stampLeft') : t('activity.sentBy')
    next.push({ key: 'signature', title: t('activity.signature'), desc, state: 'current' })
    next.push({ key: 'activation', title: t('activity.activation'), state: 'future' })
  } else if (phase === 'signed') {
    next.push({ key: 'activation', title: t('activity.activation'), desc: t('activity.waitingYou'), state: 'current' })
  }
  return [...done, ...next]
}

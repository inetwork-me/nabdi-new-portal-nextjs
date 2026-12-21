'use client'

// Provider request «/providers/requests/[id]» (brief §6d; WAVE2_MAP §4 PR-0142 19:12730, §5 PR-0143 20:6972 · 20:7602 ·
// 20:8275, dialogs §7, toasts §9). One layout for every request row: the phase decides the actions, alert and cards.
//   Page top: crumbs «الرئيسية › مزودو الخدمة › PR-0142», actions-only row (reject · reminder · primary).
//   1440: main column (stepper → alert → provider → contract → signature & stamp → documents) on the start side,
//   side column 360 (applicant → commission → activity) on the end side. Below 1024: one column in that order.
// Roles (brief §6i): provider.review (verify / return / remind / reject) and provider.contract (issue / approve / activate)
// — super + operations. Others see every action disabled with the role tooltip; the auditor reads only.
// The id comes from the pathname (a record made in the browser opens the `_` page via 404.html, see id-fallback.js).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useStore, useHydrated } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import {
  TEMPLATES,
  activateProvider,
  approveSignature,
  canIssueContract,
  docSummary,
  docsEditable,
  firstSettlementDate,
  isOpenRequest,
  issueContract,
  rejectRequest,
  requestPhase,
  returnDocument,
  sendReminder,
  stepOf,
  templateFor,
  verifyDocument,
} from '@/lib/domain/provider-requests'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { RequestStepper } from '@/components/portal/compositions/flow/request-stepper'
import { DocumentsCard } from '@/components/portal/compositions/flow/document-check'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops/activity-timeline'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { ApplicantCard, CommissionCard, ContractCard, ProviderCard, SignatureCard } from './request-cards'
import { ConfirmAlert, DocumentDialog, IssueContractDialog, RejectDialog, ReminderDialog, ReturnDialog } from './request-dialogs'
import { activitySteps } from './request-activity'
import { capitalize, dayText, firstName, joinList, longDayText, pctText, whenText } from './request-copy'

const ALERT = {
  docs: 'warning',
  ready: 'success',
  contract: 'info',
  signed: 'success',
  active: 'success',
  rejected: 'destructive',
}

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function ProviderRequestPage() {
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('providerRequest', pathname) ?? []
  const p = useStore((s) => (id ? (s.data.providers ?? []).find((x) => x.id === id) ?? null : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const locale = useLocale()

  const crumbs = [
    { label: tc('home'), href: '/' },
    { label: tp('providers.title'), href: '/providers?tab=new' },
    { label: id && id !== PLACEHOLDER ? id : '' },
  ]
  if (!hydrated || !settled) {
    return (
      <div data-slot="provider-request" className="flex flex-col gap-6">
        <PageCrumbs items={crumbs} />
        <LoadingCard />
      </div>
    )
  }
  if (!p) {
    return (
      <div data-slot="provider-request" data-state="not-found" className="flex flex-col gap-6">
        <PageCrumbs items={crumbs} />
        <RecordNotFound id={id} back="/providers?tab=new" />
      </div>
    )
  }
  return <RequestBody key={p.id} p={p} crumbs={crumbs} locale={locale} />
}

export function RequestBody({ p, crumbs, locale }) {
  const t = useTranslations('providers.request')
  const te = useTranslations('common.errors')
  const tf = useTranslations('portal.flow.docs')
  const router = useRouter()
  const { can, deny } = useAccess()
  const [dialog, setDialog] = React.useState(null) // { type, doc? }
  const close = () => setDialog(null)
  const open = (type, extra = {}) => () => setDialog({ type, ...extra })

  const phase = requestPhase(p)
  const s = docSummary(p)
  const name = pick(p.name, locale)
  const applicantName = pick(p.applicant?.name, locale)
  const signatory = p.contract?.signatory ?? p.signatory?.name ?? p.applicant?.name
  const signatoryName = pick(signatory, locale)
  const reviewDeny = can('provider.review') ? undefined : deny('provider.review')
  const contractDeny = can('provider.contract') ? undefined : deny('provider.contract')
  const editable = docsEditable(p)
  const openReq = isOpenRequest(p)
  const docName = (k) => t(`docs.names.${k}`)
  const inlineList = (keys) => joinList(keys.map((k) => t(`docs.inline.${k}`)), locale)
  const failed = () => notify.error(te('server'))

  // ---- actions
  const onVerify = (key) => {
    if (!verifyDocument(p.id, key)) return failed()
    close()
    const left = s.open.filter((k) => k !== key).length
    notify.success(t('toast.verified', { doc: docName(key) }), { description: t('toast.verifiedLeft', { left, n: String(left) }) })
  }
  const onReturn = (key, note) => {
    if (!returnDocument(p.id, key, note)) return failed()
    close()
    notify.success(t('toast.returned', { doc: docName(key) }), { description: t('toast.returnedDesc', { name: applicantName }) })
  }
  const reminderKind = phase === 'contract' ? 'contract' : 'docs'
  const reminderTo = reminderKind === 'contract' ? { name: signatoryName, mobile: p.applicant?.mobile } : { name: applicantName, mobile: p.applicant?.mobile }
  const reminderText = () => {
    if (reminderKind === 'contract') {
      const key = p.contract?.status === 'awaitingStamp' ? 'reminder.stampText' : 'reminder.contractText'
      return t(key, { first: firstName(signatory, locale), provider: name })
    }
    const n = s.toSend.length
    return t('reminder.docsText', { first: firstName(p.applicant?.name, locale), count: n, n: String(n), provider: name, list: inlineList(s.toSend) })
  }
  const onRemind = ({ text, channels }) => {
    if (!sendReminder(p.id, { kind: reminderKind, channels, text })) return failed()
    close()
    notify.success(t('toast.reminder', { name: reminderTo.name }), { description: t(channels.includes('email') ? 'toast.reminderBoth' : 'toast.reminderWhatsapp') })
  }
  const rejectNote = (reason) => {
    if (reason !== 'docsIncomplete' || !s.toSend.length) return ''
    const times = (p.reminders ?? []).filter((r) => r.kind === 'docs').length + 1 // the first request + each reminder
    const short = joinList(s.toSend.map((k) => t(`docs.short.${k}`)), locale)
    return t('reject.noteDocs', { times, n: String(times), list: short, count: s.toSend.length })
  }
  const onReject = ({ reason, note }) => {
    if (!rejectRequest(p.id, { reason, note })) return failed()
    close()
    notify.info(t('toast.rejected', { provider: name }), { description: t('toast.rejectedDesc') })
    router.push('/providers?tab=new')
  }
  const onIssue = (terms) => {
    const no = issueContract(p.id, terms)
    if (!no) return failed()
    close()
    const sign = terms.nafath && terms.stamped ? 'contractBoth' : terms.nafath ? 'contractNafath' : 'contractStamped'
    notify.success(t('toast.contract', { name: terms.signatory }), { description: t(`toast.${sign}`) })
  }
  const onApprove = () => {
    if (!approveSignature(p.id)) return failed()
    close()
    notify.success(t('toast.approved'), { description: t('toast.approvedDesc', { provider: name }) })
  }
  const onActivate = () => {
    if (!activateProvider(p.id)) return failed()
    close()
    notify.success(t('toast.activated', { provider: name }), { description: t('toast.activatedDesc') })
    router.push('/providers?tab=active')
  }

  // ---- page actions (WAVE2_MAP §4.1, §5.3–§5.5): [reject (tab end)] · [secondary] · primary
  const reject = openReq && { label: t('actions.reject'), icon: 'close-circle', onClick: open('reject'), disabledReason: reviewDeny, tour: 'request-reject' }
  const remind = { label: t('actions.remind'), icon: 'message', onClick: open('remind'), disabledReason: reviewDeny, tour: 'request-reminder' }
  let actions = null
  if (phase === 'docs' || phase === 'ready') {
    actions = {
      export: reject,
      secondary: s.toSend.length ? remind : undefined,
      primary: {
        label: t('actions.issue'),
        icon: 'document-text',
        onClick: open('issue'),
        disabledReason: contractDeny ?? (canIssueContract(p) ? undefined : t('deny.docs')),
        tour: 'request-issue-contract',
      },
    }
  } else if (phase === 'contract') {
    actions = { export: reject, secondary: remind, primary: { label: t('actions.approve'), icon: 'tick-circle', onClick: open('approve'), disabledReason: contractDeny } }
  } else if (phase === 'signed') {
    actions = { export: reject, primary: { label: t('actions.activate'), icon: 'tick-circle', onClick: open('activate'), disabledReason: contractDeny } }
  } else if (phase === 'active') {
    actions = { primary: { label: t('actions.openProfile'), icon: 'arrow-left', compactIcon: 'profile-circle', href: `/providers/${encodeURIComponent(p.id)}` } }
  }

  // ---- status alert
  let alert = null
  if (phase === 'docs') {
    alert = s.toSend.length
      ? t('alert.docsMissing', { list: locale === 'en' ? capitalize(inlineList(s.toSend)) : inlineList(s.toSend), count: s.toSend.length })
      : t('alert.docsReview', { list: inlineList(s.pending) })
  } else if (phase === 'ready') alert = t('alert.ready')
  else if (phase === 'contract') alert = t(p.contract.status === 'awaitingStamp' ? 'alert.awaitingStamp' : 'alert.contractSent', { name: signatoryName })
  else if (phase === 'signed') alert = t('alert.signed', { name: signatoryName })
  else if (phase === 'active') alert = t('alert.active', { provider: name, date: formatHijri(p.activeSince, locale) })
  else if (phase === 'rejected' && p.rejection) {
    alert = t('alert.rejected', {
      date: formatHijri(p.rejection.at.slice(0, 10), locale),
      reason: t(`reject.reasons.${p.rejection.reason}`),
      reapply: formatHijri(p.rejection.reapplyFrom, locale),
    })
  }

  // ---- documents card (19:13151 / 20:7378). «4 من 6» counts the documents in (as the list does).
  const firstUnverified = (p.documents ?? []).find((d) => d.state === 'received')
  const docs = (p.documents ?? []).map((d) => {
    const base = { key: d.key, name: docName(d.key), 'data-tour': d === firstUnverified ? 'request-doc' : undefined }
    if (d.state === 'missing') {
      return {
        ...base,
        status: 'missing',
        meta: t('docs.missingMeta', { date: dayText(d.requestedOn ?? p.requestedOn, locale) }),
        action: editable ? { label: tf('request'), icon: 'sms', onClick: open('remind'), disabledReason: reviewDeny } : null,
      }
    }
    const view = open('doc', { doc: d.key })
    if (d.state === 'returned') return { ...base, status: 'returned', meta: t('docs.returnedMeta', { note: d.note ?? '' }), onView: view }
    if (d.state === 'received') return { ...base, status: 'pending', meta: pick(d.meta, locale), action: { label: tf('view'), icon: 'eye', onClick: view } }
    return { ...base, status: 'verified', meta: pick(d.meta, locale), onView: view }
  })

  const viewing = dialog?.type === 'doc' ? p.documents.find((d) => d.key === dialog.doc) : null
  const docRows = (d) =>
    (d?.fields ?? []).map((f) => ({ key: f.key, label: t(`viewer.fields.${f.key}`), value: pick(f.value, locale), ltr: f.ltr }))
  const contractRows = () => {
    const c = p.contract
    if (!c) return []
    const tpl = TEMPLATES[c.template] ?? TEMPLATES[templateFor(p)]
    return [
      { key: 'no', label: t('contract.no'), value: c.no, ltr: true },
      { key: 'template', label: t('contract.template'), value: t(`templates.${c.template}`) },
      { key: 'rate', label: t(`commission.items.${tpl.item}`), value: pctText(c.commission), ltr: true },
      { key: 'term', label: t('contract.term'), value: t(`contract.termValue.${c.term}`) },
    ]
  }

  const steps = activitySteps(p, t, locale)

  return (
    <div data-slot="provider-request" data-phase={phase} data-provider={p.id} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {actions && <ActionsRow actions={actions} />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <RequestStepper kind="provider" current={stepOf(p)} data-tour="request-stepper" />
          {alert && (
            <Alert variant={ALERT[phase] ?? 'info'} data-slot="request-alert">
              <AlertDescription>{alert}</AlertDescription>
            </Alert>
          )}
          <ProviderCard p={p} />
          <ContractCard p={p} onView={open('contract')} />
          <SignatureCard
            p={p}
            onView={(kind) => setDialog({ type: 'signed', doc: kind })}
            onRequest={phase === 'contract' ? open('remind') : undefined}
            requestDeny={reviewDeny}
          />
          <DocumentsCard data-slot="request-documents" docs={docs} title={t('docs.title', { done: s.in, total: s.total })} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ApplicantCard applicant={p.applicant} />
          <CommissionCard p={p} suggested={phase === 'docs'} />
          <ActivityTimelineCard data-slot="request-activity" title={t('activity.title')} steps={steps} />
        </div>
      </div>

      {/* Dialogs */}
      <DocumentDialog
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && close()}
        title={viewing ? docName(viewing.key) : ''}
        description={
          viewing
            ? t('viewer.uploaded', { provider: name, name: applicantName, date: dayText(viewing.uploadedOn ?? p.requestedOn, locale) })
            : undefined
        }
        rows={docRows(viewing)}
        mode={editable ? 'review' : 'readonly'}
        denyReason={reviewDeny}
        onVerify={() => (viewing.state === 'verified' ? close() : onVerify(viewing.key))}
        onReturn={() => setDialog({ type: 'return', doc: viewing.key })}
      />
      <ReturnDialog
        open={dialog?.type === 'return'}
        onOpenChange={(o) => !o && close()}
        docName={dialog?.doc ? docName(dialog.doc) : ''}
        providerName={name}
        applicantName={applicantName}
        onSubmit={(note) => onReturn(dialog.doc, note)}
      />
      <DocumentDialog
        open={dialog?.type === 'contract'}
        onOpenChange={(o) => !o && close()}
        title={t('contract.title')}
        description={p.contract ? t('viewer.contractDescription', { no: p.contract.no, provider: name }) : undefined}
        rows={contractRows()}
        pages={4}
        mode="readonly"
      />
      <DocumentDialog
        open={dialog?.type === 'signed'}
        onOpenChange={(o) => !o && close()}
        title={dialog?.doc === 'stamped' ? t('signature.stamped') : t('signature.signed')}
        description={
          p.contract?.signedAt
            ? t('viewer.signedDescription', { provider: name, when: whenText(dialog?.doc === 'stamped' ? (p.contract.stampedAt ?? p.contract.signedAt) : p.contract.signedAt, locale) })
            : undefined
        }
        rows={contractRows().slice(0, 1).concat(p.contract ? [{ key: 'signatory', label: t('contract.signatory'), value: signatoryName }] : [])}
        pages={4}
        mode="readonly"
      />
      <ReminderDialog open={dialog?.type === 'remind'} onOpenChange={(o) => !o && close()} to={reminderTo} initialText={dialog?.type === 'remind' ? reminderText() : ''} onSubmit={onRemind} />
      <RejectDialog
        open={dialog?.type === 'reject'}
        onOpenChange={(o) => !o && close()}
        providerName={name}
        initialReason={s.toSend.length && phase === 'docs' ? 'docsIncomplete' : undefined}
        noteFor={rejectNote}
        onSubmit={onReject}
      />
      <IssueContractDialog
        open={dialog?.type === 'issue'}
        onOpenChange={(o) => !o && close()}
        providerName={name}
        providerId={p.id}
        defaults={{ template: templateFor(p), signatory, email: p.signatory?.email ?? p.applicant?.email }}
        canAbove={can('provider.commission')}
        onSubmit={onIssue}
      />
      <ConfirmAlert
        slot="request-approve-alert"
        open={dialog?.type === 'approve'}
        onOpenChange={(o) => !o && close()}
        title={t('approve.title', { provider: name })}
        description={t('approve.description')}
        back={t('approve.back')}
        confirm={t('approve.confirm')}
        onConfirm={onApprove}
      />
      <ConfirmAlert
        slot="request-activate-alert"
        open={dialog?.type === 'activate'}
        onOpenChange={(o) => !o && close()}
        title={t('activate.title', { provider: name })}
        description={t('activate.description', { date: longDayText(firstSettlementDate(), locale) })}
        back={t('activate.back')}
        confirm={t('activate.confirm')}
        onConfirm={onActivate}
      />
    </div>
  )
}


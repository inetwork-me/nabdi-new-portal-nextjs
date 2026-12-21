'use client'

// Charity request «/charities/requests/[id]» (brief §6d; WAVE3_MAP §4 CHR-0031 A 34:9391 / 768 34:10098 · EN 42:23631 /
// 42:24481, dialogs §9.2 · §9.3 · §9.7, toasts §10.2 · §10.3 · §10.6). One layout for every request row: the phase
// decides the actions, the alert and whether the settings switches are live.
//   Page top: crumbs «الرئيسية › الجمعيات الخيرية › CHR-0031» (the id, as drawn), actions-only row
//   (reject (tab end) · message · approve). Below 1024: round ⋯ (reject, message) + round primary.
//   1440: main column (stepper → alert → charity → documents → settings) on the start side, side column 360
//   (applicant → bank account → activity) on the end side; top-aligned stacks. Below 1024: one column in that order.
// Roles (brief §6i, roles.js): charity.review (approve / reject / the settings switches) — super + operations;
// charity.message — super, operations, support. Others see the action disabled with the role tooltip; the auditor reads.
// After the decision the page stays: approved → success alert + «افتح صفحة الجمعية»; rejected → the reason.
// The id comes from the pathname (a record opened through the `_` page via 404.html, see id-fallback.js).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useStore, useHydrated } from '@/lib/store/use-store'
import {
  REJECT_REASONS,
  approveCharity,
  canApprove,
  docSummary,
  isOpenRequest,
  rejectCharityRequest,
  requestPhase,
  requestSettings,
  stepOf,
} from '@/lib/domain/charity-requests'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { RequestStepper } from '@/components/portal/compositions/flow/request-stepper'
import { DocumentsCard } from '@/components/portal/compositions/flow/document-check'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops/activity-timeline'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageCharityDialog, hijriText, useCharityAccess } from '@/components/modules/charities/shared'
import { ApplicantCard, BankCard, CharityCard, SettingsCard } from './request-cards'
import { ApproveAlert, DocumentViewer, RejectDialog } from './request-dialogs'
import { activitySteps, approveBodyKey, dayText } from './request-copy'

const ALERT = { docs: 'warning', ready: 'success', approved: 'success', suspended: 'info', rejected: 'destructive' }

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

export function CharityRequestPage() {
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('charityRequest', pathname) ?? []
  const c = useStore((s) => (id ? (s.data.charities ?? []).find((x) => x.id === id) ?? null : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)

  const crumbs = [
    { label: tc('home'), href: '/' },
    { label: tp('charities.title'), href: '/charities?tab=new' },
    { label: id && id !== PLACEHOLDER ? id : '' },
  ]
  if (!hydrated || !settled) {
    return (
      <div data-slot="charity-request" className="flex flex-col gap-6">
        <PageCrumbs items={crumbs} />
        <LoadingCard />
      </div>
    )
  }
  if (!c) {
    return (
      <div data-slot="charity-request" data-state="not-found" className="flex flex-col gap-6">
        <PageCrumbs items={crumbs} />
        <RecordNotFound id={id} back="/charities?tab=new" />
      </div>
    )
  }
  return <RequestBody key={c.id} c={c} crumbs={crumbs} />
}

export function RequestBody({ c, crumbs }) {
  const t = useTranslations('charities.request')
  const te = useTranslations('common.errors')
  const tf = useTranslations('portal.flow.docs')
  const locale = useLocale()
  const router = useRouter()
  const access = useCharityAccess()
  const [dialog, setDialog] = React.useState(null) // { type, doc? }
  const close = () => setDialog(null)
  const open = (type, extra = {}) => () => setDialog({ type, ...extra })

  const phase = requestPhase(c)
  const openReq = isOpenRequest(c)
  const s = docSummary(c)
  const name = pick(c.name, locale)
  const shortName = pick(c.request?.shortName, locale) || name
  const reviewDeny = access.reason('review') ?? undefined
  const messageDeny = access.reason('message') ?? undefined
  const failed = () => notify.error(te('server'))

  // Settings switches: a draft on the page until approval (saved by approve, no 6b flow before approval).
  const saved = requestSettings(c)
  const [draft, setDraft] = React.useState(() => ({ ...saved, rate: typeof c.settings?.commission === 'number' ? c.settings.commission : undefined }))
  const settings = openReq ? draft : { ...saved, rate: typeof c.settings?.commission === 'number' ? c.settings.commission : undefined }

  // ---- actions
  const onApprove = () => {
    if (!approveCharity(c.id, { commission: draft.commission, hold: draft.hold })) return failed()
    close()
    notify.success(t('toast.approved', { charity: name }), { description: t('toast.approvedDesc') })
    router.push('/charities?tab=approved')
  }
  const onReject = ({ reason, note }) => {
    if (!rejectCharityRequest(c.id, { reason, note })) return failed()
    close()
    notify.info(t('toast.rejected', { charity: shortName }), { description: t('toast.rejectedDesc') })
    router.push('/charities?tab=new')
  }

  // ---- page actions (WAVE3_MAP §4.1): [reject (tab end)] · [message] · approve
  const message = { label: t('actions.message'), icon: 'sms', onClick: open('message'), disabledReason: messageDeny }
  let actions
  if (openReq) {
    actions = {
      export: { label: t('actions.reject'), icon: 'close-circle', onClick: open('reject'), disabledReason: reviewDeny },
      secondary: message,
      primary: {
        label: t('actions.approve'),
        icon: 'tick-circle',
        onClick: open('approve'),
        disabledReason: reviewDeny ?? (canApprove(c) ? undefined : t('deny.docs')),
      },
    }
  } else if (phase === 'approved' || phase === 'suspended') {
    actions = {
      secondary: message,
      primary: { label: t('actions.openProfile'), icon: 'arrow-left', compactIcon: 'lovely', href: `/charities/${encodeURIComponent(c.id)}` },
    }
  } else {
    actions = { secondary: message }
  }

  // ---- status alert
  let alert = null
  if (phase === 'ready') alert = t('alert.ready')
  else if (phase === 'docs') alert = t('alert.docs', { count: s.open.length, n: String(s.open.length) })
  else if (phase === 'approved') alert = t('alert.approved', { date: hijriText(c.approvedOn, locale) })
  else if (phase === 'suspended') alert = t('alert.suspended')
  else if (phase === 'rejected') {
    const reason = c.rejection?.reason ? REJECT_REASONS[c.rejection.reason] : c.reason
    alert = t('alert.rejected', { date: hijriText(c.decidedOn ?? String(c.rejection?.at ?? '').slice(0, 10), locale), reason: pick(reason, locale) })
  }

  // ---- documents card (34:9775): 4 rows, Success «مطابق» + Outline sm «شوف» (view only)
  const docName = (k) => t(`docs.names.${k}`)
  const firstUnverified = c.request?.documents?.find((d) => d.state !== 'verified') ?? c.request?.documents?.[0]
  const docs = (c.request?.documents ?? []).map((d) => {
    const base = { key: d.key, name: docName(d.key), meta: pick(d.meta, locale), onView: open('doc', { doc: d.key }), 'data-tour': d === firstUnverified ? 'request-doc' : undefined }
    if (d.state === 'verified') return { ...base, status: 'verified' }
    // An expired document (CHR-0028's licence): warning tile, «منتهي» badge, still «شوف» (no «اطلبه» for charities).
    return { ...base, status: 'missing', badgeLabel: t('docs.expired'), action: { label: tf('view'), icon: 'eye', onClick: base.onView } }
  })

  const viewing = dialog?.type === 'doc' ? c.request?.documents?.find((d) => d.key === dialog.doc) : null
  const viewerRows = (viewing?.fields ?? []).map((f) => ({ key: f.key, label: t(`viewer.fields.${f.key}`), value: pick(f.value, locale), ltr: f.ltr }))

  const steps = activitySteps(c, t, locale)
  const body = `${t('approve.lead')} ${t(`approve.${approveBodyKey(draft)}`, { pct: `${Math.round((draft.rate ?? 0.1) * 100)}%` })}`

  return (
    <div data-slot="charity-request" data-phase={phase} data-charity={c.id} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      <ActionsRow actions={actions} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <RequestStepper kind="charity" current={stepOf(c)} />
          {alert && (
            <Alert variant={ALERT[phase] ?? 'info'} data-slot="request-alert">
              <AlertDescription>{alert}</AlertDescription>
            </Alert>
          )}
          <CharityCard c={c} />
          {docs.length > 0 && <DocumentsCard data-slot="request-documents" docs={docs} title={t('docs.title', { done: s.done, total: s.total })} />}
          <SettingsCard settings={settings} editable={openReq} onChange={setDraft} denyReason={openReq && reviewDeny ? t('deny.settings') : undefined} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ApplicantCard applicant={c.request?.applicant} />
          <BankCard bank={c.request?.bank} />
          {steps.length > 0 && <ActivityTimelineCard data-slot="request-activity" title={t('activity.title')} steps={steps} />}
        </div>
      </div>

      {/* Dialogs */}
      <DocumentViewer
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && close()}
        title={viewing ? docName(viewing.key) : ''}
        description={viewing ? t('viewer.uploaded', { charity: name, date: dayText(viewing.uploadedOn ?? c.requestedOn, locale) }) : undefined}
        rows={viewerRows}
      />
      <ApproveAlert
        open={dialog?.type === 'approve'}
        onOpenChange={(o) => !o && close()}
        title={t('approve.title', { charity: name })}
        description={body}
        back={t('approve.back')}
        confirm={t('approve.confirm')}
        onConfirm={onApprove}
      />
      <RejectDialog open={dialog?.type === 'reject'} onOpenChange={(o) => !o && close()} charityName={shortName} onSubmit={onReject} />
      <MessageCharityDialog open={dialog?.type === 'message'} onOpenChange={(o) => !o && close()} charity={c} contact={c.request?.applicant} />
    </div>
  )
}

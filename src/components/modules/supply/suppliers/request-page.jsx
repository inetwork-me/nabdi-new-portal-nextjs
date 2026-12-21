'use client'

// Supplier request `/supply/suppliers/requests/[id]` (WAVE6_MAP §3; B 1028:3494 2 of 3 + tooltip 1029:4760 → ready
// 1028:3954; EN 1036:14126 / 1036:14857; 768 1034:6094 / EN 1036:19282). Every request row (SP-0318, SP-0315, any
// request made in this browser) opens the same layout; the phase decides the actions and the alert.
//   Page top: crumbs «الرئيسية › نبضي للتوريد › المزوّدون › مؤسسة سنا», actions-only row: Reject (tab end, Outline here —
//   the page top has no Destructive slot, as Waves 2–3) · «رجّعه للتعديل» · Primary «اعتمد المزوّد» (disabled with
//   «تأكّد من رخصة المستودع أول» until 3 of 3). Below 1024: round ⋯ + round primary (768 frame).
//   1440: main column (Documents → alert → Supplier details) + side 360 «مسار الطلب». Below 1024 one column, the
//   documents card titled «المستندات · 2 من 3», shorter metas / alert, 4 detail rows, no request path (as drawn).
// After-states (not drawn, DS parts): returned (Warning alert, «ذكّره», approve disabled), rejected (Destructive alert,
// no actions), approved / suspended (alert + «افتح صفحة المزوّد»).
// Roles: supplier.review (verify / approve / return / reject / remind) = super + supply. Others: disabled + tooltip.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { docsProgress, supplyRate } from '@/lib/domain/supply'
import {
  REJECT_REASON_TEXT,
  RETURN_MISSING_TEXT,
  approveSupplier,
  canRejectSupplier,
  canReturnSupplier,
  rejectSupplier,
  remindSupplier,
  returnSupplier,
  supplierById,
  supplierPhase,
  verifySupplierDocument,
} from '@/lib/domain/supply-suppliers'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { DocumentsCard, DocumentViewerDialog } from '@/components/portal/compositions/flow/document-check'
import { InfoCard } from '@/components/portal/compositions/flow/info-rows'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops/activity-timeline'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { ConfirmAlert, RejectSupplierDialog, ReturnSupplierDialog } from './request-dialogs'
import { Ltr, useSettled, useSupplyText } from './text'
import { useSupplyAccess } from '../shared/access'

export const DOC_ICON = { cr: 'document-text', vatCertificate: 'receipt-2', warehouseLicence: 'box' }
const ALERT = { docs: 'warning', ready: 'success', returned: 'warning', rejected: 'destructive', approved: 'success', suspended: 'info' }
const LIST = '/supply/suppliers'

/** Supply crumbs: «الرئيسية › نبضي للتوريد › <section> › <name>». */
export function useSupplyCrumbs(section, name) {
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  return compactTrail([
    { label: tc('home'), href: '/' },
    { label: tp('supply.title'), href: '/supply' },
    { label: tp(`supply.sections.${section}`), href: `/supply/${section}` },
    { label: name ?? '' },
  ])
}

export function SupplierRequestPage() {
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useHydrated()
  const x = useSupplyText()
  const [id] = matchDetail('supplierRequest', pathname) ?? []
  const s = useStore((st) => (id ? supplierById(st, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = useSupplyCrumbs('suppliers', s ? x.short(s) : id && id !== PLACEHOLDER ? id : '')
  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!s) body = <RecordNotFound id={id} back={LIST} />
  else body = <RequestBody key={s.id} s={s} router={router} />
  return (
    <div data-slot="supplier-request" data-supplier={s?.id} data-phase={s ? supplierPhase(s) : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

/** Request path (side card, 1440 only): 4 steps from the record's dates and checkers. */
function pathSteps(s, phase, t, x, nameOf) {
  const docs = Object.fromEntries((s.documents ?? []).map((d) => [d.key, d]))
  const stamp = (iso, byId) => t('path.dateWho', { date: x.hijri(iso, { year: false }), who: x.pick(nameOf(byId)) || '—' })
  const crVat = [docs.cr, docs.vatCertificate].filter(Boolean)
  const crVatDone = crVat.length === 2 && crVat.every((d) => d.state === 'verified')
  const lastCheck = crVat.map((d) => d.checkedAt).filter(Boolean).sort().at(-1)
  const lastBy = crVat.find((d) => d.checkedAt === lastCheck)?.checkedBy
  const lic = docs.warehouseLicence
  const licDone = lic?.state === 'verified'
  const licDesc = licDone ? stamp(lic.checkedAt, lic.checkedBy) : lic?.state === 'missing' ? t('path.notReceived') : lic?.state === 'returned' ? t('path.returnedDoc') : t('path.waiting')
  const steps = [
    { key: 'sent', title: t('path.sent'), desc: t('path.dateWho', { date: x.hijri(s.requestedOn, { year: false }), who: x.pick(s.contact?.name) || '—' }), state: 'done' },
    { key: 'crVat', title: t('path.crVat'), desc: crVatDone ? stamp(lastCheck, lastBy) : t('path.waiting'), state: crVatDone ? 'done' : 'current' },
    { key: 'licence', title: t('path.licence'), desc: licDesc, state: licDone ? 'done' : crVatDone ? 'current' : 'future' },
  ]
  if (phase === 'rejected') steps.push({ key: 'decision', title: t('path.rejectedStep'), desc: stamp(s.rejection?.at, s.rejection?.byId), state: 'done' })
  else if (phase === 'approved' || phase === 'suspended') steps.push({ key: 'decision', title: t('path.approval'), desc: stamp(s.approval?.at ?? s.approvedOn, s.approval?.byId), state: 'done' })
  else if (phase === 'returned') steps.push({ key: 'decision', title: t('path.approval'), desc: t('path.waitingSupplier'), state: 'future' })
  else steps.push({ key: 'decision', title: t('path.approval'), desc: t('path.whoCan'), state: phase === 'ready' ? 'current' : 'future' })
  // A returned request waits on the supplier: the step it was returned at shows as current.
  if (phase === 'returned') {
    const open = steps.find((st) => st.state !== 'done' && st.key !== 'decision')
    if (open) open.state = 'current'
  }
  return steps
}

function RequestBody({ s, router }) {
  const t = useTranslations('supply.suppliers.request')
  const ts = useTranslations('supply.suppliers')
  const tf = useTranslations('portal.flow.docs')
  const te = useTranslations('common.errors')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const admins = useStore((st) => st.data.admins)
  const rate = useStore((st) => supplyRate(st))
  const [dialog, setDialog] = React.useState(null) // { type, doc? }
  const close = (o) => !o && setDialog(null)
  const open = (type, extra = {}) => () => setDialog({ type, ...extra })
  const nameOf = (adminId) => admins?.find((a) => a.id === adminId)?.name ?? null

  const phase = supplierPhase(s)
  const p = docsProgress(s)
  const name = x.name(s)
  const short = x.short(s)
  const reviewDeny = access.reason('supplier.review') ?? undefined
  const failed = () => notify.error(te('server'))
  const isOpen = phase === 'docs' || phase === 'ready'
  const firstOpenDoc = (s.documents ?? []).find((d) => d.key === p.firstOpen)

  // ---- actions
  const onVerify = (key) => {
    const res = verifySupplierDocument({ supplierId: s.id, key })
    if (!res) return failed()
    setDialog(null)
    notify.success(t('verify.toast', { doc: ts(`docName.${key}`) }), { description: res.complete ? t('verify.complete') : t('verify.left', { n: res.total - res.done }) })
  }
  const onApprove = () => {
    if (!approveSupplier({ supplierId: s.id })) return failed()
    setDialog(null)
    notify.success(t('approve.toast', { short }), { description: t('approve.toastBody') })
    router.push(LIST) // Figma flow 1 / toast 10.1 lands on the Suppliers list (review S5)
  }
  const onReturn = ({ missing, note }) => {
    if (!returnSupplier({ supplierId: s.id, missing, note })) return failed()
    setDialog(null)
    notify.success(t('return.toast'), { description: t('return.toastBody', { what: t(`return.what.${missing}`) }) })
    router.push(LIST)
  }
  const onReject = ({ reason, note }) => {
    if (!rejectSupplier({ supplierId: s.id, reason, note })) return failed()
    setDialog(null)
    notify.success(t('reject.toast'), { description: t('reject.toastBody') })
    router.push(LIST)
  }
  const onRemind = () => {
    if (!remindSupplier({ supplierId: s.id })) return failed()
    notify.success(t('remind.toast', { short }), { description: t('remind.toastBody') })
  }

  // ---- page actions (WAVE6_MAP §3.1): EN "Return for changes · Reject · Approve supplier" left → right; AR reading order
  // «اعتمد المزوّد» · «رجّعه للتعديل» · «ارفض» (Destructive sm) from the right.
  const reject = canRejectSupplier(s) ? { label: t('actions.reject'), icon: 'close-circle', variant: 'destructive', size: 'sm', onClick: open('reject'), disabledReason: reviewDeny } : undefined
  const approveDeny = reviewDeny ?? (phase === 'returned' ? ts('deny.returned') : p.firstOpen ? ts('deny.doc', { doc: ts(`docShort.${p.firstOpen}`) }) : undefined)
  let actions = null
  if (isOpen || phase === 'returned') {
    actions = {
      after: reject,
      secondary: canReturnSupplier(s)
        ? { label: t('actions.return'), icon: 'refresh', onClick: open('return', { doc: p.firstOpen }), disabledReason: reviewDeny }
        : { label: t('actions.remind'), icon: 'sms', onClick: onRemind, disabledReason: reviewDeny },
      primary: { label: t('actions.approve'), icon: 'tick-circle', onClick: open('approve'), disabledReason: approveDeny },
    }
  } else if (phase === 'approved' || phase === 'suspended') {
    actions = { primary: { label: t('actions.openProfile'), icon: 'eye', href: `/supply/suppliers/${encodeURIComponent(s.id)}` } }
  }

  // ---- alert
  const day = (iso) => x.hijri(iso ? String(iso).slice(0, 10) : iso)
  let alert = null
  let alertShort = null
  if (phase === 'ready') alert = t('alert.ready')
  else if (phase === 'docs' && firstOpenDoc) {
    if (firstOpenDoc.state === 'missing') alert = t('alert.missing', { doc: ts(`docShort.${firstOpenDoc.key}`) })
    else if (firstOpenDoc.key === 'warehouseLicence') {
      alert = t('alert.licence')
      alertShort = t('alert.licenceShort')
    } else alert = t('alert.pending', { doc: ts(`docShort.${firstOpenDoc.key}`) })
  } else if (phase === 'returned') alert = t('alert.returned', { date: day(s.returned?.at), missing: x.pick(RETURN_MISSING_TEXT[s.returned?.missing]) || '—' })
  else if (phase === 'rejected') alert = t('alert.rejected', { date: day(s.rejection?.at), reason: x.pick(REJECT_REASON_TEXT[s.rejection?.reason]) || '—', date2: day(s.rejection?.reapplyOn) })
  else if (phase === 'approved') alert = t('alert.approved', { date: day(s.approvedOn) })
  else if (phase === 'suspended') alert = t('alert.suspended', { date: day(s.suspendedOn) })
  const canOpenFile = phase === 'docs' && firstOpenDoc?.state === 'uploaded'

  // ---- documents (B 1028:3494): Success «متأكَّد منه» · Outline sm «تأكّدت منه» on the uploaded one
  const firstUploaded = (s.documents ?? []).find((d) => d.state === 'uploaded')?.key
  const docRows = (s.documents ?? []).map((d) => {
    const nameNode =
      d.key === 'vatCertificate' ? (
        <>
          <span className="max-lg:hidden">{ts('docName.vatCertificate')}</span>
          <span className="lg:hidden">{ts('docShort.vatCertificate')}</span>
        </>
      ) : (
        ts(`docName.${d.key}`)
      )
    const base = { key: d.key, icon: DOC_ICON[d.key], name: nameNode, meta: <DocMeta d={d} /> }
    if (d.state === 'verified') return { ...base, status: 'confirmed' }
    if (d.state === 'uploaded')
      return {
        ...base,
        status: 'pending',
        action: isOpen ? { label: tf('markVerified'), onClick: () => onVerify(d.key), disabledReason: reviewDeny, tour: d.key === firstUploaded ? 'supplier-doc' : `supplier-verify-${d.key}` } : null,
      }
    if (d.state === 'missing')
      return {
        ...base,
        status: 'missing',
        action: canReturnSupplier(s) ? { label: tf('request'), icon: 'sms', onClick: open('return', { doc: d.key }), disabledReason: reviewDeny } : null,
      }
    if (d.state === 'returned') return { ...base, status: 'returned', action: null }
    return { ...base, status: 'missing', badgeLabel: t('docs.expiredBadge'), action: null }
  })

  const viewing = dialog?.type === 'doc' ? (s.documents ?? []).find((d) => d.key === dialog.doc) : null
  const viewerRows = viewing
    ? [
        { key: 'number', label: t('viewer.number'), value: viewing.number ?? '—', ltr: true },
        viewing.validUntil && { key: 'valid', label: t('viewer.validUntil'), value: x.hijri(viewing.validUntil) },
        viewing.location && { key: 'location', label: t('viewer.location'), value: x.pick(viewing.location) },
        { key: 'state', label: t('viewer.state'), value: t('viewer.uploaded') },
      ].filter(Boolean)
    : []

  const details = [
    { key: 'name', label: t('details.name'), value: name, className: 'max-lg:hidden' },
    { key: 'contact', label: t('details.contact'), value: [x.pick(s.contact?.name), x.pick(s.contact?.title)].filter(Boolean).join(' · ') || '—' },
    { key: 'mobile', label: t('details.mobile'), value: s.contact?.mobile ?? '—', ltr: Boolean(s.contact?.mobile) },
    { key: 'city', label: t('details.city'), value: x.city(s.city) || '—' },
    { key: 'categories', label: t('details.categories'), value: (s.categories ?? []).map((c) => ts(`categories.${c}`)).join(' · ') || '—' },
    { key: 'iban', label: t('details.iban'), value: s.iban ?? '—', ltr: Boolean(s.iban), className: 'max-lg:hidden' },
  ]
  const steps = pathSteps(s, phase, t, x, nameOf)
  const returnPrefill = (s.documents ?? []).filter((d) => d.key === 'warehouseLicence' && d.state === 'uploaded').map((d) => d.key)

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <DocumentsCard
            data-slot="supplier-documents"
            data-done={`${p.done}/${p.total}`}
            docs={docRows}
            title={
              <>
                <span className="max-lg:hidden">{t('docs.title')}</span>
                <span className="lg:hidden">{t('docs.titleCount', { done: p.done, total: p.total })}</span>
              </>
            }
          />
          {alert && (
            <Alert
              variant={ALERT[phase] ?? 'info'}
              data-slot="supplier-request-alert"
              action={
                canOpenFile ? (
                  <Button variant="outline" size="sm" onClick={open('doc', { doc: firstOpenDoc.key })} className="max-lg:hidden">
                    {t('alert.openFile')}
                  </Button>
                ) : undefined
              }
            >
              <AlertDescription>
                {alertShort ? (
                  <>
                    <span className="max-lg:hidden">{alert}</span>
                    <span className="lg:hidden">{alertShort}</span>
                  </>
                ) : (
                  alert
                )}
              </AlertDescription>
            </Alert>
          )}
          <InfoCard
            data-slot="supplier-request-details"
            title={t('details.title')}
            rows={details}
            className="h-auto"
          />
        </div>
        {/* Stretches to the main column's height, as drawn (1036:14126: both end at y 632; nit 7). */}
        <ActivityTimelineCard data-slot="supplier-request-path" title={t('path.title')} steps={steps} className="max-lg:hidden lg:self-stretch" />
      </div>

      <DocumentViewerDialog
        open={Boolean(viewing)}
        onOpenChange={close}
        title={viewing ? ts(`docName.${viewing.key}`) : ''}
        description={viewing ? t('viewer.description', { name, date: x.hijri(viewing.uploadedOn ?? s.requestedOn) }) : undefined}
        rows={viewerRows}
        onReturn={() => viewing && setDialog({ type: 'return', doc: viewing.key })}
        onVerify={() => viewing && onVerify(viewing.key)}
        verifyDisabledReason={reviewDeny}
      />
      <ConfirmAlert
        open={dialog?.type === 'approve'}
        onOpenChange={close}
        testId="supplier-approve-alert"
        title={t('approve.title', { name })}
        description={t('approve.description', { pct: x.locale === 'ar' ? `⁦${x.pct(rate)}⁩` : x.pct(rate) })}
        back={t('approve.back')}
        confirm={t('approve.confirm')}
        onConfirm={onApprove}
      />
      <ReturnSupplierDialog open={dialog?.type === 'return'} onOpenChange={close} defaultMissing={dialog?.doc ?? p.firstOpen ?? undefined} prefillFor={returnPrefill} onSubmit={onReturn} />
      <RejectSupplierDialog open={dialog?.type === 'reject'} onOpenChange={close} title={x.locale === 'ar' ? t('reject.title', { short }) : t('reject.title', { name })} onSubmit={onReject} />
    </>
  )
}

/** «CR 1010000318» / «VAT 300000000031803» / «WL-RYD-22814» (as drawn). */
export const docNumber = (d) => `${{ cr: 'CR ', vatCertificate: 'VAT ' }[d.key] ?? ''}${d.number ?? ''}`

/** Document meta: the id LTR first, then the detail (1440); the id alone (768), as drawn. */
function DocMeta({ d }) {
  const t = useTranslations('supply.suppliers.request.docs')
  const x = useSupplyText()
  const id = d.number ? <Ltr>{docNumber(d)}</Ltr> : null
  if (d.state === 'missing') return d.requestedOn ? t('missing', { date: x.hijri(d.requestedOn, { year: false }) }) : t('missingNoDate')
  if (d.state === 'returned') return t('returned', { note: x.pick(d.note) })
  if (d.state === 'expired')
    return (
      <>
        {id}
        {` · ${t('expired', { date: x.hijri(d.validUntil) })}`}
      </>
    )
  let rest = null
  let short = null
  if (d.key === 'cr' && d.validUntil) rest = t('validUntil', { date: x.hijri(d.validUntil) })
  if (d.key === 'vatCertificate' && d.matchesName) rest = t('matchesName')
  if (d.key === 'warehouseLicence' && d.location) {
    rest = t('warehouseIn', { location: x.pick(d.location) })
    short = x.pick(d.location).split(/[،,]/)[0].trim()
  }
  if (!id) return rest
  return (
    <>
      {id}
      {rest && <span className="max-lg:hidden">{` · ${rest}`}</span>}
      {short && <span className="lg:hidden">{` · ${short}`}</span>}
    </>
  )
}

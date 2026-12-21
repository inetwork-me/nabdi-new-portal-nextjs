'use client'

// Dispute / return `/supply/disputes/[id]` (DR-0142 B 1030:5279 / EN 1036:17892; WAVE6_MAP §7, §12.3, §15 Disputes).
// Crumbs «الرئيسية › نبضي للتوريد › النزاعات والمرتجعات › DR-0142»; no record header card (the id is the last crumb).
// Page actions (open disputes): Outline «اطلب صور زيادة» (message-text → the shared Supply MessageDialog to the facility,
// prefilled; role supply.message) + Primary «احسم النزاع» (tick-circle → the confirm of the decision picked in «قرارك»;
// role supply.dispute). Roles that can't act see both disabled with the role tooltip; the auditor acts on nothing.
// Layout 1440: Main 736 (deadline Warning alert · «وش صار» claims · «قرارك» Radio Choice Rows) + Side 360 («تفاصيل
// البلاغ» with the order / facility / supplier links and the held 2,400 «جزء معلّق» on SST-1448-28 · «المرفقات · 7» ·
// «مسار البلاغ», new). One column below 1024. Closed cases: a Success alert with the decision, read-only.
// RT- returns render the return detail on the same route (only DR-0142 is drawn): Info alert + «تفاصيل المرتجع» + path.
// Unknown id → Not found.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { disputeDaysLeft, holdReleased, supplyWeek } from '@/lib/domain/supply'
import { DISPUTE_DECISIONS, canDecideDispute, disputeById, disputeTrail, facilityOf, isOpenDispute, isReturn, optionOf, orderOf, supplierOf, supplierWeekLine } from '@/lib/domain/supply-disputes'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RadioGroup } from '@/components/ui/radio-group'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { ListRow, ListRows } from '@/components/portal/list-row'
import { FLOW_CARD, FlowCardHead, InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, MessageDialog, SupplyStatusBadge, useSupplyAccess, useSupplyText } from '../shared'
import { AttachmentDialog, ResolveDisputeDialog } from './dialogs'
import { useSettleLapsed } from '../shared/settle'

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

const enc = encodeURIComponent

/** In-row link (ids LTR inside Arabic). */
function RowLink({ href, ltr = false, children }) {
  return (
    <Link href={href} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
      {ltr ? <Ltr>{children}</Ltr> : children}
    </Link>
  )
}

export function DisputePage() {
  const tc = useTranslations('common')
  const ts = useTranslations('supply')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('dispute', pathname) ?? []
  const dispute = useStore((s) => (id ? disputeById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  useSettleLapsed()
  const crumbs = [
    { label: tc('home'), href: '/' },
    { label: ts('title'), href: '/supply' },
    { label: ts('crumbs.disputes'), href: '/supply/disputes' },
    { label: dispute?.id ?? id ?? '' },
  ]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!dispute) body = <RecordNotFound id={id} back="/supply/disputes" />
  else if (isReturn(dispute)) body = <ReturnView dispute={dispute} />
  else body = <DisputeView dispute={dispute} />

  return (
    <div data-slot="dispute-page" data-dispute={dispute?.id} data-status={dispute?.status} className="flex flex-col gap-6">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

/* ------------------------------------------------------------------ dispute */

function DisputeView({ dispute }) {
  const t = useTranslations('supply.disputes')
  const access = useSupplyAccess()
  const facility = useStore((s) => facilityOf(s, dispute))
  const open = isOpenDispute(dispute) && !dispute.decision
  const canDecide = canDecideDispute(access.role, dispute)
  const [choice, setChoice] = React.useState(DISPUTE_DECISIONS[0])
  const [dialog, setDialog] = React.useState(null) // resolve | photos
  const close = (o) => !o && setDialog(null)

  const actions = open
    ? {
        secondary: { label: t('actions.askPhotos'), icon: 'message-text', onClick: () => setDialog('photos'), disabledReason: access.reason('supply.message') ?? undefined },
        primary: { label: t('actions.resolve'), icon: 'tick-circle', onClick: () => setDialog('resolve'), disabledReason: access.reason('supply.dispute') ?? undefined },
      }
    : null

  return (
    <>
      {actions && <ActionsRow actions={actions} />}
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <StateAlert dispute={dispute} />
          {dispute.claims?.length > 0 && <Claims dispute={dispute} />}
          {(open || dispute.decision) && <Decision dispute={dispute} value={open ? choice : dispute.decision?.key === 'lapsed' ? 'refund' : dispute.decision?.key} onChange={setChoice} disabled={!open || !canDecide} />}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Details dispute={dispute} />
          {dispute.attachments?.length > 0 && <Attachments dispute={dispute} />}
          <Trail dispute={dispute} />
        </div>
      </div>
      <ResolveDisputeDialog dispute={dispute} decision={dialog === 'resolve' ? choice : null} open={dialog === 'resolve'} onOpenChange={close} />
      <MessageDialog
        target="facility"
        record={facility}
        about={dispute.id}
        title={t('photos.title')}
        defaultBody={t('photos.body', { id: dispute.id })}
        open={dialog === 'photos'}
        onOpenChange={close}
      />
    </>
  )
}

function StateAlert({ dispute }) {
  const t = useTranslations('supply.disputes.alert')
  const td = useTranslations('data.disputeResolution')
  const x = useSupplyText()
  const supplier = useStore((s) => supplierOf(s, dispute))
  const facility = useStore((s) => facilityOf(s, dispute))
  const chargeWeek = useStore((s) => (dispute.decision?.weekId ? supplyWeek(s, dispute.decision.weekId) : null))
  if (dispute.status === 'open') {
    const days = Math.max(0, disputeDaysLeft(dispute) ?? 0)
    return (
      <Alert variant="warning" data-testid="dispute-deadline">
        <AlertDescription>{t('deadline', { n: days })}</AlertDescription>
      </Alert>
    )
  }
  const s = x.short(supplier)
  const f = x.pick(dispute.facilityName) || x.short(facility)
  const week = chargeWeek ? `${x.weekday(chargeWeek.transferOn)}` : (dispute.decision?.weekId ?? '')
  const key = dispute.decision?.key
  const text =
    key === 'replace'
      ? t('replace', { supplier: s, days: x.count('days', optionOf(dispute, 'replace')?.days ?? 2), day: x.day(dispute.decision.releaseOn) })
      : key === 'refund' || key === 'lapsed'
        ? t(key, { amount: x.money(dispute.held ?? dispute.amount), facility: f, toFacility: x.to(f), supplier: s, week })
        : key === 'reject'
          ? t('reject', { supplier: s, toSupplier: x.to(s) })
          : t('closed', { day: x.day(dispute.closedOn), resolution: dispute.resolution ? td(dispute.resolution) : '' })
  return (
    <Alert variant="success" data-testid="dispute-resolved" data-decision={key ?? dispute.resolution}>
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  )
}

function Claims({ dispute }) {
  const t = useTranslations('supply.disputes.claims')
  const x = useSupplyText()
  return (
    <Card data-testid="dispute-claims" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      <ListRows>
        {dispute.claims.map((c) => (
          <ListRow key={c.party} icon={c.icon} tone="primary" title={<span className="type-label-sm">{x.pick(c.who)}</span>} meta={x.pick(c.text)} className="items-start" />
        ))}
      </ListRows>
    </Card>
  )
}

function Decision({ dispute, value, onChange, disabled }) {
  const t = useTranslations('supply.disputes.decision')
  const x = useSupplyText()
  const uid = React.useId()
  const replace = optionOf(dispute, 'replace')
  const refund = optionOf(dispute, 'refund')
  const rows = {
    replace: { label: dispute.boxes?.damaged === 10 ? t('replaceBoxes') : t('replace'), description: t('replaceDesc', { days: x.count('days', replace?.days ?? 2) }) },
    refund: { label: t('refund', { amount: x.money(refund?.amount ?? dispute.held ?? dispute.amount) }), description: t('refundDesc') },
    reject: { label: t('reject'), description: t('rejectDesc') },
  }
  return (
    <Card data-testid="dispute-decision" data-tour="dispute-decision" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      <RadioGroup value={value} onValueChange={onChange} disabled={disabled} aria-label={t('title')} className="gap-3">
        {DISPUTE_DECISIONS.map((k) => (
          <ChoiceRow key={k} id={`${uid}-${k}`} control="radio" value={k} label={rows[k].label} description={rows[k].description} disabled={disabled} className="min-h-11" data-decision={k} />
        ))}
      </RadioGroup>
    </Card>
  )
}

function Details({ dispute }) {
  const t = useTranslations('supply.disputes.details')
  const td = useTranslations('supply.disputes.trail.decided')
  const x = useSupplyText()
  const order = useStore((s) => orderOf(s, dispute))
  const facility = useStore((s) => facilityOf(s, dispute))
  const supplier = useStore((s) => supplierOf(s, dispute))
  const line = useStore((s) => (dispute.heldOnSettlement ? supplierWeekLine(s, dispute.heldOnSettlement, dispute.supplierId) : null))
  const admins = useStore((s) => s.data.admins)
  const decider = dispute.decision?.by ? (admins ?? []).find((a) => a.id === dispute.decision.by) : null
  // Replace keeps the 2,400 held until the replacement arrives (review S1): the planned day shows as its own row.
  const released = holdReleased(dispute)
  const releaseOn = !released && dispute.decision?.key === 'replace' ? dispute.decision.releaseOn : null
  const rows = [
    dispute.orderId && { key: 'order', label: t('order'), value: order ? <RowLink href={`/supply/orders/${enc(order.id)}`} ltr>{order.id}</RowLink> : <Ltr>{dispute.orderId}</Ltr> },
    { key: 'facility', label: t('facility'), value: facility ? <RowLink href={`/supply/facilities/${enc(facility.id)}`}>{x.pick(dispute.facilityName) || x.short(facility)}</RowLink> : x.pick(dispute.facilityName) },
    { key: 'supplier', label: t('supplier'), value: supplier ? <RowLink href={`/supply/suppliers/${enc(supplier.id)}`}>{x.short(supplier)}</RowLink> : '—' },
    dispute.held != null ? { key: 'held', label: released ? t('released') : t('held'), amount: dispute.held } : { key: 'amount', label: t('amount'), amount: dispute.amount },
    releaseOn && { key: 'releaseOn', label: t('releaseOn'), value: t('releaseOnValue', { day: x.day(releaseOn) }) },
    dispute.heldOnSettlement && {
      key: 'settlement',
      label: t('settlement'),
      value: (
        <span className="inline-flex flex-wrap items-center justify-end gap-2">
          <RowLink href="/supply/commissions" ltr>
            {dispute.heldOnSettlement}
          </RowLink>
          {line && <SupplyStatusBadge kind="supplierSettlements" status={line.status} />}
        </span>
      ),
    },
    dispute.openedBy && { key: 'openedBy', label: t('openedBy'), value: x.pick(dispute.openedBy) },
    { key: 'opened', label: t('opened'), value: x.dayTime(dispute.openedAt ?? dispute.openedOn) },
    dispute.status === 'open' && dispute.deadline && { key: 'deadline', label: t('deadline'), value: x.day(dispute.deadline) },
    dispute.decision && { key: 'decision', label: t('decision'), value: td(dispute.decision.key) },
    decider && { key: 'decidedBy', label: t('decidedBy'), value: x.pick(decider.name) },
    dispute.status === 'closed' && dispute.closedOn && { key: 'closed', label: t('closed'), value: x.day(dispute.closedOn) },
  ].filter(Boolean)
  return <InfoCard data-testid="dispute-details" title={t('title')} rows={rows} className="h-auto" />
}

function Attachments({ dispute }) {
  const t = useTranslations('supply.disputes.attachments')
  const x = useSupplyText()
  const [open, setOpen] = React.useState(null)
  const total = dispute.attachments.reduce((n, a) => n + (a.files?.length ?? 0), 0)
  const items = dispute.attachments.map((a) =>
    a.key === 'photos'
      ? { ...a, icon: 'gallery', title: t('photos', { n: a.files.length }), meta: t('photosMeta', { by: x.pick(a.by), day: x.day(a.takenOn) }) }
      : { ...a, icon: 'document-text', title: t('report'), meta: t('reportMeta', { size: x.num(a.sizeKb ?? 0) }) },
  )
  const current = items.find((a) => a.key === open) ?? null
  return (
    <Card data-testid="dispute-attachments" className={FLOW_CARD}>
      <FlowCardHead title={t('title', { n: total })} />
      <ListRows>
        {items.map((a) => (
          <ListRow
            key={a.key}
            icon={a.icon}
            title={<span className="type-label-sm">{a.title}</span>}
            meta={a.meta}
            trailing={
              <Button variant="outline" size="sm" onClick={() => setOpen(a.key)} aria-label={t('openLabel', { name: a.title })} className="max-lg:h-11">
                {t('open')}
              </Button>
            }
          />
        ))}
      </ListRows>
      <AttachmentDialog attachment={current} open={Boolean(current)} onOpenChange={(o) => !o && setOpen(null)} />
    </Card>
  )
}

function Trail({ dispute }) {
  const t = useTranslations('supply.disputes.trail')
  const x = useSupplyText()
  const steps = useStore((s) => disputeTrail(s, dispute))
  const admins = useStore((s) => s.data.admins)
  const name = (id) => x.pick((admins ?? []).find((a) => a.id === id)?.name)
  const join = (...parts) => parts.filter(Boolean).join(' · ')
  const copy = (s) => {
    switch (s.key) {
      case 'delivered':
        return { title: t('delivered'), desc: x.dayTime(s.at) }
      case 'opened':
        return { title: t('opened'), desc: join(x.dayTime(s.at), x.pick(dispute.openedBy)) }
      case 'photosAsked':
        return { title: t('photosAsked'), desc: join(x.dayTime(s.at), name(s.by)) }
      case 'waiting':
        return { title: t('waiting'), desc: t('waitingDesc', { day: x.day(s.at) }) }
      case 'release':
        return { title: t('release'), desc: t('releaseDesc') }
      case 'releaseOn':
        return { title: t('releaseOn'), desc: x.day(s.at) }
      case 'returnOpened':
      case 'returnCollecting':
      case 'returnRefund':
        return { title: t(s.key), desc: s.at ? x.day(s.at) : null }
      default: {
        const [group, key] = s.key.split('.')
        if (group === 'decided') return { title: t.has(`decided.${key}`) ? t(`decided.${key}`) : t('decided.closed'), desc: join(s.at ? x.day(s.at) : null, s.by ? name(s.by) : null) }
        if (group === 'returnClosed') return { title: t.has(`returnClosed.${key}`) ? t(`returnClosed.${key}`) : t('returnClosed.refund'), desc: s.at ? x.day(s.at) : null }
        return { title: s.key, desc: null }
      }
    }
  }
  return <ActivityTimelineCard data-testid="dispute-trail" title={t('title')} steps={steps.map((s, i) => ({ key: `${s.key}-${i}`, state: s.state, ...copy(s) }))} className="h-auto" />
}

/* ------------------------------------------------------------------ return (RT-) */

function ReturnView({ dispute }) {
  const t = useTranslations('supply.disputes')
  const td = useTranslations('data')
  const x = useSupplyText()
  const order = useStore((s) => orderOf(s, dispute))
  const facility = useStore((s) => facilityOf(s, dispute))
  const supplier = useStore((s) => supplierOf(s, dispute))
  const closed = dispute.status === 'closed'
  const rows = [
    { key: 'order', label: t('details.order'), value: order ? <RowLink href={`/supply/orders/${enc(order.id)}`} ltr>{order.id}</RowLink> : '—' },
    { key: 'facility', label: t('details.facility'), value: facility ? <RowLink href={`/supply/facilities/${enc(facility.id)}`}>{x.pick(dispute.facilityName) || x.short(facility)}</RowLink> : x.pick(dispute.facilityName) },
    { key: 'supplier', label: t('details.supplier'), value: supplier ? <RowLink href={`/supply/suppliers/${enc(supplier.id)}`}>{x.short(supplier)}</RowLink> : '—' },
    { key: 'reason', label: t('return.reason'), value: x.pick(dispute.issue) },
    { key: 'amount', label: t('details.amount'), amount: dispute.amount },
    { key: 'opened', label: t('details.opened'), value: x.day(dispute.openedOn) },
    { key: 'status', label: t('return.status'), value: <SupplyStatusBadge kind="disputes" status={dispute.status} resolution={dispute.resolution} /> },
    closed && dispute.closedOn && { key: 'closed', label: t('details.closed'), value: x.day(dispute.closedOn) },
  ].filter(Boolean)
  return (
    <div data-testid="return-view" className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Alert variant={closed ? 'success' : 'info'} data-testid="return-alert">
          <AlertDescription>{closed ? t('return.closed', { day: x.day(dispute.closedOn), resolution: dispute.resolution ? td(`disputeResolution.${dispute.resolution}`) : '' }) : t('return.collecting')}</AlertDescription>
        </Alert>
        <InfoCard data-testid="return-details" title={t('return.title')} rows={rows} className="h-auto" />
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Trail dispute={dispute} />
      </div>
    </div>
  )
}


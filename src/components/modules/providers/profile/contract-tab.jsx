'use client'

// Contract & commission (A 21:8911 / EN 28:19331): no stats. Main: Current contract (badge «ساري» + Outline sm
// «شوف العقد» → viewer), Current commission (Outline sm «عدّل العمولة», role provider.commission: finance manager +
// super; others see it disabled with the role tooltip) + Info alert, Commission change history («سجل التدقيق» →
// /settings/audit filtered to the provider). Side 360: Contract files, Renewal.
// Edit commission → Confirm (shared SensitiveChange, A 25:11532 → 25:11656) → toast 9.7 → changeCommission(): the
// history gets the scheduled row («مجدول» 9% from 1 Shaaban 1448 = 2027-01-09) while 10% stays current until that
// date by the demo clock; the same write adds AU-20917 (area commissions) and the alert «… غيّرت عمولة مستشفى طيبة».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import { DEMO_TODAY, fromHijri } from '@/lib/dates'
import { changeCommission, COMMISSION_ITEMS, commissionHistory, commissionRate, percent, profileOf } from '@/lib/domain/providers'
import { notify } from '@/components/nabdi/notify'
import { rememberTrigger } from '@/lib/focus-return'
import { auditTargetHref } from '@/lib/domain/audit-log'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChangeHistoryCard, FlowAction, InfoCard, InfoRows, SensitiveChange } from '@/components/portal/compositions/flow'
import { Ltr, useProviderAccess, useProviderText } from '../shared'
import { RowListCard } from './parts'

/** The drawn sample change (A 25:11532): Taiba, Nabdi bookings 10% → 9% from 1 Shaaban 1448 (= 2027-01-09). */
const DRAWN = { providerId: 'PR-0009', item: 'bookings', value: '9', appliesFrom: fromHijri(1448, 8, 1) }
const num = (rate) => String(Math.round(rate * 1000) / 10)

export function ContractTab({ provider }) {
  const [editing, setEditing] = React.useState(false)
  const [viewing, setViewing] = React.useState(false)
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <ContractCard provider={provider} onView={() => setViewing(true)} />
        <CommissionCard
          provider={provider}
          onEdit={() => {
            rememberTrigger('provider-edit-commission') // focus finds the button again if it remounts (WAVE10 m6)
            setEditing(true)
          }}
        />
        <HistoryCard provider={provider} />
      </div>
      <div className="flex min-w-0 flex-col gap-4 max-lg:gap-6">
        <FilesCard provider={provider} />
        <RenewalCard provider={provider} />
      </div>
      <EditCommission provider={provider} open={editing} onOpenChange={setEditing} />
      <ContractViewer provider={provider} open={viewing} onOpenChange={setViewing} />
    </div>
  )
}

function ContractCard({ provider, onView }) {
  const t = useTranslations('providers.profile.contract')
  const x = useProviderText()
  const c = profileOf(provider).contract
  if (!c)
    return (
      <InfoCard title={t('current')}>
        <p className="type-body-sm text-muted-foreground">{t('noContract')}</p>
      </InfoCard>
    )
  const action = (
    <>
      <Badge variant="success">{t('inForce')}</Badge>
      <Button variant="outline" size="sm" onClick={onView} className="max-lg:h-11">
        <Icon name="eye" size={16} />
        {t('view')}
      </Button>
    </>
  )
  const rows = [
    { key: 'no', label: t('no'), value: c.no, ltr: true },
    c.template ? { key: 'template', label: t('template'), value: x.pick(c.template) } : null,
    { key: 'started', label: t('started'), value: x.hijri(c.startedOn) },
    c.endsOn ? { key: 'ends', label: t('ends'), value: c.autoRenew ? t('endsAuto', { date: x.hijri(c.endsOn) }) : x.hijri(c.endsOn) } : null,
    c.signatory ? { key: 'signatory', label: t('signatory'), value: x.pick(c.signatory) } : null,
  ].filter(Boolean)
  return <InfoCard title={t('current')} action={action} rows={rows} data-slot="current-contract" />
}

function CommissionCard({ provider, onEdit }) {
  const t = useTranslations('providers.profile.contract')
  const tp = useTranslations('providers')
  const x = useProviderText()
  const access = useProviderAccess()
  const c = profileOf(provider).commission
  const items = COMMISSION_ITEMS.filter((k) => c.items[k] != null)
  const rows = [
    ...items.map((k) => ({ key: k, label: tp(`items.${k}`), value: <Ltr>{x.pct(commissionRate(provider, k))}</Ltr> })),
    { key: 'gateway', label: tp('items.gateway'), value: <Ltr>{x.pct(c.gatewayFee)}</Ltr> },
  ]
  const edit = (
    <FlowAction
      action={{
        label: tp('actions.editCommission'),
        icon: 'edit-2',
        variant: 'outline',
        size: 'sm',
        onClick: onEdit,
        disabledReason: access.reason('commission') ?? undefined,
        tour: 'provider-edit-commission',
      }}
    />
  )
  return (
    <InfoCard title={t('commission')} action={edit} rows={rows} data-slot="current-commission">
      <Alert variant="info" className="mt-2">
        <AlertDescription>{t('commissionInfo')}</AlertDescription>
      </Alert>
    </InfoCard>
  )
}

function HistoryCard({ provider }) {
  const t = useTranslations('providers.profile.contract')
  const tp = useTranslations('providers')
  const x = useProviderText()
  const rows = commissionHistory(provider).map((h) => {
    const item = tp(`items.${h.item}`)
    const reason = x.pick(h.reason)
    return {
      key: h.id,
      change: h.kind === 'start' ? t('start', { item, rate: percent(h.to) }) : t('change', { item, from: percent(h.from), to: percent(h.to) }),
      note: h.kind === 'start' ? x.pick(h.note) : reason ? t('reasonLine', { reason }) : null,
      by: [x.pick(h.by?.name), x.pick(h.by?.title)].filter(Boolean).join(' · '),
      from: x.hijri(h.appliesFrom),
      badge: h.scheduled ? { label: t('scheduled'), variant: 'info' } : null,
      auditId: h.auditId,
    }
  })
  return (
    <ChangeHistoryCard
      title={t('history')}
      rows={rows}
      auditHref={auditTargetHref(provider.id, 'providers')}
      data-slot="commission-history"
      data-tour="commission-history"
    />
  )
}

function FilesCard({ provider }) {
  const t = useTranslations('providers.profile.contract')
  const x = useProviderText()
  const files = profileOf(provider).contract?.files ?? []
  const rows = files.map((f) => ({ key: f.key, icon: 'document-text', title: x.pick(f.name), desc: x.pick(f.meta), badge: { label: t('verified'), variant: 'success' } }))
  return <RowListCard title={t('files')} rows={rows} empty={t('noContract')} />
}

function RenewalCard({ provider }) {
  const t = useTranslations('providers.profile.contract')
  const x = useProviderText()
  const c = profileOf(provider).contract
  if (!c?.endsOn) return null
  const rows = [
    { key: 'next', label: t('nextRenewal'), value: x.hijri(c.endsOn) },
    { key: 'reminder', label: t('reminder'), value: t('reminderValue', { n: c.reminderDays ?? 60 }) },
  ]
  return <InfoCard title={t('renewal')} rows={rows} />
}

/* ------------------------------------------------------------------ Edit commission → Confirm */

function EditCommission({ provider, open, onOpenChange }) {
  const t = useTranslations('providers.profile.edit')
  const tp = useTranslations('providers')
  const tc = useTranslations('common')
  const x = useProviderText()
  const c = profileOf(provider).commission
  const contract = profileOf(provider).contract
  const items = COMMISSION_ITEMS.filter((k) => c.items[k] != null)
  const main = c.main
  const drawn = provider.id === DRAWN.providerId
  const rateOf = (s) => commissionRate(provider, s.item || main)
  const name = x.name(provider)
  const label = (k) => tp(`items.${k}`)
  const initialDate = drawn ? DRAWN.appliesFrom : ''
  return (
    <SensitiveChange
      open={open}
      onOpenChange={onOpenChange}
      edit={{
        title: t('title'),
        description: contract?.no ? t('description', { name, no: contract.no }) : name,
        // Follows the chosen item and date («… قبل 1 شعبان تبقى على 10%»); no date yet → the general line.
        info: (s) => {
          const item = s.item || main
          return s.appliesFrom
            ? t('info', { item: item === 'bookings' ? t('infoBookings') : label(item), date: x.hijri(s.appliesFrom, { year: false }), rate: percent(rateOf(s)) })
            : tp('profile.contract.commissionInfo')
        },
        scopeCaption: t('scope'),
      }}
      item={{ label: t('item'), value: main, options: items.map((k) => ({ value: k, label: label(k) })) }}
      values={{ currentLabel: t('current'), newLabel: t('new'), current: (s) => num(rateOf(s)), initial: drawn ? DRAWN.value : '', unit: '%', valid: (v) => Number(v) > 0 && Number(v) <= 100 }}
      appliesFrom={initialDate}
      minDate={DEMO_TODAY}
      reason={{ initial: drawn ? t('drawnReason') : '', placeholder: t('reasonPlaceholder') }}
      confirm={{
        title: t('confirmTitle'),
        description: (s) => {
          const item = s.item || main
          return t('confirmBody', {
            item: label(item),
            to: x.locale === 'ar' ? arTo(name) : name,
            from: percent(commissionRate(provider, item)),
            rate: `${s.value}%`,
            date: s.appliesFrom ? x.hijri(s.appliesFrom) : '—',
          })
        },
      }}
      auditHref={auditTargetHref(provider.id, 'providers')}
      onConfirm={(s) => {
        const to = Number(s.value) / 100
        const done = changeCommission({ providerId: provider.id, item: s.item || main, to, appliesFrom: s.appliesFrom, reason: String(s.reason ?? '').trim() })
        if (!done) return notify.error(tc('errors.server'))
        notify.success(t('toast'), { description: t('toastBody', { rate: `${s.value}%`, date: x.hijri(s.appliesFrom) }) })
      }}
    />
  )
}

/* ------------------------------------------------------------------ contract viewer (gap: no viewer drawn) */

function ContractViewer({ provider, open, onOpenChange }) {
  const t = useTranslations('providers.profile.contract')
  const tf = useTranslations('portal.flow.viewer')
  const x = useProviderText()
  const c = profileOf(provider).contract
  if (!c) return null
  const file = c.files?.[0]
  const rows = [
    { key: 'no', label: t('no'), value: c.no, ltr: true },
    c.template ? { key: 'template', label: t('template'), value: x.pick(c.template) } : null,
    { key: 'started', label: t('started'), value: x.hijri(c.startedOn) },
    c.signatory ? { key: 'signatory', label: t('signatory'), value: x.pick(c.signatory) } : null,
  ].filter(Boolean)
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="lg" data-testid="contract-viewer">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{file ? x.pick(file.name) : t('current')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('viewer.description', { name: x.name(provider), no: c.no })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div data-slot="document-preview" className="flex h-75 flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground max-md:h-56">
            <Icon name="document-text" size={40} aria-hidden="true" />
            <span className="type-body-sm">{tf('preview', { page: 1, pages: file?.pages ?? 1 })}</span>
          </div>
          <InfoRows rows={rows} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('viewer.close')}</Button>
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

'use client'

// Cards of the charity request page (WAVE3_MAP §4.2; A 34:9391). DS Card + flow compositions only.
//   CharityCard   34:9745: icon tile `lovely`, name, «‏CHR-0031 · جمعية أهلية صحية · جدة، حي الروضة», status Badge;
//                 Separator; 4 info rows (licence LTR, field, service area, expected cases).
//   SettingsCard  34:9874: two Choice Row switches (charity commission off · hold in Nabdi on) with Separators, then the
//                 «سقف الحالة الواحدة» info row (read-only). Editable while the request is open (part of the approval, no
//                 6b flow); after the decision the same three values as read-only rows (copy of the profile card, §5.2).
//   ApplicantCard «مقدّمة الطلب» · BankCard «الحساب البنكي» (34:10095; bank name as plain text, IBAN LTR).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { FLOW_CARD, FlowCardHead, InfoCard, InfoRow, InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { CHARITY_COMMISSION_RATE } from '@/lib/domain/charity-requests'
import { CharityMeta, CharityStatusBadge } from '@/components/modules/charities/shared'

const pctText = (rate) => `${Math.round((rate ?? CHARITY_COMMISSION_RATE) * 1000) / 10}%`

export function CharityCard({ c }) {
  const t = useTranslations('charities.request.charity')
  const locale = useLocale()
  const r = c.request ?? {}
  const tail = [pick(r.type, locale), pick(r.district, locale)].filter(Boolean).join(' · ') || undefined
  const rows = [
    { key: 'licenceNo', label: t('facts.licenceNo'), value: c.licenceNo, ltr: true },
    ...(r.facts ?? []).map((f) => ({ key: f.key, label: t(`facts.${f.key}`), value: pick(f.value, locale) })),
  ]
  return (
    <Card data-slot="request-charity" className={FLOW_CARD}>
      <div className="flex items-center gap-3">
        <IconTile icon="lovely" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{pick(c.name, locale)}</h2>
          <CharityMeta charity={c} tail={tail} className="type-body-sm text-muted-foreground" />
        </div>
        <span data-slot="request-status">
          <CharityStatusBadge status={c.status} />
        </span>
      </div>
      <Separator />
      <InfoRows rows={rows} />
    </Card>
  )
}

/**
 * settings: { commission, hold, caseLimit }. editable: switches live (open request). onChange(next). denyReason: the
 * role reason when the viewer can't change them (switches disabled, reason under the title).
 */
export function SettingsCard({ settings, editable, onChange, denyReason }) {
  const t = useTranslations('charities.request.settings')
  const id = React.useId()
  const rate = pctText(settings.rate)
  if (!editable) {
    return (
      <InfoCard
        data-slot="request-settings"
        data-mode="readonly"
        data-tour="charity-request-settings"
        title={t('title')}
        rows={[
          { key: 'commission', label: t('rows.commission'), value: settings.commission ? t('rows.commissionOn', { pct: rate }) : t('rows.commissionOff') },
          { key: 'hold', label: t('rows.hold'), value: settings.hold ? t('rows.on') : t('rows.off') },
          { key: 'caseLimit', label: t('caseLimit'), amount: settings.caseLimit },
        ]}
        className="h-auto"
      />
    )
  }
  const locked = Boolean(denyReason)
  return (
    <Card data-slot="request-settings" data-mode="edit" data-tour="charity-request-settings" className={FLOW_CARD}>
      <div className="flex flex-col gap-1">
        <FlowCardHead title={t('title')} />
        {locked && (
          <p data-slot="request-settings-deny" className="type-caption text-muted-foreground">
            {denyReason}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <ChoiceRow
          control="switch"
          id={`${id}-commission`}
          data-setting="commission"
          label={t('commission')}
          description={settings.commission ? t('commissionOn', { pct: rate }) : t('commissionOff')}
          checked={Boolean(settings.commission)}
          onCheckedChange={(v) => onChange({ ...settings, commission: Boolean(v) })}
          disabled={locked}
        />
        <Separator />
        <ChoiceRow
          control="switch"
          id={`${id}-hold`}
          data-setting="hold"
          label={t('hold')}
          description={settings.hold ? t('holdOn') : t('holdOff')}
          checked={settings.hold}
          onCheckedChange={(v) => onChange({ ...settings, hold: Boolean(v) })}
          disabled={locked}
        />
        <Separator />
        <InfoRow label={t('caseLimit')} amount={settings.caseLimit} className="py-0" />
      </div>
    </Card>
  )
}

export function ApplicantCard({ applicant }) {
  const t = useTranslations('charities.request.applicant')
  const locale = useLocale()
  if (!applicant) return null
  return (
    <InfoCard
      data-slot="request-applicant"
      title={t('title')}
      rows={[
        { key: 'name', label: t('name'), value: pick(applicant.name, locale) },
        { key: 'role', label: t('role'), value: pick(applicant.role, locale) },
        { key: 'mobile', label: t('mobile'), value: applicant.mobile, ltr: true },
        { key: 'email', label: t('email'), value: applicant.email, ltr: true },
      ]}
      className="h-auto"
    />
  )
}

export function BankCard({ bank }) {
  const t = useTranslations('charities.request.bank')
  const locale = useLocale()
  if (!bank) return null
  return (
    <InfoCard
      data-slot="request-bank"
      title={t('title')}
      rows={[
        { key: 'name', label: t('name'), value: pick(bank.name, locale) },
        { key: 'iban', label: t('iban'), value: bank.iban, ltr: true },
        { key: 'holder', label: t('holder'), value: pick(bank.holder, locale) },
      ]}
      className="h-auto"
    />
  )
}

'use client'

// Cards of the provider request page (WAVE2_MAP §4.5–§4.7, §5.3–§5.5). DS Card + flow compositions only.
//   ProviderCard   19:13087 / 20:7324: icon tile, name, «‏PR-0142 · مجمع طبي · الرياض، حي الملقا», status Badge;
//                  Separator; 3 info rows; chips label + Secondary Soft badges.
//   ContractCard   20:8022: «العقد» + head Badge + Outline sm «شوف العقد»; 7 info rows.
//   SignatureCard  20:8708: doc-row pattern (signed contract, stamped copy).
//   ApplicantCard  19:13299 · CommissionCard 19:13315 / 20:7541 (info rows, card titles as drawn).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Icon } from '@/components/icons'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowCardHead, InfoCard, InfoRows, SeparatedList } from '@/components/portal/compositions/flow/info-rows'
import { DocumentCheckRow } from '@/components/portal/compositions/flow/document-check'
import { GATEWAY_FEE, TEMPLATES, templateFor } from '@/lib/domain/provider-requests'
import { STATUS_TONE, typeIcon } from '@/lib/domain/providers'
import { pctText, whenText } from './request-copy'

/** Status badge variant: the list's tones (lib/domain/providers.js, WAVE2_MAP §3.3) + «جاهز للتفعيل» (20:8622, Success). */
export const STATUS_BADGE = { ...STATUS_TONE, readyToActivate: 'success' }

const Ltr = ({ children }) => <bdi dir="ltr">{children}</bdi>

export function ProviderCard({ p }) {
  const t = useTranslations('providers.request')
  const td = useTranslations('data')
  const locale = useLocale()
  const rows = (p.facts ?? []).map((f) => ({ key: f.key, label: t(`provider.facts.${f.key}`), value: pick(f.value, locale) }))
  return (
    <Card data-slot="request-provider" className={FLOW_CARD}>
      <div className="flex items-center gap-3">
        <IconTile icon={typeIcon(p)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{pick(p.name, locale)}</h2>
          <p className="type-body-sm text-muted-foreground">
            <Ltr>{p.id}</Ltr> · {td(`providerType.${p.type}`)} · {pick(p.area, locale) || td(`city.${p.city}`)}
          </p>
        </div>
        <Badge variant={STATUS_BADGE[p.status] ?? 'secondary'} data-slot="request-status">
          {t(`badge.${p.status}`)}
        </Badge>
      </div>
      <Separator />
      <InfoRows rows={rows} />
      {p.chips?.items?.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="type-label-sm text-muted-foreground">{t(`provider.chips.${p.chips.key}`)}</span>
          <ul className="flex flex-wrap gap-2">
            {p.chips.items.map((c, i) => (
              <li key={i}>
                <Badge variant="secondary">{pick(c, locale)}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

export function ApplicantCard({ applicant }) {
  const t = useTranslations('providers.request.applicant')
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

/** Before the documents are complete the card says «العمولة المقترحة» (19:13315), after it «العمولة» (20:7541). */
export function CommissionCard({ p, suggested }) {
  const t = useTranslations('providers.request')
  const key = templateFor(p)
  const rate = p.contract?.commission ?? p.commission ?? TEMPLATES[key].rate
  return (
    <InfoCard
      data-slot="request-commission"
      title={t(suggested ? 'commission.titleSuggested' : 'commission.title')}
      rows={[
        { key: 'template', label: t('commission.template'), value: t(`templates.${key}`) },
        { key: 'rate', label: t(`commission.items.${TEMPLATES[key].item}`), value: pctText(rate), ltr: true },
        { key: 'gateway', label: t('commission.gateway'), value: pctText(GATEWAY_FEE), ltr: true },
        { key: 'settlement', label: t('commission.settlement'), value: t('commission.settlementValue') },
      ]}
      className="h-auto"
    />
  )
}

const CONTRACT_BADGE = { awaitingSignature: 'warning', awaitingStamp: 'info', signed: 'success', active: 'success' }

export function signingKey(c) {
  return c.nafath && c.stamped ? 'both' : c.nafath ? 'nafath' : 'stamped'
}

export function ContractCard({ p, onView }) {
  const t = useTranslations('providers.request')
  const locale = useLocale()
  const c = p.contract
  if (!c) return null
  const tpl = TEMPLATES[c.template] ?? TEMPLATES[templateFor(p)]
  return (
    <InfoCard
      data-slot="request-contract"
      title={t('contract.title')}
      action={
        <>
          <Badge variant={CONTRACT_BADGE[c.status] ?? 'secondary'}>{t(`contract.badge.${c.status}`)}</Badge>
          <Button variant="outline" size="sm" onClick={onView}>
            <Icon name="eye" size={16} />
            {t('contract.view')}
          </Button>
        </>
      }
      rows={[
        { key: 'no', label: t('contract.no'), value: c.no, ltr: true },
        { key: 'template', label: t('contract.template'), value: t(`templates.${c.template}`) },
        { key: 'rate', label: t(`commission.items.${tpl.item}`), value: pctText(c.commission), ltr: true },
        { key: 'starts', label: t('contract.starts'), value: c.startsOn ? formatHijri(c.startsOn, locale) : t(`contract.startsValue.${c.starts}`) },
        { key: 'term', label: t('contract.term'), value: t(`contract.termValue.${c.term}`) },
        { key: 'signatory', label: t('contract.signatory'), value: pick(c.signatory, locale) },
        { key: 'signing', label: t('contract.signing'), value: t(`contract.signingValue.${signingKey(c)}`) },
      ]}
      className="h-auto"
    />
  )
}

/** Shown once the contract is signed (20:8708). onView(kind) opens the read-only viewer; onRequest: the stamp reminder. */
export function SignatureCard({ p, onView, onRequest, requestDeny }) {
  const t = useTranslations('providers.request.signature')
  const locale = useLocale()
  const c = p.contract
  if (!c?.signedAt) return null
  const rows = []
  if (c.nafath) {
    rows.push({
      key: 'signed',
      status: 'verified',
      name: t('signed'),
      meta: t('signedMeta', { name: pick(c.signatory, locale), when: whenText(c.signedAt, locale) }),
      onView: () => onView('signed'),
    })
  }
  if (c.stamped) {
    rows.push(
      c.stampedAt || c.status === 'signed' || c.status === 'active'
        ? { key: 'stamped', status: 'verified', name: t('stamped'), meta: t('stampedMeta'), onView: () => onView('stamped') }
        : {
            key: 'stamped',
            status: 'missing',
            name: t('stamped'),
            meta: t('stampedMissing'),
            action: onRequest ? { label: null, onClick: onRequest, disabledReason: requestDeny } : null,
          },
    )
  }
  return (
    <Card data-slot="request-signature" className={`${FLOW_CARD} gap-2`}>
      <FlowCardHead title={t('title')} />
      <div className="flex flex-col">
        <SeparatedList>
          {rows.map((r) => (
            <SignatureRow key={r.key} row={r} />
          ))}
        </SeparatedList>
      </div>
    </Card>
  )
}

function SignatureRow({ row }) {
  const t = useTranslations('portal.flow.docs')
  const action = row.action ? { ...row.action, label: t('request'), icon: 'sms' } : row.action
  return <DocumentCheckRow {...row} action={action} />
}

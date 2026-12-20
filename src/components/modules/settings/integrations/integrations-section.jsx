'use client'

// Settings › Integrations `/settings/integrations` (AR A 47:6480 · EN 53:13690; Renew key 51:10145 / 53:20724; toasts
// Key 51:10596, Test 51:10618; WAVE9_MAP §2.6, §9.8, §10, §12.6, §15, lead decisions 4 + 10). No page actions.
// Alert Info «المفاتيح محفوظة ومشفّرة…». 3 rows × 2 cards (equal height), reading order MyFatoorah · Tamara / Wafeq ·
// OTO / WhatsApp · Unifonic (Figma names). Card: name + Badge (Success «متصل» / Warning «المفتاح ينتهي قريب») · Info rows
// · foot Outline sm buttons at the reading start: «جدّد المفتاح» `key` (cards with a key end date) then «اختبر الاتصال»
// `refresh`. Test → toast «الاتصال شغّال · MyFatoorah · رد خلال ثانية» (no audit). Renew → Dialog → «اختبر واحفظ» →
// write + audit integration.key → toast «تجدّد المفتاح · تمارا · الاتصال شغّال» (AL-114 resolves). Both super only
// (others: disabled with «المشرف العام بس يغيّر المفاتيح»). `?renew=<key>` (My alerts «جدّد المفتاح») opens the dialog.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/i18n/navigation'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import {
  INTEGRATION_ORDER,
  integrationBadge,
  integrationShortName,
  keyDaysLeft,
  keyExpiringSoon,
  orderedIntegrations,
  otoInfo,
  testConnection,
  whatsappTemplateCounts,
} from '@/lib/domain/settings-platform'
import { notify } from '@/components/nabdi/notify'
import { ActionGroup, FlowCardHead, InfoRows } from '@/components/portal/compositions/flow'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { SettingsFrame } from '@/components/modules/settings/team'
import { useSettingsAccess, useSettingsText } from '../audit'
import { RenewKeyDialog } from './renew-key-dialog'

const selList = (s) => orderedIntegrations(s)
const selExtras = (s) => ({ templates: whatsappTemplateCounts(s), oto: otoInfo(s) })

/** «قبل 40 دقيقة» (under an hour) · «اليوم 9:41 ص» · «الأحد 4 رجب». */
function useAgo() {
  const t = useTranslations('settings.platform.integrations')
  const x = useSettingsText()
  return (iso) => {
    if (!iso) return '—'
    const min = Math.round((new Date(DEMO_NOW).getTime() - new Date(iso).getTime()) / 60000)
    if (min >= 0 && min < 60) return t('ago', { n: min })
    if (min >= 60 && min < 6 * 60) return t('agoHours', { n: Math.floor(min / 60) })
    if (String(iso).slice(0, 10) === DEMO_TODAY) return t('today', { time: x.clock(iso) })
    return t('day', { weekday: x.weekday(iso), day: x.day(iso) })
  }
}

/** Key line: «ينتهي بعد 12 يوم» while soon, else «ينتهي 20 رجب 1449», else «ينتهي بـ 3f9a». */
export function useKeyLine() {
  const t = useTranslations('settings.platform.integrations')
  const x = useSettingsText()
  return (i) => {
    if (!i?.keyExpiresOn) return t('keyEnds', { last4: i?.keyLast4 ?? '••••' })
    return keyExpiringSoon(i) ? t('keyDays', { n: keyDaysLeft(i) }) : t('keyUntil', { date: x.hijri(i.keyExpiresOn) })
  }
}

function rowsFor(i, { t, x, ago, keyLine, extras }) {
  const r = (key, label, value, ltr) => ({ key, label: t(`rows.${label}`), value, ltr })
  switch (i.key) {
    case 'myfatoorah':
      return [r('methods', 'methods', x.pick(i.methods)), r('merchant', 'merchant', i.merchant, true), r('last', 'lastPayment', ago(i.lastEventAt))]
    case 'tamara':
      return [r('service', 'service', x.pick(i.service)), r('key', 'key', keyLine(i)), r('last', 'lastPayment', ago(i.lastEventAt))]
    case 'wafeq':
      return [
        r('posts', 'posts', x.pick(i.posts)),
        r('company', 'company', x.pick(i.company)),
        r('last', 'lastPosting', i.lastEntry ? t('dayWith', { weekday: x.weekday(i.lastEventAt), day: x.day(i.lastEventAt), entry: i.lastEntry }) : ago(i.lastEventAt)),
      ]
    case 'oto':
      return [
        r('carriers', 'carriers', extras.oto.carriers != null ? t('carriers', { n: x.num(extras.oto.carriers) }) : '—'),
        r('waybill', 'waybill', extras.oto.autoWaybill ? t('autoWaybill') : t('manualWaybill')),
        r('last', 'lastSync', ago(i.lastEventAt)),
      ]
    case 'whatsapp':
      return [r('number', 'number', i.number, true), r('templates', 'templates', t('templates', { approved: x.num(extras.templates.approved), review: x.num(extras.templates.review) })), r('last', 'lastMessage', ago(i.lastEventAt))]
    case 'unifonic':
      return [r('sender', 'sender', i.sender, true), r('balance', 'balance', t('balance', { n: x.num(i.balanceMessages) })), r('last', 'lastMessage', ago(i.lastEventAt))]
    default:
      return [r('last', 'lastMessage', ago(i.lastEventAt))]
  }
}

export function IntegrationsSection({ section = 'integrations', sections = [] } = {}) {
  const t = useTranslations('settings.platform.integrations')
  const hydrated = useHydrated()
  const list = useStore(selList, shallowEqual)
  // The key stays set while the dialog closes (its content doesn't vanish mid-animation).
  const [renewing, setRenewing] = React.useState({ key: null, open: false })
  const openRenew = React.useCallback((key) => setRenewing({ key, open: true }), [])


  return (
    <SettingsFrame section={section} sections={sections} actions={null}>
      <Alert variant="info" data-slot="integrations-alert">
        <AlertDescription>{t('alert')}</AlertDescription>
      </Alert>
      {!hydrated ? (
        <LoadingCard />
      ) : (
        <ul className="grid auto-rows-fr gap-6 max-lg:gap-4 md:grid-cols-2" data-slot="integrations-grid">
          {list.map((i) => (
            <li key={i.key} className="min-w-0">
              <IntegrationCard i={i} onRenew={() => setRenewing({ key: i.key, open: true })} />
            </li>
          ))}
        </ul>
      )}
      {hydrated && (
        <React.Suspense fallback={null}>
          <RenewFromQuery onOpen={openRenew} />
        </React.Suspense>
      )}
      <RenewKeyDialog integrationKey={renewing.key} open={renewing.open} onOpenChange={(o) => !o && setRenewing((r) => ({ ...r, open: false }))} />
    </SettingsFrame>
  )
}

/** My alerts «جدّد المفتاح» → `/settings/integrations?renew=tamara`: opens the dialog once, then drops the query. */
function RenewFromQuery({ onOpen }) {
  const router = useRouter()
  const key = useSearchParams().get('renew')
  React.useEffect(() => {
    if (!key || !INTEGRATION_ORDER.includes(key)) return
    onOpen(key)
    router.replace('/settings/integrations')
  }, [key, onOpen, router])
  return null
}

function IntegrationCard({ i, onRenew }) {
  const t = useTranslations('settings.platform.integrations')
  const x = useSettingsText()
  const access = useSettingsAccess()
  const ago = useAgo()
  const keyLine = useKeyLine()
  const extras = useStore(selExtras, (a, b) => shallowEqual(a.templates, b.templates) && shallowEqual(a.oto, b.oto))
  const badge = integrationBadge(i)
  const rows = rowsFor(i, { t, x, ago, keyLine, extras })
  const test = () => {
    const res = testConnection({ key: i.key })
    if (!res) return notify.error(t('testError'))
    notify.success(t('testToast'), { description: t('testToastBody', { name: x.pick(res.name) }) })
  }
  const name = x.pick(integrationShortName(i))
  // English order [test, renew]: Arabic reverses it, so «جدّد المفتاح» sits rightmost (A 47:6480), EN Test first.
  const actions = [
    { key: 'test', label: t('test'), icon: 'refresh', variant: 'outline', size: 'sm', onClick: test, disabledReason: access.reason('integration.test'), tour: `test-${i.key}` },
    i.keyExpiresOn && { key: 'renew', label: t('renew'), icon: 'key', variant: 'outline', size: 'sm', onClick: onRenew, disabledReason: access.reason('integration.key'), tour: `renew-${i.key}` },
  ]
  return (
    <Card data-slot="integration-card" data-integration={i.key} data-status={badge.variant} className="h-full gap-2 shadow-none" aria-label={name}>
      <FlowCardHead title={x.pick(i.name)} action={<Badge variant={badge.variant}>{x.pick(badge.label)}</Badge>} />
      <InfoRows rows={rows} className="flex-1" />
      <ActionGroup actions={actions} align="start" className="pt-2" />
    </Card>
  )
}

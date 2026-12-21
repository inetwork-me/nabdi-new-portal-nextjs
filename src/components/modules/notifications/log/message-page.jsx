'use client'

// Message `/notifications/messages/[id]` (failed MS-7731902: AR C 1008:2477 · EN 1015:13981; WAVE7_MAP §6, §14.11–14.13,
// §15, §17.11). Crumbs «الرئيسية › الإشعارات (→ Send log) › MS-7731902»; no record header (the id is the last crumb).
// Actions: Primary «أعد الإرسال» refresh (own channel; 131026 → straight to SMS) · Outline «أرسل بقناة ثانية» sms (failed
// messages only; dialog). Role message.resend (super · marketing · support); test sends have no actions.
// Main 736: Alert Destructive (failed) · «الرسالة» rows (template · channel · provider · booking · error code) · «النص
// اللي انرسل» chat bubble. Side 360: «اللي صار» timeline (last step current, as drawn) · «المستلم» rows. One column
// below 1024. Unknown id → Not found.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { CHANNEL_BY, messageById, messageTimeline, resendMessage, templateById } from '@/lib/domain/notifications'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { ChatPreview } from '@/components/portal/compositions/growth/parts'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useNotifyAccess, useNotifyText, useSettled } from '../shared'
import { OtherChannelDialog, useResentToast } from './other-channel-dialog'

const LOG = '/notifications?tab=log'

export function MessagePage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.notifications')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('message', pathname) ?? []
  const message = useStore((s) => (id ? messageById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: LOG }, { label: message?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!message) body = <RecordNotFound id={id} back={LOG} />
  else body = <MessageView message={message} />

  return (
    <div data-slot="message-page" data-message={message?.id} data-status={message?.status} className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

/** «ما وصلت بالواتساب: الرقم ما عنده واتساب.» / "…: the number has no WhatsApp." */
function reasonInline(reason, locale) {
  if (locale === 'ar') return reason
  const s = reason ? reason.charAt(0).toLowerCase() + reason.slice(1) : ''
  return /^number\b/.test(s) ? `the ${s}` : s
}

function MessageView({ message: m }) {
  const t = useTranslations('notifications.detail.message')
  const tn = useTranslations('notifications.actions')
  const x = useNotifyText()
  const access = useNotifyAccess()
  const done = useResentToast()
  const [other, setOther] = React.useState(false)
  const tpl = useStore((s) => (m.templateId ? templateById(s, m.templateId) : null))
  const user = useStore((s) => (m.userId ? ((s.data.users ?? []).find((u) => u.id === m.userId) ?? null) : null))
  const lastDelivered = useStore((s) =>
    (s.data.messages ?? [])
      .filter((o) => o.contact && o.contact === m.contact && ['delivered', 'read'].includes(o.status))
      .map((o) => o.at)
      .sort()
      .at(-1),
  )
  const failed = m.status === 'failed'
  const by = (c) => x.pick(CHANNEL_BY[c])

  const reason = access.reason('message.resend') ?? undefined
  const actions = m.test
    ? null
    : {
        ...(failed ? { secondary: { label: tn('otherChannel'), icon: 'sms', onClick: () => setOther(true), disabledReason: reason } } : {}),
        primary: { label: tn('resend'), icon: 'refresh', compactIcon: 'refresh', onClick: () => done(resendMessage({ messageId: m.id })), disabledReason: reason },
      }

  const failReason = x.pick(m.failReason)
  const alert = failed
    ? t(m.fallbackId ? 'alertFallback' : 'alertFailed', { channel: by(m.channel), reason: reasonInline(failReason, x.locale) })
    : null

  const rows = [
    tpl && {
      key: 'template',
      label: t('template'),
      value: (
        <>
          <Ltr>{tpl.id}</Ltr> · {x.pick(tpl.name)}
        </>
      ),
    },
    { key: 'channel', label: t('channel'), value: x.channel(m.channel) },
    m.providerName && { key: 'provider', label: t('provider'), value: x.pick(m.providerName) },
    m.bookingId && {
      key: 'booking',
      label: t('booking'),
      value: (
        <Link href={`/bookings/${encodeURIComponent(m.bookingId)}`} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
          <Ltr>{m.bookingId}</Ltr>
        </Link>
      ),
    },
    m.resendOf && {
      key: 'resendOf',
      label: t('resendOf'),
      value: (
        <Link href={`/notifications/messages/${encodeURIComponent(m.resendOf)}`} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
          <Ltr>{m.resendOf}</Ltr>
        </Link>
      ),
    },
    m.errorCode && {
      key: 'errorCode',
      label: t('errorCode'),
      value: (
        <>
          <Ltr>{m.errorCode}</Ltr> · {failReason}
        </>
      ),
    },
  ].filter(Boolean)

  const timeline = messageTimeline(m)
  const steps = timeline.map((s, i) => {
    const channel = s.channel ?? (s.key === 'fallback' ? 'sms' : m.channel)
    const title = t(`steps.${s.key}`, { channel: by(channel), name: x.channel(channel) })
    const extra = s.code ?? s.messageId ?? null
    return {
      key: `${s.key}-${i}`,
      title,
      desc: (
        <>
          {x.when(s.at)}
          {extra && (
            <>
              {' · '}
              <Ltr>{extra}</Ltr>
            </>
          )}
        </>
      ),
      state: i === timeline.length - 1 ? 'current' : 'done',
    }
  })

  const isEmail = m.channel === 'email'
  const recipient = [
    { key: 'name', label: t('name'), value: x.pick(m.recipient) },
    m.contact && { key: 'contact', label: isEmail ? t('emailContact') : t('mobile'), value: <Ltr>{m.contact}</Ltr> },
    (m.appLanguage || user) && { key: 'language', label: t('appLanguage'), value: t(`languages.${m.appLanguage ?? 'ar'}`) },
    lastDelivered && { key: 'last', label: t('lastDelivered'), value: x.when(lastDelivered) },
  ].filter(Boolean)

  const text = m.text ? x.pick(m.text) : null

  return (
    <>
      {actions && <ActionsRow actions={actions} />}
      <div className="grid min-w-0 items-start gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {alert && (
            <Alert variant="destructive" data-slot="message-alert">
              <AlertDescription>{alert}</AlertDescription>
            </Alert>
          )}
          <InfoCard title={t('card')} rows={rows} className="shadow-none" />
          {text && (
            <InfoCard title={t('text')} className="shadow-none">
              <ChatPreview text={<span dir="auto">{text}</span>} />
            </InfoCard>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          <ActivityTimelineCard title={t('timeline')} steps={steps} className="shadow-none" />
          <InfoCard title={t('recipient')} rows={recipient} className="shadow-none" />
        </div>
      </div>
      {failed && <OtherChannelDialog message={m} open={other} onOpenChange={setOther} />}
    </>
  )
}

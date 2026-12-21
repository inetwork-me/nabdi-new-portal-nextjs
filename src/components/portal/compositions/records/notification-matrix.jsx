'use client'

// Notification matrix (WAVE0_MAP §16, DS gap 7; Notifications › Matrix C 1007:55 AR / 1015:9449 EN).
// Card (radius xl, p 24) with a custom grid: head row `muted` (radius md, py 14 px 16) Event (438) · Recipient (160) ·
// App · SMS · WhatsApp · Email (110 each, centred), Label sm muted. 8 rows h78 with Separators: event name
// Label 16 over sub Caption muted; recipient Body sm; a centred DS Checkbox 16 per channel.
// Rule (brief §6g): a patient row can't lose both SMS and WhatsApp. When only one of them is on, that checkbox is
// locked (aria-disabled, can't be unticked) with a tooltip explaining why. Saving goes through the sensitive-change
// confirm (C 1011:4004): the page owns that.
// Below 1024 the grid scrolls sideways.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { lockedTextChannel } from '../ops/channels'

const pick = (v, locale) => (v && typeof v === 'object' && !React.isValidElement(v) ? v[locale] : v)
export const NOTIFY_CHANNELS = ['app', 'sms', 'whatsapp', 'email']

const RECIPIENT = {
  patient: { ar: 'المريض', en: 'Patient' },
  provider: { ar: 'المزود', en: 'Provider' },
  // Figma 1007:55 writes «المزوّد» for the supplier row (Supply order). Kept word for word; likely meant «المورّد».
  supplier: { ar: 'المزوّد', en: 'Supplier' },
}

/** The 8 Figma events (C 1007:55 / 1015:9449) with their drawn channel ticks. */
export const NOTIFICATION_EVENTS = [
  { key: 'bookingConfirmed', recipient: 'patient', name: { ar: 'تأكيد الحجز', en: 'Booking confirmed' }, sub: { ar: 'بعد الدفع مباشرة', en: 'Right after payment' }, channels: { app: true, sms: true, whatsapp: true, email: false } },
  { key: 'reminder', recipient: 'patient', name: { ar: 'تذكير قبل الموعد', en: 'Appointment reminder' }, sub: { ar: 'قبل الموعد بيوم وبساعتين', en: 'A day and 2 hours before' }, channels: { app: true, sms: false, whatsapp: true, email: false } },
  { key: 'providerCancelled', recipient: 'patient', name: { ar: 'المزود ألغى الموعد', en: 'Provider cancelled' }, sub: { ar: 'مع رابط حجز موعد ثاني', en: 'With a rebooking link' }, channels: { app: true, sms: true, whatsapp: true, email: true } },
  { key: 'orderOnTheWay', recipient: 'patient', name: { ar: 'الطلب في الطريق', en: 'Order on the way' }, sub: { ar: 'مع رابط التتبع من OTO', en: 'With the OTO tracking link' }, channels: { app: true, sms: true, whatsapp: false, email: false } },
  { key: 'refundApproved', recipient: 'patient', name: { ar: 'اعتمدنا الاسترداد', en: 'Refund approved' }, sub: { ar: 'المبلغ والمدة', en: 'Amount and timing' }, channels: { app: true, sms: true, whatsapp: false, email: true } },
  { key: 'newBooking', recipient: 'provider', name: { ar: 'حجز جديد', en: 'New booking' }, sub: { ar: 'لفرع المزود', en: 'To the provider branch' }, channels: { app: true, sms: false, whatsapp: false, email: true } },
  { key: 'settlementTransferred', recipient: 'provider', name: { ar: 'تحويل التسوية', en: 'Settlement transferred' }, sub: { ar: 'مع كشف الحساب', en: 'With the statement' }, channels: { app: false, sms: true, whatsapp: false, email: true } },
  { key: 'newSupplyOrder', recipient: 'supplier', name: { ar: 'طلب توريد جديد', en: 'New Supply order' }, sub: { ar: 'من منشأة', en: 'From a facility' }, channels: { app: true, sms: false, whatsapp: true, email: true } },
]

const GRID = 'grid grid-cols-[minmax(240px,438fr)_160px_repeat(4,110px)] items-center'

/**
 * events: [{ key, recipient: 'patient'|'provider'|'supplier', recipientLabel?, name, sub, note?, channels }] (default: Figma).
 * note: an optional Warning caption under the sub (e.g. «بالنصية لين يعتمد واتساب القالب», WAVE7 review S5).
 * value / onChange: { [eventKey]: { app, sms, whatsapp, email } } overrides (controlled). readOnly: plain ticks.
 */
export function NotificationMatrix({ events = NOTIFICATION_EVENTS, value, onChange, readOnly = false, className, 'data-tour': tour }) {
  const t = useTranslations('portal.ops.notifications')
  const locale = useLocale()
  const [inner, setInner] = React.useState({})
  const state = value ?? inner
  const rowOf = (e) => ({ ...e.channels, ...state[e.key] })
  const set = (e, ch, on) => {
    const next = { ...state, [e.key]: { ...rowOf(e), [ch]: on } }
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  return (
    <Card data-slot="notification-matrix" data-tour={tour} className={cn('relative gap-0 overflow-x-auto md:p-6', className)}>
      <div role="table" aria-label={t('event')} className="min-w-max">
        <div role="row" className={cn(GRID, 'rounded-md bg-muted px-4 py-3.5 type-label-sm text-muted-foreground')}>
          <span role="columnheader">{t('event')}</span>
          <span role="columnheader">{t('recipient')}</span>
          {NOTIFY_CHANNELS.map((c) => (
            <span key={c} role="columnheader" className="text-center">
              {t(c)}
            </span>
          ))}
        </div>
        {events.map((e) => {
          const row = rowOf(e)
          const locked = e.recipient === 'patient' ? lockedTextChannel(row) : null
          const name = pick(e.name, locale)
          return (
            <div key={e.key} role="row" className={cn(GRID, 'min-h-[78px] border-t border-border px-4')}>
              <span role="rowheader" className="flex min-w-0 flex-col py-3 pe-4">
                <span className="type-label text-foreground">{name}</span>
                {e.sub && <span className="type-caption text-muted-foreground">{pick(e.sub, locale)}</span>}
                {e.note && (
                  <span data-slot="matrix-row-note" className="type-caption text-warning-soft-foreground">
                    {pick(e.note, locale)}
                  </span>
                )}
              </span>
              <span role="cell" className="type-body-sm text-foreground">
                {pick(e.recipientLabel ?? RECIPIENT[e.recipient], locale)}
              </span>
              {NOTIFY_CHANNELS.map((c) => {
                const isLocked = c === locked
                const box = (
                  <Checkbox
                    checked={!!row[c]}
                    disabled={readOnly}
                    aria-disabled={isLocked || undefined}
                    aria-label={`${t('cell', { event: name, channel: t(c) })}${isLocked ? `. ${t('keepOne')}` : ''}`}
                    onCheckedChange={(v) => {
                      if (isLocked && v !== true) return
                      set(e, c, v === true)
                    }}
                    className={cn(isLocked && 'cursor-not-allowed opacity-50')}
                  />
                )
                return (
                  <span key={c} role="cell" className="flex justify-center">
                    {isLocked && !readOnly ? <SimpleTooltip label={t('keepOne')}>
                        {/* Tooltip on a wrapper: TooltipTrigger asChild would overwrite the checkbox's data-state. */}
                        <span className="inline-flex">{box}</span>
                      </SimpleTooltip> : box}
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

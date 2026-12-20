'use client'

// The settlement exceptions as RunItemsCard items (B 1017:55 §2.4), one helper for the Weekly tab and the run page's
// step 1 so both read the same: the drawn short names («مركز توازن للعلاج الطبيعي», «مختبرات دقة» / "Diqqa Labs"), the
// live amounts from exceptionsOf() and the disputed ticket's state. A carried balance reads «الرصيد بالسالب 240 ر.س» in
// Arabic (the word already says negative) and "balance SAR −240" in English.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useFinanceAccess } from './access'
import { Ltr, useFinanceText } from './text'

const EXCEPTION_ICON = { ibanUnconfirmed: 'warning-2', disputedDeduction: 'danger', carriedOver: 'info-circle' }

/** exceptions = exceptionsOf(state, st); onMessage(exception) opens Message provider (10.6). → RunItemsCard items. */
export function useExceptionItems(exceptions, onMessage) {
  const t = useTranslations('finance.tabs.weekly.exceptions')
  const tf = useTranslations('finance.actions')
  const x = useFinanceText()
  const access = useFinanceAccess()
  return (exceptions ?? []).map((e) => {
    const name = t.has(`names.${e.providerId}`) ? t(`names.${e.providerId}`) : x.pick(e.name) || e.providerId
    const amount = x.money(e.amount)
    const titleAmount = e.kind === 'carriedOver' && x.locale === 'ar' ? x.money(Math.abs(e.amount ?? 0)) : amount
    const meta =
      e.kind === 'disputedDeduction'
        ? t.rich('disputedDeduction.meta', { booking: e.bookingId ?? '', ticket: e.ticketOpen ? 'open' : 'closed', ltr: (c) => <Ltr>{c}</Ltr> })
        : t(`${e.kind}.meta`, { amount })
    const action =
      e.kind === 'ibanUnconfirmed'
        ? { label: tf('messageProvider'), icon: 'message-text', onClick: () => onMessage?.(e), disabledReason: access.reason('settlement.message') ?? undefined, tour: 'finance-message-provider' }
        : e.kind === 'disputedDeduction' && e.ticketId
          ? { label: tf('openTicket'), icon: 'message-question', href: `/bookings/tickets/${encodeURIComponent(e.ticketId)}` }
          : null
    return { key: `${e.kind}-${e.providerId}`, icon: EXCEPTION_ICON[e.kind] ?? 'info-circle', title: t(`${e.kind}.title`, { name, amount: titleAmount }), meta, action }
  })
}

'use client'

// Complaints tab (A 32:7736, card 32:7951; WAVE3_MAP §2.6): the user's tickets from the store (data.tickets by userId),
// open first. Each row: icon tile `message-question`, «طلب صيدلية وصل ناقص · ‏NB-T-2304», «فتحتها 6 رجب · عند الدعم ·
// باقي 5 ساعات على الرد» (hours from the ticket's dueAt vs the demo clock) or «22 جمادى الآخرة · انحلّت بتعويض 200
// نقطة» (resolution on the ticket), Badge مفتوحة Warning / مغلقة Success. Info Alert outside the card.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { shallowEqual, useStore } from '@/lib/store/use-store'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { hoursLeft, userTickets } from '@/lib/domain/users'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Ltr, useUserText } from '../shared'
import { RowListCard } from './parts'

const TONE = { open: 'warning', escalated: 'warning', resolved: 'success' }

export function ComplaintsTab({ user }) {
  const t = useTranslations('users.profile.complaints')
  const ts = useTranslations('users.profile.stats')
  const x = useUserText()
  const tickets = useStore((s) => userTickets(s, user.id), shallowEqual)
  const admins = useStore((s) => s.data.admins ?? [])
  const team = (adminId) => {
    const role = admins.find((a) => a.id === adminId)?.role
    const label = ROLE_LABELS[role]
    if (!label) return null
    return x.locale === 'en' ? label.en.toLowerCase() : label.ar
  }
  const sex = x.sex(user)
  const rows = tickets.map((tk) => {
    const resolved = tk.status === 'resolved'
    let desc
    if (resolved) {
      desc = [x.hijri(tk.resolvedAt?.slice(0, 10) ?? tk.createdAt?.slice(0, 10), { year: false }), x.pick(tk.resolution) || t('resolvedNoNote')].join(' · ')
    } else {
      const h = hoursLeft(tk.dueAt)
      const owner = team(tk.status === 'escalated' ? (tk.escalatedTo ?? tk.ownerId) : tk.ownerId)
      desc = [
        t('opened', { sex, date: x.hijri(tk.createdAt?.slice(0, 10), { year: false }) }),
        owner ? t('with', { team: owner }) : null,
        h >= 0 ? ts('hoursLeft', { n: h }) : ts('overdue', { n: -h }),
      ]
        .filter(Boolean)
        .join(' · ')
    }
    return {
      key: tk.id,
      icon: 'message-question',
      title: (
        <>
          {x.pick(tk.subject)} · <Ltr>{tk.id}</Ltr>
        </>
      ),
      desc,
      badge: { label: t(`badge.${tk.status}`), variant: TONE[tk.status] ?? 'secondary' },
    }
  })
  return (
    <div data-slot="user-complaints" className="flex flex-col gap-4">
      <RowListCard title={t('title')} rows={rows} empty={t('empty')} />
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
    </div>
  )
}

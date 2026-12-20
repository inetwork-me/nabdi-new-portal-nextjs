'use client'

// Points tab (A 32:7118, card 32:7333; WAVE3_MAP §2.5): «حركة النقاط» card, full width, Outline sm «عدّل النقاط» on the
// card head (role user.points; disabled with the role tooltip otherwise) → Adjust points → Confirm. Ledger table
// without ⋯: activity (title + «‏BK-48211 · 5% من المبلغ») · by («تلقائي» or a name) · date · points («‎+125» /
// «‎−500», real minus, LRM). Info Alert inside the card. A manual adjustment adds its row on top.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { profileOf } from '@/lib/domain/users'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FLOW_CARD, FlowAction, FlowCardHead } from '@/components/portal/compositions/flow'
import { AdjustPointsDialog, Ltr, num, useUserAccess, useUserText } from '../shared'

const LRM = '‎'
/** «‎+125» / «‎−500» (U+2212). */
export const signedPoints = (n) => `${LRM}${n < 0 ? '−' : '+'}${num(Math.abs(n))}`

export function PointsTab({ user }) {
  const t = useTranslations('users.profile.points')
  const x = useUserText()
  const access = useUserAccess()
  const [open, setOpen] = React.useState(false)
  const rows = profileOf(user).pointsLedger ?? []
  const columns = [
    {
      key: 'activity',
      header: t('cols.activity'),
      mobile: 'title',
      cell: (r) => (
        <TwoLine
          value={x.pick(r.title)}
          caption={
            <>
              {r.ref && <Ltr>{r.ref}</Ltr>}
              {r.ref && r.note ? ' · ' : ''}
              {x.pick(r.note)}
            </>
          }
        />
      ),
    },
    { key: 'by', header: t('cols.by'), width: 220, mobile: 'meta', cell: (r) => (r.by ? x.pick(r.by) : t('automatic')) },
    { key: 'date', header: t('cols.date'), width: 190, cell: (r) => x.hijri(r.on) },
    {
      key: 'points',
      header: t('cols.points'),
      width: 110,
      align: 'end',
      mobile: 'amount',
      cell: (r) => <span className="whitespace-nowrap tabular-nums type-label-sm text-foreground">{signedPoints(r.points)}</span>,
    },
  ]
  return (
    <Card data-slot="user-points" className={FLOW_CARD}>
      <FlowCardHead
        title={t('title')}
        action={
          <FlowAction
            action={{ label: t('adjust'), variant: 'outline', size: 'sm', onClick: () => setOpen(true), disabledReason: access.reason('points') ?? undefined, tour: 'user-adjust-points' }}
          />
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        caption={t('title')}
        empty={<p className="p-6 type-body-sm text-muted-foreground">{t('empty')}</p>}
      />
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
      <AdjustPointsDialog user={user} open={open} onOpenChange={setOpen} />
    </Card>
  )
}

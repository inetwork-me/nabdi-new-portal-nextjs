'use client'

// Shared parts of the profile tabs: the 4-stat row (A 21:8379…: equal height, 2×2 below 1024), the list-row card
// (icon tile 40 + title + description + Soft badge, separators: branches 21:8563, contract files 21:9151), and the
// settlement / statement link rule.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { StatCard } from '@/components/nabdi/stat-card'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowCardHead, SeparatedList } from '@/components/portal/compositions/flow'

/** stats: [{ key, label, icon, value, caption }]. */
export function ProfileStats({ stats, label }) {
  return (
    <section aria-label={label} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {stats.map((s) => (
        <StatCard key={s.key} label={s.label} icon={s.icon} value={s.value} caption={s.caption} data-stat={s.key} />
      ))}
    </section>
  )
}

/** rows: [{ key, icon, title, desc, badge: { label, variant } }]. empty: text when there are no rows. */
export function RowListCard({ title, action, rows, empty, className, ...props }) {
  return (
    <Card className={cn(FLOW_CARD, className)} {...props}>
      <FlowCardHead title={title} action={action} />
      {rows.length ? (
        <div className="flex flex-col">
          <SeparatedList>
            {rows.map((r) => (
              <div key={r.key} className="flex items-center gap-3 py-3">
                <IconTile icon={r.icon} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="type-label-sm text-foreground">{r.title}</span>
                  {r.desc && <span className="type-caption text-muted-foreground">{r.desc}</span>}
                </div>
                {r.badge && <Badge variant={r.badge.variant}>{r.badge.label}</Badge>}
              </div>
            ))}
          </SeparatedList>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{empty}</p>
      )}
    </Card>
  )
}

/**
 * Where a settlement row of a provider opens: its statement when the settlement has a line for the provider
 * (`/finance/settlements/<id>/statements/<providerId>`), else the settlement itself, else nothing.
 */
export function settlementHref(settlements, settlementId, providerId) {
  const s = (settlements ?? []).find((x) => x.id === settlementId)
  if (!s) return null
  const id = encodeURIComponent(settlementId)
  if (s.lines?.some((l) => l.providerId === providerId)) return `/finance/settlements/${id}/statements/${encodeURIComponent(providerId)}`
  return `/finance/settlements/${id}`
}

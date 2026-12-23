'use client'

// Dashboard cards (A 58:10873 / EN 59:11460, 768 58:11552, Auditor 58:12149; WAVE10_MAP §1.1–§1.7, lead decisions §6).
// Cards: padding 25 (Card md:p-6 + border), head row ~30, gap 8, no shadow; rows with Separators. Stat cards 4 in a row
// (2 × 2 below xl). Needs attention (736) + Integrations (360), then Trend (736) + Recent changes (360): equal height
// per row (grid stretch, h-full), Recent changes pins «افتح سجل التدقيق» and the chart card its foot sentence.
// Numbers come from src/lib/domain/dashboard.js; nothing here is hard-coded.
import * as React from 'react'
import { DEMO_NOW } from '@/lib/clock'
import { formatMoney } from '@/lib/money'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { recordHref } from '@/lib/domain/record-href'
import { useAccess } from '@/lib/domain/session'
import { clockParts, dayWord, trendFoot } from '@/lib/domain/dashboard'
import { canSeeLiveLocation } from '@/lib/domain/home-visits'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { IconTile } from '@/components/portal/icon-tile'
import { RoleBlocked } from '@/components/portal/compositions/flow/role-gate'
import { TrendBars } from '@/components/portal/compositions/growth/charts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useDashText } from './use-dash-text'

const CARD = 'h-full min-w-0 gap-2 shadow-none'
const LRM = '\u200E'
const ltrPercent = (s) => String(s ?? '').replace(/(\d+(?:\.\d+)?%)/g, `${LRM}$1${LRM}`)

/** Card head: title (start) + optional end slot (the Needs-attention count badge). */
function Head({ title, end, id }) {
  return (
    <div className="flex min-h-[30px] items-center justify-between gap-3">
      <CardTitle id={id} className="min-w-0">
        {title}
      </CardTitle>
      {end}
    </div>
  )
}

/** Rows with a Separator between them. */
function Rows({ children, className }) {
  const items = React.Children.toArray(children).filter(Boolean)
  return (
    <ul className={cn('flex flex-col', className)}>
      {items.map((child, i) => (
        <li key={child.key ?? i}>
          {i > 0 && <Separator />}
          {child}
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------------------ stats */

const KPI_ICON = { bookingsToday: 'calendar-2', orderValueRajab: 'wallet-money', activeProviders: 'hospital', satisfaction: 'star-1' }

export function StatsRow({ kpis }) {
  const { t, locale, pick, num } = useDashText()
  if (!kpis.length) return null
  const month = hijriMonthName(toHijri(DEMO_NOW.slice(0, 10)).month, locale)
  const view = (k) => {
    switch (k.key) {
      case 'bookingsToday':
        return { value: num(k.value), caption: ltrPercent(pick(k.caption)), trend: 'up' }
      case 'orderValueRajab':
        return { label: t('kpis.orderValueRajab', { month }), value: formatMoney(k.value, locale, { decimals: 'auto' }), caption: pick(k.caption) }
      case 'activeProviders':
        return { value: num(k.value), caption: t('kpis.cities', { count: k.cities }) }
      case 'satisfaction':
        return { value: t('kpis.rating', { value: String(k.value) }), caption: pick(k.caption) }
      default:
        return { value: num(k.value) }
    }
  }
  return (
    <section aria-label={t('kpis.label')} data-slot="dashboard-stats" data-tour="dashboard-stats" className="grid grid-cols-2 gap-6 max-xl:gap-4 max-sm:grid-cols-1 xl:grid-cols-4">
      {kpis.map((k) => {
        const v = view(k)
        return (
          <StatCard
            key={k.key}
            data-stat={k.key}
            label={v.label ?? t(`kpis.${k.key}`)}
            icon={KPI_ICON[k.key]}
            value={v.value}
            trend={v.trend ?? 'neutral'}
            caption={v.caption}
            className="h-full min-h-0"
          />
        )
      })}
    </section>
  )
}

/* ------------------------------------------------------------------ needs attention */

function attentionLines(row, x) {
  const { t } = x
  switch (row.key) {
    case 'providers': {
      const parts = []
      if (row.missing > 0) parts.push(t('attention.providers.missing', { count: row.missing }))
      if (row.ready > 0) parts.push(t('attention.providers.ready', { count: row.ready }))
      const detail = parts.length ? `${parts.join(t('attention.providers.join'))}.` : t('attention.providers.inReview')
      return {
        title: t('attention.providers.title', { count: row.count }),
        detail,
        meta: row.oldestDays != null ? t('attention.providers.oldest', { days: row.oldestDays }) : null,
        action: t('attention.providers.action'),
      }
    }
    case 'bookings': {
      const nearest = row.nearestMin != null ? t('attention.bookings.nearest', { h: Math.floor(row.nearestMin / 60), m: row.nearestMin % 60 }) : null
      // Lead decision 2: the escalation line only when a counted ticket is escalated; else the deadline sits in the small meta line (Figma, like «أقدمها من 18 دقيقة»).
      return row.escalated > 0
        ? { title: t('attention.bookings.title', { count: row.count }), detail: t('attention.bookings.escalated', { count: row.escalated }), meta: nearest, action: t('attention.bookings.action') }
        : { title: t('attention.bookings.title', { count: row.count }), detail: null, meta: nearest, action: t('attention.bookings.action') }
    }
    case 'homeVisits': {
      // V1.5 (A 58:10873 / 89:12739, EN 91:12727): the most-late visit. The auditor never gets the ETA (brief §6d/§6e;
      // Figma's auditor frame 58:12149 still draws it: privacy wins).
      const ltr = (chunks) => <bdi dir="ltr">{chunks}</bdi>
      const provider = x.pick(row.providerName)
      const eta = x.live && row.etaAt ? clockParts(row.etaAt) : null
      return {
        title: t('attention.homeVisits.title', { count: row.count }),
        detail: row.id ? t.rich(row.hasTicket ? 'attention.homeVisits.detailTicket' : 'attention.homeVisits.detail', { id: row.id, provider, ltr }) : null,
        meta: eta
          ? t('attention.homeVisits.lateEta', { min: row.lateMinutes, time: `${eta.h}:${eta.mm}`, pm: String(eta.pm) })
          : t('attention.homeVisits.late', { min: row.lateMinutes }),
        action: t('attention.homeVisits.action'),
      }
    }
    case 'noof': {
      const detail = row.waiting === row.count ? t('attention.noof.waitingAll') : row.waiting > 0 ? t('attention.noof.waitingSome', { count: row.waiting }) : t('attention.noof.withStaff')
      return {
        title: t('attention.noof.title', { count: row.count }),
        detail,
        meta: row.oldestMin != null ? t('attention.noof.oldest', { min: row.oldestMin }) : null,
        action: t('attention.noof.action'),
      }
    }
    case 'finance':
      return {
        title: t.rich('attention.finance.title', { id: row.id, ltr: (chunks) => <bdi dir="ltr">{chunks}</bdi> }),
        detail: t('attention.finance.detail', { close: x.weekday(row.weekEnd, 'long'), transfer: x.weekday(row.transferOn, 'long'), count: row.providers }),
        meta: t('attention.finance.meta', { amount: formatMoney(row.transfer, x.locale), count: row.exceptions }),
        action: t(row.prepare ? 'attention.finance.prepare' : 'attention.finance.view'),
      }
    default:
      return { title: '', detail: null, meta: null, action: '' }
  }
}

function AttentionRow({ row, first }) {
  const x = useDashText()
  const { role, matrix } = useAccess()
  const l = attentionLines(row, { ...x, live: canSeeLiveLocation(role, matrix) })
  return (
    <div data-slot="attention-row" data-row={row.key} className="flex items-center gap-4 py-4 max-sm:flex-wrap">
      <IconTile icon={row.icon} tone={row.tone} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="type-label text-foreground">{l.title}</div>
        {l.detail && <div className="type-body-sm text-muted-foreground">{l.detail}</div>}
        {l.meta && <div className="type-caption text-muted-foreground">{l.meta}</div>}
      </div>
      <Button variant="outline" size="sm" asChild className="shrink-0 max-sm:ms-14">
        <Link href={row.href} data-tour={`attention-${row.key}`} data-tour-fallback={first ? 'attention-first' : undefined}>
          {l.action}
        </Link>
      </Button>
    </div>
  )
}

export function AttentionCard({ rows }) {
  const { t, num } = useDashText()
  return (
    <Card data-slot="dashboard-attention" data-tour="needs-attention" aria-labelledby="dash-attention" className={CARD}>
      <Head
        id="dash-attention"
        title={t('attention.title')}
        end={
          rows.length > 0 && (
            <Badge variant="warning" tone="soft" data-slot="attention-count">
              {num(rows.length)}
            </Badge>
          )
        }
      />
      {rows.length ? (
        <Rows>
          {rows.map((r, i) => (
            <AttentionRow key={r.key} row={r} first={i === 0} />
          ))}
        </Rows>
      ) : (
        <Empty data-slot="attention-empty" icon="tick-circle" title={t('empty.title')} className="my-auto" />
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ integrations */

function integrationMeta(row, x) {
  const { t } = x
  switch (row.key) {
    case 'myfatoorah':
      return t('integrations.lastPayment', { when: x.when(row.lastEventAt) })
    case 'tamara':
      return row.warning ? t('integrations.keyDays', { days: row.daysLeft }) : row.keyExpiresOn ? t('integrations.keyUntil', { date: x.hijri(row.keyExpiresOn) }) : t('integrations.lastPayment', { when: x.when(row.lastEventAt) })
    case 'wafeq':
      return t('integrations.lastEntry', { when: x.when(row.lastEventAt) })
    case 'oto':
      return t('integrations.lastSync', { when: x.when(row.lastEventAt) })
    case 'unifonic':
      return t('integrations.balance', { count: x.num(row.balance) })
    default:
      return t('integrations.lastMessage', { when: x.when(row.lastEventAt) })
  }
}

function IntegrationRow({ row }) {
  const x = useDashText()
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="type-label text-foreground">{x.pick(row.name)}</div>
        <div className="type-caption text-muted-foreground">{integrationMeta(row, x)}</div>
      </div>
      <Badge variant={row.badge.variant} tone="soft" className="shrink-0">
        {x.pick(row.badge.label)}
      </Badge>
    </>
  )
  const cls = 'flex min-h-11 items-center gap-3 py-3'
  if (!row.href) {
    return (
      <div data-slot="integration-row" data-row={row.key} data-warning={row.warning || undefined} className={cls}>
        {body}
      </div>
    )
  }
  return (
    <Link
      href={row.href}
      data-slot="integration-row"
      data-row={row.key}
      data-warning="true"
      className={cn(cls, '-mx-2 rounded-md px-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring')}
    >
      {body}
    </Link>
  )
}

export function IntegrationsCard({ rows }) {
  const { t } = useDashText()
  return (
    <Card data-slot="dashboard-integrations" data-tour="dashboard-integrations" className={CARD}>
      <Head title={t('integrations.title')} />
      <Rows>
        {rows.map((r) => (
          <IntegrationRow key={r.key} row={r} />
        ))}
      </Rows>
    </Card>
  )
}

/* ------------------------------------------------------------------ trend */

export function TrendCard({ days }) {
  const x = useDashText()
  const { t, locale } = x
  if (!days.length) return null
  const data = days.map((d) => {
    const h = toHijri(d.date)
    const month = hijriMonthName(h.month, locale, locale === 'ar' ? 'long' : 'short').replace(/\.$/, '')
    return { key: d.key, label: h.day === 1 ? `${h.day} ${month}` : String(h.day), srLabel: x.hijri(d.date), value: d.value, current: d.current }
  })
  const foot = trendFoot(days)
  const first = days[0].date
  const last = days.at(-1).date
  return (
    <div data-slot="dashboard-trend" data-tour="dashboard-trend" className="h-full min-w-0">
      <TrendBars
        title={t('trend.title', { count: days.length })}
        description={t('trend.description', { from: x.hijri(first, { year: false }), to: x.hijri(last) })}
        footer={foot && t('trend.foot', { low: x.weekday(foot.low.date, 'long'), peakDay: x.weekday(foot.peak.date, 'long'), peakDate: x.hijri(foot.peak.date, { year: false }), peak: x.num(foot.peak.value) })}
        data={data}
        tableHeaders={[t('trend.day'), t('trend.value')]}
        className="md:px-6 md:py-6"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ recent sensitive changes */

/** Name · applies from · when — each part kept on one line («12 جمادى الآخرة» never splits, WAVE10_REVIEW nit 2). */
function changeMeta(e, x) {
  const parts = [x.pick(e.by?.name)]
  if (e.appliesFrom) parts.push(x.t('changes.applies', { date: x.hijri(e.appliesFrom) }))
  const w = dayWord(e.at, DEMO_NOW)
  parts.push(w ? x.t(`changes.${w}`, { time: x.clock(e.at) }) : x.hijri(e.at.slice(0, 10), { year: false }))
  return parts.filter(Boolean).map((p, i) => (
    <React.Fragment key={i}>
      {i > 0 && ' · '}
      <span className="whitespace-nowrap">{p}</span>
    </React.Fragment>
  ))
}

/** «افتح سجل التدقيق» disabled with the role tooltip: the shared RoleBlocked wrapper (focus + aria in one place). */
function BlockedButton({ label, reason }) {
  return (
    <RoleBlocked reason={reason} label={label} data-slot="audit-link" className="flex w-full">
      <Button variant="outline" disabled tabIndex={-1} aria-hidden="true" className="w-full">
        <Icon name="shield-tick" size={16} />
        {label}
      </Button>
    </RoleBlocked>
  )
}

export function ChangesCard({ entries, allowed }) {
  const x = useDashText()
  const { t } = x
  const { deny } = useAccess()
  return (
    <Card data-slot="dashboard-changes" data-tour="dashboard-changes" className={CARD}>
      <Head title={t('changes.title')} />
      {!allowed ? (
        <Empty data-slot="changes-locked" icon="shield-tick" title={t('changes.locked.title')} description={t('changes.locked.body')} className="my-auto" />
      ) : entries.length ? (
        <Rows>
          {entries.map((e) => (
            <Link
              key={e.id}
              href={recordHref('audit', e)}
              data-slot="change-row"
              data-row={e.id}
              className="-mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-3 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <IconTile icon="shield-tick" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-label text-foreground">{ltrPercent(x.pick(e.change))}</span>
                <span className="type-caption text-muted-foreground">{changeMeta(e, x)}</span>
              </span>
            </Link>
          ))}
        </Rows>
      ) : (
        <Empty data-slot="changes-empty" icon="shield-tick" title={t('changes.none')} className="my-auto" />
      )}
      <div className="mt-auto pt-2">
        {allowed ? (
          <Button variant="outline" asChild className="w-full">
            <Link href="/settings/audit" data-slot="audit-link">
              <Icon name="shield-tick" size={16} />
              {t('changes.open')}
            </Link>
          </Button>
        ) : (
          <BlockedButton label={t('changes.open')} reason={deny('audit.open')} />
        )}
      </div>
    </Card>
  )
}

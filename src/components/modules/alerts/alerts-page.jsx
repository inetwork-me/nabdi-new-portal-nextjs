'use client'

// My alerts `/alerts?tab=all|unread|action` (A 50:8139 / EN 53:18195, Needs action empty 50:8685 / 53:19024; WAVE9_MAP
// §4.1–4.2, §10 «read», §12.7, §15 "My alerts"; lead decision 5). «تنبيهاتي» = the admin's own alerts (not the
// Notifications module). Crumb «الرئيسية › تنبيهاتي»; tabs row: Segmented «الكل · غير مقروءة · تحتاج إجراء» at the start,
// Outline «علّم الكل مقروء» `tick-circle` at the end (All / Unread). Main col 736: a card per day group («اليوم» · «أمس» ·
// «أقدم»), rows = icon tile · text + «source · time» · Badge Info «جديد» (unread) or Success «خلص» (needs-action gone) ·
// Outline sm action (goes to the item and marks the alert read; AL-112 resends Turki's invite in place). Side 360:
// «وش يوصلني» switches (save at once, toast «انحفظ», no audit) + «آخر 7 أيام» (stretched to the main column's height).
// Empty: Needs action «ما عليك شي الحين», Unread «قريت كل التنبيهات» (gap), All «ما عندك تنبيهات للحين» (gap).
// Role views: alerts addressed to the admin or from a module / Settings section their role opens (alerts.js).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { AGGREGATES } from '@/data/seed'
import { Link } from '@/i18n/navigation'
import { pick, formatTime } from '@/lib/format'
import { useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { ROLE_LABELS } from '@/lib/domain/roles'
import {
  ALERT_PREF_KEYS,
  ALERT_SOURCES,
  ALERT_TABS,
  alertGroups,
  alertHref,
  alertPrefsOf,
  alertsForTab,
  isReadBy,
  isResolved,
  markAlertRead,
  markAllAlertsRead,
  saveAlertPref,
  viewerOf,
} from '@/lib/domain/alerts'
import { resendInvite } from '@/lib/domain/settings-team'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { ListRow, ListRows } from '@/components/portal/list-row'
import { FlowAction } from '@/components/portal/compositions/flow/role-gate'
import { InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'

const alertTab = (v) => (ALERT_TABS.includes(v) ? v : 'all')

export function AlertsPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.alerts')
  return (
    <div data-slot="alerts-page" className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: tp('title') }]} />
      <React.Suspense fallback={<AlertsBody tab="all" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const tab = alertTab(useSearchParams().get('tab'))
  return <AlertsBody key={tab} tab={tab} />
}

/** The admin acting + their visible rows for the tab (one selector, re-run when the document changes). */
function useAlertsView(tab) {
  const state = useStore()
  return React.useMemo(() => {
    const viewer = viewerOf(state)
    const rows = alertsForTab(state, tab, viewer)
    const unread = alertsForTab(state, 'unread', viewer).length
    return {
      state,
      viewer,
      rows,
      unread,
      prefs: alertPrefsOf(state, viewer.selfId),
    }
  }, [state, tab])
}

function AlertsBody({ tab }) {
  const tp = useTranslations('pages.alerts')
  const t = useTranslations('alerts')
  const access = useAccess()
  const { state, viewer, rows, prefs } = useAlertsView(tab)
  const markAll = () => {
    const res = markAllAlertsRead()
    if (!res) return notify.error(t('markAll.error'))
    if (!res.count) return notify.info(t('markAll.none'))
    notify.success(t('markAll.toast'), {
      description: t('markAll.count', { count: res.count }),
    })
  }
  const showMarkAll = tab !== 'action'
  const actions = showMarkAll
    ? {
        secondary: {
          label: tp('actions.markAllRead'),
          icon: 'tick-circle',
          onClick: markAll,
          disabled: !access.can('alerts.read'),
        },
      }
    : null
  const tabs = ALERT_TABS.map((v) => ({
    value: v,
    label: tp(`tabs.${v}`),
    href: `/alerts?tab=${v}`,
  }))
  const groups = alertGroups(rows)
  const firstActionId = groups.flatMap((g) => g.items).find((a) => a.action)?.id // tour anchor `alert-action`
  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      {rows.length === 0 ? (
        <AlertsEmpty tab={tab} />
      ) : (
        <div data-slot="alerts-body" className="grid items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]">
          <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
            {groups.map((g) => (
              <GroupCard key={g.key} title={t(`groups.${g.key}`)} data-group={g.key} className="gap-2 md:gap-2">
                <ListRows>
                  {g.items.map((a) => (
                    <AlertRow key={a.id} alert={a} read={isReadBy(a, viewer.selfId)} resolved={a.needsAction && isResolved(state, a)} tour={a.id === firstActionId ? 'alert-action' : undefined} />
                  ))}
                </ListRows>
              </GroupCard>
            ))}
          </div>
          <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
            <PrefsCard prefs={prefs} allowed={access.can('alerts.prefs')} />
            <Last7Card className="flex-1" />
          </div>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ rows */

function AlertRow({ alert, read: isRead, resolved, tour }) {
  const t = useTranslations('alerts')
  const locale = useLocale()
  const access = useAccess()
  const src = ALERT_SOURCES[alert.source]
  const time = formatTime(alert.at, locale)
  const href = alertHref(alert)
  const label = pick(alert.action, locale)
  const read = () => markAlertRead({ id: alert.id })
  const resend = () => {
    const res = resendInvite({ adminId: alert.adminId })
    if (!res) return notify.error(t('resend.error'))
    read()
    notify.success(t('resend.toast'), {
      description: `${pick(res.name, locale)} · ${pick(ROLE_LABELS[res.role], locale)}`,
    })
  }
  let action = null
  if (alert.action) {
    if (href) {
      action = (
        <Button variant="outline" size="sm" asChild>
          <Link href={href} onClick={read} data-alert-action={alert.id} data-tour={tour}>
            {label}
          </Link>
        </Button>
      )
    } else if (alert.source === 'team') {
      const ok = access.can('admin.resend')
      action = (
        <FlowAction
          action={{
            label,
            variant: 'outline',
            size: 'sm',
            onClick: resend,
            disabledReason: ok ? undefined : access.deny('admin.resend'),
            tour: tour ?? `alert-${alert.id}`,
          }}
        />
      )
    }
  }
  return (
    <ListRow
      data-alert={alert.id}
      data-read={isRead ? 'true' : 'false'}
      icon={src?.icon ?? 'notification'}
      tone="primary"
      title={pick(alert.text, locale)}
      meta={t('meta', {
        source: t(`sources.${alert.source}`),
        time: locale === 'en' ? time.toLowerCase() : time,
      })}
      trailing={
        <>
          {!isRead && (
            <Badge variant="info" tone="soft">
              {t('new')}
            </Badge>
          )}
          {resolved && (
            <Badge variant="success" tone="soft">
              {t('done')}
            </Badge>
          )}
          {action}
        </>
      }
      className="max-sm:flex-wrap"
    />
  )
}

/* ------------------------------------------------------------------ side cards */

function PrefsCard({ prefs, allowed }) {
  const t = useTranslations('alerts.prefs')
  const change = (key, on) => {
    const res = saveAlertPref({ key, on })
    if (!res) return notify.error(t('error'))
    notify.success(t('saved'))
  }
  return (
    <GroupCard title={t('title')} data-slot="alert-prefs" className="gap-0 md:gap-0">
      <div className="mt-4 flex flex-col">
        {ALERT_PREF_KEYS.map((k, i) => (
          <React.Fragment key={k}>
            {i > 0 && <Separator className="my-3" />}
            <ChoiceRow
              control="switch"
              label={t(k)}
              description={t(`${k}Sub`)}
              checked={Boolean(prefs[k])}
              onCheckedChange={(on) => change(k, on)}
              disabled={!allowed}
              controlProps={{ 'data-testid': `pref-${k}` }}
            />
          </React.Fragment>
        ))}
      </div>
    </GroupCard>
  )
}

function Last7Card({ className }) {
  const t = useTranslations('alerts.last7')
  const n = AGGREGATES.alerts?.last7Days ?? {
    alerts: 0,
    neededAction: 0,
    done: 0,
  }
  const rows = ['alerts', 'neededAction', 'done'].map((k) => ({
    key: k,
    label: t(k),
    value: <bdi dir="ltr">{Number(n[k] ?? 0).toLocaleString('en-US')}</bdi>,
  }))
  return (
    <GroupCard title={t('title')} data-slot="alerts-last7" className={className}>
      <InfoRows rows={rows} />
    </GroupCard>
  )
}

/* ------------------------------------------------------------------ empty */

function AlertsEmpty({ tab }) {
  const t = useTranslations('alerts.empty')
  const copy = tab === 'action' ? 'action' : tab === 'unread' ? 'unread' : 'all'
  return (
    <Card data-slot="alerts-empty" data-empty={copy} className="min-h-84 items-center justify-center py-12 shadow-none">
      <Empty
        icon="notification"
        title={t(`${copy}.title`)}
        description={t(`${copy}.body`)}
        action={
          copy !== 'all' && (
            <Button asChild className="max-md:h-11">
              <Link href="/alerts?tab=all">{t(`${copy}.cta`)}</Link>
            </Button>
          )
        }
      />
    </Card>
  )
}

'use client'

// Templates `?tab=templates` (AR C 1007:957 · EN 1015:10430; WAVE7_MAP §4.2, §9.7, §17.7, §17.9).
// Actions: Primary «قالب جديد» add → /notifications/templates/new (role template.edit). Stats = Matrix's 4.
// Table (reading order): القالب (name + «‏TP-012 · عربي وإنجليزي · 4 متغيرات») · القنوات (the matrix row's ticks; all 4 =
// «كل القنوات») · آخر تعديل («2 رجب · ريم الحربي») · واتساب (Badge) · ⋯. Event templates first, then marketing (6 rows).
// Approved templates open the gate «تعدّل قالب معتمد؟» first (Figma TP-012 / TP-014), the others open the editor.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { NOTIFY_CHANNELS, needsApprovedGate, templateChannels, templateRows, variableCount } from '@/lib/domain/notifications'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Ltr, MessageStats, NotifyError, NotifyLoading, NotifyStateCard, TemplateStatusBadge, useNotifyAccess, useNotifyText } from '../shared'
import { NotificationsTabsRow } from '../shell/tabs-row'

const selTemplates = (s) => s.data.templates
const selMatrix = (s) => s.data.notificationMatrix
const selAdmins = (s) => s.data.admins

const href = (tpl) => `/notifications/templates/${encodeURIComponent(tpl.id)}`

export function TemplatesTab({ forced } = {}) {
  const t = useTranslations('notifications.tabs.templates')
  const tp = useTranslations('pages.notifications.actions')
  const tn = useTranslations('notifications.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useNotifyAccess()
  const x = useNotifyText()
  const templates = useStore(selTemplates)
  const notificationMatrix = useStore(selMatrix)
  const admins = useStore(selAdmins)
  const state = React.useMemo(() => ({ data: { templates, notificationMatrix } }), [templates, notificationMatrix])
  const rows = React.useMemo(() => templateRows(state), [state])
  const [gate, setGate] = React.useState(null) // template

  const open = (tpl) => (needsApprovedGate(tpl) && access.allowed('template.edit') ? setGate(tpl) : router.push(href(tpl)))
  const actions = { primary: { label: tp('newTemplate'), icon: 'add', href: '/notifications/templates/new', disabledReason: access.reason('template.edit') ?? undefined } }

  const channelsText = (tpl) => {
    const list = templateChannels(state, tpl)
    if (list.length === NOTIFY_CHANNELS.length) return x.channelShort('all')
    return list.map((c) => x.channelShort(c)).join(' · ')
  }
  const meta = (tpl) => {
    const n = variableCount(tpl)
    return (
      <>
        <Ltr>{tpl.id}</Ltr>
        {` · ${tpl.bilingual ? t('bilingual') : t('arabicOnly')} · ${t('variables', { n, num: x.num(n) })}`}
      </>
    )
  }
  const edited = (tpl) => {
    const who = tpl.editedBy ? admins?.find((a) => a.id === tpl.editedBy) : null
    return who ? t('edited', { date: x.day(tpl.editedOn), name: x.pick(who.name) }) : x.day(tpl.editedOn)
  }

  const columns = [
    { key: 'template', header: t('cols.template'), mobile: 'title', cell: (r) => <TwoLine value={x.pick(r.name)} caption={meta(r)} /> },
    { key: 'channels', header: t('cols.channels'), width: 220, mobile: 'meta', cell: (r) => channelsText(r) },
    { key: 'edited', header: t('cols.edited'), width: 220, hideBelow: 'lg', cell: (r) => edited(r) },
    { key: 'whatsapp', header: t('cols.whatsapp'), width: 150, mobile: 'status', cell: (r) => <TemplateStatusBadge status={r.whatsapp?.status} /> },
  ]
  const menu = (r) => {
    const label = tn('options', { name: r.id })
    return (
      <ResponsiveMenu
        title={label}
        trigger={<RowMenuTrigger label={label} />}
        items={[{ key: 'edit', label: access.allowed('template.edit') ? t('menu.edit') : t('menu.view'), icon: 'edit-2', onSelect: () => open(r) }]}
      />
    )
  }

  let body
  if (forced === 'loading' || !hydrated) body = <NotifyLoading />
  else if (forced === 'error') body = <NotifyError onRetry={() => router.replace('/notifications?tab=templates')} />
  else
    body = (
      <>
        <MessageStats />
        {rows.length === 0 ? (
          <NotifyStateCard icon="sms" title={t('empty.title')} body={t('empty.body')} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowTour="template-row"
            rowHref={(r) => (needsApprovedGate(r) && access.allowed('template.edit') ? null : href(r))}
            onRowClick={open}
            rowLabel={(r) => `${x.pick(r.name)} ${r.id}`}
            rowActions={menu}
            actionsHeader={t('cols.actions')}
            caption={t('caption')}
          />
        )}
      </>
    )

  return (
    <div data-slot="notify-templates" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <NotificationsTabsRow tab="templates" actions={actions} />
      {body}
      <AlertDialog open={Boolean(gate)} onOpenChange={(o) => !o && setGate(null)}>
        <AlertDialogContent size="confirm" data-testid="template-gate" onEscapeKeyDown={() => setGate(null)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('gate.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('gate.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setGate(null)}>
              {t('gate.cancel')}
            </Button>
            <AlertDialogAction
              onClick={() => {
                const tpl = gate
                setGate(null)
                if (tpl) router.push(href(tpl))
              }}
            >
              {t('gate.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

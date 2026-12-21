'use client'

// Matrix `/notifications` = `?tab=matrix` (AR C 1007:55 · EN 1015:9449; WAVE7_MAP §4.1, §9.9, §10, §17.2).
// Actions (AR reading order): Primary «حملة جديدة» send-2 · Outline «احفظ التغييرات» tick-circle (disabled until a tick
// changed; role notifications.matrix). Stats (4 aggregates) → Alert Info «رسائل المريض ما تطلع بالتطبيق لحاله…» →
// the matrix (records/notification-matrix; patient rows keep SMS or WhatsApp — the last one is locked).
// Save → Alert 440 «تحفظ تغييرات المصفوفة؟» with the sentence built from the diff, «من اليوم 8 رجب 1448» (computed),
// «شوف سجل التدقيق» → «احفظ» → write + audit → toast «انحفظت المصفوفة · تطبّق على الرسائل الجديدة» (stays on Matrix).
// Roles without the right: the matrix is read-only and Save is disabled with the role tooltip.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter, Link } from '@/i18n/navigation'
import { DEMO_TODAY, formatHijri } from '@/lib/dates'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { fallsBackToSms, matrixDiff, matrixSentence, saveMatrix } from '@/lib/domain/notifications'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { NotificationMatrix } from '@/components/portal/compositions/records/notification-matrix'
import { MessageStats, NotifyError, NotifyLoading, useNotifyAccess, useNotifyText } from '../shared'
import { NotificationsTabsRow, useNewCampaignAction } from '../shell/tabs-row'
import { auditLogHref } from '@/lib/domain/audit-log'

const selMatrix = (s) => s.data.notificationMatrix ?? []
const selTemplates = (s) => s.data.templates ?? []

/** forced: 'loading' | 'error' (?state=). */
export function MatrixTab({ forced } = {}) {
  const t = useTranslations('notifications.tabs.matrix')
  const tp = useTranslations('pages.notifications.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useNotifyAccess()
  const x = useNotifyText()
  const rows = useStore(selMatrix)
  const templates = useStore(selTemplates)
  // S5 (WAVE7_MAP §15): a row whose template's WhatsApp is under review goes by SMS meanwhile → Warning caption.
  const events = React.useMemo(
    () =>
      rows.map((r) => {
        const tpl = templates.find((tp) => tp.id === r.templateId)
        return r.channels?.whatsapp && fallsBackToSms(tpl) ? { ...r, note: t('smsFallback') } : r
      }),
    [rows, templates, t],
  )
  const [edited, setEdited] = React.useState({})
  const [confirming, setConfirming] = React.useState(false)
  const campaign = useNewCampaignAction()
  const state = React.useMemo(() => ({ data: { notificationMatrix: rows } }), [rows])
  const diff = React.useMemo(() => matrixDiff(state, edited), [state, edited])
  const canEdit = access.allowed('notifications.matrix')

  const actions = {
    secondary: {
      label: tp('saveChanges'),
      icon: 'tick-circle',
      onClick: () => setConfirming(true),
      disabled: !diff.length,
      disabledReason: access.reason('notifications.matrix') ?? undefined,
    },
    primary: campaign,
  }

  const save = () => {
    const res = saveMatrix({ edited })
    setConfirming(false)
    if (!res) return notify.error(t('toast.error'))
    setEdited({})
    notify.success(t('toast.title'), { description: t('toast.body') })
  }

  let body
  if (forced === 'loading' || !hydrated) body = <NotifyLoading />
  else if (forced === 'error') body = <NotifyError onRetry={() => router.replace('/notifications?tab=matrix')} />
  else
    body = (
      <>
        <MessageStats />
        <Alert variant="info">
          <AlertDescription>{t('alert')}</AlertDescription>
        </Alert>
        {!canEdit && <p className="type-caption text-muted-foreground">{t('readOnly')}</p>}
        <NotificationMatrix
          data-tour="notifications-matrix"
          events={events}
          value={edited}
          onChange={setEdited}
          readOnly={!canEdit}
          className="shadow-none"
        />
      </>
    )

  const sentence = x.pick(matrixSentence(diff))
  return (
    <div data-slot="notify-matrix" data-dirty={diff.length > 0 || undefined} className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <NotificationsTabsRow tab="matrix" actions={actions} />
      {body}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent size="confirm" data-testid="matrix-confirm" onEscapeKeyDown={() => setConfirming(false)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('save.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('save.body', { change: sentence, date: formatHijri(DEMO_TODAY, x.locale).replace(/ʻ/g, '') })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref('notificationMatrix')} target="_blank" rel="noopener noreferrer">{t('save.audit')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t('save.back')}
            </Button>
            <AlertDialogAction onClick={save}>{t('save.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

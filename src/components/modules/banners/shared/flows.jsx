'use client'

// Banner row actions (WAVE7_MAP §9.1–§9.4, §10, §11 flow 3, §15): the ⋯ menu per status (1005:4051 pattern; active =
// as drawn, scheduled / paused / ended / draft = gaps) and its alerts + toasts. Pause / End / Publish now go through an
// Alert 440 (End and Delete draft Destructive; Pause Default as drawn); Duplicate and Resume act at once. Pause, End,
// Publish now and Resume land on All after the toast (Figma «→ All»); Duplicate and Delete stay (toast «close»).
// Role-only items stay in the menu, disabled with «التسويق والمشرف العام بس».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { getState } from '@/lib/store/store'
import { DEMO_TODAY } from '@/lib/dates'
import {
  bannerMenu,
  deleteBannerDraft,
  duplicateBanner,
  endBanner,
  pauseBanner,
  publishBannerNow,
  publishSummary,
  resumeBanner,
} from '@/lib/domain/banners'
import { notify } from '@/components/nabdi/notify'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useBannerAccess, useBannerText } from './text'

const LIST = '/banners'
const ICON = { edit: 'edit-2', view: 'eye', duplicate: 'copy', pause: 'timer-1', resume: 'play', end: 'close-circle', publishNow: 'send-2', deleteDraft: 'trash' }
const NEEDS = { edit: null, view: null, duplicate: 'banner.duplicate', pause: 'banner.pause', resume: 'banner.pause', end: 'banner.end', publishNow: 'banner.publish', deleteDraft: 'banner.edit' }

/** Alert 440 (default or Destructive): title, body, «إلغاء»/«لا، ارجع» + the action. */
export function BannerAlert({ open, onOpenChange, title, description, back, confirm, onConfirm, destructive = false, testId }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone={destructive ? 'destructive' : 'default'} data-testid={testId} onEscapeKeyDown={() => onOpenChange?.(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{back}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{confirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Publish / Schedule alert (9.2 + gap) for a form or a record. summary = publishSummary(); onConfirm. */
export function PublishAlert({ open, onOpenChange, summary, onConfirm }) {
  const t = useTranslations('banners.dialogs')
  const x = useBannerText()
  if (!summary) return null
  const k = summary.scheduled ? 'schedule' : 'publish'
  return (
    <BannerAlert
      open={open}
      onOpenChange={onOpenChange}
      testId="banner-publish-alert"
      title={t(`${k}.title`)}
      description={x.summary(summary)}
      back={t(`${k}.back`)}
      confirm={t(`${k}.confirm`)}
      onConfirm={onConfirm}
    />
  )
}

/** → { menu(banner) (the ⋯ node), element (the alerts to render once) }. */
export function useBannerFlows() {
  const t = useTranslations('banners')
  const tm = useTranslations('banners.list.menu')
  const router = useRouter()
  const x = useBannerText()
  const access = useBannerAccess()
  const [dialog, setDialog] = React.useState(null) // { kind: publishNow | pause | end | deleteDraft, banner }
  const close = (o) => !o && setDialog(null)
  const fail = () => notify.error(t('toasts.error'))
  const toAll = () => router.push(LIST)

  const act = (kind, b) => {
    if (kind === 'duplicate') {
      if (!duplicateBanner({ id: b.id })) return fail()
      return notify.success(t('toasts.copied.title'), { description: t('toasts.copied.body') })
    }
    if (kind === 'resume') {
      const res = resumeBanner({ id: b.id })
      if (!res) return fail()
      if (res.rank) notify.success(t('toasts.resumed.title'), { description: t('toasts.resumed.body', { n: res.rank }) })
      else notify.success(t('toasts.resumedOff.title'), { description: t('toasts.resumedOff.body', { places: x.placesIn(b.placements) }) })
      return toAll()
    }
    setDialog({ kind, banner: b })
  }

  const confirm = () => {
    const { kind, banner: b } = dialog
    setDialog(null)
    if (kind === 'pause') {
      if (!pauseBanner({ id: b.id })) return fail()
      notify.success(t('toasts.paused.title'), { description: t('toasts.paused.body') })
      return toAll()
    }
    if (kind === 'end') {
      if (!endBanner({ id: b.id })) return fail()
      notify.success(t('toasts.ended.title'), { description: t('toasts.ended.body') })
      return toAll()
    }
    if (kind === 'publishNow') {
      if (!publishBannerNow({ id: b.id })) return fail()
      notify.success(t('toasts.published.title'), { description: t('toasts.published.body') })
      return toAll()
    }
    if (kind === 'deleteDraft') {
      if (!deleteBannerDraft({ id: b.id })) return fail()
      notify.success(t('toasts.deleted.title'), { description: t('toasts.deleted.body', { id: b.id }) })
    }
  }

  const menu = (b) => {
    const items = bannerMenu(b).map((key) => {
      const reason = NEEDS[key] ? access.reason(NEEDS[key]) : undefined
      const base = { key, label: tm(key), icon: ICON[key], disabledReason: reason }
      if (key === 'edit' || key === 'view') return { ...base, href: `/banners/${encodeURIComponent(b.id)}/edit` }
      return { ...base, variant: key === 'deleteDraft' ? 'destructive' : undefined, separatorBefore: key === 'deleteDraft', onSelect: () => act(key, b) }
    })
    return <ProviderRowMenu label={tm('label', { name: x.title(b) })} items={items} />
  }

  const b = dialog?.banner
  const publishSum =
    dialog?.kind === 'publishNow' && b ? publishSummary(getState(), { id: b.id, placements: b.placements, city: b.city, start: DEMO_TODAY, end: b.end }) : null
  const element = (
    <>
      <PublishAlert open={dialog?.kind === 'publishNow'} onOpenChange={close} summary={publishSum} onConfirm={confirm} />
      <BannerAlert
        open={dialog?.kind === 'pause'}
        onOpenChange={close}
        testId="banner-pause-alert"
        title={t('dialogs.pause.title')}
        description={
          b && (b.end ? t('dialogs.pause.body', { places: x.placesNoun(b.placements), date: x.day(b.end) }) : t('dialogs.pause.bodyOpen', { places: x.placesNoun(b.placements) }))
        }
        back={t('dialogs.pause.back')}
        confirm={t('dialogs.pause.confirm')}
        onConfirm={confirm}
      />
      <BannerAlert
        open={dialog?.kind === 'end'}
        onOpenChange={close}
        destructive
        testId="banner-end-alert"
        title={t('dialogs.end.title')}
        description={t('dialogs.end.body')}
        back={t('dialogs.end.back')}
        confirm={t('dialogs.end.confirm')}
        onConfirm={confirm}
      />
      <BannerAlert
        open={dialog?.kind === 'deleteDraft'}
        onOpenChange={close}
        destructive
        testId="banner-delete-alert"
        title={t('dialogs.deleteDraft.title')}
        description={t('dialogs.deleteDraft.body')}
        back={t('dialogs.deleteDraft.back')}
        confirm={t('dialogs.deleteDraft.confirm')}
        onConfirm={confirm}
      />
    </>
  )
  return { menu, act, element }
}

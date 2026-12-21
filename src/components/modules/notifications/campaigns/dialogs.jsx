'use client'

// Campaign alerts (WAVE7_MAP §9.6, §9.8; gap §15 delete draft). Alert 440; footers Outline «رجوع» + primary (the DS
// footer puts the primary rightmost in Arabic, last in English). Cancel / delete are Destructive.
//   ScheduleCampaignAlert  «تجدول الحملة؟» — reach, day, time, expected cost (computed, 1,680.20) → onConfirm.
//   CancelCampaignAlert    «تلغي الحملة المجدولة؟» → cancelCampaign → toast «انلغت الحملة · CP-0088» → onDone.
//   DeleteDraftAlert       «تحذف المسودة؟» → deleteCampaignDraft → toast → onDone.
import { useTranslations } from 'next-intl'
import { campaignExpectedCost, cancelCampaign, deleteCampaignDraft } from '@/lib/domain/notifications-campaigns'
import { notify } from '@/components/nabdi/notify'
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
import { useCampaignText } from './text'

/** reach = campaignReach(form); sendAt = Riyadh ISO. */
export function ScheduleCampaignAlert({ reach, sendAt, open, onOpenChange, onConfirm }) {
  const t = useTranslations('notifications.campaign.schedule')
  const x = useCampaignText()
  const cost = campaignExpectedCost(reach)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="campaign-schedule-alert" onEscapeKeyDown={() => onOpenChange?.(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('body', { n: x.num(reach?.total ?? 0), day: x.day(sendAt), time: x.clock(sendAt), cost: x.money(cost.total) })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('back')}</AlertDialogCancel>
          <AlertDialogAction data-testid="campaign-schedule-confirm" onClick={() => onConfirm?.()}>
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function CancelCampaignAlert({ campaign, open, onOpenChange, onDone }) {
  const t = useTranslations('notifications.campaign')
  const confirm = () => {
    const ok = cancelCampaign({ campaignId: campaign?.id })
    if (!ok) return notify.error(t('toasts.error'))
    notify.success(t('toasts.cancelled'), { description: campaign.id })
    onDone?.()
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone="destructive" data-testid="campaign-cancel-alert" onEscapeKeyDown={() => onOpenChange?.(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('cancel.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('cancel.body', { id: `‏${campaign?.id ?? ''}` })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel.back')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" data-testid="campaign-cancel-confirm" onClick={confirm}>
            {t('cancel.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DeleteDraftAlert({ campaignId, open, onOpenChange, onDone }) {
  const t = useTranslations('notifications.campaign')
  const confirm = () => {
    if (!deleteCampaignDraft({ campaignId })) return notify.error(t('toasts.error'))
    notify.success(t('toasts.deleted'), { description: campaignId })
    onDone?.()
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone="destructive" data-testid="campaign-delete-alert" onEscapeKeyDown={() => onOpenChange?.(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('deleteDraft.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('deleteDraft.body', { id: `‏${campaignId ?? ''}` })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('deleteDraft.back')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" data-testid="campaign-delete-confirm" onClick={confirm}>
            {t('deleteDraft.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

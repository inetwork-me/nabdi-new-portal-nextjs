'use client'

// Dispute dialogs (B 1032:5397; WAVE6_MAP §9.9, §10.8, §15 Disputes):
//   ResolveDisputeDialog  AlertDialog 440 (1032:6463 / EN 1036:21274). Only the replace confirm is drawn («تحسم النزاع
//                         بالتبديل؟» · «لا، ارجع» · «احسمه»); refund and reject use the same layout with new copy
//                         (reject = Destructive «ارفضه»). Confirm → resolveDispute (write + audit) → toast 10.8 «انحسم
//                         النزاع · بلّغنا المستشفى والمزوّد» («المستشفى» = the facility's kind) → the Disputes list.
//   AttachmentDialog      «افتح» on an attachment (not wired in Figma): Dialog 512 with a demo preview and the file names.
// Footers: [Outline, Primary] in reading order; the DS footer puts the primary rightmost in Arabic.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { addDays } from '@/lib/dates'
import { useStore } from '@/lib/store/use-store'
import { supplyWeek } from '@/lib/domain/supply'
import { facilityOf, optionOf, resolveDispute, supplierOf } from '@/lib/domain/supply-disputes'
import { notify } from '@/components/nabdi/notify'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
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
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { InfoRows } from '@/components/portal/compositions/flow'
import { useSupplyText } from '../shared'

/** The supplier as the confirm names it (EN draws "Al Nukhba"; else the short name). */
export function useConfirmName() {
  const t = useTranslations('supply.disputes')
  const x = useSupplyText()
  return (supplier) => (supplier && t.has(`names.${supplier.id}`) ? t(`names.${supplier.id}`) : x.short(supplier))
}

/** decision: 'replace' | 'refund' | 'reject' | null (closed). */
export function ResolveDisputeDialog({ dispute, decision, open, onOpenChange }) {
  const t = useTranslations('supply.disputes')
  const x = useSupplyText()
  const router = useRouter()
  const confirmName = useConfirmName()
  const facility = useStore((s) => facilityOf(s, dispute))
  const supplier = useStore((s) => supplierOf(s, dispute))
  const week = useStore((s) => (dispute?.heldOnSettlement ? supplyWeek(s, dispute.heldOnSettlement) : null))
  // Keep the last decision while the dialog animates out.
  const [last, setLast] = React.useState(decision)
  if (decision && decision !== last) setLast(decision)
  const key = decision ?? last ?? 'replace'
  if (!dispute) return null

  const amount = x.money(dispute.held ?? dispute.amount ?? 0)
  const option = optionOf(dispute, key)
  const days = x.count('days', option?.days ?? 2)
  const supplierName = confirmName(supplier)
  const facilityName = x.pick(dispute.facilityName) || x.short(facility)
  const nextTransfer = week ? addDays(week.transferOn, 7) : null
  const body =
    key === 'replace'
      ? dispute.boxes?.damaged
        ? t('confirm.replace.bodyBoxes', { supplier: supplierName, boxes: x.num(dispute.boxes.damaged), days, amount })
        : t('confirm.replace.body', { supplier: supplierName, days, amount })
      : key === 'refund'
        ? t('confirm.refund.body', { amount, facility: facilityName, toFacility: x.to(facilityName), supplier: supplierName, day: x.weekday(nextTransfer) })
        : t('confirm.reject.body', { amount, supplier: supplierName, toSupplier: x.to(supplierName), day: x.weekday(week?.transferOn) })

  const confirm = () => {
    const res = resolveDispute({ disputeId: dispute.id, decision: key })
    if (!res) return notify.error(t('toast.error'))
    const kind = facility?.type && t.has(`toast.kind.${facility.type}`) ? t(`toast.kind.${facility.type}`) : t('toast.kind.other')
    notify.success(t('toast.title'), { description: t('toast.body', { kind }) })
    router.push('/supply/disputes')
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone={key === 'reject' ? 'destructive' : 'default'} data-testid="resolve-dispute-dialog" data-decision={key} onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`confirm.${key}.title`)}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('confirm.back')}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} data-tour="dialog-confirm">
            {t(`confirm.${key}.confirm`)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** attachment: { key, files, title, meta } (title / meta already worded). */
export function AttachmentDialog({ attachment, open, onOpenChange }) {
  const t = useTranslations('supply.disputes.attachments')
  if (!attachment) return null
  const rows = attachment.files.map((f, i) => ({ key: f, label: attachment.files.length > 1 ? `${t('file')} ${i + 1}` : t('file'), value: f, ltr: true }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="dispute-attachment-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{attachment.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{attachment.meta}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div data-slot="document-preview" className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg bg-muted px-4 text-center text-muted-foreground">
            <Icon name={attachment.key === 'photos' ? 'gallery' : 'document-text'} size={40} aria-hidden="true" />
            <span className="type-body-sm">{t('preview')}</span>
          </div>
          <InfoRows rows={rows} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('close')}</Button>
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

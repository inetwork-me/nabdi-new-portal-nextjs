'use client'

// Document check row + Documents card + Document viewer (WAVE0_MAP §9, §8 end; DS gaps 3, 4).
// Row (A 19:12730): py 12, gap 12, Separators between rows.
//   1. Icon tile 40 r10 `document-text` 20: primary-soft; warning-soft when missing; success-soft when confirmed
//      (supplier B 1028:3494); destructive-soft when returned.
//   2. Name (Label 16) over meta (Caption muted; destructive when missing or returned, e.g. «ما وصلت · طلبناها 7 رجب»).
//   3. Soft Badge: Success «مطابق» / "Verified" · Warning «ناقص» / "Missing" · Destructive «رجّعناه» / "Returned" ·
//      Success «متأكَّد منه» / "Verified" (supplier). Pending (supplier, not checked yet) has no badge.
//   4. Outline sm action: «شوف» + eye (verified, returned) · «اطلبه» + sms (missing) · «تأكّدت منه» (pending).
// Returned is NOT drawn in Figma (gap 3): built from the same DS parts, the meta line carries the note.
// Viewer (24:11925 / EN 28:25756): Dialog lg 720, header (title, description, close X), preview 300 high on muted r10
// with `document-text` 40 + «معاينة الملف · صفحة 1 من 1», four info rows, footer Outline «ارجعه بملاحظة» +
// Primary «مطابق» (primary rightmost). Below 768 the same content in a Bottom Sheet (ResponsiveDialog).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { FLOW_CARD, FlowCardHead, InfoRows, SeparatedList } from './info-rows'
import { FlowAction } from './role-gate'

const STATUS = {
  verified: { tone: 'primary', badge: 'success', badgeKey: 'verified', action: 'view' },
  missing: { tone: 'warning', badge: 'warning', badgeKey: 'missing', action: 'request', alertMeta: true },
  returned: { tone: 'destructive', badge: 'destructive', badgeKey: 'returned', action: 'view', alertMeta: true },
  confirmed: { tone: 'success', badge: 'success', badgeKey: 'confirmed', action: null },
  pending: { tone: 'primary', badge: null, badgeKey: null, action: 'markVerified' },
}

const ACTION_ICON = { view: 'eye', request: 'sms', markVerified: null }

/**
 * DocumentCheckRow. status: 'verified' | 'missing' | 'returned' | 'confirmed' | 'pending'. name, meta: strings or nodes
 * (wrap ids in <bdi dir="ltr">). icon: tile icon (default document-text). onView / onRequest / onMarkVerified: handlers
 * of the default action. action: override { label, icon, onClick, disabledReason } or null for none.
 * badgeLabel: override the badge text. data-tour: a guided-tour anchor on the row.
 */
export function DocumentCheckRow({ status = 'verified', name, meta, icon = 'document-text', onView, onRequest, onMarkVerified, action, badgeLabel, className, 'data-tour': tour }) {
  const t = useTranslations('portal.flow.docs')
  const s = STATUS[status] ?? STATUS.verified
  const handlers = { view: onView, request: onRequest, markVerified: onMarkVerified }
  const act =
    action === null
      ? null
      : action ?? (s.action ? { label: t(s.action), icon: ACTION_ICON[s.action], onClick: handlers[s.action] } : null)
  return (
    <div data-slot="document-row" data-status={status} className={cn('flex items-center gap-3 py-3', className)} data-tour={tour}>
      <IconTile icon={icon} tone={s.tone} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label text-foreground">{name}</span>
        {meta && <span className={cn('type-caption', s.alertMeta ? 'text-destructive' : 'text-muted-foreground')}>{meta}</span>}
      </div>
      {s.badge && <Badge variant={s.badge}>{badgeLabel ?? t(s.badgeKey)}</Badge>}
      {act && <FlowAction action={{ variant: 'outline', size: 'sm', ...act }} />}
    </div>
  )
}

/**
 * DocumentsCard. docs: [{ key, status, name, meta, icon, onView, onRequest, onMarkVerified, action, badgeLabel }].
 * title: default «المستندات · {done} من {total}» counting verified + confirmed (pass a string to override, e.g. the
 * supplier card's «المستندات»). footer: node under the rows (Alert, action group).
 */
export function DocumentsCard({ docs = [], title, footer, className, ...props }) {
  const t = useTranslations('portal.flow.docs')
  const done = docs.filter((d) => d.status === 'verified' || d.status === 'confirmed').length
  return (
    <Card data-slot="documents-card" className={cn(FLOW_CARD, 'gap-2', className)} {...props}>
      <FlowCardHead title={title ?? t('count', { done, total: docs.length })} />
      <div className="flex flex-col">
        <SeparatedList>
          {docs.map((d, i) => (
            <DocumentCheckRow key={d.key ?? i} {...d} />
          ))}
        </SeparatedList>
      </div>
      {footer}
    </Card>
  )
}

/**
 * DocumentViewerDialog. open / onOpenChange. title («السجل التجاري»), description («مجمع عيادات النخبة · رفعه فيصل
 * الشمري 7 رجب»). rows: [{ label, value, ltr }] (4 in Figma). page / pages: preview caption. onReturn: «ارجعه بملاحظة».
 * onVerify: «مطابق». verifyDisabledReason: role tooltip on the primary when the viewer can't verify.
 */
export function DocumentViewerDialog({ open, onOpenChange, title, description, rows = [], page = 1, pages = 1, onReturn, onVerify, verifyDisabledReason, mode }) {
  const t = useTranslations('portal.flow.viewer')
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} mode={mode}>
      <ResponsiveDialogContent size="lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description && <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div data-slot="document-preview" className="flex h-75 flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground max-md:h-56">
            <Icon name="document-text" size={40} aria-hidden="true" />
            <span className="type-body-sm">{t('preview', { page, pages })}</span>
          </div>
          <InfoRows rows={rows} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={onReturn}>
            {t('returnWithNote')}
          </Button>
          {verifyDisabledReason ? (
            <FlowAction action={{ label: t('verified'), disabledReason: verifyDisabledReason }} />
          ) : (
            <Button onClick={onVerify}>{t('verified')}</Button>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

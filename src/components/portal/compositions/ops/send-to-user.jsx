'use client'

// Send-to-user block (WAVE0_MAP §22, brief §6g; Message user A 39:12530 / EN 42:29795, Resolve ticket B 1009:6760 /
// EN 1014:20107). Never app-only: SMS · WhatsApp · Email · Nabdi app as Checkbox Choice Rows, one row of 4 (2×2 below
// md), reading order SMS first (AR: rightmost). Label «أرسلها عبر» (Label sm) above, Caption muted under.
// - A channel without a matching contact is DISABLED with its reason under the label, never hidden.
// - Contacts are masked (maskMobile / maskEmail) and kept LTR.
// - When exactly one of SMS / WhatsApp is on, it is locked (can't be unticked) with a tooltip saying why.
// ChannelChoices is the bare row set (also used by the ticket reply composer); SendToUserDialog wraps it in the DS
// Dialog (Bottom Sheet below md) with Outline «إلغاء» + Primary «أرسل الرسالة» (primary rightmost in AR).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from '@/components/nabdi/responsive-dialog'
import { USER_CHANNELS, hasTextChannel, lockedTextChannel, maskEmail, maskMobile } from './channels'

/**
 * Contacts → channel rows. contacts: { mobile, whatsapp (number; defaults to mobile, false = no WhatsApp), email,
 * hasApp }. → [{ key, detail, disabledReason }]. detail = masked contact (or null when showContacts is false).
 */
export function useUserChannels(contacts, { showContacts = true } = {}) {
  const t = useTranslations('portal.ops.send')
  return React.useMemo(() => {
    if (!contacts) return USER_CHANNELS.map((key) => ({ key }))
    const mobile = maskMobile(contacts.mobile)
    const wa = contacts.whatsapp === false ? '' : maskMobile(contacts.whatsapp ?? contacts.mobile)
    const email = maskEmail(contacts.email)
    const rows = {
      sms: { detail: mobile, reason: t('reason.noMobile') },
      whatsapp: { detail: wa, reason: t('reason.noWhatsapp') },
      email: { detail: email, reason: t('reason.noEmail') },
      app: { detail: contacts.hasApp ? t('appDetail') : '', reason: t('reason.noApp') },
    }
    return USER_CHANNELS.map((key) => ({
      key,
      detail: showContacts ? rows[key].detail || null : null,
      disabledReason: rows[key].detail ? null : rows[key].reason,
    }))
  }, [contacts, showContacts, t])
}

/**
 * The 4 channel rows. channels: from useUserChannels (or [{ key }] when no contacts are known).
 * value: string[] of ticked keys. onChange(next). neverAppOnly (default true): lock the last SMS / WhatsApp.
 * legend: text above (default «أرسلها عبر»; pass null to hide, e.g. inside the reply composer). caption: text under
 * (default «ما نرسل للمستخدم عبر التطبيق بس، دايم معه قناة ثانية.»; null hides it).
 */
export function ChannelChoices({ channels, value = [], onChange, neverAppOnly = true, legend, caption, className }) {
  const t = useTranslations('portal.ops')
  const id = React.useId()
  const rows = channels ?? USER_CHANNELS.map((key) => ({ key }))
  const available = (k) => !rows.find((r) => r.key === k)?.disabledReason
  const ticked = value.filter(available)
  const locked = neverAppOnly ? lockedTextChannel(ticked) : null
  const toggle = (key, on) => {
    if (!on && key === locked) return
    onChange?.(on ? [...new Set([...ticked, key])] : ticked.filter((k) => k !== key))
  }
  const legendText = legend === undefined ? t('send.legend') : legend
  const captionText = caption === undefined ? t('send.neverAppOnly') : caption

  return (
    <fieldset data-slot="channel-choices" className={cn('flex flex-col gap-3', className)}>
      {legendText ? <legend className="mb-3 type-label-sm text-foreground">{legendText}</legend> : <legend className="sr-only">{t('ticket.reply.channels')}</legend>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {rows.map((c) => {
          const cid = `${id}-${c.key}`
          const off = !!c.disabledReason
          const isLocked = c.key === locked
          const checked = !off && ticked.includes(c.key)
          const desc = off ? c.disabledReason : c.detail
          const box = (
            <Checkbox
              id={cid}
              checked={checked}
              disabled={off}
              aria-disabled={isLocked || undefined}
              aria-describedby={desc || isLocked ? `${cid}-d` : undefined}
              onCheckedChange={(v) => toggle(c.key, v === true)}
              className={cn(isLocked && 'cursor-not-allowed')}
            />
          )
          return (
            <div key={c.key} data-slot="channel-choice" data-disabled={off || undefined} data-locked={isLocked || undefined} className="flex min-h-11 items-start gap-3 md:min-h-0">
              <span className="flex h-(--lh-label-sm) items-center">{isLocked ? <SimpleTooltip label={t('send.keepOne')}>
                  {/* Tooltip on a wrapper: TooltipTrigger asChild would overwrite the checkbox's data-state. */}
                  <span className="inline-flex">{box}</span>
                </SimpleTooltip> : box}</span>
              <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5', off && 'opacity-50')}>
                <label htmlFor={cid} className={cn('type-label-sm text-foreground', off || isLocked ? 'cursor-not-allowed' : 'cursor-pointer')}>
                  {t(`channel.${c.key}`)}
                </label>
                {(desc || isLocked) && (
                  <span id={`${cid}-d`} className="type-caption text-muted-foreground">
                    {desc}
                    {isLocked && <span className="sr-only"> {t('send.keepOne')}</span>}
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>
      {captionText && <p className="type-caption text-muted-foreground">{captionText}</p>}
    </fieldset>
  )
}

/** Default selection: every available channel except Email (as drawn: SMS ✓ · WhatsApp ✓ · Email ☐ · App ✓). */
export function defaultUserChannels(channels) {
  return channels.filter((c) => !c.disabledReason && c.key !== 'email').map((c) => c.key)
}

/**
 * Message-user dialog (A 39:12530): title «راسل المستخدم», description (name · <bdi>U-20417</bdi>), children = the
 * page's fields (Subject Input, Message Textarea), then ChannelChoices. contacts as useUserChannels.
 * onSend({ channels }) → the page mocks the send (store + send log) and shows the toast.
 * open / onOpenChange (controlled) or trigger (uncontrolled). sendLabel / cancelLabel override the footer copy
 * (Resolve ticket: «حلّ وأبلغها»). caption: override the line under the channels («نسألها بعدها عن رضاها عن الحل.»).
 */
export function SendToUserDialog({ title, description, contacts, children, onSend, open, onOpenChange, trigger, sendLabel, cancelLabel, caption, mode = 'auto' }) {
  const t = useTranslations('portal.ops.send')
  const channels = useUserChannels(contacts)
  const [inner, setInner] = React.useState(false)
  const [picked, setPicked] = React.useState(() => defaultUserChannels(channels))
  const isOpen = open ?? inner
  const setOpen = (v) => {
    if (open === undefined) setInner(v)
    onOpenChange?.(v)
    if (!v) setPicked(defaultUserChannels(channels))
  }
  const canSend = hasTextChannel(picked)
  return (
    <ResponsiveDialog mode={mode} open={isOpen} onOpenChange={setOpen}>
      {trigger && <ResponsiveDialogTrigger asChild>{trigger}</ResponsiveDialogTrigger>}
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description ? <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription> : <ResponsiveDialogDescription className="sr-only">{title}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          {children}
          <ChannelChoices channels={channels} value={picked} onChange={setPicked} caption={caption} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{cancelLabel ?? t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!canSend}
            onClick={() => {
              onSend?.({ channels: picked })
              setOpen(false)
            }}
          >
            {sendLabel ?? t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

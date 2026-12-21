'use client'

// Send-to-user block (WAVE0_MAP §22, brief §6g; Message user A 39:12530 / EN 42:29795, Resolve ticket B 1009:6760 /
// EN 1014:20107). Never app-only: SMS · WhatsApp · Email · Nabdi app as Checkbox Choice Rows, one row of 4 (2×2 below
// md), reading order SMS first (AR: rightmost). Label «أرسلها عبر» (Label sm) above, Caption muted under.
// - A channel without a matching contact is DISABLED with its reason under the label, never hidden.
// - Contacts are masked (maskMobile / maskEmail) and kept LTR.
// - When exactly one of SMS / WhatsApp is on, it is locked (can't be unticked) with a tooltip saying why.
// - `required` channels (Resolve ticket: SMS + WhatsApp + app, brief §6e) are always ticked and locked the same way.
// - Lock tooltips sit on a wrapper span, never on the Checkbox (TooltipTrigger asChild overwrites its data-state).
// - 4 in a row only when the block is wide enough for the masked contacts on one line (container ≥ xl), else 2×2.
// ChannelChoices is the bare row set (also used by the ticket reply composer); SendToUserDialog wraps it in the DS
// Dialog (Bottom Sheet below md) with Outline «إلغاء» + Primary «أرسل الرسالة» (primary rightmost in AR).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldError } from '@/components/ui/field'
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

/** The ticked channels with the required ones added (only those available). */
export function withRequired(channels, value = [], required = []) {
  const rows = channels ?? USER_CHANNELS.map((key) => ({ key }))
  const available = (k) => rows.some((r) => r.key === k && !r.disabledReason)
  return [...new Set([...value, ...required])].filter(available)
}

/**
 * The 4 channel rows. channels: from useUserChannels (or [{ key }] when no contacts are known).
 * value: string[] of ticked keys. onChange(next). neverAppOnly (default true): lock the last SMS / WhatsApp.
 * required: keys that are always ticked and can't be unticked (e.g. ['sms', 'whatsapp', 'app'] for Resolve);
 * requiredReason: their tooltip (default «لازم تبقى هذي القناة هنا.»). error: message shown under the rows.
 * legend: text above (default «أرسلها عبر»; pass null to hide, e.g. inside the reply composer). caption: text under
 * (default «ما نرسل للمستخدم عبر التطبيق بس، دايم معه قناة ثانية.»; null hides it). keepOneReason: the lock tooltip of
 * the last SMS / WhatsApp (default «لازم تبقى رسالة نصية أو واتساب، ما نرسل عبر التطبيق بس.»; providers: the portal).
 * disabled: every row read-only (a role that can't send sees the same rows, greyed).
 * Rows may also hold `portal` (provider tickets: «بوابة المزود»).
 */
export function ChannelChoices({ channels, value = [], onChange, neverAppOnly = true, required = [], requiredReason, keepOneReason, disabled = false, error, legend, caption, className, tour }) {
  const t = useTranslations('portal.ops')
  const id = React.useId()
  const rows = channels ?? USER_CHANNELS.map((key) => ({ key }))
  const ticked = withRequired(rows, value, required)
  const locked = neverAppOnly ? lockedTextChannel(ticked) : null
  const lockReason = (key) => (required.includes(key) ? (requiredReason ?? t('send.required')) : key === locked ? (keepOneReason ?? t('send.keepOne')) : null)
  const toggle = (key, on) => {
    if (disabled || (!on && lockReason(key))) return
    onChange?.(on ? [...new Set([...ticked, key])] : ticked.filter((k) => k !== key))
  }
  const legendText = legend === undefined ? t('send.legend') : legend
  const captionText = caption === undefined ? t('send.neverAppOnly') : caption

  return (
    <fieldset data-slot="channel-choices" data-tour={tour} className={cn('@container flex flex-col gap-3', className)}>
      {legendText ? <legend className="mb-3 type-label-sm text-foreground">{legendText}</legend> : <legend className="sr-only">{t('ticket.reply.channels')}</legend>}
      <div className="grid grid-cols-2 gap-4 @xl:grid-cols-4">
        {rows.map((c) => {
          const cid = `${id}-${c.key}`
          const off = !!c.disabledReason
          const inert = off || disabled
          const reason = inert ? null : lockReason(c.key)
          const isLocked = !!reason
          const checked = !off && ticked.includes(c.key)
          const desc = off ? c.disabledReason : c.detail
          const isContact = !off && !!c.detail && c.key !== 'app' && c.key !== 'portal'
          const box = (
            <Checkbox
              id={cid}
              checked={checked}
              disabled={inert}
              aria-disabled={isLocked || undefined}
              aria-describedby={desc || isLocked ? `${cid}-d` : undefined}
              onCheckedChange={(v) => toggle(c.key, v === true)}
              className={cn(isLocked && 'cursor-not-allowed')}
            />
          )
          return (
            <div key={c.key} data-slot="channel-choice" data-channel={c.key} data-disabled={inert || undefined} data-locked={isLocked || undefined} className="flex min-h-11 items-start gap-3 md:min-h-0">
              <span className="flex h-(--lh-label-sm) items-center">{isLocked ? <SimpleTooltip label={reason}>
                  {/* Tooltip on a wrapper: TooltipTrigger asChild would overwrite the checkbox's data-state. */}
                  <span className="inline-flex">{box}</span>
                </SimpleTooltip> : box}</span>
              <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5', inert && 'opacity-50')}>
                <label htmlFor={cid} className={cn('type-label-sm text-foreground', inert || isLocked ? 'cursor-not-allowed' : 'cursor-pointer')}>
                  {t(`channel.${c.key}`)}
                </label>
                {(desc || isLocked) && (
                  <span id={`${cid}-d`} className="type-caption text-muted-foreground">
                    {isContact ? (
                      <bdi dir="ltr" className="whitespace-nowrap">
                        {desc}
                      </bdi>
                    ) : (
                      desc
                    )}
                    {isLocked && <span className="sr-only"> {reason}</span>}
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>
      {captionText && <p className="type-caption text-muted-foreground">{captionText}</p>}
      {error && <FieldError>{error}</FieldError>}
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
 * required / requiredReason: as ChannelChoices (Resolve: required={['sms', 'whatsapp', 'app']}).
 * Send is never disabled: with no SMS / WhatsApp it shows why under the channels and doesn't send.
 */
export function SendToUserDialog({ title, description, contacts, children, onSend, open, onOpenChange, trigger, sendLabel, cancelLabel, caption, required = [], requiredReason, mode = 'auto' }) {
  const t = useTranslations('portal.ops.send')
  const channels = useUserChannels(contacts)
  const [inner, setInner] = React.useState(false)
  const [picked, setPicked] = React.useState(() => defaultUserChannels(channels))
  const [tried, setTried] = React.useState(false)
  // Another user (new contacts) → start again from that user's default channels.
  const [prevContacts, setPrevContacts] = React.useState(contacts)
  if (contacts !== prevContacts) {
    setPrevContacts(contacts)
    setPicked(defaultUserChannels(channels))
    setTried(false)
  }
  const isOpen = open ?? inner
  const setOpen = (v) => {
    if (open === undefined) setInner(v)
    onOpenChange?.(v)
    if (!v) {
      setPicked(defaultUserChannels(channels))
      setTried(false)
    }
  }
  const sendTo = withRequired(channels, picked, required)
  const canSend = hasTextChannel(sendTo)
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
          <ChannelChoices
            tour="send-channels"
            channels={channels}
            value={picked}
            onChange={setPicked}
            required={required}
            requiredReason={requiredReason}
            caption={caption}
            error={tried && !canSend ? t('noTextChannel') : null}
          />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{cancelLabel ?? t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            data-tour="dialog-confirm"
            onClick={() => {
              setTried(true)
              if (!canSend) return
              onSend?.({ channels: sendTo })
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

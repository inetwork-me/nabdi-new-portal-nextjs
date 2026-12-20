'use client'

// Send-to-beneficiary block (WAVE0_MAP §4.16, brief §6f; file C 2009:7724 / EN 2011:16847). Never app-only.
// DS Dialog default (512), Bottom Sheet below md (responsive-dialog). Header: «أرسل لـ…» + «نرسلها من نبضي باسم جمعيتكم.»
// Body gap 16: «وش ترسل؟» DS Select (Bottom Sheet below md) · message preview (muted, radius lg, px 16 py 12) ·
// «القنوات» + 5 DS Choice Rows built from the beneficiary's contacts: SMS · WhatsApp · Email · Printed copy · Nabdi app.
// A channel without a matching contact is DISABLED with its reason (50%), never hidden. Contacts are masked inside an
// LTR embed (U+202A … U+202C) so «05•• ••• 237» never reverses in Arabic.
// Footer: Outline «إلغاء» + Primary «أرسل» (Arabic: primary rightmost; English: primary last).
// Send stays disabled until at least one non-app channel is ticked. onSend({ item, channels }); the caller mocks it.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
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
  useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'

export const SEND_CHANNEL_KEYS = ['sms', 'whatsapp', 'email', 'print', 'app']
const LRE = '‪'
const PDF = '‬'

/** "0501234237" / "+966501234237" → "05•• ••• 237" wrapped in an LTR embed. '' when there is no number. */
export function maskMobile(phone) {
  const d = String(phone ?? '').replace(/\D/g, '')
  if (d.length < 9) return ''
  const local = `0${d.startsWith('966') ? d.slice(3) : d.replace(/^0/, '')}`
  return `${LRE}${local.slice(0, 2)}•• ••• ${local.slice(-3)}${PDF}`
}

/** "mohammed@mail.com" → "m•••@mail.com" in an LTR embed. */
export function maskEmail(email) {
  const [user, domain] = String(email ?? '').split('@')
  if (!user || !domain) return ''
  return `${LRE}${user[0]}•••@${domain}${PDF}`
}

/**
 * Channel rows from the beneficiary: { mobile, whatsapp (number, defaults to mobile when whatsapp !== false),
 * email, hasApp, preferred: 'sms'|'whatsapp'|'email'|'app', gender: 'male'|'female' }.
 * → [{ key, available, description, defaultChecked }]. t = useTranslations('portal.records').
 */
export function buildBeneficiaryChannels(b = {}, t) {
  const g = { gender: b.gender === 'female' ? 'female' : 'male' }
  const wa = b.whatsapp === false ? '' : (b.whatsapp ?? b.mobile)
  const pref = (k) => b.preferred === k
  const rows = [
    { key: 'sms', available: !!maskMobile(b.mobile), contact: maskMobile(b.mobile), reason: t('send.reason.noMobile', g) },
    { key: 'whatsapp', available: !!maskMobile(wa), contact: maskMobile(wa), reason: t('send.reason.noWhatsapp', g) },
    { key: 'email', available: !!maskEmail(b.email), contact: maskEmail(b.email), reason: t('send.reason.noEmail', g) },
    { key: 'print', available: true, contact: t('send.printDesc', g) },
    { key: 'app', available: !!b.hasApp, contact: t('send.appDesc', g), reason: t('send.reason.noApp', g) },
  ]
  return rows.map((r) => ({
    key: r.key,
    available: r.available,
    description: !r.available ? r.reason : pref(r.key) ? t('send.preferred', g) : r.contact,
    defaultChecked: r.available && (pref(r.key) || r.key === 'sms'),
  }))
}

function useSendState({ beneficiary, items, defaultItem }) {
  const t = useTranslations('portal.records')
  const channels = React.useMemo(() => buildBeneficiaryChannels(beneficiary, t), [beneficiary, t])
  const [item, setItem] = React.useState(defaultItem ?? items?.[0]?.value)
  const [picked, setPicked] = React.useState(() => channels.filter((c) => c.defaultChecked).map((c) => c.key))
  const ticked = picked.filter((k) => channels.find((c) => c.key === k)?.available)
  const canSend = ticked.some((k) => k !== 'app') && !!item
  const toggle = (key, on) => setPicked((p) => (on ? [...new Set([...p, key])] : p.filter((k) => k !== key)))
  const reset = () => {
    setItem(defaultItem ?? items?.[0]?.value)
    setPicked(channels.filter((c) => c.defaultChecked).map((c) => c.key))
  }
  return { t, channels, item, setItem, ticked, canSend, toggle, reset }
}

function SendFields({ s, items, size }) {
  const id = React.useId()
  const { t } = s
  const current = items.find((i) => i.value === s.item)
  return (
    <>
      <div className="flex flex-col gap-1.5" data-tour="send-item">
        <Label htmlFor={`${id}-what`} className="type-label-sm text-foreground">
          {t('send.what')}
        </Label>
        <ResponsiveSelect
          id={`${id}-what`}
          size={size}
          value={s.item}
          onValueChange={s.setItem}
          options={items.map((i) => ({ value: i.value, label: i.label }))}
          title={t('send.what')}
          className="w-full"
        />
      </div>
      {current?.message && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-muted px-4 py-3" aria-live="polite">
          <span className="type-caption text-muted-foreground">{t('send.preview')}</span>
          <p className="type-body-sm text-foreground">{current.message}</p>
        </div>
      )}
      <fieldset className="flex flex-col gap-3" data-tour="send-channels">
        <legend className="mb-3 type-label-sm text-foreground">{t('send.channels')}</legend>
        {s.channels.map((c) => (
          <ChoiceRow
            key={c.key}
            label={t(`send.channel.${c.key}`)}
            description={c.description}
            disabled={!c.available}
            checked={c.available && s.ticked.includes(c.key)}
            onCheckedChange={(v) => s.toggle(c.key, v === true)}
            className="max-md:min-h-11"
          />
        ))}
      </fieldset>
      {!s.canSend && (
        <p className="type-caption text-muted-foreground" role="status">
          {t('send.needOne')}
        </p>
      )}
    </>
  )
}

function DialogInner({ s, items, onSend, onDone, name }) {
  const mobile = useResponsiveDialogIsMobile()
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{s.t('send.title', { name })}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{s.t('send.sub')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SendFields s={s} items={items} size={mobile ? 'xl' : 'default'} />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild>
          <Button variant="outline" data-tour="dialog-cancel">
            {s.t('send.cancel')}
          </Button>
        </ResponsiveDialogClose>
        <Button
          data-tour="dialog-confirm"
          disabled={!s.canSend}
          onClick={() => {
            onSend?.({ item: items.find((i) => i.value === s.item), channels: s.ticked })
            onDone?.()
          }}
        >
          {s.t('send.send')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/**
 * The dialog (Bottom Sheet below md).
 * beneficiary: { name (display, e.g. «محمد العنزي»), mobile, whatsapp, email, hasApp, preferred, gender }.
 * items: [{ value, label, message (preview text) }] for «وش ترسل؟»; defaultItem = value.
 * open / onOpenChange (controlled) or trigger (element, uncontrolled). onSend({ item, channels: string[] }).
 * mode: 'auto' | 'desktop' | 'mobile' (showcase only).
 */
export function SendToBeneficiary({ beneficiary, items = [], defaultItem, onSend, open, onOpenChange, trigger, mode = 'auto' }) {
  const s = useSendState({ beneficiary, items, defaultItem })
  const [inner, setInner] = React.useState(false)
  const isOpen = open ?? inner
  const setOpen = (v) => {
    if (open === undefined) setInner(v)
    onOpenChange?.(v)
    if (!v) s.reset()
  }
  return (
    <ResponsiveDialog mode={mode} open={isOpen} onOpenChange={setOpen}>
      {trigger && <ResponsiveDialogTrigger asChild>{trigger}</ResponsiveDialogTrigger>}
      <ResponsiveDialogContent size="default">
        <DialogInner s={s} items={items} onSend={onSend} onDone={() => setOpen(false)} name={beneficiary?.name} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/**
 * The same block inline (a card, no overlay): for the showcase frame and any page that shows it in place.
 * Same props as SendToBeneficiary minus the open state; onCancel for «إلغاء».
 */
export function SendToBeneficiaryPanel({ beneficiary, items = [], defaultItem, onSend, onCancel, className }) {
  const s = useSendState({ beneficiary, items, defaultItem })
  const locale = useLocale()
  const titleId = React.useId()
  return (
    <Card role="group" aria-labelledby={titleId} className={cn('gap-5 shadow-lg md:p-6', className)}>
      <div className="flex flex-col gap-1.5">
        <h3 id={titleId} className="type-title text-foreground">
          {s.t('send.title', { name: beneficiary?.name })}
        </h3>
        <p className="type-body-sm text-muted-foreground">{s.t('send.sub')}</p>
      </div>
      <div className="flex flex-col gap-4">
        <SendFields s={s} items={items} />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {primaryRightmost(
          [
            <Button key="cancel" variant="outline" onClick={() => (onCancel ? onCancel() : s.reset())}>
              {s.t('send.cancel')}
            </Button>,
            <Button key="send" disabled={!s.canSend} onClick={() => onSend?.({ item: items.find((i) => i.value === s.item), channels: s.ticked })}>
              {s.t('send.send')}
            </Button>,
          ],
          locale,
        )}
      </div>
    </Card>
  )
}

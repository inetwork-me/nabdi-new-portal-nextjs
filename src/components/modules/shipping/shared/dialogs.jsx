'use client'

// Shipment dialogs (C 1019:2818 overlays; WAVE8_MAP §9.1–9.2, §10, §15, lead decisions 4 + 8):
// - Notify the patient (Dialog 512, AR 1019:3027 / EN 1023:8755): the Send-to-user channel rows (ChannelChoices:
//   SMS ✓ · WhatsApp ✓ · Email ☐ · App ✓ — never app-only, missing contacts disabled with the reason) under «يوصل عن
//   طريق», the message Textarea pre-filled per shipment (notifyText; gender from the stored profile), footer Outline
//   «إلغاء» + Primary «أرسل» → Send-log rows + toast «انبلّغت المريضة · نصية وواتساب وإشعار التطبيق».
// - Open a ticket (Dialog 512, AR 1019:3211 / EN 1023:8840): «النوع» Select «شحن» + «المسؤول» Select «فريق التشغيل»
//   (team follows the class), «ملاحظة» Textarea + hint «مدة الرد 48 ساعة» → NB-T-2327 linked to the shipment → toast
//   «انفتحت التذكرة · NB-T-2327 · فريق التشغيل» with «شوف التذكرة».
// - Print waybill → toast «راحت البوليصة للطابعة · AWB 4471 2098 113» (no file, as drawn).
// Bottom Sheets below md (ResponsiveDialog). Dialogs close on Escape; focus starts on the dialog itself because the
// SMS / WhatsApp box can turn locked right after opening.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useStore } from '@/lib/store/use-store'
import { patientContacts } from '@/lib/domain/bookings'
import { userSexKey } from '@/lib/domain/users'
import { OWNER_TEAMS, TEAM_OF_CATEGORY, TICKET_CATEGORIES, ticketHref } from '@/lib/domain/tickets'
import { channelList, notifyError, notifyPatient, notifyText, openShipmentTicket, printWaybill, ticketNote } from '@/lib/domain/shipping'
import { notify } from '@/components/nabdi/notify'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { ChannelChoices, defaultUserChannels, useUserChannels } from '@/components/portal/compositions/ops'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useShipText } from './text'

const RLM = '‏'
const keepDialogFocus = (e) => {
  e.preventDefault()
  e.currentTarget?.focus?.()
}

/* ------------------------------------------------------------------ Notify the patient */

export function NotifyDialog({ shipment, open, onOpenChange }) {
  const t = useTranslations('shipping.detail.notify')
  const ts = useTranslations('portal.ops.send')
  const x = useShipText()
  const uid = React.useId()
  const state = useStore()
  const user = (state.data.users ?? []).find((u) => u.id === shipment?.userId) ?? null
  const contacts = React.useMemo(() => patientContacts(user), [user])
  const rows = useUserChannels(contacts)
  const defaults = React.useMemo(() => (shipment ? notifyText(state, shipment) : { ar: '', en: '' }), [state, shipment])
  const [channels, setChannels] = React.useState(() => defaultUserChannels(rows))
  const [text, setText] = React.useState('')
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setChannels(defaultUserChannels(rows))
      setText(x.pick(defaults))
      setTried(false)
    }
  }
  if (!shipment) return null
  const sendTo = channels.filter((k) => rows.some((r) => r.key === k && !r.disabledReason))
  const error = notifyError({ text, channels: sendTo })
  const send = () => {
    setTried(true)
    if (error) return
    const edited = text.trim() !== x.pick(defaults).trim()
    const res = notifyPatient({ shipmentId: shipment.id, channels: sendTo, text: edited ? text : defaults })
    onOpenChange(false)
    if (!res) return notify.error(t('error'))
    notify.success(t('toast', { sex: userSexKey(user) }), { description: x.pick(channelList(res.channels)) })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="shipping-notify" onOpenAutoFocus={keepDialogFocus}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('sub', { name: x.pick(user?.name), id: `${x.locale === 'ar' ? RLM : ''}${shipment.id}` })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <ChannelChoices channels={rows} value={sendTo} onChange={setChannels} legend={t('channels')} error={tried && error === 'channels' ? ts('noTextChannel') : null} />
          <Field data-invalid={tried && error === 'text' ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-text`}>{t('message')}</FieldLabel>
            <Textarea id={`${uid}-text`} dir="auto" value={text} onChange={(e) => setText(e.target.value)} className="min-h-28" aria-invalid={tried && error === 'text' ? true : undefined} />
            {tried && error === 'text' && <FieldError>{t('messageError')}</FieldError>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={send}>{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Open a ticket */

export function TicketDialog({ shipment, open, onOpenChange }) {
  const t = useTranslations('shipping.detail.openTicket')
  const td = useTranslations('data')
  const x = useShipText()
  const router = useRouter()
  const uid = React.useId()
  const state = useStore()
  const initial = React.useCallback(
    () => ({ category: 'shipping', team: TEAM_OF_CATEGORY.shipping, note: shipment ? x.pick(ticketNote(state, shipment)) : '' }),
    [shipment, state, x],
  )
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initial())
      setTried(false)
    }
  }
  if (!shipment) return null
  const noteMissing = !form.note.trim()
  const ltr = (id) => `${x.locale === 'ar' ? RLM : ''}${id}`
  const confirm = () => {
    setTried(true)
    if (noteMissing) return
    const res = openShipmentTicket({ shipmentId: shipment.id, category: form.category, team: form.team, note: form.note.trim() })
    onOpenChange(false)
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), {
      description: `${ltr(res.id)} · ${td(`ticketTeam.${res.team}`)}`,
      action: { label: t('view'), onClick: () => router.push(ticketHref({ id: res.id })) },
    })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="shipping-ticket">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub', { id: ltr(shipment.id), order: ltr(shipment.orderRef) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${uid}-class`}>{t('class')}</FieldLabel>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v, team: TEAM_OF_CATEGORY[v] ?? f.team }))}>
                <SelectTrigger id={`${uid}-class`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TICKET_CATEGORIES.map((k) => (
                    <SelectItem key={k} value={k}>
                      {td(`ticketClassShort.${k}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor={`${uid}-team`}>{t('owner')}</FieldLabel>
              <Select value={form.team} onValueChange={(v) => setForm((f) => ({ ...f, team: v }))}>
                <SelectTrigger id={`${uid}-team`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OWNER_TEAMS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {td(`ticketTeam.${k}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field data-invalid={tried && noteMissing ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${uid}-note`} dir="auto" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="min-h-24" aria-describedby={`${uid}-note-hint`} aria-invalid={tried && noteMissing ? true : undefined} />
            {tried && noteMissing ? <FieldError>{t('noteError')}</FieldError> : <FieldDescription id={`${uid}-note-hint`}>{t('noteHint')}</FieldDescription>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={confirm}>{t('confirm')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ hook: the three shipment actions */

/** → { notify(), ticket(), print(), dialogs } for one shipment (the page and the Late ⋯ share them). */
export function useShipmentActions(shipment) {
  const t = useTranslations('shipping.detail.print')
  const [open, setOpen] = React.useState(null)
  const print = () => {
    const res = printWaybill({ shipmentId: shipment?.id })
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: res.waybill })
  }
  const dialogs = (
    <>
      <NotifyDialog shipment={shipment} open={open === 'notify'} onOpenChange={(v) => setOpen(v ? 'notify' : null)} />
      <TicketDialog shipment={shipment} open={open === 'ticket'} onOpenChange={(v) => setOpen(v ? 'ticket' : null)} />
    </>
  )
  return { notify: () => setOpen('notify'), ticket: () => setOpen('ticket'), print, dialogs }
}

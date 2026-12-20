'use client'

// Noof conversation overlays (C 1022:3566; WAVE8_MAP §9.7, §9.8, §9.11, §10, §15). Footers: Outline «إلغاء» + Primary
// (the DS footer puts the primary rightmost in Arabic, last in English). Escape closes every one.
//   TakeOverAlert      Alert 440 «تمسكين المحادثة؟» → takeOver → toast «مسكتي المحادثة · نوف واقفة · NF-88213» → onDone.
//   HandBackAlert      Alert 440 «ترجّعين المحادثة لنوف؟» (names every open linked ticket) → handBack → toast «رجعت
//                      المحادثة لنوف · NF-88213» → Handed over.
//   CreateTicketDialog Dialog 512 «سوّ تذكرة»: النوع (default from the handover rule) · المسؤول (team, default from the
//                      class) · ملاحظة (required; NF-88213 = the drawn note) → createNoofTicket → toast «انسوّت التذكرة ·
//                      NB-T-2327 · فريق المالية» with «افتح التذكرة» (→ /bookings/tickets/[id]).
// Arabic copy follows the acting admin (isShe) and the user (stored gender).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { shallowEqual, useStore } from '@/lib/store/use-store'
import { useCurrentUser } from '@/lib/domain/session'
import { ticketHref } from '@/lib/domain/tickets'
import {
  OWNER_TEAMS,
  TEAM_OF_CATEGORY,
  createNoofTicket,
  handBack,
  noofTicketError,
  openConversationTickets,
  takeOver,
  ticketClassFor,
} from '@/lib/domain/noof'
import { notify } from '@/components/nabdi/notify'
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { useNoofText } from '../shared'

/** Bidi-isolated id inside a sentence (LTR inside Arabic). */
export const iso = (id) => `⁦${id}⁩`
const DRAWN = 'NF-88213'

const userOfSel = (c) => (s) => (c ? ((s.data.users ?? []).find((u) => u.id === c.userId) ?? null) : null)

export function TakeOverAlert({ conversation: c, open, onOpenChange, onDone }) {
  const t = useTranslations('noof.conversations')
  const tn = useTranslations('noof.actions')
  const x = useNoofText()
  const me = useCurrentUser()
  const user = useStore(React.useMemo(() => userOfSel(c), [c]))
  const sex = x.adminSex(me?.id)
  const taken = React.useRef(false)
  const confirm = () => {
    const res = takeOver({ conversationId: c?.id })
    if (!res) return notify.error(t('toasts.error'))
    taken.current = true
    notify.success(t('toasts.taken', { sex }), { description: t('toasts.takenBody', { id: iso(c.id) }) })
    onDone?.(c)
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        size="confirm"
        data-testid="noof-take-over-alert"
        onEscapeKeyDown={() => onOpenChange(false)}
        // After «امسكها» the trigger is replaced by «رجّعها لنوف»: focus the composer, the next thing the admin does.
        onCloseAutoFocus={(e) => {
          if (!taken.current) return
          taken.current = false
          e.preventDefault()
          const go = (n = 0) => {
            const el = document.querySelector('[data-slot="take-over-composer"] textarea')
            if (el) el.focus()
            else if (n < 10) requestAnimationFrame(() => go(n + 1))
          }
          go()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('dialogs.takeOver.title', { sex })}</AlertDialogTitle>
          <AlertDialogDescription>{t('dialogs.takeOver.body', { sex, name: x.first(user?.name), admin: x.first(me?.name) })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tn('cancel')}</AlertDialogCancel>
          <AlertDialogAction data-testid="noof-take-over-confirm" onClick={confirm}>
            {t('dialogs.takeOver.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function HandBackAlert({ conversation: c, open, onOpenChange }) {
  const t = useTranslations('noof.conversations')
  const tn = useTranslations('noof.actions')
  const x = useNoofText()
  const router = useRouter()
  const me = useCurrentUser()
  const user = useStore(React.useMemo(() => userOfSel(c), [c]))
  const ticketIds = useStore((s) => (c ? openConversationTickets(s, c).map((tk) => tk.id) : []), shallowEqual)
  const sex = x.adminSex(me?.id)
  const ids = ticketIds.map(iso).join(t('dialogs.handBack.and'))
  const confirm = () => {
    const res = handBack({ conversationId: c?.id })
    if (!res) return notify.error(t('toasts.error'))
    notify.success(t('toasts.handedBack'), { description: t('toasts.handedBackBody', { id: iso(c.id) }) })
    router.push('/noof?tab=handed-over')
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="noof-hand-back-alert" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('dialogs.handBack.title', { sex })}</AlertDialogTitle>
          <AlertDialogDescription>{t('dialogs.handBack.body', { name: x.first(user?.name), count: ticketIds.length, ids })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tn('cancel')}</AlertDialogCancel>
          <AlertDialogAction data-testid="noof-hand-back-confirm" onClick={confirm}>
            {t('dialogs.handBack.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Labelled DS Select. */
function SelectField({ id, label, value, onChange, options }) {
  return (
    <Field className="min-w-0 flex-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ResponsiveSelect id={id} value={value} onValueChange={onChange} options={options} title={label} />
    </Field>
  )
}

export function CreateTicketDialog({ conversation: c, open, onOpenChange }) {
  const t = useTranslations('noof.conversations.dialogs.ticket')
  const tt = useTranslations('noof.conversations.toasts')
  const tn = useTranslations('noof.actions')
  const x = useNoofText()
  const router = useRouter()
  const uid = React.useId()
  const user = useStore(React.useMemo(() => userOfSel(c), [c]))
  const init = React.useCallback(() => {
    const category = ticketClassFor(c)
    const note = c?.id === DRAWN ? t('noteDrawn', { sex: x.userSex(user) }) : x.pick(c?.topic)
    return { category, team: TEAM_OF_CATEGORY[category] ?? 'support', note }
  }, [c, t, x, user])
  const [form, setForm] = React.useState(init)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(init())
      setTried(false)
    }
  }
  if (!c) return null
  const error = noofTicketError(form)
  const pickClass = (category) => setForm((f) => ({ ...f, category, team: TEAM_OF_CATEGORY[category] ?? f.team }))
  const submit = () => {
    setTried(true)
    if (error) return
    const res = createNoofTicket({ conversationId: c.id, ...form })
    onOpenChange(false)
    if (!res) return notify.error(tt('error'))
    notify.success(tt('ticket'), {
      description: tt('ticketBody', { id: iso(res.id), team: x.team(res.team) }),
      action: { label: tn('openTicket'), onClick: () => router.push(ticketHref(res)) },
    })
  }
  const classes = ['payment', 'noof', 'shipping', 'provider'].map((k) => ({ value: k, label: x.ticketClass(k) }))
  const teams = OWNER_TEAMS.map((k) => ({ value: k, label: x.team(k) }))
  const sub = c.bookingId ? t('sub', { id: iso(c.id), booking: iso(c.bookingId) }) : t('subNoBooking', { id: iso(c.id) })
  const noteError = tried && error === 'note' ? t('noteError') : null
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="noof-ticket-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{sub}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="flex gap-4 max-sm:flex-col">
            <SelectField id={`${uid}-class`} label={t('class')} value={form.category} onChange={pickClass} options={classes} />
            <SelectField id={`${uid}-team`} label={t('owner')} value={form.team} onChange={(team) => setForm((f) => ({ ...f, team }))} options={teams} />
          </div>
          <Field data-invalid={Boolean(noteError) || undefined}>
            <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${uid}-note`} value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} aria-invalid={Boolean(noteError) || undefined} className="min-h-24" />
            {noteError ? <FieldError>{noteError}</FieldError> : <FieldDescription>{t('hint')}</FieldDescription>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{tn('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button data-testid="noof-ticket-confirm" onClick={submit}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

'use client'

// Noof › Settings tab body (`/noof?tab=settings`; AR C 1021:2090 · EN 1025:11289; WAVE8_MAP §4.4, §9.9–9.10, §10,
// §12.7, §12.9, §14.2–14.3, §14.20, §15, §17.1). Rendered by the Noof page (builder B) under its tabs row:
//
//   const settings = useNoofSettingsActions()          // state + the tab's page actions
//   <NoofTabsRow tab="settings" actions={settings.actions} />
//   <NoofSettingsTab controller={settings} />
//
// Page actions (AR reading order): Primary «احفظ الإعدادات» tick-circle (disabled until a rule or hour changed; role
// noof.rules) · Outline «أضف معلومة» add (→ Add knowledge; role noof.knowledge). Roles without the right see them
// disabled with the role tooltip; the switches / hour Selects / «عدّل» follow the same rights.
// Main col (start, 736): «الأجوبة والمعلومات» (4 most recently edited, «عدّل» each, footer «148 معلومة · 4 تظهر هنا»
// computed) · «متى تحوّل نوف لموظف» (4 Choice Row switches) · «أوقات الموظفين» (two DS Selects per group, half hours).
// Side col (end, 360): «التحويل لواتساب» info rows · «آخر تغيير» (the audit entry noofSettings.lastChangeId points to,
// AU-20884 with the seed; «شوف سجل التدقيق» opens it), stretched so both columns end together.
// Save → Alert 440 «تحفظ قواعد التحويل؟» with the sentence from the real diff (+ Warning when the emergency rule goes
// off) → «احفظ» → saveNoofSettings (audit, area shipping · section noof) → toast «انحفظت القواعد · للمحادثات
// الجديدة» → stays on Settings, the Last change card shows the new entry.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  HOUR_GROUPS,
  HOUR_OPTIONS,
  KNOWLEDGE_SHOWN,
  RULE_KEYS,
  hoursError,
  knowledgeRows,
  knowledgeTotal,
  lastRulesChange,
  noofSettings,
  noofSettingsDiff,
  noofSettingsSentence,
  saveNoofSettings,
} from '@/lib/domain/noof-settings'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { InfoRows } from '@/components/portal/compositions/growth/parts'
import { RoleBlocked } from '@/components/portal/compositions/flow/role-gate'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { KnowledgeDialog } from './knowledge-dialog'
import { useNoofSettingsAccess } from './access'
import { Ltr, useNoofSettingsText } from './text'
import { auditLogHref } from '@/lib/domain/audit-log'

const selKnowledge = (s) => s.data.noofKnowledge
const selAudit = (s) => s.data.audit

/**
 * The Settings tab state + its page actions (PageActions shape). Call it in the page that renders the tabs row and
 * pass the result to <NoofSettingsTab controller={…} />.
 * → { actions, draft, diff, invalid, setRule(key, on), setHour(group, index, value), knowledge, openKnowledge(item?),
 *     closeKnowledge(), confirming, setConfirming, save(), access }
 */
export function useNoofSettingsActions() {
  const tp = useTranslations('pages.noof.actions')
  const t = useTranslations('noof.settings.toast')
  const access = useNoofSettingsAccess()
  const stored = useStore(noofSettings)
  const [edits, setEdits] = React.useState(null) // { rules, hours } once something was touched
  const [knowledge, setKnowledge] = React.useState(null) // { item } while the dialog is open (item null = add)
  const [confirming, setConfirming] = React.useState(false)

  const draft = edits ?? { rules: stored?.rules ?? {}, hours: stored?.hours ?? {} }
  const diff = noofSettingsDiff(stored, draft)
  const invalid = hoursError(draft.hours)
  const canRules = access.allowed('noof.rules')

  const setRule = (key, on) => setEdits((e) => ({ ...(e ?? draft), rules: { ...(e ?? draft).rules, [key]: Boolean(on) } }))
  const setHour = (group, index, value) =>
    setEdits((e) => {
      const base = e ?? draft
      const pair = [...(base.hours[group] ?? [])]
      pair[index] = value
      return { ...base, hours: { ...base.hours, [group]: pair } }
    })

  const save = () => {
    const res = saveNoofSettings(draft)
    setConfirming(false)
    if (!res) return notify.error(t('error'))
    setEdits(null)
    notify.success(t('rulesTitle'), { description: t('rulesBody') })
  }

  const actions = {
    secondary: {
      label: tp('addKnowledge'),
      icon: 'add',
      onClick: () => setKnowledge({ item: null }),
      disabledReason: access.reason('noof.knowledge') ?? undefined,
    },
    primary: {
      label: tp('saveSettings'),
      icon: 'tick-circle',
      onClick: () => setConfirming(true),
      disabled: !canRules || diff.empty || Boolean(invalid),
      disabledReason: access.reason('noof.rules') ?? undefined,
    },
  }

  return {
    actions,
    draft,
    diff,
    invalid,
    setRule,
    setHour,
    knowledge,
    openKnowledge: (item = null) => setKnowledge({ item }),
    closeKnowledge: () => setKnowledge(null),
    confirming,
    setConfirming,
    save,
    access,
  }
}

/** controller = useNoofSettingsActions() from the page; without it the tab keeps its own state (no page actions). */
export function NoofSettingsTab({ controller, className }) {
  return controller ? <SettingsBody c={controller} className={className} /> : <StandaloneSettings className={className} />
}

function StandaloneSettings({ className }) {
  const c = useNoofSettingsActions()
  return <SettingsBody c={c} className={className} />
}

function SettingsBody({ c, className }) {
  const hydrated = useHydrated()
  const rootRef = React.useRef(null)
  if (!hydrated) return <LoadingCard />
  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      data-slot="noof-settings-tab"
      data-dirty={!c.diff.empty || undefined}
      className={`outline-none ${className ?? 'grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]'}`}
    >
      <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
        <KnowledgeCard c={c} />
        <RulesCard c={c} />
        <HoursCard c={c} />
      </div>
      <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
        <WhatsAppCard />
        <LastChangeCard className="lg:flex-1" />
      </div>
      <KnowledgeDialog open={Boolean(c.knowledge)} item={c.knowledge?.item ?? null} onOpenChange={(o) => !o && c.closeKnowledge()} />
      <SaveRulesAlert c={c} rootRef={rootRef} />
    </div>
  )
}

/* ------------------------------------------------------------------ main column */

function KnowledgeCard({ c }) {
  const t = useTranslations('noof.settings.knowledge')
  const tc = useTranslations('noof.categories')
  const x = useNoofSettingsText()
  const items = useStore(selKnowledge)
  const rows = React.useMemo(() => knowledgeRows({ data: { noofKnowledge: items } }), [items])
  const total = knowledgeTotal({ data: { noofKnowledge: items } })
  const reason = c.access.reason('noof.knowledge')
  return (
    <GroupCard title={t('title')} data-slot="noof-knowledge" className="gap-0 md:gap-0">
      {rows.length ? (
        <ul className="mt-4 flex flex-col">
          {rows.map((k, i) => {
            const question = x.pick(k.question)
            const edit = (
              <Button variant="outline" size="sm" className="max-lg:min-h-11" disabled={Boolean(reason)} onClick={() => c.openKnowledge(k)} aria-label={t('editLabel', { question })}>
                {t('edit')}
              </Button>
            )
            return (
              <li key={k.id} data-row={k.id}>
                {i > 0 && <Separator />}
                <div className="flex min-h-[78px] items-center gap-4 py-3">
                  <IconTile icon="document-text" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="type-label text-foreground">{question}</span>
                    <span className="type-body-sm text-muted-foreground">{t('meta', { category: tc(k.category), date: x.day(k.editedAt) })}</span>
                  </div>
                  {reason ? (
                    <RoleBlocked reason={reason} label={t('edit')}>
                      {edit}
                    </RoleBlocked>
                  ) : (
                    edit
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-4 type-body-sm text-muted-foreground">{t('empty')}</p>
      )}
      <p data-testid="knowledge-total" className="mt-3 type-caption text-muted-foreground">
        {t('footer', { total: total.toLocaleString('en-US'), shown: Math.min(rows.length, KNOWLEDGE_SHOWN) })}
      </p>
    </GroupCard>
  )
}

function RulesCard({ c }) {
  const t = useTranslations('noof.settings.rules')
  const tr = useTranslations('noof.rules')
  const can = c.access.allowed('noof.rules')
  return (
    <GroupCard title={t('title')} data-slot="noof-rules" data-tour="noof-rules" className="gap-0 md:gap-0">
      <div className="mt-4 flex flex-col">
        {RULE_KEYS.map((k, i) => (
          <React.Fragment key={k}>
            {i > 0 && <Separator className="my-3" />}
            <ChoiceRow
              control="switch"
              data-rule={k}
              label={tr(k)}
              description={t(`descriptions.${k}`)}
              checked={Boolean(c.draft.rules?.[k])}
              onCheckedChange={(on) => c.setRule(k, on)}
              disabled={!can}
              controlProps={{ 'data-testid': `rule-${k}` }}
            />
          </React.Fragment>
        ))}
      </div>
    </GroupCard>
  )
}

function HoursCard({ c }) {
  const t = useTranslations('noof.settings.hours')
  const x = useNoofSettingsText()
  const uid = React.useId()
  const can = c.access.allowed('noof.rules')
  const fromOptions = HOUR_OPTIONS.filter((h) => h !== '24:00').map((h) => ({ value: h, label: x.hour(h) }))
  const toOptions = HOUR_OPTIONS.filter((h) => h !== '00:00').map((h) => ({ value: h, label: x.hour(h) }))
  return (
    <GroupCard title={t('title')} data-slot="noof-hours">
      <div className="grid gap-4 md:grid-cols-2">
        {HOUR_GROUPS.map((g) => {
          const [from, to] = c.draft.hours?.[g] ?? []
          const group = t(`groups.${g}`)
          const bad = c.invalid === g
          return (
            <div key={g} role="group" aria-labelledby={`${uid}-${g}`} data-hours={g} className="flex min-w-0 flex-col gap-1.5">
              <Label id={`${uid}-${g}`}>{group}</Label>
              <div className="flex items-center gap-2">
                <ResponsiveSelect
                  value={from}
                  onValueChange={(v) => c.setHour(g, 0, v)}
                  options={fromOptions}
                  aria-label={t('fromLabel', { group })}
                  title={t('fromLabel', { group })}
                  disabled={!can}
                  invalid={bad}
                  className="min-w-0 flex-1"
                />
                <span className="shrink-0 type-body-sm text-muted-foreground">{t('to')}</span>
                <ResponsiveSelect
                  value={to}
                  onValueChange={(v) => c.setHour(g, 1, v)}
                  options={toOptions}
                  aria-label={t('toLabel', { group })}
                  title={t('toLabel', { group })}
                  disabled={!can}
                  invalid={bad}
                  className="min-w-0 flex-1"
                />
              </div>
              {bad && <FieldError>{t('error')}</FieldError>}
            </div>
          )
        })}
      </div>
      <p className="type-caption text-muted-foreground">{t('caption')}</p>
    </GroupCard>
  )
}

/* ------------------------------------------------------------------ side column */

function WhatsAppCard() {
  const t = useTranslations('noof.settings.whatsapp')
  const s = useStore(noofSettings)
  const w = s?.whatsapp ?? {}
  const rows = [
    { key: 'number', label: t('number'), value: <Ltr>{w.number ?? '—'}</Ltr> },
    { key: 'status', label: t('status'), value: w.status === 'connected' ? t('connected') : t('disconnected') },
    { key: 'staff', label: t('staff'), value: t('staffValue', { online: w.staffOnline ?? 0, total: w.staffTotal ?? 0 }) },
  ]
  return (
    <GroupCard title={t('title')} data-slot="noof-whatsapp">
      <InfoRows rows={rows} />
    </GroupCard>
  )
}

function LastChangeCard({ className }) {
  const t = useTranslations('noof.settings.lastChange')
  const x = useNoofSettingsText()
  const settings = useStore(noofSettings)
  const audit = useStore(selAudit)
  const entry = React.useMemo(() => lastRulesChange({ data: { audit, noofSettings: settings } }), [audit, settings])
  const action = entry ? (
    <Button variant="link" size="sm" asChild className="px-0 max-lg:min-h-11">
      <Link href={recordHref('audit', entry)} data-testid="last-change-audit">
        {t('audit')}
      </Link>
    </Button>
  ) : null
  const rows = entry
    ? [
        { key: 'change', label: t('change'), value: x.pick(entry.change) },
        { key: 'by', label: t('by'), value: x.pick(entry.by?.name) || '—' },
        { key: 'from', label: t('from'), value: x.dayYear(entry.appliesFrom) },
      ]
    : []
  return (
    <GroupCard title={t('title')} action={action} data-slot="noof-last-change" data-audit={entry?.id} className={className}>
      {entry ? <InfoRows rows={rows} /> : <p className="type-body-sm text-muted-foreground">{t('none')}</p>}
    </GroupCard>
  )
}

/* ------------------------------------------------------------------ Save rules alert (C 1022:4074) */

function SaveRulesAlert({ c, rootRef }) {
  const t = useTranslations('noof.settings.save')
  const x = useNoofSettingsText()
  const sentence = x.pick(noofSettingsSentence(c.diff))
  return (
    <AlertDialog open={c.confirming && !c.diff.empty} onOpenChange={c.setConfirming}>
      <AlertDialogContent
        size="confirm"
        data-testid="noof-rules-confirm"
        onEscapeKeyDown={() => c.setConfirming(false)}
        // After a save the Save button turns disabled: don't hand focus back to it (as Shipping Settings).
        onCloseAutoFocus={(e) => {
          if (c.diff.empty) {
            e.preventDefault()
            rootRef?.current?.focus()
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription data-testid="noof-rules-sentence">{t('body', { change: sentence })}</AlertDialogDescription>
          {c.diff.emergencyOff && (
            <Alert variant="warning" data-testid="noof-emergency-warning">
              <AlertDescription>{t('emergencyWarning')}</AlertDescription>
            </Alert>
          )}
          <Button variant="link" size="sm" asChild className="self-start px-0">
            <Link href={auditLogHref('noof-handover')} target="_blank" rel="noopener noreferrer">
              {t('audit')}
            </Link>
          </Button>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={() => c.setConfirming(false)}>
            {t('back')}
          </Button>
          <AlertDialogAction onClick={c.save} data-testid="noof-rules-save">
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

'use client'

// Audit entry `/settings/audit/[id]` (AU-20917: AR A 48:6525 · EN 53:14493; WAVE9_MAP §3.1, §15 "Entry page for every
// entry"). Crumbs «الرئيسية › الإعدادات › سجل التدقيق (→ Audit log) › AU-20917»; the side nav with Audit log active.
// Action: Outline «افتح ملف المزود» `hospital` → the changed record (audit-log.js auditTargetAction: provider · charity ·
// user · refund · settlement · zone · rules · notifications · supply · admin · settings sections; exports have none).
// A role that can't open the target sees it disabled with «دورك ما يفتح {module}».
// Main 848, one column: Alert Info «التغيير ينطبق على {appliesTo} من {date}. {earlier} اللي قبلها تبقى على {before}.»
// (no appliesTo → no alert) · Card «التغيير» (البند · قبل · بعد · يطبّق من «1 شعبان 1448 · 9 يناير 2027» · ينطبق على ·
// السبب · ملاحظة; empty rows hide) · Card «مين ومتى» (بواسطة «هند السالم · المدير المالي» · الوقت · الجهاز · عنوان IP)
// · Card «السجل» timeline (stored steps, else «سوّاها {who}» + «يبدأ التطبيق»; future steps = the empty dot).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { roleTitle } from '@/lib/domain/settings-team'
import { useAccess, useCurrentUser } from '@/lib/domain/session'
import { auditAlert, auditEntry, auditItem, auditTargetAction, auditTimeline } from '@/lib/domain/audit-log'
import { canOpenPath } from '@/components/portal/session/access'
import { InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { MODULES, matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { SettingsFrame } from '@/components/modules/settings/team'
import { useSettingsText } from './text'

/** Wait one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

/** Target icon: the module's sidebar icon (provider → hospital, as drawn). */
const TARGET_ICON = { settings: 'setting-2' }
const targetIcon = (module) => TARGET_ICON[module] ?? MODULES[module]?.icon ?? 'export'

/** The entry's Outline target action (PageActions `secondary`), disabled when the role can't open it. */
function useTargetAction(entry) {
  const t = useTranslations('settings.audit.entry')
  const tp = useTranslations('pages')
  const x = useSettingsText()
  const me = useCurrentUser()
  const matrix = useStore((s) => s.data.roleMatrix)
  const target = entry ? auditTargetAction(entry) : null
  if (!target) return null
  const path = String(target.href).split('?')[0]
  const open = canOpenPath(me?.role ?? 'super', path, me?.id, matrix)
  const moduleName = target.module && tp.has(`${target.module}.title`) ? tp(`${target.module}.title`) : x.pick(target.label)
  return {
    label: x.pick(target.label),
    icon: targetIcon(target.module),
    href: open ? target.href : undefined,
    disabledReason: open ? undefined : t('deny', { module: moduleName }),
  }
}

export function AuditEntryPage() {
  const { sections } = useAccess()
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('audit', pathname) ?? []
  const entry = useStore((s) => (id ? auditEntry(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const target = useTargetAction(entry)
  // Crumbs «الرئيسية › الإعدادات › سجل التدقيق (→ the list) › AU-20917» (the frame links the section crumb).
  const crumbs = [{ label: entry?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!entry) body = <RecordNotFound id={id} back="/settings/audit" />
  else body = <EntryView entry={entry} />

  return (
    <SettingsFrame section="audit" sections={sections} crumbs={crumbs} actions={entry && target ? { secondary: target } : null} data-entry={entry?.id}>
      {body}
    </SettingsFrame>
  )
}

/** «المدفوعات الجديدة بس» → «المدفوعات»; "New payments only" → "Earlier payments". */
function earlierSentence(entry, t, x) {
  const before = x.pick(entry.before)
  if (!before || !['commission', 'fee', 'limit'].includes(entry.kind)) return null
  const ar = /^(\S+) الجديدة بس$/.exec(entry.appliesTo?.ar ?? '')?.[1]
  const en = /^New (.+) only$/i.exec(entry.appliesTo?.en ?? '')?.[1]
  const what = x.locale === 'ar' ? ar : en && `Earlier ${en}`
  return what ? t('earlier', { what, before }) : null
}

function EntryView({ entry }) {
  const t = useTranslations('settings.audit.entry')
  const x = useSettingsText()
  const alert = auditAlert(entry)
  let alertText = null
  if (alert) {
    const appliesTo = x.locale === 'ar' ? x.pick(alert.appliesTo) : x.pick(alert.appliesTo).replace(/^./, (c) => c.toLowerCase())
    alertText = [alert.from ? t('alert', { appliesTo, date: x.hijri(alert.from) }) : t('alertNow', { appliesTo }), earlierSentence(entry, t, x)].filter(Boolean).join(' ')
  }
  const item = auditItem(entry)
  const change = [
    item && { key: 'item', label: t('item'), value: x.pick(item) },
    entry.before != null && { key: 'before', label: t('before'), value: x.pick(entry.before) },
    entry.after != null && { key: 'after', label: t('after'), value: x.pick(entry.after) },
    entry.appliesFrom && { key: 'from', label: t('appliesFrom'), value: x.twin(entry.appliesFrom) },
    entry.appliesTo && { key: 'to', label: t('appliesTo'), value: x.pick(entry.appliesTo) },
    entry.reason && { key: 'reason', label: t('reason'), value: x.pick(entry.reason) },
    entry.note && { key: 'note', label: t('note'), value: x.pick(entry.note) },
  ].filter(Boolean)
  // «ريم الحربي · مشرفة عامة»: the role title in the actor's gender (A 48:6525 «name · role title»).
  const role = entry.by?.role ? roleTitle(entry.by.role, entry.by.id) : null
  const who = [
    { key: 'by', label: t('by'), value: role ? t('byRole', { name: x.pick(entry.by?.name), role: x.pick(role) }) : x.pick(entry.by?.name) || '—' },
    { key: 'time', label: t('time'), value: x.stamp(entry.at) },
    entry.device && { key: 'device', label: t('device'), value: x.pick(entry.device) },
    entry.ip && { key: 'ip', label: t('ip'), value: entry.ip, ltr: true },
  ].filter(Boolean)
  const steps = auditTimeline(entry).map((s, i) => ({ key: i, title: x.pick(s.text), desc: x.step(s.at), state: s.done ? 'done' : 'future' }))

  return (
    <div data-slot="audit-entry" data-entry={entry.id} className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      {alertText && (
        <Alert variant="info" data-slot="audit-entry-alert">
          <AlertDescription>{alertText}</AlertDescription>
        </Alert>
      )}
      <InfoCard title={t('change')} rows={change} className="h-auto" data-slot="audit-entry-change" />
      <InfoCard title={t('who')} rows={who} className="h-auto" data-slot="audit-entry-who" />
      {steps.length > 0 && <ActivityTimelineCard title={t('activity')} steps={steps} className="h-auto" data-slot="audit-entry-activity" />}
    </div>
  )
}

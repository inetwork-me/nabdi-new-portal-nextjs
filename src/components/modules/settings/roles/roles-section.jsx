'use client'

// Settings › Roles & permissions `/settings/roles` (A 46:5114 / EN 53:10455; WAVE9_MAP §2.2, §9.5, §10, §12.2, §15,
// lead decisions 1–2).
// Page actions: Primary «احفظ التغييرات» `tick-circle` (disabled until a cell changed; role roles.matrix → disabled with
// «المشرف العام بس يغيّر الصلاحيات») + Outline «تراجع» while there are unsaved cells (gap).
// Body: the portal RolesMatrix (Info Alert «التعديل يطبّق من لحظة الحساب…», 12 areas × 8 roles, super column locked with
// its tooltip, legend) rendering the store matrix `data.roleMatrix`; cells editable for the super admin only (read-only
// roles get the legend without «اضغط أي خانة…» and a caption). Unsaved cells → caption «غيّرت 1 خانة…».
// Save → Alert 440 «تحفظ الصلاحيات؟» with the sentence from the diff («التسويق صار يشوف التقارير. يطبّق الحين على لمى
// القحطاني، وينحفظ في سجل التدقيق.») + «شوف سجل التدقيق» → «احفظ» → store matrix + audit (applies now: sidebars, role
// views and every can() follow) → toast «انحفظت الصلاحيات · تطبّق الحين» (stays on Roles).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useHydrated } from '@/lib/store/use-store'
import { ADMIN_AREAS, ADMIN_ROLE_CELLS, ROLES } from '@/lib/domain/roles'
import { matrixDiff, matrixDiffSummary, saveRoleMatrix } from '@/lib/domain/settings-team'
import { useStore } from '@/lib/store/use-store'
import { notify } from '@/components/nabdi/notify'
import { RolesMatrix } from '@/components/portal/compositions/records/roles-matrix'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { SettingsFrame } from '../team/frame'
import { useTeamAccess, useTeamText } from '../team/text'
import { auditLogHref } from '@/lib/domain/audit-log'

/** The full matrix: the store's cells with the edits on top. */
const merge = (base, edits) => Object.fromEntries(ADMIN_AREAS.map((a) => [a.key, Object.fromEntries(ROLES.map((r) => [r, edits[a.key]?.[r] ?? base[a.key]?.[r] ?? 'none']))]))
const NO_ADMINS = []
const adminsOf = (s) => s.data.admins ?? NO_ADMINS
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export function RolesSection({ section = 'roles', sections }) {
  const t = useTranslations('settings.roles')
  const tp = useTranslations('pages.settings.actions')
  const x = useTeamText()
  const access = useTeamAccess()
  const hydrated = useHydrated()
  // matrixDiffSummary reads data.admins only: subscribe to that, not to every store write.
  const admins = useStore(adminsOf)
  const stored = access.matrix
  const [edits, setEdits] = React.useState({})
  const [confirming, setConfirming] = React.useState(false)
  const draft = React.useMemo(() => merge(stored, edits), [stored, edits])
  const diff = React.useMemo(() => matrixDiff(stored, draft), [stored, draft])
  const canEdit = access.allowed('roles.matrix')

  // The matrix hands back the whole grid; keep only the cells that differ from the store.
  const onChange = (next) => {
    const out = {}
    for (const a of ADMIN_AREAS)
      for (const r of ROLES) {
        const v = next[a.key]?.[r]
        if (v !== undefined && !same(v, stored[a.key]?.[r])) (out[a.key] ??= {})[r] = v
      }
    setEdits(out)
  }

  const save = () => {
    const res = saveRoleMatrix({ next: draft })
    setConfirming(false)
    if (!res) return notify.error(t('error'))
    setEdits({})
    notify.success(t('toast'), { description: t('toastBody') })
  }

  const actions = {
    secondary: diff.length && canEdit ? { label: t('discard'), icon: 'undo', onClick: () => setEdits({}) } : undefined,
    primary: { label: tp('saveChanges'), icon: 'tick-circle', onClick: () => setConfirming(true), disabled: !diff.length, disabledReason: access.reason('roles.matrix') ?? undefined },
  }

  const summary = diff.length ? matrixDiffSummary({ data: { admins } }, diff) : null
  const change = summary ? summary.clauses.map((c) => x.pick(c)).join(x.locale === 'ar' ? '، ' : '; ') : ''

  return (
    <SettingsFrame section={section} sections={sections ?? access.sections} slot="settings-roles" data-dirty={diff.length > 0 || undefined} actions={actions}>
      {!hydrated ? (
        <LoadingCard />
      ) : (
        <>
          <RolesMatrix cells={ADMIN_ROLE_CELLS} value={draft} onChange={onChange} editable={canEdit} legend={canEdit ? undefined : t('legendReadOnly')} />
          {diff.length > 0 && (
            <p data-slot="roles-dirty" role="status" className="type-caption text-warning-soft-foreground">
              {t('dirty', { n: diff.length })}
            </p>
          )}
          {!canEdit && <p className="type-caption text-muted-foreground">{t('readOnly')}</p>}
        </>
      )}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent size="confirm" data-testid="save-matrix" onEscapeKeyDown={() => setConfirming(false)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('save.title')}</AlertDialogTitle>
            <AlertDialogDescription>{summary?.names ? t('save.body', { change, names: x.pick(summary.names) }) : t('save.bodyNobody', { change })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref('roles')}>{t('save.audit')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t('save.back')}
            </Button>
            <AlertDialogAction onClick={save}>{t('save.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsFrame>
  )
}

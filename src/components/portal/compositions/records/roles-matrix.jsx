'use client'

// Roles matrix (WAVE0_MAP §16, DS gap 6; Settings › Roles & permissions A 46:5114 AR / 53:10455 EN).
// Info Alert on top, then a bordered card (radius xl) holding a custom grid (not DS Table):
//   head row `muted`, h48: «القسم» (area column 222, px 16) then 8 role columns of 78 (px 4, centred), Label sm muted.
//   12 area rows with Separators (py 12): area Body sm; cells TEXT values:
//     full «كامل» / Full → Label sm primary · view «عرض» / View → Body sm · none «—» → muted · or a limit text
//     («لين 500», «تجهيز», «اعتماد», «التحويلات») → Body sm.
//   The super admin column (locked) shows `lock` 14 in its head with a tooltip and is never editable.
// Legend caption under the card. Editable cells open a DS Dropdown Menu (Full / View / — and the original limit).
// Below 1024 the grid scrolls sideways; the area column stays put (sticky at the logical start).
// V1.5: footnoted cells (roles.js CELL_NOTES / cellNote) add their mark («عرض*», auditor × «تتبّع الزيارات المنزلية»,
// A 89:22628) and the legend gets « · * بدون الموقع المباشر، خط السير والملخص بس.» (46:5698 / EN 53:10725).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ADMIN_ROLES, ADMIN_AREAS, ADMIN_ROLE_CELLS, cellNote } from '@/lib/domain/roles'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const pick = (v, locale) => (v && typeof v === 'object' && !React.isValidElement(v) ? v[locale] : v)
const LEVELS = ['full', 'view', 'none']
const isLevel = (v) => LEVELS.includes(v)

export { ADMIN_ROLES, ADMIN_AREAS, ADMIN_ROLE_CELLS }

/** The cell's footnote mark («*») + the note for screen readers; nothing on «—». */
function NoteMark({ note, locale }) {
  if (!note) return null
  return (
    <>
      <span aria-hidden="true">{note.mark}</span>
      <span className="sr-only">{` (${pick(note.note, locale)})`}</span>
    </>
  )
}

function CellText({ value, locale, t, note }) {
  const marked = Boolean(note) && value !== 'none'
  const mark = marked ? <NoteMark note={note} locale={locale} /> : null
  if (value === 'full')
    return (
      <span className="type-label-sm text-primary" data-note={marked ? note.mark : undefined}>
        {t('full')}
        {mark}
      </span>
    )
  if (value === 'view')
    return (
      <span className="type-body-sm text-foreground" data-note={marked ? note.mark : undefined}>
        {t('view')}
        {mark}
      </span>
    )
  if (value === 'none')
    return (
      <span className="type-body-sm text-muted-foreground">
        <span aria-hidden="true">{t('none')}</span>
        <span className="sr-only">{t('noAccess')}</span>
      </span>
    )
  return (
    <span className="type-body-sm whitespace-nowrap text-foreground" dir="auto">
      {pick(value, locale)}
      {mark}
    </span>
  )
}

/**
 * areas / roles: [{ key, label {ar,en} | string, locked? }] (defaults: the Figma sample).
 * cells: { [areaKey]: { [roleKey]: 'full' | 'view' | 'none' | { ar, en } } }. value / onChange: controlled overrides
 * in the same shape. editable: cells become menu buttons. note / legend: override the Alert / caption (null hides).
 */
export function RolesMatrix({
  areas = ADMIN_AREAS,
  roles = ADMIN_ROLES,
  cells = ADMIN_ROLE_CELLS,
  value,
  onChange,
  editable = false,
  note,
  legend,
  className,
}) {
  const t = useTranslations('portal.ops.roles')
  const locale = useLocale()
  const [inner, setInner] = React.useState({})
  const state = value ?? inner
  const cellOf = (a, r) => state[a.key]?.[r.key] ?? cells[a.key]?.[r.key] ?? 'none'
  const setCell = (a, r, v) => {
    const next = { ...state, [a.key]: { ...state[a.key], [r.key]: v } }
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  const label = (v) => (isLevel(v) ? (v === 'none' ? t('noAccess') : t(v)) : pick(v, locale))
  // Guided tours (flow 22): the first editable cell of the first area is `roles-matrix-cell`.
  const tourRole = roles.find((r) => !r.locked)
  const noteText = note === undefined ? t('note') : note
  // Footnotes of the cells on show (one per distinct mark), appended to the legend as Figma draws it.
  const notes = [...new Map(areas.flatMap((a) => roles.map((r) => cellNote(a.key, r.key))).filter(Boolean).map((n) => [n.mark, n])).values()]
  const baseLegend = legend === undefined ? t('legend') : legend
  const legendText = baseLegend && notes.length ? [String(baseLegend).replace(/\.\s*$/, ''), ...notes.map((n) => `${n.mark} ${pick(n.note, locale)}`)].join(' · ') : baseLegend

  return (
    <div data-slot="roles-matrix" className={cn('flex flex-col gap-4', className)}>
      {noteText && (
        <Alert variant="info">
          <AlertDescription>{noteText}</AlertDescription>
        </Alert>
      )}
      <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-max border-collapse">
          <caption className="sr-only">{legendText}</caption>
          <thead>
            <tr className="h-12 bg-muted">
              <th scope="col" className="sticky start-0 z-10 w-[222px] bg-muted px-4 text-start type-label-sm text-muted-foreground">
                {t('area')}
              </th>
              {roles.map((r) => (
                <th key={r.key} scope="col" className="w-[78px] px-1 text-center type-label-sm whitespace-nowrap text-muted-foreground">
                  {r.locked ? (
                    <SimpleTooltip label={t('locked')}>
                      <span tabIndex={0} className="inline-flex items-center gap-1 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                        <Icon name="lock" size={14} aria-hidden="true" />
                        {pick(r.label, locale)}
                        <span className="sr-only">. {t('locked')}</span>
                      </span>
                    </SimpleTooltip>
                  ) : (
                    pick(r.label, locale)
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {areas.map((a) => (
              <tr key={a.key} className="border-t border-border">
                <th scope="row" className="sticky start-0 z-10 bg-card px-4 py-3 text-start type-body-sm font-normal text-foreground">
                  {pick(a.label, locale)}
                </th>
                {roles.map((r) => {
                  const v = cellOf(a, r)
                  const original = cells[a.key]?.[r.key]
                  if (!editable || r.locked)
                    return (
                      <td key={r.key} className="px-1 py-3 text-center">
                        <CellText value={v} locale={locale} t={t} note={cellNote(a.key, r.key)} />
                      </td>
                    )
                  const options = [...LEVELS, ...(original && !isLevel(original) ? ['custom'] : [])]
                  const current = isLevel(v) ? v : 'custom'
                  return (
                    <td key={r.key} className="px-1 py-1.5 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            data-tour={a === areas[0] && r === tourRole ? 'roles-matrix-cell' : undefined}
                            aria-label={t('cell', { area: pick(a.label, locale), role: pick(r.label, locale), value: label(v) })}
                            className="inline-flex min-h-9 w-full items-center justify-center rounded-md px-1 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:min-h-11"
                          >
                            <CellText value={v} locale={locale} t={t} note={cellNote(a.key, r.key)} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="center">
                          <DropdownMenuRadioGroup value={current} onValueChange={(k) => setCell(a, r, k === 'custom' ? original : k)}>
                            {options.map((k) => (
                              <DropdownMenuRadioItem key={k} value={k}>
                                {k === 'custom' ? pick(original, locale) : k === 'none' ? `${t('none')} ${t('noAccess')}` : t(k)}
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {legendText && <p data-slot="roles-matrix-legend" className="type-caption text-muted-foreground">{legendText}</p>}
    </div>
  )
}

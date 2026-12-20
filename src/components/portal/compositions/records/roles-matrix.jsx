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
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { SimpleTooltip } from '@/components/ui/tooltip'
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

/** Settings › Roles: the 8 roles, reading order (Figma 46:5114 / 53:10455). */
export const ADMIN_ROLES = [
  { key: 'super', locked: true, label: { ar: 'مشرف عام', en: 'Super admin' } },
  { key: 'ops', label: { ar: 'العمليات', en: 'Operations' } },
  { key: 'support', label: { ar: 'الدعم', en: 'Support' } },
  { key: 'finance', label: { ar: 'المالية', en: 'Finance' } },
  { key: 'financeMgr', label: { ar: 'المدير المالي', en: 'Finance mgr' } },
  { key: 'marketing', label: { ar: 'التسويق', en: 'Marketing' } },
  { key: 'supply', label: { ar: 'التوريد', en: 'Supply' } },
  { key: 'auditor', label: { ar: 'مدقق', en: 'Auditor' } },
]

/** The 12 areas (rows), reading order. */
export const ADMIN_AREAS = [
  { key: 'users', label: { ar: 'المستخدمين', en: 'Users' } },
  { key: 'providers', label: { ar: 'المزودين والجمعيات', en: 'Providers & charities' } },
  { key: 'bookings', label: { ar: 'الحجوزات والتذاكر', en: 'Bookings & tickets' } },
  { key: 'refunds', label: { ar: 'المبالغ المستردة', en: 'Refunds' } },
  { key: 'settlements', label: { ar: 'التسويات', en: 'Settlements' } },
  { key: 'commissions', label: { ar: 'العمولات والنقاط', en: 'Commissions & points' } },
  { key: 'growth', label: { ar: 'البانرات والإشعارات', en: 'Banners and notifications' } },
  { key: 'shipping', label: { ar: 'الشحن ونوف', en: 'Shipping & Noof' } },
  { key: 'supply', label: { ar: 'نبضي للتوريد', en: 'Nabdi Supply' } },
  { key: 'reports', label: { ar: 'التقارير', en: 'Reports' } },
  { key: 'team', label: { ar: 'الفريق والإعدادات', en: 'Team & settings' } },
  { key: 'audit', label: { ar: 'سجل التدقيق', en: 'Audit log' } },
]

const F = 'full'
const V = 'view'
const N = 'none'
/** Figma cells, role order as ADMIN_ROLES. Limits are text values. */
export const ADMIN_ROLE_CELLS = Object.fromEntries(
  Object.entries({
    users: [F, V, F, V, V, N, N, V],
    providers: [F, F, V, V, V, N, N, V],
    bookings: [F, F, F, V, V, N, N, V],
    refunds: [F, N, { ar: 'لين 500', en: 'Up to 500' }, { ar: 'لين 2,000', en: 'Up to 2,000' }, F, N, N, V],
    settlements: [F, N, N, { ar: 'تجهيز', en: 'Prepare' }, { ar: 'اعتماد', en: 'Approve' }, N, N, V],
    commissions: [F, N, N, V, F, N, N, V],
    growth: [F, N, N, N, N, F, N, V],
    shipping: [F, F, { ar: 'التحويلات', en: 'Handovers' }, N, N, N, N, V],
    supply: [F, N, N, V, V, N, F, V],
    reports: [F, N, N, F, F, N, N, V],
    team: [F, N, N, N, N, N, N, V],
    audit: [F, N, N, N, V, N, N, V],
  }).map(([area, row]) => [area, Object.fromEntries(ADMIN_ROLES.map((r, i) => [r.key, row[i]]))]),
)

function CellText({ value, locale, t }) {
  if (value === 'full') return <span className="type-label-sm text-primary">{t('full')}</span>
  if (value === 'view') return <span className="type-body-sm text-foreground">{t('view')}</span>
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
  const noteText = note === undefined ? t('note') : note
  const legendText = legend === undefined ? t('legend') : legend

  return (
    <div data-slot="roles-matrix" className={cn('flex flex-col gap-4', className)}>
      {noteText && (
        <Alert variant="info">
          <AlertDescription>{noteText}</AlertDescription>
        </Alert>
      )}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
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
                        <CellText value={v} locale={locale} t={t} />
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
                            aria-label={t('cell', { area: pick(a.label, locale), role: pick(r.label, locale), value: label(v) })}
                            className="inline-flex min-h-9 w-full items-center justify-center rounded-md px-1 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:min-h-11"
                          >
                            <CellText value={v} locale={locale} t={t} />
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
      {legendText && <p className="type-caption text-muted-foreground">{legendText}</p>}
    </div>
  )
}

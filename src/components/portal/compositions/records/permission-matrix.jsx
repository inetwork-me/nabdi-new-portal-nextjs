'use client'

// Permission matrix + role cards (WAVE0_MAP §4.14; file C Roles 2016:1260 → cards 2016:1562, matrix 2016:1613 /
// EN 2019:6586). Custom frame, not DS Table: card 1px border, radius xl, px 24 py 8, no shadow.
// Head row py 12: «الصلاحية» Label sm muted at the start, then 5 role columns 112 wide (Label sm foreground, centred).
// Group title row pt 16 pb 4 (Label 16 primary) + Separator; perm rows py 12, Body sm label, Separators between.
// Cell: tick-circle 20 success · minus 20 muted · note Caption muted («إذا عضو» / «غير مالي»).
// Below 1024 the table scrolls sideways and the label column stays put (sticky at the logical start).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { CHARITY_PERMISSION_GROUPS, CHARITY_ROLES } from './charity-permissions'

const pick = (v, locale) => (v && typeof v === 'object' && !React.isValidElement(v) ? v[locale] : v)

function MatrixCell({ value, t }) {
  if (value === true)
    return (
      <span className="inline-flex items-center justify-center">
        <Icon name="tick-circle" size={20} className="text-success" aria-hidden="true" />
        <span className="sr-only">{t('matrix.can')}</span>
      </span>
    )
  if (value === 'member' || value === 'nonMoney')
    return <span className="type-caption whitespace-nowrap text-muted-foreground">{t(`matrix.${value}`)}</span>
  return (
    <span className="inline-flex items-center justify-center">
      <Icon name="minus" size={20} className="text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">{t('matrix.cannot')}</span>
    </span>
  )
}

/**
 * groups (default CHARITY_PERMISSION_GROUPS): [{ key, label {ar,en}, rows: [{ key, label {ar,en}, cells: { [roleKey]: true|false|'member'|'nonMoney' } }] }]
 * roles (default CHARITY_ROLES): [{ key, label {ar,en} }]. caption: sr-only table caption.
 */
export function PermissionMatrix({ groups = CHARITY_PERMISSION_GROUPS, roles = CHARITY_ROLES, caption, className }) {
  const locale = useLocale()
  const t = useTranslations('portal.records')
  const sticky = 'max-lg:sticky max-lg:start-0 max-lg:z-10 max-lg:bg-card'

  return (
    <div data-slot="permission-matrix" className={cn('rounded-xl border border-border bg-card px-6 py-2 max-md:px-4', className)}>
      <div className="overflow-x-auto" role="region" aria-label={caption ?? t('matrix.caption')} tabIndex={0}>
        <table className="w-full min-w-[760px] border-collapse lg:table-fixed">
          <caption className="sr-only">{caption ?? t('matrix.caption')}</caption>
          <colgroup>
            <col className="max-lg:w-[200px]" />
            {roles.map((r) => (
              <col key={r.key} className="w-28" />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={cn('py-3 pe-3 text-start type-label-sm text-muted-foreground', sticky)}>
                {t('matrix.permission')}
              </th>
              {roles.map((r) => (
                <th key={r.key} scope="col" className="px-1 py-3 text-center type-label-sm text-foreground">
                  {pick(r.label, locale)}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.key}>
              <tr className="border-b border-border">
                <th scope="colgroup" colSpan={roles.length + 1} className="p-0 text-start">
                  <span className={cn('block pt-4 pb-1 type-label text-primary', 'max-lg:sticky max-lg:start-0 max-lg:w-fit')}>
                    {pick(g.label, locale)}
                  </span>
                </th>
              </tr>
              {g.rows.map((r, i) => (
                <tr key={r.key} className={cn(i < g.rows.length - 1 && 'border-b border-border')}>
                  <th scope="row" className={cn('py-3 pe-3 text-start type-body-sm font-normal text-foreground', sticky)}>
                    {pick(r.label, locale)}
                  </th>
                  {roles.map((role) => (
                    <td key={role.key} className="px-1 py-3 text-center align-middle">
                      <MatrixCell value={r.cells?.[role.key]} t={t} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  )
}

/**
 * Role card (2016:1563…1593): tile 40 (primary-soft), name Label, desc Caption muted, user count Label sm primary.
 * role: { icon, label {ar,en}|string, desc {ar,en}|string }. count: number of users. Equal height in a grid row.
 */
export function RoleCard({ role, count, className }) {
  const locale = useLocale()
  const t = useTranslations('portal.records')
  return (
    <Card data-slot="role-card" className={cn('h-full gap-2 p-4 shadow-none md:p-4', className)}>
      <IconTile icon={role.icon} />
      <h3 className="type-label text-foreground">{pick(role.label, locale)}</h3>
      <p className="type-caption text-muted-foreground">{pick(role.desc, locale)}</p>
      {count != null && (
        <p className="mt-auto type-label-sm text-primary">{t('role.users', { count, n: String(count) })}</p>
      )}
    </Card>
  )
}

/** Five per row at 1440 (gap 16); 3 per row at 768, 2 below md. counts: { [roleKey]: number }. */
export function RoleCards({ roles = CHARITY_ROLES, counts = {}, className }) {
  return (
    <ul className={cn('grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5', className)}>
      {roles.map((r) => (
        <li key={r.key} className="min-w-0">
          <RoleCard role={r} count={counts[r.key]} />
        </li>
      ))}
    </ul>
  )
}

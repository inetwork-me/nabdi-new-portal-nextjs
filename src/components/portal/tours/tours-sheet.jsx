'use client'

// «كل الجولات (N)» (Main brief §6j; ported from charity-portal-web @ f97c7a8 / the Provider Portal tours-sheet.jsx): DS Sheet from the logical end with the
// description, the user's tours grouped by module (TOUR_MODULES order), each row = TourRow.
// TourRow is shared with the Help card: icon · title · summary · «3 دقايق · 5 خطوات» · role badges (with the scope word
// for partial roles) · «خلصتها» Badge Success when done · Outline «ابدأ» / «كمّل» (running) / «عيدها» (done).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { IconTile } from '@/components/portal/icon-tile'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useRoleBadges } from './tour-host'

/** row: tourCard row { key, minutes, steps, roles, done, pending }. */
export function TourRow({ row, onStart, disabled, className }) {
  const t = useTranslations('tours.card')
  const tt = useTranslations('tours')
  const badges = useRoleBadges()(row.roles)
  const title = tt(`${row.key}.title`)
  const summary = tt.has(`${row.key}.summary`) ? tt(`${row.key}.summary`) : null
  const action = row.pending ? t('resume') : row.done ? t('replay') : t('start')
  return (
    <div data-tour-row={row.key} className={cn('flex min-h-11 items-start gap-3 py-3', className)}>
      <IconTile icon="video" tone={row.done ? 'success' : 'primary'} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="type-label-sm text-foreground">{title}</span>
          {row.done && <Badge variant="success">{t('done')}</Badge>}
        </div>
        {summary && <p className="type-body-sm text-muted-foreground">{summary}</p>}
        <span className="type-caption text-muted-foreground">{t('meta', { minutes: row.minutes, steps: row.steps })}</span>
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label={tt('ui.rolesLabel')}>
            {badges.map((b) => (
              <li key={b.key}>
                <Badge variant="secondary">{b.label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 max-lg:min-h-11"
        disabled={disabled}
        onClick={() => onStart(row.key)}
        aria-label={`${action} · ${title}`}
        data-testid={`tour-start-${row.key}`}
      >
        {action}
      </Button>
    </div>
  )
}

/** groups: tourCard.groups [{ module, tours: rows }]; total: N. */
export function ToursSheet({ open, onOpenChange, groups, total, onStart, disabled }) {
  const t = useTranslations('tours.card')
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{t('allTours', { n: String(total) })}</SheetTitle>
          <SheetDescription>{t('sheetDesc')}</SheetDescription>
        </SheetHeader>
        <SheetBody className="gap-6">
          {groups.map((g) => (
            <section key={g.module} aria-labelledby={`tours-${g.module}`} className="flex flex-col">
              <h3 id={`tours-${g.module}`} className="pb-1 type-label text-foreground">
                {t(`modules.${g.module}`)}
              </h3>
              <ul className="flex flex-col">
                {g.tours.map((row) => (
                  <li key={row.key}>
                    <Separator />
                    <TourRow row={row} onStart={onStart} disabled={disabled} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

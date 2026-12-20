'use client'

// Side section nav (WAVE0_MAP §20; Supply B 1025:55 / EN 1036:6768, Settings A 46:4376 / 46:5114, 768 picker A 48:7937).
// ≥1024: a card on the logical start (w 248, p 12, gap 4, radius xl, border, no shadow) of items:
//   h44, px 12 / py 10, gap 12, icon 20 muted, Body sm; count = Badge Secondary Soft at the logical end.
//   Active: `accent` fill, Label 16 in primary, icon primary, h48.
// <1024: Field «القسم» / "Section" + the DS Select (ResponsiveSelect: Bottom Sheet below md).
// Items: [{ key, label, icon, count?, href? }]. Controlled by `value` + `onValueChange`; with `href` the items
// navigate (next-intl Link) and the Select routes too.
// wrap: long labels wrap to two lines instead of truncating (Supply EN «Unified / catalogue», B 1036:12460; WAVE6 review
// M5); rows then grow from h44 / h48 to fit. Off by default, so other navs render as before.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link, useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'

const ITEM =
  'flex w-full min-w-0 items-center gap-3 rounded-md px-3 text-start outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50'

function NavItem({ item, active, onSelect, wrap }) {
  const content = (
    <>
      {item.icon && <Icon name={item.icon} size={20} className={active ? 'text-primary' : 'text-muted-foreground'} />}
      <span className={cn('min-w-0 flex-1', wrap ? 'break-words whitespace-normal' : 'truncate', active ? 'type-label text-primary' : 'type-body-sm text-foreground')}>{item.label}</span>
      {item.count != null && item.count !== 0 && (
        <Badge variant="secondary" className="shrink-0 tabular-nums">
          {item.count}
        </Badge>
      )}
    </>
  )
  const shared = {
    'data-slot': 'section-nav-item',
    'data-active': active,
    'aria-current': active ? 'page' : undefined,
    className: cn(ITEM, wrap ? (active ? 'min-h-12 py-1.5 bg-accent' : 'min-h-11 py-1.5 hover:bg-accent/60') : active ? 'h-12 bg-accent' : 'h-11 hover:bg-accent/60'),
  }
  if (item.href)
    return (
      <Link href={item.href} {...shared}>
        {content}
      </Link>
    )
  return (
    <button type="button" onClick={() => onSelect(item.key)} {...shared}>
      {content}
    </button>
  )
}

/** label: nav aria-label and the 768 field label (default «القسم» / "Section"). */
export function SectionNav({ items = [], value, onValueChange, label, wrap = false, className, ...props }) {
  const t = useTranslations('portal.ops.sectionNav')
  const router = useRouter()
  const id = React.useId()
  const text = label ?? t('section')
  const choose = (key) => {
    const it = items.find((i) => i.key === key)
    if (it?.href) router.push(it.href)
    onValueChange?.(key)
  }
  return (
    <div data-slot="section-nav" className={cn('lg:w-62 lg:shrink-0', className)} {...props}>
      <nav aria-label={text} className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3 max-lg:hidden">
        {items.map((i) => (
          <NavItem key={i.key} item={i} active={i.key === value} onSelect={choose} wrap={wrap} />
        ))}
      </nav>
      <div className="flex flex-col gap-1.5 lg:hidden">
        <Label htmlFor={id} className="type-label-sm text-foreground">
          {text}
        </Label>
        <ResponsiveSelect
          id={id}
          value={value}
          onValueChange={choose}
          title={text}
          options={items.map((i) => ({ value: i.key, label: i.count ? `${i.label} · ${i.count}` : i.label }))}
          className="w-full"
        />
      </div>
    </div>
  )
}

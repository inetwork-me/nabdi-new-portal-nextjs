'use client'

// Row ⋯ menu (WAVE2_MAP §11: no row menu drawn → the banner row-menu pattern C 1005:4051: View · the row's main
// actions). DS Dropdown Menu ≥ 768, Bottom Sheet below (ResponsiveMenu). A role-only item stays visible, disabled,
// with the reason as a muted caption under its label (same pattern as the page-top ⋯ menu).
import { useRouter } from '@/i18n/navigation'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'

/** A menu label with its disabled reason under it. */
export function ProviderMenuItem({ label, reason }) {
  if (!reason) return label
  return (
    <span className="flex flex-col">
      <span>{label}</span>
      <span className="type-caption text-muted-foreground">{reason}</span>
    </span>
  )
}

/**
 * label: the trigger's aria-label / tooltip («خيارات مستشفى طيبة»). items: [{ key, label, icon, href, onSelect,
 * disabledReason, variant: 'destructive', separatorBefore, tour (guided-tour anchor, passed on as the item's `tour`) }].
 */
export function ProviderRowMenu({ label, items }) {
  const router = useRouter()
  const rows = items.filter(Boolean).map((it) => ({
    key: it.key,
    icon: it.icon,
    separatorBefore: it.separatorBefore,
    tour: it.tour,
    variant: it.disabledReason ? undefined : it.variant,
    disabled: Boolean(it.disabledReason),
    label: <ProviderMenuItem label={it.label} reason={it.disabledReason} />,
    onSelect: it.onSelect ?? (it.href ? () => router.push(it.href) : undefined),
  }))
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={rows} />
}

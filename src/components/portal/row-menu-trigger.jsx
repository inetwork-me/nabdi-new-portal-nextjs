'use client'

// Row ⋯ trigger for ResponsiveMenu. DropdownMenuTrigger / DrawerTrigger `asChild` pass their click handler + ref to
// their child; this component forwards them onto the Button (a bare <SimpleTooltip> child would swallow them and the
// menu would never open — Wave 8 links audit 7.3 / 7.5 / 9.3). 44px below lg, tooltip + aria-label = label.
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export function RowMenuTrigger({ label, className, ...props }) {
  return (
    <SimpleTooltip label={label}>
      <Button variant="ghost" size="icon-sm" aria-label={label} className={cn('max-lg:size-11', className)} {...props}>
        <Icon name="more" size={16} />
      </Button>
    </SimpleTooltip>
  )
}

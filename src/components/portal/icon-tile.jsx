import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Icon tile (portal composition, WAVE6_MAP §9): soft tone square, radius-lg, icon centred.
 * size 40 (icon 20) by default; 32 (icon 16) for dense rows. Decorative: aria-hidden.
 * tone: 'primary' | 'success' | 'warning' | 'destructive' | 'info' | 'secondary'.
 */
const TONES = {
  primary: 'bg-primary-soft text-primary',
  // Status tones draw the glyph in the soft-foreground shade (Figma A 58:10873 warning #B45309, B 1034:5598 success /
  // info / destructive soft pairs; WAVE10_REVIEW m5): the bright status colours read gold and lack contrast on -soft.
  success: 'bg-success-soft text-success-soft-foreground',
  warning: 'bg-warning-soft text-warning-soft-foreground',
  destructive: 'bg-destructive-soft text-destructive-soft-foreground',
  info: 'bg-info-soft text-info-soft-foreground',
  secondary: 'bg-muted text-muted-foreground',
}

export function IconTile({ icon, tone = 'primary', size = 40, className }) {
  return (
    <span
      data-slot="icon-tile"
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg',
        size === 32 ? 'size-8' : 'size-10',
        TONES[tone] ?? TONES.primary,
        className,
      )}
    >
      <Icon name={icon} size={size === 32 ? 16 : 20} />
    </span>
  )
}

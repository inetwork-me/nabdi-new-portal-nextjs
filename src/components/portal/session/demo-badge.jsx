'use client'

// «عرض تجريبي · الدعم» / "Demo view · Support" (brief §6i): DS Badge (warning, soft) shown next to the user card while
// the portal is viewed as another role. viewAs = the role key (shell user.viewAs), null = the admin's own view.
import { useLocale, useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { pick } from '@/lib/format'

export function useDemoLabel(viewAs) {
  const t = useTranslations('session.viewAs')
  const locale = useLocale()
  return viewAs ? t('badge', { role: pick(ROLE_LABELS[viewAs], locale) }) : null
}

export function DemoBadge({ viewAs, className }) {
  const label = useDemoLabel(viewAs)
  if (!label) return null
  return (
    <Badge variant="warning" tone="soft" data-slot="demo-badge" className={className}>
      {label}
    </Badge>
  )
}

'use client'

// Form pieces shared by the wizards (register A 4:2, publish a case B 2004:2): the Form / Group card
// (nabdi-form-groups rule), the wizard action row and the Gregorian caption under a Hijri Date Field.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'
import { formatGregorian } from '@/lib/dates'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'

/**
 * Wizard action row: children in reading order [outline, primary].
 * AR: justify-between (primary at the right edge, outline at the left edge). EN: both at the right, outline then primary.
 */
export function ActionRow({ children, className }) {
  const locale = useLocale()
  return (
    <div className={cn('flex flex-wrap items-center gap-3', locale === 'ar' ? 'justify-between' : 'justify-end', className)}>
      {primaryRightmost(children, locale)}
    </div>
  )
}

/**
 * Gregorian caption under a Hijri Date Field. Default: Inter `8 Feb 2028` in both languages (Auth A 4:2).
 * `localized`: the page language's month (Cases B 2004:2 «19 ديسمبر 2026» / "19 Dec 2026"); `suffix` follows « · ».
 */
export function GregorianCaption({ iso, id, className, localized = false, suffix }) {
  const locale = useLocale()
  if (!iso) return null
  const date = localized ? (
    <bdi>{formatGregorian(iso, locale, { month: locale === 'ar' ? 'long' : 'short' })}</bdi>
  ) : (
    <bdi dir="ltr" lang="en" style={{ fontFamily: 'var(--font-inter), Inter, sans-serif' }}>
      {formatGregorian(iso, 'en')}
    </bdi>
  )
  return (
    <p id={id} className={cn('type-caption text-muted-foreground', className)}>
      {date}
      {suffix ? <> · {suffix}</> : null}
    </p>
  )
}

/**
 * Form / Group card: padding 20 × 24, gap 16; title + optional description + optional head `action`
 * (e.g. Outline sm «عدّل» on «راجعوا الحالة», at the logical end).
 */
export function GroupCard({ title, description, titleId, action, children, className, ...props }) {
  return (
    <Card className={cn('gap-4 md:px-6 md:py-5', className)} {...props}>
      {(title || description || action) && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {title && (
              <CardTitle as="h2" id={titleId}>
                {title}
              </CardTitle>
            )}
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}
      {children}
    </Card>
  )
}

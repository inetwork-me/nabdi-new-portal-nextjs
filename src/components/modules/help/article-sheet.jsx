'use client'

// Help article — Sheet 480 (A 51:10319 / EN 53:20836; WAVE9_MAP §9.10). Head (reading): title · Outline sm «سكّر»
// (no X: the drawn close is the button). Meta «{topic} · N دقائق قراءة · آخر تحديث {date}», intro, numbered steps, Alert
// Info (who may do it), then pinned at the bottom: Separator + «ساعدك المقال؟» · Outline sm «إيه» · «لا» (both close,
// no toast — as drawn). Escape closes (Radix Dialog).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

/** article: a HELP_ARTICLES item (null = closed). */
export function ArticleSheet({ article, onOpenChange }) {
  const t = useTranslations('help')
  const locale = useLocale()
  // Keep the last article while the sheet animates out.
  const [shown, setShown] = React.useState(article)
  if (article && article !== shown) setShown(article)
  const a = article ?? shown
  const close = () => onOpenChange(false)
  return (
    <Sheet open={Boolean(article)} onOpenChange={onOpenChange}>
      <SheetContent size="lg" showCloseButton={false} data-testid="help-article" data-article={a?.id}>
        {a && (
          <>
            <SheetHeader className="pe-6">
              <div className="flex items-start justify-between gap-3">
                <SheetTitle className="min-w-0">{pick(a.title, locale)}</SheetTitle>
                <Button variant="outline" size="sm" onClick={close} className="shrink-0">
                  {t('article.close')}
                </Button>
              </div>
              <SheetDescription>
                {t('article.meta', {
                  topic: pick(a.meta, locale),
                  minutes: t('minutes', { count: a.minutes }),
                  date: pick(a.updated, locale),
                })}
              </SheetDescription>
            </SheetHeader>
            <SheetBody className="gap-5">
              <p className="type-body text-foreground">{pick(a.intro, locale)}</p>
              <ol aria-label={t('article.steps')} className="flex flex-col gap-3">
                {a.steps.map((s, i) => (
                  <li key={i} className="flex gap-2 type-body text-foreground">
                    <span className="shrink-0 tabular-nums">{i + 1}.</span>
                    <span className="min-w-0">{pick(s, locale)}</span>
                  </li>
                ))}
              </ol>
              {a.note && (
                <Alert variant="info">
                  <AlertDescription>{pick(a.note, locale)}</AlertDescription>
                </Alert>
              )}
            </SheetBody>
            <div className="shrink-0 px-6 pb-6">
              <Separator className="mb-4" />
              <div className="flex items-center justify-between gap-3">
                <span className="type-label-sm text-foreground">{t('article.helpful')}</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={close} data-feedback="yes">
                    {t('article.yes')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={close} data-feedback="no">
                    {t('article.no')}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

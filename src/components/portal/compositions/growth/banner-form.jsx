'use client'

// Banner form + live preview (WAVE0_MAP §18; file C AR 1005:1856 / EN 1014:6772; image too big 1005:2708 / EN 1014:7634).
// Main column (736) = 6 cards; side (360, logical end) = the preview card. Image rows read the real file size in the
// browser (DS useFilePick → { name, size, type }); a file over the limit turns its row into the error state, shows the
// alert on top and disables «احفظ وانشر». Gold appears only on the «خصم 25%» Offer badge.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { acceptFor, useFilePick, useFileSize } from '@/components/nabdi/file-upload'
import { IconTile } from '@/components/portal/icon-tile'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { ActionPair, ChannelSwitch, LabeledField, SelectField } from './parts'
import { BANNER_IMAGE_TYPES, checkBannerImage } from './rules'

const PLACEMENTS = ['app', 'store', 'website']

/** The banner itself (C 1005:1856 «Banner»): primary fill r14 p16 gap 8 — Offer badge, title, subtitle, Secondary sm CTA. */
function BannerArt({ content, wide = false }) {
  return (
    <div className={cn('flex flex-col items-start justify-center gap-2 rounded-xl bg-primary p-4 text-primary-foreground', wide ? 'aspect-[2400/660] min-h-36' : 'min-h-40')}>
      {content.offer && (
        <Badge variant="offer" tone="solid">
          <bdi>{content.offer}</bdi>
        </Badge>
      )}
      <p className="type-title">{content.title}</p>
      {content.subtitle && <p className="type-caption">{content.subtitle}</p>}
      {content.cta && (
        <Button type="button" variant="secondary" size="sm" tabIndex={-1} className="pointer-events-none">
          {content.cta}
        </Button>
      )}
    </div>
  )
}

/** Carousel dots: active 16×6 primary, others 6×6 border, gap 6 (decorative). */
function Dots({ total = 3, active = 0 }) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn('h-1.5 rounded-full', i === active ? 'w-4 bg-primary' : 'w-1.5 bg-border')} />
      ))}
    </div>
  )
}

/**
 * Preview card (C 1005:1856 side): switch App · Store · Website (Secondary sm active), the mock, the note.
 * content = { title, subtitle, cta, offer } in the page language. position: the banner's place on Home (0-based),
 * total: banners on Home. App = phone mock with the greeting; Store = phone mock without it (filled gap);
 * Website = the wide 2400×660 banner (filled gap).
 */
export function BannerPreview({ placement = 'app', onPlacementChange, content = {}, position = 1, total = 3, className }) {
  const t = useTranslations('portal.growth.banner.preview')
  const phone = placement !== 'website'
  return (
    <GroupCard title={t('title')} className={cn('gap-3', className)}>
      <ChannelSwitch label={t('switchLabel')} value={placement} onChange={onPlacementChange} options={PLACEMENTS.map((p) => ({ value: p, label: t(p) }))} />
      <div
        role="img"
        aria-label={[content.offer, content.title, content.subtitle, content.cta].filter(Boolean).join(' · ')}
        className={cn('flex flex-col gap-3 rounded-2xl border border-border bg-background px-3 py-4', phone && 'mx-auto w-full max-w-[310px]')}
      >
        {placement === 'app' && <p className="type-label text-foreground">{t('greeting')}</p>}
        <BannerArt content={content} wide={!phone} />
        {phone && (
          <>
            <Dots total={total} active={position} />
            <div className="h-22 rounded-lg bg-card" />
          </>
        )}
      </div>
      <p className="type-caption text-muted-foreground">{phone ? t('appNote') : t('webNote')}</p>
    </GroupCard>
  )
}

/**
 * One image row (C 1005:1856 «الصور», h 78, py 12, gap 12): icon tile 40 (success-soft `gallery` | destructive-soft
 * `danger`), title Label 16, description Body sm muted, Outline sm «بدّل» / «ارفع ثانية».
 * slot: 'app' | 'web'. file: { name, size, type } | null. error: null | 'size' | 'type'. onPick(meta).
 */
export function BannerImageRow({ slot = 'app', file, error, onPick, className }) {
  const t = useTranslations('portal.growth.banner.images')
  const fmtSize = useFileSize()
  const { input, open } = useFilePick({ accept: acceptFor(BANNER_IMAGE_TYPES), onPick })
  const name = slot === 'web' ? t('webName') : t('appName')
  const title = error ? (
    <>
      {name}
      {file?.size != null && (
        <>
          {' · '}
          <bdi>{fmtSize(file.size)}</bdi>
        </>
      )}
    </>
  ) : file ? (
    <>
      <bdi dir="ltr">{file.name}</bdi>
      {' · '}
      <bdi>{fmtSize(file.size)}</bdi>
    </>
  ) : (
    name
  )
  const desc = error === 'type' ? t('wrongType') : error ? t(slot === 'web' ? 'webTooBig' : 'appTooBig') : t(slot === 'web' ? 'web' : 'app')
  return (
    <div data-slot="banner-image-row" data-state={error ? 'error' : file ? 'ok' : 'empty'} className={cn('flex min-h-[78px] items-center gap-3 py-3', className)}>
      <IconTile icon={error ? 'danger' : 'gallery'} tone={error ? 'destructive' : 'success'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate type-label text-foreground">{title}</p>
        <p className={cn('type-body-sm', error ? 'text-destructive' : 'text-muted-foreground')}>{desc}</p>
      </div>
      {input}
      <Button type="button" variant="outline" size="sm" onClick={open} aria-label={`${error ? t('uploadAgain') : t('replace')} · ${name}`}>
        {error ? t('uploadAgain') : t('replace')}
      </Button>
    </div>
  )
}

/** The «الصور» card: app row, Separator, website row. images = { app, web } (file meta). onPick(slot, meta). */
export function BannerImagesCard({ images = {}, errors = {}, onPick, className }) {
  const t = useTranslations('portal.growth.banner.images')
  return (
    <GroupCard title={t('title')} className={cn('gap-0', className)}>
      <BannerImageRow slot="app" file={images.app} error={errors.app} onPick={(m) => onPick?.('app', m)} className="mt-2" />
      <Separator />
      <BannerImageRow slot="web" file={images.web} error={errors.web} onPick={(m) => onPick?.('web', m)} />
    </GroupCard>
  )
}

const TARGET_TYPES = ['section', 'provider', 'service', 'product', 'offer', 'page', 'link']

/**
 * The whole form. banner = { ar: { title, subtitle, cta }, en: { title, subtitle, cta }, offerBadge: { ar, en } | null,
 *   targetType, target, placements: { app, store, website }, city, audience, starts (ISO), ends (ISO),
 *   images: { app, web } (file meta) }.
 * options = { target, city, audience } → Select options. position / total: place on Home for the dots.
 * onSaveDraft(banner) / onPublish(banner). Publish is disabled while an image is over its limit.
 */
export function BannerForm({ banner, options = {}, position = 1, total = 3, today, onSaveDraft, onPublish, className }) {
  const t = useTranslations('portal.growth.banner')
  const locale = useLocale()
  const id = React.useId()
  const [b, setB] = React.useState(banner)
  const [placement, setPlacement] = React.useState('app')
  const [errors, setErrors] = React.useState(() => ({
    app: checkBannerImage(banner.images?.app, 'app'),
    web: checkBannerImage(banner.images?.web, 'web'),
  }))
  const setLang = (lang, k) => (e) => setB((d) => ({ ...d, [lang]: { ...d[lang], [k]: e.target.value } }))
  const set = (k) => (v) => setB((d) => ({ ...d, [k]: v }))
  const pick = (slot, meta) => {
    setErrors((e) => ({ ...e, [slot]: checkBannerImage(meta, slot) }))
    setB((d) => ({ ...d, images: { ...d.images, [slot]: meta } }))
  }
  const blocked = Boolean(errors.app || errors.web)
  const lang = b[locale] ?? b.ar
  const content = { ...lang, offer: b.offerBadge?.[locale] ?? null }

  const text = (langKey, k, labelKey, extra = {}) => (
    <LabeledField label={t(labelKey)} htmlFor={`${id}-${langKey}-${k}`} hint={extra.hint} hintId={extra.hint ? `${id}-${langKey}-${k}-hint` : undefined}>
      <Input
        id={`${id}-${langKey}-${k}`}
        dir={langKey === 'en' ? 'ltr' : 'rtl'}
        lang={langKey}
        maxLength={extra.max}
        aria-describedby={extra.hint ? `${id}-${langKey}-${k}-hint` : undefined}
        value={b[langKey]?.[k] ?? ''}
        onChange={setLang(langKey, k)}
      />
    </LabeledField>
  )

  return (
    <div data-slot="banner-form" className={cn('flex flex-col gap-6', className)}>
      <ActionPair>
        <Button variant="outline" onClick={() => onSaveDraft?.(b)}>
          {t('saveDraft')}
        </Button>
        <Button disabled={blocked} onClick={() => onPublish?.(b)}>
          <Icon name="send-2" size={16} className="rtl:-scale-x-100" />
          {t('publish')}
        </Button>
      </ActionPair>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {blocked && (
            <Alert variant="destructive" live>
              <AlertDescription>{errors.app ? t('images.appAlert') : t('images.webAlert')}</AlertDescription>
            </Alert>
          )}
          <GroupCard title={t('arabic.title')}>
            <div className="flex flex-col gap-4">
              {text('ar', 'title', 'arabic.headline', { hint: t('arabic.headlineHint'), max: 40 })}
              {text('ar', 'subtitle', 'arabic.subtitle')}
              {text('ar', 'cta', 'arabic.button')}
            </div>
          </GroupCard>
          <GroupCard title={t('english.title')}>
            <div className="flex flex-col gap-4">
              {text('en', 'title', 'english.headline', { max: 40 })}
              {text('en', 'subtitle', 'english.subtitle')}
              {text('en', 'cta', 'english.button')}
            </div>
          </GroupCard>
          <GroupCard title={t('target.title')}>
            <div className="flex flex-col gap-4">
              <SelectField
                label={t('target.type')}
                hint={t('target.typeHint')}
                value={b.targetType}
                onValueChange={set('targetType')}
                options={TARGET_TYPES.map((k) => ({ value: k, label: t(`target.types.${k}`) }))}
              />
              <SelectField label={t('target.offer')} value={b.target} onValueChange={set('target')} options={options.target} />
            </div>
          </GroupCard>
          <GroupCard title={t('placement.title')}>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 type-label text-foreground">{t('placement.showsOn')}</legend>
              {PLACEMENTS.map((p) => (
                <ChoiceRow
                  key={p}
                  className="min-h-6"
                  label={t(`placement.${p}`)}
                  checked={!!b.placements?.[p]}
                  onCheckedChange={(v) => set('placements')({ ...b.placements, [p]: v === true })}
                />
              ))}
            </fieldset>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label={t('placement.audience')} value={b.audience} onValueChange={set('audience')} options={options.audience} />
              <SelectField label={t('placement.city')} value={b.city} onValueChange={set('city')} options={options.city} />
            </div>
          </GroupCard>
          <GroupCard title={t('schedule.title')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabeledField label={t('schedule.starts')} htmlFor={`${id}-start`}>
                <DateField id={`${id}-start`} display="month" value={b.starts} onChange={set('starts')} today={today} maxDate={b.ends} />
              </LabeledField>
              <LabeledField label={t('schedule.ends')} htmlFor={`${id}-end`} hint={t('schedule.endsHint')} hintId={`${id}-end-hint`}>
                <DateField id={`${id}-end`} aria-describedby={`${id}-end-hint`} display="month" value={b.ends} onChange={set('ends')} today={today} minDate={b.starts} />
              </LabeledField>
            </div>
          </GroupCard>
          <BannerImagesCard images={b.images} errors={errors} onPick={pick} />
        </div>
        <BannerPreview placement={placement} onPlacementChange={setPlacement} content={content} position={position} total={total} className="lg:sticky lg:top-6" />
      </div>
    </div>
  )
}

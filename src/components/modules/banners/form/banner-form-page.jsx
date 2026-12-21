'use client'

// Banner form `/banners/new` and `/banners/[id]/edit` (file C 1005:1856 / EN 1014:6772; Image too big 1005:2708 /
// EN 1014:7634; WAVE7_MAP §3, §9.2, §10, §11 flows 1–2, §14.4, §15, §17.3).
//   Page top: crumbs «الرئيسية › البانرات والعروض › بانر جديد» (edit: the id); actions-only row: Outline «احفظ
//   كمسودة» + Primary «احفظ وانشر» (`send-2`) → Publish / Schedule alert → toast → All. A live banner (active ·
//   scheduled · paused) has one Primary «احفظ التعديلات» (no alert, toast «حفظنا التعديلات»). Ended → read-only with
//   «انسخه» only. Roles without banner.edit see it read-only, actions disabled with the reason.
//   Main 736: (error alert) · Arabic · English · Where it leads · Placement and audience · Schedule · Images.
//   Side 360 (sticky): the live preview, App · Store · Website switch, the computed Home spot.
// The pieces are the BannerForm composition's (LabeledField-style fields, GroupCard, ChannelSwitch, image specs and the
// size / type check); the form itself is local because it needs edit mode, validation, the missing-image state and the
// computed «يظهر رابع» note (the composition draws «ثاني» and has no edit or error props — see the Wave 7 report).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { DEMO_TODAY } from '@/lib/dates'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  BANNER_AUDIENCES,
  BANNER_TARGET_TYPES,
  bannerForm,
  bannerFormErrors,
  bannerImageErrors,
  bannerTab,
  duplicateBanner,
  homeBanners,
  imageSlots,
  ordinal,
  publishSummary,
  saveBanner,
  targetsOf,
} from '@/lib/domain/banners'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { acceptFor, useFilePick, useFileSize } from '@/components/nabdi/file-upload'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { BANNER_IMAGE_TYPES, ChannelSwitch } from '@/components/portal/compositions/growth'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { PublishAlert, useBannerAccess, useBannerText } from '../shared'

const LIST = '/banners'
const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'abha', 'taif', 'hail']
const PLACES = ['app', 'store', 'website']
const bannersOf = (s) => s.data.banners ?? []

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

/* ------------------------------------------------------------------ page */

export function BannerFormPage({ mode = 'new' }) {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.banners')
  const tg = useTranslations('portal.growth.banner')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = (mode === 'edit' && matchDetail('bannerEdit', pathname)) || []
  const rec = useStore((s) => (id ? (bannersOf(s).find((b) => b.id === id) ?? null) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const last = mode === 'new' ? tg('crumb') : id && id !== PLACEHOLDER ? id : ''
  let body
  if (mode === 'new') body = hydrated ? <BannerEditor key="new" rec={null} /> : <LoadingCard />
  else if (!hydrated || !settled) body = <LoadingCard />
  else if (!rec) body = <RecordNotFound id={id} back={LIST} />
  else body = <BannerEditor key={rec.id} rec={rec} />
  return (
    <div data-slot="banner-form-page" data-mode={mode} data-banner={rec?.id} data-status={rec?.status} className="flex flex-col gap-6">
      <PageCrumbs items={compactTrail([{ label: tc('home'), href: '/' }, { label: tp('title'), href: LIST }, { label: last }])} />
      {body}
    </div>
  )
}

/* ------------------------------------------------------------------ editor */

function BannerEditor({ rec }) {
  const t = useTranslations('banners.form')
  const tb = useTranslations('banners')
  const tg = useTranslations('portal.growth.banner')
  const td = useTranslations('data')
  const locale = useLocale()
  const router = useRouter()
  const x = useBannerText()
  const access = useBannerAccess()
  const uid = React.useId()
  const all = useStore(bannersOf)
  const state = React.useMemo(() => ({ data: { banners: all } }), [all])
  const [form, setForm] = React.useState(() => bannerForm(rec))
  const [tried, setTried] = React.useState(false)
  const [publishOpen, setPublishOpen] = React.useState(false)
  const [previewAt, setPreviewAt] = React.useState(() => (rec && !rec.placements?.app ? (rec.placements?.store ? 'store' : 'website') : 'app'))

  const ended = Boolean(rec) && bannerTab(rec) === 'ended'
  const live = Boolean(rec) && ['active', 'scheduled', 'paused'].includes(rec.status)
  const canEdit = access.allowed('banner.edit')
  const readOnly = ended || !canEdit
  const startsLater = !rec || rec.status === 'draft' || rec.status === 'scheduled'

  // Errors: image size / type show at once (Figma 1005:2708); the rest after the first Save.
  const errors = bannerFormErrors(form, 'publish')
  const imgErrors = bannerImageErrors(form.images, form.placements)
  const shownImg = Object.fromEntries(Object.entries(imgErrors).filter(([, v]) => tried || v !== 'missing'))
  const blocked = Object.values(imgErrors).some((v) => v === 'size' || v === 'type')
  const show = (k) => tried && errors[k]

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const setText = (lang, k) => (e) => setForm((f) => ({ ...f, content: { ...f.content, [lang]: { ...f.content[lang], [k]: e.target.value } } }))
  const pickImage = (slot, meta) => setForm((f) => ({ ...f, images: { ...f.images, [slot]: meta } }))

  const summary = publishSummary(state, form)
  const liveCount = homeBanners(state).length
  const onHomeNow = rec && (rec.status === 'active' || rec.status === 'paused') && rec.order != null
  const total = Math.max(1, liveCount + (form.placements.app && !onHomeNow ? 1 : 0))

  const firstError = (errs) => {
    const order = ['title', 'target', 'placements', 'dates', 'end']
    const k = order.find((key) => errs[key])
    if (k) document.getElementById(`${uid}-${k}`)?.focus()
    else if (errs.images) document.getElementById(`${uid}-images`)?.scrollIntoView({ block: 'center' })
  }
  const done = (res, kind) => {
    if (!res) return notify.error(tb('toasts.error'))
    if (kind === 'draft') notify.success(tb('toasts.draft.title'), { description: tb('toasts.draft.body') })
    else if (kind === 'save') notify.success(tb('toasts.saved.title'), { description: tb('toasts.saved.body') })
    else if (res.status === 'scheduled') notify.success(tb('toasts.scheduled.title'), { description: tb('toasts.scheduled.body', { date: x.day(form.start) }) })
    else notify.success(tb('toasts.published.title'), { description: tb('toasts.published.body') })
    router.push(LIST)
  }
  const onDraft = () => {
    const errs = bannerFormErrors(form, 'draft')
    if (Object.keys(errs).length) {
      setTried(true)
      return firstError(errs)
    }
    done(saveBanner({ form, mode: 'draft' }), 'draft')
  }
  const onPublish = () => {
    setTried(true)
    if (Object.keys(errors).length) return firstError(errors)
    setPublishOpen(true)
  }
  const onSave = () => {
    setTried(true)
    if (Object.keys(errors).length) return firstError(errors)
    done(saveBanner({ form, mode: 'save' }), 'save')
  }
  const onDuplicate = () => {
    if (!duplicateBanner({ id: rec.id })) return notify.error(tb('toasts.error'))
    notify.success(tb('toasts.copied.title'), { description: tb('toasts.copied.body') })
    router.push(LIST)
  }

  let actions
  if (ended) actions = { secondary: { label: tb('list.menu.duplicate'), icon: 'copy', onClick: onDuplicate, disabledReason: access.reason('banner.duplicate') } }
  else if (live) actions = { primary: { label: tb('actions.saveChanges'), icon: 'tick-circle', onClick: onSave, disabledReason: access.reason('banner.edit') } }
  else
    actions = {
      secondary: { label: tg('saveDraft'), onClick: onDraft, disabledReason: access.reason('banner.edit') },
      primary: { label: tg('publish'), icon: 'send-2', onClick: onPublish, disabled: blocked, disabledReason: access.reason('banner.edit') ?? access.reason('banner.publish') },
    }

  const alertText = shownImg.app === 'missing' ? t('errors.appMissing') : shownImg.web === 'missing' && !shownImg.app ? t('errors.webMissing') : null
  const sizeAlert = shownImg.app === 'size' ? tg('images.appAlert') : shownImg.web === 'size' ? tg('images.webAlert') : shownImg.app === 'type' || shownImg.web === 'type' ? tg('images.wrongType') : null

  const field = (lang, k, labelKey, extra = {}) => {
    const fid = lang === 'ar' && k === 'title' ? `${uid}-title` : `${uid}-${lang}-${k}`
    const invalid = lang === 'ar' && k === 'title' && show('title')
    const hintId = extra.hint ? `${fid}-hint` : undefined
    return (
      <Field data-invalid={invalid || undefined}>
        <FieldLabel htmlFor={fid}>{tg(labelKey)}</FieldLabel>
        <Input
          id={fid}
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          lang={lang}
          maxLength={extra.max}
          placeholder={t(`placeholders.${lang}.${k}`)}
          aria-describedby={hintId}
          aria-invalid={invalid || undefined}
          value={form.content[lang][k]}
          onChange={setText(lang, k)}
        />
        {invalid ? <FieldError>{t('errors.title')}</FieldError> : extra.hint && <FieldDescription id={hintId}>{extra.hint}</FieldDescription>}
      </Field>
    )
  }

  const targetOptions = targetsOf(form.kind).map((o) => ({ value: o.ref, label: x.pick(o.label) }))
  const cityOptions = [{ value: 'all', label: t('allCities') }, ...CITIES.map((c) => ({ value: c, label: td(`city.${c}`) }))]
  const audienceOptions = BANNER_AUDIENCES.map((a) => ({ value: a, label: t(`audience.${a}`) }))
  const needed = imageSlots(form.placements)

  const lang = form.content[locale] ?? form.content.ar
  const ph = (k) => lang[k] || t(`placeholders.${locale}.${k}`)
  const content = { title: ph('title'), subtitle: ph('subtitle'), cta: ph('cta'), offer: x.pick(rec?.offerBadge) || null }
  const note =
    previewAt === 'website'
      ? tg('preview.webNote')
      : previewAt === 'store'
        ? t('preview.store')
        : summary.position
          ? t('preview.appRank', { ordinal: ordinal(summary.position, locale) })
          : t('preview.appOff')

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <fieldset disabled={readOnly} data-slot="banner-form" data-readonly={readOnly || undefined} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
          {ended && (
            <Alert variant="info">
              <AlertDescription>{t('endedAlert')}</AlertDescription>
            </Alert>
          )}
          {!ended && !canEdit && (
            <Alert variant="info">
              <AlertDescription>{t('readOnlyAlert')}</AlertDescription>
            </Alert>
          )}
          {(sizeAlert || alertText) && (
            <Alert variant="destructive" live data-slot="banner-image-alert">
              <AlertDescription>{sizeAlert ?? alertText}</AlertDescription>
            </Alert>
          )}
          <GroupCard title={tg('arabic.title')}>
            <div className="flex flex-col gap-4">
              {field('ar', 'title', 'arabic.headline', { hint: tg('arabic.headlineHint'), max: 40 })}
              {field('ar', 'subtitle', 'arabic.subtitle')}
              {field('ar', 'cta', 'arabic.button')}
            </div>
          </GroupCard>
          <GroupCard title={tg('english.title')}>
            <div className="flex flex-col gap-4">
              {field('en', 'title', 'english.headline', { max: 40 })}
              {field('en', 'subtitle', 'english.subtitle')}
              {field('en', 'cta', 'english.button')}
            </div>
          </GroupCard>
          <GroupCard title={tg('target.title')} data-tour="banner-target">
            <div className="flex flex-col gap-4">
              <Field>
                <FieldLabel htmlFor={`${uid}-kind`}>{tg('target.type')}</FieldLabel>
                <ResponsiveSelect
                  id={`${uid}-kind`}
                  aria-describedby={`${uid}-kind-hint`}
                  value={form.kind}
                  onValueChange={(v) => setForm((f) => ({ ...f, kind: v, targetRef: '', link: '' }))}
                  options={BANNER_TARGET_TYPES.map((k) => ({ value: k, label: tg(`target.types.${k}`) }))}
                  title={tg('target.type')}
                  disabled={readOnly}
                  className="w-full"
                />
                <FieldDescription id={`${uid}-kind-hint`}>{tg('target.typeHint')}</FieldDescription>
              </Field>
              <Field data-invalid={show('target') || undefined}>
                <FieldLabel htmlFor={`${uid}-target`}>{t(`target.${form.kind}`)}</FieldLabel>
                {form.kind === 'link' ? (
                  <Input
                    id={`${uid}-target`}
                    dir="ltr"
                    inputMode="url"
                    placeholder={t('placeholders.link')}
                    aria-invalid={show('target') || undefined}
                    value={form.link}
                    onChange={(e) => set('link')(e.target.value)}
                  />
                ) : (
                  <ResponsiveSelect
                    id={`${uid}-target`}
                    value={form.targetRef || undefined}
                    onValueChange={set('targetRef')}
                    options={targetOptions}
                    placeholder={form.kind === 'offer' ? t('placeholders.offer') : t('placeholders.pick')}
                    title={t(`target.${form.kind}`)}
                    invalid={Boolean(show('target'))}
                    disabled={readOnly}
                    className="w-full"
                  />
                )}
                {show('target') && <FieldError>{form.kind === 'link' ? t('errors.link') : t('errors.target')}</FieldError>}
              </Field>
            </div>
          </GroupCard>
          <GroupCard title={tg('placement.title')}>
            <fieldset data-tour="banner-placement" className="m-0 flex flex-col gap-2 border-0 p-0" aria-invalid={show('placements') || undefined} aria-describedby={show('placements') ? `${uid}-placements-error` : undefined}>
              <legend className="mb-2 type-label text-foreground">{tg('placement.showsOn')}</legend>
              {PLACES.map((p, i) => (
                <ChoiceRow
                  key={p}
                  id={i === 0 ? `${uid}-placements` : undefined}
                  className="min-h-6"
                  label={tg(`placement.${p}`)}
                  checked={!!form.placements[p]}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, placements: { ...f.placements, [p]: v === true } }))}
                />
              ))}
              {show('placements') && <FieldError id={`${uid}-placements-error`}>{t('errors.placements')}</FieldError>}
            </fieldset>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-tour="banner-audience">
                <FieldLabel htmlFor={`${uid}-audience`}>{tg('placement.audience')}</FieldLabel>
                <ResponsiveSelect id={`${uid}-audience`} value={form.audience} onValueChange={set('audience')} options={audienceOptions} title={tg('placement.audience')} disabled={readOnly} className="w-full" />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-city`}>{tg('placement.city')}</FieldLabel>
                <ResponsiveSelect id={`${uid}-city`} value={form.city} onValueChange={set('city')} options={cityOptions} title={tg('placement.city')} disabled={readOnly} className="w-full" />
              </Field>
            </div>
          </GroupCard>
          <GroupCard title={tg('schedule.title')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={show('dates') || undefined}>
                <FieldLabel htmlFor={`${uid}-dates`}>{tg('schedule.starts')}</FieldLabel>
                <DateField
                  id={`${uid}-dates`}
                  display="month"
                  value={form.start}
                  onChange={set('start')}
                  today={DEMO_TODAY}
                  minDate={startsLater ? DEMO_TODAY : undefined}
                  maxDate={form.end ?? undefined}
                  invalid={Boolean(show('dates'))}
                  disabled={readOnly}
                />
                {show('dates') && <FieldError>{t('errors.dates')}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-end`}>{tg('schedule.ends')}</FieldLabel>
                <DateField
                  id={`${uid}-end`}
                  aria-describedby={`${uid}-end-hint`}
                  display="month"
                  value={form.end}
                  onChange={set('end')}
                  today={DEMO_TODAY}
                  minDate={form.start ?? DEMO_TODAY}
                  invalid={Boolean(show('end'))}
                  disabled={readOnly}
                />
                {show('end') && <FieldError>{t('errors.endPassed')}</FieldError>}
                <FieldDescription id={`${uid}-end-hint`}>{tg('schedule.endsHint')}</FieldDescription>
              </Field>
            </div>
          </GroupCard>
          <GroupCard id={`${uid}-images`} title={tg('images.title')} className="gap-0" data-slot="banner-images" data-tour="banner-image">
            <ImageRow slot="app" file={form.images.app} error={shownImg.app} needed={needed.includes('app')} onPick={(m) => pickImage('app', m)} className="mt-2" />
            <Separator />
            <ImageRow slot="web" file={form.images.web} error={shownImg.web} needed={needed.includes('web')} onPick={(m) => pickImage('web', m)} />
          </GroupCard>
        </fieldset>
        <PreviewCard
          placement={previewAt}
          onPlacementChange={setPreviewAt}
          content={content}
          position={(summary.position ?? total) - 1}
          total={total}
          note={note}
          className="lg:sticky lg:top-6"
        />
      </div>
      <PublishAlert
        open={publishOpen}
        onOpenChange={setPublishOpen}
        summary={summary}
        onConfirm={() => {
          setPublishOpen(false)
          done(saveBanner({ form, mode: 'publish' }), 'publish')
        }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ images */

/**
 * One image row (C 1005:1856 «الصور»; error 1005:2708): tile `gallery` / `danger`, name · size, the spec caption, Outline
 * sm «بدّل» / «ارفع ثانية» (+ «ارفع» when nothing is picked yet). error: null | 'missing' | 'size' | 'type'.
 */
function ImageRow({ slot, file, error, needed, onPick, className }) {
  const t = useTranslations('portal.growth.banner.images')
  const tf = useTranslations('banners.form.images')
  const fmtSize = useFileSize()
  const { input, open } = useFilePick({ accept: acceptFor(BANNER_IMAGE_TYPES), onPick })
  const name = slot === 'web' ? t('webName') : t('appName')
  const bad = error === 'size' || error === 'type'
  const title = bad ? (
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
  const desc =
    error === 'type'
      ? t('wrongType')
      : error === 'size'
        ? t(slot === 'web' ? 'webTooBig' : 'appTooBig')
        : error === 'missing'
          ? tf(slot === 'web' ? 'webMissing' : 'appMissing')
          : !needed && !file
            ? `${t(slot === 'web' ? 'web' : 'app')} · ${tf('notNeeded')}`
            : t(slot === 'web' ? 'web' : 'app')
  const action = bad ? t('uploadAgain') : file ? t('replace') : tf('upload')
  return (
    <div data-slot="banner-image-row" data-image={slot} data-state={error ? 'error' : file ? 'ok' : 'empty'} className={cn('flex min-h-[78px] items-center gap-3 py-3', className)}>
      <IconTile icon={error ? 'danger' : 'gallery'} tone={error ? 'destructive' : file ? 'success' : 'secondary'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate type-label text-foreground">{title}</p>
        <p className={cn('type-body-sm', error ? 'text-destructive' : 'text-muted-foreground')}>{desc}</p>
      </div>
      {input}
      <Button type="button" variant="outline" size="sm" onClick={open} aria-label={`${action} · ${name}`} className="max-lg:h-11">
        {action}
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------------ preview */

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

function Dots({ total, active }) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn('h-1.5 rounded-full', i === active ? 'w-4 bg-primary' : 'w-1.5 bg-border')} />
      ))}
    </div>
  )
}

/** Preview card (C 1005:1856 side): the BannerPreview composition's layout with the computed note. */
function PreviewCard({ placement, onPlacementChange, content, position, total, note, className }) {
  const t = useTranslations('portal.growth.banner.preview')
  const phone = placement !== 'website'
  return (
    <GroupCard title={t('title')} className={cn('gap-3', className)} data-slot="banner-preview" data-tour="banner-preview" data-placement={placement}>
      <ChannelSwitch label={t('switchLabel')} value={placement} onChange={onPlacementChange} options={PLACES.map((p) => ({ value: p, label: t(p) }))} />
      <div
        role="img"
        aria-label={[content.offer, content.title, content.subtitle, content.cta].filter(Boolean).join(' · ')}
        className={cn('flex flex-col gap-3 rounded-2xl border border-border bg-background px-3 py-4', phone && 'mx-auto w-full max-w-[310px]')}
      >
        {placement === 'app' && <p className="type-label text-foreground">{t('greeting')}</p>}
        <BannerArt content={content} wide={!phone} />
        {phone && (
          <>
            <Dots total={total} active={placement === 'app' ? position : -1} />
            <div className="h-22 rounded-lg bg-card" />
          </>
        )}
      </div>
      <p className="type-caption text-muted-foreground" data-slot="banner-preview-note">
        {note}
      </p>
    </GroupCard>
  )
}

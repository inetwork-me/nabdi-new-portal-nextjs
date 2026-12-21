'use client'

// Help centre `/help` (A 50:9042 / EN 53:19638; WAVE9_MAP §4.3, §9.9–9.10, §10 «support», §15 "Help"). Crumb
// «الرئيسية › المساعدة»; actions row: Outline «تواصل مع الدعم» `headphone` → Contact support. Card «وش تبي تعرف؟» + search
// (titles, intros, topics — the titles still to come too; no result → Empty + «تواصل مع الدعم»). 6 topic cards (3 × 2,
// icon tile · title · sub · «N مقالات») → `?topic=<key>`: the main card lists that topic («{topic} · N مقالات»: the
// written articles with «اقرأ», the rest «قريب»). Main col 736: «الأكثر قراءة» (5 × «اقرأ» → the article sheet) + the
// Side 360: «الدعم الفني لنبضي» — the row is exactly the drawn pair (equal heights, as in 50:9042). Below it, full width,
// the guided-tours card (gap — not drawn; brief §6j, Wave 10): «جولة سريعة» starts the admin's quick tour, 4 suggested
// tours for the role in view (role badges, progress) and «كل الجولات (N)» → the tours Sheet. `/help?tour=start` starts the
// quick tour once (`?tour=all` opens the Sheet). Kept out of the drawn row so it never stretches the support card.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { currentUser, useAccess } from '@/lib/domain/session'
import { quickTourFor, tourCard, tourUserKey } from '@/lib/domain/tours'
import { useStore } from '@/lib/store/use-store'
import { useTours } from '@/components/portal/tours/context'
import { useTourStart } from '@/components/portal/tours/use-tour-start'
import { TourRow, ToursSheet } from '@/components/portal/tours/tours-sheet'
import { HELP_ARTICLES, HELP_TOPICS, SUPPORT_CONTACT, searchAllHelp, topicList } from '@/lib/domain/help'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { SearchInput } from '@/components/nabdi/search-input'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { ListRow, ListRows } from '@/components/portal/list-row'
import { InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { ArticleSheet } from './article-sheet'
import { ContactSupportDialog } from './contact-dialog'

export function HelpPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.help')
  return (
    <div data-slot="help-page" className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: tp('title') }]} />
      <React.Suspense fallback={<HelpBody topic={null} />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const search = useSearchParams()
  const key = search.get('topic')
  const topic = HELP_TOPICS.some((t) => t.key === key) ? key : null
  return <HelpBody topic={topic} tourParam={search.get('tour')} />
}

function HelpBody({ topic, tourParam = null }) {
  const tp = useTranslations('pages.help')
  const t = useTranslations('help')
  const access = useAccess()
  const [query, setQuery] = React.useState('')
  const [contactOpen, setContactOpen] = React.useState(false)
  const [article, setArticle] = React.useState(null)
  const openContact = () => setContactOpen(true)
  const actions = {
    secondary: {
      label: tp('actions.contactSupport'),
      icon: 'headphone',
      onClick: openContact,
      disabled: !access.can('help.contact'),
    },
  }
  const q = query.trim()
  return (
    <>
      <ActionsRow actions={actions} />
      <GroupCard title={t('search.title')} data-slot="help-search">
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.label')} shortcut={false} data-tour="help-search" className="w-full" />
      </GroupCard>
      {!q && <TopicGrid active={topic} />}
      <div className="grid items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {q ? <ResultsCard query={q} onRead={setArticle} onContact={openContact} /> : topic ? <TopicCard topic={topic} onRead={setArticle} /> : <MostReadCard onRead={setArticle} />}
        </div>
        <SupportCard />
      </div>
      {!q && <TourCard param={tourParam} />}
      <ArticleSheet article={article} onOpenChange={(v) => !v && setArticle(null)} />
      <ContactSupportDialog open={contactOpen} onOpenChange={setContactOpen} />
    </>
  )
}

/* ------------------------------------------------------------------ topics */

function TopicGrid({ active }) {
  const t = useTranslations('help.topics')
  const locale = useLocale()
  return (
    <nav aria-label={t('label')} data-slot="help-topics">
      <ul className="grid gap-6 max-lg:gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HELP_TOPICS.map((tp) => {
          const on = tp.key === active
          return (
            <li key={tp.key} className="min-w-0">
              <Link
                href={on ? '/help' : `/help?topic=${tp.key}`}
                scroll={false}
                aria-current={on ? 'true' : undefined}
                data-topic={tp.key}
                className={cn(
                  'flex h-full min-h-37 flex-col gap-3 rounded-xl border border-border bg-card p-5 text-card-foreground outline-none transition-colors hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  on && 'border-primary ring-1 ring-primary',
                )}
              >
                <span className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
                    <Icon name={tp.icon} size={20} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="type-label text-foreground">{pick(tp.title, locale)}</span>
                    <span className="type-body-sm text-muted-foreground">{pick(tp.sub, locale)}</span>
                  </span>
                </span>
                <span className="mt-auto type-caption text-primary">{t('count', { count: tp.articles })}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/* ------------------------------------------------------------------ article lists */

/** Tour anchor `help-article`: the first readable («اقرأ») row of whichever list is showing. */
const firstReadable = (list) => list.find((a) => !a.soon)?.id

function ArticleRow({ article, onRead, tour }) {
  const t = useTranslations('help')
  const locale = useLocale()
  const title = pick(article.title, locale)
  if (article.soon) {
    const topic = HELP_TOPICS.find((x) => x.key === article.topic)
    return (
      <ListRow
        data-article={article.id}
        icon="document-text"
        tone="secondary"
        title={title}
        meta={pick(topic?.title, locale)}
        trailing={
          <Badge variant="secondary" tone="soft">
            {t('mostRead.soon')}
          </Badge>
        }
      />
    )
  }
  return (
    <ListRow
      data-article={article.id}
      icon="document-text"
      title={title}
      meta={t('mostRead.meta', {
        topic: pick(article.meta, locale),
        minutes: t('minutes', { count: article.minutes }),
      })}
      trailing={
        <Button variant="outline" size="sm" onClick={() => onRead(article)} data-tour={tour} aria-label={t('mostRead.readLabel', { title })}>
          {t('mostRead.read')}
        </Button>
      }
    />
  )
}

function MostReadCard({ onRead }) {
  const t = useTranslations('help.mostRead')
  return (
    <GroupCard title={t('title')} data-slot="help-most-read" className="gap-2 md:gap-2">
      <ListRows>
        {HELP_ARTICLES.map((a) => (
          <ArticleRow key={a.id} article={a} onRead={onRead} tour={a.id === firstReadable(HELP_ARTICLES) ? 'help-article' : undefined} />
        ))}
      </ListRows>
    </GroupCard>
  )
}

function TopicCard({ topic, onRead }) {
  const t = useTranslations('help.topics')
  const locale = useLocale()
  const def = HELP_TOPICS.find((x) => x.key === topic)
  const list = topicList(topic)
  return (
    <GroupCard
      title={t('listTitle', {
        topic: pick(def.title, locale),
        count: list.length,
      })}
      data-slot="help-topic"
      data-topic={topic}
      className="gap-2 md:gap-2"
      action={
        <Button variant="outline" size="sm" asChild>
          <Link href="/help" scroll={false}>
            {t('back')}
          </Link>
        </Button>
      }
    >
      <ListRows>
        {list.map((a) => (
          <ArticleRow key={a.id} article={a} onRead={onRead} tour={a.id === firstReadable(list) ? 'help-article' : undefined} />
        ))}
      </ListRows>
    </GroupCard>
  )
}

function ResultsCard({ query, onRead, onContact }) {
  const t = useTranslations('help.search')
  const { articles } = searchAllHelp(query)
  if (!articles.length) {
    return (
      <Card data-slot="help-no-results" className="min-h-84 items-center justify-center py-12 shadow-none">
        <Empty
          icon="search-normal-1"
          title={t('empty.title')}
          description={t('empty.body')}
          action={
            <Button onClick={onContact} className="max-md:h-11">
              {t('empty.cta')}
            </Button>
          }
        />
      </Card>
    )
  }
  return (
    <GroupCard title={t('results', { q: query })} data-slot="help-results" className="gap-2 md:gap-2">
      <ListRows>
        {articles.map((a) => (
          <ArticleRow key={a.id} article={a} onRead={onRead} tour={a.id === firstReadable(articles) ? 'help-article' : undefined} />
        ))}
      </ListRows>
    </GroupCard>
  )
}

const tourCardOf = (s) => tourCard(s, currentUser(s))

/**
 * Guided tours (gap, brief §6j; Charity ToursCard pattern): full-width card under the drawn row. Header: title + desc and
 * «جولة سريعة» (the role's first suggested tour not done yet: quickTourFor). Body: the 4 suggested tours of the role in
 * view (?as= switches the list) with role badges, minutes · steps and done / running state; «كل الجولات (N)» opens the
 * Sheet grouped by module. `param` = the `?tour=` value: 'start' starts the quick tour once, 'all' opens the Sheet; the
 * param is dropped from the URL first, so a reload doesn't restart the tour.
 */
function TourCard({ param }) {
  const t = useTranslations('tours.card')
  const th = useTranslations('help.tour')
  const tt = useTranslations('tours')
  const card = useStore(tourCardOf)
  const quick = useStore(quickTourFor)
  const view = useStore(tourUserKey)
  const tours = useTours()
  const start = useTourStart()
  const [open, setOpen] = React.useState(param === 'all')
  const id = React.useId()
  const onStart = (key) => {
    setOpen(false)
    start?.(key)
  }
  const handled = React.useRef(false)
  React.useEffect(() => {
    if (handled.current || !param || !tours?.ready) return
    // Wait for the ?as= view to be applied (store-boot strips it): a tour started before the switch belongs to the old view.
    if (new URLSearchParams(window.location.search).has('as')) return
    handled.current = true
    // Drop ?tour= without a navigation: a router.replace here would race the tour's own move to its first route.
    const url = new URL(window.location.href)
    url.searchParams.delete('tour')
    window.history.replaceState(window.history.state, '', url.pathname + (url.searchParams.size ? `?${url.searchParams}` : '') + url.hash)
    // Next tick: the tours provider (a parent) boots its run in an effect that runs after this one on the same
    // commit and would replace a run started here.
    if (param === 'start' && quick) window.setTimeout(() => start?.(quick), 0)
  }, [param, tours?.ready, quick, view, start])
  if (!card.total) return null
  return (
    <GroupCard
      title={t('title')}
      titleId={id}
      description={t('desc')}
      data-slot="help-tour"
      data-tour="help-tour"
      aria-labelledby={id}
      action={
        quick ? (
          <Button
            variant="outline"
            onClick={() => onStart(quick)}
            disabled={!start}
            aria-label={`${th('title')} · ${tt(`${quick}.title`)}`}
            data-testid="help-quick-tour"
            className="max-md:h-11"
          >
            <Icon name="map" size={16} />
            {th('title')}
          </Button>
        ) : null
      }
    >
      <ul className="flex flex-col divide-y divide-border" data-slot="help-tour-suggested">
        {card.suggested.map((row) => (
          <li key={row.key}>
            <TourRow row={row} onStart={onStart} disabled={!start} />
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => setOpen(true)} className="self-start max-lg:min-h-11" data-testid="help-all-tours">
        <Icon name="video" size={16} />
        {t('allTours', { n: String(card.total) })}
      </Button>
      <ToursSheet open={open} onOpenChange={setOpen} groups={card.groups} total={card.total} onStart={onStart} disabled={!start} />
    </GroupCard>
  )
}

/* ------------------------------------------------------------------ support */

function SupportCard() {
  const t = useTranslations('help.support')
  const locale = useLocale()
  const rows = [
    {
      key: 'phone',
      label: t('phone'),
      value: SUPPORT_CONTACT.phone,
      ltr: true,
    },
    {
      key: 'email',
      label: t('email'),
      value: SUPPORT_CONTACT.email,
      ltr: true,
    },
    {
      key: 'whatsapp',
      label: t('whatsapp'),
      value: SUPPORT_CONTACT.whatsapp,
      ltr: true,
    },
    {
      key: 'hours',
      label: t('hours'),
      value: pick(SUPPORT_CONTACT.hours, locale),
    },
  ]
  return (
    <GroupCard title={t('title')} data-slot="help-support" className="h-full min-w-0">
      <InfoRows rows={rows} />
      <p className="type-caption text-muted-foreground">{t('note')}</p>
    </GroupCard>
  )
}

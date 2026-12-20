'use client'

// Wave 1 detail routes (brief §8 Wave 1, src/lib/id-fallback.js): the crumbs «الرئيسية › <module> › [section] › <record>»
// and a «نبنيها في الموجة N» Empty. The ids come from the pathname, never from the pre-rendered params: a record created
// in the browser opens the route's `_` page through 404.html, and <RestorePath> (shell) puts the real URL back.
// Before hydration (the seed only) → loading card; an id that isn't in the store → the Not found Empty.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useStore, useHydrated } from '@/lib/store/use-store'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { DETAILS, MODULES, detailParent, matchDetail, sectionHref } from './routes'
import { LoadingCard, RecordNotFound, WaveEmpty } from './placeholder-parts'

const nameOf = (rec, locale) => (rec ? pick(rec.name ?? rec.title, locale) : '')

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

export function DetailPage({ kind }) {
  const t = useTranslations('pages')
  const tc = useTranslations('common')
  const locale = useLocale()
  const pathname = usePathname()
  const hydrated = useHydrated()
  const def = DETAILS[kind]
  const mod = MODULES[def.module]
  const ids = matchDetail(kind, pathname) ?? []
  const [id, subId] = ids
  const record = useStore((s) => (def.collection && id ? ((s.data[def.collection] ?? []).find((r) => r.id === id) ?? null) : null))
  const provider = useStore((s) => (def.statement && subId ? ((s.data.providers ?? []).find((p) => p.id === subId) ?? null) : null))
  const settled = useSettled(ids.includes(PLACEHOLDER), pathname)

  // Crumbs: Home › module › (section) › record (› provider for a statement).
  const listHref = def.section ? sectionHref(def.module, def.section) : detailParent(kind, record)
  const trail = [{ label: tc('home'), href: '/' }, { label: t(`${def.module}.title`), href: def.section ? mod.href : listHref }]
  if (def.section) trail.push({ label: t(`${def.module}.sections.${def.section}`), href: listHref })

  let title
  let exists = true
  if (def.title) {
    title = t(def.title)
    trail.push({ label: title })
  } else if (def.statement) {
    const line = record?.lines?.find((l) => l.providerId === subId)
    exists = Boolean(line)
    title = nameOf(provider, locale) || nameOf(line, locale) || subId
    trail.push({ label: id, href: `/finance/settlements/${encodeURIComponent(id)}` }, { label: exists ? title : subId })
  } else {
    exists = Boolean(record)
    title = (def.named && nameOf(record, locale)) || id
    trail.push({ label: title })
  }

  let body
  if (def.title) body = <WaveEmpty icon={mod.icon} title={title} wave={mod.wave} />
  else if (!hydrated || !settled) body = <LoadingCard />
  else if (!exists) body = <RecordNotFound id={def.statement ? `${id} · ${subId}` : id} back={listHref} />
  else body = <WaveEmpty icon={mod.icon} title={title} wave={mod.wave} />

  return (
    <div data-slot="detail-page" data-kind={kind} data-state={!def.title && hydrated && settled && !exists ? 'not-found' : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={trail.map((c, i) => (i === trail.length - 1 ? { label: c.label } : c))} />
      {body}
    </div>
  )
}

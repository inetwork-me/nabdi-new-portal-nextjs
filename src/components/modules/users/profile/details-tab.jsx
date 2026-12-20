'use client'

// Details tab (A 31:6348 / 768 32:7969; WAVE3_MAP §2.3, §2.7). ≥ 1024: Main (start side, flex) = User card + Family
// card; Side 360 = Account card + Recent activity timeline. Columns are top-aligned stacks (Figma 636 / 544, §12 #16).
// Below 1024 one column: User card, Account card without the Language row; Family and Recent activity are not drawn
// at 768 and stay hidden there.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { shallowEqual, useStore } from '@/lib/store/use-store'
import { STATUS_TONE, profileOf, userRecords, userTickets } from '@/lib/domain/users'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { FLOW_CARD, InfoCard, InfoRows } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { Ltr, useUserText } from '../shared'
import { RowListCard, useRecordText, useShortWhen } from './parts'

export function DetailsTab({ user }) {
  return (
    <div data-slot="user-details" className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <UserCard user={user} />
        <FamilyCard user={user} className="max-lg:hidden" />
      </div>
      <div className="flex w-full flex-col gap-4 lg:w-90 lg:shrink-0">
        <AccountCard user={user} />
        <ActivityCard user={user} className="max-lg:hidden" />
      </div>
    </div>
  )
}

function UserCard({ user }) {
  const t = useTranslations('users.profile.details')
  const x = useUserText()
  const p = profileOf(user)
  const female = x.sex(user) === 'female'
  const joined = user.joinedOn ? t(female ? 'joined' : 'joinedMale', { date: x.hijri(user.joinedOn) }) : null
  const city = [x.city(user), x.pick(p.district)].filter(Boolean).join(' · ')
  const dob = p.dob ? `${x.hijri(p.dob)} · ${x.gregorian(p.dob)}` : '—'
  const rows = [
    { key: 'mobile', label: t('mobile'), value: p.mobile || user.mobile, ltr: true },
    { key: 'email', label: t('email'), value: p.email ?? t('noEmail'), ltr: Boolean(p.email) },
    { key: 'city', label: t('city'), value: city || '—' },
    { key: 'dob', label: t('dob'), value: dob },
    { key: 'sex', label: t('sex'), value: t(`sexes.${female ? 'female' : 'male'}`) },
    { key: 'insurance', label: t('insurance'), value: p.insurance ? x.pick(p.insurance) : t('noInsurance') },
  ]
  return (
    <Card data-slot="user-card" className={FLOW_CARD}>
      <div className="flex items-center gap-3">
        <Avatar initials={x.pick(user.initials)} className="size-12" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{x.name(user)}</h2>
          <p className="type-body-sm text-muted-foreground">
            <Ltr>{user.id}</Ltr>
            {[joined, t(`source.${p.source ?? 'app'}`)].filter(Boolean).map((s) => ` · ${s}`)}
          </p>
        </div>
        <Badge variant={STATUS_TONE[user.status] ?? 'secondary'}>{x.status(user.status)}</Badge>
      </div>
      <Separator />
      <InfoRows rows={rows} />
    </Card>
  )
}

function FamilyCard({ user, className }) {
  const t = useTranslations('users.profile.details')
  const x = useUserText()
  const sex = x.sex(user)
  const rows = (profileOf(user).family ?? []).map((f) => ({
    key: f.key,
    icon: 'user',
    title: `${x.pick(f.name)} · ${t(`relation.${f.relation}`, { sex })}`,
    desc: x.pick(f.desc),
  }))
  return <RowListCard data-slot="user-family" title={t('family')} rows={rows} empty={t('noFamily')} className={className} />
}

function AccountCard({ user }) {
  const t = useTranslations('users.profile.details')
  const tu = useTranslations('users')
  const x = useUserText()
  const p = profileOf(user)
  const when = useShortWhen()
  const reach = (p.reach ?? []).map((k) => {
    const w = tu(`channels.${k}`)
    return x.locale === 'en' ? w.charAt(0).toUpperCase() + w.slice(1) : w
  })
  const rows = [
    { key: 'signIn', label: t('signIn'), value: t(`signInWays.${p.signIn ?? 'mobileCode'}`) },
    { key: 'language', label: t('language'), value: t(`languages.${p.language ?? 'ar'}`), className: 'max-lg:hidden' },
    { key: 'last', label: t('lastSignIn'), value: p.lastSignIn ? `${when(p.lastSignIn.at)} · ${p.lastSignIn.device}` : '—' },
    { key: 'reach', label: t('reach', { sex: x.sex(user) }), value: reach.join(' · ') || '—' },
  ]
  return <InfoCard data-slot="user-account" title={t('account')} rows={rows} />
}

function ActivityCard({ user, className }) {
  const t = useTranslations('users.profile.details')
  const x = useUserText()
  const when = useShortWhen()
  const recordText = useRecordText(user)
  const p = profileOf(user)
  const records = useStore((s) => userRecords(s, user.id), shallowEqual)
  const tickets = useStore((s) => userTickets(s, user.id), shallowEqual)
  const sex = x.sex(user)
  let items
  if (p.activity) {
    items = p.activity.map((a) => ({
      key: a.key,
      title: a.titleRef ? (
        <>
          {x.pick(a.title)} <Ltr>{a.titleRef}</Ltr>
        </>
      ) : (
        x.pick(a.title)
      ),
      desc: (
        <>
          {when(a.at)}
          {' · '}
          {a.ref ? <Ltr>{a.ref}</Ltr> : x.pick(a.note)}
        </>
      ),
      at: a.at,
    }))
  } else {
    // Built from the store: the 3 latest bookings / orders / tickets of this user.
    const fromRecords = records.map((r) => {
      const provider = x.pick(r.providerName)
      const key = r.kind === 'pharmacy' ? 'ordered' : r.kind === 'homeVisit' ? 'homeVisit' : 'booked'
      return { key: r.id, at: r.at, title: t(`act.${key}`, { sex, provider, service: recordText(r).title }), desc: <><Ltr>{r.id}</Ltr></> }
    })
    const fromTickets = tickets.map((tk) => ({
      key: tk.id,
      at: tk.createdAt,
      title: (
        <>
          {t('act.ticket', { sex })} <Ltr>{tk.id}</Ltr>
        </>
      ),
      desc: x.pick(tk.subject),
    }))
    items = [...fromRecords, ...fromTickets]
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 3)
      .map((it) => ({ ...it, desc: (
        <>
          {when(it.at)}
          {' · '}
          {it.desc}
        </>
      ) }))
  }
  const steps = items.map((it) => ({ key: it.key, title: it.title, desc: it.desc, state: 'done' }))
  return (
    <ActivityTimelineCard
      data-slot="user-activity"
      title={t('activity')}
      steps={steps}
      className={className}
      footer={!steps.length ? <p className="type-body-sm text-muted-foreground">{t('noActivity')}</p> : null}
    />
  )
}

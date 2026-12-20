'use client'

// Drag reorder list (WAVE0_MAP §18; file C AR 1003:3324 / EN 1014:4483, Banners › Active tab).
// Row h 100, py 14, gap 16, Separators: handle `hamburger-menu` 20 · position Badge Secondary Soft · thumb 200×72
// (primary, r8, title 14 Medium + Offer badge on offers) · name Label 16 + meta Caption · CTR at the end.
// Dragging row: `background` fill, r12, px 12, the large shadow.
// Pointer: press the handle and move (plain pointer events, no library). Keyboard (brief §7.9): focus the handle,
// Space/Enter picks the row up, ↑/↓ move it, Space/Enter drops it, Esc puts it back; every step is announced in an
// aria-live region. Save order / Cancel sit in the page actions (ReorderActions) or come from the caller.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ActionPair } from './parts'
import { moveItem } from './rules'

/** Banner thumb 200×72 (primary, r8, padding 8/12): title 14 Medium + Offer badge (gold, offers only). */
export function BannerThumb({ title, offer, className }) {
  return (
    <div aria-hidden="true" className={cn('flex h-18 w-50 shrink-0 flex-col justify-center gap-1 overflow-hidden rounded-md bg-primary px-3 py-2 text-primary-foreground max-sm:hidden', className)}>
      <p className="line-clamp-2 type-label-sm">{title}</p>
      {offer && (
        <Badge variant="offer" tone="solid" className="self-start">
          <bdi>{offer}</bdi>
        </Badge>
      )}
    </div>
  )
}

/**
 * items: [{ id, title, meta, ctr (e.g. '3.1%'), offer (badge text | null) }] in their current order.
 * onChange(nextItems) on every move (controlled); `announce` copy comes from portal.growth.reorder.
 */
export function ReorderList({ items, onChange, className }) {
  const t = useTranslations('portal.growth.reorder')
  const [grab, setGrab] = React.useState(null) // { id, from } while picked up by keyboard
  const [drag, setDrag] = React.useState(null) // id while dragged with the pointer
  const [message, setMessage] = React.useState('')
  const listRef = React.useRef(null)
  const handles = React.useRef({})
  const hintId = React.useId()
  const total = items.length
  const indexOf = (id) => items.findIndex((x) => x.id === id)

  const moving = React.useRef(false) // a keyboard move re-renders the row and can blur the handle: not a real blur
  const focusHandle = (id) =>
    requestAnimationFrame(() => {
      handles.current[id]?.focus()
      moving.current = false
    })
  // Tabbing / clicking away while picked up drops the item where it is (it never stays grabbed off-focus).
  const onBlur = (item) => {
    if (moving.current || grab?.id !== item.id) return
    setGrab(null)
    setMessage(t('dropped', { name: item.title, position: indexOf(item.id) + 1, total }))
  }

  const onKeyDown = (e, item) => {
    const i = indexOf(item.id)
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (grab?.id === item.id) {
        setGrab(null)
        setMessage(t('dropped', { name: item.title, position: i + 1, total }))
      } else {
        setGrab({ id: item.id, from: i })
        setMessage(t('grabbed', { name: item.title, position: i + 1, total }))
      }
      return
    }
    if (grab?.id !== item.id) return
    if (e.key === 'Escape') {
      e.preventDefault()
      moving.current = true
      onChange?.(moveItem(items, i, grab.from))
      setGrab(null)
      setMessage(t('cancelled', { name: item.title, position: grab.from + 1, total }))
      focusHandle(item.id)
      return
    }
    const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!dir) return
    e.preventDefault()
    const to = Math.max(0, Math.min(total - 1, i + dir))
    if (to === i) return
    moving.current = true
    onChange?.(moveItem(items, i, to))
    setMessage(t('moved', { name: item.title, position: to + 1, total }))
    focusHandle(item.id)
  }

  const onPointerDown = (e, item) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag(item.id)
  }
  const onPointerMove = (e, item) => {
    if (drag !== item.id || !listRef.current) return
    const rows = [...listRef.current.querySelectorAll('[data-reorder-row]')]
    const i = indexOf(item.id)
    let to = rows.findIndex((r) => {
      const box = r.getBoundingClientRect()
      return e.clientY < box.top + box.height / 2
    })
    if (to === -1) to = rows.length - 1
    else if (to > i) to -= 1
    if (to !== i) onChange?.(moveItem(items, i, to))
  }
  const onPointerUp = (e, item) => {
    if (drag !== item.id) return
    setDrag(null)
    setMessage(t('dropped', { name: item.title, position: indexOf(item.id) + 1, total }))
  }

  return (
    <Card className={cn('gap-0 py-2 md:px-6 md:py-2', className)}>
      <p id={hintId} className="sr-only">
        {t('keyboardHint')}
      </p>
      <ol ref={listRef} aria-label={t('listLabel')} className="flex flex-col">
        {items.map((item, i) => {
          const active = grab?.id === item.id || drag === item.id
          return (
            <li key={item.id} data-reorder-row className="flex flex-col">
              {i > 0 && <Separator />}
              <div
                data-state={active ? 'dragging' : undefined}
                className={cn(
                  'flex min-h-25 items-center gap-4 py-3.5 transition-shadow',
                  active && 'relative z-10 my-1 rounded-xl bg-background px-3 shadow-lg',
                )}
              >
                <SimpleTooltip label={t('handle', { name: item.title, position: i + 1, total })}>
                  <button
                    ref={(el) => {
                      handles.current[item.id] = el
                    }}
                    type="button"
                    aria-label={t('handle', { name: item.title, position: i + 1, total })}
                    aria-describedby={hintId}
                    aria-pressed={grab?.id === item.id}
                    onKeyDown={(e) => onKeyDown(e, item)}
                    onBlur={() => onBlur(item)}
                    onPointerDown={(e) => onPointerDown(e, item)}
                    onPointerMove={(e) => onPointerMove(e, item)}
                    onPointerUp={(e) => onPointerUp(e, item)}
                    onPointerCancel={(e) => onPointerUp(e, item)}
                    className={cn(
                      'inline-flex size-8 shrink-0 touch-none items-center justify-center rounded-md text-foreground outline-none max-lg:size-11',
                      'focus-visible:ring-[3px] focus-visible:ring-ring/50 hover:bg-accent',
                      drag === item.id ? 'cursor-grabbing' : 'cursor-grab',
                    )}
                  >
                    <Icon name="hamburger-menu" size={20} />
                  </button>
                </SimpleTooltip>
                <Badge variant="secondary" tone="soft" className="size-6 shrink-0 justify-center tabular-nums">
                  {i + 1}
                </Badge>
                <BannerThumb title={item.title} offer={item.offer} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="type-label text-foreground">{item.title}</p>
                  <p className="type-caption text-muted-foreground">
                    <bdi>{item.meta}</bdi>
                  </p>
                </div>
                {item.ctr && (
                  <p className="shrink-0 type-label-sm text-foreground">
                    {t('ctr', { value: `\u2066${item.ctr}\u2069` })}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <p aria-live="assertive" className="sr-only">
        {message}
      </p>
    </Card>
  )
}

/**
 * Active tab with reorder (C 1003:3324): Tabs Segmented (All · Active · Scheduled · Ended) + Cancel / Save order,
 * the info Alert, the list. initial: items in saved order. onSave(items). tab / onTabChange: the page's tab state.
 */
export function BannerReorder({ initial, onSave, tab = 'active', onTabChange, className }) {
  const t = useTranslations('portal.growth.reorder')
  const [items, setItems] = React.useState(initial)
  const dirty = items.map((x) => x.id).join() !== initial.map((x) => x.id).join()
  return (
    <div data-slot="banner-reorder" className={cn('flex flex-col gap-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={onTabChange}>
          <TabsList aria-label={t('tabsLabel')}>
            {['all', 'active', 'scheduled', 'ended'].map((k) => (
              <TabsTrigger key={k} value={k} className="max-lg:h-11">
                {t(`tabs.${k}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <ActionPair>
          <Button variant="outline" disabled={!dirty} onClick={() => setItems(initial)}>
            {t('cancel')}
          </Button>
          <Button disabled={!dirty} onClick={() => onSave?.(items)}>
            <Icon name="tick-circle" size={16} />
            {t('save')}
          </Button>
        </ActionPair>
      </div>
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
      <ReorderList items={items} onChange={setItems} />
    </div>
  )
}

'use client'

// Compact page top (brief §5b, WAVE0 map B6). No page title block: the page name is the last breadcrumb crumb.
// TabsRow (Bookings › New requests 17:6129 / EN 33:11387): flex justify-between, first child of the content.
//   Tabs = DS Tabs Segmented (glass) at the logical start; tabs are routes (onValueChange or the tab's href).
//   Page actions at the logical end, gap 2, Buttons default (36): LEFT → RIGHT in both languages export · secondary ·
//   primary (= primary rightmost; DOM in reading order via primaryRightmost). No tabs → actions-only row at the end.
//   No actions and no tabs → renders nothing.
//   Below 1024 (768 frame 17:6451): only the primary, as a round Icon Button (aria-label + tooltip = its label); the tab
//   triggers are 44 px tall there (touch targets, brief §7.9; lead decision Wave 4 Q5).
//   v1.1 #9 (A 18:6784, menu 72:22005): when the page also has export / secondary / `actions.more` items, a round Outline
//   ⋯ (`more`, aria + tooltip common.more «المزيد») sits next to the round primary: AR [⋯][+] primary rightmost, EN
//   primary last (primaryRightmost). Its menu = the actions hidden below 1024 in desktop order: export → secondary → more.
//   Without a primary, export / secondary stay full buttons (as before). Tour anchor: `<prefix>-more`.
// GreetingRow (Dashboard only, Charity A 28:5616 / EN 29:5405): ~66 high; greeting (24 SemiBold, type-h3) + date line
//   (14 Regular muted, type-body-sm) at the start, page actions at the end (same rules).
// Role-only actions (brief §6g): `disabledReason` keeps the action visible but disabled, with the reason as a tooltip
//   (a focusable wrapper carries the tooltip, since a disabled button gets no pointer or focus events).
// Tour anchors (Wave 7, WAVE7_PLUMBING §5): every tab trigger is `data-tour="tab-<value>"`; page actions are
//   `<prefix>-export|secondary|primary` (prefix 'page'; GreetingRow 'greeting'; the round compact primary carries the
//   same id — the engine takes the first VISIBLE match). A disabled action puts the id on its tooltip wrapper.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link, useRouter } from '@/i18n/navigation'
import { primaryRightmost } from '@/lib/reading-order'
import { rememberTrigger } from '@/lib/focus-return'
import { inPageUrl } from '@/lib/in-page-url'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

/**
 * Disabled with a reason: the tooltip sits on a focusable wrapper (disabled buttons get no events). The wrapper is the
 * one control screen readers meet (role=button, aria-disabled, label + reason); the visual Button inside is aria-hidden.
 */
function Blocked({ reason, label, tour, fallback, children }) {
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} data-disabled-reason={reason} data-tour={tour} data-tour-fallback={fallback} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {children}
      </span>
    </SimpleTooltip>
  )
}

/**
 * One action: { label, icon, compactIcon, onClick, href, disabled, disabledReason, loading, variant?, size? }.
 * The action's own `variant` ('destructive', …) / `size` ('sm') win over the slot's (used by the `after` slot).
 * action.tour = a guided-tour id of its own («run-approve»): set as `data-tour-fallback`, so the slot id (page-primary…)
 * stays and tours can target either (logic.js targetSelectors).
 */
function ActionButton({ action, variant: slotVariant, tour }) {
  const { label, icon, onClick, href, disabled, disabledReason, loading, tour: own } = action
  const variant = action.variant ?? slotVariant
  const size = action.size
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {label}
    </>
  )
  if (disabledReason) {
    return (
      <Blocked reason={disabledReason} label={label} tour={tour} fallback={own}>
        <Button variant={variant} size={size} disabled tabIndex={-1} aria-hidden="true">
          {content}
        </Button>
      </Blocked>
    )
  }
  if (href) {
    return (
      <Button variant={variant} size={size} asChild>
        <Link href={href} data-tour={tour} data-tour-fallback={own}>
          {content}
        </Link>
      </Button>
    )
  }
  return (
    <Button variant={variant} size={size} onClick={onClick} disabled={disabled} loading={loading} data-tour={tour} data-tour-fallback={own}>
      {content}
    </Button>
  )
}

/** Round primary Icon Button for < 1024 (FIGMA 768: `add` 36 round). */
function CompactPrimary({ action, tour }) {
  const { label, onClick, href, disabled, disabledReason } = action
  // compactIcon: the round button's icon when the full button has none (e.g. «احفظ التغييرات»).
  const icon = action.compactIcon ?? action.icon ?? 'add'
  const variant = action.variant // e.g. the Destructive «ألغِ الحملة» (WAVE7 review M1); default otherwise
  if (disabledReason) {
    return (
      <Blocked reason={disabledReason} label={label} tour={tour} fallback={action.tour}>
        <Button variant={variant} size="icon" shape="round" disabled tabIndex={-1} aria-hidden="true">
          <Icon name={icon} size={16} />
        </Button>
      </Blocked>
    )
  }
  const btn = href ? (
    <Button variant={variant} size="icon" shape="round" aria-label={label} asChild>
      <Link href={href} data-tour={tour} data-tour-fallback={action.tour}>
        <Icon name={icon} size={16} />
      </Link>
    </Button>
  ) : (
    <Button variant={variant} size="icon" shape="round" aria-label={label} onClick={onClick} disabled={disabled} data-tour={tour} data-tour-fallback={action.tour}>
      <Icon name={icon} size={16} />
    </Button>
  )
  return <SimpleTooltip label={label}>{btn}</SimpleTooltip>
}

/** Round Outline icon button with its tooltip; takes the menu trigger's props (Slot) and passes them to the Button. */
function MoreTrigger({ label, tour, ...props }) {
  return (
    <SimpleTooltip label={label}>
      <Button variant="outline" size="icon" shape="round" aria-label={label} data-tour={tour} {...props}>
        <Icon name="more" size={16} />
      </Button>
    </SimpleTooltip>
  )
}

/** A menu row with a disabled reason: label + the reason as a muted caption (pattern of the visit detail ⋯). */
function MenuReason({ label, reason }) {
  return (
    <span className="flex flex-col">
      <span>{label}</span>
      <span className="type-caption text-muted-foreground">{reason}</span>
    </span>
  )
}

/**
 * The ⋯ «المزيد» menu below 1024 (v1.1 #9). items: [{ key, label, icon, onSelect, disabled, disabledReason, variant }];
 * an action with an href navigates on select.
 */
function MoreMenu({ items, tour }) {
  const t = useTranslations('common')
  const router = useRouter()
  const label = t('more')
  const rows = items.map((it) => {
    const blocked = Boolean(it.disabledReason)
    return {
      key: it.key,
      icon: it.icon,
      tour: it.tour,
      label: blocked ? <MenuReason label={it.label} reason={it.disabledReason} /> : it.label,
      variant: blocked ? undefined : it.variant,
      disabled: blocked || Boolean(it.disabled),
      onSelect: it.onSelect ?? it.onClick ?? (it.href ? () => router.push(it.href) : undefined),
    }
  })
  return <ResponsiveMenu title={label} trigger={<MoreTrigger label={label} tour={tour} />} items={rows} />
}

/**
 * actions = { export, secondary, after, primary, more, menu } (any can be missing). Export defaults to the `export` icon.
 * after = an action that comes right after `secondary` in reading order in BOTH languages (EN: secondary · after ·
 * primary, left → right; AR: primary · secondary · after, right → left), e.g. Supply's Destructive «ارفض» / «أوقف
 * المزوّد» or «حمّل الفاتورة» (WAVE6 review M2/M3). Outline unless it carries its own `variant` / `size`. Without
 * `after` the row renders exactly as before.
 * more = [{ key, label, icon, onSelect, disabled, disabledReason, variant }]: extra rows of the ⋯ menu below 1024 only
 * (e.g. a destructive cancel); never shown as buttons ≥ 1024.
 * menu = rows of the same shape that live in a ⋯ menu at every width: ≥ 1024 a round Outline ⋯ at the far end from the
 * primary (AR: primary rightmost, ⋯ leftmost); below 1024 they join the folded ⋯ after export / secondary / more
 * (Finance statement «حمّل Excel», Wave 5 S9).
 * Full row ≥ 1024; below it the round primary with a ⋯ menu of export / secondary / more (v1.1 #9) — or, without a
 * primary, the other buttons as they are.
 * collapse={false} keeps the full row at every width (in-content section heads).
 * tour: data-tour prefix of the buttons ('page' → page-export / page-secondary / page-primary / page-more; null = none).
 */
export function PageActions({ actions, collapse = true, tour = 'page', className }) {
  const locale = useLocale()
  if (!actions) return null
  const { export: exp, secondary, after, primary, more = [], menu = [], moreOnly = false } = actions
  const menuRows = Array.isArray(menu) ? menu : []
  if (!exp && !secondary && !after && !primary && !menuRows.length) return null
  // moreOnly (no primary): below 1024 the actions fold into the ⋯ menu alone (Charity Compare 768, B 2016:2951).
  const folds = collapse && (primary || moreOnly)
  const hidden = folds
    ? [
        exp && { key: 'export', ...exp, icon: exp.icon ?? 'export' },
        secondary && { key: 'secondary', ...secondary },
        after && { key: 'after', ...after },
        ...(Array.isArray(more) ? more : []),
        ...menuRows,
      ].filter((a) => a && !a.wideOnly) // wideOnly: shown ≥ 1024 only, never folded into ⋯ (Charity case offers 768, B 2016:3436)
    : []
  const menuEl = menuRows.length > 0 && <MoreMenu key="menu" items={menuRows} tour={tour ? `${tour}-more` : undefined} />
  const expEl = exp && <ActionButton key="export" variant="outline" action={{ ...exp, icon: exp.icon ?? 'export' }} tour={tour ? `${tour}-export` : undefined} />
  const secondaryEl = secondary && <ActionButton key="secondary" variant="outline" action={secondary} tour={tour ? `${tour}-secondary` : undefined} />
  const afterEl = after && <ActionButton key="after" variant="outline" action={after} tour={tour ? `${tour}-after` : undefined} />
  const primaryEl = primary && <ActionButton key="primary" variant="default" action={primary} tour={tour ? `${tour}-primary` : undefined} />
  // DOM = reading order. Without `after` this is primaryRightmost([menu, export, secondary, primary]) as before.
  const full = (locale === 'ar' ? [primaryEl, secondaryEl, afterEl, expEl, menuEl] : [menuEl, expEl, secondaryEl, afterEl, primaryEl]).filter(Boolean)
  // Remember the pressed action (by its data-tour id) so the overlay it opens can give focus back to it, or to its
  // visible twin, when the trigger remounted meanwhile (WAVE10 §3.3b). Rows of the ⋯ menu live in a portal (not in
  // this DOM subtree) and unmount: the ⋯ trigger is the return target then.
  const remember = (e) => {
    const el = e.target instanceof Element ? e.target.closest('[data-tour], [data-tour-fallback]') : null
    if (el && e.currentTarget.contains(el)) {
      const id = el.getAttribute('data-tour')
      const fb = el.getAttribute('data-tour-fallback')
      rememberTrigger(id, fb, tour && id?.startsWith(`${tour}-`) ? `${tour}-more` : null)
    } else if (tour) rememberTrigger(`${tour}-more`)
  }
  return (
    <div data-slot="page-actions" onClickCapture={remember} className={cn('flex shrink-0 items-center gap-2', className)}>
      <div className={cn('flex items-center gap-2', folds && 'max-lg:hidden')}>{full}</div>
      {folds && (
        <div className="flex items-center gap-2 lg:hidden">
          {primaryRightmost(
            [
              hidden.length > 0 && <MoreMenu key="more" items={hidden} tour={tour ? `${tour}-more` : undefined} />,
              primary && <CompactPrimary key="primary" action={primary} tour={tour ? `${tour}-primary` : undefined} />,
            ].filter(Boolean),
            locale,
          )}
        </div>
      )}
    </div>
  )
}

/**
 * tabs = [{ value, label, href, icon, count, tour? (data-tour, default `tab-<value>`) }]. value: current tab. onValueChange(value) — defaults to router.push(tab.href).
 * label: aria-label of the tab list. actions: see PageActions.
 */
export function TabsRow({ tabs, value, onValueChange, label, actions, className }) {
  const router = useRouter()
  const hasTabs = tabs?.length > 0
  const hasActions = actions && (actions.export || actions.secondary || actions.after || actions.primary)
  if (!hasTabs && !hasActions) return null
  const change = (v) => {
    if (onValueChange) return onValueChange(v)
    const tab = tabs.find((x) => x.value === v)
    if (!tab?.href) return
    // same page, new ?tab=: push the URL in the browser (no server round trip; see lib/in-page-url.js)
    const local = typeof window !== 'undefined' ? inPageUrl(tab.href, window.location.pathname) : null
    if (local) {
      // Radix fires onValueChange on mousedown and on focus: never push the same URL twice
      if (local !== window.location.pathname + window.location.search) window.history.pushState(null, '', local)
    } else router.push(tab.href)
  }
  return (
    <div data-slot="tabs-row" className={cn('flex min-w-0 items-center gap-4 max-sm:flex-wrap max-sm:gap-3', hasTabs ? 'justify-between' : 'justify-end', className)}>
      {hasTabs && (
        <Tabs value={value} onValueChange={change} className="min-w-0">
          {/* Below lg: 44 px tabs (touch target), 8 px sides, no gap. Figma keeps the DS 29 px height on purpose: accepted
              difference, user 2026-12-22 (Main Portal/docs/NOTES_FROM_CODE_V1.md, outside this repo, "User decisions"). Don't "fix" it back to 29. */}
          <TabsList aria-label={label} className="max-lg:gap-0">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} icon={tab.icon} count={tab.count} data-tour={tab.tour ?? `tab-${tab.value}`} className="max-lg:h-11 max-lg:px-2">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      <PageActions actions={actions} />
    </div>
  )
}

/** Pages without tabs: the actions-only row at the logical end. */
export function ActionsRow({ actions, className }) {
  return <TabsRow actions={actions} className={className} />
}

/** Dashboard only. title: «صباح الخير يا سارة»; caption: the date line (Hijri · Gregorian · branch). */
export function GreetingRow({ title, caption, actions, className }) {
  return (
    <div data-slot="greeting-row" className={cn('flex min-h-16 items-center justify-between gap-4', className)}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="type-h3 text-foreground">{title}</h1>
        {caption && <p className="type-body-sm text-muted-foreground">{caption}</p>}
      </div>
      <PageActions actions={actions} tour="greeting" />
    </div>
  )
}

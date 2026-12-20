// Wave 1 route map (brief §5c, WAVE1_MAP §4–5): every module's page top (tabs / side sections + page actions) and every
// detail route, as placeholders until the module's own wave (brief §8). Labels live in messages/<locale>/pages.json.
// Action spec: { label (pages key), icon, compactIcon, href, action (roles.js ACTIONS key) | roles + deny }.
//   action / roles → a role without the right sees the button disabled with the tooltip pages.deny.<action|deny>
//   (brief §6b: never hidden). No href → a "coming soon" toast until the module's wave wires it.

const EXPORT = { label: 'common.export', icon: 'export' }

/** Tab / section modules. tabs: [value] (labels pages.<module>.tabs.<value>); param: the query key (default 'tab'). */
export const MODULES = {
  dashboard: { wave: 10, href: '/', icon: 'category' },
  providers: {
    wave: 2,
    href: '/providers',
    icon: 'hospital',
    tabs: ['new', 'waiting', 'active', 'suspended'],
    actions: () => ({ export: EXPORT, primary: { label: 'providers.actions.invite', icon: 'add', action: 'provider.invite' } }),
  },
  users: {
    wave: 3,
    href: '/users',
    icon: 'profile-2-user',
    tabs: ['all', 'active', 'blocked'],
    actions: () => ({ export: EXPORT, primary: { label: 'users.actions.messageGroup', compactIcon: 'sms', action: 'user.message' } }),
  },
  charities: {
    wave: 3,
    href: '/charities',
    icon: 'lovely',
    tabs: ['new', 'approved', 'rejected'],
    actions: () => ({ export: EXPORT, primary: { label: 'charities.actions.invite', icon: 'add', action: 'charity.invite' } }),
  },
  bookings: {
    wave: 4,
    href: '/bookings',
    icon: 'calendar-2',
    tabs: ['bookings', 'home-visits', 'pharmacy', 'tickets'],
    actions: () => ({ export: EXPORT, primary: { label: 'bookings.actions.openTicket', icon: 'add', action: 'ticket.handle' } }),
  },
  finance: {
    wave: 5,
    href: '/finance',
    icon: 'wallet-money',
    tabs: ['weekly', 'history', 'refunds', 'rules'],
    // Weekly: «جهّز التسوية»; the auditor reads «شوف التسوية» and opens the open settlement read-only (brief §6b).
    actions: (tab, { role, openSettlement }) => {
      if (tab !== 'weekly') return { export: EXPORT }
      if (role === 'auditor')
        return {
          export: EXPORT,
          primary: { label: 'finance.actions.viewSettlement', compactIcon: 'eye', href: openSettlement ? `/finance/settlements/${openSettlement}` : undefined },
        }
      return { export: EXPORT, primary: { label: 'finance.actions.run', compactIcon: 'arrow-swap-horizontal', action: 'settlement.prepare' } }
    },
  },
  supply: {
    wave: 6,
    href: '/supply',
    icon: 'box',
    sections: [
      { key: 'overview', icon: 'category' },
      { key: 'facilities', icon: 'hospital' },
      { key: 'suppliers', icon: 'box' },
      { key: 'orders', icon: 'receipt-2' },
      { key: 'disputes', icon: 'danger' },
      { key: 'commissions', icon: 'percentage-square' },
      { key: 'catalogue', icon: 'document-text' },
      { key: 'noof', icon: 'message-text' },
    ],
    actions: (section) => {
      switch (section) {
        case 'suppliers':
          return { export: EXPORT, primary: { label: 'supply.actions.inviteSupplier', icon: 'add', action: 'supplier.review' } }
        case 'commissions':
          return { export: EXPORT, primary: { label: 'supply.actions.changeCommission', compactIcon: 'percentage-square', action: 'supply.commission' } }
        case 'catalogue':
          return { export: EXPORT, primary: { label: 'supply.actions.addItem', icon: 'add', action: 'supply.catalogue' } }
        case 'noof':
          return { primary: { label: 'supply.actions.save', compactIcon: 'tick-circle', action: 'supply.noof' } }
        default:
          return { export: EXPORT }
      }
    },
  },
  banners: {
    wave: 7,
    href: '/banners',
    icon: 'gallery',
    tabs: ['all', 'active', 'scheduled', 'ended'],
    // Export only on All (WAVE1_MAP §4.8). Active's reorder mode (Cancel / Save order) is the Banners page's own
    // `after` / primary slot (Wave 7, WAVE7_MAP §2.2).
    actions: (tab) => {
      const create = { label: 'banners.actions.new', icon: 'add', action: 'banner.edit', href: '/banners/new' }
      return tab === 'all' ? { export: EXPORT, primary: create } : { primary: create }
    },
  },
  notifications: {
    wave: 7,
    href: '/notifications',
    icon: 'notification',
    tabs: ['matrix', 'templates', 'campaigns', 'log'],
    // WAVE7_MAP §4, §14.14–14.15: «حملة جديدة» is the Primary everywhere with `send-2`; on Matrix «احفظ التغييرات»
    // (tick-circle) is the Outline next to it (the Matrix tab disables it until something changed).
    actions: (tab) => {
      const campaign = { label: 'notifications.actions.newCampaign', icon: 'send-2', action: 'campaign.send', href: '/notifications/campaigns/new' }
      switch (tab) {
        case 'matrix':
          return {
            secondary: { label: 'notifications.actions.saveChanges', icon: 'tick-circle', action: 'notifications.matrix' },
            primary: campaign,
          }
        case 'templates':
          return { primary: { label: 'notifications.actions.newTemplate', icon: 'add', action: 'template.edit', href: '/notifications/templates/new' } }
        case 'campaigns':
          return { primary: campaign }
        default:
          return { export: EXPORT, primary: campaign }
      }
    },
  },
  shipping: {
    wave: 8,
    href: '/shipping',
    icon: 'truck-fast',
    tabs: ['shipments', 'late', 'zones', 'settings'],
    // Shipments / Late: «صدّر» is the only action, Outline (WAVE8_MAP §2.1–2.2, §14.15: Figma wins over WAVE1_MAP §4.10's
    // Primary). Zones: Primary «منطقة جديدة» `add`; Settings: Primary «احفظ الإعدادات» `tick-circle` (the Settings tab
    // disables it until something changed). 768: no Export on Late (the Late tab hides it below md).
    actions: (tab) => {
      if (tab === 'zones') return { primary: { label: 'shipping.actions.newZone', icon: 'add', action: 'zone.new' } }
      if (tab === 'settings') return { primary: { label: 'shipping.actions.saveSettings', icon: 'tick-circle', action: 'shipping.settings' } }
      return { export: EXPORT }
    },
  },
  noof: {
    wave: 8,
    href: '/noof',
    icon: 'magic-star',
    tabs: ['conversations', 'handed-over', 'follow-ups', 'settings'],
    // WAVE8_MAP §4: Conversations Outline «صدّر» only; Handed over / Follow-ups no actions; Settings Outline «أضف معلومة»
    // `add` + Primary «احفظ الإعدادات» `tick-circle` (Save disabled until a rule / hour changed).
    actions: (tab) => {
      if (tab === 'conversations') return { export: EXPORT }
      if (tab === 'settings')
        return {
          secondary: { label: 'noof.actions.addKnowledge', icon: 'add', action: 'noof.knowledge' },
          primary: { label: 'noof.actions.saveSettings', icon: 'tick-circle', action: 'noof.rules' },
        }
      return null
    },
  },
  reports: {
    wave: 9,
    href: '/reports',
    icon: 'graph',
    param: 'period',
    tabs: ['1448', '1447', 'custom'],
    actions: () => ({ primary: { label: 'reports.actions.export', icon: 'export', action: 'report.export' } }),
  },
  settings: {
    wave: 9,
    href: '/settings',
    icon: 'setting-2',
    sections: [
      { key: 'team', icon: 'profile-2-user' },
      { key: 'roles', icon: 'shield-tick' },
      { key: 'audit', icon: 'document-text' },
      { key: 'cities', icon: 'location' },
      { key: 'vat', icon: 'receipt-2' },
      { key: 'integrations', icon: 'link' },
    ],
    // WAVE9_MAP §1, §13: Team Primary «ادعُ مشرف» `user-add` (768: round icon-only); Roles «احفظ التغييرات» = the matrix
    // save (roles.matrix); Audit Outline sm «صدّر» (audit.export: super, finance manager, auditor); Cities «أضف مدينة»
    // (city.edit); VAT «احفظ التغييرات» (invoice.edit); Integrations: no actions.
    actions: (section) => {
      switch (section) {
        case 'team':
          return { primary: { label: 'settings.actions.inviteAdmin', icon: 'user-add', action: 'admin.invite' } }
        case 'roles':
          return { primary: { label: 'settings.actions.saveChanges', icon: 'tick-circle', action: 'roles.matrix' } }
        case 'audit':
          return { export: { ...EXPORT, action: 'audit.export' } }
        case 'cities':
          return { primary: { label: 'settings.actions.addCity', icon: 'add', action: 'city.edit' } }
        case 'vat':
          return { primary: { label: 'settings.actions.saveChanges', icon: 'tick-circle', action: 'invoice.edit' } }
        default:
          return null
      }
    },
  },
  alerts: {
    wave: 9,
    href: '/alerts',
    icon: 'notification-bing',
    tabs: ['all', 'unread', 'action'],
    actions: () => ({ secondary: { label: 'alerts.actions.markAllRead', icon: 'tick-circle' } }),
  },
  help: {
    wave: 9,
    href: '/help',
    icon: 'message-question',
    // WAVE9_MAP §1: Help «تواصل مع الدعم» is an Outline (secondary) with `headphone`, not a Primary.
    actions: () => ({ secondary: { label: 'help.actions.contactSupport', icon: 'headphone' } }),
  },
}

export const sectionKeys = (module) => MODULES[module].sections.map((s) => s.key)

/**
 * Detail routes (src/lib/id-fallback.js DETAIL_ROUTES + /banners/new + /notifications/templates/new + /notifications/campaigns/new).
 * pattern: matched against the locale-less pathname; its groups are the ids. collection: state.data key of the record.
 * section: the side-nav section the record sits under (Supply / Settings). parent: the list the module crumb opens
 * (a string, or a function of the record — detailParent()). 
 * named: the last crumb is the record's name (else its id).
 */
export const DETAILS = {
  providerRequest: { module: 'providers', pattern: /^\/providers\/requests\/([^/]+)\/?$/, collection: 'providers', parent: '/providers?tab=new', named: true },
  provider: { module: 'providers', pattern: /^\/providers\/([^/]+)\/?$/, collection: 'providers', parent: '/providers?tab=active', named: true },
  user: { module: 'users', pattern: /^\/users\/([^/]+)\/?$/, collection: 'users', named: true },
  charityRequest: { module: 'charities', pattern: /^\/charities\/requests\/([^/]+)\/?$/, collection: 'charities', parent: '/charities?tab=new', named: true },
  charity: { module: 'charities', pattern: /^\/charities\/([^/]+)\/?$/, collection: 'charities', parent: '/charities?tab=approved', named: true },
  order: { module: 'bookings', pattern: /^\/bookings\/orders\/([^/]+)\/?$/, collection: 'bookings', parent: '/bookings?tab=pharmacy' },
  ticket: { module: 'bookings', pattern: /^\/bookings\/tickets\/([^/]+)\/?$/, collection: 'tickets', parent: '/bookings?tab=tickets' },
  refund: { module: 'bookings', pattern: /^\/bookings\/refunds\/([^/]+)\/?$/, collection: 'refunds' },
  booking: { module: 'bookings', pattern: /^\/bookings\/([^/]+)\/?$/, collection: 'bookings' },
  statement: { module: 'finance', pattern: /^\/finance\/settlements\/([^/]+)\/statements\/([^/]+)\/?$/, collection: 'settlements', statement: true },
  settlement: { module: 'finance', pattern: /^\/finance\/settlements\/([^/]+)\/?$/, collection: 'settlements' },
  supplierRequest: { module: 'supply', section: 'suppliers', pattern: /^\/supply\/suppliers\/requests\/([^/]+)\/?$/, collection: 'suppliers', named: true },
  supplier: { module: 'supply', section: 'suppliers', pattern: /^\/supply\/suppliers\/([^/]+)\/?$/, collection: 'suppliers', named: true },
  facility: { module: 'supply', section: 'facilities', pattern: /^\/supply\/facilities\/([^/]+)\/?$/, collection: 'facilities', named: true },
  supplyOrder: { module: 'supply', section: 'orders', pattern: /^\/supply\/orders\/([^/]+)\/?$/, collection: 'supplyOrders' },
  dispute: { module: 'supply', section: 'disputes', pattern: /^\/supply\/disputes\/([^/]+)\/?$/, collection: 'disputes' },
  bannerNew: { module: 'banners', pattern: /^\/banners\/new\/?$/, title: 'banners.actions.new' },
  bannerEdit: { module: 'banners', pattern: /^\/banners\/([^/]+)\/edit\/?$/, collection: 'banners' },
  template: { module: 'notifications', pattern: /^\/notifications\/templates\/([^/]+)\/?$/, collection: 'templates', parent: '/notifications?tab=templates' },
  message: { module: 'notifications', pattern: /^\/notifications\/messages\/([^/]+)\/?$/, collection: 'messages', parent: '/notifications?tab=log' },
  templateNew: { module: 'notifications', pattern: /^\/notifications\/templates\/new\/?$/, title: 'notifications.actions.newTemplate', parent: '/notifications?tab=templates' },
  campaignNew: { module: 'notifications', pattern: /^\/notifications\/campaigns\/new\/?$/, title: 'notifications.actions.newCampaign', parent: '/notifications?tab=campaigns' },
  campaign: { module: 'notifications', pattern: /^\/notifications\/campaigns\/([^/]+)\/?$/, collection: 'campaigns', parent: '/notifications?tab=campaigns' },
  // Wave 8 (WAVE8_MAP §14.14): the module crumb opens the owning tab — Late for a late shipment, Handed over for a
  // conversation waiting / with staff — else Shipments / Conversations. parent may be a function of the record.
  shipment: { module: 'shipping', pattern: /^\/shipping\/([^/]+)\/?$/, collection: 'shipments', parent: (r) => (r?.status === 'late' ? '/shipping?tab=late' : '/shipping?tab=shipments') },
  conversation: { module: 'noof', pattern: /^\/noof\/([^/]+)\/?$/, collection: 'conversations', parent: (r) => (r?.handedOver ? '/noof?tab=handed-over' : '/noof?tab=conversations') },
  audit: { module: 'settings', section: 'audit', pattern: /^\/settings\/audit\/([^/]+)\/?$/, collection: 'audit', parent: '/settings/audit' },
  admin: { module: 'settings', section: 'team', pattern: /^\/settings\/team\/([^/]+)\/?$/, collection: 'admins', named: true, parent: '/settings/team' },
}

/** The list a detail's module crumb opens: DETAILS parent (string or (record) => href), else the module's href. */
export function detailParent(kind, record) {
  const def = DETAILS[kind]
  const p = typeof def?.parent === 'function' ? def.parent(record) : def?.parent
  return p ?? MODULES[def?.module]?.href ?? '/'
}

/** The ids in a pathname for a detail kind (decoded), or null. */
export function matchDetail(kind, pathname) {
  const m = DETAILS[kind]?.pattern.exec(pathname ?? '')
  if (!m) return null
  return m.slice(1).map((v) => {
    try {
      return decodeURIComponent(v)
    } catch {
      return v
    }
  })
}

/** Href of a side-nav section. */
export const sectionHref = (module, key) => `${MODULES[module].href}/${key}`

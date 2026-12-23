// Guided tours · the 26-flow table (DESIGN_LOG «Flow → roles», brief §6i–§6j, docs/WAVE10_MAP.md §2.3 + §6). One row per
// flow = one tour. Pure data: tours.js builds the registry from it, tour access reads it, the unit test checks it.
//
// TourFlow:
//   id        the DESIGN_LOG flow number (1–27) = the tour id
//   key       the tour key (entry points, copy: messages/<loc>/tours*.json › <key>.*)
//   module    the «كل الجولات» Sheet group (TOUR_MODULES in tours.js; copy tours.card.modules.<module>)
//   opens     the sidebar module (roles.js MODULE_AREAS key) a role must be able to open to run the tour
//   roles     every role that gets the tour (word for word from DESIGN_LOG, parentheticals included)
//   scopes    { [role]: scope } for roles that run part of it; scope = a key of tours.ui.scope.* (badge «المالية · قراءة»):
//               'read' (walk-through, no write steps: lead decision 7) or the part they do ('commission', 'message', …)
//   abilities roles.js ACTIONS keys that gate the "do" steps (steps use `needs: '<ability>'`); [] = nothing to gate
//   routes    the page patterns the tour walks (':id' = any record; '?k=v' kept for the first step's tab)
//   seed      true when the tour consumes seed rows (a used row → «رجّع بيانات التجربة», WAVE10_MAP §2.4)
import { ROLES } from './roles'

/** @typedef {'super'|'operations'|'support'|'finance'|'financeManager'|'marketing'|'supply'|'auditor'} Role */
/**
 * @typedef {Object} TourFlow
 * @property {number} id
 * @property {string} key
 * @property {string} module
 * @property {string} opens
 * @property {Role[]} roles
 * @property {Partial<Record<Role, string>>} scopes
 * @property {string[]} abilities
 * @property {string[]} routes
 * @property {boolean} seed
 */

const ALL = [...ROLES]
const F = (id, key, module, opens, roles, { scopes = {}, abilities = [], routes = [], seed = false } = {}) => ({ id, key, module, opens, roles, scopes, abilities, routes, seed })

/** @type {TourFlow[]} */
export const TOUR_FLOWS = [
  F(1, 'sign-in', 'account', 'dashboard', ALL, { routes: ['/sign-in', '/sign-in/verify', '/forgot-password', '/'] }),
  F(2, 'provider-request', 'providers', 'providers', ['super', 'operations'], {
    abilities: ['provider.review', 'provider.invite'],
    routes: ['/providers?tab=new', '/providers/requests/:id'],
  }),
  F(3, 'provider-contract', 'providers', 'providers', ['super', 'operations', 'financeManager'], {
    scopes: { financeManager: 'commission' },
    abilities: ['provider.contract'],
    routes: ['/providers/requests/:id'],
    seed: true,
  }),
  F(4, 'provider-commission', 'providers', 'providers', ['financeManager', 'super'], {
    abilities: ['provider.commission'],
    routes: ['/providers/:id?tab=contract'],
    seed: true,
  }),
  F(5, 'provider-message-suspend', 'providers', 'providers', ['super', 'operations', 'support'], {
    scopes: { support: 'message' },
    abilities: ['provider.message', 'provider.suspend'],
    routes: ['/providers/:id', '/providers?tab=suspended'],
  }),
  F(6, 'charity', 'charities', 'charities', ['super', 'operations', 'financeManager'], {
    scopes: { financeManager: 'commission' },
    abilities: ['charity.invite', 'charity.review', 'charity.commission', 'charity.suspend'],
    routes: ['/charities?tab=new', '/charities/requests/:id', '/charities/:id?tab=commission'],
    seed: true,
  }),
  F(7, 'user', 'users', 'users', ['super', 'support', 'operations'], {
    scopes: { operations: 'read' },
    abilities: ['user.block', 'user.points'],
    routes: ['/users', '/users/:id'],
    seed: true,
  }),
  F(8, 'user-message', 'users', 'users', ['super', 'support'], { abilities: ['user.message'], routes: ['/users/:id', '/users'] }),
  F(9, 'booking', 'bookings', 'bookings', ['super', 'operations', 'support'], {
    abilities: ['booking.message'],
    routes: ['/bookings?tab=bookings', '/bookings/:id'],
  }),
  F(10, 'ticket', 'bookings', 'bookings', ['super', 'support', 'operations'], {
    abilities: ['ticket.handle'],
    routes: ['/bookings?tab=tickets', '/bookings/tickets/:id'],
  }),
  F(11, 'refund', 'bookings', 'bookings', ['support', 'finance', 'financeManager'], {
    scopes: { support: 'upTo500', finance: 'upTo2000' },
    abilities: ['refund.request'],
    routes: ['/bookings/orders/:id', '/bookings/refunds/:id'],
    seed: true,
  }),
  F(12, 'settlement-prepare', 'money', 'finance', ['finance', 'financeManager'], {
    abilities: ['settlement.prepare'],
    routes: ['/finance?tab=weekly', '/finance/settlements/:id'],
    seed: true,
  }),
  F(13, 'settlement-approve', 'money', 'finance', ['financeManager', 'finance'], {
    scopes: { finance: 'read' },
    abilities: ['settlement.approve'],
    routes: ['/finance/settlements/:id'],
    seed: true,
  }),
  F(14, 'rules', 'money', 'finance', ['financeManager', 'super', 'finance'], {
    scopes: { finance: 'reports' },
    abilities: ['rules.edit', 'offNabdi.decide'],
    routes: ['/finance?tab=rules'],
    seed: true,
  }),
  F(15, 'banner', 'growth', 'banners', ['marketing', 'super'], {
    abilities: ['banner.edit', 'banner.publish', 'banner.reorder'],
    routes: ['/banners', '/banners/new'],
  }),
  F(16, 'template', 'growth', 'notifications', ['marketing', 'super'], {
    abilities: ['template.edit'],
    routes: ['/notifications?tab=matrix', '/notifications/templates/:id'],
  }),
  F(17, 'campaign', 'growth', 'notifications', ['marketing', 'super'], {
    abilities: ['campaign.send', 'campaign.schedule'],
    routes: ['/notifications?tab=campaigns', '/notifications/campaigns/new'],
  }),
  F(18, 'shipping', 'platform', 'shipping', ['operations', 'super', 'financeManager'], {
    scopes: { financeManager: 'fees' },
    abilities: ['shipping.notify', 'zone.edit', 'shipping.settings'],
    routes: ['/shipping?tab=late', '/shipping?tab=zones', '/shipping?tab=settings'],
  }),
  F(19, 'noof', 'platform', 'noof', ['operations', 'support', 'super'], {
    abilities: ['noof.takeOver', 'noof.rules'],
    routes: ['/noof?tab=handed-over', '/noof/:id', '/noof?tab=settings'],
    seed: true,
  }),
  F(20, 'supplier', 'platform', 'supply', ['supply', 'super'], {
    abilities: ['supplier.review', 'supplier.invite', 'supplier.suspend'],
    routes: ['/supply/suppliers', '/supply/suppliers/requests/:id'],
    seed: true,
  }),
  F(21, 'supply-ops', 'platform', 'supply', ['supply', 'super', 'finance'], {
    scopes: { finance: 'transfer' },
    abilities: ['supply.dispute', 'supply.commission', 'supply.catalogue'],
    routes: ['/supply/disputes', '/supply/disputes/:id', '/supply/commissions', '/supply/catalogue', '/supply/noof'],
    seed: true,
  }),
  F(22, 'team', 'settings', 'settings', ['super', 'auditor'], {
    scopes: { auditor: 'read' },
    abilities: ['admin.invite', 'admin.role', 'roles.matrix'],
    routes: ['/settings/team', '/settings/team/:id', '/settings/roles', '/settings/audit'],
    seed: true,
  }),
  F(23, 'platform', 'settings', 'settings', ['super'], {
    abilities: ['city.edit', 'invoice.edit', 'integration.key'],
    routes: ['/settings/cities', '/settings/vat', '/settings/integrations'],
    seed: true,
  }),
  F(24, 'reports', 'reports', 'reports', ['super', 'finance', 'financeManager', 'auditor'], { abilities: ['report.export'], routes: ['/reports'] }),
  F(25, 'alerts-help', 'help', 'alerts', ALL, { abilities: ['alerts.read', 'help.contact'], routes: ['/alerts', '/help'] }),
  F(26, 'dashboard', 'shell', 'dashboard', ALL, { abilities: ['provider.invite'], routes: ['/'] }),
  // V1.5: track a home visit (DESIGN_LOG flow 27). The auditor gets no tour for it (read-only, no live location).
  F(27, 'home-visit', 'bookings', 'bookings', ['super', 'operations', 'support'], {
    abilities: ['homeVisit.messageProvider', 'homeVisit.sendLink'],
    routes: ['/bookings?tab=home-visits', '/bookings/:id'],
  }),
]

export const TOUR_FLOW_BY_KEY = Object.fromEntries(TOUR_FLOWS.map((f) => [f.key, f]))
export const TOUR_FLOW_BY_ID = Object.fromEntries(TOUR_FLOWS.map((f) => [f.id, f]))

/** Roles of a flow ([] for an unknown key). */
export const flowRoles = (key) => TOUR_FLOW_BY_KEY[key]?.roles ?? []
/** The scope of a role in a flow: null (the whole tour), 'read', or the part it does. undefined when not in the flow. */
export function flowScope(key, role) {
  const f = TOUR_FLOW_BY_KEY[key]
  if (!f || !f.roles.includes(role)) return undefined
  return f.scopes[role] ?? null
}

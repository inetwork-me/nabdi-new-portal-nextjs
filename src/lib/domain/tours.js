// Guided tours registry (Main brief §6j, docs/WAVE10_MAP.md §2). Pure: the client runner (components/portal/tours/**),
// tour-actions.js (start / step / end, through write()) and the unit tests read it. Ported from charity-portal-web
// @ f97c7a8 with the registry rewritten for the Main 26-flow table (tour-flows.js).
//
// TOURS = 27 entries (V1.5 adds 27 · home-visit), one per flow (id = DESIGN_LOG flow number, key = flow key = the tour id used by entry points and
// copy: messages/<loc>/tours.json + tours/<part>.json › <key>.{title, summary?, done?, steps.<step>.{title, text, missing?}}).
//
// Steps are do-it steps on the real controls (data-tour ids, page slots, or raw selectors on stable data-slot / data-testid
// attributes where a dialog has no tour id). Write steps carry `needs` (an ACTIONS key): a role without it gets the
// read walk-through (lead decision 7), and `needs: '!ability'` steps explain what the locked part does. Rows that the seed
// flows use up come from :tokens (tourTokens), never hard-coded ids.
import { ROLES, can, canOpen, canOpenSettingsSection } from './roles'
import { currentUser, roleMatrix } from './session'
import { TOUR_FLOWS, TOUR_FLOW_BY_KEY } from './tour-flows'
import { docSummary as providerDocs, requestPhase as providerPhase } from './provider-requests'
import { requestPhase as charityPhase } from './charity-requests'
import { tabRows as userRows, isBlocked, PAGE_SIZE as USER_PAGE } from './users'
import { tabRows as bookingRows, PAGE_SIZE as BOOKING_PAGE, CARD_PAGE_SIZE as BOOKING_CARDS } from './bookings'
import { refundableLeft, isPending, canDecide } from './refund-flow'
import { weeklySettlement } from './finance'
import { stepOf } from './settlement-run'
import { exceptionsOf } from './finance-tabs'
import { templateRows, needsApprovedGate } from './notifications'
import { tabRows as shippingRows } from './shipping'
import { handoverRows, isWaiting } from './noof'
import { openDisputes, duplicateGroups } from './supply'
import { supplierPhase } from './supply-suppliers'
import { adminStatus } from './settings-team'
import { integrationByKey, keyExpiringSoon } from './settings-platform'
import { dashboardKpis, needsAttention, visibleKpis } from './dashboard'
import { lateVisits, liveVisits } from './home-visits'

/**
 * @typedef {'click'|'input'|'route'|'open'|'gone'|'manual'} AdvanceOn
 * @typedef {Object} TourStep
 * @property {string} key          unique in the tour; copy at tours › <tour>.steps.<key>
 * @property {AdvanceOn} advanceOn  how the step is done (logic.js header)
 * @property {string} [route]       the page the runner takes the user to first (may hold :tokens; first step needs one)
 * @property {string} [target]      a data-tour id or a raw CSS selector (may hold :tokens)
 * @property {string} [path]        route steps: the URL to wait for (':tokens', trailing '*' = prefix, '?k=v' must match)
 * @property {string} [selector]    open steps: the CSS selector that shows up
 * @property {string} [match]       input steps: RegExp source the value must match
 * @property {boolean} [optional]   skipped (not explained) when it can't be done
 * @property {string} [needs]       an ACTIONS key (roles.js) the role must be able to do; 'full' = the tour's ability;
 *                                  '!<ability>' = only for roles WITHOUT it (read-only explanations)
 * @property {string} [when]        a fact name from tourTokens ('!fact' = when false)
 * @property {number} [waitFor]     ms before a missing target is explained (default 6000)
 * @property {string} [avoid]       a target the card must keep clear of
 * @property {'bottom'|'top'|'start'|'end'} [placement]
 *
 * @typedef {Object} Tour
 * @property {number} id
 * @property {string} key
 * @property {string} flow          = key (TOUR_FLOWS)
 * @property {string} module        TOUR_MODULES group
 * @property {string|null} ability  the first gating ability of the flow ('full' steps use it)
 * @property {boolean} seed
 * @property {string[]} pages       quick-tour page patterns (no query)
 * @property {number} minutes
 * @property {TourStep[]} steps
 */

/** Step helper: S('open-row', 'route', { target: 'provider-row', path: '/providers/requests/*' }). */
export const S = (key, advanceOn, rest = {}) => ({ key, advanceOn, ...rest })

/** An AlertDialog's confirm (only one alert is open at a time; some alerts override the content's data-slot). */
const ALERT_OK = '[data-slot="alert-dialog-action"]'

/**
 * The steps of each tour, by key (27, registry order = flow order; copy in messages/<loc>/tours/<part>.json).
 * @type {Record<string, TourStep[]>}
 */
export const TOUR_STEPS = {
  'sign-in': [
    S('form', 'manual', { route: '/sign-in', target: 'sign-in-form' }),
    S('forgot', 'manual', { target: 'sign-in-forgot' }),
    S('submit', 'route', { target: 'sign-in-submit', path: '/sign-in/verify' }),
    S('code', 'input', { target: 'verify-code-otp', match: '^\\d{6}$' }),
    S('verify', 'route', { target: 'verify-submit', path: '/', waitFor: 10000 }),
    // needs-attention: every role has it (stat cards are hidden for marketing / supply, WAVE10_REVIEW m7).
    S('dashboard', 'manual', { route: '/', target: 'needs-attention', waitFor: 8000 }),
    S('session', 'manual', { target: 'user-menu' }),
  ],
  'provider-request': [
    // Tour 2 · provider-request (super, operations). Tokens: providerRequest (PR-0142), reviewRequest (NEW token, PR-0146).
    S('newTab', 'manual', { route: '/providers?tab=new', target: 'tab-new' }),
    S('invite', 'click', { target: 'page-primary', needs: 'provider.invite' }),
    S('inviteSend', 'gone', { target: 'dialog-confirm', needs: 'provider.invite' }),
    S('openRow', 'route', { route: '/providers?tab=new', target: 'provider-row', path: '/providers/requests/*' }),
    S('missing', 'manual', { route: '/providers/requests/:providerRequest', target: '[data-slot="request-documents"]' }),
    // page-secondary = «أرسل تذكير واتساب» (folds into ⋯ page-more below 1024)
    S('remind', 'click', { target: 'page-secondary', needs: 'provider.review' }),
    S('remindSend', 'gone', { target: 'dialog-confirm', needs: 'provider.review', waitFor: 15000 }),
    S('review', 'click', { route: '/providers/requests/:reviewRequest', target: 'request-doc', needs: 'provider.review' }),
    S('verify', 'gone', { target: 'doc-verify', needs: 'provider.review' }),
    // page-export = «ارفض الطلب» (explained only: reason, re-apply after 30 days)
    S('reject', 'manual', { target: 'page-export' }),
  ],
  'provider-contract': [
    // Tour 3 · provider-contract (super, operations; financeManager = commission part). Token: readyRequest (PR-0143). seed.
    S('stepper', 'manual', { route: '/providers/requests/:readyRequest', target: 'request-stepper' }),
    S('issue', 'click', { target: 'request-issue-contract', needs: 'provider.contract' }),
    S('issueRead', 'manual', { target: 'request-issue-contract', needs: '!provider.contract' }),
    S('commission', 'manual', { target: 'contract-commission', needs: 'provider.contract' }),
    S('send', 'gone', { target: 'dialog-confirm', needs: 'provider.contract' }),
    S('approve', 'click', { target: 'page-primary', needs: 'provider.contract' }),
    S('approveConfirm', 'gone', { target: ALERT_OK, needs: 'provider.contract' }),
    S('activate', 'click', { target: 'page-primary', needs: 'provider.contract' }),
    // Activation sends the page to /providers?tab=active; the next step opens the new profile.
    S('activateConfirm', 'gone', { target: ALERT_OK, needs: 'provider.contract' }),
    S('profile', 'manual', { route: '/providers/:readyRequest?tab=contract', target: '[data-slot="current-commission"]', needs: 'provider.contract' }),
    // Finance manager: the commission card on the request (above-template rates are theirs to allow)
    S('commissionRead', 'manual', { target: '[data-slot="request-commission"]', needs: '!provider.contract' }),
  ],
  'provider-commission': [
    // Tour 4 · provider-commission (finance manager, super: DESIGN_LOG flow 4 word for word). Token: taiba (PR-0009). seed.
    S('contract', 'manual', { route: '/providers/:taiba?tab=contract', target: 'tab-contract' }),
    S('edit', 'click', { target: 'provider-edit-commission', needs: 'provider.commission' }),
    S('rate', 'input', { target: 'commission-new-rate', needs: 'provider.commission' }),
    S('review', 'click', { target: 'change-continue', needs: 'provider.commission' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'provider.commission' }),
    S('history', 'manual', { target: 'commission-history' }),
  ],
  'provider-message-suspend': [
    // Tour 5 · provider-message-suspend (super, operations; support = message only). Token: taiba (PR-0009).
    S('message', 'click', { route: '/providers/:taiba', target: 'page-primary', needs: 'provider.message' }),
    S('messageSend', 'gone', { target: 'dialog-confirm', needs: 'provider.message' }),
    // page-secondary = «أوقف المزود» (⋯ page-more below 1024)
    S('suspendRead', 'manual', { target: 'page-secondary', needs: '!provider.suspend' }),
    S('suspend', 'click', { target: 'page-secondary', needs: 'provider.suspend' }),
    S('reason', 'input', { target: 'suspend-reason', needs: 'provider.suspend', waitFor: 15000 }),
    S('suspendConfirm', 'gone', { target: 'dialog-confirm', needs: 'provider.suspend' }),
    S('suspendedTab', 'route', { route: '/providers?tab=suspended', target: 'provider-row', path: '/providers/*', needs: 'provider.suspend' }),
    // page-secondary is now «رجّع المزود»: the demo ends with the provider active again
    S('reactivate', 'click', { route: '/providers/:taiba', target: 'page-secondary', needs: 'provider.suspend' }),
    S('reactivateConfirm', 'gone', { target: ALERT_OK, needs: 'provider.suspend', waitFor: 15000 }),
  ],
  'charity': [
    // Tour 6 · charity (super, operations; financeManager = commission part). Tokens: charityRequest (CHR-0031), wasl (CHR-0007). seed.
    S('invite', 'click', { route: '/charities?tab=new', target: 'page-primary', needs: 'charity.invite' }),
    S('inviteSend', 'gone', { target: 'dialog-confirm', needs: 'charity.invite' }),
    S('openRow', 'route', { route: '/charities?tab=new', target: 'charity-row', path: '/charities/requests/*' }),
    S('docs', 'manual', { route: '/charities/requests/:charityRequest', target: 'request-doc' }),
    S('settings', 'manual', { target: 'charity-request-settings' }),
    S('approve', 'click', { target: 'page-primary', needs: 'charity.review' }),
    S('approveRead', 'manual', { target: 'page-primary', needs: '!charity.review' }),
    // Approval sends the page to /charities?tab=approved
    S('approveConfirm', 'gone', { target: ALERT_OK, needs: 'charity.review' }),
    S('commissionTab', 'manual', { route: '/charities/:wasl?tab=commission', target: 'tab-commission' }),
    S('edit', 'click', { target: 'charity-edit-settings', needs: 'charity.commission' }),
    S('editRead', 'manual', { target: 'charity-edit-settings', needs: '!charity.commission' }),
    // The settings dialog has no data-tour on its fields/«راجع التغيير»: ring the dialog, move on when the confirm opens.
    S('change', 'open', { target: '[data-testid="charity-settings-dialog"]', selector: '[data-testid="charity-settings-confirm"]', needs: 'charity.commission' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'charity.commission' }),
    // page-secondary = «أوقف الجمعية» (explained only)
    S('suspend', 'manual', { target: 'page-secondary' }),
  ],
  'user': [
    // Tour 7 · user (super, support; operations = read walk-through). Tokens: noura. Seed tour (blocking cancels the user's
    // upcoming bookings; the unblock step lifts the block so the user ends active again).
    S('search', 'input', { route: '/users', target: 'users-search' }),
    S('open', 'route', { target: '[data-row=":noura"]', path: '/users/:noura' }),
    S('points', 'route', { route: '/users/:noura', target: 'tab-points', path: '/users/:noura?tab=points' }),
    // Operations (read): the disabled buttons are explained (…Read), never «اضغط» on a locked control (WAVE10_REVIEW m8).
    S('adjust', 'click', { target: 'user-adjust-points', needs: 'user.points' }),
    S('adjustRead', 'manual', { target: 'user-adjust-points', needs: '!user.points' }),
    // Two steps (user 2026-12-22): typing the points lights up Next; then the ring moves to «راجع التعديل».
    S('amount', 'input', { target: 'points-amount', needs: 'user.points' }),
    S('review', 'open', { target: 'points-review', selector: '[data-testid="confirm-points-dialog"]', avoid: 'points-reason', needs: 'user.points' }),
    S('confirmPoints', 'gone', { target: ALERT_OK, needs: 'user.points' }),
    // Profile Outline «احظر المستخدم» (page-secondary; below 1024 it sits in ⋯ page-more). Disabled for operations.
    S('block', 'click', { target: 'page-secondary', needs: 'user.block' }),
    S('blockRead', 'manual', { target: 'page-secondary', needs: '!user.block' }),
    S('blockReason', 'input', { target: 'block-reason', needs: 'user.block', waitFor: 15000 }),
    S('blockConfirm', 'gone', { target: 'dialog-confirm', needs: 'user.block' }),
    S('unblock', 'click', { target: 'page-secondary', needs: 'user.block' }),
    S('unblockConfirm', 'gone', { target: ALERT_OK, needs: 'user.block', waitFor: 15000 }),
  ],
  'user-message': [
    // Tour 8 · user-message (super, support). Tokens: noura. Not a seed tour (messages only go to the log).
    S('open', 'click', { route: '/users/:noura', target: 'page-primary' }),
    S('channels', 'manual', { target: '[data-testid="message-user-dialog"] [data-slot="channel-choices"]' }),
    S('send', 'gone', { target: 'dialog-confirm' }),
    S('group', 'click', { route: '/users', target: 'page-primary' }),
    S('audience', 'input', { target: 'group-audience' }),
    S('reach', 'manual', { target: '[data-slot="group-reach"]' }),
    S('schedule', 'gone', { target: 'dialog-confirm' }),
  ],
  'booking': [
    // Tour 9 · booking (super, operations, support: all have booking.message). Tokens: booking.
    S('tabs', 'manual', { route: '/bookings?tab=bookings', target: 'tab-bookings' }),
    S('search', 'manual', { target: 'bookings-search' }),
    S('open', 'route', { target: '[data-row=":booking"]', path: '/bookings/:booking' }),
    S('ticket', 'manual', { route: '/bookings/:booking', target: 'page-primary' }),
    // Outline «راسل المريض» (page-secondary; below 1024 in ⋯ page-more).
    S('message', 'click', { target: 'page-secondary' }),
    S('channels', 'manual', { target: '[data-testid="message-patient-dialog"] [data-slot="channel-choices"]', waitFor: 15000 }),
    S('send', 'gone', { target: 'dialog-confirm' }),
    S('more', 'manual', { route: '/bookings?tab=home-visits', target: 'tab-home-visits' }),
  ],
  'ticket': [
    // Tour 10 · ticket (super, support, operations: all have ticket.handle). Tokens: ticket (first open, not escalated).
    S('list', 'manual', { route: '/bookings?tab=tickets', target: 'tab-tickets' }),
    S('open', 'route', { target: '[data-row=":ticket"]', path: '/bookings/tickets/:ticket' }),
    S('reply', 'input', { route: '/bookings/tickets/:ticket', target: 'ticket-composer' }),
    S('send', 'click', { target: 'ticket-send' }),
    // Actions row: export = «غيّر المسؤول», secondary = «صعّد», primary = «حلّ التذكرة»; below 1024 the first two sit in ⋯.
    S('reassign', 'click', { target: 'page-export' }),
    S('reassignConfirm', 'gone', { target: 'dialog-confirm', waitFor: 15000 }),
    S('escalate', 'click', { target: 'page-secondary' }),
    S('escalateConfirm', 'gone', { target: 'dialog-confirm', waitFor: 15000 }),
    S('resolve', 'click', { target: 'page-primary' }),
    S('channels', 'manual', { target: '[data-testid="resolve-ticket-dialog"] [data-slot="channel-choices"]' }),
    S('resolveConfirm', 'gone', { target: 'dialog-confirm' }),
  ],
  'refund': [
    // Tour 11 · refund (support ≤ 500, finance ≤ 2,000, finance manager above). Tokens: order (NEW), refund. Fact:
    // canApproveRefund. Seed tour.
    S('open', 'click', { route: '/bookings/orders/:order', target: 'page-primary' }),
    S('amount', 'input', { target: 'refund-amount', match: '[1-9]' }),
    S('ladderNote', 'manual', { target: '[data-testid="refund-ladder-note"]' }),
    S('send', 'gone', { target: 'dialog-confirm' }),
    S('ladder', 'manual', { route: '/bookings/refunds/:refund', target: 'refund-ladder' }),
    S('decline', 'manual', { target: 'page-export' }),
    // «وافق على الاسترداد»: disabled with the ladder tooltip for a role below the refund's level (support on RF-0912) →
    // explained (approveRead), never «اضغط» on a locked button.
    S('approve', 'click', { target: 'page-primary', when: 'canApproveRefund' }),
    S('approveRead', 'manual', { target: 'page-primary', when: '!canApproveRefund' }),
    S('approveConfirm', 'gone', { target: ALERT_OK, when: 'canApproveRefund' }),
  ],
  'settlement-prepare': [
    // 12 · settlement-prepare — finance, finance manager (ability settlement.prepare). Seed: ST-1448-28 at step 1.
    // Facts (tourTokens, from the open settlement at tour start) skip the run stages already done, so a re-run never waits
    // on a button that's gone. ibanException: the Weekly tab still lists the «IBAN not confirmed» exception.
    S('exceptions', 'manual', { route: '/finance?tab=weekly', target: 'weekly-exceptions' }),
    S('message', 'click', { target: 'finance-message-provider', when: 'ibanException' }),
    S('messageSend', 'gone', { target: 'dialog-confirm', when: 'ibanException' }),
    S('run', 'route', { target: 'page-primary', path: '/finance/settlements/*' }),
    S('post', 'click', { target: 'run-post-wafeq', when: 'runNeedsWafeq' }),
    S('postConfirm', 'gone', { target: 'dialog-confirm', when: 'runNeedsWafeq' }),
    // The posting dialog runs ~2 s (6–7 journal lines × 260 ms) before the bank-file row turns active.
    S('bankFile', 'click', { target: 'run-bank-file', when: 'runNeedsBankFile', waitFor: 12000 }),
    S('bankConfirm', 'gone', { target: 'dialog-confirm', when: 'runNeedsBankFile' }),
    S('statements', 'click', { target: 'run-statements', when: 'runNeedsStatements' }),
    S('statementsConfirm', 'gone', { target: 'dialog-confirm', when: 'runNeedsStatements' }),
    // Finance hands the run to the finance manager; the finance manager sees «اعتمد وحوّل» instead (tour 13).
    S('send', 'click', { target: 'run-send-approval', needs: '!settlement.approve', when: '!runSent' }),
    S('approveNext', 'manual', { target: 'run-approve', needs: 'settlement.approve' }),
  ],
  'settlement-approve': [
    // 13 · settlement-approve — finance manager (finance: read). Seed: ST-1448-28 is at step 1 (exceptions), so the finance
    // manager first walks the run's remaining stages (she can prepare too), each gated by a fact from the open settlement at
    // tour start; a run already at «الاعتماد» goes straight to «اعتمد وحوّل». Finance (read): open → the locked approve
    // button explained (blockedNote, or `missing` while the run isn't sent yet) → who approves.
    S('open', 'manual', { route: '/finance/settlements/:openSettlement', target: '[data-testid="settlement-steps"]' }),
    S('start', 'click', { target: 'page-primary', needs: 'settlement.approve', when: 'runNeedsStart' }),
    S('post', 'click', { target: 'run-post-wafeq', needs: 'settlement.approve', when: 'runNeedsWafeq' }),
    S('postConfirm', 'gone', { target: 'dialog-confirm', needs: 'settlement.approve', when: 'runNeedsWafeq' }),
    S('bankFile', 'click', { target: 'run-bank-file', needs: 'settlement.approve', when: 'runNeedsBankFile', waitFor: 12000 }),
    S('bankConfirm', 'gone', { target: 'dialog-confirm', needs: 'settlement.approve', when: 'runNeedsBankFile' }),
    S('statements', 'click', { target: 'run-statements', needs: 'settlement.approve', when: 'runNeedsStatements' }),
    S('statementsConfirm', 'gone', { target: 'dialog-confirm', needs: 'settlement.approve', when: 'runNeedsStatements' }),
    S('approve', 'click', { target: 'run-approve', needs: 'settlement.approve' }),
    S('approveRead', 'manual', { target: 'run-approve', needs: '!settlement.approve' }),
    S('confirm', 'gone', { target: 'dialog-confirm', needs: 'settlement.approve' }),
    S('transferred', 'manual', { target: 'run-transferred', needs: 'settlement.approve' }),
    S('waiting', 'manual', { target: '[data-testid="settlement-activity"]', needs: '!settlement.approve' }),
  ],
  'rules': [
    // 14 · rules — finance manager, super (rules.edit); finance = off-Nabdi reports only (offNabdi.decide).
    S('intro', 'manual', { route: '/finance?tab=rules', target: '[data-slot="rules-stats"]' }),
    S('edit', 'click', { target: 'rules-edit-points', needs: 'rules.edit' }),
    S('rate', 'input', { target: '[data-testid="rules-edit-points"] input', needs: 'rules.edit' }),
    S('reason', 'input', { target: '[data-testid="rules-reason"]', needs: 'rules.edit' }),
    S('continue', 'gone', { target: 'change-continue', needs: 'rules.edit' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'rules.edit' }),
    S('log', 'manual', { target: 'rules-audit-log' }),
    S('report', 'click', { target: '[data-tour="offnabdi-row"] button', needs: 'offNabdi.decide' }),
    S('decide', 'manual', { target: '[data-testid="report-review-dialog"] [role=radiogroup]', needs: 'offNabdi.decide' }),
    S('save', 'gone', { target: 'dialog-confirm', needs: 'offNabdi.decide' }),
  ],
  'banner': [
    // 15 · banner — marketing, super.
    S('new', 'route', { route: '/banners', target: 'page-primary', path: '/banners/new', needs: 'banner.edit' }),
    S('headline', 'input', { target: '[data-slot="banner-form"] input[lang="ar"]', needs: 'banner.edit' }),
    S('target', 'manual', { target: 'banner-target', needs: 'banner.edit' }),
    S('placement', 'manual', { target: 'banner-placement', needs: 'banner.edit' }),
    S('image', 'manual', { target: 'banner-image', needs: 'banner.edit' }),
    S('preview', 'manual', { target: 'banner-preview', needs: 'banner.edit' }),
    // «احفظ ونشر» validates first: the step is done only when the confirm alert really opens.
    S('publish', 'open', { target: 'page-primary', selector: '[data-testid="banner-publish-alert"]', needs: 'banner.publish' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'banner.publish' }),
    S('active', 'route', { route: '/banners', target: 'tab-active', path: '/banners?tab=active' }),
    S('reorder', 'manual', { target: 'banner-reorder' }),
  ],
  'template': [
    // 16 · template — marketing, super. The first rows (TP-012, TP-014) are WhatsApp-approved and open the re-review gate
    // first, so the edit steps go straight to :template (TP-021, under WhatsApp review = no gate).
    S('matrix', 'manual', { route: '/notifications?tab=matrix', target: 'notifications-matrix' }),
    S('templates', 'route', { target: 'tab-templates', path: '/notifications?tab=templates' }),
    S('list', 'manual', { target: 'template-row' }),
    S('body', 'input', { route: '/notifications/templates/:template', target: 'template-body', needs: 'template.edit' }),
    S('variable', 'click', { target: 'template-variable', needs: 'template.edit' }),
    S('preview', 'manual', { target: 'template-preview' }),
    S('save', 'route', { target: 'page-primary', path: '/notifications?tab=templates', needs: 'template.edit' }),
  ],
  'campaign': [
    // 17 · campaign — marketing, super. «التالي» in the wizard validates the step: each step is done only when the wizard
    // really moves on (data-step).
    S('new', 'route', { route: '/notifications?tab=campaigns', target: 'page-primary', path: '/notifications/campaigns/new', needs: 'campaign.send' }),
    S('name', 'input', { target: '[data-slot="campaign-wizard"][data-step="0"] input', needs: 'campaign.send' }),
    S('audience', 'open', { target: 'wizard-next', selector: '[data-slot="campaign-wizard"][data-step="1"]', needs: 'campaign.send' }),
    S('message', 'open', { target: 'wizard-next', selector: '[data-slot="campaign-wizard"][data-step="2"]', needs: 'campaign.send' }),
    S('schedule', 'open', { target: 'wizard-next', selector: '[data-slot="campaign-wizard"][data-step="3"]', needs: 'campaign.send' }),
    S('review', 'open', { target: 'page-primary', selector: '[data-testid="campaign-schedule-alert"]', needs: 'campaign.schedule' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'campaign.schedule' }),
    S('log', 'route', { route: '/notifications?tab=campaigns', target: 'tab-log', path: '/notifications?tab=log' }),
  ],
  'shipping': [
    // 18 · shipping — operations (late + notify + settings; zones explained), super (all), financeManager (fees: zones only).
    // Notify runs on the shipment page (its page-primary works at 1440 and 768; the Late table's ⋯ `late-notify` is desktop only).
    S('late', 'manual', { route: '/shipping?tab=late', target: 'tab-late', needs: 'shipping.notify' }),
    S('notify', 'click', { route: '/shipping/:lateShipment', target: 'page-primary', needs: 'shipping.notify' }),
    S('send', 'gone', { target: 'dialog-confirm', needs: 'shipping.notify' }),
    S('more', 'manual', { target: 'page-secondary', needs: 'shipping.notify' }),
    S('zones', 'manual', { route: '/shipping?tab=zones', target: 'tab-zones' }),
    S('zoneRead', 'manual', { target: 'zone-edit', needs: '!zone.edit' }),
    S('menu', 'click', { target: 'zone-edit', needs: 'zone.edit' }),
    S('edit', 'click', { target: '[role=menu] [role=menuitem]', needs: 'zone.edit' }),
    S('fee', 'input', { target: '[data-testid="zone-edit"] input[inputmode="decimal"]:not(:disabled)', needs: 'zone.edit' }),
    S('continue', 'gone', {
      target: '[data-testid="zone-edit"] [data-slot=dialog-footer] > button:last-child, [data-testid="zone-edit"] [data-slot=drawer-footer] > button:last-child',
      needs: 'zone.edit',
    }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'zone.edit' }),
    S('settings', 'manual', { route: '/shipping?tab=settings', target: 'shipping-cutoff', needs: 'shipping.settings' }),
  ],
  'noof': [
    // 19 · noof — operations, support, super (all take over / reply / hand back). Rules: noof.rules (super, operations);
    // support gets the read-only explanation. :handover = the first handover still waiting (nobody holds it).
    S('list', 'manual', { route: '/noof?tab=handed-over', target: 'tab-handed-over' }),
    S('open', 'route', { target: 'handover-row', path: '/noof/*' }),
    S('takeOver', 'click', { route: '/noof/:handover', target: 'noof-take-over', needs: 'noof.takeOver' }),
    S('confirmTake', 'gone', { target: ALERT_OK, needs: 'noof.takeOver' }),
    S('reply', 'input', { target: 'take-over-composer', needs: 'noof.reply' }),
    S('send', 'click', { target: '[data-testid="noof-reply-send"]', needs: 'noof.reply' }),
    S('ticket', 'manual', { target: 'page-secondary', needs: 'noof.ticket' }),
    S('handBack', 'click', { target: 'noof-hand-back', needs: 'noof.handBack' }),
    S('confirmBack', 'gone', { target: ALERT_OK, needs: 'noof.handBack' }),
    S('rules', 'manual', { route: '/noof?tab=settings', target: 'noof-rules', needs: 'noof.rules' }),
    S('rulesRead', 'manual', { route: '/noof?tab=settings', target: 'noof-rules', needs: '!noof.rules' }),
  ],
  'supplier': [
    // 20 · supplier — supply admin, super (both full). :supplierRequest = an open join request with no missing document
    // (SP-0318: warehouse licence uploaded, the other two verified). Approve lands on the Suppliers list (then: invite).
    S('open', 'route', { route: '/supply/suppliers', target: 'supplier-row', path: '/supply/suppliers/*' }),
    S('verify', 'click', { route: '/supply/suppliers/requests/:supplierRequest', target: 'supplier-doc', needs: 'supplier.review' }),
    S('others', 'manual', { target: 'page-secondary', needs: 'supplier.review' }),
    S('approve', 'click', { target: 'page-primary', needs: 'supplier.review' }),
    S('confirm', 'gone', { target: ALERT_OK, needs: 'supplier.review' }),
    S('invite', 'click', { route: '/supply/suppliers', target: 'page-primary', needs: 'supplier.invite' }),
    S('name', 'input', { target: '[data-testid="invite-supplier-dialog"] input', needs: 'supplier.invite' }),
    S('send', 'gone', { target: 'dialog-confirm', needs: 'supplier.invite' }),
  ],
  'supply-ops': [
    // 21 · supply-ops — supply admin, super (disputes, commission, catalogue); finance (transfer: reads the weekly supplier
    // settlement, the commission change explained). Sections are reached by `route` (the side nav is a Select below 1024).
    S('open', 'route', { route: '/supply/disputes', target: 'dispute-row', path: '/supply/disputes/*', needs: 'supply.dispute' }),
    S('decision', 'input', { route: '/supply/disputes/:dispute', target: 'dispute-decision', needs: 'supply.dispute' }),
    S('resolve', 'click', { target: 'page-primary', needs: 'supply.dispute' }),
    S('confirmResolve', 'gone', { target: 'dialog-confirm', needs: 'supply.dispute' }),
    S('settlement', 'manual', { route: '/supply/commissions', target: '[data-slot=data-table]' }),
    S('transferRead', 'manual', { target: 'page-primary', needs: '!supply.commission' }),
    S('change', 'click', { target: 'page-primary', needs: 'supply.commission' }),
    S('continue', 'gone', {
      target: '[data-testid="supply-commission-edit"] [data-slot=dialog-footer] > button:last-child, [data-testid="supply-commission-edit"] [data-slot=drawer-footer] > button:last-child',
      needs: 'supply.commission',
    }),
    S('confirmChange', 'gone', { target: ALERT_OK, needs: 'supply.commission' }),
    S('merge', 'click', { route: '/supply/catalogue', target: 'catalogue-merge', needs: 'supply.catalogue', when: 'catalogueDuplicates' }),
    S('mergeConfirm', 'gone', { target: 'dialog-confirm', needs: 'supply.catalogue', when: 'catalogueDuplicates' }),
    S('noof', 'manual', { route: '/supply/noof', target: '[data-slot=supply-noof-assistant]' }),
  ],
  'team': [
    // 22 · team — super; auditor = audit read (DESIGN_LOG): the invite / role / matrix controls are explained (…Read).
    S('invite', 'click', { route: '/settings/team', target: 'page-primary', needs: 'admin.invite' }),
    S('inviteRead', 'manual', { route: '/settings/team', target: 'page-primary', needs: '!admin.invite' }),
    S('send', 'gone', { target: 'dialog-confirm', needs: 'admin.invite' }),
    S('row', 'manual', { target: 'admin-row' }),
    S('role', 'click', { route: '/settings/team/:admin', target: 'page-primary', needs: 'admin.role' }),
    S('roleRead', 'manual', { route: '/settings/team/:admin', target: 'page-primary', needs: '!admin.role' }),
    S('reason', 'open', { target: '[data-testid="change-role"]', selector: '[data-testid="confirm-role"]', needs: 'admin.role' }),
    S('confirmRole', 'gone', { target: ALERT_OK, needs: 'admin.role' }),
    S('matrix', 'click', { route: '/settings/roles', target: 'roles-matrix-cell', needs: 'roles.matrix' }),
    S('matrixRead', 'manual', { route: '/settings/roles', target: '[data-slot="roles-matrix"]', needs: '!roles.matrix' }),
    S('pick', 'open', { selector: '[data-slot="roles-dirty"]', needs: 'roles.matrix' }),
    S('save', 'click', { target: 'page-primary', needs: 'roles.matrix' }),
    S('saveConfirm', 'gone', { target: ALERT_OK, needs: 'roles.matrix' }),
    S('audit', 'input', { route: '/settings/audit', target: 'audit-filter', optional: true }),
    S('entry', 'route', { target: '[data-slot="audit-log"] [data-row]', path: '/settings/audit/*' }),
  ],
  'platform': [
    S('cities', 'manual', { route: '/settings/cities', target: 'city-switch' }),
    S('add', 'click', { target: 'page-primary', needs: 'city.edit' }),
    S('addConfirm', 'gone', { target: 'dialog-confirm', needs: 'city.edit' }),
    S('specialties', 'manual', { target: 'specialties' }),
    S('prefix', 'input', { route: '/settings/vat', target: 'vat-prefix', match: '^NB-INV-[A-Za-z0-9-]{1,8}$', needs: 'invoice.edit' }),
    S('saveVat', 'click', { target: 'page-primary', needs: 'invoice.edit' }),
    S('saveVatConfirm', 'gone', { target: ALERT_OK, needs: 'invoice.edit' }),
    S('renew', 'click', { route: '/settings/integrations', target: 'renew-tamara', needs: 'integration.key' }),
    S('key', 'input', { target: '[data-testid="renew-key"] input', match: '^\\S{16,}$', needs: 'integration.key' }),
    S('renewConfirm', 'gone', { target: 'dialog-confirm', needs: 'integration.key' }),
  ],
  'reports': [
    // 24 · reports — super, finance, finance manager, auditor (all have report.export).
    S('period', 'manual', { route: '/reports', target: '[data-slot="report-period"]' }),
    S('year', 'route', { target: 'tab-1447', path: '/reports?period=1447' }),
    // Radix Tabs activate on mousedown and the dialog's overlay takes the mouseup, so no click lands on the tab: the step
    // is done when Choose period opens (WAVE10_REVIEW B1).
    S('custom', 'open', { target: 'tab-custom', selector: '[data-testid="reports-choose"]' }),
    S('dates', 'manual', { target: 'period-from' }),
    S('show', 'gone', { target: 'dialog-confirm' }),
    S('export', 'click', { target: 'page-primary', needs: 'report.export' }),
    S('format', 'manual', { target: 'export-format', needs: 'report.export' }),
    S('download', 'gone', { target: 'dialog-confirm', needs: 'report.export' }),
  ],
  'alerts-help': [
    S('bell', 'route', { route: '/', target: 'alerts-bell', path: '/alerts' }),
    S('tab', 'route', { target: 'tab-action', path: '/alerts?tab=action' }),
    S('action', 'click', { target: 'alert-action' }),
    S('search', 'input', { route: '/help', target: 'help-search', optional: true }),
    S('article', 'open', { target: 'help-article', selector: '[data-testid="help-article"]' }),
    S('read', 'manual', { target: '[data-testid="help-article"]' }),
    S('contact', 'click', { target: 'page-secondary', needs: 'help.contact' }),
    S('subject', 'input', { target: '[data-testid="help-contact"] button[role=combobox]', needs: 'help.contact' }),
    S('problem', 'input', { target: '[data-testid="help-contact"] textarea', needs: 'help.contact' }),
    S('send', 'gone', { target: 'dialog-confirm', needs: 'help.contact' }),
    S('tours', 'manual', { target: 'help-tour' }),
  ],
  'dashboard': [
    // Steps on cards the role doesn't have are dropped (WAVE10_REVIEW m7): no stat cards for marketing / supply, no row
    // to open when nothing waits. Each of the first two carries the route, so the tour starts at the first visible card.
    S('stats', 'manual', { route: '/', target: 'dashboard-stats', waitFor: 8000, when: 'hasKpis' }),
    S('attention', 'manual', { route: '/', target: 'needs-attention', when: 'hasAttention' }),
    S('attentionEmpty', 'manual', { route: '/', target: 'needs-attention', when: '!hasAttention' }),
    S('row', 'click', { target: 'attention-first', when: 'hasAttention' }),
    S('back', 'route', { target: 'nav-dashboard', path: '/', when: 'hasAttention' }),
    S('integrations', 'manual', { target: 'dashboard-integrations' }),
    S('trend', 'manual', { target: 'dashboard-trend' }),
    S('changes', 'manual', { target: 'dashboard-changes', when: 'hasAuditSection' }),
    S('changesLocked', 'manual', { target: 'dashboard-changes', when: '!hasAuditSection' }),
    S('invite', 'manual', { target: 'greeting-primary', needs: 'provider.invite' }),
    S('inviteRead', 'manual', { target: 'greeting-primary', needs: '!provider.invite' }),
    S('menu', 'manual', { target: 'user-menu' }),
  ],
  'home-visit': [
    // Tour 27 · home-visit (V1.5; super, operations, support: all have both abilities). Token: homeVisit (the most-late
    // live visit, HC-3316 at seed; else the first live one). Nabdi watches and acts, it never assigns. Hooks: the tab
    // (home-visits-live / -map / home-visit-track = the first row's `gps` action) and the detail (visit-live / -timeline /
    // -practitioner / -message-provider / -send-link). The dialogs' primary carries `dialog-confirm` like the other dialogs.
    S('live', 'manual', { route: '/bookings?tab=home-visits', target: 'home-visits-live', waitFor: 8000 }),
    S('map', 'manual', { target: 'home-visits-map' }),
    // «متأخرة» chip: the tab filtered to late (the Dashboard «تابعها» lands here too).
    S('late', 'manual', { route: '/bookings?tab=home-visits&filter=late', target: 'home-visits-live', when: 'hasLateVisit' }),
    S('track', 'route', { target: 'home-visit-track', path: '/bookings/*' }),
    S('detail', 'manual', { route: '/bookings/:homeVisit', target: 'visit-live', waitFor: 8000 }),
    S('timeline', 'manual', { target: 'visit-timeline' }),
    S('practitioner', 'manual', { target: 'visit-practitioner' }),
    S('message', 'click', { target: 'visit-message-provider', needs: 'homeVisit.messageProvider' }),
    S('messageSend', 'gone', { target: 'dialog-confirm', needs: 'homeVisit.messageProvider', waitFor: 15000 }),
    // Below 1024 «أرسل رابط التتبع» sits in the page ⋯ menu (copy: missing).
    S('link', 'click', { target: 'visit-send-link', needs: 'homeVisit.sendLink' }),
    S('linkSend', 'gone', { target: 'dialog-confirm', needs: 'homeVisit.sendLink', waitFor: 15000 }),
  ],
}

const minutesOf = (n) => (n <= 4 ? 2 : n <= 7 ? 3 : 4)
const pagesOf = (routes) => [...new Set(routes.map((r) => r.split('?')[0]))]

/** @type {Tour[]} */
export const TOURS = TOUR_FLOWS.map((f) => {
  const steps = TOUR_STEPS[f.key] ?? []
  return {
    id: f.id,
    key: f.key,
    flow: f.key,
    module: f.module,
    ability: f.abilities[0] ?? null,
    seed: f.seed,
    pages: pagesOf(f.routes),
    minutes: minutesOf(steps.length),
    steps,
  }
})

export const TOUR_BY_KEY = Object.fromEntries(TOURS.map((t) => [t.key, t]))
export const TOUR_KEYS = TOURS.map((t) => t.key)

/** Module order of the «كل الجولات» Sheet (WAVE10_MAP §2.3; copy tours.card.modules.<module>). */
export const TOUR_MODULES = ['account', 'providers', 'users', 'charities', 'bookings', 'money', 'growth', 'platform', 'settings', 'reports', 'help', 'shell']

/* ------------------------------------------------------------------ who sees a tour */

const roleOf = (user) => user?.role ?? null

/**
 * 'full' | 'part' | 'read' | 'none' for this admin (role + matrix in force). A tour is offered when it has steps, the
 * role is in its flow's roles, and the role opens the flow's module. 'read' = a walk-through (lead decision 7): the
 * steps with `needs` the role can't do are dropped by planTour, disabled controls are explained.
 */
export function tourAccess(user, tourOrKey, matrix) {
  const tour = typeof tourOrKey === 'string' ? TOUR_BY_KEY[tourOrKey] : tourOrKey
  const role = roleOf(user)
  const flow = tour && TOUR_FLOW_BY_KEY[tour.flow]
  if (!role || !tour || !flow || !tour.steps?.length) return 'none'
  if (!flow.roles.includes(role) || !canOpen(role, flow.opens, matrix)) return 'none'
  const scope = flow.scopes[role]
  return scope === 'read' ? 'read' : scope ? 'part' : 'full'
}

/** The tours this admin can run (registry order). */
export const toursFor = (user, matrix) => TOURS.filter((t) => tourAccess(user, t, matrix) !== 'none')
export const tourKeysFor = (user, matrix) => toursFor(user, matrix).map((t) => t.key)

/** May this admin run the step? needs = ability ('full' = the tour's) or '!ability' (only admins without it). */
export function stepAllowed(step, user, tour, matrix) {
  if (!step.needs) return true
  const role = roleOf(user)
  if (step.needs.startsWith('!')) return !can(role, step.needs.slice(1), matrix)
  const ability = step.needs === 'full' ? tour?.ability : step.needs
  return ability ? can(role, ability, matrix) : true
}
const factOk = (when, facts) => !when || (when.startsWith('!') ? !facts[when.slice(1)] : !!facts[when])
/** The steps an admin runs (role-limited admins get the shorter list), before tokens. */
export const stepsFor = (tour, user, facts = {}, matrix) => (tour ? tour.steps.filter((st) => stepAllowed(st, user, tour, matrix) && factOk(st.when, facts)) : [])

/** Role badges: [{ role, scope }]; every role with no scope → [{ role: 'all', scope: null }] («الكل»). */
export function tourRoles(key) {
  const f = TOUR_FLOW_BY_KEY[key]
  if (!f) return []
  const scoped = Object.keys(f.scopes)
  if (f.roles.length === ROLES.length && !scoped.length) return [{ role: 'all', scope: null }]
  return f.roles.map((role) => ({ role, scope: f.scopes[role] ?? null }))
}

/** The Help card's 4 suggested tours per role (WAVE10_MAP §2.3; topped up from the admin's other tours). */
export const SUGGESTED = {
  // super: the map proposed settlement-prepare, but flow 12 is finance + finance manager only (DESIGN_LOG) → rules.
  super: ['dashboard', 'provider-request', 'rules', 'team'],
  operations: ['dashboard', 'provider-request', 'ticket', 'shipping'],
  support: ['dashboard', 'ticket', 'refund', 'noof'],
  finance: ['dashboard', 'settlement-prepare', 'refund', 'reports'],
  financeManager: ['dashboard', 'settlement-approve', 'rules', 'provider-commission'],
  marketing: ['dashboard', 'banner', 'campaign', 'template'],
  supply: ['dashboard', 'supplier', 'supply-ops', 'alerts-help'],
  auditor: ['dashboard', 'reports', 'team', 'alerts-help'],
}
export function suggestedFor(user, matrix) {
  if (!user) return []
  const mine = toursFor(user, matrix)
  const keys = new Set(mine.map((t) => t.key))
  const picked = (SUGGESTED[user.role] ?? []).filter((k) => keys.has(k))
  for (const t of mine) if (picked.length < 4 && !picked.includes(t.key)) picked.push(t.key)
  return picked.slice(0, 4).map((k) => TOUR_BY_KEY[k])
}

/* ------------------------------------------------------------------ tokens (WAVE10_MAP §2.4) */

/** Token names a step's route / path / target may hold as `:name` (resolved from the live store by tourTokens). */
export const TOUR_TOKENS = [
  'providerRequest',
  'reviewRequest',
  'readyRequest',
  'taiba',
  'charityRequest',
  'wasl',
  'noura',
  'booking',
  'ticket',
  'order',
  'refund',
  'openSettlement',
  'template',
  'lateShipment',
  'handover',
  'supplierRequest',
  'dispute',
  'admin',
  'homeVisit',
]

/** The drawn record while it still fits the step, else the first record that fits, else null (never a hard-coded id). */
const pref = (rows, id, ok) => ((rows ?? []).find((r) => r.id === id && ok(r)) ?? (rows ?? []).find(ok))?.id ?? null
const RUN_ORDER = ['exceptions', 'wafeq', 'bankFile', 'statements', 'approve']

/**
 * Token values + facts for this admin, read from the live store at tour start (WAVE10_MAP §2.4): { tokens: { name: id |
 * null }, facts: { name: boolean } }. Each token prefers the drawn seed record while it still fits its tour, then the
 * first record that does; null (nothing fits: the seed moved on) makes the step `noRow` → explained, and a seed tour
 * offers «رجّع بيانات التجربة». Seed values in the comments.
 */
export function tourTokens(state, user = currentUser(state)) {
  const d = state?.data ?? {}
  const role = user?.role ?? null
  const P = d.providers
  // Settlement run (tours 12, 13): the open week; after «اعتمد وحوّل» the domain opens the next one.
  const wk = weeklySettlement(state)
  const open = wk && wk.status !== 'transferred' ? wk : null
  const runStep = open ? stepOf(open) : null
  const runBefore = (k) => !!open && RUN_ORDER.indexOf(runStep) <= RUN_ORDER.indexOf(k)
  // Users (7, 8): an unblocked user on the first page of «الكل», so the row is on screen after an empty search.
  const firstUsers = userRows(state, 'all').slice(0, USER_PAGE.all)
  // Bookings (9): a booking row visible on the first page at 1440 (5 rows) and 768 (4 cards).
  const firstBookings = bookingRows(state, 'bookings').slice(0, Math.min(BOOKING_PAGE.bookings, BOOKING_CARDS.bookings))
  // Refund (11): an order with something left to refund; the refund this role can decide (support: one it can't).
  const orders = (d.bookings ?? []).filter((b) => /^OR-/.test(b.id) && refundableLeft(state, b.id) > 0)
  const pending = (d.refunds ?? []).filter(isPending)
  const mine = pending.filter((r) => canDecide(role, r))
  const wantStatus = role === 'financeManager' ? 'waitingManager' : 'waitingFinance'
  const refund = (mine.find((r) => r.status === wantStatus) ?? mine[0] ?? pending.find((r) => r.id === 'RF-0912') ?? pending[0])?.id ?? null
  const templates = templateRows(state)
  const admins = (d.admins ?? []).filter((a) => adminStatus(a) === 'active' && a.role !== 'super' && a.id !== state.session?.userId)
  // Home visits (27): the most-late live visit (the first row once the tab is filtered to late), else the first live one.
  const late = lateVisits(d.bookings ?? []).sort((a, b) => (b.lateMinutes ?? 0) - (a.lateMinutes ?? 0))
  const homeVisit = (late[0] ?? liveVisits(d.bookings ?? [])[0])?.id ?? null
  return {
    tokens: {
      providerRequest: pref(P, 'PR-0142', (p) => providerPhase(p) === 'docs' && providerDocs(p).toSend.length > 0), // PR-0142
      reviewRequest: pref(P, 'PR-0146', (p) => providerPhase(p) === 'docs' && providerDocs(p).pending.length > 0), // PR-0146
      readyRequest: pref(P, 'PR-0143', (p) => providerPhase(p) === 'ready'), // PR-0143
      taiba: pref(P, 'PR-0009', (p) => p.stage === 'active'), // PR-0009
      charityRequest: pref(d.charities, 'CHR-0031', (c) => charityPhase(c) === 'ready'), // CHR-0031
      wasl: pref(d.charities, 'CHR-0007', (c) => c.stage === 'approved'), // CHR-0007
      noura: pref(firstUsers, 'U-20417', (u) => !isBlocked(u)), // U-20417
      booking: pref(firstBookings, 'BK-48172', () => true), // BK-48172
      ticket: bookingRows(state, 'tickets').find((t) => t.status === 'open')?.id ?? null, // NB-T-2304 (first open, not escalated)
      order: pref(orders, 'OR-11846', () => true), // OR-11846
      refund, // support / finance RF-0912 · finance manager RF-0914
      openSettlement: open?.id ?? null, // ST-1448-28
      template: pref(templates, 'TP-021', (t) => !needsApprovedGate(t)), // TP-021
      lateShipment: shippingRows(state, 'late')[0]?.id ?? null, // SH-90377
      handover: handoverRows(state).find(isWaiting)?.id ?? null, // NF-88190
      supplierRequest: (d.suppliers ?? []).find((s) => ['docs', 'ready'].includes(supplierPhase(s)) && !(s.documents ?? []).some((x) => x.state === 'missing'))?.id ?? null, // SP-0318
      dispute: openDisputes(state).find((x) => !x.decision)?.id ?? null, // DR-0142
      admin: pref(admins, 'AD-07', () => true), // AD-07
      homeVisit, // HC-3316 (20 min late)
    },
    facts: {
      // 11 · the role can approve the refund it's shown (support on RF-0912: no → the approve button is explained).
      canApproveRefund: !!refund && canDecide(role, pending.find((r) => r.id === refund)),
      // 12 / 13 · run stages still ahead of the open week (a re-run skips the ones done).
      ibanException: !!open && exceptionsOf(state, open).some((e) => e.kind === 'ibanUnconfirmed'),
      runNeedsStart: runStep === 'exceptions',
      runNeedsWafeq: runBefore('wafeq'),
      runNeedsBankFile: runBefore('bankFile'),
      runNeedsStatements: runBefore('statements'),
      runSent: !!open?.run?.sentForApprovalAt,
      runAtApprove: runStep === 'approve',
      // 21 · the catalogue still has duplicates to merge.
      catalogueDuplicates: duplicateGroups(state).length > 0,
      // 23 · the Tamara key runs out within the warning window.
      tamaraSoon: Boolean(keyExpiringSoon(integrationByKey(state, 'tamara'))),
      // 26 · the role opens Settings › Audit log (the Recent changes rows).
      hasAuditSection: !!role && canOpenSettingsSection(role, 'audit', roleMatrix(state)),
      // 26 · the role has stat cards / needs-attention rows (marketing and supply have neither: lead decision 5).
      hasKpis: !!role && visibleKpis(dashboardKpis(state), role, roleMatrix(state)).length > 0,
      hasAttention: !!role && needsAttention(state, role, roleMatrix(state)).length > 0,
      // 27 · a live visit is late (the «متأخرة» chip step).
      hasLateVisit: late.length > 0,
    },
  }
}

const TOKEN_RE = /:([a-zA-Z]+)/g
export const tokensOf = (s) => [...String(s ?? '').matchAll(TOKEN_RE)].map((m) => m[1]).filter((k) => TOUR_TOKENS.includes(k))
/** Fill the :tokens of `s` (a route, a path or a target) from `values`; a token without a value → null. */
export function fillTokens(s, values, { encode = true } = {}) {
  if (s == null) return s
  let missing = false
  const out = String(s).replace(TOKEN_RE, (m, k) => {
    if (!TOUR_TOKENS.includes(k)) return m
    const v = values?.[k]
    if (v == null) missing = true
    return v == null ? '' : encode ? encodeURIComponent(v) : String(v)
  })
  return missing ? null : out
}

/**
 * The plan of a tour for this admin: its steps with tokens filled. A step whose route / path / target names a row that
 * isn't there gets `noRow` (explained at once; the runner offers «رجّع بيانات التجربة» on a `seed` tour).
 */
export function planTour(tour, user, { tokens = {}, facts = {} } = {}, matrix) {
  return stepsFor(tour, user, facts, matrix).map((st) => {
    const out = { ...st }
    delete out.when
    let noRow = false
    for (const f of ['route', 'path', 'target']) {
      if (out[f] == null || !tokensOf(out[f]).length) continue
      const v = fillTokens(out[f], tokens, { encode: f !== 'target' })
      if (v == null) noRow = true
      out[f] = v
    }
    if (noRow) out.noRow = true
    return out
  })
}

/* ------------------------------------------------------------------ progress (store top-level `tours`, kept by reset) */

/** Progress key: the signed-in admin + the ?as= view (each view keeps its own runs). */
export const tourUserKey = (state) => `${state.session?.userId ?? 'anon'}:${state.session?.asRole ?? 'me'}`

/** { pending, step, steps, startedAt, runId, done, dismissed } for the current admin key. */
export function tourProgress(state, key = tourUserKey(state)) {
  const t = state.tours?.[key] ?? {}
  const pending = t.pending && TOUR_BY_KEY[t.pending] ? t.pending : null
  return {
    pending,
    step: pending && Number.isInteger(t.step) ? t.step : pending ? 0 : null,
    steps: pending && Array.isArray(t.steps) ? t.steps : null,
    startedAt: t.startedAt ?? null,
    runId: t.runId ?? null,
    done: t.done ?? {},
    dismissed: t.dismissed ?? {},
  }
}

/** The running tour of the current admin ({ tour, step, steps, startedAt, runId }) or null. */
export function activeTour(state) {
  const p = tourProgress(state)
  return p.pending && p.steps?.length ? { tour: p.pending, step: p.step, steps: p.steps, startedAt: p.startedAt, runId: p.runId } : null
}

/** Has this admin finished or dismissed the tour (Dashboard first-visit Alert: `seenTour(state, 'dashboard')`)? */
export function seenTour(state, key) {
  const p = tourProgress(state)
  return Boolean(p.done[key] || p.dismissed[key])
}

/**
 * The Help card model: { suggested: Row[], groups: [{ module, tours: Row[] }], total }.
 * Row = { key, minutes, steps (their step count), roles, done, pending }.
 */
export function tourCard(state, user = currentUser(state)) {
  const matrix = roleMatrix(state)
  const p = tourProgress(state)
  const { facts } = tourTokens(state, user)
  const row = (t) => ({
    key: t.key,
    minutes: t.minutes,
    steps: stepsFor(t, user, facts, matrix).length,
    roles: tourRoles(t.key),
    done: !!p.done[t.key],
    pending: p.pending === t.key,
  })
  const mine = toursFor(user, matrix)
  return {
    suggested: suggestedFor(user, matrix).map(row),
    groups: TOUR_MODULES.map((module) => ({ module, tours: mine.filter((t) => t.module === module).map(row) })).filter((g) => g.tours.length),
    total: mine.length,
  }
}

/** First URL segment of a page ('/providers/requests/:id' → 'providers'; '/' → ''). */
const sectionOf = (p) => String(p ?? '/').split('?')[0].split('/').filter(Boolean)[0] ?? ''
/**
 * User menu «جولة سريعة» (every page, no trip to Help): the tours of this section (the first URL segment: Providers,
 * Finance, Settings…) that the user can run (`available` = tourKeysFor), in registry order, with the page's own tour
 * (`first`, from tourForPage) on top. The Dashboard ('/') holds the Dashboard and sign-in tours.
 */
export function sectionTours(pathname, available = TOUR_KEYS, first = null) {
  const here = sectionOf(pathname)
  const of = (t) => (t.key === 'dashboard' ? [''] : t.pages.map(sectionOf))
  const list = TOURS.filter((t) => available.includes(t.key) && of(t).includes(here)).map((t) => t.key)
  return first && list.includes(first) ? [first, ...list.filter((k) => k !== first)] : list
}

/** «جولة سريعة»: the admin's first suggested tour not done yet (else the first suggested); null when none. */
export function quickTourFor(state, user = currentUser(state)) {
  const p = tourProgress(state)
  const list = suggestedFor(user, roleMatrix(state))
  return (list.find((t) => !p.done[t.key]) ?? list[0])?.key ?? null
}

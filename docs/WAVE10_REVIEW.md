# Wave 10 review — Dashboard, 26 guided tours, final pass

Fresh read-only review of 87af67e..9dec1c9 (diff f874190..HEAD), 2026-12-21. The static build ran on
`serve:pages` (3601). Throw-away Playwright probes covered:
- the Dashboard for 8 roles × AR/EN (1440) and 768;
- flows run before reloading the Dashboard;
- 24 tour runs over 21 different tours, in AR/EN at 1440/768 and as super, operations, support, finance, finance
  manager, marketing, supply and auditor;
- crumbs on 30 routes × 1440/768 × AR/EN;
- the audit deep links, the case Sheet, the transcript, Escape and focus.

Figma was read only: A 58:10873 / 58:11552, C 1022:2671. Vitest: 45 files / 746 tests pass. The repo was left clean:
no files written except this one.

Counts: **1 blocker · 2 major · 9 minor · 4 nit**.

---

## Blocker

### B1 · Tour 24 «التقارير» gets stuck at step 3 «فترة مخصصة» for every role, at 1440 and 768
- **Where:** `src/lib/domain/tours.js:406`, `S('custom', 'click', { target: 'tab-custom' })`.
- **What:** the Custom period tab is a Radix Tabs trigger, and Radix activates a tab on *mousedown*. `onValueChange`
  (reports-page.jsx:129) opens `ChoosePeriodDialog` on that mousedown. The overlay then catches the mouseup, so no
  `click` ever lands on `[data-tour="tab-custom"]`, and the click step never completes.
  - The card folds to the pill «خطوة 3 من 8 · ننتظرك تسويها…» and stays there. The next step (`period-from`, inside the
    dialog) is never reached.
  - After «اعرض التقرير» the tab is already active, so pressing it again opens nothing. The only way out is «أنهِ الجولة».
  - This breaks the "never stuck" rule (§6j). It hits all 4 roles that get this tour: super, finance, finance manager
    and auditor (the auditor's Help card suggests it).
- **Repro:** `/en/help?as=auditor` (also super) → start «Read and export reports» → Next → press 1447 → press Custom
  period. The dialog opens, and after 7 s the card still reads `reports:custom` «Waiting for you…». Same at 768.
  `tests/e2e/tours.spec.js` doesn't run tour 24.
- **Fix:** make the step
  `S('custom', 'open', { target: 'tab-custom', selector: '[data-testid="reports-choose"]' })`, or have the tour host count
  `pointerdown` on `[role=tab]` targets. Add tour 24 to `tours.spec.js`.

## Major

### M1 · The unified role tooltips dropped the Figma copy, and the auditor's tooltip no longer says who can act
- **Where:** `src/lib/domain/role-tooltips.js:46-52`, `messages/*/pages.json:2` (`roleTips`).
- **What:** every role-only action now reads «هذا الإجراء {roles} بس» / "Only {roles} can do this", and the auditor
  always reads «المدقق يشوف بس» / "Auditors can only view". The drawn tooltips are gone:
  - **Dashboard Auditor view** A 58:12149 / EN 59:13218 draws «التشغيل والمشرف العام بس يدعون مزودين» / "Only
    operations and the super admin can invite providers". The app shows «المدقق يشوف بس» / "Auditors can only view"
    (Playwright `?as=auditor`, `greeting-primary` `data-disabled-reason`).
  - **Brief §6b** (line 243) asks for "a Tooltip naming who can do it (Figma copy, e.g. … «المشرف العام بس يدعو
    مشرفين»)". Settings › Team now reads «هذا الإجراء للمشرف العام بس» for the finance manager, and «المدقق يشوف بس»
    for the auditor.
- **Why it matters:** this breaks §7.4 (Figma copy word for word). WAVE10_MAP §3.3e had proposed keeping Figma style 1
  (roles + verb, one key per action). The lead decisions in §6 never approved a verbless sentence or dropping the
  auditor's who-can line. The grammar itself is fine for every role combination (checked: «للعمليات والمشرف العام»,
  «لإدارة التوريد والمشرف العام», "Only finance, the finance manager, auditors and the super admin can do this").
- **Fix:**
  - Keep the role list computed from the matrix, but add a per-action verb phrase
    (`roleTips.verbs.<action>`: «يدعون مزودين», «يدعو مشرفين» …). The sentence becomes «{roles} بس {verb}», which
    reproduces the drawn strings.
  - For the auditor, use the same who-can sentence wherever Figma draws one (at least `provider.invite` on the Dashboard).
  - This is a copy decision: list it for the user.

### M2 · 768 crumbs on the file-C list pages still show «الرئيسية»
- **Where:** `src/components/portal/app-shell/page-crumbs.jsx:25-31` (`compactTrail`), called from
  `banners/list/banners-list.jsx:69`, `notifications/shell/notifications-page.jsx:35`, `shipping/shell/shipping-page.jsx:33`
  and `noof/shell/noof-page.jsx:34`.
- **What:** at 768 the app shows «الرئيسية › نوف › المحوّلة», «الرئيسية › البانرات والعروض › الكل», «الرئيسية › الإشعارات ›
  سجل الإرسال» and «الرئيسية › الشحن والتوصيل › المتأخرة» (EN: "Home › Noof › Handed over"…). Figma C 1022:2671
  (screenshot checked) draws «نوف › المحوّلة», and the map §3.3d lists C 1005:3676 / 1010:3113 / 1018:2283 the same way.
- **Cause:** `wide` is assigned with `keep = 2` *before* the tab crumb is appended. A 2-item trail (Home, module)
  therefore never marks Home as wide.
- **Fix:** when `tab` is given, mark every item except the last `keep - 1` as wide, or run the keep logic on the list
  after the tab is appended.
- **Checked OK:** the detail pages of the same files (`noof/NF-88213` «نوف › NF-88213», `shipping/SH-90377`,
  `notifications/templates/TP-021`), Supply, Settings, and the A/B full trails all match.

## Minor

### m1 · Done cards of read or part tours claim writes the role never made
- **Where:**
  - `messages/ar/tours/ops.json:144`, provider-commission: «جدولت تغيير العمولة…» is shown to the auditor (read).
  - `messages/ar/tours/money.json:66`, settlement-approve: «اعتمدت التسوية والتحويل طلع للبنك…» is shown to finance
    (read).
  - `messages/ar/tours/ops.json:290`, user: «عدّلت النقاط وجرّبت الحظر…» is shown to operations (read).
  - `messages/ar/tours/platform.json:154`, supply-ops for finance.
  - `ui.explainedDone` (`messages/*/tours.json:32`) says «لأن بياناتها ما كانت موجودة» even when the steps were explained
    because the *role* was blocked (seen on refund as support, and dashboard as marketing).
- **Not affected:** the auditor runs (team, provider-commission, dashboard, reports) wrote nothing (audit +0).
- **Fix:** add `doneRead` for tours with a `read` / part scope, chosen in tour-host.jsx:73 from `tourAccess`. Split
  `explainedDone` into "data" and "role" notes.

### m2 · Escape or Cancel inside a multi-step dialog doesn't step the tour back
- **Repro:** tour 8 (user-message) as super → step 1 opens «راسل المستخدم» → step 2 `channels` (manual, inside the
  dialog) → press Esc. The dialog closes, but the card stays on «الموضوع والقنوات» with no ring.
  - 8 s later it is still on that step, with no explanation.
  - Next then goes to step 3 (`dialog-confirm`), which is explained as missing.
- **Why:** step-back on close only covers `gone` steps (logic.js header). It isn't stuck, but it is confusing.
- **Fix:** when a step's target sits inside an overlay that closes, step back to the step that opened it. Store the
  opener index when an overlay opens.

### m3 · AR dual forms and plural agreement in the needs-attention rows
- **Where:** `messages/ar/dashboard.json:34` «شكوتين مفتوحة» → «شكوتين مفتوحتين»; `:40` «محادثتين نوف محوّلة» →
  «محادثتين محوّلتين».
- **Repro:** resolve NB-T-2304, then reload `/ar/`: the row reads «‏شكوتين مفتوحة».
- **Also:** `:26` `missing` is not plural-aware, against lead decision 1: «‏1 منها ناقصها مستندات» should be «واحد منها
  ناقصه مستندات». EN `attention.providers.missing` gives "1 missing documents".

### m4 · Dashboard "Recent changes" tooltip bypasses the unified helper
- **Where:** `src/components/modules/dashboard/cards.jsx:353` uses `changes.deny` (`messages/ar/dashboard.json:81`):
  «المشرف العام والمدير المالي والمدقق بس يفتحون سجل التدقيق».
- **What:**
  - Its role order differs from `TOOLTIP_ROLE_ORDER`, which puts the super admin last.
  - The EN "Only the super admin, the finance manager and the auditor open the audit log" lacks "can".
  - Old role sentences are also still live outside the helper: `bookings/refunds.json` `deny.role` (refund-page.jsx:109)
    and `finance/run.json` `deny.role` (run-page.jsx:161 fallback).
  - The old `pages.deny.*` keys, still with «التشغيل», are mostly dead now.
- **Fix:** route every one of these through `roleTooltipText` (Settings section `audit` → an `audit.open` pseudo-action),
  and delete the dead keys.

### m5 · Warning icon tiles use bright amber, not Figma's warning foreground
- **Where:** `src/components/portal/icon-tile.jsx:12` (`text-warning` = amber-500 #F59E0B).
- **What:** the Dashboard tickets and settlement tiles in Figma A 58:10873 draw the glyph at #B45309
  (`warning-soft-foreground`). Sampled pixels: app (245,158,11), Figma (180,83,9). The app glyph reads gold-ish next to
  the BN-0214 gold rule, and it has low contrast on amber-50.
- **Fix:** `warning: 'bg-warning-soft text-warning-soft-foreground'`, and check the other tones. The component is shared,
  so re-shoot the Supply and Shipping screens too.

### m6 · Focus is lost after some dialogs and Sheets close
- **What:**
  - **Charity case Sheet:** closing it (Esc) leaves focus on `<body>`, both from the 1440 table row (`onRowClick` on a
    non-focusable `tr`) and from the 768 card button.
  - **Provider commission (SensitiveChange) dialog:** after Esc on the edit step → `<body>`. After Esc on the confirm
    step it correctly steps back to the edit step, and a second Esc → `<body>`.
- **Already fine:** page actions (invite → `page-primary`) and the role switch (→ `user-menu`).
- **Fix:** pass the opener to `useCaseSheet().open(row, event.currentTarget)` and refocus it in `onCloseAutoFocus`. Make
  `provider-edit-commission` call `rememberTrigger('provider-edit-commission')`. Make DataTable rows with `onRowClick`
  focusable.

### m7 · Marketing and supply: the Dashboard tour and Alert describe things those roles don't have
- **What:**
  - Marketing and supply see no stat cards (lead decision 5), but tour 26 step 1 «أرقام اليوم» (`tours.js:427`) still
    targets `dashboard-stats`, which is missing. It gets explained after 8 s.
  - The first-visit Alert body (`dashboard.json:93`) promises «آخر التغييرات الحساسة» to roles that only see the locked
    card.
- **Fix:** add `when: 'hasKpis'` on the stats step, plus a role-aware Alert body (or drop that clause).

### m8 · Tour coverage drifts from the DESIGN_LOG flow → roles table
- **What:**
  - `tour-flows.js:48` gives flow 4 to `auditor: 'read'`, but DESIGN_LOG lists only the finance manager and super.
  - Flow 22 for the auditor (DESIGN_LOG: "auditor: audit read") still runs «ادعُ مشرف» and «غيّر الدور» as click steps
    (`tours.js:376, 379`, no `needs`). On disabled buttons these become blocked notes that tell the auditor «اضغط…».
- **Fix:** add `needs: 'admin.invite'` / `'admin.role'`, plus read variants worded as "this is where the super admin…".
  Either drop the auditor from flow 4 or list it for the user as a change to the table.

### m9 · The audit deep links from the history cards land on «ما فيه نتائج» at load
- **What:**
  - Taiba's commission history (`contract-tab.jsx:141`) links to `/settings/audit?q=PR-0009`, and Wasl's links to
    `?q=CHR-0007`. Both show 0 rows on the seed, because the seeded history rows (CH-0009-2, LOG-2291 with
    `auditId: null`) have no audit entries.
  - `?q=supply` (commission-dialog.jsx:184/202) also matches AU-20871, a team invite, because it is a substring search
    over the text.
  - The brief asks for "filtered to the entry just made". The vat and shipping settings do this with `recordHref('audit',
    entry)`; the others filter to the record's history.
- **Fix:** link to the AU id the write returns, where there is one (`?id=`). Seed audit entries for the drawn history
  rows, or hide the link when the filter would be empty.

## Nit

1. `src/lib/domain/dashboard.js:56-63`: `closeToSla` re-implements `counts.ticketsCloseToSla`, which `count` uses. Export
   one list helper from `counts.js`, so the escalation line and the count can never drift apart.
2. Recent changes meta at 1440 (360 card) wraps «… · 12 جمادى الآخرة» with the «12» on one line and the month on the next
   (`screenshots/home-ar-1440.png`, third row). Wrap each date part in `whitespace-nowrap`.
3. At 768 a page action folded into ⋯ completes the click step as soon as the menu opens (tour 9 `message` →
   `channels`). The pill then hides step 6's text until the user picks the menu item. It works, but the copy could say
   «من ⋯ اختر …».
4. `cards.jsx:302-313` `BlockedButton` builds its own disabled-with-tooltip wrapper. Reuse the shared `RoleBlocked` /
   `disabledReason` path, so focus and aria handling stay in one place.

---

## Verified OK
- **Dashboard numbers (live store):**
  - **At load, for super / auditor:** 4 providers (2 missing documents, 1 ready, oldest 2 days) · 3 tickets due < 6 h
    (nearest 3 h 32 min) · 12 Noof (8 waiting, oldest 18 min) · ST-1448-28, 24 providers, SAR 1,378,462.57,
    3 exceptions · Tamara 12 days.
  - **After flows:** resolving NB-T-2304 moves the row to 2 and the nearest deadline to 5 h 20 min, and the sidebar badge
    goes from 3 to 2. Renewing Tamara turns its badge to Success, and «جدّدنا مفتاح تمارا» tops Recent changes.
  - Trend values and foot, KPIs and the date line match A 58:10873. The 768 layout matches 58:11552 (one column,
    2 × 2 stats, round actions).
- **Role views (`?as=`):**

  | Role | Badge | Needs-attention rows | Recent changes | Invite / Reports |
  |---|---|---|---|---|
  | super | 4 | all 4 rows | rows | both enabled |
  | operations | 3 | no settlement | locked + disabled button with tooltip | Reports disabled |
  | support | 3 | — | locked | both disabled with tooltips |
  | finance | 3 | no Noof | locked | — |
  | finance manager | 3 | — | rows | — |
  | marketing, supply | — | Empty «ما فيه شي ينتظرك الحين» | locked | — |
  | auditor | 4 | «شوف التسوية» → `/finance?tab=weekly` | rows | Integrations link (view) |

  No role saw rows or links outside its modules. Role-only actions were disabled, never hidden.
- **Tours:**
  - **Ran end to end:**
    - dashboard: auditor AR 1440, marketing EN 768
    - noof: operations AR 1440
    - refund: support EN 1440
    - shipping: finance manager EN 1440 (fees part only)
    - supplier: supply AR 768
    - campaign: marketing AR 1440
    - template: super AR 768
    - settlement-prepare: finance AR 1440
    - user-message: support EN 768
    - provider-commission: auditor AR 1440
    - team: auditor AR 1440
    - supply-ops: finance EN 1440
  - The other runs stopped only where my script couldn't fill a Select or OTP.
  - Steps anchor at 1440 and at 768 (⋯ fallback). Role-blocked steps are explained. Auditor and read tours wrote
    nothing (audit +0).
  - **Progress:** keyed per `userId:asRole`, and resumes after a reload and in a new tab. `?reset=1` keeps the progress
    (the dismissal survived). Esc ends the tour (no dialog open) and marks it dismissed.
  - **First-visit Alert:** shows per view, «مو الحين» hides it for good, and «ابدأ الجولة» starts tour 26.
  - **Copy:** Saudi tone, singular imperative, no «تم», «يرجى» or «يمكنك» in `tours*.json` or `dashboard.json`. The
    Arabic tour card puts its buttons primary-rightmost.
- **Final pass:**
  - **Audit deep links:** `?id=AU-…`, `?q=…` and `?section=` filter on load (over «كل السجل»), and the search box shows
    the query.
  - **Case Sheet:** read-only, at 1440 and 768. It shows «مستفيد ####», has no links and only «سكّر».
  - **Noof transcript:** only on NB-T-2287 (NF-88213). There is none on NB-T-2304 or NB-T-2302.
  - **Crumbs:** the A/B full trails at 768, plus Supply, Settings and the file-C details, match. The Dashboard shows its
    single crumb.
  - **Header bell:** → `/alerts`, «تنبيهاتي · فيه تنبيهات جديدة».
  - **Escape:**
    - AlertDialogs close on Esc, except the session-expired one (`?idle=1`), which stays blocked.
    - The SensitiveChange confirm steps back to the edit step.
  - **Focus return:** after page-action dialogs and after the role switch.
  - **`design-sync.json`:** 45 frame entries; every route maps to an existing `src/app/[locale]` page and its tab values.
- **House rules:**
  - Latin digits; IDs and amounts bidi-isolated; RLM on Arabic lines that start with a number.
  - Hijri first.
  - Outline (not ghost) buttons on the Dashboard; 44 px targets below lg (`Button sm` → `max-lg:h-11`).
  - Equal-height rows in both Dashboard grid rows.
  - No logos on the integrations.
- **Tests:** unit tests green (746).

## Outcome (fix pass)

All findings fixed; nothing skipped. Decisions taken along the way are marked **Choice**.

- **B1 fixed.** The reports tour's `custom` step is now an `open` step on the Choose-period dialog
  (`selector: '[data-testid="reports-choose"]'`), so the Radix mousedown no longer swallows the advance. Pressing the
  already-active Custom tab reopens the dialog. Tour 24 was added to `tests/e2e/tours.spec.js` (auditor, AR 1440 / EN
  768, Esc steps back, export).
- **M1 fixed (Figma wins).** `roleTooltip` → `{kind: 'only' | 'nobody', roles}`; the text is
  `roleTips.only` = «{roles} بس {verb}» / "Only {roles} can {verb}", with one verb phrase per ACTIONS key under
  `roleTips.verbs.*` (78 keys + `audit.open` + `refund.approve`). The AR verb agrees with the role count through ICU
  (`{n, plural, one {يدعو} other {يدعون}}`). The auditor gets the same who-can sentence (the `auditor` kind and every
  module's `deny.auditor` were removed). AR names operations «التشغيل», as drawn in Figma. Every e2e spec that asserted the
  old sentences now asserts the per-action ones.
- **M2 fixed.** `compactTrail` runs the keep logic on the trail after the tab crumb is appended, so a 2-item trail
  (file C, Settings, Supply lists) drops «الرئيسية» below 1024. The A/B detail and list pages keep it. Covered by a new 768
  test in `routes.spec.js`.
- **m1 fixed.** The done card picks `done` / `donePart` / `doneRead` from `tourAccess`. The notes split into
  `explainedData` (a step was explained because the data was missing) and `explainedRole` (explained because the role is
  blocked; shown only on full-access runs, since read runs are explained by design).
- **m2 fixed.** When a step's target was inside a dialog or Sheet that closed (Esc or Cancel), and no layer is open, the
  tour steps back to the step that opened it.
- **m3 fixed.** AR `two` forms for complaints, Noof conversations, escalated, ready and missing-documents; `missing` and
  `ready` are now plural-aware in AR and EN («ثنين منها ناقصهم مستندات، وواحد جاهز للعقد»).
- **m4 fixed.** Recent changes uses `deny('audit.open')`. Refund approval and the settlement run's prepare/approve go
  through `denyFor` / `reason`. Removed the dead keys `pages.deny`, `dashboard.changes.deny`, `refunds.deny.role`,
  `run.deny.role|auditor` and all `deny.auditor`, plus the dead `spec.roles/deny` path in the placeholder. **Kept:**
  amount-ladder and state reasons, and the Figma-drawn «يعتمدها المدير المالي» (B 1019:4059).
- **m5 fixed** at the shared component. `IconTile` and `ListRow` success/warning/destructive/info glyphs use
  `*-soft-foreground` (#B45309 warning, #15803D success — Figma A 58:10873, B 1034:5598). **Choice:** the StatCard amber
  rating star stays bright, because it is a rating star, not a warning tile.
- **m6 fixed.** The new `useFlowFocusReturn(open)` returns focus to the opener after multi-step flows: the charity case
  Sheet (opener passed in, `onCloseAutoFocus`), provider commission, charity commission, finance rules, team dialogs,
  shipping zones, supply commission, and the sensitive-change confirm. DataTable rows were already focusable.
- **m9 fixed.** History cards link to `auditTargetHref(target, section)` → `/settings/audit?section=…&target=…`,
  filtered on the exact `target.id` (no substring hits such as AU-20871). The supply commission writes now carry the
  target `{type: 'rule', id: 'supply-commission'}`. **Note:** Taiba and Wasl have no audit-backed history at seed, so
  their links show an honest empty list until a change is made. The search box shows the target, and typing clears it.
- **m7 fixed.** Dashboard tour: `stats` when `hasKpis`; `attention` / `row` / `back` when `hasAttention`, otherwise
  `attentionEmpty`; `invite` needs `provider.invite`, otherwise `inviteRead`. The first-visit Alert lists only the parts the
  role has (`firstVisitParts`): super / financeManager / auditor get 5 parts; operations / support / finance get 4 (no
  recent changes); marketing / supply get 2 (integrations, bookings activity).
- **m8 fixed.** Flow 4 is now financeManager + super only (auditor dropped, matching DESIGN_LOG). Flow 22: `invite` /
  `role` need `admin.invite` / `admin.role`, with `inviteRead` / `roleRead` variants («من هنا المشرف العام يدعو مشرفين جدد…»). Read
  variants were also added for user points/block, refund approve and settlement approve; the unused `editRead` on
  provider-commission was removed. A unit test asserts that read roles get no click steps except the row open.
- **Nits fixed:**
  1. `ticketsCloseToSlaList` is exported from `counts.js` and used by both the count and the escalation line.
  2. The Recent-changes meta parts are each `whitespace-nowrap`.
  3. The booking message step copy says «في الشاشات الصغيرة افتح ⋯ واختر «راسل المريض» منها» (EN likewise).
  4. `BlockedButton` reuses `RoleBlocked` (it now accepts `className` and rest props).

**Found while fixing:**
- **Esc and Cancel on Choose period reopened it at once (fixed).** Closing the dialog returned focus to «فترة مخصّصة»,
  and Radix Tabs activate on focus, so `onValueChange('custom')` reopened the dialog. `reports-page.jsx` now ignores a
  custom activation within 400 ms of a close.
- **The drawn sample range is before launch (left as is, noted).** The default range in Choose period (1 Muharram–30
  Safar 1446) is before launch. A tour run that keeps it reaches Export with the before-launch alert. The user can fix the
  dates in the dialog, so the tour is not stuck. T24 picks 1447 before Export.
- **Left as is:** the `locked.body` empty-state copy and the alert copy that name roles in prose (not tooltips).

**Checks:**
- `npx eslint .`: clean.
- `npx vitest run`: 46 files, 752 passed.
- `npm run build:pages`: OK (694 payloads).
- `npx playwright test`: 775 passed, 23 skipped, 0 failed (798, desktop + tablet).
- `scripts/screens.mjs`: done. Checked by eye:
  - The auditor «ادعُ مزود» tooltip reads «التشغيل والمشرف العام بس يدعون مزودين».
  - At 768, «نوف › المحوّلة» and «البانرات والعروض › الكل» show without «الرئيسية».
  - Providers keep «الرئيسية».
  - The `/noof/` shot in the script run was taken as marketing (the role persists from `?as=marketing`), so it shows the
    redirect. Noof was checked separately as super.

## Outcome (lead)
- 2026-12-21: eslint clean; vitest 752; build:pages OK; full Playwright 775 passed / 0 failed / 23 skipped. Screens checked: auditor invite tooltip «التشغيل والمشرف العام بس يدعون مزودين»; 768 file C crumbs without «الرئيسية»; marketing Dashboard (Empty attention, locked audit card, 2-part first-visit text).
- Kept per Figma: Choose period opens on the drawn sample range (1 Muharram–30 Safar 1446); the user changes dates in the dialog.

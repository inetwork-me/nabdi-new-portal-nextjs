# Wave 1 review (Foundation)

Fresh read-only review of `2ddc226..HEAD` (9aace1b + e7044a1), 2026-12-20.
Checked against brief §5b–§5d, §6a–§6c, §6h, §6i, §7, §8, DESIGN_LOG (roles + 26 flows) and Figma. I spot-checked these frames myself: A 46:5114, 9:7447, 9:7904, 15:4376, 17:6346, 3:2951, 58:10873, 47:5583, 47:6040, 47:6480; C 1017:2085, 1021:2090.

**What I ran:**
- `npx vitest run`: 76/76 pass.
- `npx eslint src tests`: clean.
- `npx playwright test` against `serve:pages` 3601: 46/46 pass (desktop + tablet).
- Playwright probes (scripts deleted): AR/EN screenshots at 1440, 768 and 390; clicked every sidebar link on the static build; idle → sign in → back; a signed-out deep link; role switch on a blocked page; ⌘K id search per role; 44 px and aria-label sweep at 390. No page errors and no console errors.

**What is correct (no action):**
- The roles matrix in `src/lib/domain/roles.js:51-66` matches Figma 46:5114 in every cell (12 × 8, including the «لين 500» / «لين 2,000» / «تجهيز» / «اعتماد» / «التحويلات» cells).
- Sidebar counts compute to 4 · 1 · 3 · 1 · 3 · 12 · 3 on first load.
- These match Figma: session dialog copy and button order (AR and EN, 1440 and 768), Dashboard date line, the auditor's «شوف التسوية» and invite tooltip, and the Settings sections' actions (Cities, VAT, Integrations = none).
- Hijri conversions are right: 8 Rajab = 17 Dec, 11 Rajab = 20 Dec, 1 Shaaban = 9 Jan 2027.
- Money is in halalas, and 1 point = 5 halalas.
- These all work on the static build: basePath, trailing slash, the 404 id fallback, and `?reset=1` / `?as=` / `?idle=1`.

---

## Blockers
None. The Done-when items all work in the build. The gaps below are real, but none of them stops Wave 2.

## Should-fix

**S1 · Role leak: operations can request refunds.** `src/lib/domain/roles.js:131`
- `'refund.request'` includes `operations`.
- Matrix «المبالغ المستردة» for العمليات = «—», and flow 11 lists support / finance / finance manager only.
- Fix: `['super', 'support', 'finance', 'financeManager']`.

**S2 · Shipping opens for the finance manager against the matrix.** `src/lib/domain/roles.js:94`
- The matrix row «الشحن ونوف» gives المدير المالي «—», but the hard-coded list opens Shipping for `financeManager` (from flow 18 «fees: finance manager»).
- It is a design conflict. Decide one of:
  - keep it, and log it as a Figma patch for 46:5114 (the finance manager gets View on Shipping);
  - or drop it, and put the zone-fee change under Finance › rules.
- Either way, replace the literal list with a matrix rule plus a named exception, so the Roles page (Wave 9, rendered from `roles.js`) can't disagree with the sidebar.
- Same kind of note, nit only: `'settlement.approve'` excludes `super`, while the matrix has super = «كامل» on settlements. The brief (§6c) says only the finance manager approves, so the code is right. Flag the cell to the design chat.

**S3 · A signed-out deep link loses the page.** `src/components/portal/boot/shell-root.jsx:145`
- Probe: signed out → `/ar/finance/?tab=refunds` → `/ar/sign-in/` (no `next`) → after sign-in it lands on the Dashboard.
- Brief §5d/§6h: «then back to that page».
- Fix: `router.replace({ pathname: '/sign-in', query: { next: pathname + location.search } })`, the same as `session-timeout.jsx:247`.

**S4 · Search hrefs disagree with the pre-rendered routes.**
- `src/components/portal/portal-search.jsx:54,56,71` vs `src/data/static-ids.js:11-15,26`.
- Search sends `rejected` providers and charities, and `returned` / `rejected` suppliers, to the profile URL. The static export pre-renders them under `/requests/`.
- Result: the click goes through 404.html, then the placeholder, then a profile layout for a request.
- `DETAILS` (`routes.js:206-218`) doesn't check the stage either, so `/providers/PR-0142/` renders as a profile.
- Fix: one `recordHref(collection, rec)` helper in `src/lib`, used by search, static-ids and (later) the list rows.

**S5 · Header search misses id prefixes the brief names.** `portal-search.jsx:49-74`
- Brief §5a: the search finds «any ID: … SO-, … AU-».
- Probe as super admin: `AU-20860`, `SO-20488`, `FC-0112`, `TP-021` and `MS-7731902` return nothing.
- Fix: add `supplyOrders` → `/supply/orders/`, `audit` → `/settings/audit/` (module `settings`, so only super and auditor), `facilities`, `disputes`, `templates` and `messages`.

**S6 · The audit writer won't reproduce Figma's audit log.** `src/lib/domain/audit.js:43-56,70-74`
1. The first demo flow gets `AU-20861` (highest seeded id + 1). Figma's 6 entries are AU-20871 / 20884 / 20896 / 20905 / 20917 / 20931, and brief §6a says Playwright compares the Audit log frame after the flows.
   - Fix: let `addAudit` take a fixed `id` per flow (a map `FLOW_AUDIT_IDS` in `audit.js`), falling back to `nextId`.
2. Every entry gets `at: DEMO_NOW` (today 4:30 pm). Figma's times are spread over 2–8 Rajab.
   - Fix: let the flow pass `at`.
3. `DEMO_DEVICE` = «Chrome · Windows» / `2.88.•••.41`. Figma AU-20917 has «Chrome على Windows · الرياض» / "Chrome on Windows · Riyadh" and `10.0.•••.24`.
   - Fix: use the Figma copy (bilingual), with city.
4. `by` = the role-view admin (Hind), while `logEvent` (`store.js:135`) records the real user (Reem). Pick one rule and document it. The role-view admin suits the demo and matches Figma's «هند السالم».

**S7 · The Bookings badge rule drops the escalated ticket.** `src/lib/domain/counts.js:49-52,59`
- The badge counts open tickets due in under 6 h but not yet late, so it counts NB-T-2304, NB-T-2301 and NB-T-2307.
- The Dashboard row the badge "matches" (WAVE1_MAP §0, Figma 58:10873) reads «3 شكاوى مفتوحة · وحدة منها مصعّدة لقائدة فريق الدعم · أقرب مهلة باقي 5 ساعات». So its 3 includes the escalated NB-T-2309, which the code excludes as overdue.
- Problem: once a ticket goes over its SLA it leaves the badge, and Wave 10's needs-attention row will compute a different set.
- Fix: one selector, `ticketsNeedingAttention` (open or escalated, due within 6 h **or overdue**), shared by the badge and the Dashboard row. Then re-seed one ticket so the first load is still 3.

**S8 · The demo badge squeezes the sidebar nav.** `src/components/portal/portal-sidebar.jsx:136`
- At 1440 × 900 under `?as=auditor` / `?as=support`, the Badge above the user card pushes the nav up. «التقارير» is cut mid-row and «الإعدادات» is off-screen, with no visible scroll cue.
- It also shows twice: in the header (`portal-header.jsx:43`) and in the sidebar.
- Fix: put the Badge inside the user card (under the role line) or keep only the header one. The brief says «next to the user card».

**S9 · Real company names in the seed.** `messages/ar/data.json:91`, `messages/en/data.json:91`
- The carrier labels are real carriers: «سمسا / SMSA», «أرامكس / Aramex», «ريدبوكس / Redbox», «جي آند تي / J&T», «سبل / SPL».
- The pharmacy chains were already renamed to fictional names (`shipping.js:9-12`), but the carriers weren't.
- Brief §6a: «Never use real people or companies»; §7.12 lists text-only brands only for the integrations (OTO and the rest).
- Fix: fictional carrier names (e.g. «سريع / Saree3», «وصلني / Wasselni»), or ask the user if Figma draws these as accepted brands.
- Nit: rename the variables `NAHDI` / `DAWAA` (`shipping.js:11-12`) so the real names don't stay in code.

**S10 · Missing e2e coverage for the Done-when list.** `tests/e2e/*`
- **Every sidebar item routes:** the tests `goto` URLs and never click the nav. Add a test that clicks each `[data-shell-nav] a` (sidebar at 1440, rail at 768) and asserts URL + crumb.
- **A reload keeps changes:** only covered by a hand-injected `log` entry. Add UI changes plus a reload: sidebar collapse (`prefs.sidebarCollapsed`), the role view (badge still there), the language.
- **Switching roles changes the disabled actions:** only one case (auditor → Invite admin). Add a table-driven test over `ACTIONS` × page tops (e.g. `finance` → «جهّز التسوية» enabled, `support` → Users «راسل مجموعة» enabled, `operations` → disabled with tooltip; marketing → Banners enabled).
- Also add:
  - a test through the user-menu switcher on a page the new role can't open (exactly one toast);
  - the switcher Bottom Sheet below 768 (the tablet project is 768, which uses the Dropdown, so `role-switch-sheet.jsx` is never exercised);
  - «اطلع» → Sign in without `next`;
  - a signed-out deep link (S3);
  - search per role (S5).
- Unit:
  - assert `ADMIN_ROLE_CELLS` against a literal copy of 46:5114;
  - assert that every `ACTIONS` role can open the module the action lives on (catches S1-type leaks);
  - the existing test only checks that `formatHijri('2027-01-09')` contains «شعبان». Assert `fromHijri(1448, 8, 1) === '2027-01-09'`.

## Nits

**N1 · Icons differ from Figma.**
- `routes.js:17` and `dashboard-page.jsx:207`: «ادعُ مزود» uses `add`; Figma 15:4376 / 17:6346 / 58:10873 use the user-add glyph.
- `dashboard-page.jsx:206`: «التقارير» has no icon; Figma has the chart icon after the label.
- `routes.js:126` and `routes.js:140`: «احفظ الإعدادات» (Shipping 1017:2085, Noof 1021:2090) has the tick-circle icon on the full button in Figma; code sets it only on the compact button.
- `routes.js:139`: «أضف معلومة» has `add` in Figma; code has no icon.

**N2 · Switcher toast reads «صرت تشوف البوابة كـ الدعم».** `messages/ar/session.json:13`
- The space after «كـ» reads badly.
- Suggest «صرت تشوف البوابة بدور {role}». This is new copy: list it for the user (§6i).

**N3 · Arabic string starts with a figure.** `messages/ar/pages.json:216`
- «1448 حتى الآن» starts with a figure (§7.3).
- Fix: prefix RLM (`‏`).

**N4 · `?as=` takes camelCase keys only.** `roles.js:70`
- Accept `finance-manager` / `supply-admin` aliases as well. People will type them in links.

**N5 · Pages outside a role's reach still show links to them.**
- A support admin opening «ملفي الشخصي» (`/settings/team/AD-07`) gets the crumbs «الإعدادات › فريق الإدارة». Clicking them bounces to the Dashboard with the blocked toast.
- Render those crumbs as text when `!canOpen(role, 'settings')`.

**N6 · Session timer resets on reload.** `session-timeout.jsx`
- The 30-minute timer lives in memory, so a reload restarts it. Each tab also has its own timer.
- Optional: store `lastActivity` in the store, or in `sessionStorage`.
- `?idle=1` also opens when signed out. Harmless, since ShellRoot then redirects.

**N7 · Feminine copy shows for male stand-ins.** `user-menu.jsx`
- In a role view of a male admin (Fahad, Majed…), the menu still reads «سجّلي خروجك» (Figma copy written for Reem).
- Either accept it as Figma copy, or ask the design chat for a neutral «سجّل خروجك» variant.

**N8 · Seed vs Figma moments to settle before Wave 4.**
- RF-0915 is seeded as already approved (`finance.js:16`, as drawn in the settlement / refunds tables).
- The brief's Request refund toast «RF-0915» on OR-11846 would then create RF-0916.
- Decide which moment the seed holds. Brief §6a: report it, don't patch Figma.

**N9 · Admin data conflicts with the brief.**
- Admin emails are `@nabdi.sa`; the brief says `reem.alharbi@nabdiapp.com`. Figma's sign-in frames reportedly use the long form, so the two Figma pages disagree.
- The Admin team card says «في 6 أدوار», but the seeded 10 admins span 8 roles.
- Report both as computed-vs-Figma.

**N10 · Below 768 (not designed, report only).** At 390:
- the 4th tab is clipped;
- the header shows no breadcrumb, so the page name is invisible;
- the rail's lower items (Supply, Reports, Settings) are below the fold, and nothing shows that they scroll.
- No new layout is required; list these for the design chat.

**N11 · Dashboard date line.**
- The Arabic Gregorian date reads «17 ديسمبر 2026» (Figma 58:10873). Brief §6a/§5b says Latin «17 Dec 2026».
- Figma wins, as the map notes; confirm with the user once.

---

## Prioritised fix list
1. **S1:** take operations out of `refund.request` (role leak).
2. **S3:** keep `next` on the signed-out redirect.
3. **S6:** fixed audit ids, times and device/IP copy per flow; needed before Wave 2's commission flow (AU-20917).
4. **S7:** one "needs attention" ticket selector for the badge and the Dashboard, including overdue tickets.
5. **S4 + S5:** one `recordHref` helper; add SO-, AU-, FC-, DR-/RT-, TP-, MS- to search.
6. **S2:** settle Shipping for the finance manager (and the super-admin approve cell) with the design chat; drive `MODULE_AREAS.shipping` from the matrix plus a named exception.
7. **S10:** e2e for nav clicks, reload-persists, the switcher → disabled-actions matrix, <768 sheet, signed-out deep link; unit for the matrix and action/module consistency.
8. **S8:** move the demo badge into the user card (or header only).
9. **S9:** fictional carrier names (or a user decision).
10. **Nits N1–N11** (icons, copy, RLM, aliases, crumbs, timer, seed-moment questions for the report).

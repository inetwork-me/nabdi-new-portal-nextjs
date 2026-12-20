# Wave 5 review: Finance & settlements

Read-only review of `8192268` (plumbing) and `9cd830e` (build). Sources: Figma B `CRBmOBCdC0imlvtisr9uCf` page `1002:3` (screenshot of Refunds `1017:1840`, plus WAVE5_MAP's node-by-node copy), brief §6a–§6c, §6g, §6i, §7, §8, and WAVE5_MAP §12 and §17. The §17 lead decisions are not reported as defects.

How it was checked:
- read every Wave 5 domain, component and message file;
- ran a throwaway vitest probe against the real store (run, freeze, decline, charge, transfer), then deleted it;
- ran a throwaway Playwright pass against `:3601` in AR and EN at 1440 and 768, with roles and not-found ids, then deleted it;
- compared the stored screenshots with Figma;
- the unit tests pass (22 files, 306 tests); the working tree is clean.

**Counts: 3 must-fix · 9 should-fix · 8 nits.**

---

## Must-fix

### M1. After Wafeq posting, a refund change still moves the frozen week: the statement, the Weekly rows and the bank file stop tying to the run
- **Where:**
  - `src/lib/domain/finance.js:20` (`lineRefunds`), `:34` (`lineOf`) and `:98` (`statementOf`) always read live refunds.
  - `src/lib/domain/refund-flow.js:337` sets `settlementRelease` on the refund's own `settlementId`, even when that week is frozen.
  - `src/components/modules/finance/run/run-page.jsx:155` (`paid`) builds the bank file from live lines.
  - `statement-page.jsx` and `tabs/weekly.jsx` read live lines too.
- **Source:** brief §6c (the numbers must tie); WAVE5_MAP §12.4 and §17 #8 ("after posting, totals freeze in `run.snapshot` … later refunds and charges go to ST-1448-29").
- **What's wrong** (probe: start the run, post to Wafeq, then decline RF-0912 as super):
  - The run header, Transfer card and Approve alert keep the snapshot: **1,378,462.57**.
  - The Taiba statement and the Weekly Taiba row show **183,751.25**.
  - The bank file the page downloads sums **1,380,262.57**.
  - ST-1448-29 gets nothing; the 1,800 is not credited there.

  The same happens if the provider-fault switch is turned off after posting. New refunds do go to ST-29, as tested.
- **Fix:**
  - When `st.run.snapshot` exists, `lineOf` should read the line as it was frozen. Store per-line parts in the snapshot (`snapshot.lines`) and have `linesOf` and `statementOf` return them.
  - In `declineRefund` and `applyProviderFault`: if the refund's settlement is frozen or transferred, don't release it there. Write the release (a credit) to the next open week, for example as a negative `settlementCharges` record or a credit line on ST-29.
  - The bank file should be built from the snapshot lines.
  - Add a unit test for "decline after posting".

### M2. Message provider accepts a single channel (email or SMS alone)
- **Where:** `src/lib/domain/finance-tabs.js:335–338` (`providerMessageError`). The dialog relies on it (`shared/message-provider-dialog.jsx`).
- **Source:** brief §6g ("Providers … get portal + email + SMS"); review rule "Messages: never single-channel"; Figma 10.6 `1022:6815` (portal ✓ email ✓ SMS ☐).
- **What's wrong:** `providerMessageError({ body: 'x', channels: ['email'] })` returns `null`, so unticking the portal sends by email only. The statement dialogs in the same wave correctly require 2 or more channels (`channelsError`), so the wave is inconsistent with itself.
- **Fix:**
  - Require at least 2 known channels, and keep the "not portal-only" check.
  - Reuse `channelsError` or the same `MIN_STATEMENT_CHANNELS` rule.
  - Update `errors.channels` copy (e.g. «اختر قناتين على الأقل، الرسالة ما تروح بقناة وحدة.» / "Pick at least two channels, a message never goes by one alone.").
  - Add a unit test.

### M3. «اعتمد وحوّل» works without «أرسل للاعتماد»: the finance manager can skip the hand-off
- **Where:** `src/lib/domain/settlement-run.js:105–110` (`denyOf`, `approveTransfer`) and `run/run-page.jsx` (`primary` for `financeManager`).
- **Source:** Figma 6.2 → 11.4 → 6.4 / 6.3 (finance sends to Hind, Hind approves); review rule "Run order: steps cannot be skipped"; WAVE5_MAP §6.3, whose activity row «بانتظار اعتماد المدير المالي» assumes the hand-off happened.
- **What's wrong:**
  - The probe ran export → statements → `approveTransfer` as the finance manager with `sentForApprovalAt = null`, and it succeeded.
  - The FM's own page never shows «أرسل للاعتماد». The activity says «بانتظار اعتماد المدير المالي» although nothing was sent.
  - The alert to the sender (`applyApproveTransfer`) is silently skipped.
- **Fix:** pick one rule and enforce it in the domain and in the UI.
  - Either `approveTransfer` returns `'notSent'` until `run.sentForApprovalAt` is set (FM sees Approve disabled: «المالية ترسلها للاعتماد أول»);
  - or, if the FM may send and approve alone, show «أرسل للاعتماد» to the FM too and record both events.

  The first matches the drawn flow and the brief's "finance prepares, FM approves".

---

## Should-fix

### S1. Rules tab after posting: «عمولة هالأسبوع» drops to SAR 0 and the Edit points impact to «ما يتأثر»
- **Where:** `src/lib/domain/finance-rules.js:143` and `:146` (`weekPayments` and `weekCommission` read `openSettlementOf`).
- **Source:** §17 #2 (impact = Δ earn × this week's payments); B `1017:2544` stat «عمولة هالأسبوع 151,860».
- **What's wrong:** once the run posts, the open week is the empty ST-1448-29. The probe gives `weekCommission = 0` and `pointsImpact(2%→2.5%) = 0`. Meanwhile Weekly still shows ST-1448-28 at 151,860. After a transfer with an off-Nabdi charge, the stat reads SAR 32 (the charge alone).
- **Fix:** read the same week the Weekly tab shows, `weeklySettlement(state)` from finance-tabs. Better, move that helper into `finance.js` so both tabs share it.

### S2. Weekly jumps to a stub ST-1448-29 after the transfer when an off-Nabdi charge exists
- **Where:** `src/lib/domain/finance-tabs.js:61` (`weeklySettlement`) and `settlement-run.js` (`ensureChargeLines`, which creates a payments-0 line).
- **Source:** brief §6a (one moment, live totals); WAVE5_MAP §17 #6 and #8.
- **What's wrong:** charge FU-30377 → post → transfer. Weekly then shows ST-1448-29 with payments 0, commission 36.80, net −36.80, and one Tawazun row «ينتقل للجاي». The Refunds stats «مستردة هالأسبوع» and «على المزودين» fall to 0. Without the charge, Weekly stays on ST-1448-28. The same flow gives two different screens.
- **Fix:** a week whose only lines come from charges (all `payments === 0`) shouldn't be selected as the Weekly week. Keep showing ST-1448-28 (transferred), or show ST-29 only once it has payments. Either way, apply it the same with and without a charge.

### S3. Weekly exception for Dar Al-Dawa: Arabic reads a double negative
- **Where:** `src/components/modules/finance/tabs/weekly.jsx:134` (`const amount = x.money(e.amount)`).
- **Source:** B `1017:55` §2.4: «صيدلية دار الدواء: الرصيد بالسالب 240 ر.س»; EN "balance SAR −240".
- **What's wrong:** the screen shows «الرصيد بالسالب ‎−240 ر.س» (see `screenshots/finance-ar-1440.png`). The run page's copy of the same card already uses `Math.abs` in AR (`run-page.jsx` `ExceptionsCard`).
- **Fix:** in AR, use `x.money(Math.abs(e.amount))` for `carriedOver`, as the run page does. EN keeps the sign (see S4).

### S4. Negative amounts in English render "−SAR 240", Figma draws "SAR −240"
- **Where:** `src/lib/money.js:82` (`return currency ? \`${s}SAR ${n}\``).
- **Source:** WAVE5_MAP header ("Negative: `SAR −240`"); B `1024:6033` (Dar Al-Dawa net and exception), `1024:13264` (carried row).
- **What's wrong:** the live EN Weekly shows "balance −SAR 240" and a net of "−SAR 240". The Transfer card and statement do the same.
- **Fix:** put the sign after the currency in EN (`SAR −240`). This is the shared formatter: check earlier waves' EN negatives (Wave 4 refunds) before changing the default, or add an option and use it in Finance.

### S5. Compact amounts drop the trailing zero: «1.3 مليون» / "SAR 1.3M"
- **Where:** `src/lib/money.js:49` (`compactAmount`: `maximumFractionDigits` only).
- **Source:** B `1017:1058` History «آخر تحويل 1.30 مليون ر.س» / "SAR 1.30M"; WAVE5_MAP §3.
- **What's wrong:** the live History tab shows "SAR 1.3M" for 1,296,415.80.
- **Fix:** for values under 10, set `minimumFractionDigits: 2` along with the maximum, so the millions keep 2 decimals as drawn ("1.41M", "1.30M"). "32.4M" stays as is.

### S6. Refunds tab rows and order differ from Figma; a Show more appears that isn't drawn
- **Where:** `src/lib/domain/finance-tabs.js:181` (`refundRows`) and `tabs/refunds.jsx`.
- **Source:** B `1017:1840` (screenshot): rows RF-0912 · RF-0914 · RF-0915 · RF-0908 · RF-0906, no Show more.
- **What's wrong:**
  - The code shows RF-0912 · RF-0916 · RF-0914 · RF-0908 · RF-0885, then «اعرض 12 استرداد زيادة».
  - RF-0915 and RF-0906, both drawn, are pushed below the fold by the RF-08xx records added under §17 #1. RF-0916 sits between drawn rows.
  - The table column widths also differ: the drawn Status column sits next to Charged to, and Amount is narrower.
- **Fix:**
  - Pin the drawn five first, in the drawn order (waiting ones first is fine as long as the drawn order holds: RF-0912, RF-0914, then decided by recency, RF-0915, RF-0908, RF-0906).
  - Then the rest, behind Show more. Report the Show more as a filled gap.
  - Optionally, rank RF-0916 after the drawn rows.

### S7. Off-Nabdi charge audit entry carries the patient's name
- **Where:** `src/lib/domain/finance-rules.js:440` (`reason: … · ${user.name.ar}`).
- **Source:** brief §7 rule 10 ("Reports and exports carry no patient details"). The audit log is exported in Wave 9, and the Wave 4 fix 7dd7642 removed names from exports for the same reason.
- **What's wrong:** AU-… reads «بلاغ برّا نبضي FU-30377 · فهد العنزي».
- **Fix:** keep the follow-up id only (FU-30377), or the masked user id. The target is already the provider.

### S8. The run's exceptions card names Diqqa differently from the Weekly tab
- **Where:** `src/components/modules/finance/run/run-page.jsx:278` uses `line.providerName` («مختبرات دقة الطبية»). `tabs/weekly.jsx` uses `exceptions.names.PR-0146` («مختبرات دقة» / "Diqqa Labs", drawn).
- **Source:** B `1017:55` §2.4 «مختبرات دقة: معترضين على خصم 180 ر.س».
- **What's wrong:** the same exception list shows two names (compare `screenshots/finance_settlements_ST-1448-28-ar-1440.png` with `finance-ar-1440.png`). The run card's disputed meta also drops the ticket state that Weekly shows.
- **Fix:** have both cards render one shared component from `exceptionsOf()`. It already returns the amounts and the ticket state.

### S9. Statement page adds an undrawn «حمّل Excel» button to the action group
- **Where:** `src/components/modules/finance/statement/statement-page.jsx:158`.
- **Source:** B `1020:4649` / `1024:16663`: Primary «أرسل الكشف» + Tab end «حمّل PDF» only. 768: Round send + ⋯ → PDF toast.
- **What's wrong:** a third, Outline button sits in the drawn action group at 1440. It isn't in §17.
- **Fix:** move Excel into the ⋯ / Tab end menu (or drop it), keeping the drawn two-button group at 1440. If you keep it, list it in the wave report as new copy and a new control.

---

## Nits

- **N1.** `messages/ar/finance/run.json` `deny.sent` «أرسلناها {to} تعتمدها» is always feminine. The toast next to it uses `{sex, select}`; do the same here.
- **N2.** `shared/message-provider-dialog.jsx:62`: `if (!res) return` fails silently. Show `notify.error` like the other dialogs.
- **N3.** `RUN_STEPS` is defined twice (`finance-tabs.js:27`, `settlement-run.js:35`), and so are `runStatus` / `headerStatus` and the `CHARGED` set (`finance.js`, `finance-tabs.js`, `seed/finance.js`). Keep one source in `finance.js`.
- **N4.** `src/data/seed/noof.js:5`: the header comment still says «3 جديدة» = FU-30412 + 2 extras. That is stale after §17 #6 (FU-30377 / 30361 / 30352).
- **N5.** At 768 the filter-bar search is 42 px high (History and Refunds) and the inline «RF-0912» link in the statement deductions is 21 px high, both under the 44 px target (brief §7 rule 9). The search height likely comes from the shared Filter Bar (Wave 4); check it there.
- **N6.** EN `rules.log.scheduled` "… · Not started yet" is capitalised mid-line; use "not started yet".
- **N7.** `isPaid` (`finance.js:47`) counts a 0.00 net as a transfer, which would add an empty bank-file row. Use `l.net > 0` for the transfer list.
- **N8.** Edit points opens prefilled at 2.5% (`rules/edit-dialogs.jsx:99`). Figma `1022:6987` draws 3% and confirm `1022:7100` «من ‪2%‬ إلى ‪3%‬». 2.5% follows the lead's §17 #2 example so that the drawn «≈ 8,200» holds; at 3% the computed impact is 16,400. Fine as a decision, but list it in the wave report as a Figma difference (title and value).

---

## Checked and fine

- **§6c ties:**
  - Seed totals are payments 1,642,380 · commission 151,860 + VAT 22,779 · fees 41,059.50 + VAT 6,158.93 · refunds 9,420 (14).
  - Net is 1,411,102.57, with 1,378,462.57 transferred to 24 providers. Held 32,880, carried 240.
  - Taiba is 181,951.25, or 183,751.25 when RF-0912 is declined before posting.
  - Al Rayhan reads 47,617.47 everywhere. The Wafeq journal balances.
- **Not found:** unknown ids show the record Not found, including the statement pairs `ST-1448-27/PR-0009`, `ST-1448-28/PR-9999` and `ST-1448-99`.
- **Roles:**
  - Support is sent to the Dashboard.
  - The auditor sees «شوف التسوية», with Rules «عدّل» and «راجع» and Message provider disabled.
  - Finance sees «عدّل» disabled. Approve is finance-manager-only, enforced in the domain too.
- **Audit and toasts:** rule changes go through edit → confirm (with the audit link) → toast → audit, with applies-from at least +7 days and reason + note. Transfer and bank-file export write audit entries.
- **Exports:** the files carry no patient details (Weekly, History, Refunds, Rules, report, statement PDF and Excel, bank file).
- **Layout and accessibility:**
  - Equal heights: Rules rows 330/330 and 332/332; stats 166.
  - No physical direction classes and no native inputs in `modules/finance`.
  - Icon-only buttons all have aria-labels at 768.
- **Store and decisions:**
  - Every action goes through `write()`.
  - `?fail=wafeq` fails once, and the retry posts.
  - Points show «نقطة = 0.05 ر.س» and 386,240 points ≈ SAR 19,312.
  - The off-Nabdi charge is 36.80 on ST-1448-29.
  - Taiba's IBAN shows 7720.

---

## Outcome (lead)
- Fixed: M1 (frozen per-line snapshot; post-freeze declines / fault-switch-off credit the next open week as a `refundRelease` charge; 7th Wafeq line only when a week has credits), M2 (≥ 2 channels in domain + UI), M3 (approve needs statements sent; a finance manager running alone self-approves, no waiting row, no alert), S1–S9, nits 1–7.
- Kept and reported: nit 8, Edit points prefill 2.5% (Figma 3%) so the drawn «≈ 8,200» holds.
- Shared changes: EN negatives "SAR −240"; compact millions under 10 with 2 decimals; filter-bar search 44px below 1024; PageActions `menu` (⋯ at every width).
- Checks after fixes: eslint clean · vitest 318 passed · build:pages 664 pages · Playwright 314 passed, 16 skipped (the Refunds-row test now checks 4 cards at 768, as the list shows 4 before Show more).

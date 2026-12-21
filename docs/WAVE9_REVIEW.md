# Wave 9 review: Settings, My alerts, Help, Reports

Reviewer: fresh read-only agent, 2026-12-20. Commits reviewed: `b289b63` (plumbing) and `6a0b475` (build).

How I checked:
- Read the brief (§5–§8), `WAVE9_MAP.md` and the Wave 9 source.
- Compared the rendered `screenshots/` with these Figma frames: A 46:4376, 46:5114, 46:5700, 47:5583, 47:6040, 47:6480, 48:6525, 48:6936, 48:7937, 50:8139, 50:9042; B 1040:1046 and 1042:2136.
- Drove the static build on :3601 with throwaway Playwright scripts in the scratchpad:
  - Taiba commission flow → AU-20917 entry, list and alert.
  - Matrix save Marketing · Reports «—» → «عرض», then `?as=marketing`.
  - Invite → change role → pause Sara (tickets → Nawal).
  - Close a city.
  - Help article sheet and search.
  - Reports Export dialog and in-card Excel, both downloads.
  - Custom period dialog and Escape.
  - Role leaks with `?as=support|financeManager|auditor|marketing`.
  - Every alert link.
- `vitest`: 41 files, 654 tests pass. The git tree is clean; nothing was edited.

Count: **0 blocker · 3 major · 9 minor · 6 nit**.

---

## Major

### M1. Reports: the body rows are mirrored against Figma (all three rows, AR and EN)
- **Where:** `src/components/modules/reports/reports-page.jsx:219-228`. The grid is `lg:grid-cols-[360fr_736fr]` with the order Type, Month, Quality, City, Top, Ready. The comment there says "the 360 card first (right in AR)".
- **Figma:**
  - AR 1448 `1040:1046`: the wide 736 card sits at the reading start (right). From the start, the rows are Month (736) then Type (360), City then Quality, and Ready-made then Top providers.
  - EN `1042:2136` mirrors it: the wide card is on the left (Order value by month, Orders by city, Ready-made reports), and the narrow card is on the right.
- **App:** the narrow card comes first in both languages (`screenshots/reports-ar-1440.png`, `reports-en-1440.png`).
  - The map's §5.1 "reading order" note is wrong here. Figma's visual wins.
  - The 768 order (months first) is correct.
- **Fix:**
  - Change the grid to `lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]`.
  - Use the DOM order Month, Type, City, Quality, Ready, Top. The `max-lg:order-*` classes can then go.
  - Correct the comment.

### M2. Reports: the money stat values wrap («ر.س» / "SAR" falls to its own line)
- **Where:** `reports-page.jsx:190-199` passes `x.money(...)` into `StatCard`. The value renders as Heading 2 in `src/components/nabdi/stat-card.jsx:39`.
- **Evidence:**
  - `screenshots/reports-ar-1440.png`: «قيمة الطلبات» shows `38,640,200` on one line and `ر.س` on the next.
  - `reports-en-1440.png`: "SAR" sits on one line and "38,640,200" on the next.
  - The card is also taller than its neighbours' content needs.
  - Figma `1040:1046` keeps «38,640,200 ر.س» on one line. EN 1440 (`1042:2136`) avoids the wrap with the label "Order value (SAR)" and a bare number.
  - This breaks the house rule: amounts with their currency must never wrap.
- **Fix:** keep the amount and the currency together (`whitespace-nowrap` on the value) and let the value size step down when it is too long. Or follow the EN 1440 frame: put the currency in the label and show a bare number. The lead decision §14.16 picked "SAR …", which only works if it fits.

### M3. The drawn audit frames were never verified with the real flows. The AU-20917 screenshot is a "not found" page.
- **Where:**
  - `tests/e2e/settings-audit.spec.js:16-30` injects a hand-built AU-20917 "in the flow's shape" instead of running the Wave 2 commission flow.
  - `screenshots/settings_audit_AU-20917-ar-1440.png` (and the other 3 sizes) show «ما لقينا هالسجل · ما فيه سجل بالرقم AU-20917» because the seed doesn't hold it.
- **Brief §6a:** "Each entry appears when the demo runs its flow. Playwright compares the Audit log frame after running those flows." It also asks for cross-wave coherence.
- **My manual run:**
  - The real Taiba flow → `/ar/settings/audit/AU-20917/` renders correctly: the alert sentence, the 6 change rows, who/when, the timeline and «افتح ملف المزود».
  - The list shows AU-20917 with the «عمولة» badge, and the total goes from 210 to 211.
  - AL-113 «شوف التغيير» lands on the entry.
  - So the code is right, but the shape the test injects can drift from what `providers.js` writes. That drift has already happened: the real entry has `timeline` steps «أكّدته ريم الحربي…», not the injected ones.
- **Fix:**
  - In `screens.mjs`, and in one e2e test, run the 4 drawn flows through the UI before capturing the audit list, the entry and My alerts: Riyadh fee, Taiba 10% → 9%, Wasl limit, notification matrix.
  - Assert «… من 214».
  - Recapture `settings_audit*`, `settings_audit_AU-20917-*` and `alerts-*`.

---

## Minor

### m1. The bell dot and "read" ignore the role and the admin
- **Where:**
  - `src/lib/domain/counts.js:38`: `hasUnread` looks at every alert.
  - `alerts.js:149-167`: `read` is one shared flag on the alert, not per admin.
- **Evidence:** with `?as=marketing`, My alerts shows «ما عندك تنبيهات للحين», but the header bell still has the red unread dot. Also, when Reem presses «علّم الكل مقروء», the alerts are marked read for every role view.
- **Fix:**
  - Base the bell on `alertsForTab(state, 'unread', viewerOf(state))`.
  - Store reads per admin, for example `alert.readBy: [adminId]` or `data.alertReads[adminId]`, so "My alerts" really is mine.

### m2. Audit "Type" badge is inconsistent for the same action
- **Where:** `settings-team.js:422` and `:454`: `applyPause` and `applyResume` write `kind: 'status'` («حالة», Secondary). The seeded pause AU-20846 «إيقاف حساب بدر السبيعي» is `kind: 'team'` («فريق», Info).
- **Evidence:** after pausing Sara, the list holds AU-20933 «حالة» and AU-20846 «فريق» for the same kind of change. `signOut` is also «حالة», while invite, role change and cancel are «فريق».
- **Fix:** choose one kind for every `admin.*` action. «فريق» fits Figma, which draws Team-area changes as «فريق» Info. Align the seed with it.

### m3. Audit entry «بواسطة» uses the masculine role for Reem
- **Where:** `src/components/modules/settings/audit/entry-page.jsx:116-118` uses `ROLE_LABELS`.
- **Evidence:** the live AU-20917 and AU-20932 show «ريم الحربي · مشرف عام». The brief (§6a) and the sidebar say «مشرفة عامة». Figma 48:6525 builds the line as «name · role title».
- **Fix:** use `roleTitle(entry.by.role, entry.by.id)` from `settings-team.js`, which is already feminine-aware. Or store `by.title` when the entry is written.

### m4. Help: a dead «ابدأ الجولة» button, and a stretched support card with empty space
- **Where:** `src/components/modules/help/help-page.jsx:244-255`. The CTA links to `/help?tour=start`; the code comment says "stub, no tour runs yet".
- **Evidence:**
  - Figma 50:9042 has no tours card (map §4.3: Wave 10).
  - In `screenshots/help-ar-1440.png` the extra card makes the main column longer. The equal-height «الدعم الفني لنبضي» card then stretches to about 650 px with about 400 px of blank space, which is "unexplained white space" (rule 8).
- **Fix:** leave the card out until Wave 10, or keep it in the side column. A visible button that does nothing shouldn't ship in Wave 9.

### m5. Admin team at 768 doesn't show the drawn states, and the breadcrumb differs
- **Where:** `src/components/modules/settings/team/team-section.jsx:180`. The code takes `rows.slice(0, 4)` in seed order.
- **Evidence:**
  - Figma 48:7937 shows 4 cards chosen to cover every state: Fahad (active), Sara (active), Turki «دعوة معلّقة» with «الدعوة تنتهي بعد 5 أيام», and Badr «موقوف» with «موقوف من 24 جمادى الآخرة».
  - The app (`settings_team-ar-768.png`) shows Reem, Fahad, Sara and Nawal, all active. The invite and paused lines, and their badges, never appear without «اعرض الكل».
  - The badge sits at the end of the head row; Figma puts it under the meta line, at the start.
  - The breadcrumb is «الرئيسية › … › فريق الإدارة»; Figma has two levels: «الإعدادات › فريق الإدارة».
- **Fix:**
  - Order the collapsed list as: others before self, then pending and paused admins before the 4-card cut.
  - Move the Badge under the meta line at <lg.
  - Pass the 2-level crumb at 768.

### m6. The ready-made reports don't contain what their cards promise
- **Where:** `src/lib/domain/reports.js:229-248`.
- **Evidence:**
  - «التسويات والتحويلات» says "Every weekly settlement, Wafeq entry and bank file", but its file is order value + revenue + months. That is the same content as «الإيرادات والعمولات», and it has no ST-/JV-/bank data, although `data.settlements` holds ST-1448-27/28.
  - «الإيرادات والعمولات» says "each provider's commission, VAT and payment fees" but has no per-provider rows and no VAT.
- **Fix:**
  - Fill the settlements report from the store's settlements: week, ST id, payments, commission, VAT, net and status.
  - Add per-provider commission, with VAT 15% half-up, to the revenue report from the top providers / aggregates.
  - Or narrow the card descriptions. The descriptions are Figma copy, so changing the content is preferred.

### m7. A report export is audited before the file exists
- **Where:** `src/components/modules/reports/export.js:52-63`. `logReportExport` runs before `documentPdf` / `xlsxDocument`.
- **Problem:** if generation throws (the catch at about :107), an «صدّر تقرير …» entry stays in the log for a file that was never produced.
- **Fix:** log after `downloadBlob` succeeds, or remove the entry in the catch.

### m8. City and alert switches: the thumb side is mirrored against Figma in RTL
- **Evidence:**
  - Figma A 47:5583 (Cities), 50:8139 (alerts «وش يوصلني») and 47:6040 (VAT) draw the AR "on" switches with the thumb on the right and Hail (off) on the left.
  - The app shows "on" with the thumb on the left and Hail off with the thumb on the right: `settings_cities-ar-1440.png`, and my zoom of `/ar/alerts`.
- **Note:** this is the DS `Switch` (earlier waves), not Wave 9 code.
- **Fix:** don't patch it locally. Raise it for the design chat / DS: check the DS Switch `Dir=RTL` variant and fix it once in `ui/switch`.

### m9. Arabic line starts with «SMS»
- **Where:** `messages/ar/alerts.json:26`, «SMS للأمور العاجلة».
- **Evidence:**
  - Brief rule 3: "Don't start Arabic lines with «SMS»."
  - The app renders SMS on the right (start). Figma 50:8139 shows «SMS» on the left, because Figma laid the layer out LTR.
- **Fix:** «للأمور العاجلة بالـSMS», or a leading RLM so that it renders like the frame. Ask the design chat which wording to use.

---

## Nit

### n1. The Audit log search shows a ⌘K hint with no listener
- **Where:** `src/components/modules/settings/audit/audit-section.jsx:145` (`shortcut: 'hint'`).
- **Problem:** the hint isn't drawn on 46:5700 and does nothing (the header owns ⌘K).
- **Fix:** drop it here.

### n2. Extra «مسح الفلاتر» button in the Audit filter row
- **Problem:** it shows disabled at rest and isn't in 46:5700. It is a reasonable gap fill, but list it in the report as an addition.

### n3. Roles page subscribes to the whole store
- **Where:** `src/components/modules/settings/roles/roles-section.jsx:46` (`useStore()` with no selector).
- **Problem:** the page re-renders on every store write.
- **Fix:** select only `data.admins`, which is what `matrixDiffSummary` reads.

### n4. Roles matrix «كامل» cells aren't tinted
- **Problem:** Figma 46:5114 draws «كامل» in `primary`; the app renders every cell in foreground (`roles-matrix` `CellText`).

### n5. The 1447 active-cities count is regex-parsed from the English caption
- **Where:** `reports-page.jsx:181`.
- **Fix:** store `cities` as a number in `aggregates.reports.1447.stats`.

### n6. Invoice prefix and e-invoicing confirm
- **Prefix:** it is in the brief's §6b list, but the change has no reason or note, and its audit `reason: null` (`settings-platform.js:338-372`). Figma wins here (no dialog drawn); list it as a doc-vs-Figma difference.
- **E-invoicing:** turning off «الفوترة الإلكترونية (المرحلة الثانية)», which the law requires, gets only the neutral confirm. Consider a Destructive tone for the off case.

---

## Verified OK
- **Roles matrix applies now:**
  - Marketing · Reports «—» → «عرض» → confirm sentence «التسويق صار يشوف التقارير. يطبّق الحين على لمى القحطاني، وينحفظ في سجل التدقيق.» → toast «انحفظت الصلاحيات · تطبّق الحين».
  - AU-20932 is created («الصلاحيات», «إعدادات», before/after cells).
  - `?as=marketing` then has Reports in the sidebar and «صدّر التقرير» disabled with its tooltip.
  - `can()` reads `data.roleMatrix`; the super admin column is locked; seed matrix = Figma, 96/96 cells.
- **Role leaks:**
  - support → `/settings/team/AD-01` and `/settings/audit/AU-20884` both bounce to the Dashboard.
  - Support opens its own AD-07.
  - The finance manager gets only the Audit log (bare `/settings` = Audit log, `/settings/roles` bounces).
  - The auditor sees VAT read-only with Save disabled.
  - Marketing's My alerts is filtered to nothing.
- **Team flows:**
  - Invite: the prefilled Sultan sample, PhoneInput (DS), toast «انرسلت الدعوة · سلطان الدوسري · الدعم», AD-11, audit.
  - Change role → Confirm, with Escape stepping back.
  - Pause (Destructive) → toast → Admin team. Sara's open tickets (13) move to Nawal AD-03, with a trail event; resolved ones stay with her. The «الدعم» role view switches to Nawal.
  - Self / last-super guards are in place.
- **Audit log:** filters, period default, the total rule (210 → +1 per flow), the badge map and the entry page for flow-made entries (target action, alert sentence, timeline fallback).
- **Alerts:** all 5 alert links land on real pages: shipping late, Noof handed over, PR-0142, the ST-1448-28 run, and Integrations `?renew=tamara`.
- **Cities:** closing a city → Destructive alert «تقفل الرياض للمرضى؟» with the audit link.
- **Integrations:** names, masked keys, test and renew, the Tamara warning badge, and equal-height cards match 47:6480.
- **VAT:** the diff sentence; the prefix is scheduled to 1 Shaaban 1448 (9 Jan 2027).
- **Reports export:**
  - The Export dialog has Hijri + Gregorian dates and PDF/Excel radios.
  - It produces a real PDF (`nabdi-revenue-1448.pdf`) and a real `.xlsx` (the in-card Excel), each with an audit entry (AU-20932 / 20933, «صدّر تقرير الإيرادات والعمولات (1 محرم – 8 رجب 1448) · PDF»).
  - The toast is word for word. The files hold no patient data.
- **Choose period:** the dialog shows «1 محرم 1446 / 7 يوليو 2024 → 30 صفر 1446 / 3 سبتمبر 2024» and closes on Escape.
- **Help:** 5 «اقرأ» rows open the article sheet (written per article), which closes on Escape. Search with no match shows the Empty state with «تواصل مع الدعم».
- **Code rules:**
  - No native inputs, no ghost buttons, and no physical `ml/mr/pl/pr/left/right` classes in the Wave 9 files.
  - No formal «تم» in the Wave 9 messages.
  - Primary buttons are rightmost in the AR footers.
- **Screenshots vs Figma:**
  - 1440 AR matches Figma for Team, Roles, Audit list, Sara, Integrations, VAT (read-only fields, as decided), Cities and Alerts.
  - 1448 Reports values tie with Figma: 96,480 · 38,640,200 · 3,512,400 · 186; type and city sums equal 96,480.

---

## Outcome (fix pass)

Fix pass 2026-12-20/21, uncommitted. eslint clean · vitest 41 files / 659 tests pass. `build:pages`, the full Playwright run and the screenshots are still to do: auto mode blocked `npm run build:pages` in this session.

| Finding | Result | What changed |
|---|---|---|
| **M1** Reports column order | Fixed | Grid `lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]`. DOM order: Month, Type, City, Quality, Ready-made, Top. The `max-lg:order-*` classes are gone; the 768 order stays the same. Comments corrected. The e2e checks that the wide card comes first (AR right, EN left) at ≥1024 and that Ready-made comes before Top at 768. |
| **M2** Money stats wrap | Fixed | Mirrors Figma per language. AR keeps «38,640,200 ر.س» and «3,512,400 ر.س» (B 1040:1046). EN uses the label "Order value (SAR)" with a bare number, and "SAR 3,512,400" for revenue (1042:2136). New key `stats.orderValueCard`. StatCard gained a `valueClassName` prop. Reports passes `whitespace-nowrap @max-[15rem]:text-xl`: the card is an `@container`, so the value steps down to text-xl only in a narrow card. The e2e checks every stat value is one line. Cards stay equal height (h-full). |
| **M3** AU-20917 e2e injected | Fixed | `settings-audit.spec.js` no longer injects anything. `runTaibaCommission()` runs the real Wave 2 flow: Edit commission → Review → Confirm on PR-0009. The test then checks the list («10 تغييرات من 211», AU-20917 row «عمولة من 10% إلى 9%», badge «عمولة» `data-kind=commission`). It checks the entry page: alert sentence, change rows with the real reason «تخفيض متفق عليه مقابل زيادة الحجوزات في فرع الشوقية.», «ريم الحربي · مشرفة عامة», time, «أكّدته ريم الحربي» timeline, «افتح ملف المزود». It checks My alerts: AL-113 «شوف التغيير» lands on the entry. The four-flow «… من 214» capture in `screens.mjs` was not in this pass's list and was not done. |
| **m1** Bell dot / read per admin | Fixed | `counts.hasUnread` = `alertsForTab(state, 'unread', viewerOf(state)).length > 0`. Reads are now per admin: `alert.readBy: [adminId]` is written by mark read and mark all read. A seeded `read: true` still means read for everyone. New `isReadBy()`; the alerts page uses it for the «جديد» badge and `data-read`. Tests: unit (marketing → no dot; Reem's mark-all leaves Hind's unread) and e2e (bell dot as super / marketing / after mark-all / financeManager). |
| **m2** Audit badge kind | Fixed | `applyPause`, `applyResume` and `applySignOutEverywhere` now write `kind: 'team'` («فريق» Info, as Figma draws Team changes). This matches the seeded AU-20846. Unit test updated. |
| **m3** Gendered role on entry | Fixed | `entry-page.jsx` uses `roleTitle(entry.by.role, entry.by.id)` from `settings-team.js`, so Reem shows as «مشرفة عامة». Admins are not users, so `userGender`/`isFemaleUser` don't apply. `roleTitle` is the existing gendered admin helper (`isShe`). |
| **m4** Help blank space / tour stub | Fixed | The drawn row is now exactly Most read + Support at equal height, as in 50:9042. «جولة سريعة» moved to a full-width strip under that row: title and body at the start, «ابدأ الجولة» in the header action slot. It still links to `/help?tour=start`, the Wave 10 stub. The e2e checks the support card is the same height as Most read, the tour strip sits below the row, and the button navigates to `?tour=start`. |
| **m5** Admin team 768 | Fixed (breadcrumb skipped) | New `teamCardOrder(rows, selfId, 4)` puts others before self, actives in list order, then the first pending invite and the first paused admin. The cards are Fahad AD-02, Sara AD-07, Turki AD-09 «دعوة معلّقة», Badr AD-10 «موقوف»; the rest follow on «اعرض الكل». The Badge now sits under the meta line at the start. The two-level breadcrumb is skipped (Wave 10, as instructed). Unit and e2e checks added. |
| **m6** Ready-made report content | Fixed | `reportSections(key, report, state = getState())`. «التسويات والتحويلات» uses the new `settlementsInPeriod()`, which reads `settlementsByWeek`, `weekTotals` and `runStatus` from `finance.js`. It gives a summary (weeks, payments, commission, VAT, net), then one section per ST week: payments, commission, commission VAT, fees, fees VAT, refunds, net, status, Wafeq entry (JV-…), bank file (NB-BF-…) and bank reference (TRF-…). «الإيرادات والعمولات» adds VAT 15% on revenue, plus one section per top provider: payments, commission at the provider's own rate, VAT on commission, payment fees 2.5% and VAT on fees. These come from `providerStatement`, rounded half up. Still no patient fields; the unit test scans for them. New `file.rows`, `file.sections` and `file.status` copy (statuses reuse the finance run-status wording). |
| **m7** Export audited before file | Fixed | `export.js` checks the same `report.export` guard first. It builds and downloads the file, and only then calls `logReportExport`. A failed generation leaves no entry. |
| **m8** Switch thumb RTL | Skipped | This is the shared DS Switch, so it goes to the design chat / DS (as instructed). |
| **m9** «SMS للأمور العاجلة» | Kept | Figma A 50:8659 «Urgent SMS» holds exactly this string. Figma lays the layer out LTR, so SMS looks like it sits on the left; the stored copy is word for word the same. Noted for the design chat in case they want the LTR look or a reword. |
| **n1** ⌘K hint in Audit search | Fixed | Removed (`shortcut: 'hint'` dropped). |
| **n2** «مسح الفلاتر» in the Audit filter row | Kept, listed | A gap-fill addition, not in 46:5700. |
| **n3** Roles page subscribes to the whole store | Fixed | Now `useStore(adminsOf)`, the only slice `matrixDiffSummary` reads. |
| **n4** «كامل» not tinted | No change | It already is: `roles-matrix.jsx` `CellText` renders `full` as `type-label-sm text-primary`, in both read-only and editable cells. |
| **n5** Cities regex | Fixed | `aggregates.json` `reports.1448/1447` activeProviders now carry `cities: 14 / 11`; the page reads `.cities`. |
| **n6** Invoice prefix / e-invoicing | Partly fixed | Turning e-invoicing off now gets the Destructive confirm tone (`AlertDialogContent tone`). The prefix stays without a reason dialog, as Figma draws it. This is a doc-vs-Figma difference left for the lead. |

## Outcome (lead)
- 2026-12-21: build:pages OK (694 payloads); full Playwright 731 passed / 0 failed / 21 skipped; eslint clean; vitest 659 passed.
- Screenshots re-taken for /reports/, /help/, /settings/team/, /settings/audit/: Reports wide cards first and money stats on one line; Help gap gone, tour strip full width.
- Deferred: shared DS Switch RTL thumb → design chat; 768 two-level crumbs → Wave 10; tour start → Wave 10 tours.
- Open for user: invoice prefix change has no reason dialog (Figma draws none; brief asks for reason). Followed Figma.

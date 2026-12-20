# Wave 0 review (design system, shell, compositions)

Reviewer: a fresh, read-only agent. Date: 2026-12-20.
Scope: HEAD `8d31d94` plus the working tree at the time of review. Six files were being edited while I reviewed: `date-field.jsx`, `sensitive-change.jsx`, `banner-form.jsx`, `campaign-wizard.jsx`, `e-portal-shell.jsx` and `DS_CHANGES.md` (the `display="month"` dates and the Arabic Gregorian month on the greeting). The `out/` build and `screenshots/` are older than those edits. Where a finding depends on them, the finding says so.

How I checked:
- I read the spec (§3, §4, §5a/b/d, §7, §8), `WAVE0_MAP.md` and the design log.
- I compared every `screenshots/ds-*` image with the Figma frames (A 3:2951, 3:3757, 2:3914, 21:8642, 25:11532, 25:11656, 39:12530; B 1007:4890, 1009:6760, 1036:14126; C 1005:1856, 1005:2708, 1007:55, 1008:1910, 1009:2976, 1022:2271) and with the `docs/figma/wave0` captures.
- I drove the static build on `:3601` with Playwright from the scratchpad: DOM state, opened dialogs, keyboard reorder, overflow, accessible names, target sizes.
- I ran the domain helpers (dates, SMS length, campaign cost, SLA, refund ladder) in a scratch Vitest run.
- I wrote nothing in the repo except this file.

---

## Blocker

### B1. A locked "last text channel" checkbox shows as unticked, so the matrix and the send block look app-only
- **Where:**
  - `src/components/portal/compositions/records/notification-matrix.jsx:96` (`<SimpleTooltip label={t('keepOne')}>{box}</SimpleTooltip>`);
  - `src/components/portal/compositions/ops/send-to-user.jsx:99` (same pattern).
  - Screenshots: `ds-ops-notifications-*-1440.png` (rows «تذكير قبل الموعد», «الطلب في الطريق», «اعتمدنا الاسترداد») and `ds-ops-send-*` (3rd block «ما عنده واتساب ولا تطبيق»).
- **What is wrong:**
  - `SimpleTooltip` renders `TooltipTrigger asChild` straight on the Radix Checkbox. The trigger writes its own `data-state="closed"` over the checkbox's `data-state="checked"`.
  - The checked styles (`data-[state=checked]:bg-primary`) then never apply. The white tick sits on a white box.
  - Verified in the DOM: `aria-checked="true"` with `data-state="closed"`.
  - On screen:
    - «تذكير قبل الموعد» shows App only, where Figma C 1007:55 draws App + WhatsApp.
    - «الطلب في الطريق» shows App only, where Figma draws App + SMS.
    - «اعتمدنا الاسترداد» shows App + Email, where Figma draws App + SMS + Email.
  - The composition built to stop app-only messages now draws them. It breaks spec §6f/§6g, §7.10 and Figma C 1007:55 / 1015:9449.
- **Fix:**
  - Put the tooltip on a wrapper, not on the checkbox. The `<span className="flex h-(--lh-label-sm) …">` in send-to-user and the cell `<span>` in the matrix can carry `SimpleTooltip` + `tabIndex={0}` if needed, the same way `RoleBlocked` does.
  - Or give `SimpleTooltip` a wrapper mode.
  - Grep for other `SimpleTooltip` wrappers around stateful Radix parts (Switch, Toggle, Tabs trigger) and fix them the same way.
  - Add a Playwright assertion that `[role=checkbox][aria-checked=true]` always has `data-state=checked`.

---

## Should fix

### S1. The `tooltipOpen` "drawn open" role tooltips never show
- **Where:** `compositions/flow/role-gate.jsx:20-38` (`<Tooltip defaultOpen={tooltipOpen}>`). Showcase uses: `h-admin-flow.jsx:112, 334, 392`. Screenshots `ds-flow-request-stepper-*`, `ds-flow-settlement-*`, `ds-flow-refund-*`: no tooltip in any of them.
- **What is wrong:**
  - Radix closes every uncontrolled tooltip when another tooltip opens.
  - On load only the two controlled shell tooltips stayed open (Playwright: `[role=tooltip]` = «مزودو الخدمة · 4», «الإشعارات»).
  - So the open state Figma draws is not shown:
    - B 1019:4059 «يعتمدها المدير المالي»;
    - B 1008:5045 «توافق عليه المالية: المبلغ فوق 500 ر.س»;
    - B 1028:3494 «تأكّد من رخصة المستودع أول».
  - The tooltip itself does work on hover and focus.
- **Fix:** Use a controlled `open` for the showcase (`open` until the first pointer leave or blur), or drop `tooltipOpen` and show the reason as a visible caption in the demo. Pages need only hover/focus plus the visible Info alert.

### S2. Role keys disagree between `roles.js` and the roles matrix, and the matrix doesn't live in `roles.js`
- **Where:**
  - `src/lib/domain/roles.js:3` uses `operations`, `financeManager`.
  - `compositions/records/roles-matrix.jsx:31-76` uses `ops`, `financeMgr`, and holds `ADMIN_ROLES`, `ADMIN_AREAS` and `ADMIN_ROLE_CELLS` itself.
- **What is wrong:**
  - Spec §6i says "`src/lib/domain/roles.js` exports the matrix, and the Roles page renders from it" (one source).
  - There are now two role lists with different keys, and the matrix data sits in a UI file. Wave 1 (role switcher, `?as=`, hidden modules, disabled actions) will join on these keys.
- **Fix:** Move the areas, roles and cells into `roles.js` with the keys `ROLES` already uses. `RolesMatrix` should import them. Labels: Figma uses «مدقق» / "Auditor" and "Finance mgr" in the head row, and «مدقق / مطّلع» in `ROLE_LABELS`. Keep both: a `short` label for the matrix head.

### S3. Sensitive-change value inputs: the unit sits before the number and the value aligns to the wrong side
- **Where:** `compositions/flow/sensitive-change.jsx:44-62` (`ValueInput`: `dir="ltr"`, `text-start`, `InputGroupText` unit). My capture: `edit-ar-1440.png`.
- **What is wrong:**
  - Figma A 25:11532 draws «9%» and the disabled «10%» right-aligned (the start side in AR), with the % right after the number.
  - The code draws «% 9» and «% 10» on the left edge of the field, with the unit as a separate add-on before the number.
  - Spec §5a lists Input Group Percent as a DS part, so this should look like the DS Percent input.
- **Fix:**
  - Use the DS Input Group Percent as the Supply/Charity copies do (the number LTR-isolated inside an RTL field, aligned to the start, % directly after it).
  - Check against 25:11532 and the EN 28:25993.
  - Also: `replace(/[^\d.]/g, '')` accepts "1.2.3". Keep a single dot.

### S4. SMS counter copy and limit differ from Figma
- **Where:** `growth/rules.js:109-120` and `template-editor.jsx:107-115`. Screenshot `ds-growth-template-ar-1440.png`.
- **What is wrong:**
  - Figma C 1008:1910 / 1015:13183 draws «112 حرف من 160 · رسالة نصية وحدة» / "112 of 160 characters · one SMS". Spec §5a says "SMS 160-char counter".
  - The code counts UCS-2 for Arabic (70 / 67 per part) and shows «102 حرف من 134 · رسالتين نصية».
  - The code is technically right for Arabic SMS, but it isn't what Figma or the brief draws.
- **Fix:** Don't decide in code. List it in the Wave 0 report as a question for the user. Until then, either show Figma's 160 rule, or keep UCS-2 and say so explicitly.
- **Separate copy nit:** «رسالتين نصية» isn't grammatical. Use «رسالتين نصيّتين».

### S5. The header search shows at 768, but Figma has none
- **Where:** `src/components/nabdi/dashboard-header.jsx:152` (search Icon Button `lg:hidden`). Screenshot `ds-shell-states-*-768.png` against A 3:2951 (my capture: breadcrumb, language, bell and avatar only).
- **Fix:** Hide the search icon between `md` and `lg` (Figma 768 draws none). Or keep it and list it as a filled gap in the report.

### S6. Supplier-request action order and label in EN
- **Where:** `ds-showcase/h-admin-flow.jsx:103-113` against B 1036:14126 (EN twin of 1028:3494).
- **What is wrong:**
  - Figma EN, left → right: "Return for changes" · "Reject" · "Approve supplier".
  - Code EN: "Reject" · "Return for changes" · "Approve". The order is mirrored from AR, and the label is missing "supplier".
  - AR (1028:3494) is correct.
- **Fix:** Give the EN order explicitly in the showcase, and in Wave 6 when the page is built. Use the label "Approve supplier".

### S7. `design-sync.json` has empty `local` and `frames`
- **Where:** `design-sync.json`: `"local": []`, `"frames": {}`.
- **What is wrong:** Spec §5a "Wave 0 output" and §8 say it must map each Figma set → code file. The portal-local sets and the ~20 compositions are the Wave 0 output, and none are mapped:
  - shell: Sidebar 2:3677, Rail 2:3678, Header 2:4015, and the B/C copies 1002:3680/3681/4018;
  - the WAVE0_MAP §25 gaps.
- **Fix:** Fill `local` with { figma ids, file key, code file } per composition. Also add the shell frame → route rows (3:54, 3:2251, 3:2951, 3:3225, 3:3757 + EN twins).

### S8. No unit tests for the Wave 0 rule helpers
- **Where:** `tests/unit/` covers money, settlement totals, the Taiba statement, dates, the store, pdf and id-fallback. Nothing covers:
  - `refundLevel` (`flow/refund-ladder.jsx`);
  - `slaStatus` (`ops/sla-badge.jsx`);
  - `smsLength`, `campaignCost`, `checkBannerImage`, `canTurnOff` and `moveItem` (`growth/rules.js`);
  - `lockedTextChannel` and `maskMobile` (`ops/channels.js`).
- **Why it matters:** Spec §3 lists the refund ladder, campaign cost and the SLA clock for Vitest.
- **What I verified ad hoc:**
  - `refundLevel`: 50000 → 1, 50001 → 2, 180000 → 2, 200001 → 3.
  - `campaignCost`: {27940, 3540} → 168020 halalas = 1,680.20.
  - `slaStatus`: −40 → over 40 min; 300 → warning 5 h; 540 → ok 9 h.
  - Hijri: 17 Dec 2026 = 8 Rajab 1448; 9 Jan 2027 = 1 Shaaban 1448; 24 Dec = 15 Rajab; 13–19 Dec = 4–10 Rajab; 20 Dec = 11 Rajab.
- **Fix:** Add those as tests now. Wave 1 moves the helpers into `src/lib/domain/*`.

### S9. Duplicate "never app-only" rule implementations
- **Where:** `growth/rules.js:153` `canTurnOff()` and `ops/channels.js` `lockedTextChannel()` / `hasTextChannel()`.
- **What is wrong:** These are two implementations of the same rule (§6g). The template editor uses one; the matrix and the send block use the other.
- **Fix:** Keep one (channels.js) and import it in the template editor.

### S10. Resolving a ticket lets the admin untick WhatsApp or the app
- **Where:** `ops/send-to-user.jsx` `ChannelChoices`: it only locks the last SMS/WhatsApp.
- **What is wrong:** Spec §6e says "Resolve always messages the user by SMS + WhatsApp + app (email optional)". In the Resolve dialog (B 1009:6760), WhatsApp and the app can be unticked.
- **Fix:** Add a `required` prop (e.g. `required={['sms','whatsapp','app']}` for Resolve). Render required channels as checked plus locked, with the reason (wrapper tooltip, see B1).

### S11. Some disabled controls give no reason
- **Where:**
  - `ops/ticket-thread.jsx:124,135`: «ملاحظة داخلية» / «أرسل الرد» are disabled until there is text, and «أرسل الرد» is also disabled when SMS and WhatsApp are both off.
  - `send-to-user.jsx:160` `!canSend`.
- **What is wrong:**
  - Figma B 1007:3656 and 1007:4890 draw the composer buttons enabled.
  - "Send disabled because no text channel" says nothing to the user. That is the same rule as §6b, where a disabled action needs a tooltip.
- **Fix:** Keep the buttons enabled and validate on click (the Figma look). Or, when the reason is the channel rule, use `FlowAction` with `disabledReason={t('send.keepOne')}`.

### S12. Settings is not "always on" for every role, but the user menu always links to it
- **Where:** `nav-config.js:59` has `ALWAYS_ON = ['dashboard']`. `user-menu.jsx:198` targets `/settings` and `/settings/team/[id]` (My profile).
- **What is wrong:**
  - WAVE0_MAP §7 says "dashboard and settings are always on".
  - The showcase Support view hides Settings, yet «الإعدادات» and «ملفي الشخصي» in the user menu still lead there. A role that can't open Settings gets a dead end (§7.13 modularity).
- **Fix:** Pick one rule before Wave 1:
  - either `/settings/team/[self]` stays open to every role (profile only), and the «الإعدادات» menu item hides when the role lacks the `team` area;
  - or ALWAYS_ON includes settings with a section-level gate.

### S13. The `/ds` page overflows sideways at 768
- **Where:** Playwright at a 768 viewport: `scrollWidth` 773 (AR) / 844 (EN). Screenshots `ds-shell-states-ar-768.png` and `ds-page-top-ar-768.png` show section titles and captions cut at the edge («Shell states (live», «Page top · … · GreetingRow»).
- **Why it matters:** Wave 0 "Done when" is "`/ar/ds` and `/en/ds` match the Figma sets at 768".
- **Fix:** Find the overflowing element. Likely the `w-[768px] max-w-full` tablet frame plus its padding in `e-portal-shell.jsx:107`, or a header row with `flex-wrap` missing on the code path. Add `min-w-0` / `overflow-x-auto` on the demo frames. Add a Playwright check that `scrollWidth === innerWidth` at 768.

### S14. Charity leftovers in shared code
- **`src/components/portal/compositions/money/*`** (`conversation-thread`, `pay-row`, `stage-card`, `timeline`, `index.js`):
  - Nothing imports it (grep: no importer outside the folder).
  - `conversation-thread.jsx:9-19` still models `side: 'charity'`.
  - Fix: delete the folder. `flow/` and `ops/` replace it.
- **Comments that point at Charity frames and copy:**
  - `portal-header.jsx:3-5` (ids 4:3906/4:3829 and «دوّر على حالة أو مستفيد», "finds cases, beneficiaries, team, bills");
  - `portal-rail.jsx:22` («حالاتي · 3 نشطة»);
  - `app-shell.jsx:3` (Charity shell ids 8:54…);
  - `page-crumbs.jsx:45,62` (offers / case);
  - `page-top.jsx:173`;
  - `money.js:65`.
  - Fix: update them to the admin ids (A 2:4015, 2:3678, 3:54 …) so later waves don't copy the wrong references.
- **Copied showcase sections A–D and G** carry provider-side copy, e.g. b-feedback.jsx:377 «متى توصلني فلوس الحجوزات؟» and c-overlays-shell.jsx:121 «افتح حالة للمريض». That copy is acceptable for generic DS demos, but it is not admin copy. Either mark those sections "DS reference (copied)" or trim them.

---

## Nit

- **N1.** The ticket header card in the showcase lacks the icon tile (`message-question` tile at the start in B 1007:3656 / 1007:4890). File: `ds-showcase/i-admin-ops.jsx` (ticket head demo).
- **N2.** The send block shows masked contacts under each channel. Figma A 39:12530 / B 1009:6760 draws none. The spec asks for masking, so this is a filled gap: list it in the report. Inside the 512 dialog the masked phone wraps onto two lines («+966 55 ••• / 0417», my capture `send-dlg0-ar.png`). Add `whitespace-nowrap` to the detail line, or keep the 4-up grid only when it fits.
- **N3.** The Textarea resize grip shows in every textarea (template, composer, sensitive change). Figma draws none. Consider `resize-none` (or `resize-y` only) in the DS Textarea.
- **N4.** `slaStatus` rounds days down: 47 h 59 min left reads «باقي يوم». It's fine for the drawn samples. Consider `n = Math.round` for days, or switch to hours under 48 h.
- **N5.** In the showcase "Support role" sidebar demo (`e-portal-shell.jsx:117`), the user card still says «ريم الحربي · مشرفة عامة». Show the seeded support admin (Sara Al-Anazi · الدعم) to match §6i.
- **N6.** «حلّ التذكرة» / «راسل المستخدم» demo triggers (`i-admin-ops.jsx`, ops-send) sit with the Outline on the right. They are just triggers, but they read as a button group. Wrap them in `ActionGroup` for the right order.
- **N7.** The compact (768) filter bar shows the ⌘K Kbd in the search. Figma A 17:6346 draws none at 768.
- **N8.** Fixed sizes as arbitrary values: `w-[222px]`, `w-[78px]`, `max-w-[468px]`, `size-[150px]`, `h-[218px]`, `min-h-[78px]`, `max-w-[310px]`, and `max-w-[1280px]` on `/ds`. These are Figma dimensions with no token, so they're acceptable, but keep them in one constants file per composition.
- **N9.** `ReorderList`: tabbing away while an item is grabbed leaves `grab` set. Clear it on blur. Keyboard pick-up, arrows, Escape revert and drop all work: verified with Playwright in EN.
- **N10.** `SendToUserDialog` builds `picked` once from `channels` (useState initializer). If `contacts` changes while it's mounted (another user), the selection goes stale. Reset it when `contacts` changes.
- **N11.** `portal.json` (ar/en) is `{}`. Remove it, or keep it and say why.
- **N12.** Sensitive-change dates: the old build shows «01/07/1448 هـ» and «01/08/1448 هـ». Figma A 25:11532 and C 1005:1856 draw «1 شعبان 1448» / «1 رجب 1448». This is being fixed in the working tree (`display="month"`, uncommitted). Re-screenshot after the next build.

## Checked and fine
- **Shell nav:** groups, labels, icons, counts (Soft / Solid when active), EN "Finance" with the crumb "Finance & settlements", identity tile. The user menu items and order match 3:3757 (name · role in both languages; Log out destructive).
- **Request stepper:** looks right (current = solid primary + white number). AR 768 keeps all labels and EN 768 shows only the current label, as Figma does; the brief says otherwise (listed below).
- **Document rows and viewer:** match 19:12730 and 24:11925.
- **Settlement run:** header, steps and Wafeq six lines match 1019:2721. The entry balances: 1,642,380 = 1,411,102.57 + 151,860 + 22,779 + 47,218.43 + 9,420.
- **Money tests:** pass. VAT 6,158.925 → 6,158.93; net 1,411,102.57; transfer 1,378,462.57; Taiba 181,951.25.
- **Refund ladder and support view:** copy and order match 1008:4583.
- **Sensitive-change confirm:** matches 25:11656, plus the audit link (spec).
- **Dialog footers:** primary rightmost in AR via `primaryRightmost` (DialogFooter / AlertDialogFooter).
- **Change-history table:** matches 21:8642.
- **Escalation copy:** matches 1007:4890.
- **Noof conversation:** sides, the staff bubble in primary, and the composer match 1022:2271.
- **Roles matrix values:** all 96 cells match 46:5114.
- **Notification matrix data:** matches 1007:55. The data is right; only the rendering is wrong (B1).
- **Charts:** current period in chart-2, never gold, bars read from the start side.
- **Gold:** used only on the banner offer badge.
- **Code rules:**
  - no hex colours;
  - no physical `ml/mr/pl/pr/left/right/text-left/right` classes;
  - no native date/select/number inputs;
  - no ghost text buttons;
  - no formal «تم»;
  - AR/EN message keys match in every namespace;
  - ESLint is clean on the reviewed folders;
  - no buttons without a name;
  - no targets under 44 px below md except the campaign "go to step" demo chips (34×44) and the rail avatar in the showcase (32×32).

---

## Figma vs spec differences I noticed (to report, not decide)
1. **Request stepper at 768:** the brief says only the current label shows, AR and EN. Figma AR 19:13372 shows all five labels; EN 28:14858 shows only the current one. The code follows Figma.
2. **SMS counter:** Figma «112 حرف من 160 · رسالة نصية وحدة» for Arabic text. In practice Arabic SMS is 70 per message (67 per part). The code shows the real count (S4).
3. **Campaign cost:** Figma C 1009:2976 shows «الإجمالي 1,680 ر.س». The math in the same frame (27,940 × 0.05 + 3,540 × 0.08) gives 1,680.20, and the code shows 1,680.20.
4. **Escalation owner:**
   - The brief (§6e) says the support lead Nawal Al-Harbi becomes the owner.
   - Figma B 1007:4890 escalates to «عبدالله القحطاني · قائد العمليات», tells «فهد الشمري», and shows a 24 h SLA. The brief's default is 48 h.
5. **Change history (A 21:8642):** lists «فهد القحطاني · مدير المالية». That person and role label are not among the brief's seeded admins (finance manager = Hind Al-Salem «المدير المالي»; Fahad is Al-Shammari, operations).
6. **Gregorian dates in Arabic:** the brief (§6a/§5b) asks for Latin-only «17 Dec 2026». Figma writes Arabic month names («9 يناير 2027 · على المدفوعات الجديدة بس», «من 13 لين 19 ديسمبر 2026», Dashboard «17 ديسمبر 2026»). The code follows Figma (`formatGregorian` ar → «17 ديسمبر 2026»).
7. **Confirm Alert Dialogs:** the A and B ones (25:11656, 1022:7100) have no «شوف سجل التدقيق» link; file C has it. The brief requires it, and the code always shows it.
8. **Rail:** the brief says "dot badges"; Figma's rail draws none. The code puts the count in the tooltip and aria-label.
9. **Roles head row:** Figma uses short labels («مدقق», "Finance mgr"). The brief's role names are «مدقق / مطّلع», "Finance manager".
10. **Notification matrix supplier row:** Figma writes «المزوّد» (as in Supply), not «المورّد». Kept word for word.
11. **Supplier request buttons:** the AR order is not the mirror of the EN order in Figma (AR left → right: Reject · Return · Approve; EN: Return · Reject · Approve).
12. **Point value** (brief §10 Q1): still open (5 halalas vs 1 SAR). Not touched in Wave 0, but it must be answered before Wave 3.

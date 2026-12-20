# Wave 7 review: Banners & offers + Notifications

Read-only review of `6c981e5` (plumbing) and `ec8332c` (build). Sources: Figma C `afc9UXD5DRL9n7NsIVm1cP`, pages `1002:2` and `1002:3`. I took screenshots of these frames: Banners All AR `1003:55`, Image too big AR `1005:2708`, Wizard step 4 AR `1009:2976` and Send log 768 AR `1010:3113`. For node-by-node copy I used WAVE7_MAP §1–§12. I also checked brief §6–§7 and WAVE7_MAP §17. The §17 lead decisions are not reported as defects.

How it was checked:
- I read every Wave 7 domain file (`banners.js`, `notifications.js`, `notifications-campaigns.js`, the `roles.js` diff), every banner / notification / campaign component and the message files.
- The unit tests pass: `banners`, `notifications`, `notifications-actions`, `campaigns`, `growth-seed`, 5 files, 86 tests.
- I viewed the stored screenshots in `screenshots/banners*` and `screenshots/notifications*`.
- A throwaway Playwright pass against `:3601` covered these, in AR and EN at 1440:
  - wizard steps 2–4 and the Schedule dialog;
  - the CP-0088 page;
  - the Matrix Save dialog (reminder Email off);
  - MS-7731902 and «أرسل بقناة ثانية» → send;
  - the banner form with a 640 KB app image and with a `.gif`;
  - the BN-0214 menu → Pause dialog;
  - `?as=auditor|support|finance|marketing` on every Wave 7 route.

  Its output went outside the repo, and the script was deleted. The working tree is clean.

Verified as right (no finding):
- **Banners:** tabs, sort orders, counts and plurals; «نشط · n» ranks after pause, resume, end and reorder (paused banners keep their slot, `compactOrder`).
- **Banner form:** the publish sentence in both languages («يظهر في التطبيق والموقع للرياض من 1 لين 15 رجب، ويصير رابع…»); image size and type errors with Publish disabled.
- **Matrix:** the diff sentence («شلت الإيميل من «تذكير قبل الموعد». … من اليوم 8 رجب 1448»); the AU-20896 rule (`isDrawnMatrixChange`); the patient lock.
- **Templates and SMS:** variable counts 4 / 5 / 4 / 3 / 4 (+ TP-040 2) computed from the body. SMS counters on the text as sent: AR «102 حرف من 134 · رسالتين نصيّتين», EN «116 of 160 · one SMS».
- **Send log and messages:** order 902 · 888 · 840 · 895 · 891; count «5 رسائل من 284,310»; export columns (id · message name · channel · status · time · masked contact; no recipient name, no text); «أعد الإرسال» on 131026 → MS-7731955 by SMS.
- **Campaigns:**
  - Reach for the drawn combo: 31,480 / 27,940 / 3,540 / 2,215; unticking skip-recent gives 33,695.
  - Cost 1,680.20 in the review, the Schedule dialog and the campaign page.
  - CP-0091 is created on schedule, the draft CP-0090 resumes, and Cancel → `cancelled` + audit.
- **Roles:** support and finance are bounced from both modules. The auditor sees every action disabled with a tooltip.

**Counts: 3 must-fix · 8 should-fix · 9 nits.**

---

## Must fix

### M1. Campaign page: AR puts «رجوع» rightmost and the Destructive «ألغِ الحملة» leftmost
- **Where:** `src/components/modules/notifications/campaigns/view-page.jsx:71-75`. Here `secondary` = «رجوع» and `after` = the Destructive cancel. `PageActions` renders AR as `[primary, secondary, after]` (right → left), so the cancel ends up leftmost.
- **Evidence:**
  - The live CP-0088 AR 1440 page draws «رجوع» at the right edge and the red «ألغِ الحملة» left of it. EN is right (Back · Cancel campaign).
  - House rule: Arabic primary rightmost. Figma's own Cancel dialog `1010:4708` puts the Destructive action rightmost.
- **Fix:** pass the cancel as `primary: { …, variant: 'destructive' }`, since `ActionButton` honours `action.variant`, and keep «رجوع» as `secondary`. Drop `size: 'sm'` so it matches the 36 px row. Add an AR order assertion to `campaigns.spec.js`.

### M2. «انرسل للمراجعة» date is scrambled in Arabic
- **Where:** `src/components/modules/notifications/templates/template-page.jsx:298`. It wraps `formatHijri(…)` («7 رجب 1448») in `<Ltr>`, so the Arabic month is laid out in an LTR isolate.
- **Evidence:**
  - The stored `notifications_templates_TP-021-ar-1440.png` (and the auditor shot) read «7 1448 رجب» instead of Figma `1008:1910` «‏7 رجب 1448».
  - House rule: only ids and amounts go LTR.
- **Fix:** render the date plain (or `<bdi>` without `dir="ltr"`).

### M3. A banner whose end date has passed can be published, and lands «نشط» in Ended
- **Where:** `src/lib/domain/banners.js:231`. `bannerFormErrors` only checks `end < start`. `applySaveBanner` → `publishStatus` makes any start ≤ today `active`.
- **Evidence:** Duplicate BN-0198 (ended 29 Jumada II) → BN-0218 draft with the same dates. «احفظ وانشر» passes validation. The record becomes `status: 'active'`, but `endPassed` sends it to the Ended tab with a Success «نشط» badge and no Home slot. The toast still says «نشرنا البانر · يظهر خلال دقائق». The copy toast tells the user to change the dates, but nothing enforces it.
- **Fix:**
  - For `mode !== 'draft'`, add `if (form.end && form.end < DEMO_TODAY) out.dates = true`, with copy «تاريخ النهاية راح، غيّره قبل النشر» / "The end date has passed. Change it before publishing" (new copy, report).
  - Add a unit test (duplicate an ended banner, then publish → false).

---

## Should fix

### S1. «أرسل بقناة ثانية»: MS-7731955 goes to the app row, and the toast leads with the app
- **Where:**
  - `src/lib/domain/notifications.js:534` orders the channels by `NOTIFY_CHANNELS` (app first).
  - The dialog's default selection (`defaultUserChannels`) is SMS + app.
- **Evidence:**
  - Live run: toast «انرسلت بالتطبيق والنصية · ‏MS-7731955 · خالد المطيري» / "Sent in the app and by SMS". MS-7731955 is the app message.
  - Figma toast `1010:4882` reads «انرسلت بالنصية · ‏MS-7731955 · خالد المطيري». Per §17.11, the drawn id belongs to the text channel.
- **Fix:** order resend channels text-first (`['sms', 'whatsapp', 'email', 'app']`) for the ids and for `channelsBy`. The first id (MS-7731955) is then the SMS, and the toast reads «انرسلت بالنصية والتطبيق».

### S2. A test send uses up the drawn resend id MS-7731955
- **Where:** `src/lib/domain/notifications.js:483`. `applyTestSend` calls `nextMessageId` (`:224`), which hands out `RESEND_DRAWN_ID` first.
- **Evidence:** Send a test from TP-021, then resend MS-7731902. The resend toast shows MS-7731956, not Figma's MS-7731955 (`1010:4882`, §12.6 "demo resend id MS-7731955").
- **Fix:** give test sends `nextId('MS', all)` with the drawn id reserved (start after 7731955), or keep `RESEND_DRAWN_ID` for `applyResend` only.

### S3. Read-only template editor: the Channels checkboxes look enabled
- **Where:** `src/components/modules/notifications/templates/template-page.jsx:201`. `TemplateChannelsCard` gets no read-only flag. `set()` silently drops the change.
- **Evidence:**
  - `?as=auditor` on TP-021: every other field is disabled, but the 4 channel Choice Rows stay enabled and clicking does nothing.
  - Rule: role-only controls are visible but disabled.
- **Fix:** add a `disabled` prop to `TemplateChannelsCard` (composition, lead-owned) that disables each `ChoiceRow`, and pass `disabled={readOnly}`.

### S4. Send log 768 cards are two columns; Figma draws one
- **Where:** `src/components/modules/notifications/log/log-tab.jsx:194` (`sm:grid-cols-2`).
- **Evidence:**
  - Figma `1010:3113` / `1015:16065`: one column of 656 px cards (the Banners 768 cards are one column too).
  - The stored `notifications__tab_log-ar-768.png` shows 2 columns, with MS-7731902's meta wrapping.
- **Fix:** `flex flex-col gap-4 lg:hidden` (as `BannerCards`).

### S5. The matrix gives no sign that a pending template's WhatsApp goes by SMS (§15 gap not built)
- **Where:** `records/notification-matrix.jsx` (composition) and `tabs/matrix-tab.jsx`. `fallsBackToSms` (`notifications.js:130`) is exported but never used.
- **Evidence:** WAVE7_MAP §15: "matrix row's WhatsApp messages fall back to SMS meanwhile (show a Warning caption on that matrix row «بالنصية لين يعتمد واتساب القالب»)". TP-021 is pending in the seed, and editing TP-012 / TP-014 makes them pending, but the matrix rows show nothing.
- **Fix:** pass a per-row `note` (Warning caption) for rows whose template `fallsBackToSms`. Copy «بالنصية لين يعتمد واتساب القالب» / "By SMS until WhatsApp approves the template".

### S6. Turning WhatsApp on in the matrix leaves the template «ما يحتاج»
- **Where:** `src/lib/domain/notifications.js:319-324`. `applyMatrixSave` copies the new ticks into `tpl.channels` but never touches `tpl.whatsapp`.
- **Evidence:** Tick WhatsApp on «الطلب في الطريق» → Save. TP-030 still reads Secondary «ما يحتاج», and its WhatsApp status card says not needed, while its channels include WhatsApp. `applyTemplateSave` (`:417-418`) would set `pending` for the same change. This breaks brief §6f: WhatsApp needs an approved template and falls back to SMS until then.
- **Fix:** in `applyMatrixSave`, when WhatsApp is added to a template whose status is `notNeeded`, set `{ status: 'pending', submitted: DEMO_TODAY }`. When WhatsApp is removed, set `notNeeded`. Add a unit test.

### S7. A campaign draft forgets the chosen send day and time
- **Where:** `src/lib/domain/notifications-campaigns.js:367` saves `sendAt: null`. `campaignForm` then falls back to the blank Sun 11 Rajab 10:00.
- **Evidence:** In the wizard, pick 14 Rajab 8:00 pm on step 3 → «احفظ كمسودة». On resume, step 3 shows Sun 11 Rajab 10:00 am.
- **Fix:** store `sendAt: sendAtOf(form)` on drafts (or `draftSendDay` / `draftTime`). The draft row and the stats already ignore drafts.

### S8. Duplicating BN-0214 copies the gold «خصم 25%» badge onto the draft
- **Where:** `src/lib/domain/banners.js:404` deep-copies the source, including `offerBadge`.
- **Evidence:**
  - Rule: gold `offer` ONLY on the BN-0214 badge (§12.2 "Nothing else gets the badge").
  - After «انسخه» on BN-0214, BN-0218 shows the gold badge in the Active reorder thumb (once published) and in the form preview.
- **Fix:** `delete copy.offerBadge` (or keep it only while `copy.id === 'BN-0214'`), and add a unit test.

---

## Nits

1. **Template editor and Test send use `ui/select` instead of `ResponsiveSelect`.** See `templates/template-page.jsx:167`, `:183` and `templates/test-dialog.jsx:59`. The banner form uses `ResponsiveSelect` (a Bottom Sheet below md), so the forms are inconsistent. Swap to `ResponsiveSelect` for form fields; the filters can stay `Select`.
2. **The Test send contact is aligned against the Arabic field.** `test-dialog.jsx:80` uses `dir="ltr" className="text-start"`, which puts «+966 50 ••• 0412» flush left in the AR dialog. Use `text-end` in AR (or `dir="ltr"` with `text-right`), as other masked numbers on RTL fields do.
3. **The empty image row tile is green (Success).** `banner-form-page.jsx:441` uses `tone="success"` even with no file picked (the `/banners/new` screenshot shows two green tiles before any upload). Use a neutral tone for `empty` and keep Success for a valid file (Figma `1005:2708` greens the valid `dental-web.jpg` row only).
4. **Three different role tooltips in one area:**
   - Banners: «التسويق والمشرف العام بس» (`banners.deny.role`).
   - Notifications: the same text, but «المدقق يشوف بس» for the auditor.
   - Campaigns: `pages.deny.campaign.*` («التسويق والمشرف العام بس يسوّون حملات»).

   Pick one pattern (the `pages.deny.*` per-action copy already exists for every Wave 7 action).
5. **The drawn AU-20896 time and author repeat.** `notifications.js:329`: a second save of the drawn change gets a new id (because `addAudit` dedupes) but still carries 5 Rajab 3:05 pm and Lama. Apply `at` / `by` only when the drawn id is actually free.
6. **«حملات هالشهر» counts demo campaigns from any month.** `notifications-campaigns.js:104` counts every demo campaign, although the doc says "with a send time in Rajab 1448". A campaign scheduled into Sha'ban still adds 1. Filter on `toHijri(sendAt).month === 7`.
7. **A failed cancel says nothing.** `campaigns/dialogs.jsx:181` and `:206`: if `cancelCampaign` / `deleteCampaignDraft` returns false, nothing shows. Add `notify.error(…)` as the other flows do.
8. **«شوف سجل التدقيق» throws away unsaved ticks.** `matrix-tab.jsx:185-187` navigates away from the unsaved dirty matrix, losing the ticks without a word. Open it in a new tab, or keep the edits in session state.
9. **The consent checkbox differs from map §14.8.** The map proposed checked + disabled + tooltip; the build uses a live Checkbox that blocks Next / Schedule with an error (`wizard.jsx:292-299`). Both keep the audience consent-only. Report it to the user as the chosen behaviour, or switch it to match the map.

---

## Figma differences that are fine

- **Computed values instead of drawn ones (§17.1):**
  - Banner Home spot «رابع» (Figma «ثاني»).
  - Matrix «من اليوم 8 رجب 1448» (Figma 9).
  - Cost «1,680.20 ر.س» (Figma 1,680).
  - SMS counter «102 حرف من 134 · رسالتين نصيّتين» (Figma «112 من 160 · رسالة وحدة»).
  - Templates tab has 6 rows (+ TP-040).
- The Test send number is Reem's stored «0412», not «1180» (§12.7). The failed reminder drops «بكرة» (§14.11). The EN editor's Arabic card holds the Arabic body (§14.9).
- `/banners/new` opens empty with the Figma copy as placeholders, 8–22 Rajab, App · Home (§17.3). Its City / Audience order matches Figma `1005:2708` (Audience rightmost; the map's "reading order" line has it the other way).
- Matrix actions follow Figma (Primary «حملة جديدة» + Outline «احفظ التغييرات», disabled until dirty), and the reminder is seeded with Email on (§17.2).
- The TP-021 Test send has WhatsApp disabled «واتساب ما اعتمد القالب للحين» (Figma preselects WhatsApp; §15).
- **Additions beyond the drawn flows:**
  - The wizard adds «احفظ كمسودة» (and «احذف المسودة» on a resumed draft) next to Figma's two buttons.
  - Steps 2–3 are built from the review labels (§15).
- 768: stats and the Filter Bar stay on Banners / Send log, and every row shows (§17.13). Crumbs keep the shell's «الرئيسية › …» trail instead of Figma's two-level «البانرات والعروض › الكل», the same as every earlier wave.
- Pause is a Default button and End is Destructive (§14.22). There is no audit for banner actions except Export (§17.4).
- Export toasts (not drawn) reuse «جهّزنا الملف · <file>» and write an audit entry, like Waves 5–6.

## Outcome (lead)

All 3 Must and 8 Should fixed; nits 2, 3, 5–8 fixed, 1 partly (Test send dialog keeps `ui/select` — it is already a bottom sheet below md), 4 skipped (unifying the three role-tooltip texts is a copy decision across modules — kept for the user), 9 kept as built (consent is a live Checkbox that blocks Next / Schedule — brief: consent-only).

- **M1** «ألغِ الحملة» is the Destructive page primary (AR rightmost, EN last). **M2** Hijri review date no longer in an LTR isolate («7 رجب 1448»). **M3** a past end date blocks publish / schedule / save («تاريخ النهاية راح، غيّره قبل النشر»); duplicating an ended banner opens a draft dated today → +14.
- **S1** resends ordered SMS → WhatsApp → Email → app; MS-7731955 = SMS; toast «انرسلت بالنصية». **S2** test sends never take MS-7731955. **S3** auditor channel boxes disabled. **S4** send log one column at 768. **S5** matrix caption «بالنصية لين يعتمد واتساب القالب». **S6** adding WhatsApp in the matrix sends the template to review (pending). **S7** drafts keep the send time. **S8** (lead) a duplicate does not copy the gold «خصم 25%» badge — gold stays on BN-0214 only.
- Shared, additive: `page-top.jsx` compact primary honours `variant`; `TemplateChannelsCard` `disabled`; `NotificationMatrix` per-row `note`.

Checks: eslint clean · vitest 490 passed · build:pages OK · Playwright 497 passed / 19 skipped / 0 failed · re-shot CP-0088, TP-021, matrix, send log 768 (checked CP-0088 AR 1440).

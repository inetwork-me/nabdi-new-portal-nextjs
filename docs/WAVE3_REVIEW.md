# Wave 3 review: Users + Charities

Fresh read-only review of commits a69a5c0, 820c3ed and 18f1d24 (`git diff 8b08f1a..HEAD`). I changed no source, test or message file. Sources: Figma file A `00DD9W3Jfe3TQPJLWTzfwU`, page 2:4 (screenshots of 34:9391 and 36:11288 taken), `docs/WAVE3_MAP.md`, brief §5b/§5c/§6/§7/§8, and the built screenshots in `screenshots/`.

Commands run:
- `npx vitest run`: 15 files, 179 tests, all pass.
- `npx eslint .`: clean.

I did not run the build or Playwright.

Totals: **Must fix 1 · Should fix 6 · Nice to have 9.**

---

## Must fix

### M1. Block dialog ticks Email for a user with no email (never-app-only rule §6g)
- **Where:** `src/components/modules/users/shared/dialogs.jsx:119` builds the Block channels with `reason: null` for every channel. `BLOCK_DEFAULT_CHANNELS` (`src/lib/domain/users.js:194`) always ticks SMS + Email.
- **What is wrong:** the generated profiles give no email to every user whose id number is divisible by 5 (`src/data/seed/user-profiles.js:98`, `n % 5 === 0 ? null`). That includes **Khalid U-17320**, the drawn Block template (A 39:12238, Email ✓).
  - So the drawn flow "notifies" Khalid by an email he does not have.
  - The 8.1 toast and the audit timeline then claim it was sent.
  - The same applies to the fixed «نبلغه برسالة نصية وبالبريد» Unblock copy for any user without an email.
- **Rule:** brief §6g: "a channel with no matching contact is disabled with its reason, never hidden". Message user already does this through `useUserChannels`; Block does not.
- **Fix:**
  1. Build the Block rows from the user's contacts, as `MessageUserDialog` does: `useUserChannels(contactsOf(user))`, filtered to SMS / Email / WhatsApp. Pass `disabledReason` and default-tick only the available channels.
  2. Give Khalid an email in `user-profiles.js`, so the drawn template (Email ✓) still renders as drawn.
  3. Make Unblock's channels follow the available contacts, or keep the fixed copy only when both exist.

---

## Should fix

### S1. Noura's «الحجوزات والطلبات» tab and stats don't match Figma 31:7099 / 31:6079
- **Where:** `src/lib/domain/users.js:118` (`ORDERS_SHOWN = Infinity`) and `src/data/seed/bookings.js:17` (BK-48211), `:31` (OR-11820), `:26` (HC-3307). Built: `screenshots/users_U-20417__tab_orders-ar-1440.png`.
- **What is wrong:** Figma draws 5 rows. The page shows 6 rows with other values:

| Row | Figma | Built |
|---|---|---|
| BK-48211 | «كشف طب أسرة» · 250 ر.س · 8 رجب | «كشف أسنان» · 350 ر.س · 10 رجب |
| OR-11820 | «4 أصناف» · 186 ر.س · «وصل ناقص» | «صنفين» · 118 ر.س · «وصل» |
| HC-3307 | «تمريض» · «مركز رعاية الأولى» · 450 ر.س | «فحص منزلي» · «مستشفى طيبة · الرعاية المنزلية» · 4,500 ر.س |
| OR-11846 | not drawn | extra row |

  - The Pharmacy stat caption also reads «آخرها 6 رجب», where Figma has «آخرها 5 رجب».
  - The Points ledger («BK-48211 · 5% من المبلغ +125») no longer fits the 350 ر.س booking.
  - WAVE3_MAP §12 #9–#11 left this to the lead. The seed was kept and Figma lost on a drawn frame, but this is not recorded as a decision anywhere: not in a commit message and not in a doc.
- **Rule:** Figma wins on screen (brief §2, §7.4).
- **Fix:** decide explicitly and record it.
  - Either keep the seed (RF-0912 / OR-11846 are needed by Waves 4–5). Then list the 4 differences in the wave report for the design chat to patch Figma.
  - Or render the 5 drawn rows for Noura from a profile slice.
  - Either way, align the ledger copy.

### S2. Approve alert is 400 wide, Figma draws 440
- **Where:** `src/components/modules/charities/request/request-dialogs.jsx:55`: `<AlertDialogContent>` has no `size`, so it falls back to `sm` = 400 (`src/components/ui/dialog.jsx:41`).
- **Figma:** Approve charity 40:12622 is an AlertDialog 440 (WAVE3_MAP §9.2).
- **Fix:** add `size="confirm"`, as the Unblock, Points and Settings confirms already do.

### S3. Edit-settings confirm shows a «شوف سجل التدقيق» link that Figma doesn't draw
- **Where:** `src/components/modules/charities/profile/commission-tab.jsx:296-298`.
- **What is wrong:**
  - Figma 40:12952 has no audit link (WAVE3_MAP §9.5, conflict §12 #3: Figma wins). The Users points confirm in this same wave correctly omits it.
  - The link also navigates away from an open confirm before anything is saved.
  - The header comment on line 11 still documents the link.
- **Fix:** remove the link, as in `AdjustPointsDialog`.

### S4. Commission value stored two ways (`0.1` vs `true`) → «100%» on the request page
- **Where:**
  - `src/lib/domain/charity-requests.js:115` stores `commission: 0.1` on approve.
  - `src/lib/domain/charities.js:257` stores `commission: true` when an Edit settings change applies today.
  - `src/components/modules/charities/request/request-cards.jsx:21` (`pctText`) multiplies the stored value by 100.
- **Repro:**
  1. Approve Balsam.
  2. On its profile, Commission & hold, turn the charity commission on from today and confirm.
  3. Open `/charities/requests/CHR-0031`. The read-only settings card reads «على الجمعية · 100%».
- **Fix:** store one shape. Either always a rate (`CHARITY_COMMISSION_RATE`) or `null`, or a boolean plus a separate `rate`. `settingsAt` and `requestSettings` already only test truthiness.

### S5. Message-a-group date field shows dd/mm/yyyy; Figma writes «10 رجب 1448»
- **Where:** `src/components/modules/users/shared/dialogs.jsx:320`. `DateField` uses the default `display="short"`.
- **Figma:** 39:12815 draws «10 رجب 1448 · 7:00 م» (WAVE3_MAP §7.4). The Charities Edit settings field in this same wave uses `display="month"` («1 شعبان 1448»), as the Main Portal frames draw it (`src/components/nabdi/date-field.jsx:50`).
- **Fix:** pass `display="month"`.

### S6. Group message and Block send copy that isn't checked against the ticked channels (unsure)
- **Where:**
  - `src/lib/domain/users.js:255`: the Block audit timeline «انرسل له …» uses the ticked channels. That is correct, but with M1 those channels can include an unavailable one.
  - `applyGroupMessage` (`users.js:421`) has no channel or contact model. That is fine for a group, but the reach Info alert ignores the channels.
- **Rule:** brief §6g. The design log only asks for "reach".
- **Fix:** after M1, nothing more for Block. For Group, optionally scale the reach by channel (the WAVE3_MAP §13 gap). Marked **unsure**: this may be acceptable as drawn.

---

## Nice to have

1. **Approved list Show more at 768.**
   - Where: `src/components/modules/charities/list/charities-list.jsx:160`. «اعرض 18 جمعية زيادة» shows at every width.
   - Figma: 768 Approved 33:9914 draws no Show more and stops at 4 cards (WAVE3_MAP §3.4, §12 #17).
   - Note: keeping it is arguably better UX, so list it in the report as a deliberate difference.
2. **«سجل التدقيق» button icon.**
   - Where: `commission-tab.jsx:107` adds icon `clipboard-text`.
   - Figma: 36:11288 draws the button with text only (screenshot checked).
3. **Users status filter offers states that can't match.**
   - Where: `users-list.jsx:193` lists all 3 statuses on every tab, so «محظور» on the Active tab always gives No results.
   - Charities already narrows statuses per tab (`TAB_STATUSES`). Do the same here.
4. **Role checks live only in the UI for users and charity settings/suspend.**
   - Where: `applyBlock` / `applyPoints` / `applySettingsChange` / `applySuspend` don't check the role. `applyApprove` / `applyReject` do (`charity-requests.js:96`).
   - Fix: add the same `can(currentRole(draft), …)` guard, for defence in depth and so the unit tests can assert it.
5. **Cross-module imports.**
   - Where: Users and Charities import `ProviderRowMenu`, `ProviderChannelRows`, `hijriText` and `Ltr` from `@/components/modules/providers/shared` (e.g. `users/shared/dialogs.jsx:72`, `users/shared/text.jsx:114`, `users/list/users-list.jsx:37`).
   - Rule: brief §7.13 (modular, self-contained modules). Nothing breaks at runtime.
   - Fix: move these to `src/components/portal/compositions`.
6. **Wave 1 tickets re-assigned.**
   - Where: `src/data/seed/bookings.js` moved NB-T-2320 (to U-19866) and NB-T-2296 (to U-15207) off Noura, so her open-complaints stat is 1.
   - Check against the Wave 4 Tickets frames (B 1003:4640) that no drawn row names Noura for those ids. **Unsure.**
7. **`charity.message` grants Support.**
   - Where: `src/lib/domain/roles.js:124` includes `support`. DESIGN_LOG flow 6 lists super and operations only. Messaging a charity isn't in the 26-flow table.
   - Fix: confirm with the user, or drop `support`.
8. **Exports are logged only in the demo log, not in the audit log.**
   - Where: `logExport` in `users.js:443` and `charities.js:407`.
   - Rule: brief §6f says every *Reports* export is audited. Wave 3 exports are not drawn as audited, so this is optional.
9. **AU-20905 is back-dated.**
   - Where: `charities.js:166`. The entry is back-dated to 6 Rajab 11:30 and its alert too, but `by` is whoever is signed in (Reem). The Figma audit row is Hind Al-Salem.
   - This follows the Wave 2 AU-20917 convention, so it is consistent, but the alert lands two days in the past in «تنبيهاتي».
   - Fix: consider using the drawn time only for the audit row, not for the alert.

---

## Test gaps (important behaviour without coverage)

- No e2e for the **static fallback of a charity approved in the browser**.
  - Flow: approve CHR-0031 → «افتح صفحة الجمعية» → `/charities/CHR-0031` (not pre-rendered) → 404.html → `/charities/_` → profile.
  - The only fallback test opens `/charities/_` with no id (`tests/e2e/charities.spec.js:160`).
- No test that block / approve / settings / points **survive a reload**, or that `?reset=1` puts them back. The specs only use `?reset=1` as setup.
- No unit or e2e test for **Message a group** beyond the domain (no dialog run), and none for the **Invite** dialog, the **document viewer**, or **Export** (file name `users-1448-07-08.xlsx` / `charities-1448-07-08.xlsx`).
- No test that a **Block channel without a contact is disabled** (M1).
- No test of the **scheduled limit taking effect** on the profile once the demo clock passes 1 Shaaban. `settingsAt` is unit-tested with a `day` argument, but no page reads a later day.
- No 768 checks: card lists, ⋯ fold, the dropped Family / Activity / Contact cards.

---

## Checked and fine

- **Tooling and keys.**
  - Lint clean; 179 unit tests pass.
  - ar/en key parity: 0 missing keys across `users.json`, `charities.json`, `users/{list,profile}.json`, `charities/{list,profile,request}.json`.
  - No formal «تم» in Wave 3 messages.
- **Copy against WAVE3_MAP §1–§10.**
  - Page tops, tabs, stats, count lines («48,210 مستخدم», «12,486 نشط هالشهر», «7 محظورين», «طلب واحد», «23 جمعية», «جمعيتين»).
  - Show-more lines.
  - Dialog titles and bodies (Block two-form «حجزين», Unblock, Message, Group, Adjust → Confirm, Invite, Approve, Reject, Edit settings, Suspend, Message charity).
  - Every toast 8.1–8.6 and 10.1–10.7, including the plural and gender forms and the channel words following the ticked channels.
- **CHR-0031 at 1440 matches 34:9391** (screenshots compared): actions order with the primary rightmost, stepper, success alert, charity card, 4 verified documents with «شوف», applicant, bank (text only, IBAN LTR), activity with the clock dot. Wasl Commission & hold matches 36:11288 (layout, 240/240 equal cards, both change-log rows).
- **Rules.**
  - DS components only. No native `<input>` / `<select>` / `<textarea>`, no raw hex, no physical `ml/mr/pl/pr/left/right` classes.
  - No ghost text buttons, no gold.
  - 44 px targets below `lg` come from the DS `Button` sizes (`max-lg:h-11`).
  - Icon-only row menus carry `aria-label` (`actions.options`).
  - IDs, phones, emails, IBAN and amounts are LTR; points use LRM and U+2212.
  - Hijri first, Gregorian second (DOB, date hints).
  - Charity beneficiaries only as «مستفيد ####».
- **Role-only actions are visible and disabled with a tooltip**, never hidden:
  - `user.block`, `user.points`, `user.message`;
  - `charity.invite`, `charity.review` (including the request settings switches), `charity.commission`, `charity.suspend`, `charity.message`;
  - the `?invite=1` param respects the role.
- **Points math.**
  - 1 point = 5 halalas: 1,240 → 62 ر.س; 300 → 15 ر.س; 1,540 → 77 ر.س.
  - Deduct is floored at the balance; whole positive numbers only.
  - A ledger row by the signed-in admin; an audit entry with before / after.
- **Block.**
  - Upcoming non-pharmacy bookings are cancelled with one auto RF each (level 0, `status: auto`, matches WAVE1_SCHEMA).
  - Khalid has 2 upcoming bookings, as drawn.
  - The user moves to Blocked; the blocked stat is computed from the store.
  - Unblock restores the previous status.
- **Charity settings.**
  - 50,000 stays in force until 1 Shaaban 1448 (2027-01-09) by the demo clock; the row shows «مجدول».
  - AU-20905 is used only for the exact drawn values, and only once.
  - One audit entry plus an alert per change; a change from today applies at once.
- **Approve / reject.**
  - Stage transitions are correct; approve needs 4/4 documents and the review role.
  - The sidebar Charities badge (`stage === 'new'`) goes 1 → 0.
  - The Approved count follows the store: 23 → 24 on approve, −1 on suspend.
  - Rejected and suspended rows sort by decision date.
- **Suspend / reactivate:** the Secondary badge, the 14 cases continue, audit entries, the profile alert. The reactivate copy is a reported gap.
- **Store.** Every store change goes through `write()` (the `run()` helpers in `users.js`, `charities.js` and `charity-requests.js`). The schema was bumped to 4, so an old browser document reseeds.
- **Static export.**
  - No hard-coded basePath or absolute URLs; links use the `@/i18n/navigation` `Link`.
  - `generateStaticParams` covers the seeded ids plus `_`.
  - `DETAIL_ROUTES` orders `/charities/requests/[id]` before `/charities/[id]`, so a browser-approved charity's profile and a suspended charity's request page both reach their `_` placeholder.
- **Seed.**
  - Fictional data: placeholder licence, VAT and IBAN numbers, renamed charities.
  - 18 extra approved charities make the totals add up: 23 approved, 41 cases, 1,284,500 held.
  - `groupReach` 3,214 is in the aggregates; the Gregorian hint 10 Rajab = 19 Dec 2026 is computed, not copied from Figma's 21.

---

## Outcome (lead, 2026-12-20)

- **Fixed:** Block channels follow the user's contacts (a channel with no contact is disabled with its reason, unticked; Khalid keeps an email so the drawn template holds); charity commission stored as a rate (0.1) or null in both approve and settings changes, so the request page never reads 100%; Approve alert at 440 (`size="confirm"`); Message a group date shows «10 رجب 1448» (`display="month"`). Test added for the commission shape.
- **Kept, reported to the user:** Noura's Bookings & orders tab reads the store (6 rows; BK-48211 / OR-11820 / HC-3307 keep the Bookings module's values) — design chat to align A 31:7099 with B; the «شوف سجل التدقيق» link stays on the settings confirm, as on every sensitive-change confirm (brief §6b, Wave 2 choice); group reach follows group + city only.
- **Left for later waves:** store-level role checks, export audit entries, reload / `?reset=1` and 768 e2e coverage, group / invite / viewer / export dialog e2e, approved-in-browser profile via the 404 fallback e2e.

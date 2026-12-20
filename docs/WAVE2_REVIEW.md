# Wave 2 review: Auth + Providers (fresh, read-only)

Reviewer: independent agent, 2026-12-20. Scope: `a7fd50b..HEAD` (a7fd50b plumbing, 55b4d29 build, ed1ab96 e2e).
Sources: Figma file A `00DD9W3Jfe3TQPJLWTzfwU` (screenshots of 9:4375, 11:7273, 15:4376, 17:6346, 19:12730, 21:8011), the brief
(§5b, §6a–6i, §7, §8), `docs/WAVE2_MAP.md`, the code and the `screenshots/` folder. No source, test or message file was edited.

Checks run: `npx eslint .` → clean (exit 0). `npx vitest run` → 11 files, 125 tests, all pass. Build and Playwright were not run (as asked).

Counts: **Must fix 2 · Should fix 7 · Nice to have 12.**

---

## Must fix

### M1. Auth brand panel is on the wrong side (every auth screen)
- **Where:** `src/components/modules/auth/auth-frame.jsx:197` (`<BrandPanel />` is the first flex child → logical start), comment at `:149`.
- **Wrong:** In code the purple brand panel sits on the **start** side (right in AR, left in EN). In Figma it is on the **end** side: AR Sign in `9:4375` has the panel on the **left** and the form on the right; EN `11:7273` has the panel on the **right** and the form on the left. Compare `screenshots/sign-in-ar-1440.png` / `sign-in-en-1440.png` with those frames: the layout is mirrored. (WAVE2_MAP §1.0 says "logical start side: right in AR"; that line is wrong, §2 "EN: brand panel on the right" is right. Figma wins.)
- **Fix:** render the form side first and `<BrandPanel />` second (or `order-last` on the aside). The Language Switch then sits at the form side's end edge, next to the panel, as drawn (AR: left edge of the form side; EN: right edge). Re-shoot `sign-in-*` and the forgot/verify screens.

### M2. Edit commission: "current", the info line and the "same value" check always use the main item
- **Where:** `src/components/modules/providers/profile/contract-tab.jsx:178` (`current = commissionRate(provider, main)`), `:189-191` (info text), `:195` (`values.current: num(current)`); `src/components/portal/compositions/flow/sensitive-change.jsx:149` (`String(value) === String(values.current)`).
- **Wrong:** The dialog has an «البند» Select (bookings 10% · home care 12% · lab 8%). After picking «الرعاية المنزلية», the disabled «العمولة الحالية» still shows **10%**, the info alert still says «الحجوزات … تبقى على 10%», typing 10 for home care is refused as "same as current", and typing 12 (the real current value) passes. The Confirm text (`:204-206`) does use the chosen item, so the two steps disagree. This is a sensitive change (brief §6b) shown with a wrong "before" value.
- **Fix:** let `values.current` / `edit.info` be functions of the chosen item (or key the dialog on the item and pass `commissionRate(provider, item)`), and compare the new value with that item's rate. Add a unit/e2e test that edits Home care.

---

## Should fix

### S1. Two scheduled changes on the same date: the older one wins
- **Where:** `src/lib/domain/providers.js:140-141` (`commissionRate`), `:153` (`commissionHistory` tie-break on `at`), `:238` (`unshift`).
- **Wrong:** history is newest-first (`unshift`); `commissionRate` sorts ascending by `appliesFrom` only, which is stable, so for equal dates the array stays `[newer, older]` and `.at(-1)` returns the **older** change. Example: 10% → 9% from 1 Shaaban, then 10% → 8% from 1 Shaaban → on 1 Shaaban the rate is 9%. The tie-break on `at` in `commissionHistory` does not help because `DEMO_NOW` is constant (ties again). The second change's `from` is also today's 10%, not the scheduled 9%.
- **Fix:** tie-break by insertion order (e.g. a running `seq`, or sort by `appliesFrom` then by original index descending), or replace a same-item same-date scheduled change instead of stacking it. Unit-test it.

### S2. No range check on the new commission
- **Where:** `src/components/portal/compositions/flow/sensitive-change.jsx:148-152` (only empty / same-as-current), `contract-tab.jsx:214` (`Number(s.value) / 100`).
- **Wrong:** 0%, 150% or `.` pass to Confirm and are saved + audited. (The Issue contract dialog already checks `0 < p ≤ 100`, `request-dialogs.jsx:297-299`.)
- **Fix:** same check as Issue contract (with its error copy) before «راجع التغيير».

### S3. Export file name / format differs from Figma
- **Where:** `src/components/modules/providers/list/providers-list.jsx:124` (`.csv`), `:132` (toast description).
- **Figma:** toast 9.9 `25:12072` / `28:26391`: «جهّزنا ملف المزودين · providers-1448-07-08.xlsx».
- **Fix:** either export `.xlsx` (the brief's §6c money exports also expect Excel) or report the `.csv` change to the design chat. Today the toast shows a name Figma never drew.

### S4. Providers badge drops when the contract is issued, not when PR-0143 is activated (unsure which is intended)
- **Where:** `src/lib/domain/counts.js:19` (`stage === 'new'`), `provider-requests.js:217` (issue sets `stage = 'contract'`).
- **Wrong (per brief §6a):** "When the demo activates PR-0143, the Providers badge … go down by one." In code the badge goes 4 → 3 at «أرسل العقد». Figma's three PR-0143 frames (`20:6972`, `20:7602`, `20:8275`) all show Providers 4. `tests/unit/provider-requests.test.js:98-117` only checks the end value, so it does not catch this.
- **Fix:** decide the badge rule (new + contract requests, or new only) and assert it after each step; report the choice.

### S5. Edit commission info alert does not follow the chosen date
- **Where:** `contract-tab.jsx:189-191`.
- **Wrong:** the info text is built once from `initialDate` (1 Shaaban). Change the date to 1 Ramadan and the alert still says «… قبل 1 شعبان تبقى على 10%». For a non-Taiba provider it falls back to the generic line.
- **Fix:** compute it from the dialog state (item + date), like `confirm.description`.

### S6. Success toasts fire even when the store refused the change
- **Where:** `src/components/modules/providers/shared/dialogs.jsx:306-312` (suspend), `:378-379` (reactivate), `contract-tab.jsx:215-216` (commission).
- **Wrong:** `applySuspend` / `applyReactivate` / `applyCommissionChange` return `null` when the provider is not in the right stage (e.g. a second tab already suspended it); the toast «أوقفنا …» / «حفظنا العمولة الجديدة» still shows and no audit entry exists. The request page does this right (`request-page.jsx:127` `failed()`).
- **Fix:** check the result and show `common.errors.server` (as the request page does).

### S7. Test gaps on important behaviour
No unit or e2e coverage for:
- editing a commission item other than the main one (M2), same-date stacking (S1), out-of-range values (S2);
- Reject request (dialog → toast → leaves New, badge −1) end to end; Reminder dialog send; Invite dialog (channels disabled with reason when mobile/email empty, toast wording); Message provider dialog; Reactivate;
- reload persistence after Issue/Approve/Activate, and opening `/providers/PR-0143` after activation on the **static build** (it is not pre-rendered; only the 404.html `_` fallback serves it);
- the auditor view of a request page and of the profile (all actions disabled with tooltips);
- Verify-code expiry (5 min) in the UI, and the auto-resend toast after the 3rd wrong code;
- the Providers badge value after each request step (S4).

---

## Nice to have

| # | Where | What | Reference / fix |
|---|---|---|---|
| N1 | `src/components/modules/auth/auth-parts.jsx:17` | `FAKE_DELAY = 1000`; Figma Signing in → Verify is AFTER_TIMEOUT **1.5 s** (design log, WAVE2_MAP §2.1) and Dashboard Loading 1.5 s. | Use 1500 for Signing in / Verifying. |
| N2 | `providers-list.jsx:221` | At 768 the result-count line («4 طلبات») shows; Figma 768 New `17:6346` has no count line (WAVE2_MAP §3.5). | Hide below `lg`. |
| N3 | `providers-list.jsx:219` | «مسح الفلاتر» is disabled with no reason when no filter is set; Figma `15:4376` draws it enabled. | Keep it enabled (a no-op), or add the tooltip. |
| N4 | `providers-list.jsx:291` | Commission values are end-aligned in the column; in Figma `15:4376` the bold «10%» sits under the start of the «العمولة المقترحة» header. | `align: 'start'` (unsure: check the DS DataTable rule for numbers). |
| N5 | `contract-tab.jsx:188`, `providers-list.jsx:132` | IDs inside interpolated Arabic strings are plain text, not LTR islands: «مستشفى طيبة · العقد NB-CT-1447-0021», the export file name in the toast. Rule 3 (brief §7). | Pass `<bdi dir="ltr">` via `t.rich`, as the request cards do (`request-cards.jsx:28`). Visual risk is low (unsure). |
| N6 | `forgot-flow.jsx:187` | «ما وصلني الرمز» resends at any time, so the 0:45 countdown can be skipped (Verify's «أرسله على الإيميل بدالها» likewise). | Disable it while the timer runs, or accept and note it. Unsure: Figma draws both the timer and the link live. |
| N7 | `src/lib/store/store.js:88-90` | `?reset=1` drops `session.signIn` (clears a 15-minute lock) and `prefs.rememberedEmail` («خلّ الإيميل محفوظ على هالجهاز»). | Keep the remembered email (and maybe the lock) across reset like `tours`. |
| N8 | `request-dialogs.jsx:247-251`, `provider-requests.js:196-200` | Commission is kept to one decimal: «0.04» passes the `> 0` check but is saved as 0%; «5.25» becomes 5.3% with no hint. | Round in the input or validate against the stored value. |
| N9 | `providers.js:192, 205-206` | The first Taiba bookings change always gets AU-20917 / AL-113 and the time 7 Rajab 2:14 pm, whatever rate/date was entered (to match the Audit log frame). | Only reuse the drawn id/time when the values are the drawn ones (9%, 1 Shaaban); otherwise DEMO_NOW + nextId. |
| N10 | `providers-list.jsx:157` | New tab empty state hides «ادعُ مزود» for roles without `provider.invite`. Rule: role-only actions disabled with tooltip, never hidden (brief §6b). | Show it disabled with `access.reason('invite')`. |
| N11 | `overview-tab.jsx` (Latest settlement) | «الصافي للمزود 24,360 ر.س» is bold in Figma `21:8576`, regular in code (`screenshots/providers_PR-0009-ar-1440.png`). | Use the total-row style. |
| N12 | `seed/provider-requests.js` chips | Figma AR `19:12730` shows the specialty chips with «العظام» rightmost and «طب الأسرة» leftmost; code shows «طب الأسرة» rightmost (reading order of the EN twin). | **Unsure:** probably an LTR auto-layout in the AR frame; ask the design chat rather than change code. |

---

## Checked and fine

- **Lint / unit tests:** clean, 125/125.
- **Message parity:** `messages/{ar,en}/{auth,providers,data}.json` and `providers/{list,profile,request}.json` have identical key sets; placeholder differences are only ICU plural branches. No formal «تم» (the 3 regex hits are «ختم»). No Arabic-Indic digits.
- **Copy spot-checked word for word against Figma/map:** sign in, verify, forgot steps 1–3, wrong/locked/changed alerts, Code sent / New code toasts; invite, reminder, reject, issue contract, activate, edit + confirm commission, suspend, message dialogs; toasts 9.1–9.10 (except the export file name, S3); PR-0142 alert, PR-0143 alerts for the three states.
- **Arabic plurals:** «باقي لك محاولتين», «جرّب بعد 14 دقيقة» (14 → `other`), «38 حجز» (`many`) all resolve as drawn.
- **RTL classes:** no `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right` in Wave 2 files. No native `<input>/<select>/<textarea>/<button>` or `type="date"`; selects are `ResponsiveSelect`, dates `DateField` (Hijri), percent an Input Group, codes `OtpField`.
- **Buttons:** no ghost text buttons; secondary = Outline; primary rightmost in AR / last in EN via `primaryRightmost` and the DS footers; destructive only on the Reject / Suspend primaries (as drawn); «أوقف المزود» on the page top is Outline. No gold.
- **Roles:** `provider.invite/review/contract/suspend` = super + operations, `provider.commission` = super + finance manager, `provider.message` adds support; every gated action is rendered disabled with a tooltip (`useProviderAccess`, request page `reviewDeny`/`contractDeny`), auditor acts on nothing. Above-template contract commission needs `provider.commission`.
- **Auth logic:** 5 misses → 15-minute lock (counter reset, forgot link live, `setNewPassword` clears it); 3 wrong codes → auto new code; resend after 0:45; code valid 5 min; `safeNext` rejects `//`, `/\`, control chars and auth paths.
- **Request flow:** docs → ready (6/6 verified) → contract (NB-CT-1448-0412) → signed → active; reject from any open phase with reason + note, re-apply +30 days; first settlement Thu 8 Rajab → Sun 18 Rajab 1448 (2026-12-27) correct.
- **Store:** every change goes through `write()` (draft `apply*` + `run` wrappers); audit entries for commission (area commissions, before/after, applies-from, reason, timeline) and suspend/reactivate; scheduled 9% stays 10% until 1 Shaaban by the demo clock.
- **Static export:** no hard-coded absolute paths (i18n `Link`/`router`, `withBase` for logos); request and profile routes pre-render seeded ids + `_`, and `id-fallback.js` maps `/providers/requests/*` before `/providers/*`; search params read inside Suspense.
- **Data:** names, numbers, IBANs (`SA00 ••••`), phones and domains are fictional/placeholder; reviews show initials + booking ids only; the CSV export has no patient data.
- **Layout vs Figma:** Providers New 1440 + 768, PR-0142 1440 and Taiba Overview 1440 match the frames closely (equal-height stat cards, actions row, stepper, alert, cards), apart from the items above.

---

## Outcome (lead, 2026-12-20)

- **Fixed:** M1 (panel on the end side; WAVE2_MAP §1.0 corrected), M2 + S5 (current value, info line and same-value check follow the chosen item and date), S1 (newer same-date change wins; `from` = rate in force on that date), S2 (0 < % ≤ 100 in the dialog and in `applyCommissionChange`), S3 (built-in `.xlsx` writer `src/lib/xlsx.js`, file `providers-1448-07-08.xlsx`), S4 (badge = new + contracts issued in the demo until activation, so PR-0143 keeps 4 through Issue → Approve and drops to 3 on activation), S6 (error toast when the store refuses), N1 (1.5 s), N2 (no count line below 1024), N3 (Clear filters enabled), N7 (remembered email survives reset), N9 (drawn id/time only for 9% from 1 Shaaban), N10 (empty-state invite disabled with tooltip), N11 (bold net).
- **Tests added:** Home care rate, same-date stacking, range refusal, drawn-id rule, badge after each request step (unit + e2e), xlsx writer, e2e Home care dialog + 150% refusal.
- **Left as is, reported:** N4 (DS DataTable end-aligns numbers), N5 (low visual risk), N6 (Figma draws timer and link live), N8 (one-decimal rounding), N12 (ask the design chat), rest of S7 coverage (reject / reminder / invite / message / reactivate e2e, auditor view, code expiry) → later waves' test passes.

# Wave 4 review — Bookings & orders (commits 619265e + d36dfae)

Fresh read-only review. Sources: Figma B `CRBmOBCdC0imlvtisr9uCf` page 1002:2 (screenshots of RF-0912 finance view 1008:4583 and Bookings list 1003:54 compared against the build), the brief `CODE_CHAT_MAIN_PORTAL_V1_BUILD.md`, `docs/WAVE4_MAP.md`. The running static build (localhost:3601) was probed with Playwright from a scratch folder: AR/EN detail pages, all dialogs, unknown ids, `?as=auditor`. Unit tests `bookings`, `tickets`, `refund-flow`: 60/60 pass.

The deliberate decisions in the hand-off are respected and are not listed below: computed SLA texts, Nawal as the escalation and reassign target, RF-0915 kept with a 124 cap, NB-T-2327, gendered labels, Escalate disabled when already escalated, Abdulrahman's SMS + WhatsApp, and "Waiting for finance".

Counts: **must-fix 2 · should-fix 10 · nit 11**.

---

## Must-fix

### M1. Bookings / tickets Export puts patient names in the file
- **Where:** `src/components/modules/bookings/list/bookings-list.jsx:138-157`. `who(r)` at :142 adds the patient or user name to every row (columns «المريض» / «المستخدم», :146-151).
- **Source:** brief §7 rule 10, "Reports and exports carry no patient details". Toast 10.11 `1009:7669` doesn't say what the file holds.
- **Problem:** the `.xlsx` for every tab contains patient full names next to booking ids, services and amounts. On the tickets tab it also has each user's complaint subject.
- **Fix:** drop the patient/user column, or replace it with the user id. The record id, provider, service, time, status and amount are enough. Also drop `export.cols.patient` / `user` from `messages/{ar,en}/bookings/list.json`.

### M2. Nawal's label isn't the drawn copy on the ticket page and in the Escalate / Reassign dialogs
- **Where:** `src/components/modules/bookings/tickets/text.jsx:190` (`person()` = name · `admin.title`). It is used by `tickets/parts.jsx:156` («بعدها تتصعّد إلى»), `:144` (escalated «المسؤولة الحين»), `tickets/dialogs.jsx:123/239/283` (Select options), and `list/bookings-list.jsx:432` (owner column). The seed title is `src/data/seed/admins.js:58` «الدعم · قائدة الفريق» / "Support · team lead".
- **Source:** NB-T-2304 `1007:3656` / EN `1014:14128` row «بعدها تتصعّد إلى» = «نوال الحربي · قائدة الدعم» / "Nawal Al-Harbi · Support lead". Escalate `1009:6643` / EN `1014:20054` Select = the same. WAVE4_MAP §5.2, §9.3, §11.2.
- **Problem:** the build shows «نوال الحربي · الدعم · قائدة الفريق» / "Nawal Al-Harbi · Support · team lead" on the drawn frame and in the drawn dialog. Copy must be word for word.
- **Fix:** in the ticket context, use a ticket-role label: for a team lead, «قائدة الدعم» / "Support lead", gendered («قائد الدعم» for a man). Keep the Admin-team title for Settings, where Wave 1 draws it. One helper (`ticketPersonLabel`) used by `person()` fixes every place listed above.

---

## Should-fix

### S1. Ticket and Message-patient actions have no role guard in the domain
- **Where:** `src/lib/domain/tickets.js:174` (`applyNewTicket`), `:213` (`applyReply`), `:224` (`applyNote`), `:239` (`applyReassign`), `:262` (`applyEscalate`), `:286` (`applyResolve`). `src/lib/domain/bookings.js:274` (`applyPatientMessage`).
- **Source:** brief §6b and §6i (the auditor acts on nothing; role-only actions). The refund flow already does this (`refund-flow.js:189`, `:238`, `:291`).
- **Problem:** only the UI gates these actions (`useBookingAccess`, `can('ticket.handle')`). Any caller of the store form, such as a tour action, a test or a later wave, can reply, escalate or resolve as an auditor or a marketing admin.
- **Fix:** add `const who = currentUser(draft); if (!who || !can(who.role, 'ticket.handle')) return null` to the ticket actions, and `'booking.message'` to `applyPatientMessage`. Add a unit test for each as `auditor`.

### S2. The reply composer's channels ignore the user's contacts
- **Where:** `src/components/modules/bookings/tickets/parts.jsx:218` renders `<ReplyComposer>` without `channels` rows. `ReplyComposer` then uses its fixed default, sms · whatsapp · app all on (`portal/compositions/ops/ticket-thread.jsx:96`).
- **Source:** brief §6g: "a channel with no matching contact is disabled with its reason, never hidden".
- **Problem:** in the probe, every ticket's composer has SMS, WhatsApp and the app ticked and enabled, whatever the user record holds. The Resolve dialog and Message patient do use `useUserChannels(contacts)`.
- **Fix:** pass the opener's channel rows (the same `contactsOf(user)` + `useUserChannels` as `ResolveDialog`, `tickets/dialogs.jsx:297-312`) into the composer, and send only channels that are allowed.

### S3. Provider-opened tickets get the patient flow in Resolve
- **Where:** `src/components/modules/bookings/tickets/dialogs.jsx:303-319` and `tickets/parts.jsx:55-61` (`useOpener` → provider).
- **Source:** brief §6g, last line ("Providers … get portal + email + SMS (+ WhatsApp where drawn)"); §6e Resolve.
- **Problem:** NB-T-2310 is opened by «مختبرات دقة الطبية». Its Resolve dialog reads «رسالة للمستخدم» and «نسأله بعدها عن رضاه», and has SMS, WhatsApp and Nabdi app ticked and enabled. `contactsOf(null)` → no contacts, yet the rows are enabled, and the patient app isn't a provider channel. Probe: `/ar/bookings/tickets/NB-T-2310/`.
- **Fix:** for a provider opener, build the rows from the provider record (portal · email · SMS) and use the provider wording (or a neutral label). Otherwise disable the rows with their reasons.

### S4. The provider-fault switch on a waiting refund saves at once, with no confirm or audit entry
- **Where:** `src/components/modules/bookings/refunds/refund-page.jsx:231-235` and `src/lib/domain/refund-flow.js:335-352`.
- **Source:** brief §6b, §7 rule 11 (sensitive change → confirm → toast → audit); §6c ("The provider-fault switch moves the amount off the provider's next settlement").
- **Problem:** one tap moves 1,800 SAR between Taiba's ST-1448-28 settlement and Nabdi, with only a toast. Nothing appears in the audit log. Approve does record `appliesTo` later, but a switch followed by Decline leaves no trace of who changed the charge.
- **Fix:** either confirm in an AlertDialog and write `addAudit` (area refunds, before/after «على المزود / على نبضي»), or make the switch part of the Approve confirm and keep it read-only until then. Report the choice; Figma draws no confirm.

### S5. A support-level refund that is approved at once leaves no audit entry
- **Where:** `src/lib/domain/refund-flow.js:219-226` (`applyRequest`, `status === 'approved'`).
- **Source:** brief §6c (support ≤ 500 approved at once), §7 rule 11. Approve (`:246`) and Decline (`:307`) do write audit entries.
- **Problem:** money goes back to a patient and comes off a provider settlement (e.g. a 62 SAR refund on OR-11846), but the audit log only has refunds that finance or the finance manager decided. That makes the Settings › Audit log in Wave 9 incomplete for refunds.
- **Fix:** when `status === 'approved'`, call `addAudit` with `action: 'refund.approve'`, before «طلب جديد» → after «اعتمده الدعم», and `appliesTo` the settlement. The dialog copy can stay as drawn.

### S6. The Decline button is the wrong size and in the wrong slot
- **Where:** `src/components/modules/bookings/refunds/refund-page.jsx:100` (`secondary:`).
- **Source:** RF-0912 `1008:4583` / `1008:5045`, WAVE4_MAP §7.1: «ارفض» is the **Outline sm "Tab end"**. Compare the ticket page, which correctly puts «غيّر المسؤول» in `export` (`tickets/ticket-page.jsx:83`).
- **Problem:** in the build, «ارفض» renders at default height, the same as the primary. In Figma it is the smaller sm button.
- **Fix:** move Decline to `export: { … }`. Keep the 768 ⋯ → Decline behaviour.

### S7. The refund-request tooltip names the wrong roles, and two keys disagree
- **Where:** `messages/ar/bookings/refunds.json:11` «الدعم والمالية بس يطلبون استرداد» and `messages/en/bookings/refunds.json:11` "Only support and finance request refunds". It is used by `refunds/dialogs.jsx:98-103` on the order page, the ticket page and the dialog.
- **Source:** `roles.js:132` `refund.request` = super · support · finance · financeManager. `messages/*/bookings.json:16` `deny.refund` already says «الدعم والمالية والمدير المالي والمشرف العام بس يطلبون استرداد».
- **Problem:** an auditor sees a tooltip that leaves out the finance manager and the super admin. There are two different texts for one permission.
- **Fix:** have `useRefundRequestAccess` use `bookings.deny.refund`, or fix the copy, and delete the duplicate key.

### S8. Exports don't reach the audit log
- **Where:** `src/lib/domain/bookings.js:291` (`logBookingsExport` → `logEvent` only), called from `list/bookings-list.jsx:155`.
- **Source:** brief §6f Reports ("every export is logged in the audit log"). Same rule as Wave 9.
- **Problem:** a patient-data export (see M1) leaves no audit trail.
- **Fix:** write an audit entry, area bookings, «صدّر ملف …», with the file name and row count. If the lead limits the rule to Reports, record that decision in the map.

### S9. The auditor and other non-finance roles see an amount reason on RF-0912
- **Where:** `src/lib/domain/refund-flow.js:97-100` (`denyKey`), shown by `refund-page.jsx:94` (tooltip), `:126-130` (Info alert «… فالموافقة عند المالية. تقدر تتابعه من هنا.») and `:228` (switch tooltip).
- **Source:** brief §6b (the tooltip names who can do it; the auditor sees pages read-only). The amount tooltip is drawn only for the **support** view `1008:5045`.
- **Problem:** with `?as=auditor` or marketing, the page says the block is about the amount. It isn't: these roles can't approve any refund. The support-only alert «تقدر تتابعه من هنا» also shows for them.
- **Fix:** return a `'role'` deny key when the role isn't on the ladder at all (auditor, marketing, supply, operations) and use a role tooltip (e.g. «المالية والمدير المالي والمشرف العام بس يوافقون على الاسترداد»; new copy, report it). Show the Info alert only for support (or for any role below the level).

### S10. The order page has a Payment card that isn't drawn
- **Where:** `src/components/modules/bookings/detail/order-page.jsx:214` (`<PaymentCard view={view} commission={false} />`).
- **Source:** OR-11846 `1004:3678`, WAVE4_MAP §4.2: Main = Header · Alert · Items · Shipping, with no Payment card.
- **Problem:** the order page has an undrawn card («الدفع» with RF-0915 and «على المزود»). This is a fair gap-fill, given RF-0915 is already approved, but it isn't listed as new copy or a layout change for design.
- **Fix:** keep it, but add it to the report as a design gap with its copy. Otherwise, show RF-0915 as a row in Items or Activity.

---

## Nit

1. **Settlement row order (AR).** `refunds/refund-page.jsx:262-266` renders «‏ST-1448-28 · الأحد 11 رجب». The RF-0912 1008:4583 screenshot reads «الأحد 11 رجب · ST-1448-28» right to left. Check the frame and swap if the map's order is wrong.
2. **«اليوم» on BK-48190.** `shared/text.jsx:58-62` turns today's date into «اليوم · 4:15 م». The Bookings frame 1003:54 draws «8 رجب · 4:15 م» (Home visits draws «اليوم»). Figma isn't consistent; pick one and note it.
3. **Amount cells.** The 1003:54 list amounts are bold (Label). The build uses regular body (`list/bookings-list.jsx:362`). The same applies to info-row values on RF-0912 (Figma values are medium weight).
4. **«التشغيل» vs «العمليات».** `messages/ar/bookings.json:14-15` and `messages/ar/bookings/tickets.json:9` call the operations role «التشغيل». The brief §6i and the seed titles say «العمليات».
5. **Blocked composer.** `tickets/parts.jsx:230-255`: the comment says "the same fields, read-only", but the textarea and the channel row are hidden. Only the label and two disabled buttons show. Render them disabled.
6. **Request refund failure toast.** `refunds/dialogs.jsx:144`: any domain refusal shows «اكتب المبلغ». Use the generic `bookings.refunds.error`.
7. **Reassign with no target.** `tickets/dialogs.jsx:217-223` closes the dialog and shows a server error. Validate `toId` inline, as Escalate does with its reason.
8. **RF-0908 activity time.** `refund-flow.js:364` dates «المزود ألغى الموعد» with `requestedAt` (2:11 pm). BK-48172's Activity says the cancellation was at 2:10 pm (`booking-details.js:39`).
9. **SLA wording, list vs detail.** On NB-T-2309 the list badge reads «تأخرت ساعة» / "1 hour over" (floored) and the detail reads «تأخرت ساعة و50 دقيقة». This follows the floored badge rule, but the two may look wrong side by side. Consider the exact duration in the list for over-SLA rows.
10. **Resolve channels.** The brief §6e says Resolve "always" messages by SMS + WhatsApp + app. `resolveError` (`tickets.js:149-150`) accepts SMS alone. That's fine under 6g; just confirm with the lead.
11. **Duplicate helpers.** `useSettled` is copied three times (`detail/parts.jsx:254`, `tickets/ticket-page.jsx:33`, `refunds/refund-page.jsx:51`), and so are `Ltr` (`tickets/text.jsx:142`) and `useOpenReset` (two dialogs files). The refunds text helper still says "swap once the shared folder exists" (`refunds/text.jsx:3`), and it does now.

---

## Checked and fine
- RTL: no `ml/mr/pl/pr/left/right/text-left` in `src/components/modules/bookings/**`. No ghost buttons, no native inputs (CurrencyInput, ResponsiveSelect, Textarea, ChoiceRow). No «تم». Ids and amounts are in `<bdi dir=ltr>` / LRE…PDF.
- Arabic primary is rightmost in page tops, dialog footers (`DialogFooter` / `AlertDialogFooter` / Bottom Sheet) and the composer. Buttons are 44 px below lg (built into `ui/button`).
- Every store change goes through `write()` (`run()` wrappers in all three domains). Unknown ids, and ids on the wrong route (`/bookings/orders/BK-48172`), show Not found.
- Ladder: ≤ 50,000 halalas → support (approved at once); ≤ 200,000 → finance; above → finance manager. The request cap is the booking total minus non-declined refunds. Approve and Decline write audit entries. Decline needs a reason and a note.
- Role views: on the ticket, order, booking, list and refund pages, the auditor sees every action disabled with a tooltip, none hidden.
- Copy spot-checked word for word against WAVE4_MAP §1–§10 in AR and EN (lists, BK-48172, OR-11846, NB-T-2304/2309, RF-0912, every dialog and toast). Apart from M2, it matches.
- Stat rows and 768 cards use `h-full` (equal heights). The tickets list sorts by `dueAt`. The open-ticket stats (23 / 3 / 1 / 8 new) are computed from the store.

---

## Outcome (lead)
- Fixed: M1, M2, S1–S9, nits 1, 3–8, 11 (partly: shared `Ltr`; the `useSettled` / `useOpenReset` copies stay).
- S6: «ارفض» moved to the `export` slot. The shared page-top draws export at default height, so it is not the sm size yet (same as «غيّر المسؤول» on tickets). Reported, not changed in the shared composition.
- Kept and reported: S10 Payment card on OR-11846 (design gap), nit 2 «اليوم», nit 9 floored list badge, nit 10 (SMS alone is a valid Resolve under §6g).
- Checks after fixes: eslint clean · vitest 249 passed · build:pages 638 pages · Playwright 248 passed, 16 skipped.

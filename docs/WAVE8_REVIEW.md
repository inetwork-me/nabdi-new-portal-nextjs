# Wave 8 review: Shipping & delivery + Noof

This is a read-only review of `d352a0b` (plumbing) and `d4382e4` (build).

Sources:
- Figma C `afc9UXD5DRL9n7NsIVm1cP`, pages `1002:4` and `1002:5`. I took a screenshot of Taken over AR `1022:2271`. For node-by-node copy I used WAVE8_MAP §0–§12.
- Brief §5a, §6a/b/e/g and §7.
- WAVE8_MAP §17. The §17 lead decisions are not reported as defects.

How it was checked:
- **Code:** I read every Wave 8 domain file:
  - `shipping.js`, `noof.js` and `noof-settings.js`;
  - the `tickets.js`, `users.js` and `roles.js` diffs.
  
  I also read every component under `modules/shipping/**` and `modules/noof/**`, the message files and the Finance `?report=` diff.
- **Unit tests:** `wave8-seed`, `shipping-actions`, `noof-actions` and `noof-settings-actions` all pass (4 files, 76 tests).
- **Screenshots:** I viewed the stored `screenshots/shipping*` and `screenshots/noof*`.
- **Playwright:** a throwaway pass against `:3601` ran in AR and EN at 1440. It covered:
  - SH-90377: Notify (Escape, then send), Open ticket → «شوف التذكرة» (NB-T-2327 page), Print;
  - SH-90412 / 90398 / 90366;
  - Zones: ZN-01 row → Edit → Confirm → toast → row caption, then reopen Edit; New zone;
  - Settings: switch → Save → confirm → Last change;
  - NF-88213: Take over → reply → Create ticket → Hand back (badge and URL);
  - Noof Settings: rule off → Save, then Add knowledge;
  - Follow-ups hrefs, and `/finance?tab=rules&report=FU-30377`;
  - `?as=operations|support|finance|financeManager|auditor` on six Wave 8 routes.

  Its output went outside the repo, and its scripts were deleted. The working tree is clean.

Verified as right (no finding):
- **Late:** SH-90377 is 20 h 30 min late and shows «متأخرة يوم» (Destructive). SH-90302 / SH-90288 show «متأخرة» (Warning) on both tabs. «أقدمها من أمس» is right. The 48 h ticket hint never fires inside the demo day.
- **Notify:**
  - the default text is Figma's word for word with the seed's pharmacy name, feminine «أرسلي»;
  - SMS + WhatsApp + app are ticked and email is off, and it is never app-only;
  - the Send-log ids start after MS-7731955;
  - toasts: «انبلّغت المريضة · نصية وواتساب وإشعار التطبيق» and «آخر رسالة» «اليوم 4:30 م · …».
- **Tickets:**
  - Shipping → NB-T-2327, «شحن», owner Fahad (operations), SLA 48 h, ending 10 Rajab 4:30 pm.
  - Noof → NB-T-2327, «دفع», «فريق المالية» (Majed), linked to NF-88213 + BK-48390, with the transcript attached.
  - «شوف التذكرة» opens `/bookings/tickets/NB-T-2327`.
- **Zone fees:**
  - The drawn change gives AU-20931 at 9:12 am and `pendingFees` from 24 Dec.
  - The row shows «22 ر.س من 15 رجب» under 25.
  - The confirm text matches the Figma copy in both languages.
  - ZN-05 and the city list are right.
- **Settings and rules:** the sentences come from the diff, Save is disabled until dirty, and the Last change card points at the new entry. The Noof rules audit uses the we-form «طفّينا …».
- **Take over / Hand back:**
  - the intro bubble «هلا منيرة، معك ريم من فريق نبضي.» is posted at 4:30 pm;
  - only the holder sees the composer and can reply;
  - Hand back keeps NB-T-2287 + NB-T-2327 open and names both;
  - the badge goes 12 → 11 and the page returns to Handed over.
- **Counts and order:** 12 = 8 waiting + 4 with staff, and the alert reads 18 / 15 min. Handed over is sorted by wait. NF-88213 is rebased to 4:07 · 4:07 · 4:18 · 4:19 pm. Follow-ups are newest first.
- **Links:** the 3 off-Nabdi links go to `?report=` and open the review dialog. FU-30398 → SH-90377, and the rest → user profiles. KN-0149 is next; 148 → 149.
- **Roles:**
  - operations acts on shipments and settings but not zones;
  - the finance manager has Zones only, and Noof is hidden;
  - support has Noof conversations, with Settings read-only;
  - finance is bounced from both modules;
  - the auditor gets Export only and everything else is disabled. Nothing is hidden.
- **Gender:** stored `profile.sex` is used everywhere (Reema / Munira female, Abdullah male). Admins use `isShe`.

**Counts: 2 must-fix · 5 should-fix · 7 nits.**

---

## Must fix

### M1. Edit zone with a scheduled change: «كمّل» is live with nothing edited, and confirming writes a duplicate audit entry
- **Where:**
  - `src/components/modules/shipping/zones/zone-dialogs.jsx:71-80`: the form is pre-filled from `pendingFees`.
  - `zone-dialogs.jsx:100, 163`: the diff is taken against today's fees.
  - `src/lib/domain/shipping.js:183-186`: `zoneFeeDiff` compares with `zoneFeesOn(zone)` (today), not with the scheduled target.
  - `shipping.js:478`: so `unchanged` is never true while a change is pending.
- **Evidence:** I made the drawn change, then reopened ZN-01. The dialog shows 22 / 20 / 15 Rajab and «الحالي 25», and «كمّل» is enabled (AR and EN). «غيّر الرسوم» then calls `applyZoneFees` again: a second `zone.fee` entry «25 → 22» with the next AU id, and `pendingFees` is rewritten. Brief §6b says one change → one audit entry. WAVE8_MAP §15 says «no change → «كمّل» disabled».
- **Fix:**
  - Compare the form with the zone's *effective target* (current fees with `pendingFees` applied, plus the same `from`) for the "unchanged" check and the button.
  - Still build the confirm sentence and the audit before/after from today's fees.
  - In `applyZoneFees`, return null when the new fees and date equal the stored pending ones.
  - Add a unit test: drawn change, then reopen and confirm → no second entry.

### M2. Tickets opened from a shipment or a conversation record the staff note as the patient's own message
- **Where:** `src/lib/domain/tickets.js:231-245`. `applyNewTicket` writes `description` as message M1 with `kind: 'user', authorId: userId` and uses it as the subject. It is called with the staff note from `shipping.js:426` and `noof.js:291`.
- **Evidence:** NB-T-2327 (from SH-90377) shows the thread «ريما الشهري · المستخدمة · سجّلتها ريم الحربي» saying «تأخر يوم والمريضة ردّت على الرسالة. تابعوا مع أرامكس.» That is an internal note to Operations (Figma 1019:3211 «ملاحظة»), not the patient's words. The Noof note «المستخدمة تقول المبلغ انخصم مرتين…» (1022:3867) is shown the same way. The stored links (`shipmentId`, `conversationId`, `orderRef`) are not shown anywhere on the ticket page, so there is no way back to SH-90377 / NF-88213 (brief §5c cross-links).
- **Fix:**
  - Give `applyNewTicket` a `noteKind` option (or a `note` field). For `source: 'shipping' | 'noof'`, store M1 as `kind: 'note'` (internal note, author = acting admin).
  - Take the subject from the record: shipment «تأخر الشحنة SH-90377» / "Shipment SH-90377 late"; conversation = its topic «انخصم مبلغ الحجز مرتين».
  - On the ticket page, show the link as an info row «الشحنة SH-90377» / «المحادثة NF-88213» → `/shipping/[id]` / `/noof/[id]`.

---

## Should fix

### S1. Take-over alert: not Figma's copy, and the Arabic has a double full stop
- **Where:**
  - `messages/ar/noof/conversations.json:109`, `messages/en/noof/conversations.json:109`;
  - `src/components/modules/noof/conversation/dialogs.jsx:80`, which passes the full intro from `noof.js:165-172`.
- **Evidence:**
  - AR on screen: «نوف بتوقف ويوصل لمنيرة: «هلا منيرة، معك ريم من فريق نبضي.». تقدرين ترجّعينها لنوف بعدين.» It has «.».
  - EN on screen: "…gets: “Hi Munira, this is Reem from the Nabdi team.” You can…".
  - Figma 1022:3650 / 1025:14606 quotes «معك ريم من فريق نبضي» / “This is Reem from the Nabdi team.”
- **Fix:** quote only the identifying part, computed: «معك {admin} من فريق نبضي» / “This is {admin} from the Nabdi team.”, with no trailing stop inside the AR quote. The bubble keeps the §17.2 greeting.

### S2. Shipping settings audit uses the confirm sentence («طفّيت …» / "You turned off …") as the change
- **Where:** `src/lib/domain/shipping.js:650` (`change: sentence`).
- **Evidence:** after a save, the «آخر تغيير» card reads «التغيير: طفّيت «تطلع البوليصة تلقائي»» / "Change: You turned off “Create the waybill automatically”". Every admin and the audit log will see "you". Compare:
  - the seeded AU-20812 is neutral: «آخر وقت من 1:00 م إلى 2:00 م» (Figma 1017:2085 Last change);
  - Noof rules use the we-form `auditChange` (`noof-settings.js:158-168`).
- **Fix:** add an audit wording next to `settingsSentence`:
  - cut-off: «آخر وقت من {from} إلى {to}» / "Cut-off from {from} to {to}";
  - days: «أيام التوصيل من … إلى …»;
  - switches: «طفّينا / شغّلنا «…»» / "Turned off / on “…”";
  - carrier rule: «اختيار شركة الشحن صار «…»».

  Use it for `change`, and keep the second-person sentence for the dialog only.

### S3. Shipping «آخر تغيير» › «شوف سجل التدقيق» opens the unfiltered log
- **Where:** `src/components/modules/shipping/settings/settings-tab.jsx:220-222` (`href="/settings/audit"`).
- **Evidence:** brief §5c: «every «شوف سجل التدقيق» link → `/settings/audit` filtered to the entry». The Noof card already does this with `recordHref('audit', entry)` (`noof/settings/settings-tab.jsx:327`).
- **Fix:** `href={entry ? recordHref('audit', entry) : '/settings/audit'}`.

### S4. The VAT-inclusive split of zone fees is never shown
- **Where:**
  - `feeSplit` (`src/lib/domain/shipping.js:161`) is only used in `tests/unit/wave8-seed.test.js`;
  - the Zones table, Edit zone, Confirm fees, the shipment «رسوم التوصيل» row and the `zone.fee` / `zone.add` audit before/after all show the gross only.
- **Evidence:** the house rule says fees are VAT-inclusive with the net/VAT split, and §17.6 says "net / VAT split per §12.2 (`feeSplit`)". Nothing on screen or in the audit says the fee includes VAT, or how much.
- **Fix (no layout change):**
  - add a caption under the shipment «رسوم التوصيل» value: «شامل الضريبة · 21.74 + 3.26 ضريبة» / "Incl. VAT · SAR 21.74 + 3.26 VAT";
  - add the split to the audit `after` text («22 ر.س شامل الضريبة (19.13 + 2.87)»).
  - Optionally add «شامل الضريبة» to the Edit zone hint «الحالي 25».

### S5. Focus is lost to `<body>` after Noof's Save rules and after Take over (the trigger disappears or turns disabled)
- **Where:**
  - `src/components/modules/noof/settings/settings-tab.jsx:353-354` (no `onCloseAutoFocus`);
  - `src/components/modules/noof/conversation/dialogs.jsx:76-77`. After «امسكها», the Take over button is replaced by «رجّعها لنوف».
- **Evidence:** in the probe, `document.activeElement` was `BODY` after «احفظ» on Noof rules (AR + EN) and after «امسكها». Shipping Settings handles the same case (`shipping/settings/settings-tab.jsx:112-117`, focus → the tab root). House rule: focus isn't stranded when the trigger turns disabled.
- **Fix:**
  - Save rules: copy Shipping's `onCloseAutoFocus` (preventDefault + focus the tab root).
  - Take over: `onCloseAutoFocus` → focus the composer Textarea (`[data-slot="take-over-composer"] textarea`), which is the next thing the admin does.

---

## Nits

1. **EN timeline "today before 8:00 pm" starts lowercase.** `messages/en/shipping.json:66-70` is used as a step caption in `shipment-page.jsx:82`. Figma 1023:6717 has "Today before 8:00 pm". Keep lowercase for the alert sentence, and add a capitalised set (or capitalise the first letter) for the step caption.
2. **ZN-01 always opens pre-filled with 22 (the drawn value), not the current 25** (`zone-dialogs.jsx:75`). An admin who opens it just to look gets an un-typed change, and «كمّل» is ready. Prefer current values, and keep 22 only for the e2e or flow demo, or accept it as the drawn state and note it.
3. **Exports write relative times** («أمس 8:00 م», «اليوم · 4:29 م») into files that outlive the day. See `shipping/list/export.js:301` and `noof/conversations/conversations-tab.jsx:106`. Use the Hijri day + time («7 رجب 1448 8:00 م»).
4. **Export formats differ:** Shipping writes `.xlsx` (`shipping.js:671`) and Noof writes `.csv` (`noof.js:320`). Pick one. Earlier waves use the CSV-as-Excel helper.
5. **The auditor's tooltip on Noof conversation actions is the role sentence** («الدعم والتشغيل والمشرف العام بس يمسكون المحادثات»), not «المدقق يشوف بس» as on Shipping and Noof Settings (`noof/shared/access.js:15`).
6. **New zone stores the typed name in both languages** (`shipping.js:547`). A zone added from the EN UI shows "Qassim" in Arabic. Either ask for both names, or mark it as a demo limitation in the comment.
7. **Shell-wide, not Wave 8 only:** closing any dialog opened from a page action returns focus to `<body>` instead of the trigger. Seen on Notify, New zone and Add knowledge, and on Wave 2's «ادعُ مزود». `ActionsRow` probably remounts its buttons. It is worth one fix in `portal/page-top` (stable keys) rather than per dialog.

---

## Figma differences that are fine

- **Computed values:**
  - «8 شحنات من 486» / «16 محادثة من 3,412» instead of «6 من …»;
  - NF-88213 times 4:07–4:19 pm and the take-over bubble at 4:30 pm instead of 9:26–9:41 am;
  - new ticket ids NB-T-2327 instead of NB-T-2291 / 2293;
  - the hand-back alert names the real open tickets (NB-T-2287 [+ 2327]) instead of NB-T-2293.
  
  (§17.2–17.4, §17.13.)
- **Seed names:** fictional pharmacy names (Dar Al-Dawa / Al Waha) and the store mobile for Munira (+966 56 ••• 0388). NF-88152 is held by Nawal Al-Harbi instead of Majed (§17.9).
- **Layout and order:**
  - the SH-90377 EN action order is the AR mirror, all one size (§17.11);
  - detail crumbs go to the owning tab (Late / Handed over);
  - 768 crumbs keep «الرئيسية › …», as in every earlier wave;
  - the conversation page side cards are not stretched, which matches Figma 1022:2271.
- **Notify dialog:** it uses the shared Send-to-user block (order SMS · WhatsApp · Email · Nabdi app, labels «البريد» / «تطبيق نبضي», masked contacts, the never-app-only note) instead of Figma's 4 plain checkbox rows.
- **Staff hours:** two DS Selects per group with «إلى» instead of one combined Select «8:00 ص إلى 12:00 ص». They are needed to edit start and end.
- **Knowledge list:** sorted by last edit (2 Rajab · 1 Rajab · 28 J2 · 20 J2) instead of Figma's order. The Add knowledge dialog shows Figma's filled values as placeholders.
- **Handover card:** once the conversation is taken, the label is «مع مين» instead of «تنتظر من» with «مع ريم الحربي» (§14.12).
- **Follow-ups:** 7 rows, newest first, with FU-30398 first.
- **Not shown at 768:** Late / Handed over keep no Export and no alert below 1024.
- **Notify on SH-90377:** it stays available though the patient was notified yesterday (re-notify, §14.19).
- **Hijri date:** «يوافق 24 ديسمبر 2026» keeps the Arabic month name (§17.12).

## Outcome (lead)

All 2 Must and 5 Should fixed; nits 1, 3–6 fixed; 2 skipped (ZN-01 opens with the drawn 22, as Wave 6's commission dialog) and 7 left for Wave 10 (shell-wide focus return after page-action dialogs, predates Wave 8 — along with the DS AlertDialog blocking Escape, which earlier waves' confirms may share).

- **M1** Edit zone compares with the scheduled target; a repeat is "unchanged" (Continue disabled) and `applyZoneFees` refuses it — no second audit. **M2** tickets from Shipping / Noof store the note as an internal staff note, the subject comes from the record («تأخر الشحنة SH-90377», «شكوى دفع من نوف · NF-88213»), and the ticket page shows a linked shipment / conversation card (`tickets.js` additive; Bookings new-ticket unchanged).
- **S1** take-over alert word for word from Figma, verb per admin gender. **S2** settings audit text in the neutral we-form. **S3** Last change → the audit entry. **S4** VAT-inclusive split in Edit zone + audit. **S5** focus after Save rules / Take over.
- Nits: "Today before…" casing; exports carry absolute Hijri dates; Noof export `.xlsx`; auditor tooltip «المدقق يشوف بس»; new zone stores AR + EN names.

Checks: eslint clean · vitest 568 passed · build:pages OK · Playwright 577 passed / 19 skipped / 0 failed.

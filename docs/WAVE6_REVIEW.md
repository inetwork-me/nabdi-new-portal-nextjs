# Wave 6 review: Nabdi Supply admin

Read-only review of `8a87f0f` (plumbing) and `3cacd0b` (build). Sources: Figma B `CRBmOBCdC0imlvtisr9uCf`, page `1002:4`. I took screenshots of these frames: Overview EN `1036:6701`, Catalogue EN `1036:12460`, Supplier request EN `1036:14126` and Facility FC-0112 EN `1036:16263`. For node-by-node copy I used WAVE6_MAP §1–§12. I also checked brief §6a–§6d and WAVE6_MAP §17. The §17 lead decisions are not reported as defects.

How it was checked:
- I read every Wave 6 domain file, every component and every message file.
- The unit tests pass: `tests/unit/supply-*`, 4 files, 77 tests.
- I viewed the stored screenshots. `supply_suppliers__as_super-*` is stale: it is from 11:17 and still shows the placeholder.
- A throwaway Playwright pass against `:3601` shot Suppliers, SP-0274, Facilities, FC-0112, Orders, Disputes and Noof in AR and EN at 1440 and 768. Its output went outside the repo, and the script was deleted. The working tree is clean.

**Counts: 5 must-fix · 9 should-fix · 9 nits.**

---

## Must fix

### M1. Suppliers and Facilities have no «صدّر» / "Export"
- **Where:**
  - `src/components/modules/supply/shell/supply-page.jsx:19`: `SuppliersBody` passes only `{ primary: invite.action }`.
  - `src/components/modules/supply/facilities/facilities-section.jsx:38-60`: this section never renders `<SupplyActions>`.
- **Evidence:** Figma Suppliers `1025:1483` / `1036:8857` draws Outline «صدّر» + Primary «ادعُ مزوّد». Facilities `1025:923` / `1036:7936` draws «صدّر». WAVE6_MAP §1 says Export is on every section except Noof. The live 1440 pages show only «ادعُ مزوّد» on Suppliers and an empty actions row on Facilities.
- **Fix:**
  - Add `export: { label, icon: 'export', onClick: () => doExport('suppliers' | 'facilities', table), disabledReason: access.reason('supply.export') }` through `useSupplyExport`.
  - Suppliers columns: id · name · documents n/3 · city · status · sales this month.
  - Facilities columns: id · name · type · branches · orders · status · purchases.
  - Add an e2e assertion for both.

### M2. Reject, Suspend and Block buying are Outline buttons, not Destructive
- **Where:**
  - `suppliers/request-page.jsx:170` (`export: reject`)
  - `suppliers/profile-page.jsx:72` (`export: suspend`)
  - `facilities/facility-page.jsx:68` (`export: block`)
  - `PageActions` (`portal/page-top.jsx:182`) always renders the `export` slot as `variant="outline"`.
- **Evidence:**
  - Figma request `1036:14126`: red "Reject".
  - Figma FC-0112 `1036:16263`: red "Block buying".
  - WAVE6_MAP §3.1, §4, §5: «ارفض», «أوقف المزوّد» and «أوقف الشراء» are Destructive sm.
  - The built pages draw them Outline.
- **Fix:**
  - Let an action carry `variant: 'destructive'` (and `size: 'sm'`), and have `ActionButton` honour it.
  - Pass it for reject, suspend and block. Unsuspend / unblock stay Outline.

### M3. EN action order is wrong on the request, profiles and order pages
- **Where:**
  - The same three files as M2.
  - `orders/order-page.jsx:106-108` puts «حمّل الفاتورة» in the `export` slot.
  - The `export` slot always comes first (visually left in both languages), so the EN order breaks.
- **Evidence:**

  | Page | Figma EN | Built EN |
  |---|---|---|
  | Request `1036:14126` | Return for changes · Reject · Approve supplier | Reject · Return for changes · Approve supplier |
  | FC-0112 `1036:16263` | Message facility · Block buying | Block buying · Message facility |
  | SP-0274 `1036:15569` (§4) | Message supplier · Suspend supplier | reversed |
  | SO-20488 `1036:17076` (§6) | Message supplier · Download invoice | reversed (stored `supply_orders_SO-20488-en-1440.png`) |

  The AR pages are right.
- **Fix:**
  - Drive these rows by explicit reading order, not by the `export` slot. For example, add an `actions.order` list, or put the second action in `secondary` and the destructive one in a new `danger` slot.
  - The `danger` slot renders after secondary in EN and before it in AR. Equivalently, it is the visual end in both, which matches Figma.
  - Request page: secondary = Return, then Reject (danger), then Approve (primary).

### M4. FC-0112's English name is not Figma's: "Al Rayhan Medical Pharmacies"
- **Where:** `src/data/seed/supply.js:25` (`name: tx('صيدليات الريحان الطبية', 'Al Rayhan Medical Pharmacies')`).
- **Evidence:**
  - Figma EN Overview `1036:6701` «Latest orders» draws "Al Rayhan Pharmacies".
  - EN Facilities `1036:7936` and EN Orders `1036:9805` also draw "Al Rayhan Pharmacies" (WAVE6_MAP §2.1, §2.2, §2.4).
  - The built EN Overview shows "Al Rayhan Medical Pharmacies". So do the EN Facilities and Orders lists and every export.
  - The other waves already call this buyer "Al Rayhan Pharmacies" (`providers.js:92`, `bookings.js:13`).
- **Fix:** EN name → `'Al Rayhan Pharmacies'`. The AR stays «صيدليات الريحان الطبية».

### M5. Side nav cuts "Unified catalogue" to "Unified catalog…" in EN at 1440
- **Where:** `src/components/portal/section-nav.jsx:26` (`truncate`). It shows when the item is active, at `type-label`, with the badge [3].
- **Evidence:**
  - Figma `1036:12460` wraps the active label to two lines: "Unified / catalogue".
  - Stored `supply_catalogue-en-1440.png` shows "Unified catalog…" with an ellipsis. The section name is lost.
- **Fix:** let the label wrap: `whitespace-normal break-words`, with the row `items-center` and `min-h-12`. Keep `truncate` only below 1024, where it is a Select anyway.

---

## Should fix

### S1. "Replace" frees the held 2,400 right away, although Figma says it is released on receipt
- **Where:**
  - `src/lib/domain/supply-disputes.js:159-161` stamps `heldReleasedAt = '<releaseOn>T12:00'`, which is 10 Rajab, in the future.
  - `src/lib/domain/supply.js:155` (`heldOn`) treats any truthy `heldReleasedAt` as released.
- **Evidence:**
  - Confirm `1032:6463`: «والمبلغ المعلّق 2,400 ر.س يتحرّر بعد الاستلام».
  - WAVE6_MAP §12.3: "Replace: still held until the replacement is received".
  - Today, 8 Rajab, Nukhba's line flips to «جاهزة» 94,387.20 the moment the admin confirms. The dispute side card meanwhile says «انفك التعليق».
- **Fix:** in `heldOn`, count a hold as released only when `heldReleasedAt <= DEMO_NOW`. Better still, keep `releaseOn` on the decision and leave `heldReleasedAt` null until then.
  - Nukhba then stays «جزء معلّق» 91,987.20 until 10 Rajab, and is released before the Sun 11 Rajab transfer.
  - Update `tests/unit/supply-disputes.test.js:59`.

### S2. A suspended supplier's products stay in the catalogue, although the copy promises they leave it
- **Where:**
  - `supply-suppliers.js:323-352` (`applySuspendSupplier`) does not touch the catalogue.
  - `supply-catalogue.js:31` (`catalogueRows`) and `priceOf` / `applyMerge` never look at supplier stage.
- **Evidence:**
  - Dialog `1032:6031`: «منتجاتهم تختفي من الكتالوج».
  - The profile alert says «ومنتجاته مخفية من الكتالوج».
  - After suspending Gulf, CT-1180 is still listed under Gulf Supplies at SAR 42.
- **Fix:** add a read rule: offers and rows whose supplier is suspended are hidden.
  - Drop the item if it has no other live offer.
  - Recompute «من N ر.س» without the suspended offer.
  - Add a unit test.

### S3. The Suspend dialog has no note
- **Where:** `suppliers/profile-dialogs.jsx:49-67`. The domain already accepts `note` (`supply-suppliers.js:323`).
- **Evidence:**
  - Brief §6d: "Suspend … destructive dialog with reason + note".
  - The lead pattern in WAVE6_MAP §14.8: "edit dialog gets a reason Select + note".
  - Reject got one (`request-dialogs.jsx`); Suspend did not.
- **Fix:** add an optional Textarea «ملاحظة» / "Note", required for «سبب ثاني», and pass `note` to `suspendSupplier`.

### S4. Two `useSupplyAccess` hooks with different keys and different auditor copy
- **Where:** `shared/access.js:24` uses roles.js keys and gives the auditor «المدقق يشوف بس». `suppliers/text.jsx:62` uses short keys (`review`, `suspend`, `blockBuying`, `message`) and never says the auditor line.
- **Evidence:**
  - On the request, profile and facility pages, the auditor gets «إدارة التوريد والمشرف العام بس …».
  - On Overview, Disputes, Catalogue and Commissions, the auditor gets «المدقق يشوف بس».
  - The deny copy is duplicated too: `supply.deny.*` vs `supply.suppliers.deny.*` / `supply.facilities.deny.*`.
- **Fix:** keep one hook (`shared/access.js`) and one deny table; move the suppliers and facilities pages to it.

### S5. Approve lands on the profile; Figma lands on the Suppliers list
- **Where:** `suppliers/request-page.jsx:145`.
- **Evidence:** WAVE6_MAP §10 toast 10.1 → "Suppliers list" (flow 1). Return and Reject already go to the list (`:151`, `:157`).
- **Fix:** `router.push(LIST)`. The profile is still one tap away, and the request page already shows «افتح صفحة المزوّد» once approved.

### S6. The dispute-refund charge on SST-1448-29 is visible nowhere outside the dispute
- **Where:**
  - `sections/use-supply-state.js:193-216` does not select `data.supplyCharges`.
  - Commissions (`commissions.jsx`) and the profile `WeekCard` (`profile-page.jsx:215`) read only the open week.
- **Evidence:**
  - After a refund, Commissions shows Nukhba «جاهزة» 94,387.20 and nothing else.
  - The −2,400 that `supplyWeekLines('SST-1448-29')` computes is unreachable.
  - The read model is right, but the admin can't see the deduction the dispute promised («تنخصم من تسوية النخبة الجاية»).
- **Fix:**
  - Add `supplyCharges` to `useSupplyState`.
  - Show a «ينخصم من التسوية الجاية · SST-1448-29 · −2,400 ر.س» row on Nukhba's profile WeekCard. Also add a caption under the Commissions table, e.g. «تسوية الأسبوع الجاي فيها خصم 2,400 ر.س على النخبة».

### S7. Two message implementations
- **Where:**
  - `supply-suppliers.js:474-482` (`applyMessageParty` / `messageSupplyParty`) is dead code. It writes nothing to the record, and its channel rule differs: it needs one channel outside the portal.
  - `messages/*/supply/suppliers.json` `suppliers.message.*` is unused copy.
  - The live dialog uses `supply-sections.js:532` (`applySupplyMessage`) and `supply.message.*`.
- **Fix:** delete `applyMessageParty`, `messageSupplyParty`, `MESSAGE_CHANNELS` / `messageErrors` and the unused `suppliers.message` keys. Keep one rule (≥ 2 channels).

### S8. Channel naming mixes «البريد» and «الإيميل»
- **Where:** `messages/ar/supply.json` `channels.email` / `via.email` = «البريد».
- **Evidence:**
  - Figma uses «الإيميل» throughout: «بالرسائل النصية والإيميل» in 9.2, 9.4, 9.10, 10.1 and 10.10.
  - So does the invite field «الإيميل» in this wave.
  - So the message toast reads «على البوابة والبريد» next to Figma's «الإيميل».
- **Fix:** «الإيميل» in `channels` and `via`.

### S9. Unwired page actions to check
Some of these may already be fine; each needs a check.
- **Overview, Catalogue, Commissions, Facility orders:** Figma draws a ⋯ row cell on every Supply table (WAVE6_MAP §1).
  - Overview «آخر الطلبات», Commissions, the FC-0112 orders table and the unified catalogue rows (CT-0914 / CT-0420) have no ⋯.
  - Add `rowActions` (open order / supplier / facility, as the Orders list does).
- **Lapse:** `useSettleLapsed` runs only on the Disputes list and the dispute page (`disputes-section.jsx:35`). Overview, Commissions and the side nav would show a lapsed hold until one of those pages is opened.
  - It is a no-op under the fixed clock, but move it into `SupplyShell` so every Supply route settles first.

---

## Nits

1. `orders/order-page.jsx:108`: «حمّل الفاتورة» is drawn Outline **sm** (§6); here it is default size.
2. `messages/ar/supply/sections.json` `noof.toast.thisEvening`: «تبدأ من فحص الليلة الساعة 6». 6 pm is «المسا»; use «تبدأ من فحص اليوم الساعة 6 المسا».
3. `messages/ar/data.json:205` `makkah` = «مكة المكرمة». The Supply list (`1025:1483`) draws «مكة». This label is shared, so leave it unless the lead wants Supply to follow Figma.
4. `src/components/modules/supply/shared/text.jsx` and `suppliers/text.jsx` each define `useSupplyText`, `Ltr`, `short` and `useSettled`. The same goes for `supplierById` / `facilityById` in `supply-sections.js:52` and `supply-suppliers.js:66`. Keep one of each.
5. `supply-disputes.js:196`: a resolved dispute moves SO-20470 to `delivered`. After a refund or lapse, `closed` (or `hasReturn`) reads better than «وصل». After replace, `delivered` is fine.
6. `screenshots/supply_suppliers__as_super-*` are stale (the Wave 1 placeholder). Re-shoot `/supply/suppliers/` so the set reflects the build.
7. Request page: Figma `1036:14126` stretches the «مسار الطلب» card to the main column's height (both end at y 632). The code leaves it `h-auto`.
8. `supply-sections.js:399`: the suppliers' notice of a commission change is logged with `['portal','email','sms']`. The confirm copy says «نبلغ المزوّدين … قبلها بأسبوع», so this is fine. But no audit timeline row says it, unlike the other Supply actions.
9. `supply-suppliers.js:217`: `s.salesThisMonth ??= null` is a no-op (it is already `null` on requests).

---

## Figma differences that are fine (reported, not defects)

- **Computed numbers (brief §6a, §17 #1–#2, #13):**
  - week transfer **464,448** (drawn 466,848, before the DR-0142 hold);
  - Nukhba commission **3,932.80** / net **91,987.20** (drawn 3,933 / 91,987);
  - SO-20488 **16,043.48 / 2,406.52 / 641.74 / 17,808.26** (drawn 16,043 / 2,407 / 642 / 17,808);
  - average order **1,180.34** (drawn 1,180);
  - SO-20476 **6,980.01** (drawn 6,980).
- Suppliers list shows SP-0262 as a 6th row, and its stats count from the store.
- Disputes empty and Catalogue no-duplicates keep the side nav and stats (§14.1 lead decision). «اعرض البلاغات الثانية · N» is new.
- **Placeholders (§17 #9):** CR / VAT / IBAN / phones are placeholders. The request timeline checker is Reem, not Sara. The invite sample is renamed «شركة الإمداد الأولى للتوريد».
- **Added gaps from §15:**
  - Orders list filter bar + «اعرض N طلب زيادة»;
  - Catalogue filter bar (status incl. «بانتظار المراجعة», category) and «ادمجها» on the duplicates alert;
  - Add-item dialog, returned / rejected request states, Reactivate supplier, Unblock buying;
  - refund / reject confirms, attachment viewer, «مسار البلاغ», RT- detail;
  - message dialog (portal + email default, ≥ 2 channels), «افتح الملف» on the licence alert;
  - Export toast «جهّزنا الملف».
- **Additions beyond Figma:**
  - Suppliers tabs (الكل / طلبات الانضمام / المعتمدون / الموقوفون). These are not drawn; the comment cites the lead brief. If that wasn't a lead instruction, drop them (Figma has one table).
  - Supplier profile extra cards: «آخر الطلبات», «المستندات · 3 من 3», «تسوية هالأسبوع».
  - Facility profile «الفروع» card and the Mobile / Email info rows.
  - Dispute side card extra rows: facility, supplier, settlement + badge.
- **Wording:** Commission change adds reason Select + note and the audit link on the confirm (Wave 5 decision #5 / §14.7). Reject adds a reason + note (§14.8).
- **Noof:**
  - Save is disabled until a change; the drawn Save is enabled.
  - Auto-send is a disabled Switch + tooltip (§14.11).
  - There is no confirm dialog (Figma saves directly); the audit entry is written.
- The Overview SO-20470 row opens the order, not the dispute (§14.12). The order page links the dispute.

## Outcome (lead)

All 5 Must and 9 Should items fixed; nits 1, 2, 5–9 fixed, 4 partly (one access hook; the two `useSupplyText` helpers stay, different APIs), 3 skipped (`data.city.makkah` is shared by every module).

- **M1** Export on Suppliers + Facilities (no person fields). **M2/M3** `page-top.jsx` gets an opt-in `after` slot and action-level `variant`/`size`; Reject / Suspend / Block buying are Destructive; EN order matches Figma, AR unchanged; other modules render as before. **M4** FC-0112 EN "Al Rayhan Pharmacies". **M5** `section-nav.jsx` opt-in `wrap`, used by Supply only.
- **S1** a hold counts as released only once `heldReleasedAt` ≤ demo now — Replace keeps Nukhba «جزء معلّق» 91,987.20 until 10 Rajab. **S2** suspended suppliers' offers hidden at read time (nothing deleted). **S3** suspend note (required for «سبب ثاني»), stored + audited. **S4** one `useSupplyAccess` (shared); auditor sees «المدقق يشوف بس» everywhere. **S5** Approve lands on the Suppliers list (Figma). **S6** SST-1448-29 −2,400 dispute-refund charge shown on Commissions and the supplier week card. **S7** dead message code removed. **S8** «الإيميل». **S9** ⋯ row menus; lapse is a pure read in `openDisputes`, the settle write runs in an effect.
- Lead decision: the Suppliers tabs a builder added (not in Figma or the map) are removed; one table as drawn.

Checks: eslint clean · vitest 398 passed · build:pages OK · Playwright 408 passed / 18 skipped / 0 failed · Supply screenshots re-shot and checked (SP-0318 EN 1440, Commissions AR 1440).

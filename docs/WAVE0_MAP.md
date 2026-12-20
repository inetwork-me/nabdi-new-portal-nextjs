# Wave 0 map: Main Portal (admin) shell, tokens and compositions

Read-only extraction from Figma, 2026-12-20. Nothing in Figma was edited.

**Files**
- A `00DD9W3Jfe3TQPJLWTzfwU`: shell (page 0:1), Auth & dashboard 2:2, Providers 2:3, Users & charities 2:4, Settings 2:5. Local components on 2:7.
- B `CRBmOBCdC0imlvtisr9uCf`: Bookings 1002:2, Finance 1002:3, Supply 1002:4, Reports 1002:5.
- C `afc9UXD5DRL9n7NsIVm1cP`: Banners 1002:2, Notifications 1002:3, Shipping 1002:4, Noof 1002:5.
- DS `dzx4lpdiQ1hhQP6wON2mLX`.

**Screenshots** are in `docs/figma/wave0/`. Each one is named in the section it belongs to.

**Reading the frames**
- RTL frames list children in visual left→right order, so they appear reversed against reading order. Every order below is given **in reading order, start → end**.
- Text styles use the DS names: AR/Title 18/30 SemiBold, AR/Label 16/28 Medium, Label sm 14/24 Medium, Body sm 14/24, Caption 12/20, Label xs 12/20 Medium.

---

## 1. Tokens (A 3:54, B 1040:1046 / 1017:55, C 1003:55)

All colour, radius and shadow values match the Charity map (`charity-portal-web/docs/WAVE0_MAP.md`). Nothing new needs adding to `globals.css` for colour.

| Token | Value |
|---|---|
| primary / primary-foreground | #5b3a8e / #fff |
| primary-soft | #eae2f8 |
| background / foreground | #f6f2fc / #2e1d52 |
| card / popover | #fff |
| muted / muted-foreground | #f5f3f8 / #6c677a |
| accent | #f6f2fc (used by the Noof bubble and the active section-nav item) |
| border / input | #e5e3ec / #d5d2de |
| destructive / destructive-soft | #bb392e / (as Charity) |
| success-soft / success-foreground | #f0fdf4 / #15803d |
| warning-soft / warning-foreground | #fffbeb / #b45309 |
| info / info-soft / info-foreground | #2563eb / #eff6ff / #1d4ed8 |
| offer (gold) | as DS; used only by Badge Offer Solid on banners |
| sidebar / sidebar-accent / sidebar-accent-foreground / sidebar-primary / sidebar-border | #fff / #f6f2fc / #5b3a8e / #5b3a8e / #e5e3ec |
| radius sm / md / lg / xl / full | 6 / 8 / 10 / 14 / 9999 |
| Shadow/xs, Shadow/sm | as Charity |
| chart-1 / chart-2 / chart-3 / chart-4 | #5b3a8e / #baa2e8 / #3b82f6 / #22c55e |

**Differences and notes**

1. **AR/Price 16/24 SemiBold** is used (money values in cards). Charity mapped Price lg 24/36. Both are DS styles; add the 16/24 size if it is not already in the type utilities.
2. **chart-5 is not used** in any admin frame.
3. **Current-period bar.** In the 12-day dashboard trend and the monthly report bars, the current bar is filled with **chart-2**; every other bar is chart-1. Value labels: muted-foreground on the current bar, foreground on the others.
4. **EN type.** Label sm 14/20, Body sm 14/20, Caption 12/16, Label xs 12/16, Heading 3 24/32 SemiBold, letter-spacing −1.5%. These are the same as the Charity EN set.
5. **Bubble fills differ between surfaces** (see 13 and 15).
   - Ticket thread: Noof bubble = primary-soft.
   - Noof conversation: Noof bubble = **accent**.
   - Internal note: warning-soft.
   - User/provider bubble: muted.

---

## 2. Portal Sidebar (A 2:3677; RTL 2:1974, LTR 2:3158; copies B/C 1002:3680)

Screenshot: `shell-expanded-ar.png`.

**Frame:** width 256, padding 12, gap 16. Background `sidebar`, 1px `sidebar-border` on the end edge. Column layout: header → groups → spacer → user card.

**Header**
- Height AR 60, EN 52; padding 8/4, gap 8.
- Order:
  1. **Nabdi tile** 44×32, `primary`, r8, logo "On dark" 34×14.
  2. **Admin tile** 32×32, `primary-soft`, r8, iconsax `shield-tick` 20 in primary.
  3. Text column: «إدارة نبضي» / "Nabdi admin" (Label sm, foreground) over «لوحة الإدارة» / "Admin console" (Caption, muted).
  4. Collapse button at the end: Icon Button Ghost Square sm 32, `sidebar-left`.

**Groups** (gap 2 between items; Sidebar Item h40)
- The first group has **no label** and holds only Dashboard.
- Group label: padding 8, Label xs, muted; height AR 36, EN 32.

| Group (AR / EN) | Item AR | Item EN | Icon | Count |
|---|---|---|---|---|
| (no label) | لوحة التحكم | Dashboard | category | |
| التشغيل / Operations | المستخدمون | Users | profile-2-user | |
| | مزودو الخدمة | Providers | hospital | 4 |
| | الجمعيات الخيرية | Charities | lovely | 1 |
| | الحجوزات والطلبات | Bookings & orders | calendar-2 | 3 |
| المال / Money | المالية والتسويات | Finance | wallet-money | 1 |
| النمو والتواصل / Growth | البانرات والعروض | Banners & offers | gallery | |
| | الإشعارات | Notifications | notification | |
| المنصة / Platform | الشحن والتوصيل | Shipping & delivery | truck-fast | 3 |
| | نوف | Noof | magic-star | 12 |
| | نبضي للتوريد | Nabdi Supply | box | 3 |
| | التقارير | Reports | graph | |
| | الإعدادات | Settings | setting-2 | |

**Count badges**
- Badge Primary Soft at the item end.
- On the active item (Providers in the sample) the badge is **Solid**.
- The EN label is "Finance"; breadcrumbs keep "Finance & settlements" (per brief).

**User card**
- 1px `sidebar-border`, r8, padding 8, gap 10.
- Avatar sm 32 «رح» / "RH" (primary-soft fill, primary text).
- Name «ريم الحربي» / "Reem Al-Harbi" (Label sm) over role «مشرفة عامة» / "Super admin" (Caption, muted).
- `more` 16 at the end.
- Clicking the card opens the user menu (section 6).

---

## 3. Portal Rail (A 2:3678; RTL 2:2493, LTR 2:3676; copies 1002:3681)

**Frame:** width 64, padding 12, gap 16, items centred.

**Header column** (padding 8/0, gap 8):
1. Nabdi tile 40×32 (logo 32×13).
2. Admin tile 32 with `shield-tick`.
3. Expand button: Icon Button Ghost sm, `sidebar-left`.

**Groups**
- Rail Items 40×40, gap 2, with a Separator between groups.
- No group labels.
- **No badges or dots on any rail item.** The brief says "dot badges", but Figma draws none. Keep the Charity behaviour: the count goes into the tooltip text.

**Footer:** Avatar sm «رح», padding 8/0.

**Tooltip** (A 3:2678 AR, 5:3736 EN)
- DS Tooltip: bubble padding 6/12, `foreground` fill, r8, Caption in `background` colour, e.g. «مزودو الخدمة».
- It opens on the end side of the rail: to the left in AR, to the right in EN.

---

## 4. Portal Header (A 2:4015; RTL 2:3938, LTR 2:4014; copies 1002:4018)

**Frame:** h64, `card` fill, 1px border-bottom, padding 0/24, gap 12.

**Order** (start → end):
1. **Breadcrumb.** Links Body sm muted, current crumb Label sm foreground. Separator `arrow-left-2` 14 in AR, `arrow-right-2` in EN. Sample: «الرئيسية › مزودو الخدمة» / "Home › Providers".
2. Spacer.
3. **Search.** Input Group 280×36: `search-normal-1` at the start, Kbd «⌘K» at the end. Placeholder «دوّر على مزود أو مستخدم» / "Search providers or users".
4. **Language Switch.** `global` + «English» (in AR) / «العربية» (in EN).
5. **Bell.** Icon Button Ghost 36, `notification`. It has an 8px `destructive` dot with a 2px `card` ring at the top end corner.
6. **Avatar** sm «رح» / "RH". Opens the user menu.

**Stale component copy.** The component defaults still carry medical copy («دوّر على طبيب، خدمة أو عيادة», avatar "SQ"). Use the frame copy listed above.

**At 768 (A 3:2951):** no search field. Breadcrumb, language, bell and avatar stay.

**Search scope (brief):** providers, users and IDs BK-, OR-, NB-T-, RF-, ST-, PR-, CHR-, SP-, SO-, SH-, NF-, AU-.

---

## 5. Shell frames (A 3:54 · 3:2251 · 3:2951 · 3:3225 · 3:3757)

**Expanded 1440** (3:54, 1440×1240; screenshot `shell-expanded-ar.png`)
- Sidebar 256; main 1184.
- Content padding 32, gap 24.

**Collapsed** (3:2251): rail 64, main 1376.

**Tablet 768** (3:2951): rail 64, content padding 24.

**Tablet, sidebar open** (3:3225; screenshot `shell-tablet-overlay-ar.png`)
- Scrim: `foreground` at 40% over the whole frame.
- The sidebar (256) overlays from the **start side** (right in AR) on top of the rail.
- This matches the current app-shell Sheet with `side="start"` and `w-64`.

**Page top sample** (on the Providers page)
- At the start: Tabs Segmented. Track fill #fff at 55%, active tab #fff at 92%. Tabs: «طلبات جديدة · بانتظار العقد · مفعّلون · موقوفون» / "New requests · Waiting for contract · Activated · Suspended".
- At the end: Primary «ادعُ مزود» with `user-add`. Width AR 104×36, EN "Invite a provider" 164.
- At 768 the primary becomes Icon Button Default Round 36 with `user-add`.

---

## 6. User menu (A 3:3757 AR, 5:5661 EN)

**Container:** DS Dropdown Menu, width 224, `popover` fill. Anchored under the header avatar (x24 / y55 in AR, i.e. the end corner).

**Label row:** 214×36, «ريم الحربي · مشرفة عامة» / "Reem Al-Harbi · Super admin".
- **The EN label includes the role.** The Charity code shows the name only in EN.

**Items** (h32):

| AR | EN | Icon |
|---|---|---|
| ملفي الشخصي | My profile | user |
| الإعدادات | Settings | setting-2 |
| المساعدة | Help | message-question |
| English | العربية | translate |
| (separator, 9px with a 1px line) | | |
| سجّلي خروجك | Log out | logout (destructive text) |

The brief also asks for a role switcher (6i). It is not drawn in this frame.

---

## 7. Shell code changes versus the Charity copy

Files under `src/components/portal/`.

**`nav-config.js`**
- Replace the 3 Charity groups with the 5 groups in section 2: Dashboard alone with no label, then Operations, Money, Growth, Platform.
- Module keys: dashboard, users, providers, charities, bookings, finance, banners, notifications, shipping, noof, supply, reports, settings.
- Add the icons listed in section 2.
- EN label "Finance".
- `DEMO_COUNTS` = { providers 4, charities 1, bookings 3, finance 1, shipping 3, noof 12, supply 3 } (the store supplies these at runtime).
- `DEMO_USER` = Reem Al-Harbi, «رح» / "RH", role «مشرفة عامة» / "Super admin".
- Drop `DEMO_CHARITY`; use an admin identity instead.
- Review `ALWAYS_ON`: dashboard and settings are always on; notifications here is a module, not "my alerts".

**`portal-sidebar.jsx`**
- Replace CharityTile (`lovely`) with the admin tile (`shield-tick`, primary-soft) + «إدارة نبضي» / «لوحة الإدارة».
- Group labels are conditional: the first group has none.
- The count badge (Soft, Solid when active) stays as is.

**`portal-rail.jsx`**
- Admin tile in place of the charity tile. The tile tooltip should read the admin name.
- No badges; the count stays in the tooltip.

**`portal-header.jsx`**
- New search placeholder.
- Search scope covers providers, users and the ID prefixes above.
- Breadcrumb root «الرئيسية» / "Home".

**`user-menu.jsx`**
- Settings label «الإعدادات» (not «بيانات الجمعية»).
- The EN label also shows the role.
- Profile goes to `/settings/team/[id]`, not `/team/users/<id>`.
- Add the role switcher (brief 6i).

**`app-shell.jsx`:** no change. Keep the 1024 breakpoint and the Sheet overlay from the start side.

**`page-top.jsx`:** no change. The Tabs row and the round primary + Outline ⋯ below 1024 match.

---

## 8. a. Request stepper (A 19:12730 AR · 768 AR 19:13372 · 768 EN 28:14858 · charity 34:9391)

Screenshots: `request-pr0142-ar.png`, `request-pr0142-768-en.png`.

**Card "Onboarding steps":** padding 16/24, r14, 1px border, h62. A row of steps joined by connectors.

**Step:** marker 28 circle + label (Label sm), gap 8.

**Connector:** h2 and fills the space between steps (42 at 1440, 22 at 768 AR, 71 at 768 EN). It is `primary` up to the current step and `border` after.

**Marker states**
| State | Marker | Label |
|---|---|---|
| Done | primary fill + `tick-circle` 16 in white | muted |
| Current | **primary fill + white number** | foreground |
| Pending | card fill + border + muted number | muted |

> The repo `nabdi/stepper.jsx` draws current = primary-soft + 2px primary ring. The admin frames draw a solid primary marker with a white number. Use a variant or prop so the Charity/Supply look stays intact.

**Steps**
- 5-step (providers): الطلب · المستندات · العقد · التوقيع والختم · التفعيل / Request · Documents · Contract · Signature & stamp · Activation.
- 3-step (charities, 34:9391): الطلب · المستندات · الاعتماد / Request · Documents · Approval; connectors 198.

**At 768**
- AR 19:13372 shows **all five labels**.
- EN 28:14858 shows **only the current label**.
- Both charity 768 frames show all labels.
- The brief says "only the current step shows its label (EN too)". **Figma and brief disagree for AR**: flag it.

**Supplier request** (B 1028:3494; screenshot `supplier-request-ar.png`) is **not** a stepper.
- A "Request path" timeline (see 13), plus a Documents card (see 9) with three rows:
  - السجل التجاري
  - شهادة ضريبة القيمة المضافة
  - رخصة المستودع
- A verified row has Badge Success Soft «متأكَّد منه» / "Verified" and a success-soft icon tile.
- The warehouse row has Outline sm «تأكّدت منه» / "Mark verified".
- A warning alert sits above the actions.
- Actions:
  - Destructive sm «ارفض».
  - Outline «رجّعه للتعديل».
  - Primary **disabled** «اعتمد المزوّد», with tooltip «تأكّد من رخصة المستودع أول» / "Check the warehouse licence first".
- The EN order is Return for changes · Reject · Approve.

---

## 9. b. Document check row and document viewer (A 19:12730 card · viewer 24:11925 AR / 28:25756 EN)

Screenshot: `doc-viewer-ar.png`.

**Card title:** «المستندات · 4 من 6» / "Documents · 4 of 6".

**Doc row:** h74, padding 12/0, gap 12; Separators between rows. Order:
1. Icon tile 40, r10, `primary-soft` (`warning-soft` when missing), `document-text` 20.
2. Text column (fills the width):
   - Name: AR/Label 16.
   - Meta: Caption muted. When missing the meta turns destructive, e.g. «ما وصلت · طلبناها 7 رجب».
3. Badge: Success Soft «مطابق» / "Verified", or Warning Soft «ناقص» / "Missing".
4. Button Outline sm: «شوف» + `eye` / "View" (verified), or «اطلبه» + `sms` / "Request it" (missing).

**Returned state:** not drawn anywhere. The brief lists Verified / Missing / Returned. See DS gaps.

**Viewer dialog** 24:11925
- Width 720, padding 24, gap 20.
- Header:
  - Title «السجل التجاري».
  - Description «مجمع عيادات النخبة · رفعه فيصل الشمري 7 رجب».
  - Close button: Icon Button Ghost sm `nabdi-x` at the end.
- Preview 670×300: `muted` fill, r10, centred `document-text` 40 + «معاينة الملف · صفحة 1 من 1».
- Four info rows (label muted at the start, value Label sm at the end): رقم السجل · الاسم في السجل · ساري لين · التحقّق التلقائي.
- Footer: Outline «ارجعه بملاحظة» / "Return with a note", Primary «مطابق» / "Verified" (rightmost in AR).

---

## 10. c. Settlement run (B AR 1019:2721 · 3166 · 3623 · 4059 · 4519; EN 1024:11816 · 12531 · 13264 · 13980 · 14718)

Screenshot: `settlement-run-wafeq-ar.png`.

**Header card**
- Icon tile `arrow-swap-horizontal`.
- Title «تسوية الأسبوع من 4 لين 10 رجب».
- Meta «‏ST-1448-28 · من 13 لين 19 ديسمبر 2026 · 26 مزود».
- Status badge: Info «قيد التشغيل» / "Running", «بانتظار الاعتماد» / "Waiting for approval", or Success «حوّلناها» / "Transferred".

**Run steps card**
- Title «خطوات التسوية».
- Same stepper as section 8 with 5 steps: «الاستثناءات · قيود وافق · ملف البنك · الكشوف · اعتماد وتحويل» / "Exceptions · Wafeq entries · Bank file · Statements · Approve & transfer".

**Step cards**, one per frame:
- **Wafeq entries:** 6 info rows (not a table) + Success alert.
- **Bank file / statements:** run items h78. Each item is an icon tile + title + meta + Outline sm button: «صدّر ملف البنك» `document-download`, or «أرسل الكشوف» `send-2`. When done, the button is replaced by Badge «خلصت».
- **Transfer:** 6 info rows.

**Primary action per step** (on the page-top end):
- «رحّل القيود لوافق» `arrow-swap-horizontal`
- «أرسل للاعتماد» `send-2`
- «اعتمد وحوّل» `tick-circle`, plus Outline sm «حمّل ملف البنك» and «حمّل التقرير».

**Finance-role view**
- The primary is **disabled**, with a floating tooltip «يعتمدها المدير المالي» / "The finance manager approves this".
- An Info alert is shown.
- The sidebar user is «ماجد القرني · المالية».

**Side column:** week summary card + Activity timeline (see 13).

---

## 11. d. Refund ladder (B 1008:4583 AR / 1014:16436 EN; support view 1008:5045 / 1014:17166)

Screenshot: `refund-ladder-ar.png`.

**Card «سلّم الموافقات» / "Approval ladder"**
- Stepper (section 8 style) with steps تلقائي · الدعم · المالية · المدير المالي / Auto · Support · Finance · Finance manager. Current = step 3.
- Four info rows beneath, e.g. «المستوى 3 · المالية» with value «لين 2,000 ر.س · هنا الحين».
- **No row highlight is drawn**: the current step shows only through the stepper.

**Rest of the page**
- Header badge: Warning «بانتظار المالية».
- A Choice Row Switch for provider fault.
- Actions: Outline sm «ارفض» `close-circle`, Primary «وافق على الاسترداد».

**Support view**
- Both buttons are disabled, with tooltip «توافق عليه المالية: المبلغ فوق 500 ر.س».
- An Info alert is shown.

---

## 12. e1. SLA chip and tickets list (C/B tickets list 1003:4640)

Screenshot: `tickets-list-sla-ar.png`.

The SLA chip is a plain **Badge** in the status column. It is not a custom pill.

| Badge | AR | EN |
|---|---|---|
| Destructive | تأخرت 40 دقيقة | 40 min over |
| Warning | باقي 5 ساعات | 5 h left |
| Secondary | باقي 9 ساعات / باقي يوم | 9 h left / 1 day left |

The repo `countdown-chip.jsx` is a different look: a pill with `timer-1`. Either reuse it with Badge styling or map to Badge directly.

---

## 13. e2. Ticket thread, escalation trail, booking/order timeline (B 1007:3656 AR / 1014:14128 EN; escalated 1007:4890; BK-48172 1004:2858; OR-11846 1004:3678)

Screenshot: `ticket-thread-ar.png`.

**Header**
- Badges: Secondary (class) + Info «مفتوحة».
- Response-time info rows. In the escalated frame they show «تأخرت 40 دقيقة».

**Thread card**
- Each message = person row + bubble.
  - Person row: Avatar 40 + name (Label 16) + meta (Caption).
  - Bubble: padding 10/14, r10.
- Bubble fills: user/provider `muted` · Noof `primary-soft` · internal note `warning-soft`, plus Badge Warning «ملاحظة داخلية».
- Reply:
  - Textarea «ردّك», placeholder «اكتب ردّك للمستخدم…».
  - Channel checkboxes.
  - Actions at the end: Outline «ملاحظة داخلية» `document-text`, Primary «أرسل الرد» `send-2` (rightmost in AR).
- Linked order card.

**Escalated** (1007:4890): Destructive badge «متصعّدة» + alert.

**Timelines** (trail, booking "Activity", order "Activity", settlement Activity, supplier "Request path")
- Rail 24: dot 24 + line 2. Text padding 2/16.
- Done: primary dot + `tick-circle` 14.
- Current: primary-soft dot + primary border + `clock`.
- Future: card dot + border.
- Booking and order frames add an Info / Warning alert under the timeline.

> The repo `visit-timeline.jsx` uses 8–10px dots. The admin timeline uses **24px icon dots**. Needs a size variant.

---

## 14. f. Sensitive-change dialog pair (A 25:11532 / 25:11656, EN 28:25993 / 28:26080; B 1022:6987 / 1022:7100, EN 1024:19718 / 1024:19803; C 1011:4004, 1019:3747)

Screenshot: `edit-commission-ar.png`.

**Edit dialog** (A 25:11532), width 512
1. Select «البند».
2. Row: disabled Input «العمولة الحالية» 10% next to Input «العمولة الجديدة» 9%.
3. Date Field Hijri «1 شعبان 1448», plus Caption «9 يناير 2027 · على المدفوعات الجديدة بس».
4. Textarea «السبب».
5. Info alert.
6. Footer: Outline «إلغاء», Primary «راجع التغيير».

**Confirm Alert Dialog** (A 25:11656), width 440
- Title «تأكّد تغيير العمولة».
- Footer: Outline «رجوع», Primary «أكّد التغيير».
- **No audit link** in files A and B.

**Confirm with audit link** (file C), 440×228, padding 24, gap 20
- Save matrix 1011:4004:
  - Title «تحفظ تغييرات المصفوفة؟».
  - Description «شلت الإيميل من «تذكير قبل الموعد». التغيير يطبّق على الرسائل الجديدة من اليوم 9 رجب 1448، وينحفظ في سجل التدقيق.»
  - Button **Link sm «شوف سجل التدقيق»** under the description (gap 6).
  - Footer: «رجوع» / «احفظ».
- Confirm fees 1019:3747:
  - Title «تغيّر رسوم الرياض؟».
  - Description «نفس اليوم من 25 إلى 22 ر.س. يطبّق من 15 رجب 1448 (24 ديسمبر 2026) على الطلبات الجديدة بس، وينحفظ في سجل التدقيق.»
  - Same audit link.
  - Footer: «رجوع» / «غيّر الرسوم».

> The brief requires the audit link on every confirm. Files A and B confirms lack it, file C has it. Build one component with the link always on.

---

## 15. g. Tables: change history, statements, ledger (A 21:8642; B 1020:4649 / EN 1024:16663)

**Change history** (A 21:8642)
- DS Table Row; header h40, rows h60.
- Columns: من تاريخ / بواسطة / التغيير.
- The change cell holds two lines: name (14 Medium) over meta (12, muted).

**Taiba statement** (B 1020:4649): cards of info rows (Payments by service, Deductions, Net). It is not a grid table.

**Wafeq entry:** 6 info rows (section 10).

**Column widths reused across lists:** Actions 48, Amount 120, Status 130, Date 170, Name 200, main column 450.

---

## 16. h. Matrices (roles A 46:5114 AR / 53:10455 EN; notifications C 1007:55 AR / 1015:9449 EN)

Screenshot: `roles-matrix-ar.png`.

**Roles matrix**
- Custom grid.
- Head row: `muted` fill, h48.
- Area column 222, padding 12/16. Eight role columns of 78 each, padding 12/4.
- Cells:
  - «كامل» / Full: Label sm, primary.
  - «عرض» / View: Body sm.
  - «—»: muted.
  - A limit text such as «لين 500».
- 12 rows with Separators, then a caption legend and an Info alert.
- Primary «احفظ التغييرات» `tick-circle`.
- Start from the repo `permissions-matrix.jsx`. Its cells are icon buttons; the admin cells are **text values**.

**Notification matrix**
- Header row: `muted`, padding 14/16.
- Columns:
  - Event 438: name 16 Medium over meta 12 muted.
  - Recipient 160.
  - App / SMS / WhatsApp / Email, 110 each, with a centred Checkbox 16.
- 8 rows h78 with Separators.
- Above the matrix: 4 stat cards.

| Stat card (EN) | Value | Sub |
|---|---|---|
| Delivery rate | 98.9% | Last 30 days |
| Messages this week | 284,310 | 61% by WhatsApp |
| Failed | 3,127 | Mostly numbers without WhatsApp |
| Messaging cost this month | SAR 18,420 | SMS and WhatsApp |

- Alert «رسائل المريض ما تطلع بالتطبيق لحاله: لازم معها رسالة نصية أو واتساب.» / "Patient messages never go by the app alone: SMS or WhatsApp always goes with them."
- EN rows (Event · sub · Recipient):

| Event | Sub | Recipient |
|---|---|---|
| Booking confirmed | Right after payment | Patient |
| Appointment reminder | A day and 2 hours before | Patient |
| Provider cancelled | With a rebooking link | Patient |
| Order on the way | With the OTO tracking link | Patient |
| Refund approved | Amount and timing | Patient |
| New booking | To the provider branch | Provider |
| Settlement transferred | With the statement | Provider |
| New Supply order | From a facility | Supplier |

- Tabs: Matrix · Templates · Campaigns · Send log.
- Actions: Outline «احفظ التغييرات» / "Save changes", Primary «حملة جديدة» / "New campaign".
- Saving opens the confirm in section 14 (1011:4004).

---

## 17. i. Template editor and campaign wizard (C 1008:1910 AR / 1015:13183 EN; wizard 1009:2529 / 1009:2976 + EN)

**Template editor:** two columns, form in the main column, preview on the side.

*Preview card*
- Channel switch: Secondary sm on the active channel, Outline sm on the others: «واتساب» · «نصية» · «التطبيق» / WhatsApp · SMS · App.
- Chat box: `muted`, padding 16, r14.
- Message bubble: `card`, r10. EN sample: "Hi Noura, Najd Smile Clinics cancelled your appointment Sun 11 Rajab · 4:30 pm. Book another one here: nabdi.sa/b/7Q2" with meta "Nabdi · 9:41 am".
- Caption "Preview uses sample data".

*WhatsApp status card:* info rows.
| Label | Value |
|---|---|
| Status | Pending approval |
| Submitted | 7 Rajab 1448 |
| Usual time | 1 to 2 days |
| Segment | Service · Utility |

*Warning alert:* "WhatsApp is still reviewing this template. Until it is approved, the message goes by SMS instead."

*Details form:* Template name "Provider cancelled", Event "Appointment cancelled by provider", Recipient "Patient".

*Arabic text card*
- Hint "Tap a variable to add it to the text".
- Variable buttons (Outline sm): `{patient_name}` `{provider_name}` `{appointment}` `{booking_link}`.
- Textarea.
- Counter «112 حرف من 160 · رسالة نصية وحدة» / "112 of 160 characters · one SMS".

*English text card:* textarea + Caption "Sent in English to users whose app language is English".

*Channels card*
- Checkboxes App · SMS · WhatsApp · Email.
- Caption "Patient messages never go by the app alone. Keep SMS or WhatsApp on."

*Actions:* Outline «أرسل تجربة» / "Send a test", Primary «احفظ القالب» / "Save template".

**Campaign wizard**
- Stepper (section 8 style) with 4 steps: الجمهور · الرسالة · الموعد · المراجعة / Audience · Message · Schedule · Review; connectors 230.
- Reach card: value 30 SemiBold.
- Review step: summary cards, each with Outline sm «عدّل» / "Edit".
- An expected cost card.

---

## 18. j. Banner form, image error, drag reorder (C form 1005:1856 / EN 1014:6772; image too big 1005:2708 / EN 1014:7634; reorder 1003:3324 / EN 1014:4483)

**Banner form** (content 1184; side 360 + main 736, gap 24)

*Page actions:* Outline «احفظ كمسودة» / "Save draft", Primary «احفظ وانشر» / "Save & publish".

*Main column cards* (each card padding 20/24, r14, gap 16; fields gap 16, label → control gap 6):

1. «المحتوى بالعربي» / "Arabic content"
   - العنوان / Title = «خصم 25% على تنظيف الأسنان», hint «أقصى شي 40 حرف» / "Up to 40 characters".
   - الوصف / Subtitle = «عند نجد سمايل في الرياض لين 15 رجب».
   - نص الزر / Button text = «احجز الحين».
2. «النسخة الإنجليزية» / "English version"
   - English title = "25% off dental cleaning".
   - English subtitle = "At Najd Smile in Riyadh until 15 Rajab".
   - English button text = "Book now".
3. «وين يودّي البانر» / "Where the banner leads"
   - Select «نوع الوجهة» = «عرض» / Offer, hint «قسم · مزود · خدمة · منتج · عرض · صفحة داخلية · رابط خارجي».
   - Select «العرض» = «تنظيف الأسنان بخصم 25% · نجد سمايل».
4. «المكان والجمهور» / "Placement and audience"
   - «يظهر في» / "Shows on" (Label 16), then Choice Row Checkboxes:
     - التطبيق · الرئيسية ✓
     - المتجر ☐
     - الموقع ✓
   - Separator.
   - Row: Select «المدينة» = الرياض and Select «الجمهور» = «كل المستخدمين» (EN lists Audience before City).
5. «المدة» / "Schedule"
   - Row: Date Field Hijri «يبدأ» = 1 رجب 1448 and «ينتهي» = 15 رجب 1448, hint «ينتهي الساعة 11:59 م» / "Ends at 11:59 pm".
6. «الصور» / "Images": file rows h78, padding 12/0, gap 12. Order:
   - Icon tile 40 r10 `success-soft` with `gallery`.
   - Title Label 16 «dental-app.jpg · 214 ك.ب».
   - Description Body sm muted «صورة التطبيق · 1080 في 480 · أقل من 300 ك.ب» / "App image · 1080×480 · under 300 KB".
   - Outline sm «بدّل» / "Replace".
   - Second row: «dental-web.jpg · 388 ك.ب», «صورة الموقع · 2400 في 660 · أقل من 500 ك.ب».

*Image-too-big state* (1005:2708)
- The app row turns into: icon tile `destructive-soft` + `danger`, title «صورة التطبيق · 640 ك.ب», description «أكبر من الحد · المطلوب 1080 في 480 وأقل من 300 ك.ب» / "Over the limit · needs 1080×480 under 300 KB", button «ارفع ثانية» / "Upload again".

*Side: preview card* (padding 20/24, gap 12)
- Title «المعاينة».
- Switch: Secondary sm «التطبيق» (active) + Outline sm «المتجر» · «الموقع».
- **Phone mock** 310×354: `background` fill, r16, border, padding 16/12, gap 12.
  - Greeting «هلا نورة 👋» (16 Medium).
  - Banner 284×162: `primary`, r14, padding 16, gap 8.
    - Badge Offer Solid «خصم 25%».
    - Title 18 SemiBold, primary-foreground.
    - Subtitle 12.
    - Secondary sm CTA «احجز الحين».
  - Dots: active 16×6 primary, others 6×6 border, r-full, gap 6.
  - Placeholder block 284×88, card, r10.
- Note Caption «الصورة 1080 في 480 · يظهر ثاني في ترتيب الرئيسية» / "Image 1080×480 · shows second on Home".

**Drag reorder** (1003:3324, Active tab)
- Tabs Segmented «الكل · نشطة · مجدولة · منتهية» / All · Active · Scheduled · Ended.
- Actions: Outline «إلغاء» / Cancel, Primary «احفظ الترتيب» / "Save order".
- Info alert «اسحب البانر من المقبض لفوق أو تحت. الترتيب هنا هو ترتيب ظهوره في الرئيسية.» / "Drag a banner by its handle. This order is the order it shows on Home."
- Card with rows h100, padding 14/0, gap 16, Separators between rows. Order:
  1. Drag handle `hamburger-menu` 20.
  2. Position Badge Secondary Soft 24 «1».
  3. Banner thumb 200×72, `primary`, r8, padding 8/12, title 14 Medium (and the Offer badge when the banner is an offer).
  4. Text: name Label 16 + meta Caption «‏BN-0211 · خدمة · مستشفى طيبة».
  5. CTR at the end «نسبة النقر 3.1%» / "CTR 3.1%" (14 Medium).
- **Dragging row:** fill `background` (#f6f2fc), r12, padding 14/12, drop shadow blur 24 at y8.
- Rows:
  - BN-0211 فحص شامل وأنت في بيتك / Full check-up at home (3.1%)
  - BN-0214 خصم 25% على تنظيف الأسنان (4.8%)
  - BN-0209 توصيل مجاني من صيدليات الريحان / Free delivery from Al Rayhan (2.6%)

---

## 19. k. Noof conversation (C 1022:1877 AR / 1025:12103 EN; taken over 1022:2271)

**Layout:** side 360 + main 736.

*Page actions*
- Outline «سوّ تذكرة» / "Create a ticket".
- Primary «خذ المحادثة» / "Take over". After take-over it becomes «رجّعها لنوف».

*Side: «المستخدم» / User card* (4 info rows, padding 10/0, label muted, value 14 Medium)
| Label | Value |
|---|---|
| الاسم / Name | منيرة الحربي / Munira Al-Harbi |
| الجوال / Mobile | ‪+966 50 ••• 6614‬ (masked, LTR) |
| الحجز / Booking | 350 ر.س · BK-48390 |
| القناة / Channel | واتساب / WhatsApp |

*Side: «التحويل» / Handover card*
- Head end: Button Link sm «افتح التذكرة» / "Open ticket".
- Rows:
| Label | Value |
|---|---|
| السبب / Reason | شكوى دفع / Payment complaint |
| القاعدة / Rule | شكوى دفع أو استرداد / Payment or refund complaint |
| تنتظر من / Waiting | 11 دقيقة / 11 min (after take-over: «مع ريم الحربي») |
| التذكرة / Ticket | NB-T-2287 · دفع |

*Main: alert*
- Waiting: Warning «نوف حوّلت المحادثة لأن فيها شكوى دفع. تنتظر موظف من 11 دقيقة.» / "Noof handed this over because it is a payment complaint. Waiting for staff for 11 minutes."
- Taken: Info «أنت ماسكة المحادثة الحين، ونوف واقفة. ردودك توصل لمنيرة على واتساب.»

*Main: «المحادثة» / Conversation card*
- Transcript gap 12.
- Each message is a row with a 218 spacer: bubble max width 468, padding 10/14, r10, gap 4. Text Body sm, meta Caption muted «منيرة · 9:26 ص».
- **User bubbles** `muted`, at the **end** side (left in AR).
- **Noof and staff bubbles** `accent`, at the **start** side (right in AR).
- Sides mirror in EN.
- Messages:
  1. User: «السلام عليكم، انخصم مبلغ الحجز مرتين من بطاقتي»
  2. Noof: «هلا منيرة، شيّكت على حجزك BK-48390: فيه عملية وحدة ناجحة بـ 350 ر.س، والثانية معلّقة من البنك وترجع خلال 3 أيام عمل.»
  3. User: «بس أنا أشوفها مخصومة مو معلّقة، أبي أكلم أحد»
  4. Noof: «أكيد، حوّلتك لفريق نبضي. بيرد عليك موظف خلال دقائق هنا في واتساب.»
  5. Staff, after take-over: «هلا منيرة، معك ريم من فريق نبضي. شيّكت مع البنك والمبلغ الثاني بيرجع لبطاقتك، وفتحت لك تذكرة نتابعها.» · «ريم · 9:41 ص»
- **Composer** (taken over only), after a Separator: Textarea 594×96 placeholder «اكتبي ردك هنا» + Primary «أرسل» at the end, gap 8. Caption «يوصل على واتساب · المستخدم يشوف اسمك الأول بس».

---

## 20. l. Side section nav (Supply B 1025:55; Settings A 46:4376 / 46:5114; 768 picker A 48:7937)

**Card:** width 248, padding 12, gap 4.

**Items:** h44, padding 10/12, gap 12, icon 20, Body sm.
- Active: `accent` fill, Label 16 in primary, h48.
- Counts: Badge Secondary Soft.

**Settings items**
| AR | Icon |
|---|---|
| فريق الإدارة | profile-2-user |
| الأدوار والصلاحيات | shield-tick |
| سجل التدقيق | document-text |
| المدن والتخصصات | location |
| الضريبة والفواتير | receipt-2 |
| الربط | link |

**Supply:** 8 sections; the EN label is "Commissions".

**At 768:** Field «القسم» / "Section" + Select. Below it, cards; the list ends with «4 من 10 مشرفين · اعرض الكل».

The repo `section-nav.jsx` already does card → Select. Add the count badge and the active Label 16 / h48.

---

## 21. m. Charts (dashboard A 58:10873 / EN 59:11460; reports B 1040:1046 / EN 1042:2136)

Screenshots: `dashboard-ar.png`, `reports-ar.png`.

**12-day trend bars** (dashboard): column 48, bar 28 with r4 on the top corners. The current day is chart-2, the others chart-1 (token note 3).

**Monthly vertical bars with values** (reports): column 88, bar 32, with the value label above each bar.

**Horizontal bars:** track `muted` h6 r-full 494 wide, fill chart-1. This is the same as the repo `bar-list.jsx`.

**Donut**
- 150 diameter, inner radius 0.7.
- Slices chart-1…chart-4.
- Centre: value 24 SemiBold + label.
- Legend rows with 10px dots.
- The repo `chart-card` donut uses Heading 3 in the centre. Check the size.

**Ready-made reports:** list rows with two Outline sm buttons Excel / PDF.

**Privacy:** Info alert on Reports.

**Dashboard page**
- Greeting: Heading 3 + date.
- Actions: Outline «التقارير» `graph` + Primary «ادعُ مزود».
- 4 stat cards.
- Integrations card.
- "Needs attention" card: rows h104, each with an Outline sm button and a Badge Warning count.
- Recent changes card + Outline «افتح سجل التدقيق» `shield-tick`.

---

## 22. n. Send-to-user block (A 39:12530 / EN 42:29795; B 1009:6760 / EN 1014:20107)

- Checkbox Choice Rows. Visual order in AR, left → right: تطبيق نبضي · البريد · واتساب · رسالة نصية. EN: SMS · WhatsApp · Email · Nabdi app.
- Email is unchecked in the sample.
- Caption «ما نرسل للمستخدم عبر التطبيق بس، دايم معه قناة ثانية.»
- Footer: «إلغاء» / «أرسل الرسالة».
- Start from the repo `send-to-patient.jsx` / `channel-rows.jsx`, relabelled for users.

---

## 23. o. Page top, lists and filters (Providers A 15:4376; 768 17:6346; show more 15:6352)

Screenshot: `providers-768-ar.png`.

**At 1440**
- Tabs (section 5).
- Page actions: Outline sm «صدّر» `export` + Primary.
- Filter Bar Desktop.
- Stat Cards 268×162.
- DS Table; each row ends with a ⋯ Ghost sm button.

**At 768**
- Page actions become Outline Round ⋯ + Primary Round.
- Filter Bar Mobile.
- Stat cards 2×2 at 320.
- The table becomes provider cards 320×248.

**Show more:** a centred row with Button Outline «اعرض 20 مزود زيادة» and `arrow-down-2` at the icon start.

---

## 24. p. Floating role tooltip on disabled actions (B 1019:* finance view, 1008:5045, 1028:3494)

- A disabled primary carries a DS Tooltip that is drawn **open**: «يعتمدها المدير المالي», «توافق عليه المالية: المبلغ فوق 500 ر.س», «تأكّد من رخصة المستودع أول».
- The repo `page-top` already has `disabledReason`. Make sure it also works for in-card action rows.

---

## 25. DS gaps

None of these exist as DS sets. Build them as portal compositions from DS primitives.

| # | Gap | Frames | Starting point in repo |
|---|---|---|---|
| 1 | Stepper "current = solid primary + white number" look; 768 label rule differs (AR all labels, EN current only) | A 19:12730, 19:13372, 28:14858, 34:9391; B 1019:2721; C 1009:2529 | `nabdi/stepper.jsx` (add a variant) |
| 2 | Timeline with 24px icon dots (done tick, current clock, future empty) | B 1007:3656, 1004:2858, 1004:3678, 1019:2721, 1028:3494 | `portal/visit-timeline.jsx` (size variant) |
| 3 | Document check row: **Returned state not drawn** (brief lists Verified / Missing / Returned) | A 19:12730, B 1028:3494 | `portal/list-row.jsx` |
| 4 | Document viewer dialog (preview box + info rows) | A 24:11925 / 28:25756 | `ui/dialog` |
| 5 | Run item h78 (icon tile, title, meta, action or «خلصت» badge) | B 1019:3623, 1019:4059 | `list-row.jsx` |
| 6 | Roles matrix with text cells (Full / View / — / limit) | A 46:5114 / 53:10455 | `permissions-matrix.jsx` |
| 7 | Notification matrix (event × recipient × 4 channel checkboxes) | C 1007:55 / 1015:9449 | new, DS Checkbox + Separator |
| 8 | Chat thread bubbles (person row + bubble; muted / primary-soft / accent / warning-soft) and Noof composer | B 1007:3656; C 1022:1877, 1022:2271 | new |
| 9 | Template preview chat box and variable-insert buttons + SMS counter | C 1008:1910 / 1015:13183 | new |
| 10 | Banner phone preview mock (greeting, banner, carousel dots) | C 1005:1856 | new |
| 11 | Drag reorder row (handle, position badge, thumb, dragging shadow) | C 1003:3324 / 1014:4483 | new |
| 12 | Charts: 12-day bars with current bar in chart-2, value-label bars, donut 150 at 0.7 | A 58:10873; B 1040:1046 | `nabdi/chart-card.jsx`, `bar-list.jsx` |
| 13 | Open tooltip on a disabled in-card action | B 1008:5045, 1028:3494, finance view of 1019:* | `ui/tooltip` + `page-top` `disabledReason` |
| 14 | Confirm Alert Dialog with Link sm «شوف سجل التدقيق»: present in C, **missing in A and B confirms** | A 25:11656; B 1022:7100; C 1011:4004, 1019:3747 | `ui/alert-dialog` |
| 15 | Role switcher in the user menu: in the brief (6i), not drawn | A 3:3757 | `user-menu.jsx` |
| 16 | Rail count dots: in the brief, not drawn (rail has no badges) | A 2:3678 | keep the count in the tooltip |
| 17 | Portal Header component defaults hold stale medical copy | A 2:4015 | use the frame copy |

---

## 26. Screenshot index (`docs/figma/wave0/`)

| File | Frame |
|---|---|
| shell-expanded-ar.png | A 3:54 |
| shell-tablet-overlay-ar.png | A 3:3225 |
| request-pr0142-ar.png | A 19:12730 |
| request-pr0142-768-en.png | A 28:14858 |
| doc-viewer-ar.png | A 24:11925 |
| edit-commission-ar.png | A 25:11532 |
| roles-matrix-ar.png | A 46:5114 |
| dashboard-ar.png | A 58:10873 |
| providers-768-ar.png | A 17:6346 |
| settlement-run-wafeq-ar.png | B 1019:3166 |
| refund-ladder-ar.png | B 1008:4583 |
| ticket-thread-ar.png | B 1007:3656 |
| tickets-list-sla-ar.png | B 1003:4640 |
| reports-ar.png | B 1040:1046 |
| supplier-request-ar.png | B 1028:3494 |

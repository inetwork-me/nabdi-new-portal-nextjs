# Wave 4 Bookings & orders — Figma map

Read-only extraction from file B `CRBmOBCdC0imlvtisr9uCf`, page «Bookings & orders» `1002:2`, for coding Wave 4. Nothing in Figma was edited.

Rules used (same as WAVE1–3 maps):
- Copy is word for word. Every frame in the task list, AR and EN, was read with a **read-only** `use_figma` dump: text in layer order, component set + variant for each instance, Iconsax icon names, the timeline dot icons and the prototype reactions. All ids were checked against the live page (`get_metadata`-equivalent listing of the 6 sections). Screenshots were taken of NB-T-2304 `1007:3656`, RF-0912 support view `1008:5045` and BK-48172 `1004:2858` to check layout (see §14).
- **Figma wins over the brief.** Conflicts are in §12, gaps in §13 and unread frames in §14.
- The shell (sidebar, header, page-top pattern) is already coded. Only the breadcrumb tail and the page-specific parts are listed.
- **Reading order.** AR frames lay out children left→right in code order. Every list here gives the **reading order** (AR right→left, EN left→right). AR page tops: Tabs on the right, action group on the left; inside the group the Primary is rightmost, then Secondary, then the Outline sm "Tab end". Dialog footers: Secondary · Primary, Primary rightmost in AR and last in EN.
- **"Leads to"** lines come from the prototype reactions read from the page (159 AR reactions), not from the log.
- Detail pages have **no tabs**: the Tabs row holds only the action group, on the end side.

Sections: 0 Shared patterns · 1 Lists (4 tabs) · 2 Lists at 768 · 3 Booking BK-48172 · 4 Order OR-11846 · 5 Ticket NB-T-2304 · 6 Ticket NB-T-2309 escalated · 7 Refund RF-0912 (finance, support, 768) · 8 States · 9 Dialogs · 10 Toasts · 11 Seed deltas + DS mapping · 12 Conflicts · 13 Gaps · 14 Frames not read.

---

## 0. Shared patterns on page 1002:2

| Figma part | Variant seen | Code (existing) |
|---|---|---|
| Page top (lists) | Tabs `Segmented,default`; Tab end Outline sm `export` «صدّر»; Primary Default `message-question` «افتح تذكرة». 768: Icon Button Outline Round `more` + Icon Button Default Round (icon of the page's primary) | page-top pattern (Wave 1–3) |
| Page top (details) | no Tabs; action group only (see each page). 768: Round ⋯ + Round Primary | same, `disabledReason` for the support view |
| Filter bar | `Filter Bar Variant=Desktop`: Search Input Group + Kbd ⌘K · Select «كل المدن» · Select «كل الأوضاع» · Outline «مسح الفلاتر» `refresh` · count line. 768 `Variant=Mobile`: square Outline `filter` + search only, no count | `nabdi/filter-bar` |
| Stat Card | 268 × 162, 4 in a row at 1440; 320 × 162 2 × 2 at 768; `Trend=Up` only where noted | `nabdi/stat-card` |
| Table | `Table Row Type=Header / Row`, 60 px rows, last cell ⋯ Icon Button Ghost Square sm `more` on **every** list row | `nabdi/data-table` |
| Row id meta | «‏BK-48211 · أسنان»: starts with RLM, id LTR | — |
| 768 list cards | 2 per row, 320 × 248 (bookings) / 320 × 212 (tickets): name + meta + Badge, icon tile 40, Separator, icon "Line" rows, bottom Spacer | users/providers card pattern (`growth/ProviderCards`) |
| Show more | Outline default `arrow-down-2` | `growth/ShowMoreRow` |
| Record header card | 736 × 98: icon tile 40 (start) · title (Title) + meta · Badge(s) at the end | `flow/RecordHeaderCard` |
| Info rows | label muted on the start side, value on the end side, 44 px rows; ids, phones, amounts LTR (`‪…‬` embeds in the text) | `flow/InfoRows` / `InfoCard` |
| Timeline («السجل», «مسار التذكرة») | 24 px dots: done = primary + `tick-circle`; current = `clock` (primary-soft + border); future = empty outline dot | `ops/ActivityTimeline(Card)` |
| Linked item row (ticket in order, order in ticket) | icon tile 40 + title + meta + Outline sm «افتح» / "Open" at the end | `flow/SeparatedList` row with action |
| Ticket thread | Card «المحادثة»: message = Avatar 40 initials + name + meta, bubble; Separators between; reply composer | `ops/TicketThread`, `TicketMessage`, `ReplyComposer` |
| SLA text | plain Badge: Destructive «تأخرت 40 دقيقة» · Warning «باقي 5 ساعات» · Secondary «باقي 9 ساعات» / «باقي يوم» | `ops/SlaBadge`, `useSlaText` (EN wording differs, §12.6) |
| Refund ladder | Card «سلّم الموافقات»: 4-step register (done = `tick-circle` marker, current = number marker filled, future = number outline) + 4 info rows | `flow/RefundLadderCard` |
| Choice Row Switch (provider fault) | `Choice Row Control=Switch, Checked=Yes` | `nabdi/choice-row` + `ui/switch` |
| Channel checkboxes | `Choice Row Control=Checkbox`, one row, reading order SMS · WhatsApp · Email · Nabdi app; **Email unchecked** everywhere | `ops/ChannelChoices` |
| Alert | Info (`info-circle`), Warning (`danger`), Destructive (`info-circle`) | `ui/alert` |
| Badge | always `Style=Soft` | `ui/badge` |
| Empty | DS Empty 360 × 238 in a 1120 × 368 card | `ui/empty` |
| Dialog | 512 wide, Header (title + description + Close Ghost sm `nabdi-x`), Body Fields, Footer | `nabdi/responsive-dialog` |
| Alert dialog | 440, no close | `ui/alert-dialog` |
| Toast | `Toast Tone=Success / Warning / Info`, AR 360 × 76, EN 360 × 68; icon `tick-circle` / `danger` / `info-circle`; no action | `ui/sonner` + `nabdi/notify.js` |
| Role tooltip | DS Tooltip drawn open under the disabled Primary | `ui/tooltip` + page-top `disabledReason` |

Breadcrumbs: lists «الرئيسية › الحجوزات والطلبات» / "Home › Bookings & orders". Details add the **record id** as the tail: «… › BK-48172», «… › OR-11846», «… › NB-T-2304», «… › NB-T-2309», «… › RF-0912» (same in EN).

---

## 1. Lists — `/bookings?tab=bookings|home-visits|pharmacy|tickets`

Frames AR: Bookings `1003:54` · Home visits `1003:3285` · Pharmacy orders `1003:3964` · Tickets `1003:4640`. EN `1014:6262` · `1014:7712` · `1014:8667` · `1014:9621`.

### 1.1 Page top (all 4 tabs)

| Part | AR | EN | Leads to |
|---|---|---|---|
| Tabs | الحجوزات · الزيارات المنزلية · طلبات الصيدلية · الشكاوى والتذاكر | Bookings · Home visits · Pharmacy orders · Complaints & tickets | tab routes |
| Tab end (Outline sm `export`) | صدّر | Export | toast 10.11 |
| Primary (Default `message-question`) | افتح تذكرة | Open ticket | dialog 9.1 |
| Selects / Clear | كل المدن · كل الأوضاع · مسح الفلاتر | All cities · All statuses · Clear filters | no option lists drawn |

No counts on tabs. Search → No results (§8.1) from Bookings; Tickets search → All clear (§8.2) in the prototype (representative).

### 1.2 Search placeholders and count lines

| Tab | Search AR / EN | Count AR / EN |
|---|---|---|
| Bookings | دوّر برقم الحجز أو اسم المريض / Search by booking no. or patient | 1,284 حجز اليوم / 1,284 bookings today |
| Home visits | دوّر برقم الزيارة أو اسم المريض / Search by visit no. or patient | 86 زيارة هالأسبوع / 86 visits this week |
| Pharmacy | دوّر برقم الطلب أو اسم المريض / Search by order no. or patient | 312 طلب هالأسبوع / 312 orders this week |
| Tickets | دوّر برقم التذكرة أو اسم المستخدم / Search by ticket no. or user | 23 تذكرة مفتوحة / 23 open tickets |

### 1.3 Stats (reading order; Trend Neutral unless "Up")

| Tab | # | Label AR / EN | Value AR / EN | Caption AR / EN | Icon |
|---|---|---|---|---|---|
| Bookings | 1 | حجوزات اليوم / Bookings today | 1,284 | زاد 8% عن الخميس اللي فات / Up 8% on last Thursday | `calendar-2` **Up** |
| | 2 | قيمة الحجوزات هالشهر / Bookings value this month | 2,416,800 ر.س / SAR 2,416,800 | من 1 رجب / Since 1 Rajab | `wallet-money` |
| | 3 | ملغية هالأسبوع / Cancelled this week | 46 | منها 12 من المزود / 12 by the provider | `close-circle` |
| | 4 | نسبة الحضور / Attendance | 94% | آخر 30 يوم / Last 30 days | `tick-circle` |
| Home visits | 1 | زيارات اليوم / Visits today | 18 | 4 منها الحين في الطريق / 4 on the way now | `truck-fast` |
| | 2 | زيارات هالأسبوع / Visits this week | 86 | زاد 11% عن الأسبوع اللي فات / Up 11% on last week | `calendar-2` **Up** |
| | 3 | متوسط وقت الوصول / Average arrival time | 34 دقيقة / 34 min | من تأكيد الطلب / **From confirmation** | `clock` |
| | 4 | متأخرة / **Past SLA** | 1 | الفريق تأخر 20 دقيقة / Team 20 min late | `timer-1` |
| Pharmacy | 1 | طلبات اليوم / Orders today | 64 | زاد 5% عن الخميس اللي فات / Up 5% on last Thursday | `box` **Up** |
| | 2 | في الشحن / Being shipped | 27 | مع OTO / With OTO | `truck-fast` |
| | 3 | متأخرة / **Past SLA** | 3 | أقدمها من 6 رجب / Oldest since 6 Rajab | `timer-1` |
| | 4 | وصلت ناقصة / Arrived incomplete | 2 | هالأسبوع · فيها تذاكر / This week · with tickets | `message-question` |
| Tickets | 1 | تذاكر مفتوحة / Open tickets | 23 | 8 منها جديدة اليوم / 8 new today | `message-question` |
| | 2 | قربت تتأخر / Close to SLA | 3 | باقي أقل من 6 ساعات / Under 6 hours left | `timer-1` |
| | 3 | متأخرة / Past SLA | 1 | صعّدناها تلقائي / Escalated automatically | `danger` |
| | 4 | متوسط وقت الحل / Average time to resolve | 5.2 ساعات / 5.2 hours | آخر 30 يوم / Last 30 days | `clock` |

[A] stats (Home late 1, Pharmacy late 3 / incomplete 2, Tickets open 23 / close 3 / past 1 / new today 8) are computed from the store; the rest come from `aggregates.json` (seed already set up for this; see §11).

### 1.4 Tables

**Bookings** — columns (reading order): المريض · المزود · الموعد · الوضع · المبلغ · ⋯ / Patient · Provider · Appointment · Status · Amount. Patient cell = name + meta «‏BK-xxxxx · service».

| Row | Patient | Meta (service AR / EN) | Provider | Appointment AR / EN | Badge | Amount |
|---|---|---|---|---|---|---|
| BK-48211 | نورة العتيبي | أسنان / Dentistry | مستشفى طيبة التخصصي / Taiba Specialist Hospital | 10 رجب · 5:30 م / 10 Rajab · 5:30 pm | **Success** مؤكد / Confirmed | 350 ر.س |
| BK-48207 | خالد المطيري | جلدية / Dermatology | مجمع عيادات الأندلس / Al-Andalus Clinics Complex | 9 رجب · 7:00 م | **Success** مؤكد | 280 ر.س |
| BK-48190 | ريما الشهري | أطفال / Paediatrics | مستشفى طيبة التخصصي | 8 رجب · 4:15 م | **Info** حضرت / Attended | 220 ر.س |
| BK-48172 | عبدالرحمن الزهراني | عظام / Orthopaedics | مستشفى رواء التخصصي / Rawa Specialist Hospital | 7 رجب · 6:00 م | **Destructive** ألغاه المزود / Provider cancelled | 1,350 ر.س |
| BK-48166 | هيا القحطاني | سمعيات / Audiology | عيادات سمع الطبية / Samaa Medical Clinics | 7 رجب · 11:00 ص | **Secondary** ما حضرت / No-show | 180 ر.س |

Show more: «اعرض 20 حجز زيادة» / "Show 20 more bookings". Row BK-48172 → `/bookings/BK-48172` (only wired row).

**Home visits** — same columns (المريض · المزود · الموعد · الوضع · المبلغ). No Show more.

| Row | Patient | Service | Provider | When | Badge | Amount |
|---|---|---|---|---|---|---|
| HC-3318 | منيرة السبيعي / Munira Al-Subaie | تمريض منزلي / Home nursing | مستشفى طيبة · الرعاية المنزلية / Taiba Hospital · Home care | اليوم · 11:30 ص / Today · 11:30 am | **Info** في الطريق / On the way | 450 ر.س |
| HC-3316 | سلمان الحربي | سحب عينات / Sample collection | مختبرات دقة الطبية / Diqqa Medical Labs | اليوم · 1:00 م | **Warning** متأخرة 20 دقيقة / 20 min late | 180 ر.س |
| HC-3312 | فيصل الدوسري | علاج طبيعي / Physiotherapy | مركز توازن للعلاج الطبيعي / Tawazun Physio Centre | 9 رجب · 5:00 م | **Secondary** مجدولة / Scheduled | 320 ر.س |
| HC-3307 | نورة العتيبي | فحص منزلي / Home check-up | مستشفى طيبة · الرعاية المنزلية | 2 رجب · 10:00 ص | **Success** مكتملة / Completed | 4,500 ر.س |

Row HC-3307 → **`/bookings/refunds/RF-0912`** directly (no home-visit detail frame).

**Pharmacy orders** — columns: المريض · الصيدلية · التاريخ · الوضع · المبلغ / Patient · Pharmacy · Date · Status · Amount. No Show more.

| Row | Patient | Meta | Pharmacy | Date | Badge | Amount |
|---|---|---|---|---|---|---|
| OR-11846 | نورة العتيبي | أربعة أصناف / 4 items | صيدليات الريحان الطبية / Al Rayhan Pharmacies | 6 رجب · 2:10 م | **Warning** وصل ناقص / Arrived incomplete | 186 ر.س |
| OR-11851 | ريما الشهري | صنفين / 2 items | صيدلية دار الدواء / Dar Al-Dawa Pharmacy | 6 رجب · 9:40 م | **Destructive** متأخر / Late | 92 ر.س |
| OR-11858 | خالد المطيري | ثلاثة أصناف / 3 items | صيدليات الريحان الطبية | 8 رجب · 9:05 ص | **Info** في الشحن / Being shipped | 240 ر.س |
| OR-11820 | نورة العتيبي | صنفين / 2 items | صيدليات الريحان الطبية | 5 رجب · 4:30 م | **Success** وصل / Delivered | 118 ر.س |

Row OR-11846 → `/bookings/orders/OR-11846`.

**Tickets** — columns: التذكرة · المسؤول · التصنيف · الوقت المتبقي · ⋯ / Ticket · Owner · Class · Time left. Ticket cell = subject + meta «‏user · NB-T-xxxx» (AR: name first, id last; EN "Reema Al-Shehri · NB-T-2309").

| Row | Subject AR / EN | User | Owner AR / EN | Class | Time left (Badge) |
|---|---|---|---|---|---|
| NB-T-2309 | الشحنة متأخرة يومين / Order two days late | ريما الشهري | فهد الشمري · العمليات / Fahad Al-Shammari · Ops | الشحن / Shipping | **Destructive** تأخرت 40 دقيقة / 40 min over |
| NB-T-2304 | طلب صيدلية وصل ناقص / Pharmacy order arrived incomplete | نورة العتيبي | سارة العنزي · الدعم / Sara Al-Anazi · Support | المزود / Provider | **Warning** باقي 5 ساعات / 5 hours left |
| NB-T-2311 | الدفع انخصم مرتين / Charged twice | خالد المطيري | ماجد القرني · المالية / Majed Al-Qarni · Finance | الدفع / Payment | **Secondary** باقي 9 ساعات / 9 hours left |
| NB-T-2306 | نوف ما فهمت طلبي / Noof didn’t understand me | هيا القحطاني | سارة العنزي · الدعم | نوف / Noof | **Secondary** باقي يوم / 1 day left |

- Info Alert `1003:5390` under the table: «كل تذكرة لها مسؤول واحد ووقت رد. إذا خلص الوقت تتصعّد تلقائي لقائد الفريق.» / "Every ticket has one owner and a response time. When time runs out it escalates to the team lead automatically."
- No Show more on Tickets.
- Rows NB-T-2309 → `/bookings/tickets/NB-T-2309`, NB-T-2304 → `/bookings/tickets/NB-T-2304`.
- The list is sorted by time left (most urgent first).

---

## 2. Lists at 768

**Bookings 768** `1003:5404` / EN `1014:10581`:
- Page actions: Round Outline ⋯ (`more`) + Round Primary (`message-question` = Open ticket). Prototype: ⋯ → Export toast (Export lives in ⋯).
- Filter Mobile (`filter` icon + search), no count.
- Stats 2 × 2: row 1 حجوزات اليوم · قيمة الحجوزات هالشهر; row 2 ملغية هالأسبوع · نسبة الحضور.
- 4 cards (reading order) BK-48211 · BK-48207 / BK-48190 · BK-48172. **BK-48166 is not shown.** Each card: name, meta «‏BK-48211 · أسنان», Badge; icon tile `calendar-2`; lines `hospital` provider · `calendar-2` appointment · `wallet-money` amount.
- EN badge on BK-48172 card: "**Cancelled by provider**" (1440 row says "Provider cancelled").
- Show more «اعرض 20 حجز زيادة».
- Card BK-48172 → `/bookings/BK-48172` (768 frame).

**Tickets 768** `1003:6213` / EN `1014:11477`:
- Same page actions (⋯ → Export toast; Primary `message-question`).
- Stats 2 × 2: تذاكر مفتوحة · قربت تتأخر / متأخرة · متوسط وقت الحل.
- 4 cards 320 × 212 (reading order) NB-T-2309 · NB-T-2304 / NB-T-2311 · NB-T-2306: subject, meta «‏ريما الشهري · NB-T-2309», SLA Badge; icon tile `message-question`; lines `profile-2-user` owner · `category` class. EN owner on NB-T-2309 card: "Fahad Al-Shammari · **Operations**" (1440: "· Ops").
- **No SLA Info alert and no Show more at 768.**
- Home visits and Pharmacy have no 768 frame.

---

## 3. Booking BK-48172 — `/bookings/[id]` (AR `1004:2858` / 768 `1004:3304` · EN `1014:12145` / 768 `1014:12855`)

### 3.1 Page top (no tabs)

| Reading order | Button | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Primary | Default | افتح تذكرة | Open ticket | `message-question` | dialog 9.1 (prefill for this booking: gap) |
| Secondary | Outline default | راسل المريض | Message patient | `sms` | dialog 9.8 |

768: Round ⋯ → Message patient dialog; Round Primary `message-question` → New ticket.

### 3.2 Layout 1440: Main 736 (start side) + Side 360, gap 24. Heights main 788 / side 672 (column stacks, not equal).

**Main**
1. **Card · Header**: icon tile `calendar-2`; title «كشف عظام · عبدالرحمن الزهراني» / "Orthopaedic visit · Abdulrahman Al-Zahrani"; meta «‏BK-48172 · مستشفى رواء التخصصي · فرع العليا» / "BK-48172 · Rawa Specialist Hospital · Al Olaya"; Badge **Destructive** «ألغاه المزود» / "Cancelled by provider".
2. **Info Alert** «المزود ألغى الموعد، فرجّعنا المبلغ كامل تلقائي. هذا أول مستوى في سلّم الاسترداد وما يحتاج موافقة.» / "The provider cancelled, so we refunded the full amount automatically. This is level 1 of the refund ladder and needs no approval."
3. **Card · Booking details** «تفاصيل الحجز» / "Booking details":

| Label AR / EN | Value AR / EN |
|---|---|
| الخدمة / Service | كشف عظام مع أشعة / Orthopaedic visit with X-ray |
| الطبيب / Doctor | د. ماجد الحارثي / Dr. Majed Al-Harthi |
| الموعد / Appointment | 7 رجب 1448 · 6:00 م / 7 Rajab 1448 · 6:00 pm |
| الموعد بالميلادي / Gregorian date | 16 ديسمبر 2026 / 16 Dec 2026 |
| الحجز من / Booked through | تطبيق نبضي / Nabdi app |

4. **Card · Payment** «الدفع» / "Payment":

| Label AR / EN | Value AR / EN |
|---|---|
| المبلغ / Amount | 1,350 ر.س / SAR 1,350 |
| طريقة الدفع / Method | مدى عبر MyFatoorah / mada via MyFatoorah (text, no logo) |
| عمولة نبضي / Nabdi commission | 135 ر.س · ‪10%‬ / SAR 135 · 10% |
| المسترد / Refunded | 1,350 ر.س · RF-0908 / SAR 1,350 · RF-0908 |
| على المزود / Charged to provider | ينخصم من تسوية 11 رجب / Deducted in the 11 Rajab settlement |

**Side**
- **Card · Patient** «المريض» / "Patient": الاسم / Name عبدالرحمن الزهراني · رقم المستخدم / User no. `U-19866` · الجوال / Mobile `0567 230 118` · المدينة / City جدة / Jeddah.
- **Card · Activity** «السجل» / "Activity", 5 steps, **all done** (`tick-circle`):
  1. حجز من التطبيق · «3 رجب · 9:12 م» / Booked in the app · "3 Rajab · 9:12 pm"
  2. دفع بمدى · «3 رجب · 9:13 م» / Paid with mada · "3 Rajab · 9:13 pm"
  3. ألغاه المزود · «7 رجب · 2:10 م · الطبيب اعتذر» / Cancelled by provider · "7 Rajab · 2:10 pm · doctor unavailable"
  4. رجّعنا المبلغ تلقائي · «7 رجب · 2:11 م · RF-0908» / Refunded automatically · "7 Rajab · 2:11 pm · RF-0908"
  5. أبلغنا المريض · «برسالة نصية وواتساب» / Patient notified · "By SMS and WhatsApp"

No link from RF-0908 or U-19866 is wired (gap §13).

### 3.3 768
One column: Header → Alert → Booking details → Payment → Patient → Activity. Same copy. Body 656 wide.

---

## 4. Order OR-11846 — `/bookings/orders/[id]` (AR `1004:3678` · EN `1014:13410`; no 768 frame)

### 4.1 Page top

| Reading order | Button | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Primary | Default | اطلب استرداد | Request refund | `money` | dialog 9.5 |
| Secondary | Outline default | راسل المريض | Message patient | `sms` | dialog 9.9 (OR-11846 variant) |

### 4.2 Layout: Main 736 + Side 360 (heights 744 / 786)

**Main**
1. **Card · Header**: icon tile `box`; «طلب صيدلية · نورة العتيبي» / "Pharmacy order · Noura Al-Otaibi"; meta «‏OR-11846 · صيدليات الريحان الطبية · فرع الياسمين» / "OR-11846 · Al Rayhan Pharmacies · Al Yasmin"; Badge **Warning** «وصل ناقص» / "Arrived incomplete".
2. **Warning Alert** (`danger`): «نورة بلّغت إن الكريم المرطب ما وصل. فيه تذكرة مفتوحة عند الدعم.» / "Noura reported the moisturising cream didn’t arrive. There is an open ticket with support."
3. **Card · Items** «الأصناف · 4» / "Items · 4" (info rows, item on the start side, price at the end):

| Item AR / EN | Price |
|---|---|
| بانادول أدفانس 500 ملغ · علبتين / Panadol Advance 500 mg · 2 packs | 48 ر.س |
| فيتامين د 1000 وحدة / Vitamin D 1000 IU | 58 ر.س |
| كريم مرطب سيتافيل · ما وصل / Cetaphil moisturising cream · missing | 62 ر.س |
| مناديل معقمة / Antiseptic wipes | 18 ر.س |
| المجموع · التوصيل مجاني / Total · free delivery | 186 ر.س |

4. **Card · Shipping** «الشحن» / "Shipping":

| Label | Value |
|---|---|
| الناقل / Carrier | OTO |
| رقم البوليصة / Waybill no. | `OTO-77120458` |
| طلع من الصيدلية / Left the pharmacy | 6 رجب · 4:05 م / 6 Rajab · 4:05 pm |
| وصل / Delivered | 6 رجب · 7:20 م · استلمته نورة / 6 Rajab · 7:20 pm · received by Noura |

**Side**
- **Card · Patient** «المريض»: الاسم نورة العتيبي · رقم المستخدم `U-20417` · الجوال `0551 420 214` · **العنوان / Address** «الرياض · الياسمين» / "Riyadh · Al Yasmin".
- **Card · Linked ticket** «التذكرة المرتبطة» / "Linked ticket": icon tile `message-question`; «طلب صيدلية وصل ناقص»; meta «سارة العنزي · باقي 5 ساعات» / "Sara Al-Anazi · **5 h left**"; Outline sm «افتح» / "Open" → `/bookings/tickets/NB-T-2304`.
- **Card · Activity** «السجل»:
  1. ✓ طلبت من التطبيق · «6 رجب · 2:10 م» / Ordered in the app · "6 Rajab · 2:10 pm"
  2. ✓ جهّزته الصيدلية · «6 رجب · 3:40 م» / Prepared by the pharmacy · "6 Rajab · 3:40 pm"
  3. ✓ وصل مع OTO · «6 رجب · 7:20 م» / Delivered by OTO · "6 Rajab · 7:20 pm"
  4. **current (`clock`)** بلّغت إن صنف ناقص · «6 رجب · 8:02 م · NB-T-2304» / Reported a missing item · "6 Rajab · 8:02 pm · NB-T-2304"

---

## 5. Ticket NB-T-2304 — `/bookings/tickets/[id]` (AR `1007:3656` / 768 `1007:4396` · EN `1014:14128` / 768 `1014:14962`)

### 5.1 Page top

| Reading order | Button | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Primary | Default | حلّ التذكرة | Resolve ticket | `tick-circle` | dialog 9.4 |
| Secondary | Outline default | صعّد | Escalate | `arrow-up` | dialog 9.3 |
| Tab end | Outline **sm** | غيّر المسؤول | Reassign | `profile-2-user` | dialog 9.2 |

768: Round Primary `tick-circle` (Resolve) + Round ⋯ → Escalate dialog in the prototype (Escalate + Reassign live in ⋯; menu not drawn).

### 5.2 Layout 1440: Main 736 + Side 360 (heights 1264 / 630)

**Main**
1. **Card · Header**: icon tile `message-question`; «طلب صيدلية وصل ناقص»; meta «نورة العتيبي · فتحتها 6 رجب · 8:02 م» / "Noura Al-Otaibi · opened 6 Rajab · 8:02 pm"; Badges (reading order) **Info** «مفتوحة» / "Open" then **Secondary** «المزود» / "Provider" (`TicketStatusBadges`).
2. **Card · Response time** «وقت الرد» / "Response time":

| Label AR / EN | Value AR / EN |
|---|---|
| المسؤولة / Owner | سارة العنزي · الدعم / Sara Al-Anazi · Support |
| الوقت المتفق عليه / Agreed time | 48 ساعة / 48 hours |
| الوقت المتبقي / Time left | باقي 5 ساعات / 5 hours left |
| ينتهي / Ends | 8 رجب · 8:02 م / 8 Rajab · 8:02 pm |
| بعدها تتصعّد إلى / Then escalates to | نوال الحربي · قائدة الدعم / Nawal Al-Harbi · Support lead |

   The label «المسؤولة» is feminine because the owner is Sara; it should follow the owner (gap).
3. **Card · Thread** «المحادثة» / "Conversation" (4 messages, Separators between):

| # | Kind / bubble | Avatar | Name | Meta AR / EN | Body AR / EN |
|---|---|---|---|---|---|
| 1 | user · `muted` | نع / NO | نورة العتيبي | المستخدمة · من التطبيق · 6 رجب 8:02 م / User · from the app · 6 Rajab 8:02 pm | الطلب وصل بدون الكريم المرطب، والمبلغ انخصم كامل. / The order came without the moisturising cream, and she was charged in full. |
| 2 | Noof · `primary-soft` | نف / NF | نوف / Noof | تلقائي · 6 رجب 8:02 م / Automatic · 6 Rajab 8:02 pm | صنّفت التذكرة على المزود (صيدليات الريحان) وحوّلتها للدعم. / I classed this ticket as Provider (Al Rayhan Pharmacies) and passed it to support. |
| 3 | internal note · `warning-soft` + Badge Warning «ملاحظة داخلية» / "Internal note" | سع / SA | سارة العنزي | الدعم · 7 رجب 10:15 ص / Support · 7 Rajab 10:15 am | كلّمت الصيدلية، الكريم خلص من فرع الياسمين. بنرجّع قيمته لنورة على حساب الصيدلية. / I called the pharmacy: the cream ran out at the Al Yasmin branch. We’ll refund it to Noura, charged to the pharmacy. |
| 4 | provider · `muted` | صر / AR | صيدليات الريحان الطبية / Al Rayhan Pharmacies | المزود · 7 رجب 11:30 ص / Provider · 7 Rajab 11:30 am | نعتذر، الصنف خلص من الفرع. نتحمّل قيمته. / Sorry, the item ran out at the branch. We’ll cover its cost. |

   Composer: Label «ردّك» / "Your reply"; Textarea placeholder «اكتب ردّك للمستخدم…» / "Write your reply to the user…"; channels SMS ✓ · WhatsApp ✓ · Email ☐ · Nabdi app ✓; actions (reading order) Primary «أرسل الرد» `send-2` / "Send reply" then Outline «ملاحظة داخلية» `document-text` / "Internal note". Send → toast 10.9; Note → toast 10.10. No legend text above the channels.

**Side**
- **Card · Linked order** «الطلب المرتبط» / "Linked order": icon tile `box`; «طلب صيدلية · 186 ر.س» / "Pharmacy order · SAR 186"; meta «‏OR-11846 · صنف واحد ناقص» / "OR-11846 · 1 item missing"; Outline sm «افتح» / "Open" → OR-11846; full-width Outline default «اطلب استرداد» `money` / "Request refund" → dialog 9.5.
- **Card · Ticket trail** «مسار التذكرة» / "Ticket trail":
  1. ✓ فتحتها نورة من التطبيق · «6 رجب · 8:02 م» / Opened by Noura in the app · "6 Rajab · 8:02 pm"
  2. ✓ صنّفتها نوف: المزود · «تلقائي» / Classed by Noof: Provider · "Automatic"
  3. ✓ استلمتها سارة العنزي · «7 رجب · 10:10 ص · الدعم» / Taken by Sara Al-Anazi · "7 Rajab · 10:10 am · Support"
  4. **current `clock`** باقي 5 ساعات على الرد · «ينتهي 8 رجب · 8:02 م» / 5 hours left to reply · "Ends 8 Rajab · 8:02 pm"
  5. future (empty dot) تتصعّد لنوال الحربي · «لو ما انحلّت في الوقت» / Escalates to Nawal Al-Harbi · "If not resolved in time"

### 5.3 768 (`1007:4396`, 2098 high)
One column: Header → Response time → Thread (+ composer) → Linked order → Ticket trail. Same copy.

### 5.4 SLA clock texts (all derive from `createdAt` + agreed hours = `dueAt`)
- «باقي 5 ساعات» list badge, response-time row, trail step 4, Reassign hint «وقت الرد ما يتغيّر: باقي 5 ساعات.», order card «سارة العنزي · باقي 5 ساعات», Noura profile complaint row (Wave 3).
- «ينتهي 8 رجب · 8:02 م» = `dueAt`. Figma's own numbers don't agree with the demo clock (§12.1).
- Units: under 1 h → «دقيقة»; under 24 h → «ساعات» floored; else «يوم». Code `slaStatus` already does this.

---

## 6. Ticket NB-T-2309 escalated (AR `1007:4890` · EN `1014:15629`; no 768)

Page top identical to §5.1 (Resolve · Escalate · Reassign); all three are drawn **enabled** on an escalated ticket.

**Main**
1. **Card · Header**: icon tile `message-question`; «الشحنة متأخرة يومين» / "Order two days late"; meta «ريما الشهري · فتحتها 7 رجب · 2:40 م» / "Reema Al-Shehri · opened 7 Rajab · 2:40 pm"; Badges **Destructive** «متصعّدة» / "Escalated" + **Secondary** «الشحن» / "Shipping".
2. **Destructive Alert** (`info-circle`): «خلص وقت الرد قبل 40 دقيقة، فصعّدناها تلقائي لعبدالله القحطاني قائد العمليات، وأبلغنا فهد الشمري.» / "Response time ran out 40 minutes ago, so we escalated it to Abdullah Al-Qahtani, operations lead, and told Fahad Al-Shammari." (`EscalationAlert`)
3. **Card · Response time** «وقت الرد» (4 rows):

| Label AR / EN | Value AR / EN |
|---|---|
| المسؤول الحين / Owner now | عبدالله القحطاني · قائد العمليات / Abdullah Al-Qahtani · Operations lead |
| قبله / Before | فهد الشمري · العمليات / Fahad Al-Shammari · Operations |
| الوقت المتفق عليه / Agreed time | **24 ساعة / 24 hours** |
| تأخرت / Over by | 40 دقيقة / 40 minutes |

4. **Card · Thread** (2 messages):
   - user · رش / RS · ريما الشهري · «المستخدمة · واتساب · 7 رجب 2:40 م» / "User · WhatsApp · 7 Rajab 2:40 pm" · «طلبي من دار الدواء لليوم ما وصل، وكان المفروض يوصل أمس.» / "My order from Dar Al-Dawa still hasn’t arrived. It was due yesterday."
   - Noof · نف / NF · «تلقائي · 7 رجب 2:41 م» / "Automatic · 7 Rajab 2:41 pm" · «صنّفت التذكرة على الشحن (OTO) وحوّلتها للعمليات.» / "I classed this ticket as Shipping (OTO) and passed it to operations."
   - Composer identical to §5.2.

**Side**
- **Card · Linked order**: `box` · «طلب صيدلية · 92 ر.س» / "Pharmacy order · SAR 92" · «‏OR-11851 · متأخر يومين» / "OR-11851 · 2 days late" · «افتح» → Pharmacy orders **list** (no OR-11851 detail). **No Request refund button.**
- **Card · Ticket trail**:
  1. ✓ فتحتها ريما من واتساب · «7 رجب · 2:40 م» / Opened by Reema on WhatsApp · "7 Rajab · 2:40 pm"
  2. ✓ صنّفتها نوف: الشحن · «تلقائي» / Classed by Noof: Shipping · "Automatic"
  3. ✓ استلمها فهد الشمري · «7 رجب · 3:05 م · العمليات» / Taken by Fahad Al-Shammari · "7 Rajab · 3:05 pm · Operations"
  4. ✓ خلص وقت الرد · «8 رجب · 2:40 م» / Response time ran out · "8 Rajab · 2:40 pm"
  5. **current `clock`** تصعّدت لعبدالله القحطاني · «تلقائي · 8 رجب 2:40 م» / Escalated to Abdullah Al-Qahtani · "Automatic · 8 Rajab 2:40 pm"

The Tickets list row still shows the owner as «فهد الشمري · العمليات» (§12.3).

---

## 7. Refund RF-0912 — `/bookings/refunds/[id]`

Frames: Finance view AR `1008:4583` / EN `1014:16436` · Support view AR `1008:5045` / EN `1014:17166` · 768 AR `1008:5534` / EN `1014:17921`.
Finance view is drawn signed in as **Reem (super admin)** (sidebar «ريم الحربي · مشرفة عامة», avatar «رح»). Support view = Sara (sidebar «سارة العنزي · الدعم», avatar «سع» / "SA").

### 7.1 Page top

| Reading order | Button | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Primary | Default | وافق على الاسترداد | Approve refund | `tick-circle` | alert 9.6 → toast 10.6 |
| Tab end | Outline **sm** | ارفض | Decline | `close-circle` | dialog 9.7 → toast 10.7 |

768: Round Primary `tick-circle` → Approve alert; Round ⋯ → Decline dialog.

### 7.2 Layout: Main 736 + Side 360 (heights 997 / 608)

**Main**
1. **Card · Header**: icon tile `money`; «استرداد جزئي لزيارة منزلية» / "Partial refund for a home visit"; meta «نورة العتيبي · طلبته سارة العنزي 8 رجب 11:20 ص» / "Noura Al-Otaibi · requested by Sara Al-Anazi 8 Rajab 11:20 am"; Badge **Warning** «بانتظار المالية» / "Waiting for finance".
2. (Support view only) **Info Alert** «المبلغ فوق سقف الدعم (500 ر.س)، فالموافقة عند المالية. تقدر تتابعه من هنا.» / "The amount is above the support ceiling (SAR 500), so finance approves it. You can follow it from here."
3. **Card · Ladder** «سلّم الموافقات» / "Approval ladder" (`RefundLadderCard level=2`):
   - Steps (reading order): تلقائي ✓ · الدعم ✓ · المالية (current, filled «3») · المدير المالي (outline «4») / Automatic · Support · Finance · Finance manager.
   - Rows:

| Label AR / EN | Value AR / EN |
|---|---|
| المستوى 1 · تلقائي / Level 1 · Automatic | لما يلغي المزود أو ما يحضر / When the provider cancels or doesn’t show |
| المستوى 2 · الدعم / Level 2 · Support | لين 500 ر.س / Up to SAR 500 |
| المستوى 3 · المالية / Level 3 · Finance | لين 2,000 ر.س · هنا الحين / Up to SAR 2,000 · here now |
| المستوى 4 · المدير المالي / Level 4 · Finance manager | فوق 2,000 ر.س / Above SAR 2,000 |

4. **Card · Refund details** «تفاصيل الاسترداد» / "Refund details":

| Label | Value |
|---|---|
| المبلغ المطلوب / Amount requested | 1,800 ر.س / SAR 1,800 |
| من أصل / Out of | 4,500 ر.س · HC-3307 / SAR 4,500 · HC-3307 |
| السبب / Reason | الفريق وصل متأخر ساعتين وما كمّل الفحص / The team was 2 hours late and didn’t finish the check-up |
| التذكرة / Ticket | `NB-T-2296` |
| يرجع إلى / Refunded to | بطاقة مدى · من 3 لين 5 أيام عمل / mada card · in 3 to 5 working days |

5. **Card · Provider fault** «على مين؟» / "Who pays?":
   - Choice Row Switch **On**: «غلطة المزود» · «ينخصم المبلغ من تسوية مستشفى طيبة يوم الأحد 11 رجب، ويطلع في كشف حسابه.» / "Provider at fault" · "The amount comes off Taiba Hospital’s settlement on Sunday 11 Rajab and shows in their statement."
   - Separator, rows: التسوية / Settlement `ST-1448-28` · الأحد 11 رجب / "ST-1448-28 · Sun 11 Rajab"; ينخصم من المزود / Deducted from provider 1,800 ر.س.

**Side**
- **Card · Patient** «المريضة» (feminine) / "Patient": الاسم نورة العتيبي · رقم المستخدم `U-20417` · الجوال `0551 420 214` · المزود / Provider «مستشفى طيبة · الرعاية المنزلية» / "Taiba Hospital · Home care".
- **Card · Activity** «السجل»:
  1. ✓ طلبته سارة العنزي · «8 رجب · 11:20 ص · الدعم» / Requested by Sara Al-Anazi · "8 Rajab · 11:20 am · Support"
  2. ✓ فوق سقف الدعم · «انتقل للمالية تلقائي» / Above the support ceiling · "Moved to finance automatically"
  3. **current `clock`** بانتظار موافقة المالية · «ماجد القرني» / Waiting for finance approval · "Majed Al-Qarni"
  4. future يرجع المبلغ للمريضة · «ونبلغها برسالة نصية وواتساب» / Money back to the patient · "We tell her by SMS and WhatsApp"

### 7.3 Support view (`1008:5045` / `1014:17166`)
- Both actions **State=Disabled**; Tooltip drawn open under the Primary: «توافق عليه المالية: المبلغ فوق 500 ر.س» / "Finance approves this: the amount is above SAR 500".
- Info Alert (7.2 item 2) between the header card and the ladder.
- The provider-fault **Switch is still drawn enabled** in the support view (§13).
- The sidebar shows the full nav with all badges (no role filtering drawn).

### 7.4 768 (`1008:5534` / `1014:17921`)
One column: Header → Ladder → Refund details → Provider fault → Patient → Activity. The ladder register at 768 shows **only the current label** («المالية» / "Finance") with markers (✓ ✓ 3 4); EN the same. No support-view 768 frame.

---

## 8. States (`1008:5936`)

### 8.1 No results — Bookings tab (AR `1008:5938` · EN `1014:18495`)
- Page top as §1.1, Bookings tab active.
- Search field shows the query «‏BK-49930» / "BK-49930"; count line «ما فيه نتائج للبحث» / "No results for this search".
- **No stats row and no table.** Empty in a 1120 × 368 card: icon `search-normal-1`; title «ما لقينا حجز بهالبحث» / "No booking matches this search"; body «تأكد من رقم الحجز، أو دوّر باسم المريض أو جواله.» / "Check the booking number, or search by patient name or mobile."; Outline `refresh` «امسح البحث» / "Clear search" → Bookings list.

### 8.2 Tickets all clear (AR `1008:6568` · EN `1014:19207`)
- Tickets tab active; search placeholder (no query); count «ما فيه تذاكر مفتوحة» / "No open tickets".
- **No stats, no SLA alert.** Empty: icon `tick-circle`; «ما فيه تذاكر مفتوحة» / "No open tickets"; «كل الشكاوى انحلّت. التذكرة الجديدة توصل هنا أول ما يفتحها مستخدم أو تحوّلها نوف.» / "Every complaint is resolved. New tickets show here as soon as a user opens one or Noof passes one on."; Outline `message-question` «افتح تذكرة» / "Open ticket" → dialog 9.1.

---

## 9. Dialogs (section `1009:6034`)

### 9.1 New ticket — Dialog 512 · AR `1009:6243` · EN `1014:19908`

| Part | AR | EN |
|---|---|---|
| Title / description | افتح تذكرة · التذكرة تاخذ مسؤول واحد ووقت رد من أول ما تنفتح | Open ticket · A ticket gets one owner and a response time from the moment it opens |
| Input · المستخدم / User (filled; a user picker) | نورة العتيبي · ‪U-20417‬ | Noura Al-Otaibi · U-20417 |
| Select · الحجز أو الطلب / Booking or order | ‏OR-11846 · طلب صيدلية | OR-11846 · Pharmacy order |
| Field row (reading order) Select · التصنيف / Class + hint | المزود · «نوف تقترحه من الوصف» | Provider · "Noof suggests it from the description" |
| … Select · وقت الرد / Response time | 48 ساعة | 48 hours |
| Select · المسؤول / Owner | سارة العنزي · الدعم | Sara Al-Anazi · Support |
| Textarea · الوصف / Description | الطلب وصل بدون الكريم المرطب، والمبلغ انخصم كامل. | The order came without the moisturising cream, and she was charged in full. |
| Buttons | إلغاء · **افتح التذكرة** | Cancel · **Open ticket** |

→ toast 10.1. No channel block (the user is not messaged on open).

### 9.2 Reassign — Dialog 512 · AR `1009:6522` · EN `1014:19995`

| Part | AR | EN |
|---|---|---|
| Title / description | غيّر المسؤول · ‏NB-T-2304 · طلب صيدلية وصل ناقص | Reassign · NB-T-2304 · Pharmacy order arrived incomplete |
| Input disabled · المسؤولة الحين / Current owner | سارة العنزي · الدعم | Sara Al-Anazi · Support |
| Select · المسؤول الجديد / New owner | **ريم السبيعي · الدعم** | Reem Al-Subaie · Support |
| Textarea · ملاحظة للمسؤول الجديد / Note for the new owner | الصيدلية وافقت تتحمّل قيمة الكريم. باقي الاسترداد وإبلاغ نورة. | The pharmacy agreed to cover the cream. Left: the refund and telling Noura. |
| Hint | وقت الرد ما يتغيّر: باقي 5 ساعات. | The response time stays the same: 5 hours left. |
| Buttons | إلغاء · **غيّر المسؤول** | Cancel · **Reassign** |

→ toast 10.2. Reassign keeps `dueAt`.

### 9.3 Escalate — Dialog 512 · AR `1009:6643` · EN `1014:20054`

| Part | AR | EN |
|---|---|---|
| Title / description | صعّد التذكرة · ‏NB-T-2304 · طلب صيدلية وصل ناقص | Escalate ticket · NB-T-2304 · Pharmacy order arrived incomplete |
| Select · صعّدها إلى / Escalate to | نوال الحربي · قائدة الدعم | Nawal Al-Harbi · Support lead |
| Select · السبب / Reason | تحتاج قرار استرداد | Needs a refund decision |
| Textarea · ملاحظة / Note | المستخدمة طلبت تعويض فوق قيمة الصنف. | The user asked for compensation above the item’s value. |
| Hint | تصير هي المسؤولة، ونبلغ سارة العنزي. | She becomes the owner, and we tell Sara Al-Anazi. |
| Buttons | إلغاء · **صعّد التذكرة** | Cancel · **Escalate ticket** |

→ toast 10.3 (Warning). Not destructive.

### 9.4 Resolve ticket — Dialog 512 · AR `1009:6760` · EN `1014:20107`

| Part | AR | EN |
|---|---|---|
| Title / description | حلّ التذكرة · ‏NB-T-2304 · نورة العتيبي | Resolve ticket · NB-T-2304 · Noura Al-Otaibi |
| Select · الحل / Resolution | رجّعنا قيمة الصنف | Item value refunded |
| Textarea · رسالة للمستخدمة / Message to the user | هلا نورة، رجّعنا لك 62 ر.س قيمة الكريم، توصلك خلال 3 لين 5 أيام عمل. نعتذر عن الإزعاج. | Hi Noura, we refunded SAR 62 for the cream. It reaches you in 3 to 5 working days. Sorry for the trouble. |
| Legend | أرسلها عبر | Send by |
| Channels | SMS ✓ · WhatsApp ✓ · Email ☐ · Nabdi app ✓ | same |
| Hint | نسألها بعدها عن رضاها عن الحل. | We then ask her how happy she is with the fix. |
| Buttons | إلغاء · **حلّ وأبلغها** | Cancel · **Resolve and tell her** |

→ toast 10.4. No «ما نرسل … بس» caption in this dialog.

### 9.5 Request refund — Dialog 512 · AR `1009:6912` · EN `1014:20201`

| Part | AR | EN |
|---|---|---|
| Title / description | اطلب استرداد · ‏OR-11846 · طلب صيدلية · 186 ر.س | Request refund · OR-11846 · Pharmacy order · SAR 186 |
| Field row (reading order) Input · المبلغ / Amount + hint | 62 ر.س · «الحد الأعلى 186 ر.س» | SAR 62 · "Up to SAR 186" |
| … Select · السبب / Reason | صنف ما وصل | Item missing |
| Choice Row Switch On | غلطة المزود · «ينخصم من تسوية صيدليات الريحان يوم الأحد 11 رجب.» | Provider at fault · "Comes off Al Rayhan Pharmacies’ settlement on Sunday 11 Rajab." |
| Info Alert «Ladder note» | المبلغ تحت سقف الدعم (500 ر.س)، فينعتمد على طول ويرجع لبطاقة نورة. | The amount is under the support ceiling (SAR 500), so it is approved straight away and goes back to Noura’s card. |
| Buttons | إلغاء · **اعتمد الاسترداد** | Cancel · **Approve refund** |

→ toast 10.5. Amount uses the DS amount input (`nabdi` money field), not a native input. Above 500 the alert/primary must change (gap).

### 9.6 Approve refund — AlertDialog 440 · AR `1009:7066` · EN `1014:20274`

| Part | AR | EN |
|---|---|---|
| Title | توافق على استرداد 1,800 ر.س؟ | Approve a SAR 1,800 refund? |
| Description | يرجع لبطاقة نورة العتيبي خلال 3 لين 5 أيام عمل، وينخصم من تسوية مستشفى طيبة يوم الأحد 11 رجب. يتسجّل في سجل التدقيق باسمك. | It goes back to Noura Al-Otaibi’s card in 3 to 5 working days and comes off Taiba Hospital’s settlement on Sunday 11 Rajab. It is logged in the audit log under your name. |
| Buttons | رجوع · **وافق على الاسترداد** | Back · **Approve refund** |

→ toast 10.6.

### 9.7 Decline refund — Dialog 512, **destructive** · AR `1009:7148` · EN `1014:20298`

| Part | AR | EN |
|---|---|---|
| Title / description | ترفض الاسترداد؟ · ‏RF-0912 · 1,800 ر.س · نورة العتيبي | Decline the refund? · RF-0912 · SAR 1,800 · Noura Al-Otaibi |
| Select · السبب / Reason | الزيارة اكتملت حسب تقرير الفريق | The visit was completed per the team’s report |
| Textarea · ملاحظة للدعم / Note to support | التقرير فيه الفحص كامل مع توقيع المريضة. اعرضوا عليها 200 نقطة تعويض عن التأخير. | The report shows a full check-up signed by the patient. Offer her 200 points for the delay. |
| Hint | نبلغ سارة العنزي، وترد على نورة من التذكرة. يتسجّل في سجل التدقيق. | We tell Sara Al-Anazi, who replies to Noura from the ticket. It is logged in the audit log. |
| Buttons | رجوع · **ارفض الاسترداد** (Destructive) | Back · **Decline refund** |

→ toast 10.7.

### 9.8 Message patient (BK-48172) — Dialog 512 · AR `1009:7263` · EN `1014:20346`

| Part | AR | EN |
|---|---|---|
| Title / description | راسل المريض · عبدالرحمن الزهراني · ‪BK-48172‬ | Message patient · Abdulrahman Al-Zahrani · BK-48172 |
| Textarea · الرسالة / Message | هلا عبدالرحمن، نعتذر عن إلغاء موعدك. رجّعنا المبلغ كامل، وتقدر تحجز موعد ثاني من التطبيق. | Hi Abdulrahman, sorry your appointment was cancelled. We refunded you in full, and you can book another slot in the app. |
| Legend | أرسلها عبر | Send by |
| Channels | SMS ✓ · WhatsApp ✓ · Email ☐ · Nabdi app ✓ | same |
| Caption | ما نرسل للمريض عبر التطبيق بس، دايم معه قناة ثانية. | We never message a patient by the app alone. There is always a second channel. |
| Buttons | إلغاء · **أرسل الرسالة** | Cancel · **Send message** |

→ toast 10.8. No subject field, no contacts shown (masked contacts per §6g are a code add, as in Wave 3).

### 9.9 Message patient (OR-11846) — AR `1013:6224` · EN `1014:20640`
Same layout as 9.8. Description «نورة العتيبي · ‪OR-11846‬» / "Noura Al-Otaibi · OR-11846". Message «هلا نورة، وصلتنا ملاحظتك عن الكريم الناقص. الصيدلية بتتحمّل قيمته، وبنرجّع لك المبلغ اليوم.» / "Hi Noura, we got your note about the missing cream. The pharmacy will cover it, and we’ll refund you today." → toast 10.12. Caption label «نافذة · راسل المريضة · OR-11846» (canvas caption only).

---

## 10. Toasts (AR `1009:7437`–`1009:7669` + `1013:6276`; EN `1014:20431`–`1014:20624` + `1014:20725`)

| # | Follows | AR / EN id | Tone | AR | EN |
|---|---|---|---|---|---|
| 10.1 | 9.1 New ticket | `1009:7437` / `1014:20431` | Success | فتحنا التذكرة NB-T-2318 · المسؤولة سارة العنزي · وقت الرد 48 ساعة | Ticket NB-T-2318 opened · Owner Sara Al-Anazi · 48-hour response time |
| 10.2 | 9.2 Reassign | `1009:7459` / `1014:20458` | Success | صارت التذكرة عند ريم السبيعي · أبلغناها برسالة داخلية | Ticket now with Reem Al-Subaie · We told her with an internal message |
| 10.3 | 9.3 Escalate | `1009:7487` / `1014:20474` | **Warning** | صعّدنا التذكرة لنوال الحربي · صارت هي المسؤولة | Ticket escalated to Nawal Al-Harbi · She is now the owner |
| 10.4 | 9.4 Resolve | `1009:7509` / `1014:20501` | Success | حلّينا التذكرة وأبلغنا نورة · برسالة نصية وواتساب والتطبيق | Ticket resolved and Noura told · By SMS, WhatsApp and the app |
| 10.5 | 9.5 Request refund | `1009:7531` / `1014:20517` | Success | اعتمدنا استرداد 62 ر.س · RF-0915 · على حساب صيدليات الريحان | SAR 62 refund approved · RF-0915 · charged to Al Rayhan Pharmacies |
| 10.6 | 9.6 Approve | `1009:7553` / `1014:20533` | Success | وافقنا على استرداد 1,800 ر.س · ينخصم من تسوية طيبة 11 رجب · في سجل التدقيق | SAR 1,800 refund approved · Off Taiba’s 11 Rajab settlement · in the audit log |
| 10.7 | 9.7 Decline | `1009:7581` / `1014:20549` | **Info** | رفضنا الاسترداد · أبلغنا سارة العنزي ترد على نورة | Refund declined · We told Sara Al-Anazi to reply to Noura |
| 10.8 | 9.8 Message (BK) | `1009:7603` / `1014:20576` | Success | أرسلنا رسالتك لعبدالرحمن · برسالة نصية وواتساب والتطبيق | Message sent to Abdulrahman · By SMS, WhatsApp and the app |
| 10.9 | Send reply | `1009:7625` / `1014:20592` | Success | أرسلنا ردّك لنورة · برسالة نصية وواتساب والتطبيق | Reply sent to Noura · By SMS, WhatsApp and the app |
| 10.10 | Internal note | `1009:7647` / `1014:20608` | Success | حفظنا الملاحظة الداخلية · تشوفها فرق نبضي بس | Internal note saved · Only Nabdi teams can see it |
| 10.11 | Export | `1009:7669` / `1014:20624` | Success | جهّزنا ملف الحجوزات · `bookings-1448-07-08.xlsx` | Bookings file ready · bookings-1448-07-08.xlsx |
| 10.12 | 9.9 Message (OR) | `1013:6276` / `1014:20725` | Success | أرسلنا رسالتك لنورة · برسالة نصية وواتساب والتطبيق | Message sent to Noura · By SMS, WhatsApp and the app |

The channel line ("By SMS, WhatsApp and the app") must follow the channels actually ticked (Email added when ticked). Names follow the record's patient (first name).

---

## 11. Seed deltas (Figma vs `src/data/seed/*`) and DS mapping

### 11.1 Bookings (`bookings.js`)
Lists: every row on the 4 tabs matches the seed (ids, names, services, providers, times, amounts, statuses) ✓. Badge mapping to add: confirmed → **Success** (WAVE1 said default badge; Figma is Success), attended → Info, providerCancelled → Destructive, noShow → Secondary, onTheWay → Info, late (home) → Warning «متأخرة 20 دقيقة», scheduled → Secondary, completed → Success, incomplete → Warning, late (pharmacy) → Destructive «متأخر», shipping → Info, delivered → Success. Keep BK-48211 = Dentistry SAR 350 on 10 Rajab (Wave 3 decision; the list draws it this way too).

BK-48172 detail — missing fields: service detail «كشف عظام مع أشعة» / "Orthopaedic visit with X-ray", doctor «د. ماجد الحارثي» / "Dr. Majed Al-Harthi", branch «فرع العليا» / "Al Olaya", channel app («تطبيق نبضي»), payment method mada via MyFatoorah, commission 13,500 halalas (10%), activity times (booked 3 Rajab 21:12, paid 21:13, cancelled 7 Rajab 14:10 with reason «الطبيب اعتذر» / "doctor unavailable", refunded 14:11, notified SMS + WhatsApp).

OR-11846 detail — missing: branch «فرع الياسمين» / "Al Yasmin"; 4 item lines (Panadol 48, Vitamin D 58, Cetaphil 62 missing, wipes 18; free delivery); carrier OTO, waybill `OTO-77120458`, left 6 Rajab 16:05, delivered 19:20 received by Noura; prepared 15:40; reported 20:02; delivery address «الرياض · الياسمين».

OR-11851 — linked to NB-T-2309 ✓; «متأخر يومين» meta.

### 11.2 Tickets (`bookings.js` tickets)
- **NB-T-2304**: seed `opened` 6 Rajab **21:30** (so 48 h → due 8 Rajab 21:30 = 5 h left at 16:30). Figma: opened **20:02**, ends **8 Rajab 20:02**, and still says «باقي 5 ساعات» (true value at 16:30 = 3 h 32 min → «باقي 3 ساعات»). See §12.1.
- NB-T-2304 thread: 4 messages (user 6 Rajab 20:02 app, Noof 20:02, Sara internal note 7 Rajab 10:15, provider 7 Rajab 11:30) — no `messages` field in seed. Trail: taken by Sara 7 Rajab 10:10. Source channel «من التطبيق».
- **NB-T-2309**: seed opened 6 Rajab 15:50 (48 h, due 8 Rajab 15:50 = 40 min over), owner AD-02 Fahad, `escalatedTo: 'AD-03'` (Nawal), escalatedAt 15:50. Figma: opened **7 Rajab 14:40 via WhatsApp**, agreed time **24 h**, taken by Fahad 7 Rajab 15:05, ran out **8 Rajab 14:40**, escalated **automatically to «عبدالله القحطاني · قائد العمليات» / "Abdullah Al-Qahtani · Operations lead"** — not an admin in `admins.js`. Figma's 14:40 + "40 min over" also disagree with 16:30 (true: 1 h 50 min over). Thread: user 7 Rajab 14:40 WhatsApp + Noof 14:41.
- New ticket id: toast 10.1 says **NB-T-2318**, which is already a seeded ticket («الدواء وصل بدون تبريد»). Generate the next free id (NB-T-2327 with the current seed).
- `dueAt` per ticket needs an `slaHours` field (48 default, 24 drawn on NB-T-2309; New ticket offers a Select).
- Reassign target **«ريم السبيعي · الدعم» / "Reem Al-Subaie · Support"** is not in `admins.js` (support = Sara AD-07, Nawal AD-03). Add a fictional support admin or map to another seeded one.
- Nawal's title in seed «الدعم · قائدة الفريق» / "Support · team lead"; Figma here «قائدة الدعم» / "Support lead".
- Ticket owner label in the list: «فهد الشمري · العمليات» / EN "Fahad Al-Shammari · **Ops**" (1440) vs "· Operations" (768); «ماجد القرني · المالية» / "Majed Al-Qarni · Finance". Use admin `title` (EN 1440 abbreviation "Ops" is a Figma inconsistency).
- NB-T-2296 is linked to RF-0912 in Figma («التذكرة NB-T-2296»), but in the seed NB-T-2296 is a resolved shipping ticket for U-15207 («ما وصلني رابط التتبع»). See §12.2.

### 11.3 Refunds (`finance.js`)
- **RF-0912**: seed `requestedAt` 7 Rajab 12:20 → Figma **8 Rajab 11:20**; requestedBy AD-07 ✓; level 2 (finance) ✓; amount 1,800 of 4,500 ✓; chargedTo provider ✓; ST-1448-28 ✓. Missing: reason detail «الفريق وصل متأخر ساعتين وما كمّل الفحص» / "The team was 2 hours late and didn’t finish the check-up" (the seed `reason` = the header title «استرداد جزئي لزيارة منزلية» ✓), `ticketId: 'NB-T-2296'` (see §12.2), refund method «بطاقة مدى» / "mada card", pending approver Majed (AD-04) for the activity line. Provider shown «مستشفى طيبة · الرعاية المنزلية» / "Taiba Hospital · Home care" on the page (seed providerName «مستشفى طيبة»); the switch copy and alert say «مستشفى طيبة» / "Taiba Hospital".
- **RF-0915**: seed has it **already approved** (6 Rajab 22:05, 62 SAR, OR-11846, ST-1448-28). Figma's Request refund flow on OR-11846 **creates** RF-0915 (toast 10.5), and the ticket thread (7 Rajab) still says the refund is pending. See §12.4.
- **RF-0908**: seed requestedAt/decidedAt 7 Rajab **15:40**; Figma activity says refunded **7 Rajab 14:11**.
- New refund ids: request flow → next free RF id (Figma shows RF-0915).

### 11.4 Users / patients
- U-19866 Abdulrahman: Figma mobile `0567 230 118`; seed masked `+966 56 ••• 1934` (generated full number keeps 1934). Align the seed or accept the generated one.
- U-20417 Noura mobile `0551 420 214` ✓ (user-profiles). Address «الرياض · الياسمين» ✓ (district Al Yasmin).

### 11.5 Aggregates
All [P] list stats match `aggregates.json` ✓ except the EN caption «من تأكيد الطلب» → Figma EN "**From confirmation**" (aggregates has "From order confirmation"). EN stat label "Past SLA" for «متأخرة» on Home visits and Pharmacy (messages, not aggregates).

### 11.6 Code: what each block maps to; what is missing
| Block | Existing part | Missing / to add |
|---|---|---|
| List page tops, filters, stats, tables, 768 cards | page-top, `nabdi/filter-bar`, `nabdi/stat-card`, `nabdi/data-table`, Users/Providers card + ShowMore | — |
| SLA badges + texts | `ops/SlaBadge`, `useSlaText` | EN wording "5 hours left" / "9 hours left" / "40 min over" (code "5 h left"); OR card keeps "5 h left" (§12.6) |
| Record header, info rows, linked items | `flow/RecordHeaderCard`, `InfoRows/InfoCard`, `SeparatedList` | header with **two** badges (ticket) — check RecordHeaderCard takes a badge slot node |
| Timelines | `ops/ActivityTimelineCard` | needs "current = clock" + "future = empty dot" states per step (BK all done; OR/RF/tickets have current + future) |
| Thread + composer | `ops/TicketThread`, `TicketMessage`, `ReplyComposer`, `TicketStatusBadges`, `EscalationAlert` | — (Avatar initials for Noof «نف»/NF and provider «صر»/AR) |
| Refund ladder | `flow/RefundLadderCard` + `refundLevel()` | 768 current-label-only mode (`compactLabels` exists, check it hides done/future labels in both locales) |
| Support view | `flow/RoleBlocked` / `ActionGroup` + `disabledReason` tooltip | — |
| Provider-fault switch | `nabdi/choice-row` | — |
| Channels in dialogs and composer | `ops/ChannelChoices`, `SendToUserDialog` | caption must say «للمريض» / "a patient" in Message patient (code default says "a user"); Resolve dialog has no caption |
| Request refund amount | DS amount input (Wave 3 points/charity limit field) | max = order amount, ladder alert switches with amount |
| Empty states | `ui/empty` | — |
| Refund/settlement ties | `lib/domain/refunds.js`, `settlement.js` | approve → refund status `approved`, add to ST-1448-28 Taiba line (already includes RF-0912 1,800 in drawn totals; see §12.5) |

---

## 12. Conflicts: Figma vs brief, log, seed, earlier waves (Figma wins on screen)

1. **NB-T-2304 SLA clock.** Figma: opened 6 Rajab 8:02 pm, 48 h, ends 8 Rajab 8:02 pm, «باقي 5 ساعات». At the demo clock (8 Rajab 4:30 pm) that is 3 h 32 min → «باقي 3 ساعات». The seed shifted `opened` to 21:30 to keep "5 h". Pick one: keep the seed (5 h left, but then «ينتهي 8 رجب · 9:30 م» and «فتحتها 6 رجب · 9:30 م», and OR-11846's «بلّغت … 8:02 م» no longer matches), or use 20:02 and show the computed «باقي 3 ساعات». The texts must all come from `dueAt` either way. Recommend: opened 20:02 (matches order, thread, trail) and accept the computed «3 ساعات»; report to design.
2. **RF-0912 ticket NB-T-2296**: Figma links RF-0912 to NB-T-2296; the seed's NB-T-2296 is an unrelated resolved shipping ticket (U-15207). Either renumber the seed's tracking-link ticket and add NB-T-2296 as Noura's home-visit complaint (HC-3307, team 2 h late), or show the seed ticket. Noura's Complaints tab (Wave 3) lists only NB-T-2304 / NB-T-2231 / NB-T-1988 — no HC-3307 complaint, so a new NB-T-2296 would make her Complaints tab longer than drawn.
3. **NB-T-2309 escalation.** Figma: 24 h SLA, opened 7 Rajab 2:40 pm, escalated automatically to **Abdullah Al-Qahtani (operations lead)**, not to Nawal; "40 min over" while 2:40 pm → 4:30 pm is 1 h 50 min. Seed: 48 h from 6 Rajab 3:50 pm, escalatedTo Nawal. Brief §6e: "Escalate → the support lead (Nawal)" — that is the **manual** Escalate dialog (9.3 ✓); auto-escalation goes to the **team lead of the owner's team** (list alert «لقائد الفريق»). Abdullah Al-Qahtani is not in the admin team (10 admins). Also the Tickets list still shows owner «فهد الشمري» while the detail says the owner now is Abdullah.
4. **RF-0915 already exists** in the seed (approved 6 Rajab, part of ST-1448-28 refunds 9,420 and the Finance refunds list «اعتمده الدعم»), yet OR-11846's «اطلب استرداد» creates RF-0915 in Figma, and the ticket thread on 7 Rajab says the refund is still to come. Either drop RF-0915 from the seed (then the Finance list and ST-1448-28 totals move by 62.00 until the demo runs it) or keep it and make Request refund show "already refunded". Wave 5 numbers (§6c) depend on this; recommend keeping RF-0915 out of the seed only if Finance totals are recomputed — otherwise keep it and disable Request refund with a note. Lead decides.
5. **RF-0912 timing**: requested 8 Rajab 11:20 (Figma) vs 7 Rajab 12:20 (seed). ST-1448-28 already deducts RF-0912's 1,800 from Taiba (brief §6c worked example) while RF-0912 is still "waiting for finance" — approval doesn't change the settlement numbers; decline should remove it (net +1,800 for Taiba). Flag for Wave 5.
6. **EN SLA wording**: list/tickets/response rows say "5 hours left", "9 hours left", "1 day left", "40 min over", "40 minutes" (Over by); OR-11846 linked-ticket card says "**5 h left**". Code `portal.ops.sla` says "{n} h left". AR is consistent («باقي 5 ساعات»).
7. **EN labels that differ between 1440 and 768**: BK-48172 badge "Provider cancelled" (list 1440) vs "Cancelled by provider" (768 card + detail header); owner "Fahad Al-Shammari · Ops" (1440) vs "· Operations" (768).
8. **Confirmed badge** is Success in Figma (WAVE1_MAP §8.18 said default).
9. **Escalate on an escalated ticket** and **Reassign** are drawn enabled on NB-T-2309; no rule for re-escalating.
10. **Feminine/masculine labels** are hard-coded to the sample: «المسؤولة» (Sara), «المسؤول الحين» (Abdullah), «المريضة» (RF-0912 Patient card) vs «المريض» (BK/OR cards — OR-11846 is Noura and still says «المريض»), «رسالة للمستخدمة», «حلّ وأبلغها», «تصير هي المسؤولة», «أبلغناها». Gender must come from the person record.
11. **Gregorian inside Arabic**: «16 ديسمبر 2026» (Arabic month name), against brief §6a ("Latin-only «17 Dec 2026»"). Same as WAVE1 §8.4; Figma wins.
12. **Refund to "mada card"** and "MyFatoorah" are text only (rule 12 ✓).
13. **HC-3307 row → RF-0912** directly. No home-visit detail page exists; other home-visit rows have no target.
14. **Request refund alert** «فينعتمد على طول» matches brief §6c (support ≤ 500 approved at once) ✓; Request refund from the ticket page (NB-T-2304) and from OR-11846 use the same dialog.
15. **Resolve** has 4 channels with Email off; brief §6e says "SMS + WhatsApp + app (email optional)" ✓. Message patient caption is "patient", not "user".
16. **Support view sidebar** shows Finance, Supply, Banners etc. with badges; brief §6i says pages a role can't open are hidden. Code wins on the sidebar (roles.js); report.
17. **Column heights** are not equal (column stacks) on every detail page; equal heights hold for stat rows and 768 cards only (same as Wave 3 §12.16).
18. **NB-T-2309 has no Request refund** in its linked order card (NB-T-2304 has one). Keep as drawn (shipping-late ticket).
19. Wave 3 consistency kept: BK-48211 Dentistry 350 · OR-11820 2 items 118 delivered · HC-3307 Taiba home care 4,500 with RF-0912 · OR-11846 incomplete with NB-T-2304 — all four match the Wave 4 frames ✓.

## 13. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Lists
- Row targets for all other rows (only BK-48172, HC-3307→RF-0912, OR-11846, NB-T-2304, NB-T-2309 are wired). Proposal: every BK row opens the BK-48172 layout with its own data; OR rows the OR-11846 layout; HC rows → no detail (or the BK layout); ticket rows the NB-T-2304 layout.
- Row ⋯ menus (content not drawn). 768 ⋯ menu content on lists (Export) and details (Message / Escalate / Reassign / Decline).
- Home visits and Pharmacy 768 frames; Tickets 768 has no SLA alert and no Show more.
- Select option lists: cities, statuses per tab, class (provider · shipping · payment · Noof), response time (only «48 ساعة» drawn), owner list, escalate reasons (only «تحتاج قرار استرداد»), resolution options (only «رجّعنا قيمة الصنف»), refund reasons (only «صنف ما وصل»), decline reasons (only one).
- No results for Home visits / Pharmacy / Tickets (copy only for bookings), Loading/Error states (reuse Wave 2/3 patterns).
- Export filename should follow the tab (`bookings-1448-07-08.xlsx` is drawn for all tabs).

Tickets
- New ticket from a detail page (BK-48172 Primary): prefill with that booking/user (dialog drawn with Noura/OR-11846 only). New ticket id = next free NB-T id (§11.2).
- After Resolve: ticket status resolved — no resolved ticket frame (badge «محلولة»?, composer hidden?), Tickets list count/stat update, Noura's Complaints tab row → «مغلقة».
- After Escalate: Nawal becomes owner; header badge «متصعّدة», Escalation alert copy for a manual escalation (drawn copy is the automatic one), trail step text.
- After Reassign: owner row and trail step («استلمتها ريم السبيعي»?) not drawn.
- Reply/note added to the thread: staff reply bubble (Nabdi staff message) not drawn; the note bubble style is drawn (Sara).
- Validation: empty reply / note (code has messages), at least one text channel.
- SLA auto-escalation trigger when `dueAt` passes during the demo (who becomes owner for each team).
- Disabled channel with reason (no email on file) — Noura has an email; Abdulrahman's email is unknown.

Refunds
- Request refund above 500 (alert + primary «أرسل للمالية»?) and above 2,000; amount validation (> 0, ≤ order total).
- After Approve: status badge, ladder all done, activity step, Finance list/ST-1448-28 link; after Decline: Destructive «مرفوض» badge, decline reason row. None drawn.
- Finance-role view (Majed) vs super admin: drawn as super admin; finance manager view for RF-0914 (level 4) not drawn.
- Provider-fault switch in the support view: drawn enabled; propose disabled with the same role tooltip.
- RF-0908 (auto) detail page, links from BK-48172 Payment «RF-0908» and the activity step: not wired.
- Links to user profile (U-19866 / U-20417) from Patient cards: not wired.
- Audit entries: Approve and Decline say «يتسجّل في سجل التدقيق»; Request refund (support level) and ticket actions do not — propose audit for approve/decline only.

## 14. Frames not read

- Read in full (AR + EN): every frame in the task list, every dialog and toast, the state frames and the canvas captions only where noted.
- Screenshots taken (visual check): NB-T-2304 AR `1007:3656`, RF-0912 support view AR `1008:5045`, BK-48172 AR `1004:2858`. Bookings list `1003:54`, OR-11846 `1004:3678` and RF-0912 finance `1008:4583` were checked from the structure dumps only (same patterns as the screenshotted frames). `get_design_context` was not used (no code generation needed; structure, variants and copy came from the dumps).
- Not read in detail: AR/EN canvas captions (`1003:3284`… / `1014:20741`–`1014:20766`), icon wraps inside Empty, the sidebar contents (shell, already coded), the "Link / Appointments" sidebar reactions (they go to the Bookings tabs).
- EN dialogs were read as text + variants only (structure identical to AR).

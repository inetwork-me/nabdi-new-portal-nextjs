# Wave 3 Users + Charities — Figma map

Read-only extraction from file A `00DD9W3Jfe3TQPJLWTzfwU`, page «Users & charities» `2:4`, for coding Wave 3. Nothing in Figma was edited.

Rules used (same as WAVE1_MAP / WAVE2_MAP):
- Copy is word for word. Noura Details `31:6348` was read with `get_design_context`. Every other frame was read with a **read-only** `use_figma` text and structure dump: the text in layer order, the component set + variant for each instance, and the Iconsax icon names. That was cheaper than 45 design-context calls. No writes were made. AR and EN twins were both read.
- Node ids come from these dumps and match the design log and brief §5c.
- **Figma wins over the brief.** Conflicts are in §12, gaps in §13 and unread frames in §14.
- The shell (sidebar, header with breadcrumb + search pill + language switch + avatar «رح»/"RH") is already coded. Here I list only the breadcrumb tail for each page.
- **Reading order.** Figma AR frames lay out children left→right in code order. Every list below gives the **reading order** (AR right→left, EN left→right). In AR page tops the Tabs sit on the right and the action group sits on the left. Inside the group the Primary is rightmost, then the Secondary, then the Outline "Tab end". Dialog footers: Secondary · Primary, with the Primary rightmost in AR and last in EN.
- "Leads to" lines come from the design log (Wave 3 Choices / Not wired), the brief and the frame names. `get_interaction_context` was not used.

Sections: 0 Shared patterns · 1 Users list · 2 Noura profile · 3 Charities list · 4 Request CHR-0031 · 5 Wasl profile · 6 List states · 7 Users dialogs · 8 Users toasts · 9 Charities dialogs · 10 Charities toasts · 11 Seed deltas · 12 Conflicts · 13 Gaps · 14 Frames not read.

---

## 0. Shared patterns on page 2:4

| Figma part | Variant seen | Code (existing DS) |
|---|---|---|
| Page top "Tabs row": Tabs + Page actions | Tabs `Style=Segmented,Size=default`; actions = Button Outline sm ("Tab end") + Button Default (Primary); 768: Icon Button Outline Round (⋯ `more`) + Icon Button Default Round | page-header pattern already coded (Wave 1/2) |
| Filter bar | `Filter Bar Variant=Desktop`: Search Input Group (+ Kbd ⌘K) · Select «كل المدن» · Select «كل الأوضاع» · Outline «مسح الفلاتر» (icon `refresh`) · result-count line. 768 `Variant=Mobile`: square Outline icon button (filters) + search only | `nabdi/filter-bar`, `growth/ProvidersFilterBar` |
| Stat Card | `Trend=Neutral` (Up on «نشطون هالشهر» and «مدفوع للمزودين»); 4 per row equal 268 × 162 at 1440; 2 × 2 at 768 | `nabdi/stat-card`, `growth/StatCardsRow` |
| Table | `Table Row Type=Header` + `Type=Row`; the last cell is a ⋯ Icon Button (Ghost square sm, icon `more`) on the Users, Charities, Noura-bookings and Wasl-cases rows. **No ⋯** on the Points ledger and Change log rows | `nabdi/data-table`, `growth/ProvidersTable`, `ProviderRowMenu` |
| 768 list cards | 2 columns, each card 320 × 248: name + meta + Badge, icon tile 40, separator, 3 icon "Line" rows, bottom spacer (equal heights) | `growth/ProviderCards` |
| Show more | Outline default, icon `arrow-down-2` | `growth/ShowMoreRow` |
| Info rows | label (muted Body sm) on the start side, value (Label sm) on the end side, 44 px rows. Numbers and emails in Inter, LTR | `flow/InfoRows`, `InfoCard` |
| Record header card | Avatar/icon tile 48 · name (Title 18) · meta (Body sm muted) · Badge on the end side · separator · info rows | `flow/RecordHeaderCard` |
| Timeline | 24 px primary dot with `tick-circle` 14 + 2 px primary line; the pending step uses a `clock` dot | `ops/ActivityTimeline(Card)` |
| Row lists with separators (family, tickets, documents) | 40 px soft icon tile + title (Label 16) + description (Body sm muted) | `flow/SeparatedList` |
| Alert | `Alert Variant=Info` (icon `info-circle`) / `Variant=Success` | `ui/alert` |
| Badge | always `Style=Soft` | `ui/badge` |
| Empty | DS Empty in a 1120 × 368 card, icon in a wrap + title + body + Outline button | `ui/empty` |
| Dialog | 512 wide, Header (title + description + Close Icon Button Ghost sm), Body "Fields", Footer | `nabdi/responsive-dialog` |
| Alert dialog | 440 wide, no close button | `ui/alert-dialog` |
| Toast | `Toast Tone=Success / Warning / Info`, 360 × 76 (EN 68), round soft icon (`tick-circle` / `danger` / `info-circle`), title + description, no action | `ui/sonner` + `nabdi/notify.js` |
| Channel checkboxes | `Choice Row Control=Checkbox` in one horizontal row | `ops/ChannelChoices` (users), Choice Row (`nabdi/choice-row`) for charity channels |
| Setting switch | `Choice Row Control=Switch` (title + description) | `nabdi/choice-row` + `ui/switch` |
| Date Field | `Calendar=Hijri,Display=Short`, Gregorian in the field hint | `nabdi/date-field` + `nabdi/date-picker` |

Stat icons are Iconsax linear, shown in a 36 px primary-soft tile.

---

## 1. Users list — `/users?tab=all|active|blocked`

Frames: AR All `30:4376` (content `30:4645`) · Active `30:5261` · Blocked `30:5963` · All 768 `30:6594`. EN `42:12362` · `42:13623` · `42:14633` · 768 `42:15509`.
Breadcrumb: «الرئيسية › المستخدمون» / "Home › Users" (already in WAVE1_MAP §4.2).

### 1.1 Page top

| Part | AR | EN | Notes |
|---|---|---|---|
| Tabs | الكل · نشطون · محظورون | All · Active · Blocked | No counts on the tabs |
| Tab end (Outline sm, icon `export`) | صدّر | Export | → toast 8.6 |
| Primary (Default, icon `sms`) | راسل مجموعة | Message a group | → dialog 7.4 |
| Search placeholder | دوّر بالاسم أو الجوال أو رقم المستخدم | Search by name, mobile or user no. | |
| Selects | كل المدن · كل الأوضاع | All cities · All statuses | No option lists are drawn |
| Clear | مسح الفلاتر | Clear filters | |
| Count line, All / Active / Blocked | 48,210 مستخدم / 12,486 نشط هالشهر / 7 محظورين | 48,210 users / 12,486 active this month / 7 blocked | |

### 1.2 Stats (same on all 3 tabs; reading order)

| # | Label AR / EN | Value | Caption AR / EN | Icon | Trend |
|---|---|---|---|---|---|
| 1 | كل المستخدمين / All users | 48,210 | في 33 مدينة / In 33 cities | `profile-2-user` | Neutral |
| 2 | نشطون هالشهر / Active this month | 12,486 | زاد 6% عن الشهر اللي فات / Up 6% vs last month | `tick-circle` | **Up** |
| 3 | جدد هالأسبوع / New this week | 1,042 | من التطبيق 81% / 81% from the app | `user-add` | Neutral |
| 4 | محظورون / Blocked | 7 | آخرهم 2 رجب / Latest on 2 Rajab | `lock` | Neutral |

### 1.3 Table (All `30:5071` 6 rows · Active `30:5809` 5 rows · Blocked `30:6511` 2 rows)

Columns, reading order: المستخدم · الحجوزات · آخر نشاط · الوضع · النقاط · ⋯ / User · Bookings · Last active · Status · Points.
On the Blocked tab the 3rd column becomes «حُظر في» / "Blocked on".
- User cell: Avatar `Type=Initials,Size=sm` + name + meta «‏U-20417 · الرياض» / "U-20417 · Riyadh". The AR meta starts with RLM and the id stays LTR.
- Points: «1,240 نقطة» / "1,240 pts".
- Status badge: نشط / Active = **Success** · جديد / New = **Info** · محظور / Blocked = **Destructive**.
- Rows (All): U-20417, U-17320, U-19866, U-21003, U-20951, U-18742. These are the same rows as WAVE1_MAP §6 Users. Active omits U-18742. Blocked = U-18742 (2 رجب 1448) and U-16511 «31 حجز · 18 ملغي» / "31 bookings · 18 cancelled", «24 جمادى الآخرة 1448» / "24 Jumada II 1448", «0 نقطة» / "0 pts", city «الخبر» / "Al Khobar".
- Show more on All / Active: «اعرض 20 مستخدم زيادة» / "Show 20 more users". There is **no** Show more on Blocked.
- Blocked tab only: Info Alert `30:6580` under the table: «الحظر يوقف الحجز والطلبات بس، وتبقى بياناته وحجوزاته السابقة. كل حظر وفك حظر يتسجّل في سجل التدقيق.» / "Blocking stops bookings and orders only; their data and past bookings stay. Every block and unblock is logged in the audit log."

### 1.4 768 (`30:6594` / `42:15509`)

- Page actions: round Outline ⋯ (`more`) + round Primary (`sms` = Message a group). No Export button is shown: it lives in the ⋯ menu, which is not drawn.
- Filter bar Mobile: a filters icon button + the search field only. There is no count line.
- Stats 2 × 2: row 1 = All users · Active this month; row 2 = New this week · Blocked.
- User cards in 2 columns (reading order): Noura · Khalid / Abdulrahman · Haya / Reema · Salman. Each card has:
  - name, meta «‏U-17320 · الرياض» and a Badge;
  - an icon tile `user`;
  - 3 lines: `calendar-2` «23 حجز» · `clock` «آخر نشاط · اليوم 8:15 ص» / "Last active · Today 8:15 am" · `star-1` «2,980 نقطة».
- Show more «اعرض 20 مستخدم زيادة».

### 1.5 Leads to
- Row (or card) → Noura profile `/users/U-20417`. Representative link: every user row opens the Noura layout with its own data.
- Row ⋯ → not designed (log "Not wired").
- Export → toast 8.6. Message a group → dialog 7.4.

---

## 2. Noura profile — `/users/[id]?tab=details|orders|points|complaints` (U-20417)

Frames: AR Details `31:6079` · Bookings & orders `31:6657` · Points `32:6849` · Complaints `32:7467` · Details 768 `32:7969`. EN `42:16302` · `42:17103` · `42:18056` · `42:18921` · 768 `42:19678`.
Breadcrumb: «الرئيسية › المستخدمون › نورة العتيبي» / "Home › Users › Noura Al-Otaibi".

### 2.1 Page top (all 4 tabs)

| Part | AR | EN | Notes |
|---|---|---|---|
| Tabs | البيانات · الحجوزات والطلبات · النقاط · الشكاوى | Details · Bookings & orders · Points · Complaints | |
| Tab end (Outline sm, icon `lock`) | احظر المستخدم | Block user | → dialog 7.1 (drawn for Khalid, see §12) |
| Primary (Default, icon `sms`) | راسل المستخدم | Message user | → dialog 7.3 |

### 2.2 Stats (all 4 tabs; reading order)

| # | AR | EN | Value | Caption AR / EN | Icon |
|---|---|---|---|---|---|
| 1 | الحجوزات | Bookings | 12 | آخرها اليوم / Latest today | `calendar-2` |
| 2 | طلبات الصيدلية | Pharmacy orders | 5 | آخرها 5 رجب / Latest on 5 Rajab | `box` |
| 3 | رصيد النقاط | Points balance | 1,240 | تساوي 62 ر.س / Worth SAR 62 | `star-1` |
| 4 | شكاوى مفتوحة | Open complaints | 1 | باقي 5 ساعات على الرد / 5 hours left to reply | `message-question` |

62 SAR = 1,240 × 5 halalas, which confirms the user's decision.

### 2.3 Details tab (`31:6348`)

Layout: Body row, gap 24 = **Main 736** (cards stacked, gap 16) + **Side 360**. The main column is on the start side (right in AR, left in EN).
Heights: main 636 / side 544. The columns are **not** equal (see §12).

**Card · User** `31:6554` (RecordHeaderCard):
- Avatar 48 «نع» / "NA" (primary-soft, initials in primary).
- Name «نورة العتيبي» / "Noura Al-Otaibi".
- Meta «‏U-20417 · سجّلت 3 شوال 1446 · من التطبيق» / "U-20417 · Joined 3 Shawwal 1446 · from the app".
- Badge Success «نشط» / "Active".
- Separator, then info rows:

| Label AR / EN | Value AR / EN |
|---|---|
| الجوال / Mobile | `0551 420 214` (LTR, Inter) |
| البريد / Email | `noura.alotaibi@mail.sa` |
| المدينة / City | الرياض · حي الياسمين / Riyadh · Al Yasmin |
| تاريخ الميلاد / Date of birth | 14 صفر 1418 · 19 يونيو 1997 / 14 Safar 1418 · 19 Jun 1997 (Hijri first, Gregorian second) |
| الجنس / Sex | أنثى / Female |
| التأمين / Insurance | بدون تأمين / No insurance |

**Card · Family** `31:6603` «أفراد العائلة» / "Family members". There are 2 rows with an icon tile `user` and a separator between them:
1. «فهد العتيبي · ابنها» · «7 سنين · آخر حجز 20 جمادى الآخرة · طب الأطفال» / "Fahad Al-Otaibi · her son" · "7 years · last booking 20 Jumada II · Paediatrics"
2. «منيرة السبيعي · أمها» · «64 سنة · زيارات منزلية كل أسبوعين» / "Munira Al-Subaie · her mother" · "64 years · home visits every two weeks"

**Side · Card · Account** `31:6608` «الحساب» / "Account":

| Label | Value |
|---|---|
| الدخول / Sign-in | الجوال + رمز / Mobile + code |
| اللغة / Language | العربية / Arabic |
| آخر دخول / Last sign-in | اليوم 10:40 ص · iPhone / Today 10:40 am · iPhone |
| يوصلها عبر / Reaches her by | رسالة نصية · واتساب / SMS · WhatsApp |

**Side · Card · Recent activity** `31:6624` «آخر النشاط» / "Recent activity". A timeline with 3 done steps:
1. حجزت كشف في مستشفى طيبة · «اليوم 10:40 ص · BK-48211» / "Booked a visit at Taiba Hospital" · "Today 10:40 am · BK-48211"
2. فتحت شكوى NB-T-2304 · «6 رجب · طلب صيدلية ناقص» / "Opened complaint NB-T-2304" · "6 Rajab · pharmacy order incomplete"
3. طلبت من صيدليات الريحان · «5 رجب · OR-11820» / "Ordered from Al Rayhan Pharmacies" · "5 Rajab · OR-11820"

### 2.4 Bookings & orders tab (`31:6926`)

Table `31:7099`. Columns, reading order: الحجز أو الطلب · المزود · التاريخ · الوضع · المبلغ · ⋯ / Booking or order · Provider · Date · Status · Amount.

| # | Item AR / EN | Meta AR / EN | Provider AR / EN | Date | Status (Badge) | Amount |
|---|---|---|---|---|---|---|
| 1 | كشف طب أسرة / Family medicine visit | ‪BK-48211‬ · حجز عبر نبضي / BK-48211 · booked through Nabdi | مستشفى طيبة / Taiba Hospital | 8 رجب 1448 | مؤكد / Confirmed (**Primary**) | 250 ر.س / SAR 250 |
| 2 | طلب صيدلية · 4 أصناف / Pharmacy order · 4 items | ‪OR-11820‬ · توصيل للبيت / OR-11820 · home delivery | صيدليات الريحان / Al Rayhan Pharmacies | 5 رجب 1448 | وصل ناقص / Delivered short (**Warning**) | 186 ر.س |
| 3 | زيارة منزلية · تمريض / Home visit · nursing | ‪HC-3307‬ · لأمها منيرة / HC-3307 · for her mother Munira | مركز رعاية الأولى / Riaya Al-Oula Centre | 2 رجب 1448 | مكتمل / Completed (Success) | 450 ر.س |
| 4 | كشف أطفال / Paediatrics visit | ‪BK-47930‬ · لابنها فهد / BK-47930 · for her son Fahad | مستشفى رواء التخصصي / Rawa Specialist Hospital | 20 جمادى الآخرة 1448 | مكتمل / Completed (Success) | 300 ر.س |
| 5 | تنظيف أسنان / Dental cleaning | ‪BK-47512‬ · انلغى وانرد المبلغ / BK-47512 · cancelled and refunded | عيادات نجد سمايل / Najd Smile Clinics | 9 جمادى الآخرة 1448 | ملغي / Cancelled (Secondary) | 300 ر.س |

- Info Alert `31:7247`: «تفاصيل كل حجز وطلب والاسترداد تلقاها في «الحجوزات والطلبات».» / "Each booking, order and refund has its full detail in Bookings & orders."
- There is no Show more and no filters.
- Rows → Bookings detail pages (Wave 4). The log marks them "Not wired".

### 2.5 Points tab (`32:7118`)

**Card · Points ledger** `32:7333`, full width:
- Card head: title «حركة النقاط» / "Points activity" + Outline sm «عدّل النقاط» / "Adjust points" on the end side → dialog 7.5.
- Table `32:7347`. Columns, reading order: الحركة · بواسطة · التاريخ · النقاط / Activity · By · Date · Points. **No ⋯ column.**

| # | Activity AR / EN | Meta AR / EN | By AR / EN | Date | Points |
|---|---|---|---|---|---|
| 1 | كسبت من كشف / Earned from a visit | ‪BK-48211‬ · 5% من المبلغ / BK-48211 · 5% of the amount | تلقائي / Automatic | 8 رجب 1448 | `‎+125` |
| 2 | استخدمت في طلب صيدلية / Used on a pharmacy order | ‪OR-11820‬ · خصم 25 ر.س / OR-11820 · SAR 25 off | تلقائي / Automatic | 5 رجب 1448 | `‎−500` |
| 3 | تعويض من الدعم / Support goodwill | ‪NB-T-2231‬ · تأخر الموعد ساعة / NB-T-2231 · appointment an hour late | عبير السالم · الدعم / Abeer Al-Salem · Support | 22 جمادى الآخرة 1448 | `‎+200` |
| 4 | كسبت من زيارة منزلية / Earned from a home visit | ‪HC-3307‬ · 5% من المبلغ / HC-3307 · 5% of the amount | تلقائي / Automatic | 2 رجب 1448 | `‎+225` |

- The signed values carry LRM (`‎+125`, `‎−500`) and use a real minus sign (U+2212).
- Info Alert `32:7454` inside the card: «كل نقطة تساوي 5 هللات. تعديل النقاط يدوي يحتاج سبب، ويتسجّل في سجل التدقيق.» / "Each point is worth 5 halalas. Manual adjustments need a reason and are logged in the audit log."
- After dialog 7.5 → alert 7.6, add a ledger row (+300, «عدّل النقاط»-style manual row by the signed-in admin) and set the balance to 1,540. That row's copy is not drawn (gap).

### 2.6 Complaints tab (`32:7736`)

**Card · Tickets** `32:7951` «الشكاوى والتذاكر» / "Complaints & tickets". A separated list; each row has an icon tile `message-question`, title, description and a Badge on the end side:

| Title AR / EN | Description AR / EN | Badge |
|---|---|---|
| طلب صيدلية وصل ناقص · NB-T-2304 / Pharmacy order arrived incomplete · NB-T-2304 | فتحتها 6 رجب · عند الدعم · باقي 5 ساعات على الرد / Opened 6 Rajab · with support · 5 hours left to reply | مفتوحة / Open (**Warning**) |
| تأخر الموعد ساعة · NB-T-2231 / Appointment an hour late · NB-T-2231 | 22 جمادى الآخرة · انحلّت بتعويض 200 نقطة / 22 Jumada II · resolved with 200 points | مغلقة / Closed (Success) |
| استرداد حجز ملغي · NB-T-1988 / Refund for a cancelled booking · NB-T-1988 | 9 جمادى الآخرة · رجع المبلغ كامل خلال يومين / 9 Jumada II · full refund within two days | مغلقة / Closed (Success) |

- Info Alert `32:7957` **outside** the card: «الردّ والتصعيد من «الحجوزات والطلبات» › الشكاوى والتذاكر.» / "Reply and escalate from Bookings & orders › Complaints & tickets."
- "5 hours left" should come from the NB-T-2304 SLA (seed dueAt), not be hard-coded.
- Rows → ticket detail (Wave 4, not wired).

### 2.7 Details at 768 (`32:7969` / `42:19678`)

- Page actions: round Outline ⋯ + round Primary (`sms`). Block lives in the ⋯ menu, which is not drawn.
- Stats 2 × 2: row 1 = Bookings · Pharmacy orders; row 2 = Points balance · Open complaints.
- Then one column: Card · User (same rows), then Card · Account with **3 rows only**: Sign-in, Last sign-in, Reaches her by. The **Language row is dropped**.
- **Family and Recent activity cards are not drawn at 768.**
- Tabs 2–4 have no 768 frame.

---

## 3. Charities list — `/charities?tab=new|approved|rejected`

Frames: AR New requests `33:7854` · Approved `33:8588` · Rejected & suspended `33:9291` · Approved 768 `33:9914`. EN `42:20272` · `42:21098` · `42:22099` · 768 `42:22956`.
Breadcrumb: «الرئيسية › الجمعيات الخيرية» / "Home › Charities".

### 3.1 Page top

| Part | AR | EN |
|---|---|---|
| Tabs | طلبات جديدة · معتمدة · مرفوضة وموقوفة | New requests · Approved · Rejected & suspended |
| Tab end (Outline sm, `export`) | صدّر | Export → toast 10.7 |
| Primary (Default, `user-add`) | ادعُ جمعية | Invite charity → dialog 9.1 |
| Search | دوّر باسم الجمعية أو رقمها | Search by charity name or no. |
| Selects / Clear | كل المدن · كل الأوضاع · مسح الفلاتر | All cities · All statuses · Clear filters |
| Count New / Approved / Rejected | طلب واحد / 23 جمعية / جمعيتين | 1 request / 23 charities / 2 charities |

### 3.2 Stats (all tabs; reading order)

| # | AR / EN | Value | Caption | Icon |
|---|---|---|---|---|
| 1 | طلبات جديدة / New requests | 1 | جاهزة للاعتماد / Ready to approve | `document-text` |
| 2 | جمعيات معتمدة / Approved charities | 23 | في 11 مدينة / In 11 cities | `lovely` |
| 3 | حالات نشطة / Active cases | 41 | عند 17 جمعية / Across 17 charities | `clipboard-text` |
| 4 | محجوز في نبضي / Held in Nabdi | 1,284,500 ر.س / SAR 1,284,500 | لـ 26 حالة في التنفيذ / For 26 cases in progress | `wallet-money` |

### 3.3 Tables (each row ends with ⋯, Ghost square sm)

**New requests** `33:8532`. Columns: الجمعية · المستندات · تاريخ الطلب · الوضع / Charity · Documents · Requested · Status.
- CHR-0031: «جمعية بلسم الصحية الخيرية» / "Balsam Health Charity" · meta «‏CHR-0031 · جدة» · «4 من 4» / "4 of 4" · «7 رجب 1448» · Badge **Success** «جاهزة للاعتماد» / "Ready to approve".
- Info Alert `33:8575` under the table: «الجمعيات تسجّل من بوابة الجمعيات. نتحقق من ترخيص المركز الوطني لتنمية القطاع غير الربحي قبل الاعتماد.» / "Charities sign up from the Charity Portal. We check the NCNP licence before approval."

**Approved** `33:9138`. Columns: الجمعية · الحالات النشطة · معتمدة من · الوضع · محجوز في نبضي / Charity · Active cases · Approved since · Status · Held in Nabdi.

| Row | Cases | Since | Held |
|---|---|---|---|
| CHR-0007 جمعية وصل الصحية · الرياض | 14 حالة / 14 cases | 3 صفر 1447 | 312,400 ر.س |
| CHR-0012 جمعية عناية الخيرية الطبية · جدة | 8 حالات | 19 صفر 1447 | 186,000 ر.س |
| CHR-0015 جمعية شفاء لدعم المرضى · الدمام | 6 حالات | 2 ربيع الأول 1447 / 2 Rabi I 1447 | 94,500 ر.س |
| CHR-0019 جمعية إحسان الصحية · المدينة المنورة | 4 حالات | 11 ربيع الآخر 1447 / 11 Rabi II 1447 | 61,200 ر.س |
| CHR-0024 جمعية أمان لرعاية مرضى الكلى · الرياض | 5 حالات | 7 جمادى الأولى 1447 / 7 Jumada I 1447 | 210,000 ر.س |

All rows have Badge Success «معتمدة» / "Approved". Show more: «اعرض 18 جمعية زيادة» / "Show 18 more charities".

**Rejected & suspended** `33:9841`. Columns: الجمعية · السبب · التاريخ · الوضع / Charity · Reason · Date · Status.
- CHR-0028 أمل الحياة · الطائف: «ترخيص المركز الوطني منتهي» / "NCNP licence expired" · 28 جمادى الآخرة 1448 · **Destructive** «مرفوضة» / "Rejected".
- CHR-0010 نماء الصحية · حائل: «طلبت الإيقاف بنفسها» / "Asked to be suspended" · 3 جمادى الأولى 1448 · **Secondary** «موقوفة» / "Suspended".
- There is no Show more and no alert.

### 3.4 768 Approved (`33:9914` / `42:22956`)

- Actions: round ⋯ + round Primary. Filter: mobile. Stats 2 × 2: New requests · Approved; then Active cases · Held.
- 4 charity cards in 2 columns (reading order): Wasl · Inaya / Shifa · Ihsan. Each card has:
  - an icon tile `lovely` and a Success Badge «معتمدة»;
  - lines `clipboard-text` «14 حالة» · `wallet-money` «محجوز · 312,400 ر.س» / "Held · SAR 312,400" · `calendar-2` «معتمدة من 3 صفر 1447» / "Approved since 3 Safar 1447".
- **No Show more at 768** (the 1440 frame has one). Aman (CHR-0024) is not shown.

### 3.5 Leads to
- CHR-0031 row → `/charities/requests/CHR-0031`.
- Approved rows → Wasl profile (representative).
- CHR-0028 / CHR-0010 rows → no detail designed (log "Not wired").
- ⋯ menus → not designed.

---

## 4. Request CHR-0031 — `/charities/requests/[id]` (AR `34:9391` / 768 `34:10098` · EN `42:23631` / 768 `42:24481`)

Breadcrumb: «الرئيسية › الجمعيات الخيرية › CHR-0031» / "Home › Charities › CHR-0031". The breadcrumb tail is the id, not the name.

### 4.1 Page top: **no tabs**. Actions only, on the end side of the row

| Reading order (AR right→left / EN left→right) | Button | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Primary | Default | اعتمد الجمعية | Approve charity | `tick-circle` | alert 9.2 → toast 10.2 → Approved list |
| Secondary | Outline default | راسل الجمعية | Message charity | `sms` | dialog 9.7 (drawn for Wasl) |
| Tab end | Outline **sm** | ارفض الطلب | Reject request | `close-circle` | dialog 9.3 → toast 10.3 → New requests empty (§6.2) |

EN reads "Reject request · Message charity · Approve charity", so the primary is last.

### 4.2 Layout (1440): Main 736 (start side) + Side 360, gap 24
Heights are main 1128 / side 810 (not equal).

**Main, top to bottom:**

1. **Approval steps** `34:9714` (3 steps; REQUEST_STEPS.charity):
   - steps: الطلب ✓ · المستندات ✓ · الاعتماد (current, marker «3») / Request ✓ · Documents ✓ · Approval;
   - done markers use `tick-circle`.
2. **Success Alert** `34:9732`: «المستندات الأربع مطابقة. راجع إعدادات الجمعية تحت واعتمدها.» / "All four documents are verified. Check the charity settings below, then approve."
3. **Card · Charity** `34:9745`:
   - icon tile `lovely` 40;
   - name «جمعية بلسم الصحية الخيرية»;
   - meta «‏CHR-0031 · جمعية أهلية صحية · جدة، حي الروضة» / "CHR-0031 · Health non-profit · Al Rawdah, Jeddah";
   - Badge Success «جاهزة للاعتماد»;
   - separator, then rows:

| Label AR / EN | Value AR / EN |
|---|---|
| رقم الترخيص / Licence no. | `1447-NCNP-2218` (LTR) |
| مجال العمل / Field | علاج المرضى المحتاجين / Treatment for patients in need |
| نطاق الخدمة / Service area | جدة ومكة والطائف / Jeddah, Makkah and Taif |
| حجم الحالات المتوقع / Expected cases | من 10 لين 15 حالة بالشهر / 10 to 15 cases a month |

4. **Card · Documents** `34:9775`, title «المستندات · 4 من 4» / "Documents · 4 of 4". There are 4 rows, each with:
   - an icon tile `document-text`, title and meta;
   - a Badge **Success «مطابق» / "Verified"**;
   - an Outline sm «شوف» / "View".

| Doc AR / EN | Meta AR / EN |
|---|---|
| ترخيص المركز الوطني لتنمية القطاع غير الربحي / NCNP licence | رقم ‪1447-NCNP-2218‬ · ساري لين 2 محرم 1451 / No. 1447-NCNP-2218 · valid until 2 Muharram 1451 |
| شهادة الضريبة / Tax certificate | الرقم الضريبي ‪311208764500003‬ / VAT no. 311208764500003 |
| خطاب التفويض / Authorisation letter | من مجلس الإدارة · مختوم / From the board · stamped |
| هوية المفوّض / Authorised person’s ID | ريم الغامدي · تنتهي 14 شوال 1452 / Reem Al-Ghamdi · expires 14 Shawwal 1452 |

   - «شوف» → DocumentViewerDialog. The log says this is not wired in Figma because the viewer lives on the Providers page; code can reuse `flow/DocumentViewerDialog`.

5. **Card · Charity settings** `34:9874` «إعدادات الجمعية» / "Charity settings":
   - Choice Row Switch **Off**: «عمولة خاصة بالجمعية» · «مقفلة: العمولة تنخصم من المزود حسب عقده، والجمعية ما تدفع شي.» / "Charity-specific commission" · "Off: the commission comes off the provider under their contract. The charity pays nothing."
   - separator;
   - Choice Row Switch **On**: «حجز المبلغ في نبضي» · «المبلغ يبقى محجوز في نبضي لين تأكد الجمعية إن العلاج تنفّذ.» / "Hold the amount in Nabdi" · "The amount stays held in Nabdi until the charity confirms the treatment is done."
   - separator;
   - info row «سقف الحالة الواحدة» / "Limit per case" = «50,000 ر.س» / "SAR 50,000" (read-only here; no input).
   - The switches are live on the request, before approval (log: "settings card"). Whether they are editable here without the 6b flow is not drawn (see §13).

**Side** (`34:10095`), 3 cards:
- **«مقدّمة الطلب» / "Applicant"**:
  - الاسم / Name: ريم الغامدي / Reem Al-Ghamdi
  - الصفة / Role: مديرة البرامج / Programmes manager
  - الجوال / Mobile: `0554 210 377`
  - البريد / Email: `reem@balsam.org.sa`
- **«الحساب البنكي» / "Bank account"**:
  - البنك / Bank: البنك الأهلي / Al Ahli Bank
  - الآيبان / IBAN: `SA03 1000 0000 0000 0000 3127`
  - باسم / Account name: جمعية بلسم الصحية / Balsam Health Charity
  - The bank name is plain text (no bank logos).
- **«السجل» / "Activity"** timeline:
  1. وصل الطلب · «7 رجب · 11:40 ص · من بوابة الجمعيات» / Request received · "7 Rajab · 11:40 am · from the Charity Portal"
  2. تحقّقنا من الترخيص · «7 رجب · 11:42 ص · تلقائي» / Licence checked · "7 Rajab · 11:42 am · automatic"
  3. راجعنا المستندات · «8 رجب · 10:05 ص · سارة العنزي» / Documents reviewed · "8 Rajab · 10:05 am · Sara Al-Anazi"
  4. بانتظار الاعتماد (pending, `clock` dot, no meta) / Waiting for approval

### 4.3 768 (`34:10098`, 2150 high)
- Page actions: round ⋯ + round Primary only. Reject and Message go into the ⋯ menu, which is not drawn.
- One column: steps → alert → Charity → Documents → Settings → Applicant → Bank account → Activity.
- Card contents are the same.

---

## 5. Wasl profile — `/charities/[id]?tab=overview|cases|commission` (CHR-0007)

Frames: AR Overview `36:9985` · Cases `36:10607` · Commission & hold `36:11288` · Overview 768 `36:11745`. EN `42:25163` · `42:26047` · `42:26928` · 768 `42:27671`.
Breadcrumb: «الرئيسية › الجمعيات الخيرية › جمعية وصل الصحية» / "Home › Charities › Wasl Health Charity".

### 5.1 Page top (all tabs)

| Part | AR | EN | Notes |
|---|---|---|---|
| Tabs | نظرة عامة · الحالات · العمولة والحجز | Overview · Cases · Commission & hold | |
| Tab end (Outline sm, `lock`) | أوقف الجمعية | Suspend charity | → dialog 9.6 (destructive) |
| Primary (Default, `sms`) | راسل الجمعية | Message charity | → dialog 9.7 |

### 5.2 Overview (`36:10254`)

Stats, reading order:

| # | AR / EN | Value | Caption | Icon | Trend |
|---|---|---|---|---|---|
| 1 | حالات نشطة / Active cases | 14 | 5 منها في التنفيذ / 5 in treatment | `clipboard-text` | Neutral |
| 2 | محجوز في نبضي / Held in Nabdi | 312,400 ر.س | لـ 5 حالات في التنفيذ / For 5 cases in treatment | `wallet-money` | Neutral |
| 3 | حالات مكتملة / Completed cases | 96 | من صفر 1447 / Since Safar 1447 | `tick-circle` | Neutral |
| 4 | مدفوع للمزودين / Paid to providers | 1,842,000 ر.س | زاد 12% عن الربع اللي قبل / Up 12% on last quarter | `money` | **Up** |

Body row: **Card · Latest cases** 736 (start side) + **Side** 360. Heights are card 300 / side 520 (not equal).
- **Card · Latest cases** `36:10461`:
  - title «آخر الحالات» / "Latest cases" + Outline sm «كل الحالات» / "All cases" (→ Cases tab).
  - Table columns: الحالة · الوضع · المبلغ · ⋯ / Case · Status · Amount.
  - Rows CH-0318, CH-0321, CH-0322 (see 5.3).
- **Side · Card · Contact** «التواصل» / "Contact":
  - المسؤول / Contact person: عبدالله السبيعي / Abdullah Al-Subaie
  - الجوال / Mobile: `0553 118 640`
  - البريد / Email: `cases@wasl.org.sa`
  - المدينة / City: الرياض، حي العليا / Al Olaya, Riyadh
- **Side · Card · Commission & hold** «العمولة والحجز» / "Commission & hold" (no edit button on Overview):

| Label | Value |
|---|---|
| العمولة / Commission | تنخصم من المزود / Comes off the provider |
| حجز المبلغ في نبضي / Hold the amount in Nabdi | شغّال / On |
| سقف الحالة الواحدة / Limit per case | 50,000 ر.س / SAR 50,000 |
| صرف المبلغ للمزود / Release to provider | بعد تأكيد الجمعية / After the charity confirms |

### 5.3 Cases (`36:10876`)

- Filter bar: search «دوّر برقم الحالة أو المزود» / "Search by case no. or provider" · كل المدن · كل الأوضاع · مسح الفلاتر · count «18 حالة» / "18 cases".
- There are no stats on this tab.
- Table columns: الحالة · المزود · التاريخ · الوضع · المبلغ · ⋯ / Case · Provider · Date · Status · Amount.

| Case | Title AR / EN | Beneficiary | Provider AR / EN | Date | Status (Badge) | Amount |
|---|---|---|---|---|---|---|
| CH-0318 | عملية قسطرة قلبية / Cardiac catheterisation | مستفيد 4471 / Beneficiary 4471 | مستشفى طيبة التخصصي / Taiba Specialist Hospital | 12 رجب 1448 | محجوز في نبضي / Held in Nabdi (**Info**) | 48,500 ر.س |
| CH-0321 | جلسات غسيل كلى · 3 أشهر / Dialysis sessions · 3 months | مستفيد 4502 | مركز الشفاء للكلى / Al-Shifa Kidney Centre | 14 رجب 1448 | في التنفيذ / In treatment (**Warning**) | 36,000 ر.س |
| CH-0322 | سماعات طبية لطفل / Hearing aids for a child | مستفيد 4519 | عيادات سمع الطبية / Samaa Medical Clinics | 15 رجب 1448 | تنتظر العروض / Waiting for offers (**Secondary**) | 9,800 ر.س |
| CH-0309 | عملية إزالة المياه البيضاء / Cataract surgery | مستفيد 4388 | مستشفى العيون التخصصي / Specialist Eye Hospital | 2 رجب 1448 | مكتملة / Completed (Success) | 7,200 ر.س |

- Row meta: «‏CH-0318 · مستفيد 4471» / "CH-0318 · Beneficiary 4471". Never a name.
- Show more: «اعرض 14 حالة زيادة» / "Show 14 more cases".
- Rows → case detail, which is not designed (log "Not wired").

### 5.4 Commission & hold (`36:11557`)

- Info Alert at the top `36:11629`: «أي تعديل هنا يمشي على الحالات الجديدة بس، وينحفظ في سجل التدقيق.» / "Any change here applies to new cases only and is saved in the audit log."
- Body row: **Side card** 360 «العمولة والحجز» (the same 4 rows as 5.2) + Outline sm «عدّل الإعدادات» / "Edit settings" (→ dialog 9.4) in the card head. **Card · Change log** 736. Both are 240 high (equal). In AR the side card sits on the left.
- **Card · Change log** «سجل التعديلات» / "Change log":
  - Head button Outline sm «سجل التدقيق» / "Audit log" → audit log (Wave 9; log: shows the saved toast in Figma).
  - Columns: التعديل · بواسطة · يمشي من / Change · By · Applies from. No ⋯.

| Change AR / EN | Detail AR / EN | By | Applies from |
|---|---|---|---|
| رفعنا سقف الحالة لين 50,000 ر.س / Raised the case limit to SAR 50,000 | كان 30,000 ر.س · للحالات الجديدة / Was SAR 30,000 · new cases only | ريم الحربي / Reem Al-Harbi | 1 جمادى الآخرة 1448 |
| شغّلنا حجز المبلغ في نبضي / Turned on hold in Nabdi | للحالات الجديدة / New cases only | سارة العنزي / Sara Al-Anazi | 3 صفر 1447 |

  - The layer names are LOG-2291 and LOG-1874. These are not shown on screen.
- After dialog 9.4 → alert 9.5: add a top row for 75,000 from 1 Shaaban 1448 (scheduled), and the limit value takes effect on that date by the demo clock. Copy for that row is not drawn (gap).

### 5.5 Overview at 768 (`36:11745` / `42:27671`)

- Actions: round ⋯ + round Primary. Stats 2 × 2: Active · Held / Completed · Paid.
- Case cards (2 columns, reading order CH-0318 · CH-0321), each with:
  - an icon tile `clipboard-text`, title, meta and a Badge;
  - lines `hospital` provider · `wallet-money` amount · `calendar-2` date.
- Then Card · Commission & hold (4 rows).
- **The Contact card is dropped at 768.** «كل الحالات» is not shown. CH-0322 is not shown.

---

## 6. List states

### 6.1 Users no results (AR `38:12024` / EN `42:28285`)
- Page top as the All tab. Filter bar count line: «ما فيه نتائج للبحث» / "No results for this search".
- The search field shows the placeholder only. **No query value is drawn.**
- **No stat cards.**
- Empty card (icon `search-normal-1`):
  - «ما لقينا مستخدم بهالبحث» · «تأكد من رقم الجوال، أو دوّر بالاسم أو رقم المستخدم.»
  - Outline (icon `refresh`) «امسح البحث».
  - EN: "No user matches this search" · "Check the mobile number, or search by name or user no." · "Clear search".

### 6.2 Charities new requests empty (AR `38:12493` / EN `42:28990`)
- Tab New requests. Count line: «ما فيه طلبات» / "No requests". **No stat cards.**
- Empty (icon `tick-circle`):
  - «ما فيه طلبات جديدة» · «كل الطلبات راجعناها. الطلب الجديد يوصل هنا أول ما تسجّل جمعية من بوابة الجمعيات.»
  - Outline (icon `user-add`) «ادعُ جمعية».
  - EN: "No new requests" · "Every request has been reviewed. New ones show here as soon as a charity signs up from the Charity Portal." · "Invite charity".
- This is the state after Reject (and after Approve: the New tab becomes empty).

No Loading / Error frames exist for Wave 3. Reuse the Providers Loading / Error pattern (WAVE2_MAP §8.1–8.2) with Users / Charities copy (gap).

---

## 7. Users dialogs (section `39:12029`; EN in the same section)

### 7.1 Block user — Dialog 512, **destructive** · AR `39:12238` · EN `42:29684`

| Part | AR | EN |
|---|---|---|
| Title | تحظر خالد المطيري؟ | Block Khalid Al-Mutairi? |
| Description | ما يقدر يدخل تطبيق نبضي ولا يحجز. حجوزاته الجاية (حجزين) تنلغي ويرجع له المبلغ كامل. | They can’t sign in to the Nabdi app or book. Their 2 upcoming bookings are cancelled with a full refund. |
| Select · السبب / Reason | إساءة لموظفي المزود | Abuse towards provider staff |
| Textarea · ملاحظة داخلية / Internal note | بلاغين من مستشفى طيبة خلال أسبوع، مع تسجيل المكالمة. | Two reports from Taiba Hospital in one week, with the call recording. |
| Channels label | نبلغه عبر | We notify them by |
| Channels (reading order) | رسالة نصية ✓ · البريد ✓ · واتساب ☐ | SMS ✓ · Email ✓ · WhatsApp ☐ |
| Hint | الحظر يتسجّل في سجل التدقيق باسمك، وتقدر ترفعه بأي وقت. | The block is logged in the audit log under your name. You can lift it any time. |
| Secondary (Outline) | رجوع | Back |
| Primary (**Destructive**) | احظر المستخدم | Block user |

- **No Nabdi app channel** here, which makes sense because a blocked user can't sign in.
- Next: → toast 8.1, the user moves to the Blocked tab (7 → 8 blocked), and the upcoming bookings are cancelled + refunded.

### 7.2 Unblock — AlertDialog 440 · AR `39:12448` · EN `42:29771`
- Title: «ترفع الحظر عن سلمان الحربي؟» / "Lift the block on Salman Al-Harbi?"
- Body: «يقدر يدخل التطبيق ويحجز من جديد. نبلغه برسالة نصية وبالبريد، ويتسجّل في سجل التدقيق.» / "They can sign in and book again. We notify them by SMS and email, and it is logged in the audit log."
- Buttons: رجوع / Back · Primary (Default) «ارفع الحظر» / "Lift block" → toast 8.2.
- Entry point: not drawn. A blocked user's profile would show «ارفع الحظر» instead of «احظر المستخدم» (gap).

### 7.3 Message user — Dialog 512 · AR `39:12530` · EN `42:29795`

| Part | AR | EN |
|---|---|---|
| Title | راسل المستخدم | Message user |
| Description | نورة العتيبي · ‪U-20417‬ | Noura Al-Otaibi · U-20417 |
| Input · الموضوع / Subject | بخصوص شكواك على موعد الأسنان | About your dental appointment complaint |
| Textarea · الرسالة / Message | هلا نورة، تواصلنا مع العيادة وبنرجّع لك 150 ر.س خلال 3 أيام عمل. شكرًا على صبرك. | Hi Noura, we contacted the clinic and will refund SAR 150 within 3 working days. Thanks for your patience. |
| Channels label | أرسلها عبر | Send by |
| Channels (reading order) | رسالة نصية ✓ · واتساب ✓ · البريد ☐ · تطبيق نبضي ✓ | SMS ✓ · WhatsApp ✓ · Email ☐ · Nabdi app ✓ |
| Hint | ما نرسل للمستخدم عبر التطبيق بس، دايم معه قناة ثانية. | We never message a user by the app alone. There is always a second channel. |
| Buttons | إلغاء · أرسل الرسالة | Cancel · Send message |

- Maps to `ops/SendToUserDialog` + `ChannelChoices`. Contacts are not shown or masked in the drawing.
- → toast 8.3.

### 7.4 Message a group — Dialog 512 · AR `39:12815` · EN `42:29895`

| Part | AR | EN |
|---|---|---|
| Title | راسل مجموعة | Message a group |
| Description | الرسالة توصل لكل مستخدم في المجموعة اللي تختارها | The message reaches every user in the group you choose |
| Field row (reading order) | Select «المجموعة» = «حجزوا آخر 90 يوم» · Select «المدينة» = «الرياض» | Group = "Booked · last 90 days" · City = "Riyadh" |
| Date Field (Hijri, Short) · وقت الإرسال / Send on | 10 رجب 1448 · 7:00 م (hint «21 ديسمبر 2026») | 10 Rajab 1448 · 7:00 pm (hint "21 Dec 2026") |
| Textarea · الرسالة / Message | عيادات الأسنان في الرياض صار فيها مواعيد مسائية لين 11 بالليل. احجز من تطبيق نبضي. | Dental clinics in Riyadh now have evening slots until 11 pm. Book from the Nabdi app. |
| Channels (reading order) | رسالة نصية ✓ · واتساب ☐ · البريد ✓ · تطبيق نبضي ✓ | SMS ✓ · WhatsApp ☐ · Email ✓ · Nabdi app ✓ |
| Info Alert (reach) | توصل لـ 3,214 مستخدم. اللي قافلين الرسائل التسويقية ما توصلهم. | Reaches 3,214 users. Users who turned off marketing messages won’t get it. |
| Buttons | إلغاء · **جدول الرسالة** | Cancel · **Schedule message** |

- The date field carries a **time** («7:00 م»). The DS Date Field has no time part in code (gap).
- The Gregorian hint is wrong by 2 days (§12).
- → toast 8.4.

### 7.5 Adjust points — Dialog 512 · AR `39:12999` · EN `42:30019`

| Part | AR | EN |
|---|---|---|
| Title | عدّل النقاط | Adjust points |
| Description | نورة العتيبي · الرصيد 1,240 نقطة | Noura Al-Otaibi · balance 1,240 points |
| Select · النوع / Type | إضافة نقاط | Add points |
| Field row (reading order) | Input disabled «الرصيد الحالي» = 1,240 · Input «عدد النقاط» = 300 (hint «تساوي 15 ر.س») | Current balance = 1,240 (disabled) · Points = 300 (hint "Worth SAR 15") |
| Textarea · السبب / Reason | تعويض عن إلغاء موعد الأسنان من العيادة · NB-T-2304 | Compensation for the clinic cancelling the dental appointment · NB-T-2304 |
| Info Alert | النقاط تنضاف للرصيد على طول، وتتسجّل في سجل التدقيق باسمك مع السبب. | Points are added to the balance straight away and logged in the audit log under your name with the reason. |
| Buttons | إلغاء · راجع التعديل | Cancel · Review change |

- **No «يطبّق من» date and no reason Select**: it applies at once (§12).
- The hint recomputes at 5 halalas per point (300 → 15 SAR).
- The other type option («خصم نقاط»?) is not drawn (gap).
- → alert 7.6.

### 7.6 Confirm points — AlertDialog 440 · AR `39:13107` · EN `42:30097`
- Title: «تأكّد تعديل النقاط» / "Confirm points change"
- Body: «نضيف 300 نقطة لنورة العتيبي، ويصير رصيدها 1,540 نقطة. نبلغها برسالة نصية، ويتسجّل في سجل التدقيق.» / "We add 300 points for Noura Al-Otaibi, making her balance 1,540 points. We tell her by SMS, and it is logged in the audit log."
- Buttons: رجوع / Back · «أكّد التعديل» / "Confirm change". **No «شوف سجل التدقيق» link.**
- → toast 8.5.

---

## 8. Users toasts (AR `39:13220`–`39:13336`, EN `42:30121`–`42:30223`)

| # | Follows | AR id / EN id | Tone · icon | AR title · description | EN title · description |
|---|---|---|---|---|---|
| 8.1 | 7.1 Block | `39:13220` / `42:30121` | Warning · `danger` | حظرنا خالد المطيري · ألغينا حجزيه ورجّعنا المبلغ | Khalid Al-Mutairi blocked · We cancelled their 2 bookings and refunded them |
| 8.2 | 7.2 Unblock | `39:13248` / `42:30148` | Success · `tick-circle` | رفعنا الحظر عن سلمان الحربي · أبلغناه برسالة نصية وبالبريد | Block lifted for Salman Al-Harbi · We told them by SMS and email |
| 8.3 | 7.3 Message | `39:13270` / `42:30175` | Success | أرسلنا رسالتك لنورة العتيبي · برسالة نصية وواتساب والتطبيق | Message sent to Noura Al-Otaibi · By SMS, WhatsApp and the app |
| 8.4 | 7.4 Group | `39:13292` / `42:30191` | Success | جدولنا الرسالة لـ 3,214 مستخدم · توصل 10 رجب · 7:00 م | Message scheduled for 3,214 users · Goes out 10 Rajab · 7:00 pm |
| 8.5 | 7.6 Points | `39:13314` / `42:30207` | Success | أضفنا 300 نقطة لنورة العتيبي · الرصيد الحين 1,540 نقطة · في سجل التدقيق | 300 points added for Noura Al-Otaibi · Balance now 1,540 points · in the audit log |
| 8.6 | Export | `39:13336` / `42:30223` | Success | جهّزنا ملف المستخدمين · `users-1448-07-08.xlsx` | Users file ready · users-1448-07-08.xlsx |

The channel words in each description must follow the channels actually ticked (8.3).

---

## 9. Charities dialogs (section `40:12219`)

### 9.1 Invite charity — Dialog 512 · AR `40:12427` · EN `42:30239`

| Part | AR | EN |
|---|---|---|
| Title / description | ادعُ جمعية · نرسل لها رابط التسجيل في بوابة الجمعيات | Invite charity · We send them the sign-up link for the Charity Portal |
| Input · اسم الجمعية / Charity name | جمعية رفق الصحية | Rifq Health Charity |
| Field row (reading order) | «المسؤول» = منيرة الدوسري · «الجوال» = ‪0556 702 914‬ | Contact person = Munira Al-Dosari · Mobile = 0556 702 914 |
| Input · البريد / Email | info@rifq.org.sa | same |
| Channels (reading order) | رسالة نصية ✓ · واتساب ✓ · البريد ✓ | SMS ✓ · WhatsApp ✓ · Email ✓ |
| Hint | الرابط يشتغل 7 أيام. | The link works for 7 days. |
| Buttons | إلغاء · أرسل الدعوة | Cancel · Send invite |

- The mobile field is a plain Input in Figma. Code should use `nabdi/phone-input`.
- → toast 10.1.

### 9.2 Approve charity — AlertDialog 440 · AR `40:12622` · EN `42:30351`
- Title: «تعتمد جمعية بلسم الصحية الخيرية؟» / "Approve Balsam Health Charity?"
- Body: «تقدر ترفع حالات من اليوم وتستقبل عروض المزودين. العمولة تنخصم من المزود، والمبالغ تنحجز في نبضي لين يتنفّذ العلاج.» / "They can post cases from today and receive provider offers. Commission comes off the provider, and amounts are held in Nabdi until treatment is done."
- The body should follow the settings card switches.
- Buttons: رجوع / Back · «اعتمد الجمعية» / "Approve charity" (Default) → toast 10.2 → Approved tab (24 charities; the New badge goes to 0).

### 9.3 Reject request — Dialog 512, **destructive** · AR `40:12704` · EN `42:30375`

| Part | AR | EN |
|---|---|---|
| Title | ترفض طلب جمعية بلسم؟ | Reject Balsam’s request? |
| Description | نرسل لها السبب، وتقدر تقدّم طلب جديد بعد ما تعدّل. | We send them the reason. They can apply again after fixing it. |
| Select · السبب | ترخيص المركز الوطني منتهي | NCNP licence expired |
| Textarea · ملاحظة للجمعية / Note to the charity | جدّدوا الترخيص من منصة المركز الوطني وقدّموا الطلب من جديد. | Renew the licence on the NCNP platform and apply again. |
| Hint | نبلغها بالبريد والرسائل النصية، ويتسجّل الرفض في سجل التدقيق. | We notify them by email and SMS, and the rejection is logged in the audit log. |
| Buttons | رجوع · **ارفض الطلب** (Destructive) | Back · **Reject request** |

- There are no channel controls; the channels are in the copy only.
- → toast 10.3 → New requests empty (§6.2), and the row moves to Rejected & suspended.

### 9.4 Edit charity settings — Dialog 512 · AR `40:12820` · EN `42:30419`

| Part | AR | EN |
|---|---|---|
| Title / description | عدّل إعدادات الجمعية · جمعية وصل الصحية · ‪CHR-0007‬ | Edit charity settings · Wasl Health Charity · CHR-0007 |
| Switch Off | عمولة خاصة بالجمعية · «مقفلة: العمولة تنخصم من المزود حسب عقده.» | Charity-specific commission · "Off: commission comes off the provider under their contract." |
| Switch On | حجز المبلغ في نبضي · «المبلغ يبقى محجوز لين تأكد الجمعية إن العلاج تنفّذ.» | Hold the amount in Nabdi · "The amount stays held until the charity confirms treatment is done." |
| Field row (reading order) | «السقف الحالي» 50,000 ر.س (disabled) · «السقف الجديد» 75,000 ر.س | Current limit SAR 50,000 (disabled) · New limit SAR 75,000 |
| Date Field Hijri · يطبّق من / Applies from | 1 شعبان 1448 · hint «9 يناير 2027 · على الحالات الجديدة بس» | 1 Shaaban 1448 · hint "9 Jan 2027 · new cases only" |
| Textarea · السبب / Reason | الجمعية تغطي عمليات قلب، وأغلبها فوق 50,000 ر.س. | The charity covers heart surgery, and most cases are above SAR 50,000. |
| Info Alert | الحالات الحالية تبقى على إعداداتها. التغيير يتسجّل في سجل التدقيق باسمك. | Current cases keep their settings. The change is logged in the audit log under your name. |
| Buttons | إلغاء · راجع التغيير | Cancel · Review change |

- The switch descriptions are shorter than on the request page (word for word as drawn).
- The limit inputs are drawn as Inputs with «ر.س» inside. Code should use `nabdi/currency-input`.
- → alert 9.5.

### 9.5 Confirm settings — AlertDialog 440 · AR `40:12952` · EN `42:30521`
- Title: «تأكّد تغيير الإعدادات» / "Confirm settings change"
- Body: «من 1 شعبان 1448 يصير سقف الحالة لجمعية وصل 75,000 ر.س بدل 50,000 ر.س. يطبّق على الحالات الجديدة بس، ويتسجّل في سجل التدقيق.» / "From 1 Shaaban 1448, Wasl’s case limit becomes SAR 75,000 instead of SAR 50,000. Applies to new cases only and is logged in the audit log."
- Buttons: رجوع · «أكّد التغيير» / Back · "Confirm change". No audit link.
- → toast 10.4.

### 9.6 Suspend charity — Dialog 512, **destructive** · AR `40:13034` · EN `42:30545`

| Part | AR | EN |
|---|---|---|
| Title | توقف جمعية وصل الصحية؟ | Suspend Wasl Health Charity? |
| Description | ما تقدر ترفع حالات جديدة. الحالات الحالية (14 حالة) تكمل، والمبالغ المحجوزة تنصرف للمزودين في وقتها. | They can’t post new cases. Their 14 current cases continue, and held amounts are paid to providers on time. |
| Select · السبب | ترخيص المركز الوطني منتهي | NCNP licence expired |
| Textarea · ملاحظة للجمعية | ارفعوا الترخيص المجدّد من بوابة الجمعيات، ونرجّع حسابكم خلال يوم عمل. | Upload the renewed licence from the Charity Portal and we’ll restore your account within one working day. |
| Hint | نبلغها بالبريد والرسائل النصية، ويتسجّل الإيقاف في سجل التدقيق. | We notify them by email and SMS, and the suspension is logged in the audit log. |
| Buttons | رجوع · **أوقف الجمعية** (Destructive) | Back · **Suspend charity** |

→ toast 10.5, and the charity moves to Rejected & suspended (Secondary badge).

### 9.7 Message charity — Dialog 512 · AR `40:13147` · EN `42:30589`

| Part | AR | EN |
|---|---|---|
| Title / description | راسل الجمعية · جمعية وصل الصحية · عبدالله السبيعي | Message charity · Wasl Health Charity · Abdullah Al-Subaie |
| Input · الموضوع | تأكيد تنفيذ الحالة CH-0309 | Confirm treatment for case CH-0309 |
| Textarea · الرسالة | هلا عبدالله، المستشفى رفع تقرير العملية. نحتاج تأكيدكم عشان نصرف المبلغ المحجوز. | Hi Abdullah, the hospital uploaded the surgery report. We need your confirmation to release the held amount. |
| Channels (reading order) | بوابة الجمعيات ✓ · البريد ✓ · رسالة نصية ☐ | Charity Portal ✓ · Email ✓ · SMS ☐ |
| Buttons | إلغاء · أرسل الرسالة | Cancel · Send message |

- There is no hint line and no WhatsApp.
- → toast 10.6.
- From CHR-0031 the same dialog is used with Balsam / Reem Al-Ghamdi data (not drawn).

---

## 10. Charities toasts (AR `40:13262`–`40:13405`, EN `42:30671`–`42:30778`)

| # | Follows | AR / EN id | Tone | AR | EN |
|---|---|---|---|---|---|
| 10.1 | 9.1 Invite | `40:13262` / `42:30671` | Success | أرسلنا الدعوة لجمعية رفق الصحية · بالرسائل النصية وواتساب والبريد | Invite sent to Rifq Health Charity · By SMS, WhatsApp and email |
| 10.2 | 9.2 Approve | `40:13284` / `42:30687` | Success | اعتمدنا جمعية بلسم الصحية الخيرية · أبلغناها بالبريد والرسائل النصية | Balsam Health Charity approved · We notified them by email and SMS |
| 10.3 | 9.3 Reject | `40:13312` / `42:30703` | **Info** | رفضنا طلب جمعية بلسم · أرسلنا لها السبب بالبريد والرسائل النصية | Balsam’s request rejected · We sent the reason by email and SMS |
| 10.4 | 9.5 Settings | `40:13334` / `42:30730` | Success | حفظنا إعدادات جمعية وصل · سقف 75,000 ر.س من 1 شعبان · في سجل التدقيق | Wasl settings saved · SAR 75,000 limit from 1 Shaaban · in the audit log |
| 10.5 | 9.6 Suspend | `40:13361` / `42:30746` | **Warning** | أوقفنا جمعية وصل الصحية · أبلغناها بالبريد والرسائل النصية | Wasl Health Charity suspended · We notified them by email and SMS |
| 10.6 | 9.7 Message | `40:13383` / `42:30762` | Success | أرسلنا رسالتك لجمعية وصل · في بوابة الجمعيات والبريد | Message sent to Wasl · In the Charity Portal and by email |
| 10.7 | Export | `40:13405` / `42:30778` | Success | جهّزنا ملف الجمعيات · `charities-1448-07-08.xlsx` | Charities file ready · charities-1448-07-08.xlsx |

---

## 11. Seed deltas (Figma vs `src/data/seed/*`) — what the lead must add or change

Users (`users.js`):
- U-20417 Noura:
  - `joinedOn` seed = 4 Safar 1447, Figma = **3 Shawwal 1446** («سجّلت … من التطبيق» → add `source: 'app'`).
  - Mobile: seed is masked `+966 50 ••• 2291`; Figma shows `0551 420 214` in full on the profile. Keep a masked display in channel blocks (§6g) and decide whether the profile shows it in full.
  - Missing fields: email `noura.alotaibi@mail.sa`, district «حي الياسمين» / "Al Yasmin", DOB 1997-06-19 (14 Safar 1418), sex female, insurance none, signIn «الجوال + رمز», language ar, lastSignIn device iPhone, reachChannels [sms, whatsapp].
  - Family: Fahad (son, 7, last booking 20 Jumada II, paediatrics) and Munira Al-Subaie (mother, 64, home visits every 2 weeks). **Munira Al-Subaie is U-21118** in the seed, a separate user in Riyadh. Link her as a family member or keep her separate.
  - Points ledger (4 rows, §2.5) is missing; there is no `pointsLedger` collection.
  - Complaints NB-T-2231 (closed, resolved with 200 points, 22 Jumada II) and NB-T-1988 (closed, 9 Jumada II) are missing from `tickets` (NB-T-2304 exists).
  - Counts: bookings 12 ✓, pharmacy orders **5**, open complaints 1.
- Noura's bookings and orders differ from `bookings.js`:
  - **BK-48211**: seed = Dentistry, SAR 350, 10 Rajab 17:30, provider PR-0009. Figma = «كشف طب أسرة» / Family medicine, **SAR 250**, 8 Rajab 1448, «مستشفى طيبة», booked today 10:40 am.
  - **OR-11820**: seed = 2 items, SAR 118, delivered, 5 Rajab. Figma = 4 items, **SAR 186, «وصل ناقص» / Delivered short**, home delivery. The seed's incomplete order is OR-11846 (6 Rajab, SAR 186, NB-T-2304). Figma ties NB-T-2304 to a 6 Rajab incomplete pharmacy order but lists OR-11820 as the short one.
  - **HC-3307**: seed = Taiba home care, **SAR 4,500**, refund RF-0912 (brief worked example). Figma Noura = «مركز رعاية الأولى» / Riaya Al-Oula Centre, **SAR 450**, «لأمها منيرة». Do not change the RF-0912 example; flag it (see §12).
  - BK-47930 (Rawa, paediatrics, SAR 300, 20 Jumada II, for her son) and BK-47512 (Najd Smile, dental cleaning, SAR 300, 9 Jumada II, cancelled + refunded) are missing.
  - Providers «مركز رعاية الأولى» and «مستشفى العيون التخصصي» / «مركز الشفاء للكلى» are not in the providers seed. Najd Smile = PR-0031 «عيادات نجد سمايل لطب الأسنان» (Figma uses the short name «عيادات نجد سمايل» / "Najd Smile Clinics").
- U-17320 Khalid: the Block dialog says **2 upcoming bookings** to cancel. Seed has BK-48207 (9 Rajab, confirmed) plus pharmacy order OR-11858 (shipping). Add one more upcoming booking or count the order.
- U-18742 Salman (blocked 2 Rajab) still has HC-3316 on 8 Rajab with status «late» in `bookings.js`. A blocked user can't book; the coder should check this against Wave 4.
- Block reasons: seed keys `abuse · repeatedCancellations · repeatedNoShows · chargebackFraud`. Figma's only label is «إساءة لموظفي المزود» / "Abuse towards provider staff" (= `abuse`). The other labels are new copy.
- Admin «عبير السالم · الدعم» / "Abeer Al-Salem · Support" (points row 3) is **not in admins.js**. Map her to an existing Support admin or add a non-team "by" label.
- Group message reach: 3,214 users (Riyadh, booked in the last 90 days, marketing opt-out excluded) is an [P] number. Add it to aggregates.

Charities (`charities.js`):
- CHR-0031 Balsam: `licenceNo` seed = `NCNP-0000031`, Figma = **`1447-NCNP-2218`**, valid until 2 Muharram 1451. Missing:
  - VAT `311208764500003`, type «جمعية أهلية صحية» / Health non-profit, district «حي الروضة» / Al Rawdah;
  - field, service area, expected cases (10–15/month);
  - applicant Reem Al-Ghamdi (Programmes manager, `0554 210 377`, `reem@balsam.org.sa`, ID expires 14 Shawwal 1452);
  - bank (Al Ahli Bank, IBAN `SA03 1000 0000 0000 0000 3127`, account name «جمعية بلسم الصحية»);
  - 4 documents, all verified;
  - activity (7 Rajab 11:40 portal, 11:42 automatic, 8 Rajab 10:05 Sara Al-Anazi AD-07).
  - `requestedOn` 7 Rajab ✓, docs 4/4 ✓, settings ✓.
- CHR-0007 Wasl: activeCases 14 ✓, held 312,400 ✓, approvedOn 3 Safar 1447 ✓, settings ✓. Missing:
  - contact Abdullah Al-Subaie (`0553 118 640`, `cases@wasl.org.sa`, Al Olaya, Riyadh);
  - stats: in treatment 5, completed 96 since Safar 1447, paid to providers SAR 1,842,000 (+12% on last quarter), total cases 18;
  - release rule «بعد تأكيد الجمعية»;
  - cases CH-0318 / CH-0321 / CH-0322 / CH-0309 (§5.3), plus 14 more for Show more;
  - change log: Reem Al-Harbi AD-01, limit 30,000 → 50,000 from 1 Jumada II 1448; Sara Al-Anazi AD-07, hold on from 3 Safar 1447.
- Invite sample «جمعية رفق الصحية» / Munira Al-Dosari / `0556 702 914` / `info@rifq.org.sa` is dialog prefill only, not a seed row.
- Audit seed: WAVE1_MAP §8 has **AU-20905 «حد حالات جمعية وصل من 50,000 إلى 75,000» by Hind Al-Salem, 6 Rajab, applies 1 Shaaban 1448**. That means the change already exists, yet the Commission tab shows 50,000 with no scheduled row and the dialog creates the same change. See §12.

Aggregates: users and charities [P] stats all match Figma ✓ (48,210 / 12,486 / 1,042; 23 / 41 / 1,284,500).

DS in code: what Figma uses that code may lack
- `SensitiveChange` (flow) takes one value + a reason Select/Textarea + an «يطبّق من» date and **always shows the «شوف سجل التدقيق» link**. Figma's charity settings edit has **2 switches + limit + date + reason Textarea, with no audit link in the confirm**. Points adjust has **Type Select + amount + current, with no date**. The composition needs options (switch rows, `appliesFrom: false`, `auditLink: false`) or a sibling.
- Date Field with **time** («10 رجب 1448 · 7:00 م») for scheduled group messages: `date-field` has no time part (`time-slot-picker` exists but is a slot grid).
- Charity channel set (Charity Portal · Email · SMS) for Choice Row checkboxes: `ops/channels.js` holds user channels only. Check whether Wave 2 built a provider-channel set to reuse.
- Everything else maps to existing parts (table in §0).

---

## 12. Conflicts: Figma vs brief, log, seed (Figma wins on screen)

1. **Points earn rate.** The Points tab says «5% من المبلغ» / "5% of the amount" (brief §6c says **2%**), and the numbers fit neither: +125 for a SAR 250 visit and +225 for SAR 450 equal 0.5 point per SAR. At 5 halalas per point that is 2.5%. Show the drawn rows and copy as they are. For new automatic earns use the brief's 2% (1 point = 5 halalas). Report this to the design chat.
2. Points adjust (7.5) has **no «يطبّق من» date and no reason Select**; it applies at once («تنضاف للرصيد على طول»). Brief §6b asks for date + Select + note. Figma wins.
3. Confirm alerts 7.6 and 9.5 have **no «شوف سجل التدقيق» link** (§6b), and the toasts have no action. This is the same as Wave 2 conflict 24.
4. Edit charity settings: one reason **Textarea**, no reason Select, no separate note (§6b).
5. The Block dialog is drawn for **Khalid Al-Mutairi (U-17320)**, but its entry point is Noura's page top. Code: the dialog uses the current user's data (name, upcoming booking count). The Khalid copy is the template.
6. The Block channels are SMS · Email · WhatsApp, with **no Nabdi app** (§6g lists all 4). Message user / group have all 4 with Email unticked or WhatsApp unticked by default. Charity messages use Portal · Email · SMS (no WhatsApp). Reject and Suspend have channels in copy only.
7. Group message Gregorian hint «21 ديسمبر 2026» / "21 Dec 2026" for **10 Rajab 1448**. By the demo calendar (8 Rajab = 17 Dec 2026, 1 Shaaban = 9 Jan 2027) 10 Rajab = **19 Dec 2026**. Compute it from the calendar; don't copy 21.
8. Wasl cases are dated **12, 14 and 15 Rajab 1448**, after demo today (8 Rajab). Treat them as planned or treatment dates, or report. The Cases count is «18 حالة» while active = 14 and completed = 96; 18 is probably "this list" (14 shown after Show more + 4). Keep it as drawn.
9. HC-3307 is SAR 450 by Riaya Al-Oula Centre on Noura's tab, but SAR 4,500 by Taiba home care in the brief's RF-0912 worked example and the seed. Keep the brief and seed for Finance. On Noura's Bookings tab, either show the seed record (which changes the drawn copy) or keep the drawn row. Lead decides; report.
10. OR-11820 vs OR-11846: Figma's short pharmacy order is OR-11820 (5 Rajab), and complaint NB-T-2304 is dated 6 Rajab. In the seed, the incomplete order with NB-T-2304 is OR-11846.
11. BK-48211 is Family medicine SAR 250 on 8 Rajab in Figma, and Dentistry SAR 350 on 10 Rajab in the seed.
12. Message user / Adjust points copy refers to a **dental appointment** complaint and refund, and the adjust reason cites NB-T-2304, which is the pharmacy ticket. These are sample prefills; keep them word for word.
13. AU-20905 (seeded audit entry, Wasl 50,000 → 75,000 from 1 Shaaban, by Hind Al-Salem on 6 Rajab) vs the Commission tab (no scheduled row) and the dialog flow that creates it. Either drop AU-20905 from the seed so the demo flow creates it, or show it as a scheduled change-log row and pre-fill. Figma's frame is the state before the change.
14. CHR-0031 licence no. `1447-NCNP-2218` (Figma) vs `NCNP-0000031` (seed placeholder).
15. Noura joined 3 Shawwal 1446 (Figma) vs 4 Safar 1447 (seed).
16. **Equal heights** (rule 8) are not met in Figma: Noura Details main 636 / side 544, Wasl Overview card 300 / side 520, CHR-0031 main 1128 / side 810. These are column stacks, not side-by-side cards in a row. Equal heights hold for stat rows, 768 cards and the Commission tab (240/240). Treat the columns as top-aligned stacks.
17. **768 drops**:
    - Noura Details: the Language row, the Family card and the Recent activity card.
    - Wasl 768: the Contact card, «كل الحالات» and CH-0322.
    - Charities 768: Show more, and Aman is not shown.
    - Page actions collapse into ⋯ menus whose content is not drawn.
18. The CHR-0031 breadcrumb tail is the id «CHR-0031», not the charity name (Wave 2 PR requests may differ).
19. Tab badges / counts: none are drawn on the Users or Charities tabs. The sidebar Charities badge = 1 (WAVE1).
20. EN language switch in the header reads "Arabic" (the shell is already coded; noted only).

## 13. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Users
- Unblock entry point: a blocked user's profile page top (swap «احظر المستخدم» → «ارفع الحظر» / "Lift block"?, or ⋯ on Blocked rows). There is no blocked-profile frame and no Blocked badge on the profile.
- New points ledger row after an adjustment (+300, «تعديل يدوي» / "Manual adjustment"?, by the signed-in admin) and the balance + «تساوي 77 ر.س» update. Also the «خصم نقاط» / "Deduct points" Type option and its validation (it can't go below 0).
- Select option lists: block reasons, group options (only «حجزوا آخر 90 يوم» is drawn), cities, statuses.
- Reach count should follow group + city + channels (3,214 is the drawn sample).
- Search query value in No results (the field shows the placeholder). Loading and Error states for both lists (reuse WAVE2 §8.1–8.2 with new copy).
- 768: ⋯ menu content (Export; Block on a profile), tabs 2–4 of the profile, the Family and Activity cards.
- Profile Bookings rows / complaint rows → Wave 4 detail pages (not wired now).
- Disabled channel with reason (e.g. no email on file) is not drawn (§6g).
- Message user contacts are not shown or masked in the drawing.

Charities
- No editable state of the settings card on CHR-0031 before approval, and no rule for whether the switches there go through 6b. Proposal: editable without audit before approval, because they are part of the approval.
- Document «شوف» viewer for charity docs (reuse `DocumentViewerDialog`). There is no "return with note" or unverified-doc state for charities.
- CHR-0028 / CHR-0010 detail pages; a reactivate (unsuspend) flow for a suspended charity; an invite resend.
- Change-log row copy for the scheduled 75,000 change. Hold or commission switch changes in the same dialog: confirm copy only covers the limit.
- Case detail page (CH-xxxx) and the ⋯ row menus.
- Message charity from CHR-0031 (dialog drawn for Wasl only).
- Approved list after approval: Balsam row (cases 0, held 0, approved 8 Rajab 1448).
- Option lists for reject / suspend reasons.
- Prototype links were not read directly (`get_interaction_context` not used); every "leads to" line comes from the design log, brief and frame names.

## 14. Frames not read

- Read in full (AR + EN): every frame in the task list. Noura Details AR was read with `get_design_context` + screenshot; all others with a read-only `use_figma` dump (text, component variants, icons).
- Not read in detail:
  - icon names of the 768 Primary round buttons on the Charities / CHR / Wasl 768 frames (assumed the same as 1440: `user-add`, `tick-circle`, `sms`);
  - the Empty-state icon wrap styling;
  - the AR overlay caption texts (labels only, e.g. «نافذة · حظر المستخدم»);
  - the EN captions `42:31040`–`42:31051`.
- No `get_screenshot` was taken except Noura Details (returned with the design context). The visual checks for the other frames rely on the structure dumps (sizes, variants).
- Shell (sidebar / header) on every frame: only the breadcrumb texts were read (shell already coded, WAVE1_MAP §0).

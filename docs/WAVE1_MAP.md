# Wave 1 Foundation — Figma map

Read-only extraction from the three Main Portal Figma files, for coding Wave 1 (admin team + session, audit log, list-page tops, dashboard, detail-route ids, header search).

- File A `00DD9W3Jfe3TQPJLWTzfwU` (Shell, Auth, Providers, Users, Charities, Settings, Alerts, Help, Dashboard)
- File B `CRBmOBCdC0imlvtisr9uCf` (Bookings, Finance, Supply, Reports)
- File C `afc9UXD5DRL9n7NsIVm1cP` (Banners, Notifications, Shipping, Noof)

Rules used:
- Copy is word for word from `get_design_context`. Nothing was translated by me. When an EN twin was not read, the EN cell says "EN not read".
- Each node id was resolved with get_design_context or get_metadata, and the frame name it returned matches the label here.
- **Figma wins over the brief.** Every conflict is listed in section 8.
- AR frames list cells right to left. Every table below is put back into logical order, and each AR row was checked against its EN twin.
- A Badge drawn with only `variant=Success` and no label falls back to the component default «مؤكد» / "Confirmed".

---

## 0. Shared shell (every frame)

### Sidebar (AR / EN), same in every frame

| Group | AR item · badge | EN item · badge |
|---|---|---|
| Brand | إدارة نبضي · لوحة الإدارة | Nabdi admin · Admin console |
| — | لوحة التحكم | Dashboard |
| التشغيل / Operations | المستخدمون | Users |
| | مزودو الخدمة · **4** | Providers · **4** |
| | الجمعيات الخيرية · **1** | Charities · **1** |
| | الحجوزات والطلبات · **3** | Bookings & orders · **3** |
| المال / Money | المالية والتسويات · **1** | Finance · **1** |
| النمو والتواصل / Growth | البانرات والعروض | Banners & offers |
| | الإشعارات | Notifications |
| المنصة / Platform | الشحن والتوصيل · **3** | Shipping & delivery · **3** |
| | نوف · **12** | Noof · **12** |
| | نبضي للتوريد · **3** | Nabdi Supply · **3** |
| | التقارير | Reports |
| | الإعدادات | Settings |
| User card | ريم الحربي · مشرفة عامة · رح | Reem Al-Harbi · Super admin · RH |

What each sidebar badge counts. Each one is a count of things to act on, never a platform total:

| Badge | Value | Matches |
|---|---|---|
| Providers | 4 | new requests tab stat «طلبات جديدة 4» |
| Charities | 1 | «طلبات جديدة 1» |
| Bookings & orders | 3 | open complaints on the Dashboard «3 شكاوى مفتوحة». The Tickets tab also has «قربت تتأخر 3». The badge is 3 either way. |
| Finance | 1 | the weekly settlement ST-1448-28 that is waiting |
| Shipping | 3 | late shipments «متأخرة 3» |
| Noof | 12 | handed-over chats «محوّلة 12» |
| Supply | 3 | the Supply side nav adds up to 2 + 1 (suppliers + disputes); the catalogue also shows 3 duplicates |

### Header (Portal Header, e.g. `I1040:1285` in file B)

- Search pill: «دوّر على مزود أو مستخدم» / "Search providers or users" + Kbd `⌘K`.
- Language switch shows the other language: AR frames «English», EN frames «العربية». Some EN frames say "Arabic" instead, e.g. Dashboard EN 59:11460.
- Bell with an unread dot, then avatar رح / RH.
- Breadcrumb always starts with «الرئيسية» / "Home". The last crumb is the page title.

### User menu (A `3:3757` AR / `5:5661` EN)

| AR | EN |
|---|---|
| ريم الحربي · مشرفة عامة | Reem Al-Harbi · Super admin |
| ملفي الشخصي | My profile |
| الإعدادات | Settings |
| المساعدة | Help |
| English | العربية |
| سجّلي خروجك | Log out |

---

## 1. Admin team (A `46:4376` AR · `53:9242` EN · auditor view `48:7359`)

### Page top

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الإعدادات › فريق الإدارة | Home › Settings › Admin team |
| Primary action | ادعُ مشرف | Invite an admin |
| Settings side nav | فريق الإدارة · الأدوار والصلاحيات · سجل التدقيق · المدن والتخصصات · الضريبة والفواتير · الربط | Admin team · Roles & permissions · Audit log · Cities & specialties · VAT & invoices · Integrations |
| Note | التحقق بخطوتين إجباري لكل المشرفين. أي تغيير في الدور ينحفظ في سجل التدقيق. | Two-step verification is required for every admin. Any role change is saved in the audit log. |
| Columns | المشرف · الدور · آخر دخول · الوضع | Admin · Role · Last active · Status |

### Stat cards

| AR label | EN label | Value | AR caption | EN caption |
|---|---|---|---|---|
| المشرفين | Admins | 10 | في 6 أدوار | Across 6 roles |
| متصلين الحين | Online now | 4 | آخر دخول قبل دقيقة | Last sign-in a minute ago |
| دعوات معلّقة | Pending invites | 1 | تنتهي بعد 5 أيام | Expires in 5 days |
| موقوفين | Paused | 1 | ما يقدر يدخل | Cannot sign in |

### Rows (no AD- ids, phone or 2FA column in the list)

| # | AR name | EN name | Email | Role AR / EN | Last active AR / EN | Status AR / EN |
|---|---|---|---|---|---|---|
| 1 | ريم الحربي | Reem Al-Harbi | reem.h@nabdi.sa | مشرفة عامة / Super admin | الحين / Now | نشط / Active |
| 2 | فهد الشمري | Fahad Al-Shammari | fahad.s@nabdi.sa | العمليات / Operations | قبل 5 دقائق / 5 min ago | نشط / Active |
| 3 | سارة العنزي | Sara Al-Anazi | sara.a@nabdi.sa | الدعم / Support | قبل 12 دقيقة / 12 min ago | نشط / Active |
| 4 | نوال الحربي | Nawal Al-Harbi | nawal.h@nabdi.sa | الدعم · قائدة الفريق / Support · team lead | اليوم 8:40 ص / Today 8:40 am | نشط / Active |
| 5 | ماجد القرني | Majed Al-Qarni | majed.q@nabdi.sa | المالية / Finance | اليوم 9:02 ص / Today 9:02 am | نشط / Active |
| 6 | هند السالم | Hind Al-Salem | hind.s@nabdi.sa | المدير المالي / Finance mgr | أمس 6:15 م / Yesterday 6:15 pm | نشط / Active |
| 7 | لمى القحطاني | Lama Al-Qahtani | lama.q@nabdi.sa | التسويق / Marketing | أمس 4:30 م / Yesterday 4:30 pm | نشط / Active |
| 8 | عبدالعزيز الزهراني | Abdulaziz Al-Zahrani | aziz.z@nabdi.sa | مدقق / Auditor | 2 رجب / 2 Rajab | نشط / Active |
| 9 | تركي العتيبي | Turki Al-Otaibi | turki.o@nabdi.sa | إدارة التوريد / Supply admin | ما دخل للحين / Not signed in yet | دعوة معلّقة / Invite pending |
| 10 | بدر السبيعي | Badr Al-Subaie | badr.s@nabdi.sa | العمليات / Operations | 24 جمادى الآخرة / 24 Jumada II | موقوف / Paused |

### Auditor view (`48:7359`)

- Sidebar user card: عبدالعزيز الزهراني · مدقق · عز.
- The invite button is disabled, with the tooltip «المشرف العام بس يدعو مشرفين». EN tooltip not read.

### Sara Al-Anazi profile (A `48:6936` AR · `53:15182` EN)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الإعدادات › فريق الإدارة › سارة العنزي | Home › Settings › Admin team › Sara Al-Anazi |
| Actions | أرسل رابط كلمة المرور · غيّر الدور | Send password link · Change role |
| Header | سارة العنزي · «AD-07 · sara.a@nabdi.sa» · badge نشط (Success) | Sara Al-Anazi · AD-07 · sara.a@nabdi.sa · Active |
| الدور / Role | الدعم | Support |
| الجوال / Mobile | +966 55 ••• 4120 | +966 55 ••• 4120 |
| التحقق بخطوتين / Two-step verification | مفعّل · تطبيق التحقق | On · authenticator app |
| انضمت / Joined | 12 ربيع الأول 1447 | 12 Rabi I 1447 |
| Card title | وش تقدر تسوي | What she can do |
| Permission | المستخدمين — كامل | Users — Full |
| Permission | الحجوزات والتذاكر — كامل | Bookings & tickets — Full |
| Permission | المبالغ المستردة — لين 500 ر.س | Refunds — Up to SAR 500 |
| Permission | الشحن ونوف — التحويلات | Shipping & Noof — Handovers |
| Link | شوف الأدوار | View roles |
| Card | الجلسات · action «اطلعها من كل الأجهزة» | Sessions · "Sign out everywhere" |
| Session 1 | Chrome على Windows · الرياض — الحين | Chrome on Windows · Riyadh — Now |
| Session 2 | Safari على iPhone · الرياض — أمس 10:12 م | Safari on iPhone · Riyadh — Yesterday 10:12 pm |
| Card | إيقاف الحساب | Pause account |
| Body | لو أوقفت الحساب، تطلع من كل الأجهزة على طول وما تقدر تدخل. التذاكر اللي معها ترجع لقائدة الفريق. | Pausing signs her out of every device at once and blocks sign-in. Her open tickets go back to the team lead. |
| Button | أوقف الحساب | Pause account |

---

## 2. Session expired + Loading

### Session expired dialog (A `9:7447` AR 1440 · `11:9343` EN 1440)

The dialog is drawn over the Providers page. The 768 twins `9:7904` / `11:10057` were not read.

| Part | AR | EN |
|---|---|---|
| Title | انتهت جلستك | Your session has ended |
| Body | ما كان فيه أي نشاط من 30 دقيقة، فطلّعناك عشان أمان البيانات. ادخل من جديد وترجع لنفس الصفحة. | There was no activity for 30 minutes, so we signed you out to keep the data safe. Sign in again to come back to this page. |
| Secondary (Outline) | اطلع | Leave |
| Primary | ادخل من جديد | Sign in again |

### Loading

- Dashboard Loading `58:12695` has no Loading copy.
- It shows the crumb «لوحة التحكم», the actions «التقارير» and «ادعُ مزود», and skeletons only.
- The Signing-in state `9:8226` was not read.

---

## 3. Audit log (A `46:5700` AR · `53:11325` EN)

### Page top

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الإعدادات › سجل التدقيق | Home › Settings › Audit log |
| Action | صدّر | Export |
| Search | دوّر برقم التغيير أو الاسم | Search by change ID or name |
| Area filter | كل الأقسام | All areas |
| Period filter | آخر 30 يوم | Last 30 days |
| Count | 6 تغييرات من 214 | 6 of 214 changes |
| Columns | التغيير · بواسطة · يطبّق من · النوع | Change · By · Applies from · Type |

The filter option lists are not drawn. Device and IP are not in the list; they appear only on the entry page.

### Rows

All 6 drawn rows come from demo flows. No older seed rows are drawn. The other 208 entries exist only in the total of «214».

| Id | Change AR | Change EN | Meta AR | Meta EN | By | Applies from | Type AR / EN | Source flow |
|---|---|---|---|---|---|---|---|---|
| AU-20931 | رسوم الرياض لنفس اليوم من 25 إلى 22 ر.س | Riyadh same-day fee from SAR 25 to 22 | AU-20931 · الشحن · اليوم 9:12 ص | AU-20931 · Shipping · Today 9:12 am | ريم الحربي | 15 رجب 1448 | رسوم / Fee | Shipping zones (ZN-01) |
| AU-20917 | عمولة مستشفى طيبة من 10% إلى 9% | Taiba Hospital commission from 10% to 9% | AU-20917 · المزودين · 7 رجب 2:14 م | AU-20917 · Providers · 7 Rajab 2:14 pm | هند السالم | 1 شعبان 1448 | عمولة / Commission | Provider commission |
| AU-20905 | حد حالات جمعية وصل من 50,000 إلى 75,000 | Wasl case limit from 50,000 to 75,000 | AU-20905 · الجمعيات · 6 رجب 11:30 ص | AU-20905 · Charities · 6 Rajab 11:30 am | هند السالم | 1 شعبان 1448 | حد / Limit | Charity limit |
| AU-20896 | مصفوفة الإشعارات: تذكير الموعد صار واتساب و SMS | Reminders now go by WhatsApp + SMS | AU-20896 · الإشعارات · 5 رجب 3:05 م | AU-20896 · Notifications · 5 Rajab 3:05 pm | لمى القحطاني | 5 رجب 1448 | قاعدة / Rule | Notification matrix |
| AU-20884 | شغّلنا قاعدة الأعراض الطارئة في نوف | Turned on the Noof emergency rule | AU-20884 · نوف · 3 رجب 10:20 ص | AU-20884 · Noof · 3 Rajab 10:20 am | ريم الحربي | 3 رجب 1448 | قاعدة / Rule | Noof settings |
| AU-20871 | دعوة تركي العتيبي بدور إدارة التوريد | Invited Turki Al-Otaibi as Supply admin | AU-20871 · الفريق · 2 رجب 1:45 م | AU-20871 · Team · 2 Rajab 1:45 pm | ريم الحربي | 2 رجب 1448 | فريق / Team | Admin invite |

### No results (A `48:8267` AR; EN `53:17541` not read)

- Filters: «AU-30412» · «الضريبة» · «آخر 7 أيام».
- Title: «ما لقينا تغيير بهالرقم».
- Body: «جرّب رقم ثاني أو وسّع الفترة. السجل يحفظ كل تغيير من أول يوم.»
- Button: «امسح الفلاتر».

### Entry AU-20917 (A `48:6525` AR · `53:14493` EN)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | … › سجل التدقيق › AU-20917 | … › Audit log › AU-20917 |
| Action | افتح ملف المزود | Open provider profile |
| Alert | التغيير ينطبق على المدفوعات الجديدة بس من 1 شعبان 1448. المدفوعات اللي قبلها تبقى على 10%. | The change applies to new payments only from 1 Shaaban 1448. Earlier payments stay at 10%. |
| Card | التغيير | Change |
| البند / Item | عمولة مستشفى طيبة | Taiba Hospital commission |
| قبل / Before | 10% | 10% |
| بعد / After | 9% | 9% |
| يطبّق من / Applies from | 1 شعبان 1448 · 9 يناير 2027 | 1 Shaaban 1448 · 9 Jan 2027 |
| ينطبق على / Applies to | المدفوعات الجديدة بس | New payments only |
| السبب / Reason | تجديد العقد بعد مراجعة الأداء | Contract renewal after a performance review |
| Card | مين ومتى | Who and when |
| بواسطة / By | هند السالم · المدير المالي | Hind Al-Salem · Finance manager |
| الوقت / Time | الأربعاء 7 رجب 1448 · 2:14 م | Wed 7 Rajab 1448 · 2:14 pm |
| الجهاز / Device | Chrome على Windows · الرياض | Chrome on Windows · Riyadh |
| عنوان IP / IP address | 10.0.•••.24 | 10.0.•••.24 |
| Timeline | السجل | Activity |
| 1 | طلب التغيير فهد الشمري (العمليات) — 7 رجب · 1:50 م | Requested by Fahad Al-Shammari (Operations) — 7 Rajab · 1:50 pm |
| 2 | أكّدته هند السالم — 7 رجب · 2:14 م | Confirmed by Hind Al-Salem — 2:14 pm |
| 3 | انرسل للمزود بالإيميل وبوابة المزود — 7 رجب · 2:15 م | Sent to the provider by email and in the provider portal — 2:15 pm |
| 4 | يبدأ التطبيق — 1 شعبان 1448 | Takes effect — 1 Shaaban 1448 |

---

## 4. Module list pages — page tops

Legend:
- **[P]** = platform total (just a number).
- **[A]** = count of things to act on.
- **Primary** = the filled button. The other actions are Outline.
- **No tab counts are drawn on any tab in any frame.**

### 4.1 Providers (A `15:4376` New · `15:5728` Waiting · `15:6352` Activated · `23:10780` Suspended empty; EN `27:11613` · `27:12771` · `27:13639`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › مزودو الخدمة | Home › Providers |
| Tabs | طلبات جديدة · بانتظار العقد · مفعّلون · موقوفون | New requests · Waiting for contract · Activated · Suspended |
| Actions | صدّر · **Primary** ادعُ مزود | Export · **Primary** Invite provider |
| Filters | دوّر بالاسم أو رقم الطلب · كل المدن · كل الأنواع · مسح الفلاتر | Search by name or request no. · All cities · All types · Clear filters |

Stats (the same on every tab):

| AR | EN | Value | AR caption | EN caption | Kind |
|---|---|---|---|---|---|
| طلبات جديدة | New requests | 4 | 2 ناقصة مستندات | 2 missing documents | [A] |
| بانتظار العقد | Waiting for contract | 2 | أقدم عقد من 28 جمادى الآخرة | Oldest sent 28 Jumada II | [A] |
| مفعّلون | Activated | 186 | في 14 مدينة | In 14 cities | [P] |
| موقوفون | Suspended | 0 | ما فيه أحد موقوف الحين | Nobody is suspended now | [A] |

Table counts:

| Tab | AR | EN |
|---|---|---|
| New | 4 طلبات | 4 requests |
| Waiting | عقدين | 2 contracts |
| Activated | 186 مزود | 186 providers |
| Suspended | 0 مزود | EN not read |

Suspended empty state (`23:10780`):
- Title: «ما فيه مزود موقوف».
- Body: «لما توقف مزود يظهر هنا مع سبب الإيقاف وتاريخه، وتقدر ترجّعه من هنا.»
- Button: «شوف المفعّلين».

### 4.2 Users (A `30:4376` All · `30:5261` Active · `30:5963` Blocked; EN `42:12362` · `42:13623` · `42:14633`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › المستخدمون | Home › Users |
| Tabs | الكل · نشطون · محظورون | All · Active · Blocked |
| Actions | صدّر · **Primary** راسل مجموعة | Export · **Primary** Message a group |
| Filters | دوّر بالاسم أو الجوال أو رقم المستخدم · كل المدن · كل الأوضاع · مسح الفلاتر | Search by name, mobile or user no. · All cities · All statuses · Clear filters |
| Count (All / Active / Blocked) | 48,210 مستخدم / 12,486 نشط هالشهر / 7 محظورين | 48,210 users / 12,486 active this month / 7 blocked |

Stats:

| AR | EN | Value | AR caption | EN caption | Kind |
|---|---|---|---|---|---|
| كل المستخدمين | All users | 48,210 | في 33 مدينة | In 33 cities | [P] |
| نشطون هالشهر | Active this month | 12,486 | زاد 6% عن الشهر اللي فات | Up 6% vs last month | [P] |
| جدد هالأسبوع | New this week | 1,042 | من التطبيق 81% | 81% from the app | [P] |
| محظورون | Blocked | 7 | آخرهم 2 رجب | Latest on 2 Rajab | [A] |

Blocked tab note:
- AR: «الحظر يوقف الحجز والطلبات بس، وتبقى بياناته وحجوزاته السابقة. كل حظر وفك حظر يتسجّل في سجل التدقيق.»
- EN: "Blocking stops bookings and orders only; their data and past bookings stay. Every block and unblock is logged in the audit log."

### 4.3 Charities (A `33:7854` New · `33:8588` Approved · `33:9291` Rejected; EN `42:20272` · `42:21098` · `42:22099`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الجمعيات الخيرية | Home › Charities |
| Tabs | طلبات جديدة · معتمدة · مرفوضة وموقوفة | New requests · Approved · Rejected & suspended |
| Actions | صدّر · **Primary** ادعُ جمعية | Export · **Primary** Invite charity |
| Filters | دوّر باسم الجمعية أو رقمها · كل المدن · كل الأوضاع | Search by charity name or no. · All cities · All statuses |
| Count (New / Approved / Rejected) | طلب واحد / 23 جمعية / جمعيتين | 1 request / 23 charities / 2 charities |
| Note (New) | الجمعيات تسجّل من بوابة الجمعيات. نتحقق من ترخيص المركز الوطني لتنمية القطاع غير الربحي قبل الاعتماد. | Charities sign up from the Charity Portal. We check the NCNP licence before approval. |

Stats:

| AR | EN | Value | Caption AR / EN | Kind |
|---|---|---|---|---|
| طلبات جديدة | New requests | 1 | جاهزة للاعتماد / Ready to approve | [A] |
| جمعيات معتمدة | Approved charities | 23 | في 11 مدينة / In 11 cities | [P] |
| حالات نشطة | Active cases | 41 | عند 17 جمعية / Across 17 charities | [P] |
| محجوز في نبضي | Held in Nabdi | 1,284,500 ر.س / SAR 1,284,500 | لـ 26 حالة في التنفيذ / For 26 cases in progress | [P] |

### 4.4 Bookings & orders (B `1003:54` · `1003:3285` · `1003:3964` · `1003:4640`; EN `1014:6262` · `1014:7712` · `1014:8667` · `1014:9621`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الحجوزات والطلبات | Home › Bookings & orders |
| Tabs | الحجوزات · الزيارات المنزلية · طلبات الصيدلية · الشكاوى والتذاكر | Bookings · Home visits · Pharmacy orders · Complaints & tickets |
| Actions | صدّر · **Primary** افتح تذكرة | Export · **Primary** Open ticket |

Stats per tab:

| Tab | Stat AR | Value | Caption AR | Kind |
|---|---|---|---|---|
| Bookings | حجوزات اليوم | 1,284 | زاد 8% عن الخميس اللي فات | [P] |
| | قيمة الحجوزات هالشهر | 2,416,800 ر.س | من 1 رجب | [P] |
| | ملغية هالأسبوع | 46 | منها 12 من المزود | [P] |
| | نسبة الحضور | 94% | آخر 30 يوم | [P] |
| Home visits | زيارات اليوم | 18 | 4 منها الحين في الطريق | [P] |
| | زيارات هالأسبوع | 86 | زاد 11% عن الأسبوع اللي فات | [P] |
| | متوسط وقت الوصول | 34 دقيقة | من تأكيد الطلب | [P] |
| | متأخرة | 1 | الفريق تأخر 20 دقيقة | [A] |
| Pharmacy | طلبات اليوم | 64 | زاد 5% … | [P] |
| | في الشحن | 27 | مع OTO | [P] |
| | متأخرة | 3 | أقدمها من 6 رجب | [A] |
| | وصلت ناقصة | 2 | هالأسبوع · فيها تذاكر | [A] |
| Tickets | تذاكر مفتوحة | 23 | 8 منها جديدة اليوم | [A] |
| | قربت تتأخر | 3 | باقي أقل من 6 ساعات | [A] |
| | متأخرة | 1 | صعّدناها تلقائي | [A] |
| | متوسط وقت الحل | 5.2 ساعات | آخر 30 يوم | [P] |

EN labels that were captured:
- "Past SLA" with "Team 20 min late" (home visits).
- "Past SLA" with "Oldest since 6 Rajab" (pharmacy).
- "Close to SLA" with "Under 6 hours left", and "Past SLA" with "Escalated automatically" (tickets).
- The other EN stat labels are drawn in `1014:*` but I did not copy them here. Read them from those frames.

Searches and counts:

| Tab | Search (AR) | Count |
|---|---|---|
| Bookings | دوّر برقم الحجز أو اسم المريض | 1,284 حجز اليوم |
| Home visits | دوّر برقم الزيارة أو اسم المريض | 86 زيارة هالأسبوع |
| Pharmacy | دوّر برقم الطلب أو اسم المريض | 312 طلب هالأسبوع |
| Tickets | دوّر برقم التذكرة أو اسم المستخدم | 23 تذكرة مفتوحة |

- Tickets columns: التذكرة · المسؤول · التصنيف · الوقت المتبقي.
- Tickets note: «كل تذكرة لها مسؤول واحد ووقت رد. إذا خلص الوقت تتصعّد تلقائي لقائد الفريق.»

### 4.5 Finance & settlements (B `1017:55` weekly · `1017:1058` history · `1017:1840` refunds · `1017:2544` rules; EN `1024:6033` · `1024:7444` · `1024:8488` · `1024:9487`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › المالية والتسويات | Home › Finance & settlements |
| Tabs | التسوية الأسبوعية · سجل التسويات · المبالغ المستردة · النقاط والعمولات | Weekly settlement · Settlement history · Refunds · Points & commissions |
| Actions (weekly) | صدّر · **Primary** جهّز التسوية | Export · **Primary** Run settlement |
| Actions (other tabs) | صدّر | Export |

Stats:

| Tab | Stat AR | Value | Caption AR | Kind |
|---|---|---|---|---|
| Weekly | المدفوعات المكتملة | 1,642,380 | 26 مزود · من 4 رجب | [P] |
| | عمولة نبضي مع الضريبة | 174,639 | منها ضريبة 22,779 | [P] |
| | رسوم الدفع مع الضريبة | 47,218.43 | يتحمّلها المزود | [P] |
| | صافي للمزودين | 1.41 مليون | بالضبط 1,411,102.57 | [P] |
| History | آخر تحويل | 1.30 مليون | بالضبط 1,296,415.80 ر.س · 4 رجب | [P] |
| | حوّلنا في 1448 | 32.4 مليون | 27 تسوية | [P] |
| | وقت وصول التحويل | يوم عمل | من سجل البنك | [P] |
| | قيود وافق | 27 من 27 | كلها مرحّلة | [P] |
| Refunds | بانتظار موافقة | 3 | اثنين عند المالية وواحد عند المدير المالي | [A] |
| | مستردة هالأسبوع | 9,420 | 14 استرداد | [P] |
| | على المزودين | 6,180 | تنخصم من تسوياتهم | [P] |
| | تلقائي | 41% | المزود ألغى أو ما حضر | [P] |
| Rules | التزام النقاط | 386,240 | عند 41,280 مستخدم | [P] |
| | نقاط انصرفت هالشهر | 52,610 | من 1 رجب | [P] |
| | عمولة هالأسبوع | 151,860 | قبل الضريبة | [P] |
| | بلاغات برّا نبضي | 3 | جديدة هالأسبوع | [A] |

Weekly steps line:
- AR: «الأسبوع من 4 لين 10 رجب · ينقفل السبت 10 رجب 11:59 م · نحوّل الأحد 11 رجب (20 ديسمبر)»
- EN: "Week 4–10 Rajab · closes Sat 10 Rajab 11:59 pm · transfer Sun 11 Rajab (20 Dec)"

Weekly settlement steps: 1 الاستثناءات · 2 قيود وافق · 3 ملف البنك · 4 الكشوف · 5 اعتماد وتحويل.

Counts:
- History: «28 تسوية في 1448».
- Refunds: «38 استرداد في رجب».

Refund ladder note: «سلّم الموافقات: الدعم لين 500 ر.س، المالية لين 2,000 ر.س، وفوقها المدير المالي. لو المزود غلطان ينخصم المبلغ من تسويته.»

### 4.6 Nabdi Supply (B AR `1025:55` overview · `1025:923` facilities · `1025:1483` suppliers · `1025:2072` orders · `1027:1954` disputes · `1027:2513` commissions · `1027:3049` catalogue · `1027:3632` Noof; EN `1036:6701` · `7936` · `8857` · `9805` · `10726` · `11604` · `12460` · `13403`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › نبضي للتوريد › [section] | Home › Nabdi Supply › [section] |
| Side nav (badges) | نظرة عامة · المنشآت · المزوّدون **2** · الطلبات · النزاعات والمرتجعات **1** · العمولات والتسويات · الكتالوج الموحّد **3** · نوف للتوريد | Overview · Facilities · Suppliers **2** · Orders · Disputes & returns **1** · Commissions · Unified catalogue **3** · Noof for Supply |

Primary action per section:

| Section | AR | EN |
|---|---|---|
| Overview / Facilities / Orders / Disputes | — (Export only) | — |
| Suppliers | ادعُ مزوّد | Invite supplier |
| Commissions | غيّر العمولة | Change commission |
| Catalogue | أضف منتج للكتالوج | Add catalogue item |
| Noof | احفظ | Save |

Stats:

| Section | AR stat | Value | Caption AR | Kind |
|---|---|---|---|---|
| Overview | مبيعات التوريد (ر.س) | 1.86 مليون | زادت 14% عن جمادى الآخرة | [P] |
| | طلبات هالأسبوع | 412 | 38 منها في الشحن | [P] |
| | منشآت تشتري | 218 | نشطة آخر 30 يوم | [P] |
| | مزوّدون معتمدون | 46 | وطلبين جديدة | [P] |
| Facilities | منشآت مسجّلة | 264 | 218 نشطة | [P] |
| | مشتريات هالشهر | 1.86 مليون | — | [P] |
| | أكبر منشأة | الريحان | 186 طلب هالشهر | [P] |
| Suppliers | مزوّدون معتمدون | 46 | في 9 مدن | [P] |
| | طلبات انضمام | 2 | وحدة تنتظر مستند | [A] |
| | متوسط تقييم المزوّد | 4.6 | من 5 · آخر 90 يوم | [P] |
| Orders | طلبات هالأسبوع | 412 | 486,300 | [P] |
| | بانتظار قبول المزوّد | 17 | أقدمها من أمس | [A] |
| | في الشحن | 38 | مع OTO | [P] |
| Disputes | نزاعات مفتوحة | 1 | باقي على مهلتها يومين | [A] |
| | مرتجعات هالشهر | 7 | 5 منها انقفلت | [P] |
| | متوسط الحل | 3 أيام | آخر 90 يوم | [P] |
| Commissions | عمولة نبضي | 4% | من 1 محرم 1448 | [P] |
| | عمولة هالشهر | 74,400 | من 1.86 مليون | [P] |
| | تسوية الأسبوع | 466,848 | لـ 31 مزوّد · الأحد 11 رجب | [P] |
| Catalogue | منتجات الكتالوج | 3,412 | في 18 فئة | [P] |
| | مكررة تحتاج دمج | 3 | — | [A] |
| | منتجات بانتظار المراجعة | 12 | أضافها المزوّدون هالأسبوع | [A] |

### 4.7 Reports (B `1040:1046` AR 1448 · `1042:2136` EN 1448 · `1040:1911` AR 1447 · `1042:3525` EN 1447)

| Part | AR | EN |
|---|---|---|
| Breadcrumb (`I1040:1285;1002:3917`) | الرئيسية › التقارير | Home › Reports |
| Tabs | 1448 حتى الآن · 1447 · فترة مخصّصة | 1448 so far · 1447 · Custom period |
| Actions | **Primary** صدّر التقرير (only action) | **Primary** Export report |
| Period 1448 (`1040:1415`) | من 1 محرم إلى 8 رجب 1448 · 16 يونيو إلى 17 ديسمبر 2026 | 1 Muharram to 8 Rajab 1448 · 16 June to 17 December 2026 |
| Period 1447 (`1040:2243` / `1042:3533`) | من 1 محرم إلى 29 ذو الحجة 1447 · 26 يونيو 2025 إلى 15 يونيو 2026 | 1 Muharram to 29 Dhu al-Hijjah 1447 · 26 June 2025 to 15 June 2026 |

Stats (all [P]). 1448 is in `1040:1522` / EN `1042:2147`; 1447 is in `1040:2340` / EN `1042:3536`:

| AR | EN | 1448 | 1447 | AR caption 1448 / 1447 | EN caption 1448 / 1447 |
|---|---|---|---|---|---|
| الحجوزات والطلبات | Bookings and orders | 96,480 | 142,300 | منها 21,350 طلب صيدلية / منها 29,600 طلب صيدلية | Incl. 21,350 pharmacy orders / Incl. 29,600 pharmacy orders |
| قيمة الطلبات | EN 1448 "Order value (SAR)" + "38,640,200"; EN 1447 "Order value" + "SAR 51,920,400" | 38,640,200 ر.س | 51,920,400 ر.س | كل اللي دفعه المرضى عبر نبضي | Everything patients paid through Nabdi |
| دخل نبضي | Nabdi revenue | 3,512,400 ر.س | 4,718,600 ر.س | العمولات بعد الخصومات والمستردات | Commission after discounts and refunds |
| المزودون النشطون | Active providers | 186 | 141 | في 14 مدينة / في 11 مدينة | In 14 cities / In 11 cities |

1448 body (`1040:1315` AR / `1042:2139` EN), each AR / EN:

**Orders by type**
- Title: الطلبات حسب النوع / Orders by type.
- Centre: 96,480 طلب / 96,480 orders.
- حجوزات العيادات / Clinic bookings 52,310.
- طلبات الصيدلية / Pharmacy orders 21,350.
- الزيارات المنزلية / Home visits 11,640.
- الأشعة والمختبر / Imaging and lab 11,180.
- Foot: «حجوزات العيادات أكثر من نصف الطلبات.» / "Clinic bookings are more than half of all orders."

**Order value by month**
- Title: قيمة الطلبات حسب الشهر / Order value by month.
- Unit line: بالمليون ريال / In millions of SAR.
- Values: محرم 5.1 · صفر 5.6 · ربيع 1 6.0 · ربيع 2 6.4 · جمادى 1 6.9 · جمادى 2 7.0 · رجب 1.6. EN axis labels: Muh, Saf, Rab I, Rab II, Jum I, Jum II, Raj.
- Foot: «رجب لين الحين (8 أيام) · أعلى شهر جمادى الآخرة 7.0 مليون ر.س» / "Rajab so far (8 days) · highest month Jumada II, SAR 7.0 million".

**Service quality: جودة الخدمة / Service quality**

| AR | EN | Value |
|---|---|---|
| متوسط التقييم | Average rating | 4.7 من 5 / 4.7 of 5 |
| عدد التقييمات | Reviews | 38,120 |
| شكاوى انحلت خلال 48 ساعة | Complaints solved within 48 h | 94% |
| المبالغ المستردة | Refunded | 1.2% من الطلبات / 1.2% of orders |
| نوف حلّها بدون موظف | Noof solved without staff | 81% |
| شحنات وصلت في وقتها | Shipments on time | 96% |

**Orders by city**
- Title: الطلبات حسب المدينة / Orders by city.
- Subtitle: عدد الحجوزات والطلبات / Number of bookings and orders.

| City AR | City EN | Value |
|---|---|---|
| الرياض | Riyadh | 38,900 |
| جدة | Jeddah | 21,400 |
| الدمام | Dammam | 11,200 |
| مكة | Makkah | 8,600 |
| المدينة | Madinah | 6,900 |
| مدن ثانية | Other cities | 9,480 |

- Foot: «الرياض فيها 40% من الطلبات.» / "Riyadh has 40% of all orders."

**Top providers: أكثر المزودين طلبات · حسب قيمة الطلبات / Top providers · By order value**

| AR | EN | Volume and value |
|---|---|---|
| مستشفى طيبة | Taiba Hospital | 8,940 حجز · 3,214,600 ر.س |
| مستشفى رواء التخصصي | Rawa Specialist Hospital | 6,120 حجز · 2,486,300 ر.س |
| صيدلية الريحان الطبية | Al Rayhan Medical Pharmacy | 7,830 طلب · 1,102,400 ر.س |
| مركز الرؤية للعيون | Al-Ruya Eye Centre | 2,310 حجز · 968,200 ر.س |
| مركز ابتسامة نجد | Najd Smile Dental Centre | 1,980 حجز · 742,900 ر.س |

- Button: كل المزودين / All providers.

**Ready-made reports**
- Title: تقارير جاهزة للتنزيل / Ready-made reports.
- Subtitle: «كل تقرير يطلع للفترة اللي اخترتها فوق.» / "Each report covers the period you picked above."
- Every report has an Excel and a PDF button.

| AR report | AR description | EN report | EN description |
|---|---|---|---|
| الإيرادات والعمولات | عمولة كل مزود والضريبة ورسوم الدفع. | Revenue and commission | Each provider’s commission, VAT and payment fees. |
| الحجوزات والطلبات | حسب النوع والمدينة والمزود، بدون بيانات المرضى. | Bookings and orders | By type, city and provider, without patient details. |
| التسويات والتحويلات | كل تسوية أسبوعية وقيد وافق وملف البنك. | Settlements and transfers | Every weekly settlement, Wafeq entry and bank file. |
| المبالغ المستردة | كل استرداد ومن اعتمده ومين تحمّله. | Refunds | Every refund, who approved it and who bore it. |
| أداء المزودين | الطلبات والتقييم والإلغاء لكل مزود. | Provider performance | Orders, rating and cancellations per provider. |
| الشكاوى والتذاكر | المهلة والتصعيد ووقت الحل. | Complaints and tickets | Deadlines, escalations and time to solve. |

**Privacy note**
- AR: «التقارير ما فيها بيانات المرضى الشخصية، بس أرقام وإجماليات.»
- EN: "Reports never hold patients’ personal details, only counts and totals."

The 1447 body cards have the same layout. Their values were not read: only the stats and period were taken from 1447.

### 4.8 Banners & offers (C `1003:55` All · `1003:3324` Active (not read) · `1003:3809` Scheduled · `1003:4311` Ended; EN `1014:2959` All; EN `1014:4483` / `5170` / `5971` not read)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › البانرات والعروض | Home › Banners & offers |
| Tabs | الكل · نشطة · مجدولة · منتهية | All · Active · Scheduled · Ended |
| Actions | صدّر · **Primary** بانر جديد | Export · **Primary** New banner |
| Filters | دوّر باسم البانر أو رقمه · كل المدن · كل الأماكن · مسح الفلاتر | Search by banner name or no. · All cities · All placements · Clear filters |
| Count | 7 بانرات | 7 banners |
| Columns | البانر · المكان · المدة · الوضع · نسبة النقر | Banner · Placement · Schedule · Status · CTR |

Export appears only on the All tab. Scheduled and Ended show «بانر جديد» only.

Stats:

| AR | EN | Value | Caption AR / EN | Kind |
|---|---|---|---|---|
| بانرات نشطة | Active banners | 3 | واثنين مجدولة / 2 scheduled | [P] |
| مشاهدات هالأسبوع | Views this week | 1.2 مليون / 1.2M | زادت 9% عن اللي فات / Up 9% on last week | [P] |
| نقرات هالأسبوع | Clicks this week | 41,280 | من 4 لين 10 رجب / 4–10 Rajab | [P] |
| متوسط نسبة النقر | Average CTR | 3.4% | المعدّل الطبيعي من 2 لين 4 / Normal range 2 to 4 | [P] |

### 4.9 Notifications (C `1007:55` Matrix · `1007:957` Templates · `1007:1549` Campaigns · `1007:2051` Send log; EN `1015:9449` · `1015:10430` · `1015:11360` · `1015:12186`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الإشعارات | Home › Notifications |
| Tabs | مصفوفة الإشعارات · القوالب · الحملات · سجل الإرسال | Matrix · Templates · Campaigns · Send log |

Actions per tab:

| Tab | AR | EN |
|---|---|---|
| Matrix | حملة جديدة · **Primary** احفظ التغييرات | New campaign · **Primary** Save changes |
| Templates | **Primary** قالب جديد | **Primary** New template |
| Campaigns | **Primary** حملة جديدة | **Primary** New campaign |
| Send log | صدّر · **Primary** حملة جديدة | Export · **Primary** New campaign |

Stats on Matrix, Templates and Send log (all [P]; «ما وصلت» could also be read as [A]):

| AR | EN | Value | Caption AR / EN |
|---|---|---|---|
| نسبة الوصول | Delivery rate | 98.9% | آخر 30 يوم / Last 30 days |
| رسائل هالأسبوع | Messages this week | 284,310 | منها 61% واتساب / 61% by WhatsApp |
| ما وصلت | Failed | 3,127 | أغلبها أرقام بدون واتساب / Mostly numbers without WhatsApp |
| تكلفة الرسائل هالشهر | Messaging cost this month | 18,420 ر.س / SAR 18,420 | رسائل نصية وواتساب / SMS and WhatsApp |

Campaigns tab stats:

| AR | EN | Value | Caption AR / EN |
|---|---|---|---|
| حملات هالشهر | Campaigns this month | 6 | وحدة مجدولة / 1 scheduled |
| وصلت لـ | Reached | 86,420 | مستخدم / users |
| نسبة الفتح | Open rate | 41% | واتساب أعلى من النصية / WhatsApp beats SMS |

**Matrix**
- Note AR: «رسائل المريض ما تطلع بالتطبيق لحاله: لازم معها رسالة نصية أو واتساب.»
- Note EN: "Patient messages never go by the app alone: SMS or WhatsApp always goes with them."
- Columns: الحدث · المستلم · التطبيق · رسالة نصية · واتساب · الإيميل / Event · Recipient · App · SMS · WhatsApp · Email.

| Event AR | Detail AR | Event EN | Detail EN | Recipient AR / EN |
|---|---|---|---|---|
| تأكيد الحجز | بعد الدفع مباشرة | Booking confirmed | Right after payment | المريض / Patient |
| تذكير قبل الموعد | قبل الموعد بيوم وبساعتين | Appointment reminder | A day and 2 hours before | المريض / Patient |
| المزود ألغى الموعد | مع رابط حجز موعد ثاني | Provider cancelled | With a rebooking link | المريض / Patient |
| الطلب في الطريق | مع رابط التتبع من OTO | Order on the way | With the OTO tracking link | المريض / Patient |
| اعتمدنا الاسترداد | المبلغ والمدة | Refund approved | Amount and timing | المريض / Patient |
| حجز جديد | لفرع المزود | New booking | To the provider branch | المزود / Provider |
| تحويل التسوية | مع كشف الحساب | Settlement transferred | With the statement | المزود / Provider |
| طلب توريد جديد | من منشأة | New Supply order | From a facility | المزوّد / Supplier |

**Other tabs**
- Templates columns: القالب · القنوات · آخر تعديل · واتساب / Template · Channels · Last edited · WhatsApp.
- Campaigns columns: الحملة · الجمهور · الإرسال · الوضع · وصلت / Campaign · Audience · Send time · Status · Delivered.
- Send log:
  - Search: «دوّر برقم الجوال أو الرسالة» / "Search by mobile or message".
  - Filters: كل القنوات / All channels, كل الأوضاع / All statuses.
  - Count: «5 رسائل من 284,310» / "5 of 284,310 messages".
  - Columns: المستلم · الرسالة · الوقت · الوضع · القناة.

### 4.10 Shipping & delivery (C `1017:55` Shipments · `1017:1172` Late · `1017:1619` Zones · `1017:2085` Settings (not read); EN `1023:2913` · `1023:4371` · `1023:5150`; EN `1023:5975` not read)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › الشحن والتوصيل | Home › Shipping & delivery |
| Tabs | الشحنات · المتأخرة · المناطق والرسوم · الإعدادات | Shipments · Late · Zones & fees · Settings |
| Actions | Shipments / Late: **Primary** صدّر (only action); Zones: **Primary** منطقة جديدة | Export; New zone |
| Filters | دوّر برقم الطلب أو البوليصة · كل المناطق · كل الأوضاع · مسح الفلاتر | Search by order or waybill no. · All zones · All statuses · Clear filters |
| Count | 6 شحنات من 486 | 6 of 486 shipments |
| Columns | الشحنة · شركة الشحن · المنطقة · الوضع · الموعد | Shipment · Carrier · Zone · Status · Due |

Stats (Shipments tab only):

| AR | EN | Value | Caption AR / EN | Kind |
|---|---|---|---|---|
| شحنات اليوم | Shipments today | 486 | عن طريق OTO / Through OTO | [P] |
| وصلت في وقتها | On time | 96.2% | آخر 30 يوم / Last 30 days | [P] |
| متأخرة | Late | 3 | أقدمها من أمس / Oldest from yesterday | [A] (= sidebar 3) |
| متوسط التوصيل | Average delivery | 5.4 ساعات / 5.4 hours | داخل الرياض / Within Riyadh | [P] |

Late tab note:
- AR: «3 شحنات تأخرت عن موعدها. بلّغ المريض بالنصية أو واتساب، ولو تأخرت أكثر من يومين افتح تذكرة.»
- EN: "3 shipments are past their due time. Tell the patient by SMS or WhatsApp, and open a ticket if it is more than 2 days late."
- Columns: الشحنة · السبب من OTO · متأخرة من · الوضع · المريض / Shipment · Reason from OTO · Late since · Status · Patient.

Zones tab note:
- AR: «تغيير الرسوم يطبّق على الطلبات الجديدة بس، من التاريخ اللي تختاره، وينحفظ في سجل التدقيق.»
- EN: "Fee changes apply to new orders only, from the date you pick, and are saved in the audit log."
- Columns: المنطقة · نفس اليوم · اليوم الثاني · الوضع · الطلبات هالشهر / Zone · Same day · Next day · Status · Orders this month.

### 4.11 Noof (C `1021:55` Conversations · `1021:1168` Handed over · `1021:1631` Follow-ups · `1021:2090` Settings (not read); EN `1025:8469` · `1025:9670` · `1025:10480`; EN `1025:11289` not read)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › نوف | Home › Noof |
| Tabs | المحادثات · المحوّلة · رسائل المتابعة · الإعدادات | Conversations · Handed over · Follow-ups · Settings |
| Actions | Conversations: صدّر (only action; no primary drawn). Handed over / Follow-ups: none | Export |
| Filters | دوّر بالاسم أو الجوال · كل القنوات · كل الأوضاع · مسح الفلاتر | Search by name or mobile · All channels · All statuses · Clear filters |
| Count | 6 محادثات من 3,412 | 6 of 3,412 conversations |
| Columns | المستخدم · الموضوع · آخر رسالة · الوضع · الرسائل | User · Topic · Last message · Status · Messages |

Stats (Conversations tab only):

| AR | EN | Value | Caption AR / EN | Kind |
|---|---|---|---|---|
| محادثات اليوم | Conversations today | 3,412 | التطبيق وواتساب والموقع / App, WhatsApp and website | [P] |
| حلّتها نوف | Solved by Noof | 87% | بدون موظف / Without staff | [P] |
| محوّلة | Handed over | 12 | تنتظر موظف / Waiting for staff | [A] (= sidebar 12) |
| متوسط رد نوف | Noof reply time | 4 ثواني / 4 seconds | آخر 30 يوم / Last 30 days | [P] |

Handed over tab:
- Note AR: «12 محادثة تنتظر موظف. أقدمها من 18 دقيقة، والهدف أقل من 15 دقيقة.»
- Note EN: "12 conversations are waiting for staff. The oldest has waited 18 minutes; the target is under 15."
- Columns: المستخدم · ليش تحوّلت · تنتظر من · الوضع · مع مين / User · Why it was handed over · Waiting · Status · With.

Follow-ups tab:
- Note AR: «نوف ترسل سؤال بعد كل زيارة أو طلب. لو قال المريض إنه دفع برا نبضي، يروح البلاغ للمالية تلقائي.»
- Note EN: "Noof asks a question after every visit or order. If the patient says they paid outside Nabdi, the report goes to Finance automatically."
- Columns: المريض ← المزود · السؤال · الرد · النتيجة · انرسلت / Patient → provider · Question · Reply · Result · Sent.

### 4.12 My alerts (A `50:8139` / EN `53:18195`) and Help (A `50:9042` / EN `53:19638`)

**My alerts**

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › تنبيهاتي | Home › My alerts |
| Tabs | الكل · غير مقروءة · تحتاج إجراء | All · Unread · Needs action |
| Action | علّم الكل مقروء | Mark all as read |
| Side card | وش يوصلني | What reaches me |
| Bell | في الجرس هنا — كل التنبيهات | Here in the bell — All alerts |
| Email | ملخص يومي بالإيميل — كل يوم 8:00 ص | Daily email summary — Every day at 8:00 am |
| SMS | SMS للأمور العاجلة — تأخر تسوية، تعطل ربط، طوارئ نوف | SMS for urgent items — Late settlement, integration down, Noof emergency |
| Last 7 days | آخر 7 أيام: 46 تنبيهات · 11 احتاجت إجراء · 9 خلصت | Last 7 days: 46 Alerts · 11 Needed action · 9 Done |

Alert rows:

| Group | Alert AR | Source · time | New | Action AR / EN |
|---|---|---|---|---|
| اليوم | 3 شحنات متأخرة، وحدة منها يوم كامل | الشحن · 9:30 | جديد | شوف المتأخرة / View late |
| اليوم | 12 محادثة تنتظر موظف في نوف | نوف · 9:20 | جديد | افتح المحوّلة / Open handovers |
| اليوم | طلب PR-0142 ناقصه مستندين | مزودو الخدمة · 8:55 | جديد | افتح الطلب / Open request |
| اليوم | تسوية ST-1448-28 تقفل السبت، وفيه استثناءين | المالية والتسويات · 8:00 | — | افتح التسوية / Open settlement |
| أمس | مفتاح تمارا ينتهي بعد 12 يوم | الربط · 6:00 م | جديد | جدّد المفتاح / Renew key |
| أمس | هند السالم غيّرت عمولة مستشفى طيبة | سجل التدقيق · 2:14 م | — | شوف التغيير / View change |
| أمس | تركي العتيبي ما قبل الدعوة للحين | فريق الإدارة · 11:00 ص | — | أرسلها مرة ثانية / Resend |

**Help**
- Breadcrumb: الرئيسية › المساعدة / Home › Help.
- Primary action: تواصل مع الدعم / Contact support.
- Heading: «وش تبي تعرف؟» / "What do you need help with?".
- Search: «دوّر في المقالات، مثلاً: تغيير العمولة» / "Search articles, e.g. change a commission".
- Topics (article counts):
  - البداية مع لوحة الإدارة 6
  - المزودين والعقود 9
  - التسويات والمالية 8
  - التذاكر والاسترداد 7
  - البانرات والإشعارات 5
  - الأدوار والأمان 6
- Support card:
  - الهاتف +966 11 ••• 0900
  - الإيميل admin-help@nabdi.sa
  - واتساب +966 50 ••• 3300
  - الأوقات «الأحد إلى الخميس، 8 ص إلى 10 م» / "Sun to Thu, 8 am to 10 pm"

---

## 5. Dashboard (A `58:10873` AR · `59:11460` EN · auditor `58:12149` · loading `58:12695`)

| Part | AR | EN |
|---|---|---|
| Breadcrumb | الرئيسية › لوحة التحكم (header shows «لوحة التحكم») | Dashboard |
| Greeting | مساء الخير، ريم | Good evening, Reem |
| Date line | الخميس 8 رجب 1448 · 17 ديسمبر 2026 | Thursday 8 Rajab 1448 · 17 December 2026 |
| Actions | التقارير · **Primary** ادعُ مزود | Reports · **Primary** Invite a provider |

### KPIs (all [P])

| AR | EN | Value AR / EN | Caption AR | Caption EN |
|---|---|---|---|---|
| حجوزات اليوم | Bookings today | 612 | لين الحين · 8% أكثر من الخميس الماضي | So far · 8% more than last Thursday |
| قيمة الطلبات في رجب | Order value in Rajab | 1,638,900 ر.س / SAR 1,638,900 | من 1 إلى 8 رجب | 1 to 8 Rajab |
| المزودون النشطون | Active providers | 186 | في 14 مدينة | In 14 cities |
| رضا المستخدمين | User satisfaction | 4.7 من 5 / 4.7 of 5 | من 38,120 تقييم | From 38,120 reviews |

### Needs attention: «يحتاج انتباهك» / "Needs attention", Warning badge 4 ([A])

| Row AR | Detail AR | Meta AR | Button AR (Outline) | Row EN | Detail EN | Meta EN | Button EN |
|---|---|---|---|---|---|---|---|
| 4 مزودين ينتظرون الاعتماد | PR-0142 ناقصه مستندين، والباقي جاهزين للعقد. | أقدم طلب من 3 أيام | راجع الطلبات | 4 providers are waiting for approval | PR-0142 is missing 2 documents; the rest are ready for a contract. | Oldest request 3 days ago | Review requests |
| 3 شكاوى مفتوحة | وحدة منها مصعّدة لقائدة فريق الدعم. | أقرب مهلة باقي 5 ساعات | افتح الشكاوى | 3 open complaints | One is escalated to the support team lead. | Nearest deadline in 5 hours | Open complaints |
| 12 محادثة نوف محوّلة لواتساب | تنتظر موظف يرد عليها. | أقدمها من 40 دقيقة | افتح المحوّلة | 12 Noof chats handed over to WhatsApp | Waiting for a staff member to reply. | Oldest 40 minutes ago | Open handovers |
| التسوية الأسبوعية ST-1448-28 | تقفل السبت، والتحويل الأحد لـ 24 مزود. | المبلغ 1,378,462.57 ر.س · فيها استثناءين | جهّز التسوية (auditor: شوف التسوية) | Weekly settlement ST-1448-28 | Closes Saturday; transfer to 24 providers on Sunday. | SAR 1,378,462.57 · 2 exceptions to clear | Prepare settlement |

### Integrations: «حالة الربط» / "Integrations"

| Name AR | Name EN | Meta AR | Meta EN | Badge AR / EN |
|---|---|---|---|---|
| MyFatoorah · الدفع | MyFatoorah · Payments | آخر دفعة قبل دقيقتين | Last payment 2 min ago | متصل / Connected (Success) |
| Tamara · الدفع لاحقًا | Tamara · Pay later | المفتاح ينتهي بعد 12 يوم | Key expires in 12 days | المفتاح ينتهي قريب / Key expires soon (Warning) |
| Wafeq · المحاسبة | Wafeq · Accounting | آخر قيد الأحد 4 رجب | Last entry Sun 4 Rajab | متصل / Connected |
| OTO · الشحن | OTO · Shipping | آخر مزامنة 9:41 ص | Last sync 9:41 am | متصل / Connected |
| WhatsApp Business | WhatsApp Business | آخر رسالة قبل دقيقة | Last message 1 min ago | متصل / Connected |
| Unifonic · SMS | Unifonic · SMS | الرصيد 48,200 رسالة | Balance 48,200 messages | متصل / Connected |

### Trend: «الحجوزات آخر 12 يوم» / "Bookings in the last 12 days"

- Subtitle: «من 26 جمادى الآخرة إلى 8 رجب 1448 · اليوم لين الحين» / "26 Jumada II to 8 Rajab 1448 · today so far".

| Day | 26 | 27 | 28 | 29 | 1 رجب / 1 Raj | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Bookings | 548 | 571 | 592 | 603 | 566 | 412 | 489 | 584 | 597 | 618 | 629 | 612 |

- Foot: «الجمعة أهدأ يوم، والذروة الأربعاء 7 رجب بـ 629 حجز.» / "Friday is the quietest day; the peak was Wednesday 7 Rajab with 629 bookings."

### Recent sensitive changes: «آخر التغييرات الحساسة» / "Recent sensitive changes"

| AR | AR meta | EN | EN meta |
|---|---|---|---|
| عمولة مستشفى طيبة من 10% إلى 9% | هند السالم · يطبّق من 1 شعبان 1448 · أمس 2:14 م | Taiba Hospital commission from 10% to 9% | Hind Al-Salem · Applies from 1 Shaaban 1448 · yesterday 2:14 pm |
| رسوم التوصيل في نفس اليوم بالرياض من 25 إلى 22 ر.س | ريم الحربي · يطبّق من 15 رجب 1448 · اليوم 9:12 ص | Riyadh same-day fee from SAR 25 to 22 | Reem Al-Harbi · Applies from 15 Rajab 1448 · today 9:12 am |
| حد حالات جمعية وصل من 50,000 إلى 75,000 | هند السالم · يطبّق من 1 شعبان 1448 · 6 رجب | Wasl case limit from 50,000 to 75,000 | Hind Al-Salem · Applies from 1 Shaaban 1448 · 6 Rajab |

- Link: «افتح سجل التدقيق» / "Open the audit log".

### Auditor view (`58:12149`)

- Greeting: «مساء الخير، عبدالعزيز».
- «ادعُ مزود» is disabled, with the tooltip «التشغيل والمشرف العام بس يدعون مزودين».
- The settlement button reads «شوف التسوية».
- Sidebar user card: عبدالعزيز الزهراني · مدقق · عز.

---

## 6. Detail-route ids (per list row)

Format: `id` — AR name / EN name — key cells — status AR / EN.

### Providers (`PR-`)

**New requests**

| Id | AR | EN | Docs | Requested | Status AR / EN | Commission |
|---|---|---|---|---|---|---|
| PR-0142 | مجمع عيادات النخبة · مجمع طبي · الرياض | Al-Nokhba Clinics Complex · Medical complex · Riyadh | 4 من 6 | 7 رجب 1448 | مستندات ناقصة / Missing docs | 10% |
| PR-0143 | صيدلية دار الدواء · صيدلية · جدة | Dar Al-Dawa Pharmacy · Pharmacy · Jeddah | 6/6 | 6 رجب | جاهز للعقد / Ready for contract | 5% |
| PR-0145 | مركز رعاية الأولى للرعاية المنزلية · رعاية منزلية · الدمام | Riaya Al-Oula Home Care Centre · Home care · Dammam | 2/6 | 8 رجب | مستندات ناقصة / Missing docs | 12% |
| PR-0146 | مختبرات دقّة الطبية · مختبر · المدينة المنورة | Diqqa Medical Labs · Lab · Madinah | 6/6 | 8 رجب | قيد المراجعة / In review | 8% |

**Waiting for contract**

| Id | AR | EN | Contract no. | Sent | Status AR / EN | Commission |
|---|---|---|---|---|---|---|
| PR-0131 | مستشفى السلام التخصصي · مستشفى · الخبر | Al-Salam Specialist Hospital · Hospital · Al Khobar | NB-CT-1448-0405 | 2 رجب 1448 | بانتظار التوقيع / Awaiting signature | 10% |
| PR-0128 | مركز توازن للعلاج الطبيعي · علاج طبيعي · الرياض | Tawazun Physiotherapy Centre · Physiotherapy · Riyadh | NB-CT-1448-0398 | 28 جمادى الآخرة 1448 | بانتظار الختم / Awaiting stamp | 10% |

**Activated** (row mapping checked against EN `27:13639`)

| Id | AR | EN | Branches AR / EN | Active since AR / EN | Status AR / EN | Commission |
|---|---|---|---|---|---|---|
| PR-0143 | صيدلية دار الدواء · صيدلية · جدة | Dar Al-Dawa Pharmacy · Pharmacy · Jeddah | فرع واحد / 1 branch | 8 رجب 1448 / 8 Rajab 1448 | مفعّل اليوم / Activated today | 5% |
| PR-0009 | مستشفى طيبة · مستشفى · مكة المكرمة | Taiba Hospital · Hospital · Makkah | 3 فروع / 3 branches | 14 محرم 1447 / 14 Muharram 1447 | مفعّل / Active | 10% |
| PR-0017 | مستشفى رواء التخصصي · مستشفى · الرياض | Rawa Specialist Hospital · Hospital · Riyadh | فرعين / 2 branches | 2 صفر 1447 / 2 Safar 1447 | مفعّل / Active | 10% |
| PR-0024 | مركز الرؤية للعيون · عيون · الرياض | Al-Ruya Eye Centre · Eye care · Riyadh | فرع واحد / 1 branch | 19 صفر 1447 / 19 Safar 1447 | مفعّل / Active | 10% |
| PR-0031 | عيادات نجد سمايل لطب الأسنان · أسنان · الرياض | Najd Smile Dental Clinics · Dental · Riyadh | 4 فروع / 4 branches | 5 ربيع الأول 1447 / 5 Rabi I 1447 | مفعّل / Active | 10% |
| PR-0040 | صيدليات الريحان · صيدلية · الرياض | Al Rayhan Pharmacies · Pharmacy · Riyadh | 6 فروع / 6 branches | 21 ربيع الأول 1447 / 21 Rabi I 1447 | مفعّل / Active | 5% |
| PR-0052 | مختبرات وتين · مختبر · جدة | Wateen Labs · Lab · Jeddah | فرعين / 2 branches | 9 ربيع الآخر 1447 / 9 Rabi II 1447 | مفعّل / Active | 8% |

Show-more button: «اعرض 20 مزود زيادة» / "Show 20 more providers".

### Users (`U-`)

| Id | AR | EN | City AR / EN | Bookings AR / EN | Last active AR / EN | Status AR / EN | Points AR / EN |
|---|---|---|---|---|---|---|---|
| U-20417 | نورة العتيبي (نع) | Noura Al-Otaibi (NA) | الرياض / Riyadh | 12 حجز / 12 bookings | اليوم 10:40 ص / Today 10:40 am | نشط / Active | 1,240 نقطة / 1,240 pts |
| U-17320 | خالد المطيري (خم) | Khalid Al-Mutairi (KM) | الرياض / Riyadh | 23 حجز / 23 bookings | اليوم 8:15 ص / Today 8:15 am | نشط / Active | 2,980 نقطة / 2,980 pts |
| U-19866 | عبدالرحمن الزهراني (عز) | Abdulrahman Al-Zahrani (AZ) | جدة / Jeddah | 4 حجوزات / 4 bookings | أمس 9:02 م / Yesterday 9:02 pm | نشط / Active | 320 نقطة / 320 pts |
| U-21003 | هيا القحطاني (هق) | Haya Al-Qahtani (HQ) | الدمام / Dammam | حجز واحد / 1 booking | 6 رجب 1448 / 6 Rajab 1448 | جديد / New | 50 نقطة / 50 pts |
| U-20951 | ريما الشهري (رش) | Reema Al-Shehri (RS) | أبها / Abha | 6 حجوزات / 6 bookings | 5 رجب 1448 / 5 Rajab 1448 | نشط / Active | 410 نقطة / 410 pts |
| U-18742 | سلمان الحربي (سح) | Salman Al-Harbi (SH) | مكة المكرمة / Makkah | 9 حجوزات / 9 bookings | 2 رجب 1448 / 2 Rajab 1448 | محظور / Blocked | 860 نقطة / 860 pts |
| U-16511 (Blocked tab) | فيصل الدوسري | Faisal Al-Dosari | Al Khobar | 31 حجز · 18 ملغي / 31 bookings · 18 cancelled | حُظر في 24 جمادى الآخرة 1448 | محظور / Blocked | 0 |

Show-more button: «اعرض 20 مستخدم زيادة» / "Show 20 more users".

### Charities (`CHR-`)

| Id | AR | EN | City | Key cells | Status AR / EN |
|---|---|---|---|---|---|
| CHR-0031 | جمعية بلسم الصحية الخيرية | Balsam Health Charity | جدة / Jeddah | 4 من 4 · 7 رجب 1448 | جاهزة للاعتماد / Ready to approve |
| CHR-0007 | جمعية وصل الصحية | Wasl Health Charity | Riyadh | 14 active cases · approved 3 صفر 1447 · held 312,400 | معتمدة / Approved |
| CHR-0012 | جمعية عناية الخيرية الطبية | Inaya Medical Charity | Jeddah | 8 · 19 صفر 1447 · 186,000 | معتمدة |
| CHR-0015 | جمعية شفاء لدعم المرضى | Shifa Patient Support | Dammam | 6 · 2 ربيع الأول 1447 · 94,500 | معتمدة |
| CHR-0019 | جمعية إحسان الصحية | Ihsan Health Charity | Madinah | 4 · 11 ربيع الآخر 1447 · 61,200 | معتمدة |
| CHR-0024 | جمعية أمان لرعاية مرضى الكلى | Aman Kidney Care Charity | Riyadh | 5 · 7 جمادى الأولى 1447 · 210,000 | معتمدة |
| CHR-0028 | جمعية أمل الحياة | Amal Al-Hayat Charity | Taif | ترخيص المركز الوطني منتهي / NCNP licence expired · 28 جمادى الآخرة 1448 | مرفوضة / Rejected |
| CHR-0010 | جمعية نماء الصحية | Namaa Health Charity | Hail | طلبت الإيقاف بنفسها / Asked to be suspended · 3 جمادى الأولى 1448 | موقوفة / Suspended |

Show-more button: «اعرض 18 جمعية زيادة» / "Show 18 more charities".

### Bookings (`BK-`, `HC-`, `OR-`, `NB-T-`)

| Id | Patient | Service / item | Provider | When | Status AR / EN | Amount |
|---|---|---|---|---|---|---|
| BK-48211 | نورة العتيبي | أسنان / Dentistry | مستشفى طيبة التخصصي / Taiba Specialist Hospital | 10 رجب · 5:30 م | مؤكد / Confirmed (default badge) | 350 |
| BK-48207 | خالد المطيري | جلدية / Dermatology | مجمع عيادات الأندلس / Al-Andalus Clinics Complex | 9 رجب · 7:00 م | مؤكد / Confirmed (default badge) | 280 |
| BK-48190 | ريما الشهري | أطفال / Paediatrics | مستشفى طيبة التخصصي | 8 رجب · 4:15 م | حضرت / Attended | 220 |
| BK-48172 | عبدالرحمن الزهراني | عظام / Orthopaedics | مستشفى رواء التخصصي | 7 رجب · 6:00 م | ألغاه المزود / Provider cancelled | 1,350 |
| BK-48166 | هيا القحطاني | سمعيات / Audiology | عيادات سمع الطبية / Samaa Medical Clinics | 7 رجب · 11:00 ص | ما حضرت / No-show | 180 |
| HC-3318 | منيرة السبيعي / Munira Al-Subaie | تمريض منزلي / Home nursing | مستشفى طيبة · الرعاية المنزلية / Taiba Hospital · Home care | اليوم · 11:30 ص | في الطريق / On the way | 450 |
| HC-3316 | سلمان الحربي | سحب عينات / Sample collection | مختبرات دقة الطبية | اليوم · 1:00 م | متأخرة 20 دقيقة / 20 min late | 180 |
| HC-3312 | فيصل الدوسري | علاج طبيعي / Physiotherapy | مركز توازن للعلاج الطبيعي / Tawazun Physio Centre | 9 رجب · 5:00 م | مجدولة / Scheduled | 320 |
| HC-3307 | نورة العتيبي | فحص منزلي / Home check-up | Taiba Home care | 2 رجب · 10:00 ص | مكتملة / Completed | 4,500 |
| OR-11846 | نورة العتيبي | أربعة أصناف / 4 items | صيدليات الريحان الطبية / Al Rayhan Pharmacies | 6 رجب · 2:10 م | وصل ناقص / Arrived incomplete | 186 |
| OR-11851 | ريما الشهري | صنفين | صيدلية دار الدواء | 6 رجب · 9:40 م | متأخر / Late | 92 |
| OR-11858 | خالد المطيري | ثلاثة أصناف | صيدليات الريحان الطبية | 8 رجب · 9:05 ص | في الشحن / Being shipped | 240 |
| OR-11820 | نورة العتيبي | صنفين | صيدليات الريحان الطبية | 5 رجب · 4:30 م | وصل / Delivered | 118 |

Show-more button (Bookings tab): «اعرض 20 حجز زيادة».

Tickets:

| Id | Subject AR / EN | User | Owner | Category | Time left |
|---|---|---|---|---|---|
| NB-T-2309 | الشحنة متأخرة يومين / Order two days late | ريما الشهري | فهد الشمري · العمليات / Fahad Al-Shammari · Ops | الشحن / Shipping | تأخرت 40 دقيقة / 40 min over |
| NB-T-2304 | طلب صيدلية وصل ناقص | نورة العتيبي | سارة العنزي · الدعم | المزود / Provider | باقي 5 ساعات |
| NB-T-2311 | الدفع انخصم مرتين / Charged twice | خالد المطيري | ماجد القرني · المالية | الدفع / Payment | باقي 9 ساعات |
| NB-T-2306 | نوف ما فهمت طلبي / Noof didn’t understand me | هيا القحطاني | سارة العنزي · الدعم | نوف | باقي يوم / 1 day left |

### Finance (`ST-`, `RF-`)

Weekly settlement ST-1448-28, provider rows:

| Provider | Payments | Deductions | Status AR / EN | Net |
|---|---|---|---|---|
| مستشفى طيبة التخصصي «عمولة 10% · استرداد RF-0912» | 214,600 | 32,648.75 | جاهز / Ready | 181,951.25 |
| مستشفى رواء التخصصي (RF-0908) | 168,250 | 25,535.94 | جاهز / Ready | 142,714.06 |
| صيدليات الريحان (5%, RF-0915) | 52,180 | 4,562.52 | جاهز / Ready | 47,617.48 |
| مركز توازن «آيبان جديد» | 38,400 | 5,520 | موقوف / On hold | 32,880 |
| مختبرات دقة «فيه اعتراض» | 24,960 | 3,768 | عليه اعتراض / Disputed | 21,192 |
| صيدلية دار الدواء «مرتجعات» | 3,150 | 3,390 | ينتقل للجاي / Carried over | −240 |

Show-more button: «اعرض 20 مزود زيادة».

Weekly exceptions «استثناءات لازم تنحل قبل الأحد»:
- Tawazun, new IBAN not confirmed: «نوقف تحويل 32,880 ر.س…». Button: «راسل المزود».
- Diqqa Labs is disputing a 180 deduction on HC-3316. Button: «افتح التذكرة».
- Dar Al-Dawa balance −240, carried over to next week.

Settlement history:

| Id | Week | Providers | Payments | Transferred | Status AR / EN | Net |
|---|---|---|---|---|---|---|
| ST-1448-27 | 26 جمادى الآخرة – 3 رجب | 25 | 1,528,940 | الأحد 4 رجب | حوّلناها / Transferred | 1,296,415.80 |
| ST-1448-26 | 19–25 جمادى الآخرة | 25 | 1,471,205 | — | حوّلناها | 1,248,930.40 |
| ST-1448-25 | 12–18 جمادى الآخرة | 24 | 1,402,660 | — | حوّلناها | 1,190,822.15 |
| ST-1448-24 | 5–11 جمادى الآخرة | 24 | 1,385,100 | — | حوّلناها | 1,176,410.60 |

Show-more button: «اعرض تسويات أقدم».

Refunds:

| Id | Patient | Reason | Level | Charged to | Status AR / EN | Amount |
|---|---|---|---|---|---|---|
| RF-0912 | نورة العتيبي | استرداد جزئي لزيارة منزلية | المالية | مستشفى طيبة | بانتظار المالية | 1,800 |
| RF-0914 | فيصل الدوسري | عملية ما تمّت بعد الدفع | المدير المالي | مستشفى رواء | بانتظار المدير المالي / With manager | 2,600 |
| RF-0915 | نورة العتيبي | صنف ما وصل | الدعم | صيدليات الريحان | اعتمده الدعم | 62 |
| RF-0908 | عبدالرحمن الزهراني | المزود ألغى الموعد | تلقائي | رواء | تلقائي | 1,350 |
| RF-0906 | خالد المطيري | المريض ما عجبه العلاج | المالية | نبضي | مرفوض / Declined | 450 |

### Supply (`FC-`, `SP-`, `SO-`, `DR-` / `RT-`, `CT-`)

Facilities:

| Id | Facility AR | Branches | City | Type | Orders | Status | Spend |
|---|---|---|---|---|---|---|---|
| FC-0112 | صيدليات الريحان الطبية | 14 فروع | Riyadh | صيدلية | 186 | نشطة | 214,600 |
| FC-0087 | مستشفى طيبة التخصصي | 3 فروع | «الرياض ومكة» (EN leaves out the city) | — | 64 | نشطة | 188,940 |
| FC-0131 | مجمع عيادات الأندلس / Al-Andalus Clinics | 1 فرع | Jeddah | — | 22 | نشطة | 31,480 |
| FC-0094 | مستشفى رواء التخصصي | فرعين | الدمام (EN leaves out the city) | — | 41 | عليها نزاع / In dispute | 96,210 |
| FC-0158 | مختبرات دقة الطبية | 5 فروع | Riyadh | — | 0 | ما طلبت هالشهر / No orders this month | 0 |

Suppliers:

| Id | Supplier AR / EN | Key cells | Status AR / EN | Sales |
|---|---|---|---|---|
| SP-0318 | مؤسسة سنا للمستلزمات الطبية / Sana Medical Supplies | طلب 6 رجب · 2 من 3 · الرياض | طلب جديد / New request | — |
| SP-0315 | شركة المدار الطبية / Al Madar Medical Co. | طلب 2 رجب · 2/3 · جدة | مستند ناقص / Missing document | — |
| SP-0274 | الخليج للمستلزمات الطبية / Gulf Medical Supplies | تقييم 4.8 · 3/3 · Riyadh | معتمد / Approved | 142,600 |
| SP-0251 | النخبة للتجهيزات الطبية / Al Nukhba Equipment | 4.5 · Dammam | معتمد / Approved | 98,320 |
| SP-0233 | وقاية للمستهلكات الطبية / Wiqaya Consumables | من 20 جمادى الآخرة · 2/3 · مكة | موقوف / Suspended | 0 |
| SP-0262 (commissions only) | الصحة الأولى / Al Seha Al Oula | 23 orders | جاهزة | 61,450 / 2,458 / 58,992 |

Orders:

| Id | Facility | Items | Supplier | Date | Status AR / EN | Total |
|---|---|---|---|---|---|---|
| SO-20488 | Rayhan | 24 صنف | الخليج للمستلزمات / Gulf Supplies | 7 رجب 11:20 ص | في الشحن / Shipped | 18,450 |
| SO-20481 | Taiba Specialist | 41 | النخبة للتجهيزات / Al Nukhba Equipment | 5 رجب 9:40 | وصل / Delivered | 42,300 |
| SO-20476 | Andalus | 6 | Gulf | 8 رجب 8:15 | بانتظار المزوّد / Waiting for supplier | 6,980 |
| SO-20470 | Rawa | 9 | Nukhba | 3 رجب 1:05 م | فيه نزاع / Disputed | 12,760 |
| SO-20462 | Diqqa | 4 | Gulf | 29 جمادى الآخرة | مقفل / Closed | 3,240 |

Disputes and returns:

| Id | Issue | Facility | Supplier | Type | Status AR / EN | Amount |
|---|---|---|---|---|---|---|
| DR-0142 | قفازات تالفة / damaged gloves | مستشفى رواء / Rawa Hospital | Nukhba | نزاع | مفتوح | 2,400 |
| RT-0388 | كمية زيادة | Rayhan | Gulf | مرتجع | المزوّد يستلمها / Supplier collecting | 640 |
| RT-0381 | مقاس غلط | عيادات الأندلس | Gulf | مرتجع | انقفل · استرداد / Closed · refunded | 380 |
| DR-0137 | تأخير 4 أيام | مستشفى طيبة / Taiba Hospital | Nukhba | نزاع | انقفل · خصم / Closed · discount | 1,200 |

Catalogue:

| Id | Product | Supplier(s) | Status | Price |
|---|---|---|---|---|
| CT-1180 | قفازات نيتريل M «الأساسي» | Gulf | مكرر | 42 |
| CT-2207 | قفاز نيتريل وسط «نفس الباركود» | Nukhba | مكرر | 39 |
| CT-2251 | قفازات فحص M | مؤسسة سنا | مكرر | 44 |
| CT-0914 | محقنة 5 مل | 6 مزوّدين | موحّد / Unified | من 28 |
| CT-0420 | جهاز ضغط رقمي | 4 suppliers | موحّد | من 165 |

### Banners (`BN-`)

| Id | AR title · meta | EN title · meta | Placement AR / EN | Schedule AR / EN | Status AR / EN | CTR |
|---|---|---|---|---|---|---|
| BN-0214 | خصم 25% على تنظيف الأسنان · BN-0214 · عرض · نجد سمايل | 25% off dental cleaning · BN-0214 · Offer · Najd Smile | التطبيق · الرئيسية / App · Home | من 1 لين 15 رجب / 1–15 Rajab | نشط · 1 / Active · 1 | 4.8% |
| BN-0211 | فحص شامل وأنت في بيتك · خدمة · مستشفى طيبة | Full check-up at home · Service · Taiba Hospital | التطبيق والموقع / App and website | من 3 لين 30 رجب / 3–30 Rajab | نشط · 2 / Active · 2 | 3.1% |
| BN-0209 | توصيل مجاني من صيدليات الريحان · مزود · صيدليات الريحان | Free delivery from Al Rayhan · Provider · Al Rayhan | المتجر / Store | من 1 لين 20 رجب / 1–20 Rajab | نشط · 3 / Active · 3 | 2.6% |
| BN-0217 | عروض رمضان على الباقات · عرض · كل المزودين | Ramadan package offers · Offer · all providers | التطبيق والمتجر / App and store | يبدأ 1 رمضان / Starts 1 Ramadan | مجدول / Scheduled | — |
| BN-0216 | نبضي للتوريد للمنشآت · صفحة داخلية | Nabdi Supply for facilities · Internal page | الموقع / Website | يبدأ 16 رجب / Starts 16 Rajab | مجدول / Scheduled | — |
| BN-0198 | تطعيمات الإنفلونزا للعائلة · خدمة · عيادات الأندلس | Family flu shots · Service · Al-Andalus | التطبيق / App | انتهى 29 جمادى الآخرة / Ended 29 Jumada II | منتهي / Ended | 5.6% |
| BN-0192 | خصم الشتاء على الجلدية · عرض · مجمع الأندلس | Winter dermatology offer · Offer · Al-Andalus | التطبيق والموقع / App and website | انتهى 20 جمادى الآخرة / Ended 20 Jumada II | أوقفناه / Paused | 3.9% |

### Notifications (`TP-`, `CP-`)

Templates:

| Id | AR | EN | Channels AR / EN | Last edited AR / EN | WhatsApp status AR / EN |
|---|---|---|---|---|---|
| TP-012 | تأكيد الحجز · عربي وإنجليزي · 4 متغيرات | Booking confirmed · Arabic and English · 4 variables | التطبيق · نصية · واتساب / App · SMS · WhatsApp | 2 رجب · ريم الحربي / 2 Rajab · Reem Al-Harbi | معتمد / Approved |
| TP-014 | تذكير قبل الموعد · 5 متغيرات | Appointment reminder · 5 variables | التطبيق · واتساب / App · WhatsApp | 28 جمادى الآخرة / 28 Jumada II | معتمد / Approved |
| TP-021 | المزود ألغى الموعد · 4 متغيرات | Provider cancelled · 4 variables | كل القنوات / All channels | 7 رجب · ريم الحربي / 7 Rajab · Reem Al-Harbi | بانتظار واتساب / Pending WhatsApp |
| TP-030 | الطلب في الطريق · 3 متغيرات | Order on the way · 3 variables | التطبيق · نصية / App · SMS | 19 جمادى الآخرة / 19 Jumada II | ما يحتاج / Not needed |
| TP-033 | اعتمدنا الاسترداد · 4 متغيرات | Refund approved · 4 variables | التطبيق · نصية · إيميل / App · SMS · Email | 12 جمادى الآخرة / 12 Jumada II | ما يحتاج / Not needed |

Campaigns:

| Id | AR | EN | Audience AR / EN | Send AR / EN | Status AR / EN | Delivered |
|---|---|---|---|---|---|---|
| CP-0088 | تذكير تطعيم الإنفلونزا · واتساب ونصية | Flu shot reminder · WhatsApp and SMS | عوائل عندهم أطفال · الرياض / Parents · Riyadh | الأحد 11 رجب · 10:00 ص / Sun 11 Rajab · 10:00 am | مجدولة / Scheduled | — |
| CP-0086 | خصم تنظيف الأسنان · واتساب والتطبيق | Dental cleaning offer · WhatsApp and app | حجزوا أسنان آخر سنة / Booked dental in the last year | 3 رجب · 6:00 م / 3 Rajab · 6:00 pm | انرسلت / Sent | 21,940 |
| CP-0084 | جرّبوا الزيارة المنزلية · نصية والإيميل | Try home visits · SMS and email | فوق 60 سنة · جدة / Over 60 · Jeddah | 27 جمادى الآخرة / 27 Jumada II | انرسلت / Sent | 8,310 |

Send log rows (no ids drawn):

| Recipient | Contact | Message AR / EN | Time | Status AR / EN | Channel AR / EN |
|---|---|---|---|---|---|
| خالد المطيري | +966 55 ••• 4417 | تذكير قبل الموعد / Appointment reminder | اليوم · 9:02 ص | ما وصلت / Failed | واتساب / WhatsApp |
| خالد المطيري | +966 55 ••• 4417 | تذكير قبل الموعد / Appointment reminder | اليوم · 9:03 ص | وصلت / Delivered | رسالة نصية / SMS |
| نورة العتيبي | +966 50 ••• 2291 | تأكيد الحجز / Booking confirmed | اليوم · 8:47 ص | انقرت / Read | واتساب / WhatsApp |
| مستشفى طيبة التخصصي / Taiba Specialist Hospital | finance@taiba.sa | تحويل التسوية / Settlement transferred | اليوم · 8:30 ص | وصلت / Delivered | الإيميل / Email |
| ريما الشهري | +966 54 ••• 7720 | الطلب في الطريق / Order on the way | اليوم · 8:12 ص | بالطريق / Sending | رسالة نصية / SMS |

### Shipping (`SH-`, `ZN-`)

Shipments:

| Id | AR shipment | EN shipment | Carrier AR / EN | Zone AR / EN | Status AR / EN (badge variant) | Due AR / EN |
|---|---|---|---|---|---|---|
| SH-90412 · OR-55871 | صيدلية الريحان ← نورة العتيبي | Al Rayhan → Noura Al-Otaibi | سمسا / SMSA | الرياض · نفس اليوم / Riyadh · same day | بالطريق / On the way (Info) | اليوم 6:00 م / Today 6:00 pm |
| SH-90398 · OR-55860 | صيدلية الريحان ← خالد المطيري | Al Rayhan → Khalid Al-Mutairi | ريدبوكس / Redbox | الرياض · نفس اليوم | وصلت / Delivered (Success) | اليوم 4:00 م / Today 4:00 pm |
| SH-90377 · OR-55844 | صيدليات الدواء ← ريما الشهري | Al-Dawaa → Reema Al-Shehri | أرامكس / Aramex | جدة · اليوم الثاني / Jeddah · next day | متأخرة / Late (Destructive) | أمس 8:00 م / Yesterday 8:00 pm |
| SH-90371 · OR-55839 | صيدلية النهدي ← سلمان القحطاني | Al Nahdi → Salman Al-Qahtani | جي آند تي / J&T | الدمام · اليوم الثاني / Dammam · next day | بالطريق / On the way (Info) | اليوم 8:00 م / Today 8:00 pm |
| SH-90366 · OR-55831 | صيدلية الريحان ← هند السالم | Al Rayhan → Hind Al-Salem | سمسا / SMSA | أبها · اليوم الثاني / Abha · next day | تتجهّز / Preparing (Secondary) | بكرة 8:00 م / Tomorrow 8:00 pm |
| SH-90359 · OR-55826 | صيدليات الدواء ← فهد الدوسري | Al-Dawaa → Fahad Al-Dosari | سبل / SPL | المدينة · اليوم الثاني / Madinah · next day | بالطريق / On the way (Info) | اليوم 8:00 م / Today 8:00 pm |

Late tab:

| Id | AR | EN | Reason AR / EN | Late since AR / EN | Status AR / EN | Patient told AR / EN |
|---|---|---|---|---|---|---|
| SH-90377 · أرامكس · جدة | صيدليات الدواء ← ريما الشهري | Al-Dawaa → Reema Al-Shehri · Aramex · Jeddah | العنوان ناقص · رقم المبنى / Address incomplete · building no. | أمس 8:00 م / Yesterday 8:00 pm | متأخرة يوم / 1 day late (Destructive) | انبلّغ / Notified |
| SH-90302 · سمسا · الطائف | صيدلية النهدي ← عبدالله الغامدي | Al Nahdi → Abdullah Al-Ghamdi · SMSA · Taif | ضغط عند شركة الشحن / Carrier backlog | اليوم 12:00 م / Today 12:00 pm | متأخرة / Late (Warning) | ما انبلّغ / Not notified |
| SH-90288 · ريدبوكس · الرياض | صيدلية الريحان ← منيرة الحربي | Al Rayhan → Munira Al-Harbi · Redbox · Riyadh | ما أحد استلم / No one to receive it | اليوم 2:00 م / Today 2:00 pm | متأخرة / Late (Warning) | ما انبلّغ / Not notified |

Zones:

| Id | Zone AR / EN | Cut-off AR / EN | Same day | Next day | Status AR / EN | Orders this month |
|---|---|---|---|---|---|---|
| ZN-01 | الرياض / Riyadh | الطلب قبل 2:00 م / order before 2:00 pm | 25 ر.س / SAR 25 | 20 ر.س / SAR 20 | شغّالة / Active | 6,840 |
| ZN-02 | جدة · مكة · المدينة / Jeddah · Makkah · Madinah | الطلب قبل 2:00 م | 30 ر.س | 25 ر.س | شغّالة / Active | 4,215 |
| ZN-03 | الدمام · الخبر / Dammam · Khobar | الطلب قبل 2:00 م | 30 ر.س | 25 ر.س | شغّالة / Active | 2,390 |
| ZN-04 | باقي مناطق المملكة / Rest of the Kingdom | اليوم الثاني بس / next day only | — | 35 ر.س | شغّالة / Active | 1,960 |

### Noof (`NF-`, `FU-`)

Conversations:

| Id · channel AR / EN | User AR / EN | Topic AR / EN | Last AR / EN | Status AR / EN (variant) | Msgs |
|---|---|---|---|---|---|
| NF-88213 · واتساب / WhatsApp | منيرة الحربي / Munira Al-Harbi | انخصم مبلغ الحجز مرتين / Booking charged twice | اليوم · 9:38 ص / Today · 9:38 am | محوّلة لموظف / With staff (Warning) | 9 |
| NF-88207 · التطبيق / App | سلمان القحطاني / Salman Al-Qahtani | أقرب عيادة أسنان تفتح الحين / Nearest dental clinic open now | اليوم · 9:31 ص | حلّتها نوف / Solved by Noof (Success) | 6 |
| NF-88199 · التطبيق / App | نورة العتيبي / Noura Al-Otaibi | وين وصل طلب الصيدلية / Where is my pharmacy order | اليوم · 9:24 ص | حلّتها نوف / Solved by Noof (Success) | 4 |
| NF-88190 · واتساب / WhatsApp | فهد الدوسري / Fahad Al-Dosari | يبي يكلم موظف / Asked for a person | اليوم · 9:12 ص | محوّلة لواتساب / Moved to WhatsApp (Warning) | 3 |
| NF-88184 · الموقع / Website | هند السالم / Hind Al-Salem | أسعار الزيارة المنزلية / Home visit prices | اليوم · 9:05 ص | حلّتها نوف / Solved by Noof (Success) | 5 |
| NF-88171 · التطبيق / App | عبدالله الغامدي / Abdullah Al-Ghamdi | ألم في الصدر وضيق نفس / Chest pain and short of breath | اليوم · 8:51 ص | طوارئ · 997 / Emergency · 997 (Destructive) | 2 |

Handed over:

| Id | User | Why AR / EN | Waiting | Status AR / EN | With AR / EN |
|---|---|---|---|---|---|
| NF-88190 · واتساب | فهد الدوسري | طلب يكلم موظف / Asked for a person | 18 دقيقة / 18 min | تنتظر / Waiting | ما أحد / No one |
| NF-88213 · واتساب | منيرة الحربي | شكوى دفع / Payment complaint | 11 دقيقة / 11 min | تنتظر / Waiting | ما أحد / No one |
| NF-88166 · التطبيق | ريما الشهري | نوف ما عرفت ترد مرتين / Noof could not answer twice | 6 دقائق / 6 min | مع موظف / With staff | سارة العنزي / **Sarah** Al-Anazi |
| NF-88152 · واتساب | خالد المطيري | يبي يلغي موعد بعد وقت الإلغاء / Cancel after the free window | 3 دقائق / 3 min | مع موظف / With staff | ماجد القرني / Majed Al-Qarni |

Follow-ups:

| Id | Patient → provider AR / EN | Question AR / EN | Reply AR / EN | Result AR / EN (variant) | Sent AR / EN |
|---|---|---|---|---|---|
| FU-30412 · بعد الزيارة / after visit | هند السالم ← عيادات نجد سمايل / Hind Al-Salem → Najd Smile | كيف كانت زيارتك؟ / How was your visit? | دفعت 300 ريال كاش للعيادة / I paid SAR 300 cash at the clinic | دفع برا نبضي / Paid outside Nabdi (Warning) | أمس 7:00 م / Yesterday 7:00 pm |
| FU-30405 · بعد الزيارة | نورة العتيبي ← مستشفى طيبة / Noura Al-Otaibi → Taiba Hospital | كيف كانت زيارتك؟ | ممتازة، الدكتور واضح / Great, the doctor was clear | تقييم 5 / Rated 5 (Success) | أمس 6:30 م |
| FU-30398 · بعد الطلب / after order | ريما الشهري ← صيدليات الدواء / Reema Al-Shehri → Al-Dawaa | وصلك طلبك كامل؟ / Did your order arrive complete? | للحين ما وصل / Not yet | شكوى شحن / Shipping complaint (Destructive) | أمس 9:00 م |
| FU-30390 · بعد الزيارة | فهد الدوسري ← عيادات الأندلس / Fahad Al-Dosari → Al-Andalus | كيف كانت زيارتك؟ | — | ما ردّ / No reply (Secondary) | أمس 5:00 م |

### Other ids

- Admins: only `AD-07` (Sara) is drawn.
- Audit: `AU-20871` to `AU-20931` (section 3).

---

## 7. Header search / command dialog

- Not drawn. Shell page `0:1` has only the sections `3:53` Navigation states and `3:3756` Header & menus. No command or search dialog frame exists in files A, B or C.
- The only search copy is the header pill: «دوّر على مزود أو مستخدم» / "Search providers or users", plus Kbd `⌘K`.
- At 768 the header search field is not drawn (see WAVE0_MAP).
- The dialog design (results groups, empty state) is a gap. Fill it from the brief or the DS Command component.

---

## 8. Conflicts and gaps (Figma wins; listed for the coder)

1. **Point value.**
   - Finance › Points & commissions card says «نقطة = 1 ر.س» / "1 point = SAR 1".
   - The user decided **5 halalas**. Use 5 halalas, and change that card's copy in code.
2. **Admin emails.** Figma uses `@nabdi.sa` (reem.h@nabdi.sa …). The brief has reem.alharbi@nabdiapp.com and a phone ending 412. The list draws no AD- ids; only Sara's AD-07 exists.
3. **Session dialog.** Figma has two buttons (Outline «اطلع» / "Leave" and Primary «ادخل من جديد»). The brief mentions only «ادخل من جديد».
4. **Dates in Arabic.** Arabic uses Arabic month names for the Gregorian date: «17 ديسمبر 2026», «(20 ديسمبر)», «9 يناير 2027», «16 يونيو إلى 17 ديسمبر 2026». The brief rule says Latin «17 Dec 2026».
5. **Weekly settlement primary.** AR «جهّز التسوية», but EN on the Finance page says "Run settlement" while the Dashboard EN says "Prepare settlement".
6. **Invite label.** The EN Providers primary says "Invite provider"; Dashboard and Shell EN say "Invite a provider".
7. **Reports EN stat label.** 1448 says "Order value (SAR)" with the number "38,640,200"; 1447 says "Order value" with "SAR 51,920,400". AR is the same in both («قيمة الطلبات» + «ر.س»).
8. **Provider names differ by module.**
   - Taiba: «مستشفى طيبة» / "Taiba Hospital" in Providers PR-0009 (Makkah), Reports, Noof and the audit log. «مستشفى طيبة التخصصي» / "Taiba Specialist Hospital" in Bookings, Finance, Send log, and Supply FC-0087 («الرياض ومكة»).
   - Rayhan has four spellings:
     - «صيدليات الريحان» (Providers PR-0040, Banners)
     - «صيدليات الريحان الطبية» (Bookings, Supply)
     - «صيدلية الريحان الطبية» / "Al Rayhan Medical Pharmacy" (Reports)
     - «صيدلية الريحان» (Shipping)
   - Najd Smile: «عيادات نجد سمايل لطب الأسنان» / "Najd Smile Dental Clinics" (Providers) vs «مركز ابتسامة نجد» / "Najd Smile Dental Centre" (Reports).
   - Diqqa: «مختبرات دقّة الطبية» (with shadda, Providers) vs «مختبرات دقة الطبية».
   - Dar Al-Dawa «صيدلية دار الدواء» vs «صيدليات الدواء» / "Al-Dawaa" (Shipping, Noof). These may be two different pharmacies; confirm.
9. **Tawazun.** It is PR-0128 «بانتظار الختم» (awaiting stamp) on Providers, yet it settles weekly in Finance and does home visits (HC-3312).
10. **Dar Al-Dawa PR-0143.** It is listed both on New requests («جاهز للعقد») and on Activated («مفعّل اليوم»). The Activated tab shows the state after the flow.
11. **Sara's name.** EN Noof › Handed over says "**Sarah** Al-Anazi"; everywhere else it is "Sara Al-Anazi".
12. **Shipping EN sidebar badge.** EN Shipping frames `1023:2913`, `1023:4371` and `1023:5150` draw the active "Shipping & delivery" badge as **12**. AR frames and all other EN frames show **3**. Use 3 (= late shipments).
13. **Noof AR wording.** The handed-over reason «طلب يكلم موظف» differs from the Conversations topic «يبي يكلم موظف» for the same NF-88190. EN is "Asked for a person" in both.
14. **Riyadh same-day fee.** ZN-01 still shows 25 ر.س. AU-20931 changes it to 22 from 15 رجب, so 25 is correct before that date.
15. **Admin names reused as patients.** هند السالم (Finance manager) also appears as a shipping recipient (SH-90366), a Noof user (NF-88184) and a follow-up patient (FU-30412). Keep it, or flag it to the user.
16. **No tab counts anywhere.** Tab counts would have to come from the stat cards. Figma draws none.
17. **Bookings sidebar badge 3.** It matches both «3 شكاوى مفتوحة» (Dashboard) and «قربت تتأخر 3» (Tickets). The Tickets tab also says «تذاكر مفتوحة 23». Pick a single source: the Dashboard row reads "open complaints = 3".
18. **Default badge.** BK-48211 and BK-48207 have no label override, so they show «مؤكد» / "Confirmed".

## 9. Frames not read

- Session expired 768: `9:7904` AR, `11:10057` EN.
- Signing-in state: `9:8226`.
- Audit log no results EN: `53:17541`.
- Auditor tooltip EN copy (Admin team and Dashboard).
- Providers Suspended EN.
- Banners Active `1003:3324`, and EN Active / Scheduled / Ended `1014:4483` / `5170` / `5971`. The rows match the All tab.
- Shipping Settings `1017:2085` / `1023:5975`.
- Noof Settings `1021:2090` / `1025:11289`.
- Reports 1447 body cards (only stats and period were read) and Reports Custom period (no frame found).
- Settings › Roles `46:5114` and the other settings sections (not list pages).
- No PNG screenshots were saved.

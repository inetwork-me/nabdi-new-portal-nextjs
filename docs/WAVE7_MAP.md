# Wave 7 Banners & offers + Notifications — Figma map

Read-only extraction from file C `afc9UXD5DRL9n7NsIVm1cP`, pages «Banners & offers» `1002:2` and «Notifications» `1002:3`, for coding Wave 7. Nothing in Figma or in the source was edited.

How it was read (same method as WAVE5/WAVE6_MAP):
- Read-only `use_figma` dumps of every frame. Each dump gives the text in layer order, the component set and variant of each instance, nested Badge / Checkbox variants, the Iconsax icon names and the prototype reactions (including after-timeout navigations). EN frames were read as compact text dumps.
- `get_design_context` and screenshots were not needed: the dumps plus the Wave 0 growth compositions (already specced from these same frames) were enough.
- **Figma wins on screen.** Conflicts are in §14, gaps in §15. Computed numbers win over drawn ones (brief §6a): the differences are listed in §12.
- **Reading order.** AR frames lay their children out left→right in code order. Every list below gives the **reading order** (AR right→left, EN left→right).
- **SMS counts are real** (user decision): GSM-7 160 / 153 per part; anything else (Arabic, «·», emoji) UCS-2 70 / 67 per part. Figma's flat «… من 160» counter is wrong for Arabic (§12.4).

Sections: 0 Frames · 1 Shared patterns · 2 Banners lists · 3 Banner form · 4 Notifications tabs · 5 Template editor · 6 Failed message · 7 Campaign wizard · 8 768 + states · 9 Dialogs + menu · 10 Toasts · 11 Flows · 12 Seed deltas + maths · 13 Code map · 14 Conflicts · 15 Gaps · 16 Not read · 17 Lead decisions · 18 Builder split.

---

## 0. Frames and node ids (76 = 38 AR + 38 EN; all verified on the live pages)

### Banners & offers `1002:2` (17 AR + 17 EN)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| List `1003:53` | All | `1003:55` | `1014:2959` | `/banners` = `/banners?tab=all` |
| | Active (reorder, mid-drag) | `1003:3324` | `1014:4483` | `/banners?tab=active` |
| | Scheduled | `1003:3809` | `1014:5170` | `/banners?tab=scheduled` |
| | Ended | `1003:4311` | `1014:5971` | `/banners?tab=ended` |
| Form `1005:1854` | New banner (1440×1924) | `1005:1856` | `1014:6772` | `/banners/new` (also every row → `/banners/[id]/edit`) |
| | Image too big (1440×1990, Publish disabled) | `1005:2708` | `1014:7634` | same, after a > 300 KB app image |
| Tablet & overlays `1005:3674` | All 768 | `1005:3676` | `1014:8502` | |
| | Row menu (220) | `1005:4051` | `1014:9189` | ⋯ on any row |
| | Dialog Publish (440) | `1005:4158` | `1014:9206` | |
| | Dialog Pause (440) | `1005:4203` | `1014:9230` | |
| | Dialog End (440, Destructive) | `1005:4260` | `1014:9254` | |
| | Toasts published · draft · order · paused · ended · copied | `1005:4370` `4392` `4414` `4436` `4458` `4480` | `1014:9282` `9309` `9325` `9341` `9357` `9373` | |

### Notifications `1002:3` (21 AR + 21 EN)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Tabs `1007:53` | Matrix (1440×1431) | `1007:55` | `1015:9449` | `/notifications` = `?tab=matrix` |
| | Templates | `1007:957` | `1015:10430` | `?tab=templates` |
| | Campaigns | `1007:1549` | `1015:11360` | `?tab=campaigns` |
| | Send log | `1007:2051` | `1015:12186` | `?tab=log` |
| Detail `1008:1908` | Template editor TP-021 (1440×1287) | `1008:1910` | `1015:13183` | `/notifications/templates/TP-021` |
| | Failed message MS-7731902 | `1008:2477` | `1015:13981` | `/notifications/messages/MS-7731902` |
| Campaign `1009:2527` | Step 1 Audience | `1009:2529` | `1015:14654` | `/notifications/campaigns/new` |
| | Step 4 Review | `1009:2976` | `1015:15369` | same, step 4 |
| | **Steps 2 Message and 3 Schedule: not drawn** (log: "Not wired … campaign steps 2–3") | — | — | §15 |
| Tablet & overlays `1010:3111` | Send log 768 | `1010:3113` | `1015:16065` | |
| | Send log no results | `1010:3659` | `1015:16604` | `?tab=log` + filters |
| | Dialog Test send (Dialog 512) | `1010:4472` | `1015:17314` | |
| | Dialog Schedule campaign (440) | `1010:4606` | `1015:17361` | |
| | Dialog Edit approved template (440) | `1010:4651` | `1015:17385` | |
| | Dialog Cancel campaign (440, Destructive) | `1010:4708` | `1015:17409` | |
| | Dialog Save matrix (440, with audit link) | `1011:4004` | `1015:17544` | |
| | Toasts Saved · Test · Scheduled · Resent · Cancelled · Matrix | `1010:4816` `4838` `4860` `4882` `4904` `4926` | `1015:17437` `17464` `17480` `17496` `17512` `17528` | |

The signed-in user in every frame is **Reem** «ريم الحربي · مشرفة عامة» «رح» / "Reem Al-Harbi" "RH". No role views are drawn. No 768 frames for the form, the matrix, templates, campaigns, the editor, the failed message or the wizard.

Breadcrumbs (Portal Header):
- Lists: «الرئيسية › البانرات والعروض» / "Home › Banners & offers"; «الرئيسية › الإشعارات» / "Home › Notifications".
- Form: «الرئيسية › البانرات والعروض › بانر جديد» / "… › New banner" (the module crumb links to All).
- Notifications details: «… › الإشعارات › TP-021», «… › MS-7731902», «… › حملة جديدة» / "New campaign". The «الإشعارات» crumb links to **Matrix** in the prototype (code: DETAILS `parent` = the owning tab, §14.16).
- 768: two levels «البانرات والعروض › الكل», «الإشعارات › سجل الإرسال» / "Banners & offers › All", "Notifications › Send log".
- Header search placeholder «دوّر على مزود أو مستخدم» / "Search providers or users" (shell, done).

---

## 1. Shared patterns on both pages

| Figma part | Spec | Code (existing) |
|---|---|---|
| Page layout 1440 | Sidebar 256 + Main 1184 (padding 32 → content 1120). **No side nav** on either module. Tabs row: Tabs `Style=Segmented` at the start, Page actions at the end | `portal/page-top.jsx` + `routes.js` tabs |
| Tabs | Banners «الكل · نشطة · مجدولة · منتهية» / "All · Active · Scheduled · Ended" (252). Notifications «مصفوفة الإشعارات · القوالب · الحملات · سجل الإرسال» / "Matrix · Templates · Campaigns · Send log" (377). **768 short AR labels** «المصفوفة · القوالب · الحملات · السجل» (EN unchanged) | `pages.banners.tabs`, `pages.notifications.tabs` (no short set yet) |
| Stat Card | 4 per row (268 each) on Banners and Notifications Matrix/Templates; 3 on Campaigns. `Trend=Neutral` except banner views **Up** | `nabdi/stat-card`, `growth/list-patterns` `StatCardsRow` |
| Filter Bar `Variant=Desktop` | Banners All only; Send log only. Search + 2 Selects + «مسح الفلاتر» `refresh` + count at the start | `nabdi/filter-bar` |
| Table | `Table Row{Header/Row}`, last cell ⋯ `more` (Icon Button). Rows are links | `nabdi/data-table` |
| Detail layout | **Main col 736 (start) + Side 360 (end)**, gap 24; actions on the Tabs row (no tabs on details); no record header card | as Waves 5–6 |
| Card head | Label 16 title; review cards carry an Outline sm «عدّل» / "Edit" at the end | `GroupCard`, `ReviewSummaryCard` |
| Info rows | label start, value end, h44 | `growth/parts InfoRows` |
| Chat preview | bubble 278 in a 310 chat box + meta «نبضي · 9:41 ص» / "Nabdi · 9:41 am" | `growth/parts ChatPreview` |
| Preview switch | 3 Buttons sm: current `Secondary`, others `Outline` | `growth/parts ChannelSwitch` |
| Choice Row `Control=Checkbox` | placement, channels, consent | `nabdi/choice-row` |
| Dialog 512 / Alert 440 / Toast 360 | AR toast 360×76, EN 360×68; all `Tone=Success` + `tick-circle`; after 1.6 s they navigate (§10) | `nabdi/responsive-dialog`, `ui/alert-dialog`, `nabdi/notify.js` |
| Footers | AR: Outline (cancel/back) left, primary right (= rightmost ✓). EN: Outline first, primary last ✓. End + Cancel campaign primary = `Destructive` | — |
| Empty | `Empty{}` in a card: icon `sms`, title, description, one action | `ui/empty` |

---

## 2. Banners lists

### 2.1 All — AR `1003:55` · EN `1014:2959`
Actions (reading order AR right→left = primary rightmost): **Primary «بانر جديد» `add`** → form · Outline sm «صدّر» `export`. EN: Export · New banner.

Filter Bar (reading order): count «7 بانرات» / "7 banners" · search «دوّر باسم البانر أو رقمه» / "Search by banner name or no." · «كل المدن» / "All cities" · «كل الأماكن» / "All placements" · «مسح الفلاتر» / "Clear filters".

Stats (reading order, same on All / Scheduled / Ended):

| Label AR / EN | Value | Caption AR / EN | Icon | Trend | Source |
|---|---|---|---|---|---|
| بانرات نشطة / Active banners | 3 | واثنين مجدولة / 2 scheduled | `gallery` | Neutral | **computed** (status active / scheduled) |
| مشاهدات هالأسبوع / Views this week | 1.2 مليون / 1.2M | زادت 9% عن اللي فات / Up 9% on last week | `eye` | **Up** | aggregates |
| نقرات هالأسبوع / Clicks this week | 41,280 | من 4 لين 10 رجب / 4–10 Rajab | `link` | Neutral | aggregates |
| متوسط نسبة النقر / Average CTR | ‪3.4%‬ | المعدّل الطبيعي من 2 لين 4 / Normal range 2 to 4 | `chart` | Neutral | aggregates (41,280 / 1.2M = 3.44% ✓) |

Table columns (reading order, widths): البانر 450 · المكان 200 · المدة 170 · الوضع 130 · نسبة النقر 120 · ⋯ / Banner · Placement · Schedule · Status · CTR.

| Banner (name + meta) AR / EN | Placement | Schedule | Badge | CTR |
|---|---|---|---|---|
| خصم 25% على تنظيف الأسنان · ‏BN-0214 · عرض · نجد سمايل / 25% off dental cleaning · BN-0214 · Offer · Najd Smile | التطبيق · الرئيسية / App · Home | من 1 لين 15 رجب / 1–15 Rajab | Success «نشط · 1» / "Active · 1" | ‪4.8%‬ |
| فحص شامل وأنت في بيتك · ‏BN-0211 · خدمة · مستشفى طيبة / Full check-up at home · BN-0211 · Service · Taiba Hospital | التطبيق والموقع / App and website | من 3 لين 30 رجب / 3–30 Rajab | Success «نشط · 2» | ‪3.1%‬ |
| توصيل مجاني من صيدليات الريحان · ‏BN-0209 · مزود · صيدليات الريحان / Free delivery from Al Rayhan · BN-0209 · Provider · Al Rayhan | المتجر / Store | من 1 لين 20 رجب / 1–20 Rajab | Success «نشط · 3» | ‪2.6%‬ |
| عروض رمضان على الباقات · ‏BN-0217 · عرض · كل المزودين / Ramadan package offers · BN-0217 · Offer · all providers | التطبيق والمتجر / App and store | يبدأ 1 رمضان / Starts 1 Ramadan | Info «مجدول» / "Scheduled" | — |
| نبضي للتوريد للمنشآت · ‏BN-0216 · صفحة داخلية / Nabdi Supply for facilities · BN-0216 · Internal page | الموقع / Website | يبدأ 16 رجب / Starts 16 Rajab | Info «مجدول» | — |
| تطعيمات الإنفلونزا للعائلة · ‏BN-0198 · خدمة · عيادات الأندلس / Family flu shots · BN-0198 · Service · Al-Andalus | التطبيق / App | انتهى 29 جمادى الآخرة / Ended 29 Jumada II | Secondary «منتهي» / "Ended" | ‪5.6%‬ |
| خصم الشتاء على الجلدية · ‏BN-0192 · عرض · مجمع الأندلس / Winter dermatology offer · BN-0192 · Offer · Al-Andalus | التطبيق والموقع | انتهى 20 جمادى الآخرة / Ended 20 Jumada II | Warning «أوقفناه» / "Paused" | ‪3.9%‬ |

Every row → the form frame (code: `/banners/[id]/edit`). Every ⋯ → the row menu overlay (§9.1). No Offer badge in the table (gold only on the thumb/preview).

### 2.2 Active (reorder) — AR `1003:3324` · EN `1014:4483`
- Actions: **Primary «احفظ الترتيب» `tick-circle`** → toast order · Outline «إلغاء» / "Cancel" → All. EN: Cancel · Save order. No stats, no filter, no table.
- Alert Info `info-circle`: «اسحب البانر من المقبض لفوق أو تحت. الترتيب هنا هو ترتيب ظهوره في الرئيسية.» / "Drag a banner by its handle. This order is the order it shows on Home."
- Card · Order (1120, rows h100 with Separators). Row reading order: handle `hamburger-menu` · position Badge Secondary Soft · thumb 200×72 (title + Offer Solid «خصم ‪25%‬» / "25% off" on BN-0214 only) · name + meta · «‏نسبة النقر ‪3.1%‬» / "CTR 3.1%" at the end.
- **Drawn mid-drag**: row 1 = **BN-0211** (layer «· dragging», drop shadow), 2 = BN-0214, 3 = BN-0209. The stored order is 0214 / 0211 / 0209, so the frame shows the dirty state.

### 2.3 Scheduled — AR `1003:3809` · EN `1014:5170`
Actions: Primary «بانر جديد» only. Stats as All. Rows: **BN-0216** (16 Rajab) then **BN-0217** (1 Ramadan) — sorted by start (All lists 0217 first). No filter bar.

### 2.4 Ended — AR `1003:4311` · EN `1014:5971`
Actions: Primary «بانر جديد» only. Rows: BN-0198 «منتهي» Secondary, BN-0192 «أوقفناه» Warning (paused, end date passed). No filter bar.

---

## 3. Banner form — New banner AR `1005:1856` · EN `1014:6772`; Image too big AR `1005:2708` · EN `1014:7634`

Actions: **Primary «احفظ وانشر» / "Save & publish" `send-2`** → Publish dialog · Outline «احفظ كمسودة» / "Save draft" → draft toast. Image too big: Primary `State=Disabled` (no reaction).

Main col 736 (reading order top→bottom):

| Card | Fields (label · component · drawn value · hint) AR / EN |
|---|---|
| (error only) | Alert Destructive `info-circle`: «صورة التطبيق أكبر من الحد. ارفع صورة أقل من 300 ك.ب قبل النشر.» / "The app image is over the limit. Upload one under 300 KB before publishing." |
| المحتوى بالعربي / Arabic content | العنوان / Title · Input · «خصم 25% على تنظيف الأسنان» · hint «أقصى شي 40 حرف» / "Up to 40 characters" · الوصف / Subtitle · «عند نجد سمايل في الرياض لين 15 رجب» · نص الزر / Button text · «احجز الحين» |
| النسخة الإنجليزية / English version | العنوان بالإنجليزي / English title «25% off dental cleaning» · الوصف بالإنجليزي / English subtitle «At Najd Smile in Riyadh until 15 Rajab» · نص الزر بالإنجليزي / English button text «Book now» |
| وين يودّي البانر / Where the banner leads | نوع الوجهة / Target type · Select «عرض» / "Offer" · hint «قسم · مزود · خدمة · منتج · عرض · صفحة داخلية · رابط خارجي» / "Section · provider · service · product · offer · internal page · external link" · العرض / Offer · Select «تنظيف الأسنان بخصم 25% · نجد سمايل» / "Dental cleaning 25% off · Najd Smile" |
| المكان والجمهور / Placement and audience | «يظهر في» / "Shows on": Choice Row Checkbox «التطبيق · الرئيسية» ✓ · «المتجر» ☐ · «الموقع» ✓ / App · Home · Store · Website; Separator; row (reading order) المدينة / City Select «الرياض» · الجمهور / Audience Select «كل المستخدمين» / "All users" |
| المدة / Schedule | (reading order) يبدأ / Starts · Date Field `Calendar=Hijri, Display=Short` «1 رجب 1448» · ينتهي / Ends «15 رجب 1448» + hint «ينتهي الساعة 11:59 م» / "Ends at 11:59 pm" |
| الصور / Images | rows (icon tile `gallery` + name·size + spec caption + Outline sm «بدّل» / "Replace"): «dental-app.jpg · 214 ك.ب» / «صورة التطبيق · 1080 في 480 · أقل من 300 ك.ب» / "App image · 1080×480 · under 300 KB"; «dental-web.jpg · 388 ك.ب» / «صورة الموقع · 2400 في 660 · أقل من 500 ك.ب» / "Website image · 2400×660 · under 500 KB". **Error row**: tile `danger`, «صورة التطبيق · 640 ك.ب» / "App image · 640 KB", «أكبر من الحد · المطلوب 1080 في 480 وأقل من 300 ك.ب» / "Over the limit · needs 1080×480 under 300 KB", button «ارفع ثانية» / "Upload again" (→ New banner) |

Side 360 (sticky, not stretched — log): Card «المعاينة» / "Preview": switch «التطبيق · المتجر · الموقع» / "App · Store · Website" (App = Secondary); phone 310×354: greeting «هلا نورة 👋» / "Hi Noura 👋", banner 284×162 (Offer Solid «خصم ‪25%‬», title, subtitle, Secondary sm «احجز الحين»), dots (1 long + 2), skeleton «Below»; caption «الصورة 1080 في 480 · يظهر ثاني في ترتيب الرئيسية» / "Image 1080×480 · shows second on Home".

The form is filled with a **new dental offer** (App · Home + Website, Riyadh, 1–15 Rajab). It is not BN-0214's record (BN-0214 is App · Home only, order 1); see §14.3.

---

## 4. Notifications tabs

### 4.1 Matrix — AR `1007:55` · EN `1015:9449`
Actions (AR reading order): **Primary «حملة جديدة» `send-2`** → wizard · **Outline «احفظ التغييرات» / "Save changes" `tick-circle`** → Save matrix dialog. EN: Save changes · New campaign.

Stats (reading order; same 4 on Templates):

| Label AR / EN | Value | Caption AR / EN | Icon | Source |
|---|---|---|---|---|
| نسبة الوصول / Delivery rate | ‪98.9%‬ | آخر 30 يوم / Last 30 days | `tick-circle` | aggregates |
| رسائل هالأسبوع / Messages this week | 284,310 | منها 61% واتساب / 61% by WhatsApp | `sms` | aggregates |
| ما وصلت / Failed | 3,127 | أغلبها أرقام بدون واتساب / Mostly numbers without WhatsApp | `danger` | aggregates |
| تكلفة الرسائل هالشهر / Messaging cost this month | 18,420 ر.س / SAR 18,420 | رسائل نصية وواتساب / SMS and WhatsApp | `wallet-money` | aggregates 1,842,000 h ✓ |

Alert Info: «رسائل المريض ما تطلع بالتطبيق لحاله: لازم معها رسالة نصية أو واتساب.» / "Patient messages never go by the app alone: SMS or WhatsApp always goes with them."

Card · Matrix: head (reading order) الحدث 438 · المستلم 160 · التطبيق · رسالة نصية · واتساب · الإيميل (110 each) / Event · Recipient · App · SMS · WhatsApp · Email. 8 rows h78 with Separators; every Checkbox `State=Default` (no locked state drawn).

| Event AR / EN | Sub AR / EN | Recipient | App | SMS | WA | Email |
|---|---|---|---|---|---|---|
| تأكيد الحجز / Booking confirmed | بعد الدفع مباشرة / Right after payment | المريض / Patient | ✓ | ✓ | ✓ | — |
| تذكير قبل الموعد / Appointment reminder | قبل الموعد بيوم وبساعتين / A day and 2 hours before | المريض | ✓ | — | ✓ | — |
| المزود ألغى الموعد / Provider cancelled | مع رابط حجز موعد ثاني / With a rebooking link | المريض | ✓ | ✓ | ✓ | ✓ |
| الطلب في الطريق / Order on the way | مع رابط التتبع من OTO / With the OTO tracking link | المريض | ✓ | ✓ | — | — |
| اعتمدنا الاسترداد / Refund approved | المبلغ والمدة / Amount and timing | المريض | ✓ | ✓ | — | ✓ |
| حجز جديد / New booking | لفرع المزود / To the provider branch | المزود / Provider | ✓ | — | — | ✓ |
| تحويل التسوية / Settlement transferred | مع كشف الحساب / With the statement | المزود | — | ✓ | — | ✓ |
| طلب توريد جديد / New Supply order | من منشأة / From a facility | المزوّد / Supplier | ✓ | — | ✓ | ✓ |

Matches `NOTIFICATION_EVENTS` in `records/notification-matrix.jsx` exactly. Rows have no links (flow 16 "matrix → template" is not wired; §15).

### 4.2 Templates — AR `1007:957` · EN `1015:10430`
Actions: Primary «قالب جديد» / "New template" `add` → editor. Stats = Matrix's 4.

Columns (reading order): القالب · القنوات · آخر تعديل · واتساب · ⋯ / Template · Channels · Last edited · WhatsApp.

| Template (name + meta) | Channels AR / EN | Last edited | WhatsApp badge | Row → |
|---|---|---|---|---|
| تأكيد الحجز · ‏TP-012 · عربي وإنجليزي · 4 متغيرات / Booking confirmed · TP-012 · Arabic and English · 4 variables | التطبيق · نصية · واتساب / App · SMS · WhatsApp | 2 رجب · ريم الحربي / 2 Rajab · Reem Al-Harbi | Success «معتمد» / "Approved" | **Edit approved dialog** |
| تذكير قبل الموعد · ‏TP-014 · … · 5 متغيرات | التطبيق · واتساب | 28 جمادى الآخرة / 28 Jumada II | Success «معتمد» | Edit approved dialog |
| المزود ألغى الموعد · ‏TP-021 · … · 4 متغيرات | كل القنوات / All channels | 7 رجب · ريم الحربي | Warning «بانتظار واتساب» / "Pending WhatsApp" | editor |
| الطلب في الطريق · ‏TP-030 · … · 3 متغيرات | التطبيق · نصية | 19 جمادى الآخرة | Secondary «ما يحتاج» / "Not needed" | — (not wired) |
| اعتمدنا الاسترداد · ‏TP-033 · … · 4 متغيرات | التطبيق · نصية · إيميل / App · SMS · Email | 12 جمادى الآخرة | Secondary «ما يحتاج» | — |

### 4.3 Campaigns — AR `1007:1549` · EN `1015:11360`
Actions: Primary «حملة جديدة» `send-2`.
Stats (reading order): حملات هالشهر / Campaigns this month **6** «وحدة مجدولة» / "1 scheduled" `send-2` · وصلت لـ / Reached **86,420** «مستخدم» / "users" `profile-2-user` · نسبة الفتح / Open rate **‪41%‬** «واتساب أعلى من النصية» / "WhatsApp beats SMS" `chart`.

Columns (reading order): الحملة · الجمهور · الإرسال · الوضع · وصلت · ⋯ / Campaign · Audience · Send time · Status · Delivered.

| Campaign (name + meta) | Audience AR / EN | Send time | Badge | Delivered | → |
|---|---|---|---|---|---|
| تذكير تطعيم الإنفلونزا · ‏CP-0088 · واتساب ونصية / Flu shot reminder · CP-0088 · WhatsApp and SMS | عوائل عندهم أطفال · الرياض / Parents · Riyadh | الأحد 11 رجب · 10:00 ص / Sun 11 Rajab · 10:00 am | Info «مجدولة» / "Scheduled" | — | row → **step 4 Review**; ⋯ → **Cancel campaign** dialog |
| خصم تنظيف الأسنان · ‏CP-0086 · واتساب والتطبيق / Dental cleaning offer · CP-0086 · WhatsApp and app | حجزوا أسنان آخر سنة / Booked dental in the last year | 3 رجب · 6:00 م / 3 Rajab · 6:00 pm | Success «انرسلت» / "Sent" | 21,940 | — |
| جرّبوا الزيارة المنزلية · ‏CP-0084 · نصية والإيميل / Try home visits · CP-0084 · SMS and email | فوق 60 سنة · جدة / Over 60 · Jeddah | 27 جمادى الآخرة / 27 Jumada II | Success «انرسلت» | 8,310 | — |

The seeded draft CP-0090 is not drawn (§15).

### 4.4 Send log — AR `1007:2051` · EN `1015:12186`
Actions (AR reading order): Primary «حملة جديدة» `send-2` · Outline sm «صدّر» `export`.
Filter Bar: count «5 رسائل من 284,310» / "5 of 284,310 messages" · search «دوّر برقم الجوال أو الرسالة» / "Search by mobile or message" · «كل القنوات» / "All channels" · «كل الأوضاع» / "All statuses" · «مسح الفلاتر».

Columns (reading order): المستلم · الرسالة · الوقت · الوضع · القناة · ⋯ / Recipient · Message · Time · Status · Channel.

| Recipient + contact | Message | Time | Badge | Channel | → |
|---|---|---|---|---|---|
| خالد المطيري · ‏+966 55 ••• 4417 / Khalid Al-Mutairi | تذكير قبل الموعد / Appointment reminder | اليوم · 9:02 ص / Today · 9:02 am | Destructive «ما وصلت» / "Failed" | واتساب | **MS-7731902** |
| خالد المطيري · ‏+966 55 ••• 4417 | تذكير قبل الموعد | اليوم · 9:03 ص | Success «وصلت» / "Delivered" | رسالة نصية / SMS | — |
| نورة العتيبي · ‏+966 50 ••• 2291 / Noura Al-Otaibi | تأكيد الحجز | اليوم · 8:47 ص | Success «انقرت» / "Read" | واتساب | — |
| مستشفى طيبة التخصصي · ‏finance@taiba.sa / Taiba Specialist Hospital | تحويل التسوية / Settlement transferred | اليوم · 8:30 ص | Success «وصلت» | الإيميل / Email | — |
| ريما الشهري · ‏+966 54 ••• 7720 / Reema Al-Shehri | الطلب في الطريق / Order on the way | اليوم · 8:12 ص | Info «بالطريق» / "Sending" | رسالة نصية | — |

Order = the failed WhatsApp first, its SMS fallback right after, then newest first (§17.12). No message ids in the 1440 table (they show at 768).

---

## 5. Template editor TP-021 — AR `1008:1910` · EN `1015:13183`

Actions (AR reading order): **Primary «احفظ القالب» / "Save template" `tick-circle`** → toast Saved · Outline «أرسل تجربة» / "Send a test" `send-2` → Test send dialog.

Main col 736:
1. Alert Warning `danger`: «واتساب لسه يراجع هالقالب. لين يعتمدونه توصل الرسالة بالنصية بداله.» / "WhatsApp is still reviewing this template. Until it is approved, the message goes by SMS instead."
2. «تفاصيل القالب» / "Template details": اسم القالب / Template name Input «المزود ألغى الموعد» / "Provider cancelled"; row (reading order) الحدث / Event Select «إلغاء موعد من المزود» / "Appointment cancelled by provider" · المستلم / Recipient Select «المريض» / "Patient".
3. «النص بالعربي» / "Arabic text": hint «اضغط على متغير عشان ينضاف للنص» / "Tap a variable to add it to the text"; variable buttons Outline sm (reading order) «{اسم_المريض}» · «{اسم_المزود}» · «{الموعد}» · «{رابط_الحجز}»; Textarea «هلا {اسم_المريض}، {اسم_المزود} اعتذر عن موعدك {الموعد}. احجز موعد ثاني من هنا: {رابط_الحجز}»; counter «112 حرف من 160 · رسالة نصية وحدة» / "112 of 160 characters · one SMS" (**wrong**, §12.4).
   - EN frame: the variable buttons read {patient_name} {provider_name} {appointment} {booking_link}, and the "Arabic text" textarea shows the **English** text (§14.9).
4. «النص بالإنجليزي» / "English text": Textarea «Hi {patient_name}, {provider_name} cancelled your appointment {appointment}. Book another one here: {booking_link}»; caption «يوصل بالإنجليزي للي لغتهم إنجليزي في التطبيق» / "Sent in English to users whose app language is English". No counter.
5. «القنوات» / "Channels": Choice Rows Checkbox ✓ «التطبيق» · «رسالة نصية» · «واتساب» · «الإيميل» / App · SMS · WhatsApp · Email; Separator; caption «رسائل المريض ما تطلع بالتطبيق لحاله. لازم تبقى النصية أو واتساب مفعّلة.» / "Patient messages never go by the app alone. Keep SMS or WhatsApp on."

Side 360 (equal height with main):
- «المعاينة» / "Preview": switch (reading order AR) «التطبيق · نصية · واتساب» with **WhatsApp = Secondary** (EN: WhatsApp · SMS · App); bubble «هلا نورة، عيادات نجد سمايل اعتذر عن موعدك الأحد 11 رجب · 4:30 م. احجز موعد ثاني من هنا: ‪nabdi.sa/b/7Q2‬» / "Hi Noura, Najd Smile Clinics cancelled your appointment Sun 11 Rajab · 4:30 pm. Book another one here: nabdi.sa/b/7Q2", meta «نبضي · 9:41 ص»; caption «المعاينة ببيانات تجريبية» / "Preview uses sample data".
- «حالة واتساب» / "WhatsApp status" info rows: الحالة / Status «بانتظار الاعتماد» / "Pending approval" · انرسل للمراجعة / Submitted «‏7 رجب 1448» · المدة المعتادة / Usual time «يوم إلى يومين» / "1 to 2 days" · الفئة / Segment «خدمة · Utility» / "Service · Utility".

---

## 6. Failed message MS-7731902 — AR `1008:2477` · EN `1015:13981`

Actions (AR reading order): **Primary «أعد الإرسال» / "Resend" `refresh`** · Outline «أرسل بقناة ثانية» / "Send by another channel" `sms`. **Both** → toast Resent (§14.12).

Main col 736:
- Alert Destructive: «ما وصلت بالواتساب: الرقم ما عنده واتساب. وصلت له نفس الرسالة بالنصية بعد دقيقة.» / "Not delivered on WhatsApp: the number has no WhatsApp. The same message reached him by SMS a minute later."
- «الرسالة» / "Message": القالب «TP-014 · تذكير قبل الموعد» · القناة «واتساب» · المزود «عيادات نجد سمايل» / "Najd Smile Clinics" · الحجز «BK-48213» · رمز الخطأ / Error code «131026 · الرقم ما عنده واتساب» / "131026 · Number has no WhatsApp".
- «النص اللي انرسل» / "Text sent": bubble «هلا خالد، تذكير بموعدك بكرة الأحد 11 رجب · 10:00 ص في عيادات نجد سمايل. لو تبي تغيّره: ‪nabdi.sa/b/4K9‬» / "Hi Khalid, a reminder of your appointment tomorrow Sun 11 Rajab · 10:00 am at Najd Smile Clinics. To change it: nabdi.sa/b/4K9".

Side 360:
- «اللي صار» / "What happened" (24 px rail): ✓ «انطلبت الرسالة» / "Message queued" «اليوم · 9:02 ص» · ✓ «ما وصلت بالواتساب» / "WhatsApp failed" «اليوم · 9:02 ص · 131026» · ✓ «انرسلت بالنصية تلقائي» / "Sent by SMS automatically" «اليوم · 9:03 ص · MS-7731888» · `clock` «وصلت بالنصية» / "Delivered by SMS" «اليوم · 9:03 ص» (last step drawn as current `clock`, though done).
- «المستلم» / "Recipient": الاسم «خالد المطيري» · الجوال «‪+966 55 ••• 4417‬» · لغة التطبيق / App language «العربي» / "Arabic" · آخر رسالة وصلت / Last delivered «اليوم · 9:03 ص».

---

## 7. Campaign wizard — step 1 AR `1009:2529` · EN `1015:14654`; step 4 AR `1009:2976` · EN `1015:15369`

Stepper (custom frames, not a DS instance → code `shared/step-indicator` via `CampaignStepper`): 4 steps «الجمهور · الرسالة · الموعد · المراجعة» / "Audience · Message · Schedule · Review", markers 28 with numbers, connectors 230 line. Step 4: steps 1–3 `tick-circle`, 4 current.

**Step 1 Audience.** Actions (AR reading order): **Primary «التالي» / "Next"** → step 4 · Outline «إلغاء» / "Cancel" → Campaigns.
- «اسم الحملة» / "Campaign name": الاسم (للفريق بس) / Name (team only) Input «تذكير تطعيم الإنفلونزا» / "Flu shot reminder".
- «مين يوصله» / "Who gets it": 2×2 (reading order) الفئة / Segment Select «عوائل عندهم أطفال» / "Families with children" · المدينة «الرياض»; عمر الأطفال / Children age «من 6 شهور إلى 12 سنة» / "6 months to 12 years" · آخر نشاط / Last active «آخر 6 شهور» / "Last 6 months". Separator. Choice Rows ✓ «بس اللي وافقوا على رسائل العروض والتوعية» / "Only users who agreed to offers and awareness messages" · ✓ «استبعد اللي وصلتهم حملة آخر 7 أيام» / "Skip users who got a campaign in the last 7 days" (both enabled Checkboxes; §14.13).
- Side: «حجم الجمهور» / "Audience size" **31,480** «مستخدم يطابقون الشروط» / "users match"; rows عندهم واتساب / Have WhatsApp 27,940 · نصية بس / SMS only 3,540 · مستبعدين / Skipped 2,215. Alert Info «الحملات ما تطلع بالتطبيق لحاله. كل مستخدم توصله نصية أو واتساب.» / "Campaigns never go by the app alone. Every user gets SMS or WhatsApp."

**Step 4 Review.** Actions: **Primary «جدول الحملة» / "Schedule campaign" `send-2`** → Schedule dialog · Outline «السابق» / "Previous" → step 1.
- «الجمهور» + «عدّل» (→ step 1): الفئة «عوائل عندهم أطفال · الرياض» / "Parents · Riyadh" · عمر الأطفال «من 6 شهور إلى 12 سنة» · يوصل لـ / Reaches «31,480 مستخدم» / "31,480 users".
- «الرسالة» + «عدّل» (not wired): القالب «TP-040 · تذكير تطعيم» / "TP-040 · Vaccine reminder" · القنوات «واتساب · نصية للي ما عندهم واتساب» / "WhatsApp · SMS when no WhatsApp" · الوجهة / Leads to «خدمة تطعيم الإنفلونزا» / "Flu vaccine service".
- «الموعد» + «عدّل» (not wired): يوم الإرسال / Send day «الأحد 11 رجب 1448» / "Sun 11 Rajab 1448" · الوقت «10:00 ص بتوقيت الرياض» / "10:00 am Riyadh time" · السرعة / Pace «على دفعات خلال ساعة» / "In batches over an hour".
- Side: «المعاينة» bubble «هلا نورة، موسم الإنفلونزا بدأ. طعّموا عيالكم في أقرب مركز لكم واحجزوا من هنا: ‪nabdi.sa/f/flu‬» / "Hi Noura, flu season has started. Get your children vaccinated at a centre near you. Book here: nabdi.sa/f/flu", meta «نبضي · 10:00 ص»; «التكلفة المتوقعة» / "Expected cost": واتساب «27,940 × 0.05 ر.س» · نصية «3,540 × 0.08 ر.س» · الإجمالي «1,680 ر.س» / "SAR 1,680" (§12.3).

The wizard frames draw **CP-0088 itself** (same name, audience and send time as the scheduled row; §14.6).

---

## 8. 768 and states

### 8.1 Banners All 768 — AR `1005:3676` · EN `1014:8502`
Rail; crumb «البانرات والعروض › الكل»; Tabs (4, full labels) + round Icon Button `add` (→ form). **No stats, no filter bar.** One column of cards 656 (Card: title, meta «‏BN-0214 · التطبيق · الرئيسية», status Badge, icon tile `gallery`; Separator; lines `calendar-2` dates, `chart` «نسبة النقر ‪4.8%‬»). Only **3 cards** drawn: BN-0214, BN-0211, BN-0217 (BN-0209 skipped). Card → form.

### 8.2 Send log 768 — AR `1010:3113` · EN `1015:16065`
Crumb «الإشعارات › سجل الإرسال»; Tabs short «المصفوفة · القوالب · الحملات · السجل» (EN "Matrix · Templates · Campaigns · Send log"); round Icon Button `send-2` (→ wizard). No Export, no filter. Cards: name «خالد المطيري», meta «‏MS-7731902 · تذكير قبل الموعد», Badge, tile `sms`; lines `message-text` channel, `timer-1` time. Cards: **MS-7731902** failed (→ failed message), **MS-7731888** SMS delivered 9:03, **MS-7731840** Noura read 8:47.

### 8.3 Send log no results — AR `1010:3659` · EN `1015:16604`
Filters set: search «‪+966 59 ••• 0031‬», «الإيميل» / "Email", «ما وصلت» / "Failed"; count «ولا رسالة» / "No messages". Card · Empty: icon `sms`, «ما لقينا رسائل بهالبحث» / "No messages match this search", «جرّب رقم ثاني أو امسح الفلاتر.» / "Try another number or clear the filters.", action «امسح الفلاتر» / "Clear filters" → Send log. Actions keep Export + New campaign.

---

## 9. Dialogs and menu (AR id / EN id)

### 9.1 Banner row menu — 220 · AR `1005:4051` · EN `1014:9189`
Items (icon + label): `edit-2` «عدّل البانر» / "Edit banner" → form · `copy` «انسخه» / "Duplicate" → toast copied · `timer-1` «أوقفه مؤقت» / "Pause" → Pause dialog · `close-circle` «أنهِه الحين» / "End now" → End dialog. One menu for every row (drawn for an active banner).

### 9.2 Publish — Alert 440 · AR `1005:4158` · EN `1014:9206`
«تنشر البانر الحين؟» / "Publish the banner now?" — «يظهر في التطبيق والموقع للرياض من 1 لين 15 رجب، ويصير ثاني في ترتيب الرئيسية.» / "It shows in the app and on the website for Riyadh from 1 to 15 Rajab, second on Home." Footer «لا، ارجع» / "Go back" · **«انشره» / "Publish"** → toast published.

### 9.3 Pause — Alert 440 · AR `1005:4203` · EN `1014:9230`
«توقف البانر مؤقت؟» / "Pause the banner?" — «يختفي من التطبيق والموقع، وتقدر ترجّعه قبل 15 رجب بدون ما يتغيّر ترتيبه.» / "It leaves the app and website; you can bring it back before 15 Rajab in the same spot." Footer «إلغاء» / "Cancel" · **«أوقفه» / "Pause"** (Default, not destructive) → toast paused.

### 9.4 End — Alert 440, Destructive · AR `1005:4260` · EN `1014:9254`
«تنهي البانر الحين؟» / "End the banner now?" — «ينتقل للمنتهية وما يرجع. أرقامه تبقى في التقارير.» / "It moves to Ended for good. Its numbers stay in Reports." Footer «إلغاء» · **Destructive «أنهِه» / "End it"** → toast ended.

### 9.5 Test send — Dialog 512 · AR `1010:4472` · EN `1015:17314`
Close `nabdi-x` (Ghost icon button). «أرسل تجربة» / "Send a test" — «توصل الرسالة لك بس، ببيانات تجريبية.» / "The message goes to you only, with sample data." Fields: القناة / Channel Select «واتساب»; رقم الجوال / Mobile number Input «‪+966 50 ••• 1180‬» + hint «رقمك المسجّل في نبضي» / "Your number on Nabdi". Footer «إلغاء» · **«أرسل التجربة» / "Send test"** → toast Test.

### 9.6 Schedule campaign — Alert 440 · AR `1010:4606` · EN `1015:17361`
«تجدول الحملة؟» / "Schedule the campaign?" — «توصل لـ 31,480 مستخدم الأحد 11 رجب الساعة 10:00 ص. التكلفة المتوقعة 1,680 ر.س. تقدر تلغيها قبل الموعد، وتنحفظ في سجل التدقيق.» / "It reaches 31,480 users on Sun 11 Rajab at 10:00 am. Expected cost SAR 1,680. You can cancel it before then, and it is saved in the audit log." Footer «رجوع» / "Back" · **«جدولها» / "Schedule it"** → toast Scheduled.

### 9.7 Edit approved template — Alert 440 · AR `1010:4651` · EN `1015:17385`
«تعدّل قالب معتمد؟» / "Edit an approved template?" — «أي تعديل على النص يرجّع القالب لمراجعة واتساب. لين يعتمدونه توصل الرسائل بالنصية. التعديل يطبّق على الرسائل الجديدة بس.» / "Any text change sends the template back to WhatsApp review. Until approved, messages go by SMS. The change applies to new messages only." Footer «إلغاء» · **«عدّل القالب» / "Edit template"** → editor (TP-021 frame).

### 9.8 Cancel campaign — Alert 440, Destructive · AR `1010:4708` · EN `1015:17409`
«تلغي الحملة المجدولة؟» / "Cancel the scheduled campaign?" — «‏CP-0088 ما راح تنرسل. تقدر تسوي وحدة جديدة بعدين.» / "CP-0088 will not be sent. You can create a new one later." Footer «رجوع» / "Back" · **Destructive «ألغِ الحملة» / "Cancel campaign"** → toast Cancelled.

### 9.9 Save matrix — Alert 440 · AR `1011:4004` · EN `1015:17544`
«تحفظ تغييرات المصفوفة؟» / "Save the matrix changes?" — «شلت الإيميل من «تذكير قبل الموعد». التغيير يطبّق على الرسائل الجديدة من اليوم 9 رجب 1448، وينحفظ في سجل التدقيق.» / "You removed Email from “Appointment reminder”. The change applies to new messages from today 9 Rajab 1448 and is saved in the audit log." Link sm «شوف سجل التدقيق» / "View audit log" (closes in Figma). Footer «رجوع» · **«احفظ» / "Save"** → toast Matrix.

---

## 10. Toasts (all Success `tick-circle`; title + description; after 1.6 s)

| Key | AR | EN | Then |
|---|---|---|---|
| banner published | نشرنا البانر · يظهر خلال دقائق | Banner published · Live within minutes | → All |
| banner draft | حفظنا المسودة · تلقاها في الكل | Draft saved · Find it under All | → All |
| banner order | حفظنا الترتيب · الرئيسية تتحدّث خلال دقائق | Order saved · Home updates within minutes | → All |
| banner paused | أوقفنا البانر مؤقت · ترجّعه من القائمة | Banner paused · Resume it from the menu | → All |
| banner ended | أنهينا البانر · انتقل للمنتهية | Banner ended · Moved to Ended | → All |
| banner copied | نسخنا البانر كمسودة · عدّل المدة قبل النشر | Banner duplicated as a draft · Change the dates before publishing | close |
| template saved | انحفظ القالب · انرسل لواتساب يراجعونه | Template saved · Sent to WhatsApp for review | → Templates |
| test | وصلتك التجربة · شيّك جوالك | Test sent · Check your phone | close |
| campaign scheduled | انجدولت الحملة · الأحد 11 رجب · 10:00 ص | Campaign scheduled · Sun 11 Rajab · 10:00 am | → Campaigns |
| resent | انرسلت بالنصية · ‏MS-7731955 · خالد المطيري | Sent by SMS · MS-7731955 · Khalid Al-Mutairi | → Send log |
| campaign cancelled | انلغت الحملة · CP-0088 | Campaign cancelled · CP-0088 | → Campaigns |
| matrix saved | انحفظت المصفوفة · تطبّق على الرسائل الجديدة | Matrix saved · Applies to new messages | → Matrix |

No Export toast is drawn (§15).

---

## 11. Flows (prototype; 5 per page per language)

Banners: «Banners list · AR/EN» (1003:55 / 1014:2959) · «Reorder active banners» (1003:3324 / 1014:4483) · «New banner» (1005:1856 / 1014:6772) · «Banner image error» (1005:2708 / 1014:7634) · «Banners · tablet» (1005:3676 / 1014:8502).
Notifications: «Notification matrix» (1007:55 / 1015:9449) · «Edit a template» (1008:1910 / 1015:13183) · «New campaign» (1009:2529 / 1015:14654) · «Failed message» (1008:2477 / 1015:13981) · «Send log · tablet» (1010:3113 / 1015:16065).

Wired paths:
1. All → «بانر جديد» → form → «احفظ وانشر» → Publish → «انشره» → toast → All. «احفظ كمسودة» → toast → All.
2. Image too big: Publish disabled; «ارفع ثانية» → New banner (valid image).
3. Any row → form; ⋯ → menu → Edit (form) / Duplicate (toast) / Pause → dialog → toast → All / End → dialog → toast → All.
4. Tab Active → reorder → «احفظ الترتيب» → toast → All; «إلغاء» → All.
5. Matrix → «احفظ التغييرات» → Save matrix → «احفظ» → toast → Matrix.
6. Templates: TP-012 / TP-014 → Edit approved → «عدّل القالب» → editor; TP-021 → editor; «قالب جديد» → editor. Editor «احفظ القالب» → toast → Templates; «أرسل تجربة» → Test send → toast.
7. «حملة جديدة» (Matrix / Campaigns / Log / 768) → step 1 → «التالي» → step 4 → «جدول الحملة» → Schedule → «جدولها» → toast → Campaigns. Step 4 «السابق» / audience «عدّل» → step 1. CP-0088 row → step 4; its ⋯ → Cancel → toast → Campaigns.
8. Send log MS-7731902 row → failed page → «أعد الإرسال» / «أرسل بقناة ثانية» → toast → Send log. No results «امسح الفلاتر» → Send log.

---

## 12. Seed deltas (Figma vs `src/data/seed/growth.js` + `aggregates.json`) and the maths

### 12.1 Counts that must compute from the store (brief §6a)
- Banners: «بانرات نشطة 3 · واثنين مجدولة» = status counts; «7 بانرات» = rows after filters (AR plural: «بانر واحد · بانرين · 3–10 بانرات · 11+ بانر»). Active order badges «نشط · n» = `order`.
- Campaigns: «وحدة مجدولة» = scheduled count (CP-0088 → 1; after cancel 0 «ما فيه وحدة مجدولة» gap copy; after scheduling another 1–2). «حملات هالشهر 6» stays aggregate (+ campaigns the demo schedules in Rajab).
- Send log: «5 رسائل من 284,310» = filtered seeded rows «من» aggregate `counts.messagesThisWeek` (+ demo sends: test sends and resends add rows; add them to the total too).
- Everything else on the stat cards stays aggregate: views 1.2M (+9%), clicks 41,280, CTR 3.4%, delivery 98.9%, 284,310 (61% WhatsApp), 3,127 failed, cost 1,842,000 h, reached 86,420, open 41%. All match `aggregates.json` ✓.

### 12.2 Banners (`banners`)
All 7 ids, titles, owners, kinds, placements, dates, statuses, orders and CTRs match the drawn rows ✓. Add:

| Field | Values |
|---|---|
| `placements` `{ app, store, website }` (form) | 0214 {app}; 0211 {app, website}; 0209 {store}; 0217 {app, store}; 0216 {website}; 0198 {app}; 0192 {app, website}. Keep the stored `placement` label key (BN-0198 reads «التطبيق», BN-0214 «التطبيق · الرئيسية» for the same combo; §14.4) |
| `city`, `audience` | every banner `riyadh`? Only the form shows «الرياض · كل المستخدمين». Proposal: 0214 riyadh; 0211 riyadh; 0209 riyadh; 0217 all; 0216 all; 0198 jeddah; 0192 riyadh; audience `all` |
| `content { ar: {title, subtitle, cta}, en: {…} }` | 0214 = the form copy («عند نجد سمايل في الرياض لين 15 رجب», «احجز الحين» / "Book now"). Others: subtitle + CTA to write (§15, Saudi tone) |
| `target { type, ref }` | 0214 offer «تنظيف الأسنان بخصم 25% · نجد سمايل»; 0211 service; 0209 provider PR-0040; 0217 offer (all providers → section «الباقات»); 0216 page «نبضي للتوريد»; 0198 service; 0192 offer. `kind 'internal'` ↔ form target type `page` «صفحة داخلية» (one key, §17.4) |
| `offerBadge` | 0214 «خصم ‪25%‬» / "25% off" (gold). Nothing else gets the badge (0217 and 0192 are offers with no % drawn) |
| `images { app, web }` | 0214 app `dental-app.jpg` 219,136 B («214 ك.ب»); web only if `website` placed. Others: fictional names under the limits |
| `pausedAt`, `endedAt` | 0192 paused (Jumada II) — date to pick (e.g. 14 J2) |
| status `draft` | label missing in `data.status.banners` → add «مسودة» / "Draft" (Secondary Soft) |
| next id | `BN-0218` for the first new / duplicated banner |

### 12.3 Campaigns (`campaigns`) and the cost maths
CP-0088, 0086, 0084 match the rows ✓ (EN audience "Parents · Riyadh" ✓). Add to CP-0088 everything the review shows:
`segment 'families'`, `city 'riyadh'`, `childrenAge '6m-12y'`, `lastActive '6m'`, `consent true`, `skipRecent true`, `reach { whatsapp: 27940, sms: 3540, skipped: 2215 }` (total 31,480 = 27,940 + 3,540 ✓), `templateId 'TP-040'`, `leadsTo` «خدمة تطعيم الإنفلونزا» / "Flu vaccine service", `pace 'hour'`, `createdBy 'AD-01'`, `scheduledAt` (8 Rajab, before 4:30 pm), `auditId`. CP-0086 / 0084: `reach` and `opened` for the sent results (fictional; CP-0086 delivered 21,940).

Cost (`campaignCost`, halalas, one message per user):
- WhatsApp 27,940 × 5 h = 139,700 h = **1,397.00**
- SMS 3,540 × 8 h = 28,320 h = **283.20**
- Total **168,020 h = 1,680.20 ر.س**. Figma «1,680 ر.س» (twice: review + Schedule dialog) drops the 0.20 → computed wins: «1,680.20 ر.س».
- **If SMS is priced per part** (the user's "real SMS count" rule): the Arabic campaign text is 92 UCS-2 units → **2 parts** → SMS 3,540 × 2 × 8 h = 56,640 h = 566.40; total **1,963.40**. English-language users get the 110-char GSM-7 text (1 part). Lead decides (§17.6); the brief says "0.08 SAR per message".

Templates referenced but not seeded: **TP-040** «تذكير تطعيم» / "Vaccine reminder" (marketing template, §17.7).

### 12.4 Templates (`templates`) and the SMS counter
- **All 5 are «عربي وإنجليزي»**: set `bilingual: true` on TP-014 / 021 / 030 / 033 (seed has false).
- Variables 4 / 5 / 4 / 3 / 4 ✓ as counts. Channels ✓. Last edited ✓ (TP-012 2 Rajab Reem, TP-021 7 Rajab Reem; others no name). WhatsApp status ✓.
- Add `event`, `recipient`, `ar`, `en` bodies, `whatsapp { status, submitted, category 'utility' }`. Only TP-021's text is drawn; TP-014's is implied by the failed message («هلا {اسم_المريض}، تذكير بموعدك {الموعد} في {اسم_المزود}. لو تبي تغيّره: {رابط_الحجز}» — that is 4 variables, not 5; §14.10). Write the other bodies (§15).
- **Counter (TP-021).** Figma «112 حرف من 160 · رسالة نصية وحدة». Real counts:
  - raw Arabic text with tokens: 91 UCS-2 units → 2 parts;
  - **as sent with the sample data** (the preview text, which `SmsCounter` measures): **102 units, UCS-2 → 2 parts, room 134** → «102 حرف من 134 · رسالتين نصيّتين» / "102 of 134 characters · 2 SMS" (existing ICU copy in `portal.growth.template.counter`);
  - English as sent: 117 units — the sample «Sun 11 Rajab · 4:30 pm» contains «·», which is not GSM-7, so it is **UCS-2, 2 parts**. Without the dot it would be GSM-7 115 → 1 part. Recommend the EN sample appointment «Sun 11 Rajab, 4:30 pm» (§17.8).
- Failed-message text (TP-014 as sent): 101 UCS-2 units → 2 parts.

### 12.5 Matrix (new slice `notificationMatrix`)
- 8 rows = `NOTIFICATION_EVENTS` (drawn ✓) + `templateId` (bookingConfirmed TP-012, reminder TP-014, providerCancelled TP-021, orderOnTheWay TP-030, refundApproved TP-033; provider/supplier rows none).
- **Seed reminder `email: true`** (the dialog says Reem «removed» it; the drawn matrix is the edited, unsaved state). Every other cell as drawn.
- Template `channels` derive from the matrix row (one source; they match today).
- Audit: AU-20896 (Wave 9 audit frame) «مصفوفة الإشعارات: تذكير الموعد صار واتساب و SMS» by Lama Al-Qahtani 5 Rajab 3:05 pm — does not match this flow (§14.2, §17.2).

### 12.6 Messages (`messages`)
| Change | Why |
|---|---|
| **MS-7731903 → MS-7731888** (SMS fallback, 9:03) | 768 card + failed timeline |
| **MS-7731898 → MS-7731840** (Noura, read) | 768 card |
| MS-7731902 `failReason` «الرقم ما **عنده** واتساب» (seed «ما عليه») | Figma error code row + alert |
| MS-7731902 add `errorCode '131026'`, `providerId 'PR-0031'` + short name «عيادات نجد سمايل» / "Najd Smile Clinics", `bookingId 'BK-48213'`, `text {ar, en}` (drawn, «بكرة» fixed §14.11), `appLanguage 'ar'`, `timeline` (queued 9:02 · failed 9:02 · fallback 9:03 MS-7731888 · delivered 9:03) | failed page |
| add `BK-48213` (U-17320, PR-0031 «عيادات نجد سمايل», dental, Sun 11 Rajab 10:00, confirmed, fictional amount) to `bookings.js` | the «الحجز» row links to it |
| demo resend id **MS-7731955** (drawn); later ones nextId | toast |
| keep MS-7731895, MS-7731891 | ids not drawn |
| sort: fallback rows directly after their original | Figma order |

### 12.7 Admin contact
Test send shows «‪+966 50 ••• 1180‬»; Reem's seeded mobile is «+966 50 ••• 0412» (brief "phone ending 412") → use the store (Wave 1 decision).

---

## 13. Code: what exists, what each block maps to, what is missing

| Block | Existing | Missing / to add |
|---|---|---|
| Routes | `/banners`, `/banners/new`, `/banners/[id]/edit`, `/notifications`, `/notifications/templates/[id]`, `/notifications/messages/[id]`, `/notifications/campaigns/new` — all placeholders (`ModulePage`, `DetailPage`). `static-ids` banners / templates / messages; `id-fallback` covers banner edit, template, message; `DETAILS` bannerNew / bannerEdit / template / message / campaignNew; `record-href` ✓ | **`/notifications/templates/new`** (static, like banners/new) and **`/notifications/campaigns/[id]`** (view / cancel a scheduled or sent campaign; `static-ids.campaigns`, fallback, DETAILS `campaign`) — §15. Draft resume via `/notifications/campaigns/new?draft=CP-0090` |
| Page top | `routes.js` banners: Export on All + Primary new `add` ✓; notifications: matrix `secondary: campaign` + `primary: save` | Matrix per Figma = **Primary «حملة جديدة» `send-2` + Outline «احفظ التغييرات» `tick-circle`** (swap); campaign icon **`send-2`** everywhere (routes uses `add`); Active tab replaces actions with Cancel / Save order (`after` slot); Scheduled / Ended = new only ✓; Log = Export + campaign ✓; 768 icon-only round button (`add` / `send-2`) |
| Messages | `pages.banners`, `pages.notifications` (titles, tabs, 3 actions); `data.status.banners/templates/campaigns/messages`, `bannerKind`, `placement`, `channel`; `portal/growth.json` (template, campaign, banner, reorder copy from Wave 0) | New namespaces `banners`, `notifications` (copy above: lists, stats, filters, columns, menu, dialogs, toasts, failed page, matrix alert, empty). Short 768 tabs. Status `draft` (banner), `cancelled` (campaign). Role tooltip copy |
| Lists | `stat-card`, `data-table`, `filter-bar`, `growth/list-patterns` (`StatCardsRow`, `ShowMoreRow`), 768 card pattern from Wave 6 | — |
| Banner form | `growth/banner-form.jsx` `BannerForm` (cards, preview switch, image check via real file size, alert, Publish disabled), `BannerPreview`, `BannerImagesCard` | Edit mode (load record; crumb = id), publish sentence (§15), position ordinal from the store, scheduled vs live publish, dimension check (optional), Store / Website previews |
| Reorder | `growth/reorder-list.jsx` `ReorderList` (pointer + keyboard + aria-live), `BannerReorder` (Cancel resets) | Wire to store `order`; page actions in the Tabs row; Cancel behaviour (§17.10) |
| Matrix | `records/notification-matrix.jsx` (`NOTIFICATION_EVENTS`, lock rule via `ops/channels.js lockedTextChannel`) | Store slice + dirty diff + Save matrix dialog + audit + toast |
| Template editor | `growth/template-editor.jsx` (`TemplateEditor`, preview, status card, `SmsCounter` real counts, variable buttons, channels card); `rules.js` `fillTemplate`, `smsLength` | Edit-approved gate, save → status pending + submitted today + audit, Test send dialog, new template, per-event variable sets (§17.9) |
| Campaign wizard | `growth/campaign-wizard.jsx` (4 steps incl. undrawn 2–3 with DS fields, `ReachCard`, `ExpectedCostCard`, `ReviewSummaryCard`), `rules.js campaignCost` | Reach model (§17.5), options, consent lock, schedule → store + audit + toast, cancel, draft resume, cost decision |
| Send log / failed | `ops/activity-timeline` (`ActivityTimelineCard`), `growth/parts` (`InfoRows`, `ChatPreview`), `ops/send-to-user.jsx` + `channels.js` | Failed page; resend / other channel → new message row; filters (channel / status / search); Export (client CSV, no patient details beyond masked contacts — §15) |
| Domain | `rules.js` (SMS, cost, images, moveItem), `audit.js addAudit` (DRAWN id pattern), `roles.js` (`banner.edit`, `template.edit`, `campaign.send`, `notifications.matrix` = super + marketing; area `growth`: super F, marketing F, auditor V) | New `src/lib/domain/banners.js` (tab filters, `bannerStats`, `applyPublish / applyDraft / applyDuplicate / applyPause / applyResume / applyEnd / applyReorder`, `homePosition`, `publishSummary`), `src/lib/domain/notifications.js` (`matrixDiff`, `applyMatrixSave`, `applyTemplateSave`, `applyTestSend`, `campaignReach`, `applyScheduleCampaign`, `applyCancelCampaign`, `applyResend`, `logRows` sort/filter) |
| Roles | `ACTIONS` growth 15–17 ✓; matrix `growth` | Add `banner.publish`? (reuse `banner.edit`), `message.resend` (super + marketing; support? brief silent — propose super + marketing + support, §17.11) |
| Store | SCHEMA 7; `banners`, `templates`, `campaigns`, `messages` in `SEED.data` | SCHEMA 8; `notificationMatrix` slice; seed changes §12 |

---

## 14. Conflicts (Figma vs brief, store, earlier waves)

1. **SMS counter.** «112 حرف من 160 · رسالة نصية وحدة» is wrong for Arabic: the text as sent is 102 UCS-2 units = 2 SMS (room 134). Use `smsLength` (user decision). The EN card has no counter; English with «·» is UCS-2 too (§12.4).
2. **Matrix audit.** The dialog's example (Reem removes Email from the reminder, «من اليوم 9 رجب 1448») vs the Wave 9 audit row AU-20896 (Lama, 5 Rajab 3:05 pm, «تذكير الموعد صار واتساب و SMS») vs the drawn matrix (reminder = App + WhatsApp, **no SMS**). The three can't all be true. See §17.2.
3. **«الحين» date.** The Save matrix dialog says «من اليوم 9 رجب 1448»; the demo today is **8 Rajab** → computed date.
4. **New banner values.** The New banner form draws a dental offer starting **1 Rajab** (in the past) that becomes «ثاني» on Home. With 3 live banners, a new one lands **4th** («رابع»). It is also not BN-0214 (App only) although every row opens this frame. Computed wins for the position; dates default to today (§17.3).
5. **Placement labels.** BN-0198 {app} reads «التطبيق», BN-0214 {app} reads «التطبيق · الرئيسية». Keep the stored label key per banner; the form writes `appHome` for an App-only banner.
6. **Wizard = CP-0088.** Steps 1 and 4 show CP-0088's exact values while CP-0088 is already scheduled in the list (and the Cancel flow needs it). See §17.5.
7. **Campaign cost** 1,680 (drawn) vs 1,680.20 (computed), and per-message vs per-part SMS pricing (§12.3).
8. **Consent checkbox.** Brief: "consent-only audience". Figma draws it as an ordinary enabled Checkbox. Code: checked + disabled, with a Tooltip «الحملات بس للي وافقوا على رسائل العروض» / "Campaigns only go to users who opted in" (new copy).
9. **EN template editor.** The "Arabic text" card shows the English text in EN `1015:13183`. Code: the Arabic card always holds the Arabic body (`dir="rtl"`, `lang="ar"`) in both UIs.
10. **Variables.** Only 4 variables exist (`TEMPLATE_VARIABLES`), but TP-014 shows «5 متغيرات», TP-030 «3» (an order template can't use {الموعد}/{رابط_الحجز}). Proposal §17.9.
11. **«بكرة».** The failed reminder (sent today Thu 8 Rajab) says «بكرة الأحد 11 رجب». Sunday is 3 days away, and the matrix says reminders go a day and 2 hours before. Fix the seeded text: drop «بكرة» / "tomorrow" (report).
12. **Resend vs other channel.** Both buttons fire the same toast «انرسلت بالنصية». Resending on WhatsApp to a number without WhatsApp would fail again. Proposal §17.11.
13. **Fallback id order.** The SMS fallback MS-7731888 (9:03) has a lower number than its original MS-7731902 (9:02); MS-7731840 (8:47) is lower too. Accept (ids aren't time-ordered); sort by time, not id.
14. **Matrix page actions.** Figma: Save = Outline, New campaign = Primary. `routes.js` has the reverse. Follow Figma; Save disabled until something changed.
15. **Campaign icon.** Figma «حملة جديدة» uses `send-2` everywhere; `routes.js` uses `add`.
16. **Detail crumbs.** Figma's «الإشعارات» crumb on TP-021 / MS-7731902 / the wizard → Matrix. Code: the owning tab (Templates / Send log / Campaigns), which DETAILS already sets.
17. **Test-send number.** «+966 50 ••• 1180» vs Reem's seeded «0412» (§12.7).
18. **Reach vs user base.** 31,480 families-with-children in Riyadh (plus 2,215 skipped) is ~70% of the platform's 48,210 users, while Riyadh holds ~40% of orders. Accept as drawn (seeded reach table), report.
19. **EN segment naming.** Step 1 Select "Families with children"; the review / list say "Parents · Riyadh". AR is the same word on both («عوائل عندهم أطفال»). Keep Figma per screen (the review row uses the short "Parents").
20. **Paused but ended.** BN-0192 is `paused` with an end date in the past and sits in Ended with «أوقفناه». Tab rule: Ended = end date passed or status ended (badge keeps the stored status).
21. **768 cut-downs.** Banners 768 shows 3 of 7 cards and no stats / filter; Send log 768 shows 3 of 5. Code: all rows; stats + filter follow the lead's 768 rule from earlier waves (§17.13).
22. **Pause is not destructive** (Default button) while End is. Keep Figma.
23. **Matrix confirm vs §6b.** The sensitive-change pattern lists "the notification matrix" (edit dialog with applies-from, reason, note). Figma has a confirm only, applying from today. Keep Figma (brief §6f says "Saving needs a confirm (applies to new messages from today, logged)").
24. **«المزوّد» on the supplier row** of the matrix (= Supply's word for supplier). Kept word for word (already noted in the composition).

---

## 15. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Banners
- **Edit an existing banner**: `/banners/[id]/edit` loads the record into the form; crumb = the id; Primary «احفظ التعديلات» / "Save changes" for live banners (no publish dialog; toast «حفظنا التعديلات · تظهر خلال دقائق» / "Changes saved · Live within minutes"). Ended banners open read-only (fields disabled) with only «انسخه» / "Duplicate".
- **Publish sentence** built from the form: «يظهر في {الأماكن} لـ{المدينة} من {البداية} لين {النهاية}، ويصير {الترتيب} في ترتيب الرئيسية.» (ordinals أول · ثاني · ثالث · رابع · خامس · سادس…; «لكل المدن» for all cities; drop the order clause when App isn't ticked). EN "It shows {places} for {city} from {start} to {end}, {ordinal} on Home."
- **Scheduled publish** (start after today): dialog title «تجدول البانر؟» / "Schedule the banner?", toast «جدولنا البانر · يبدأ {date}» / "Banner scheduled · Starts {date}".
- **Row menu per status**: active = as drawn; scheduled = عدّل · انسخه · «انشره الحين» / "Publish now" · أنهِه الحين; paused = عدّل · انسخه · **«رجّعه» / "Resume"** (`play-circle`) · أنهِه الحين; ended = «اعرض البانر» / "View banner" · انسخه; draft = عدّل · انسخه · «احذف المسودة» / "Delete draft" (destructive alert «تحذف المسودة؟ ما تقدر ترجّعها.»).
- Resume toast «رجّعنا البانر · رجع لمكانه {n} في الرئيسية» / "Banner resumed · Back in spot {n} on Home".
- Store and Website previews (store tile, wide web banner 2400×660 ratio) — `BannerArt wide` exists.
- Website image error copy «صورة الموقع أكبر من الحد. ارفع صورة أقل من 500 ك.ب قبل النشر.» (exists as `images.webAlert`?) and wrong file type «الصورة لازم تكون JPG أو PNG» / "The image must be JPG or PNG".
- Field validation: title empty «اكتب عنوان البانر» / "Add a title"; end before start (Date Field `minDate`); no placement ticked «اختر مكان واحد على الأقل» / "Pick at least one place".
- Export (All): no toast drawn → reuse the Wave 5/6 export toast «جهّزنا الملف · banners-1448-07-08.xlsx» and an audit entry.
- Cancel on reorder when nothing moved: disabled (composition) — Figma navigates to All.

Notifications
- **Campaign steps 2 and 3** (log: "Message = template picker + channels, Schedule = Hijri Date Field + time + pace"): composition already draws them from the review labels. Step 2: «القالب» Select (marketing templates), «الوجهة» Select, a read-only channel line «واتساب · نصية للي ما عندهم واتساب», preview. Step 3: «يوم الإرسال» Hijri Date Field (min today), «الوقت» Select (9:00 ص … 9:00 م, «بتوقيت الرياض»), «السرعة» Select (only «على دفعات خلال ساعة» / "In batches over an hour", or add «خلال ساعتين»). Step markers clickable back only.
- Validation: name required «اكتب اسم للحملة» / "Name the campaign"; reach 0 → Next disabled with «ما فيه أحد يطابق الشروط» / "No one matches".
- **Campaign view** `/notifications/campaigns/[id]`: review cards read-only + side preview/cost; scheduled → Destructive «ألغِ الحملة» (+ «رجوع»); sent → results rows «وصلت 21,940 · انفتحت …». Draft CP-0090 → wizard at its step with «احذف المسودة».
- Cancelled status «انلغت» / "Cancelled" (Secondary Soft); stats caption when none scheduled «ما فيه وحدة مجدولة» / "None scheduled".
- Campaign sending: never by the demo clock (11 Rajab is ahead); the scheduled row stays scheduled.
- **New template** `/notifications/templates/new`: empty editor, Event Select (8 events + «حملة / تسويق» / "Campaign / marketing"), recipient from the event, WhatsApp status «ما ينرسل للمراجعة لين تحفظ» / "Not sent for review until you save". Save → new TP-041.
- Template save toast for a template that doesn't use WhatsApp: «انحفظ القالب · يطبّق على الرسائل الجديدة» / "Template saved · Applies to new messages".
- Editing an approved template: the dialog appears on opening an approved row (Figma). After save, status → «بانتظار الاعتماد», submitted = today, Alert shown, matrix row's WhatsApp messages fall back to SMS meanwhile (show a Warning caption on that matrix row «بالنصية لين يعتمد واتساب القالب» / "By SMS until WhatsApp approves the template").
- Test send: Channel options واتساب · رسالة نصية · الإيميل · التطبيق. WhatsApp disabled with reason while the template is pending «واتساب ما اعتمد القالب للحين» / "WhatsApp hasn't approved this template yet"; mobile is read-only (Reem's masked number); Email shows Reem's masked email and the toast «شيّك إيميلك» / "Check your email". Test sends land in the Send log.
- Matrix rows → their template (flow 16 "matrix → template"): event name as a link to `/notifications/templates/<id>` (provider/supplier rows: no template, plain text).
- Matrix lock tooltip (one text channel left): «رسائل المريض لازم تبقى معها نصية أو واتساب» / "Patient messages must keep SMS or WhatsApp" (check existing copy in `portal/growth.json` `never`).
- Matrix «شوف سجل التدقيق» → `/settings/audit?id=<new entry>` (Wave 9; closes the dialog until then).
- Send log rows other than MS-7731902 → the same message page with their own data (delivered = timeline without failure, no Alert; actions «أعد الإرسال» only).
- Send log Export: CSV with masked contacts and no message text (privacy), toast + audit.
- Filters: channel (واتساب · رسالة نصية · الإيميل · التطبيق), status (وصلت · انقرت · بالطريق · ما وصلت), search by masked last 4 digits or message name.
- Loading / Error states for every list (Skeleton; Error + «جرّب مرة ثانية»).
- **768** for the form, matrix (horizontal scroll, composition does it), templates/campaigns lists (cards), editor/failed/wizard (one column, side cards under main), dialogs → Bottom Sheets.

Roles (none drawn)
- Auditor (`growth: V`): every page read-only; actions disabled with Tooltip «التسويق والمشرف العام بس» / "Marketing and super admin only"; reorder handles disabled; matrix checkboxes read-only.
- Other roles: Banners and Notifications hidden from the sidebar.

---

## 16. Frames not read

- Read in full (structure, copy, variants, icons, reactions): all 38 AR frames.
- EN: every frame's copy (compact text dumps; layouts mirror AR). EN reactions not re-read (log: links copied 1:1).
- Not read: the shell internals (Sidebar / Rail / Header, coded in Wave 1), canvas captions, EN instance variants and icons (= AR), column widths of the Templates / Campaigns / Log tables (use the Banners table rhythm: name column wide, ⋯ last).
- `get_design_context` and screenshots not used.

---

## 17. Lead decisions (accepted 2026-12-20)

1. **Copy and layout**: Figma word for word, except where computed values replace drawn ones (dates, positions, counts, cost, SMS counter) and the fixes in §14.9 / 14.11 / 14.17.
2. **Matrix + audit (§14.2).** Seed reminder with Email ON (the dialog's pre-state). The save dialog sentence is built from the diff («شلت الإيميل من «تذكير قبل الموعد»» / «أضفت … لـ«…»»), applies from today 8 Rajab, writes an audit entry (area `growth`, action `notifications.matrix`, before/after per row). Use the DRAWN_CHANGE pattern: the drawn id **AU-20896** + 5 Rajab 3:05 pm only when the change makes the reminder WhatsApp + SMS (the drawn audit text); any other change gets DEMO_NOW + nextId. Report the dialog / audit / matrix mismatch to the user.
3. **Banner form defaults.** `/banners/new` opens empty: placeholders = Figma copy, start = today 8 Rajab, end = start + 14 days, city «الرياض», audience «كل المستخدمين», App · Home ticked. Position on Home = active count + 1 («رابع»). `/banners/[id]/edit` loads the record. Tests fill the Figma values.
4. **Banner keys.** `kind` = form target type (`offer · service · provider · page …`; rename `internal` → `page`, label «صفحة داخلية»); `placements` booleans + stored `placement` label key; `content {ar,en}`; `offerBadge` only on BN-0214; `images` file meta; statuses `draft · scheduled · active · paused · ended`. Pausing keeps `order` (dialog «بدون ما يتغيّر ترتيبه»); paused banners leave the Active reorder list; resume puts them back in their slot. No audit for banner actions (not in §6b), except Export.
5. **Campaigns.** Keep **CP-0088 scheduled** (the Cancel flow needs it). «حملة جديدة» opens a blank wizard (Figma values as placeholders). Reach comes from a small seeded table in `notifications.js` keyed by (city, segment, childrenAge, lastActive): the drawn combo returns 31,480 / 27,940 / 3,540 / 2,215 exactly; other combos scale from it by fixed city/segment/activity factors (integer maths, deterministic). Unticking «استبعد … 7 أيام» adds the skipped 2,215 back. Scheduling creates **CP-0091** (CP-0090 is the draft), status scheduled, audit (area `growth`, action `campaign.schedule`), toast with its date. Cancel → status `cancelled` + audit. The draft CP-0090 resumes in the wizard.
6. **Campaign cost.** Recommend the brief's rule "per message" (**1,680.20**, Figma rows unchanged) and report that real SMS billing is per part (the Arabic text = 2 parts → 1,963.40). If the user wants per part, the SMS row becomes «3,540 × 2 × 0.08 ر.س».
7. **Marketing templates.** Seed **TP-040** «تذكير تطعيم» / "Vaccine reminder" (+ TP-041 next id) as `kind: 'marketing'`, WhatsApp `approved`, category «تسويق · Marketing»; the Templates tab lists event templates first (the 5 drawn) then marketing ones (6 rows; computed wins). Wizard step 2 picks from marketing templates only.
8. **SMS counter.** Count the text **as sent with the sample data** (existing `SmsCounter` + `fillTemplate`). Add the same counter under the English card. EN sample appointment «Sun 11 Rajab, 4:30 pm» (comma, not «·») so English stays GSM-7 (report the copy change in the preview).
9. **Variables per event.** Bookings: {اسم_المريض} {اسم_المزود} {الموعد} {رابط_الحجز} (+ **{اسم_الفرع} / {branch_name}** for the reminder → TP-014 = 5 ✓); order: {اسم_المريض} {رقم_الطلب} {رابط_التتبع} (3 ✓); refund: {اسم_المريض} {المبلغ} {المدة} {رقم_الحجز} (4 ✓). The count in the list derives from the body. New tokens to report.
10. **Reorder Cancel.** Discard changes and go to All (Figma), not just reset; disabled-until-dirty only for Save.
11. **Failed message.** «أرسل بقناة ثانية» opens a small dialog (Send-to-user channel rows: SMS · Email · Nabdi app; WhatsApp disabled «الرقم ما عنده واتساب»; app-only blocked by the rule) → new message MS-7731955 → toast with the channel's name («انرسلت بالنصية / بالإيميل»). «أعد الإرسال» re-sends on the original channel; for error 131026 it goes straight to the SMS fallback (drawn toast). Both actions: `message.resend` = super + marketing + support (support handles patients; report).
12. **Send log order.** Groups by original message time, newest first; a fallback row sits right after its original (matches Figma).
13. **768.** Keep stats and the Filter Bar (Mobile variant) at 768 as earlier waves did, show every row; follow Figma's crumbs, short tabs and round icon actions.
14. **Store.** SCHEMA 7 → 8; `SEED.data.notificationMatrix`; growth.js changes §12; BK-48213 in bookings.js; status labels `banners.draft`, `campaigns.cancelled`.
15. **Namespaces.** Add `banners` (parts `list`, `form`) and `notifications` (parts `tabs`, `detail`, `campaign`), empty files in both locales, so builders never share a JSON file. Shared growth composition copy stays in `portal/growth.json` (lead-owned).

---

## 18. Suggested split (3 parallel builders after the lead's plumbing)

Lead plumbing first (one commit): §17.14 seed + SCHEMA, `src/lib/domain/banners.js` + `notifications.js` skeletons with the pure helpers and tests (`bannerTabs`, `homePosition`, `publishSummary`, `matrixDiff`, `campaignReach`, `campaignCost` usage, `logRows`), roles additions, namespaces/parts, routes.js action fixes, new routes `/notifications/templates/new` + `/notifications/campaigns/[id]` (static ids, fallback, DETAILS).

| Builder | Owns (folders) | Builds |
|---|---|---|
| **A · Banners** | `src/app/[locale]/(app)/banners/**`, `src/components/modules/banners/**`, `messages/*/banners/*.json`, `apply*` banner actions in `src/lib/domain/banners.js` | All / Active (reorder) / Scheduled / Ended, row menu per status, Publish / Pause / Resume / End / Duplicate / Draft, form new + edit + image errors, 768 cards, export |
| **B · Notifications: matrix, templates, send log** | `src/app/[locale]/(app)/notifications/page.jsx` (tabs matrix / templates / log), `notifications/templates/**`, `notifications/messages/**`, `src/components/modules/notifications/{tabs,templates,log}/**`, `messages/*/notifications/{tabs,detail}.json`, matrix/template/message actions in `notifications.js` | Matrix + Save dialog + audit, Templates list + Edit approved gate + editor (new + edit) + Test send, Send log + filters + no results + 768 cards, failed / other message pages + resend / other channel |
| **C · Campaigns** | campaigns tab component `src/components/modules/notifications/campaigns/**`, `notifications/campaigns/**` routes, `messages/*/notifications/campaign.json`, campaign actions + reach table in `notifications.js` | Campaigns tab list + stats, wizard 4 steps (steps 2–3 filled), Schedule dialog + audit + toast, Cancel, campaign view page, draft resume |

Shared exports between them (lead-owned, read-only for builders):
- `portal/compositions/growth/*` (BannerForm, ReorderList, TemplateEditor, CampaignWizard, rules.js) and `records/notification-matrix.jsx`, `ops/channels.js`, `ops/send-to-user.jsx`.
- `notifications.js`: B owns matrix / template / message functions, C owns campaign functions — split the file by sections or into `notifications-campaigns.js` (recommended, so no file is shared).
- The Notifications page shell (`/notifications/page.jsx` tab switch) belongs to B; it imports C's `CampaignsTab` from `src/components/modules/notifications/campaigns/index.js` (C delivers that export first).
- The stat-card row for Matrix/Templates is B's; Campaigns stats are C's.

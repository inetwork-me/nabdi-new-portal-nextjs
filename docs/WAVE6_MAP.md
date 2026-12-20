# Wave 6 Nabdi Supply admin — Figma map

Read-only extraction from file B `CRBmOBCdC0imlvtisr9uCf`, page «Nabdi Supply» `1002:4`, for coding Wave 6. Nothing in Figma or in the source was edited.

How it was read (same method as WAVE5_MAP):
- Read-only `use_figma` dumps of every frame. Each dump gives the text in layer order, the component set and variant of each instance, the Iconsax icon names and the prototype reactions (including after-timeout swaps). EN frames were read as compact text dumps.
- Screenshots checked: Facilities AR `1025:923`, Noof AR `1027:3632`, Disputes empty AR `1034:6430`. `get_design_context` was not used: the dumps plus the WAVE5 shared patterns were enough.
- **Figma wins on screen.** Conflicts are in §14 and gaps in §15. Computed numbers win over drawn ones (brief §6a): the differences are listed in §12.
- **Reading order.** AR frames lay their children out left→right in code order. Every list below gives the **reading order** (AR right→left, EN left→right).
- Money drops ".00" in Figma (`18,450 ر.س`, `SAR 2,400`). Use `formatAmount(h, { decimals: 'auto' })`, so the real decimals show (§12.2).

Sections: 0 Frames · 1 Shared patterns · 2 The 8 sections · 3 Supplier request · 4 Supplier profile · 5 Facility profile · 6 Order SO-20488 · 7 Dispute DR-0142 · 8 768 + states · 9 Dialogs · 10 Toasts · 11 Flows · 12 Seed deltas + money ties · 13 Code map · 14 Conflicts · 15 Gaps · 16 Not read · 17 Lead decisions.

---

## 0. Frames and node ids (78 = 39 AR + 39 EN; all verified on the live page)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Sections `1025:53` | Overview | `1025:55` | `1036:6701` | `/supply` = `/supply/overview` |
| | Facilities | `1025:923` | `1036:7936` | `/supply/facilities` |
| | Suppliers | `1025:1483` | `1036:8857` | `/supply/suppliers` |
| | Orders | `1025:2072` | `1036:9805` | `/supply/orders` |
| Sections 2 `1027:1952` | Disputes & returns | `1027:1954` | `1036:10726` | `/supply/disputes` |
| | Commissions & settlements | `1027:2513` | `1036:11604` | `/supply/commissions` |
| | Unified catalogue | `1027:3049` | `1036:12460` | `/supply/catalogue` |
| | Noof for Supply | `1027:3632` | `1036:13403` | `/supply/noof` |
| Suppliers & facilities `1028:3492` | Supplier request SP-0318 (2 of 3, Approve disabled + tooltip `1029:4760`) | `1028:3494` | `1036:14126` | `/supply/suppliers/requests/SP-0318` |
| | Request ready (3 of 3) | `1028:3954` | `1036:14857` | same, after «تأكّدت منه» |
| | Supplier profile SP-0274 | `1028:4388` | `1036:15569` | `/supply/suppliers/SP-0274` |
| | Facility profile FC-0112 | `1028:4828` | `1036:16263` | `/supply/facilities/FC-0112` |
| Orders & disputes `1030:4754` | Order SO-20488 | `1030:4756` | `1036:17076` | `/supply/orders/SO-20488` |
| | Dispute DR-0142 | `1030:5279` | `1036:17892` | `/supply/disputes/DR-0142` |
| Tablet & states `1034:5596` | Suppliers 768 | `1034:5598` | `1036:18601` | |
| | Supplier request 768 | `1034:6094` | `1036:19282` | |
| | Disputes empty | `1034:6430` | `1036:19783` | `/supply/disputes`, no open disputes |
| | Catalogue no duplicates | `1034:6750` | `1036:20373` | `/supply/catalogue`, after the merge |
| Overlays `1032:5397` | 10 dialogs | `1032:5487`…`1032:6544` | `1036:20954`…`1036:21298` | §9 |
| | 11 toasts | `1032:6700`…`1032:6920` | `1036:21356`…`1036:21527` | §10 |

The signed-in user in every frame is **Reem** «ريم الحربي · مشرفة عامة» «رح» / "Reem Al-Harbi · Super admin" "RH". No role views are drawn. The sidebar Supply badge = **3** in every frame, including the Disputes empty frame, where the computed value would be 2 (§14).

Breadcrumbs (Portal Header):
- Sections: «الرئيسية › نبضي للتوريد › [section]» / "Home › Nabdi Supply › [section]". The EN crumb uses the full name "Commissions & settlements", while the EN side nav says "Commissions".
- Records: «الرئيسية › نبضي للتوريد › المزوّدون › مؤسسة سنا» / "Home › Nabdi Supply › Suppliers › Sana Supplies"; «… › المزوّدون › الخليج للمستلزمات» / "Gulf Supplies"; «… › المنشآت › صيدليات الريحان» / "Al Rayhan Pharmacies"; «… › الطلبات › SO-20488»; «… › النزاعات والمرتجعات › DR-0142».
- 768: two levels only («نبضي للتوريد › المزوّدون», «المزوّدون › مؤسسة سنا»).

---

## 1. Shared patterns on page 1002:4

| Figma part | Spec | Code (existing) |
|---|---|---|
| Section layout 1440 | **Side nav card 248** on the start side + **Section body 848**, gap 24. No tabs. Tabs row = the page actions only (end side) | `portal/section-nav.jsx` (already specced from B 1025:55; side card w248, Badge Secondary Soft counts, active h48 accent) |
| Side nav (reading order) | نظرة عامة `category` · المنشآت `hospital` · المزوّدون `box` **[2]** · الطلبات `receipt-2` · النزاعات والمرتجعات `danger` **[1]** · العمولات والتسويات `percentage-square` · الكتالوج الموحّد `document-text` **[3]** · نوف للتوريد `message-text` / Overview · Facilities · Suppliers · Orders · Disputes & returns · Commissions · Unified catalogue · Noof for Supply | `placeholder/routes.js` supply.sections: keys and icons ✓ |
| 768 section picker | Field «القسم» / "Section" + Select (Filled) with the current section | `section-nav` <1024 ✓ |
| Page actions | Tab end `Button{Outline, sm}` «صدّر» `export` / "Export" (every section except Noof) + Primary where drawn | `routes.js` actions (icons differ, §14.14) |
| Stat Card | 3 per row (4 on Overview), `Trend=Neutral` (Overview sales = **Up**) | `nabdi/stat-card` |
| Table | `Table Row{Header/Row}`, last cell ⋯ `more`; **no Filter Bar, no Show more** on any Supply list | `nabdi/data-table` |
| Detail layout | **Main col 736 (start) + Side 360 (end)**, gap 24; actions on the Tabs row; **no record header card** (the name is in the breadcrumb) | as Wave 5 run/statement pages |
| Timeline «مسار الطلب» | 24 px dots: done `tick-circle`, current `clock`, future empty | `ops/ActivityTimelineCard` |
| Documents card | rows: icon tile + name + meta (RLM + id) + Success Soft «متأكَّد منه» / "Verified" or Outline sm «تأكّدت منه» / "Mark verified" | `flow/DocumentsCard` + `DocumentCheckRow` (supplier `pending` + `verified` already in the comment of document-check.jsx) |
| Role/state tooltip | DS Tooltip drawn open under the disabled «اعتمد المزوّد»: «تأكّد من رخصة المستودع أول» / "Check the warehouse licence first" | `flow/RoleBlocked` / `FlowAction` `disabledReason` |
| Info rows card | label start, value end | `flow/InfoCard` |
| Choice Row | Radio (dispute decision, merge) · Switch (Noof) | `nabdi/choice-row` |
| Dialog 512 / Alert 440 / Toast 360 | as Waves 4–5 (AR toast 360×76, EN 360×68; all `Tone=Success`, `tick-circle`) | `nabdi/responsive-dialog`, `ui/alert-dialog`, `nabdi/notify.js` |
| Empty | Empty{} card with icon, title, description and a Primary button | `ui/empty` |

---

## 2. The 8 sections

### 2.1 Overview — AR `1025:55` · EN `1036:6701`
Actions: «صدّر» only.

Stats (reading order):

| Label AR / EN | Value | Caption AR / EN | Icon | Source |
|---|---|---|---|---|
| مبيعات التوريد (ر.س) / Supply sales (SAR) | 1.86 مليون / 1.86M | زادت 14% عن جمادى الآخرة / Up 14% on Jumada II (**Trend Up**) | `wallet-money` | aggregates `overview.sales` |
| طلبات هالأسبوع / Orders this week | 412 | 38 منها في الشحن / 38 being shipped | `receipt-2` | aggregates |
| منشآت تشتري / Buying facilities | 218 | نشطة آخر 30 يوم / Active in the last 30 days | `hospital` | aggregates |
| مزوّدون معتمدون / Approved suppliers | 46 | وطلبين جديدة / **2 new requests** | `box` | aggregates + **computed** «2» (stage new) |

Row (reading order): **Needs attention** card, then **This week** card (equal height).

«يحتاج انتباهك» / "Needs your attention" (icon tile + title + meta + Outline sm action, separators):

| Icon | Title AR / EN | Meta AR / EN | Action → |
|---|---|---|---|
| `box` | مؤسسة سنا للمستلزمات الطبية تنتظر الاعتماد / Sana Medical Supplies is waiting for approval | ‏SP-0318 · مستندين من 3 متأكَّدة / SP-0318 · 2 of 3 documents verified | «افتح الطلب» / "Open request" → request |
| `danger` | نزاع على قفازات وصلت تالفة / Dispute over gloves that arrived damaged | ‏DR-0142 · مستشفى رواء · باقي يومين / DR-0142 · Rawa Hospital · 2 days left | «افتح النزاع» / "Open dispute" → DR-0142 |
| `document-text` | 3 منتجات مكررة في الكتالوج / 3 duplicate products in the catalogue | قفازات نيتريل مقاس M من 3 مزوّدين / Nitrile gloves size M from 3 suppliers | «راجعها» / "Review" → catalogue |

«هالأسبوع» / "This week" info rows:

| Label AR / EN | Value AR / EN |
|---|---|
| المبيعات / Sales | 486,300 ر.س / SAR 486,300 |
| عمولة نبضي · ‪4%‬ / Nabdi commission · 4% | 19,452 ر.س |
| متوسط الطلب / Average order | 1,180 ر.س |
| وقت التوصيل / Delivery time | يومين بالمتوسط / 2 days on average |
| نزاعات مفتوحة / Open disputes | 1 (computed) |

Table «آخر الطلبات» (columns, reading order: آخر الطلبات · المزوّد · الوضع · المبلغ / Latest orders · Supplier · Status · Amount):

| Order cell (name + meta) | Supplier | Badge | Amount | → |
|---|---|---|---|---|
| صيدليات الريحان الطبية · ‏SO-20488 · 24 صنف / Al Rayhan Pharmacies · SO-20488 · 24 items | الخليج للمستلزمات / Gulf Supplies | Info في الشحن / Shipped | 18,450 | SO-20488 |
| مستشفى طيبة التخصصي · ‏SO-20481 · 41 صنف | النخبة للتجهيزات / Al Nukhba Equipment | Success وصل / Delivered | 42,300 | — |
| مستشفى رواء التخصصي · ‏SO-20470 · 9 أصناف | النخبة للتجهيزات | Warning فيه نزاع / Disputed | 12,760 | **DR-0142** (the prototype opens the dispute) |

### 2.2 Facilities — AR `1025:923` · EN `1036:7936`
Stats (reading order): منشآت مسجّلة / Registered facilities **264** «218 نشطة» / "218 active" `hospital` · مشتريات هالشهر / Purchases this month **1.86 مليون ر.س / SAR 1.86M** «من 1 رجب» / "Since 1 Rajab" `wallet-money` · أكبر منشأة / Top facility **الريحان / Al Rayhan** «186 طلب هالشهر» / "186 orders this month" `ticket-discount`.

Table (reading order: المنشأة · النوع · طلبات هالشهر · الوضع · المشتريات / Facility · Type · Orders this month · Status · Purchases):

| Facility · meta AR / EN | Type AR / EN | Orders | Badge | Purchases |
|---|---|---|---|---|
| صيدليات الريحان الطبية · ‏FC-0112 · 14 فرع · الرياض / Al Rayhan Pharmacies · FC-0112 · 14 branches · Riyadh | صيدلية / Pharmacy | 186 | Success نشطة / Active | 214,600 → FC-0112 |
| مستشفى طيبة التخصصي · ‏FC-0087 · 3 فروع · الرياض ومكة / Taiba Specialist Hospital · FC-0087 · 3 branches | مستشفى / Hospital | 64 | Success نشطة | 188,940 |
| مجمع عيادات الأندلس · ‏FC-0131 · فرع واحد · جدة / Al-Andalus Clinics · FC-0131 · 1 branch · Jeddah | مجمع عيادات / Clinics complex | 22 | Success نشطة | 31,480 |
| مستشفى رواء التخصصي · ‏FC-0094 · فرعين · الدمام / Rawa Specialist Hospital · FC-0094 · 2 branches | مستشفى | 41 | **Warning** عليها نزاع / In dispute | 96,210 |
| مختبرات دقة الطبية · ‏FC-0158 · 5 فروع · الرياض / Diqqa Medical Labs · FC-0158 · 5 branches · Riyadh | مختبر / Lab | 0 | **Secondary** ما طلبت هالشهر / No orders this month | 0 |

Seed rows match ✓. Note the AR branch count: «14 فرع» (Figma) against WAVE1_MAP's «14 فروع».

### 2.3 Suppliers — AR `1025:1483` · EN `1036:8857`
Actions: «صدّر» + Primary «ادعُ مزوّد» / "Invite supplier" `send-2` → dialog 9.10.

Stats (reading order): مزوّدون معتمدون / Approved suppliers **46** «في 9 مدن» / "In 9 cities" `box` · طلبات انضمام / Join requests **2** «وحدة تنتظر مستند» / "1 waiting for a document" `timer-1` (both numbers computed) · متوسط تقييم المزوّد / Average supplier score **4.6** «من 5 · آخر 90 يوم» / "Out of 5 · last 90 days" `chart`.

Table (reading order: المزوّد · المستندات · المدينة · الوضع · مبيعات هالشهر / Supplier · Documents · City · Status · Sales this month):

| Supplier · meta AR / EN | Docs | City | Badge AR / EN | Sales | → |
|---|---|---|---|---|---|
| مؤسسة سنا للمستلزمات الطبية · ‏SP-0318 · طلب 6 رجب / Sana Medical Supplies · SP-0318 · applied 6 Rajab | 2 من 3 / 2 of 3 | الرياض | **Info** طلب جديد / New request | — | request |
| شركة المدار الطبية · ‏SP-0315 · طلب 2 رجب / Al Madar Medical Co. · applied 2 Rajab | 2 من 3 | جدة | **Warning** مستند ناقص / Missing document | — | — |
| الخليج للمستلزمات الطبية · ‏SP-0274 · تقييم 4.8 / Gulf Medical Supplies · SP-0274 · score 4.8 | 3 من 3 | الرياض | **Success** معتمد / Approved | 142,600 | profile |
| النخبة للتجهيزات الطبية · ‏SP-0251 · تقييم 4.5 / Al Nukhba Equipment · score 4.5 | 3 من 3 | الدمام | Success معتمد | 98,320 | — |
| وقاية للمستهلكات الطبية · ‏SP-0233 · من 20 جمادى الآخرة / Wiqaya Consumables · since 20 Jumada II | 2 من 3 | مكة | **Destructive** موقوف / Suspended | 0 | — |

Info Alert under the table: «نعتمد المزوّد بعد ما نتأكّد من 3 مستندات: السجل التجاري، شهادة الضريبة، ورخصة المستودع.» / "We approve a supplier after checking 3 documents: CR, VAT certificate and warehouse licence."

### 2.4 Orders — AR `1025:2072` · EN `1036:9805`
Stats (reading order): طلبات هالأسبوع / Orders this week **412** «486,300 ر.س» / "SAR 486,300" `receipt-2` · بانتظار قبول المزوّد / Waiting for supplier **17** «أقدمها من أمس» / "Oldest since yesterday" `timer-1` (computed: 17 waitingSupplier ✓, the oldest is 7 Rajab) · في الشحن / Shipped **38** «مع OTO» / "With OTO" `truck-fast`.

Table (reading order: الطلب · المزوّد · التاريخ · الوضع · المبلغ / Order · Supplier · Date · Status · Amount):

| Order | Supplier | Date AR / EN | Badge | Amount |
|---|---|---|---|---|
| صيدليات الريحان الطبية · ‏SO-20488 · 24 صنف | الخليج للمستلزمات | 7 رجب · 11:20 ص / 7 Rajab · 11:20 am | Info في الشحن | 18,450 → order |
| مستشفى طيبة التخصصي · ‏SO-20481 · 41 صنف | النخبة للتجهيزات | 5 رجب · 9:40 ص | Success وصل | 42,300 |
| مجمع عيادات الأندلس · ‏SO-20476 · 6 أصناف | الخليج للمستلزمات | 8 رجب · 8:15 ص | **Warning** بانتظار المزوّد / Waiting for supplier | 6,980 |
| مستشفى رواء التخصصي · ‏SO-20470 · 9 أصناف | النخبة للتجهيزات | 3 رجب · 1:05 م | Warning فيه نزاع / Disputed | 12,760 → **DR-0142** |
| مختبرات دقة الطبية · ‏SO-20462 · 4 أصناف | الخليج للمستلزمات | 29 جمادى الآخرة | **Secondary** مقفل / Closed | 3,240 |

Only these 5 rows are drawn, with no Show more. The seed has 21 orders (§15).

### 2.5 Disputes & returns — AR `1027:1954` · EN `1036:10726`
Stats (reading order): نزاعات مفتوحة / Open disputes **1** «باقي على مهلتها يومين» / "2 days left on its deadline" `danger` (computed) · مرتجعات هالشهر / Returns this month **7** «5 منها انقفلت» / "5 closed" `refresh` · متوسط الحل / Average resolution **3 أيام / 3 days** «آخر 90 يوم» / "Last 90 days" `timer-1`.

Table (reading order: البلاغ · المزوّد · النوع · الوضع · المبلغ / Case · Supplier · Type · Status · Amount):

| Case (facility + meta) AR / EN | Supplier | Type | Badge AR / EN | Amount |
|---|---|---|---|---|
| مستشفى رواء · ‏DR-0142 · قفازات تالفة / Rawa Hospital · DR-0142 · damaged gloves | النخبة للتجهيزات | نزاع / Dispute | **Warning** مفتوح / Open | 2,400 → DR-0142 |
| صيدليات الريحان · ‏RT-0388 · كمية زيادة / Al Rayhan Pharmacies · RT-0388 · extra quantity | الخليج للمستلزمات | مرتجع / Return | **Info** المزوّد يستلمها / Supplier collecting | 640 |
| عيادات الأندلس · ‏RT-0381 · مقاس غلط / Al-Andalus Clinics · RT-0381 · wrong size | الخليج للمستلزمات | مرتجع | **Success** انقفل · استرداد / Closed · refunded | 380 |
| مستشفى طيبة · ‏DR-0137 · تأخير 4 أيام / Taiba Hospital · DR-0137 · 4 days late | النخبة للتجهيزات | نزاع | Success انقفل · خصم / Closed · discount | 1,200 |

### 2.6 Commissions & settlements — AR `1027:2513` · EN `1036:11604`
Actions: «صدّر» + Primary «غيّر العمولة» / "Change commission" `percentage-square` → dialog 9.6.

Stats (reading order):
- عمولة نبضي / Nabdi commission **‪4%‬** «من 1 محرم 1448» / "Since 1 Muharram 1448" `percentage-square` (store rule, §12.4)
- عمولة هالشهر / Commission this month **74,400 ر.س** «من 1.86 مليون ر.س» / "From SAR 1.86M sales" `wallet-money`
- تسوية الأسبوع / This week's settlement **466,848 ر.س** «لـ 31 مزوّد · الأحد 11 رجب» / "31 suppliers · Sun 11 Rajab" `calendar-tick`

Table «Settlement table» (reading order: المزوّد · المبيعات · العمولة ‪4%‬ · الوضع · الصافي / Supplier · Sales · Commission 4% · Status · Net):

| Supplier · meta AR / EN | Sales | Commission | Badge AR / EN | Net |
|---|---|---|---|---|
| الخليج للمستلزمات · ‏SP-0274 · 52 طلب / Gulf Supplies · SP-0274 · 52 orders | 142,600 | 5,704 | **Info** جاهزة / Ready | 136,896 |
| النخبة للتجهيزات · ‏SP-0251 · نزاع مفتوح / Al Nukhba Equipment · SP-0251 · open dispute | 98,320 | 3,933 | **Warning** جزء معلّق / Part on hold | 91,987 |
| الصحة الأولى · ‏SP-0262 · 23 طلب / Al Seha Al Oula · SP-0262 · 23 orders | 61,450 | 2,458 | Info جاهزة | 58,992 |

Info Alert: «العمولة تنخصم من مبلغ المزوّد قبل التحويل، والتسوية كل أحد مع تسويات المالية.» / "The commission comes off the supplier amount before transfer; settlement runs every Sunday with Finance."

### 2.7 Unified catalogue — AR `1027:3049` · EN `1036:12460`
Actions: «صدّر» + Primary «أضف منتج للكتالوج» / "Add catalogue item" (icon **`box`**; not wired in the prototype).

Stats (reading order): منتجات الكتالوج / Catalogue items **3,412** «في 18 فئة» / "In 18 categories" `document-text` · مكررة تحتاج دمج / Duplicates to merge **3** «من مزوّدين مختلفين» / "From different suppliers" `warning-2` · منتجات بانتظار المراجعة / Items to review **12** «أضافها المزوّدون هالأسبوع» / "Added by suppliers this week" `timer-1` (3 and 12 computed).

Warning Alert (`danger`): «لقينا 3 منتجات شكلها نفس المنتج. ادمجها عشان المنشآت تقارن الأسعار في مكان واحد.» / "We found 3 items that look like the same product. Merge them so facilities compare prices in one place."

Table (reading order: المنتج · المزوّد · الفئة · الوضع · السعر / Product · Supplier · Category · Status · Price):

| Product · meta AR / EN | Supplier | Category AR / EN | Badge | Price | → |
|---|---|---|---|---|---|
| قفازات نيتريل M · ‏CT-1180 · الأساسي / Nitrile gloves M · CT-1180 · main | الخليج للمستلزمات | مستهلكات / Consumables | **Warning** مكرر / Duplicate | 42 | Merge dialog |
| قفاز نيتريل وسط · ‏CT-2207 · نفس الباركود / Nitrile glove medium · same barcode | النخبة للتجهيزات | مستهلكات | Warning مكرر | 39 | Merge |
| قفازات فحص M · ‏CT-2251 · نفس الباركود / Exam gloves M | مؤسسة سنا / Sana Supplies | مستهلكات | Warning مكرر | 44 | Merge |
| محقنة 5 مل · ‏CT-0914 · 6 مزوّدين / 5 ml syringe · 6 suppliers | 6 مزوّدين / 6 suppliers | مستهلكات | **Success** موحّد / Unified | من 28 ر.س / From SAR 28 | — |
| جهاز ضغط رقمي · ‏CT-0420 · 4 مزوّدين / Digital BP monitor | 4 مزوّدين | أجهزة / Devices | Success موحّد | من 165 ر.س | — |

The 12 «pendingReview» items are not listed in the table (§15).

### 2.8 Noof for Supply — AR `1027:3632` · EN `1036:13403`
Actions: Primary «احفظ» / "Save" with **no icon** → toast 10.9. No Export.

Row (reading order): **Stock assistant** card, then **Noof limits** card (equal height).

«مساعد المخزون» / "Stock assistant": 4 Choice Rows (Switch), separated:

| # | Title AR / EN | Description AR / EN | Switch |
|---|---|---|---|
| 1 | نوف تقترح طلب إعادة التعبئة / Noof suggests refill orders | لما يقرب مخزون المنشأة يخلص، تجهّز طلب وتنتظر موافقتهم / When a facility runs low, Noof drafts an order and waits for their OK | On |
| 2 | نوف تنبّه على قرب الانتهاء / Noof warns about expiry | قبل 90 يوم من انتهاء أي تشغيلة / 90 days before any batch expires | On |
| 3 | نوف تقارن الأسعار بين المزوّدين / Noof compares supplier prices | تعرض أرخص 3 عروض لنفس المنتج من الكتالوج الموحّد / Shows the 3 cheapest offers for the same catalogue item | On |
| 4 | نوف ترسل الطلب بدون موافقة / Noof sends orders without approval | مقفلة لكل المنشآت. الطلب لازم يوافق عليه شخص من المنشأة / Off for every facility. A person at the facility must approve each order | **Off, locked** (drawn `State=Default`, §14.11) |

«حدود نوف» / "Noof limits":
- أعلى مبلغ لطلب تقترحه نوف / Highest order Noof can suggest: Input (Filled) «5,000 ر.س» / "SAR 5,000" (currency input). Help text: «فوقه تطلب نوف من المنشأة تراجعه بنفسها» / "Above this Noof asks the facility to review it themselves".
- كم مرة تراجع نوف المخزون / How often Noof checks stock: Select «كل يوم الساعة 6 الصبح» / "Daily at 6 am".
- اللغة اللي تكلّم فيها نوف المنشآت / Language Noof uses with facilities: Select «حسب لغة المستخدم» / "The user's language".

Info Alert (full width under the row): «نوف ما تشتري شي لحالها: كل طلب يمرّ على موافقة المنشأة، وكل اقتراح ينحفظ في سجل التدقيق.» / "Noof never buys on its own: every order needs the facility's OK, and every suggestion is saved in the audit log."

---

## 3. Supplier request SP-0318 — `/supply/suppliers/requests/SP-0318`

### 3.1 Documents 2 of 3 (AR `1028:3494` · EN `1036:14126`)
Actions (reading order AR; EN "Return for changes · Reject · Approve supplier"):
- Primary «اعتمد المزوّد» / "Approve supplier" `tick-circle`, **Disabled**. Tooltip drawn open: «تأكّد من رخصة المستودع أول» / "Check the warehouse licence first".
- Outline «رجّعه للتعديل» / "Return for changes" `refresh` → dialog 9.2.
- **Destructive sm** «ارفض» / "Reject" `close-circle` → alert 9.3.

Main col (736):
1. Card «المستندات» / "Documents":

| Icon | Name AR / EN | Meta AR / EN | State |
|---|---|---|---|
| `document-text` | السجل التجاري / Commercial registration | ‏CR 1010847712 · ساري لين 14 شوال 1449 / CR 1010847712 · valid until 14 Shawwal 1449 | Success Soft «متأكَّد منه» / "Verified" |
| `receipt-2` | شهادة ضريبة القيمة المضافة / VAT certificate | ‏VAT 310984456700003 · مطابقة لاسم المنشأة / … · matches the business name | Success «متأكَّد منه» |
| `box` | رخصة المستودع / Warehouse licence | ‏WL-RYD-22814 · المستودع في السلي، الرياض / WL-RYD-22814 · warehouse in Al Sulay, Riyadh | Outline sm «تأكّدت منه» / "Mark verified" → toast 10.11 → ready frame |

2. Warning Alert: «باقي رخصة المستودع. افتح الملف وتأكّد إن العنوان يطابق السجل قبل الاعتماد.» / "The warehouse licence is left. Open the file and check the address matches the CR before approving."
3. Card «بيانات المزوّد» / "Supplier details": الاسم / Name «مؤسسة سنا للمستلزمات الطبية» · المسؤول / Contact «فهد العتيبي · المدير» / "Fahad Al-Otaibi · Manager" · الجوال / Mobile «‪+966 55 214 8830‬» · المدينة / City الرياض · الفئات / Categories «مستهلكات · تعقيم» / "Consumables · Sterilisation" · آيبان التسوية / Settlement IBAN «‪SA03 8000 0000 6080 1016 7519‬».

Side (360): «مسار الطلب» / "Request path" timeline:

| Step AR / EN | Meta AR / EN | State |
|---|---|---|
| رفع الطلب / Request sent | 6 رجب · فهد العتيبي | done |
| تأكّدنا من السجل والضريبة / CR and VAT checked | 7 رجب · سارة العنزي / 7 Rajab · Sara Al-Anazi | done |
| رخصة المستودع / Warehouse licence | بانتظار التأكّد / Waiting for a check | current (`clock`) |
| الاعتماد / Approval | يقدر عليه مشرف التوريد / Supply admin can approve | future |

### 3.2 Ready, 3 of 3 (AR `1028:3954` · EN `1036:14857`)
Same layout. The differences:
- «اعتمد المزوّد» is enabled → alert 9.1.
- The warehouse row shows the Success badge «متأكَّد منه».
- Success Alert `tick-circle`: «المستندات الثلاثة تمام. تقدر تعتمد المزوّد الحين.» / "All 3 documents check out. You can approve the supplier now."
- Timeline step 3 is done «8 رجب · سارة العنزي» / "8 Rajab · Sara Al-Anazi"; step 4 is current.

**What "SP-0318 2 of 3 documents" requires:** three document records with their own state, not a count:
- CR verified, VAT verified, warehouse licence **uploaded but pending** a check. It is not missing: the row's action is «تأكّدت منه», not «اطلبه».
- Approve is enabled only when all 3 are `verified`. Its disabled reason names the first unverified document.
- «تأكّدت منه» sets the warehouse licence to verified, stamps the timeline with today + the acting admin, shows toast 10.11 and lands on the ready state.
- Return / Reject stay available at 2 of 3.
- The «2 من 3» list cell, the meta «مستندين من 3 متأكَّدة» on Overview and «المستندات · 2 من 3» at 768 are all computed from the 3 records.

---

## 4. Supplier profile SP-0274 — AR `1028:4388` · EN `1036:15569`
Actions (reading order AR): Outline «راسل المزوّد» / "Message supplier" `sms` (not wired) · **Destructive sm** «أوقف المزوّد» / "Suspend supplier" `lock` → dialog 9.4.

Main col:
- Stats (reading order): مبيعات هالشهر / Sales this month **142,600 ر.س** «52 طلب» / "52 orders" `wallet-money` · تقييم المزوّد / Supplier score **4.8** «من 5 · آخر 90 يوم» `chart` · التوصيل في وقته / On-time delivery **‪96%‬** «50 من 52 طلب» / "50 of 52 orders" `truck-fast`.
- Card «كيف نحسب التقييم» / "How the score is worked out", 5 score rows (name, «وزنها ‪30%‬» / "Weight 30%", value):

| Criterion AR / EN | Weight | Value |
|---|---|---|
| الالتزام بالتوصيل / Delivery on time | 30% | 4.9 |
| جودة المنتج / Product quality | 25% | 4.8 |
| دقة الطلب / Order accuracy | 20% | 4.7 |
| السعر مقارنة بالسوق / Price vs market | 15% | 4.6 |
| سرعة الرد / Response time | 10% | 4.9 |

Weighted: 1.47 + 1.20 + 0.94 + 0.69 + 0.49 = **4.79 → 4.8** ✓.

Side «بيانات المزوّد»: الرقم / ID ‪SP-0274‬ · معتمد من / Approved since «12 صفر 1447» · المدينة الرياض · السجل التجاري «‪1010552398‬» · رخصة المستودع «سارية لين 3 رمضان 1448» / "Valid until 3 Ramadan 1448" · العمولة / Commission «‪4%‬ من كل طلب» / "4% of each order".

---

## 5. Facility profile FC-0112 — AR `1028:4828` · EN `1036:16263`
Actions (reading order AR): Outline «راسل المنشأة» / "Message facility" `sms` (not wired) · **Destructive sm** «أوقف الشراء» / "Block buying" `lock` → alert 9.5.

Main col:
- Stats (reading order): مشتريات هالشهر / Purchases this month **214,600 ر.س** «186 طلب» `wallet-money` · مزوّدين تتعامل معهم / Suppliers used **9** «أكثرها الخليج للمستلزمات» / "Mostly Gulf Supplies" `box` · اقتراحات نوف المقبولة / Noof suggestions accepted **‪72%‬** «41 من 57 اقتراح» / "41 of 57 suggestions" `message-text` (41/57 = 71.9 → 72 ✓).
- Table (reading order: الطلب · الفرع · الوضع · المبلغ / Order · Branch · Status · Amount):

| Order (summary + meta) AR / EN | Branch AR / EN | Badge | Amount |
|---|---|---|---|
| قفازات ومحاقن وشاش · ‏SO-20488 · ‏7 رجب / Gloves, syringes, gauze · SO-20488 · 7 Rajab | فرع العليا / Olaya branch | Info في الشحن | 18,450 → order |
| أجهزة قياس سكر · ‏SO-20455 · ‏4 رجب / Glucose meters | فرع النرجس / Narjis branch | Success وصل | 9,860 |
| كمامات طبية · ‏SO-20431 · ‏1 رجب / Medical masks | فرع الملقا / Malqa branch | **Warning** فيه مرتجع / Has a return | 3,200 |

Side «بيانات المنشأة» / "Facility details": الرقم ‪FC-0112‬ · النوع «صيدلية · 14 فرع» / "Pharmacy · 14 branches" · المسؤول «نورة الشهري · المشتريات» / "Noura Al-Shehri · Purchasing" · السجل التجاري «‪1010733205‬» · طريقة الدفع / Payment «تحويل خلال 30 يوم» / "Bank transfer, net 30" · حد الشراء الشهري / Monthly limit «300,000 ر.س».

---

## 6. Order SO-20488 — AR `1030:4756` · EN `1036:17076`
Actions (reading order AR): Outline «راسل المزوّد» / "Message supplier" `sms` · Outline **sm** «حمّل الفاتورة» / "Download invoice" `document-download`. Neither is wired; there is no Primary.

Main col:
- Card «الأصناف · 24» / "Items · 24". Table (reading order: الصنف · الكمية · المبلغ / Item · Qty · Amount):

| Item + batch meta AR / EN | Qty AR / EN | Amount |
|---|---|---|
| قفازات نيتريل M · ‏تشغيلة GL-2611 · تنتهي 1449 / Batch GL-2611 · expires 1449 | 40 علبة / 40 boxes | 1,680 |
| محقنة 5 مل · ‏تشغيلة SY-0482 · تنتهي 1450 | 120 علبة | 3,360 |
| شاش معقّم 10×10 · ‏تشغيلة GZ-1907 · تنتهي 1449 | 200 علبة | 4,800 |
| جهاز ضغط رقمي · ‏تشغيلة BP-0315 · ضمان سنتين / 2-year warranty | 20 جهاز / 20 units | 3,300 |

  Footer link «فيه 20 صنف ثاني · شوفها كلها» / "20 more items · see all" (not wired).
- Card «المبالغ» / "Amounts":

| Label AR / EN | Drawn | Computed (§12.2) |
|---|---|---|
| قيمة الأصناف / Items | 16,043 | 16,043.48 |
| ضريبة القيمة المضافة ‪15%‬ / VAT 15% | 2,407 | 2,406.52 |
| الإجمالي على المنشأة / Facility total | 18,450 | 18,450.00 |
| عمولة نبضي ‪4%‬ من قيمة الأصناف / Nabdi commission 4% of items | 642 | 641.74 |
| صافي المزوّد / Supplier net | 17,808 | 17,808.26 |

Side:
- «مسار الطلب» / "Order path", 7 steps:

| Step AR / EN | Meta AR / EN | State |
|---|---|---|
| انطلب / Ordered | 7 رجب · 11:20 ص · نورة الشهري | done |
| وافقت المنشأة / Facility approved | 7 رجب · 11:32 ص | done |
| قبله المزوّد / Supplier accepted | 7 رجب · 1:05 م | done |
| يتجهّز / Preparing | 8 رجب · 9:00 ص | done |
| في الشحن / Shipped | مع OTO · يوصل 9 رجب / With OTO · arrives 9 Rajab | current |
| وصل / Delivered | تأكيد الاستلام من الفرع / Branch confirms receipt | future |
| انقفل / Closed | بعد 3 أيام من الاستلام / 3 days after delivery | future |

- «الأطراف» / "Parties": المنشأة «صيدليات الريحان» · الفرع «فرع العليا» · المزوّد «الخليج للمستلزمات» · اقترحته نوف / Suggested by Noof «إيه · وافقت عليه نورة» / "Yes · approved by Noura".

---

## 7. Dispute DR-0142 — AR `1030:5279` · EN `1036:17892`
Actions (reading order AR): Primary «احسم النزاع» / "Resolve dispute" `tick-circle` → alert 9.9 · Outline «اطلب صور زيادة» / "Ask for more photos" `message-text` (not wired).

Main col:
1. Warning Alert: «باقي يومين على مهلة الحسم. لو ما انحسم، يرجع المبلغ المعلّق للمنشأة تلقائي.» / "2 days left to resolve. If not resolved, the held amount goes back to the facility automatically."
2. Card «وش صار» / "What happened": three statements (icon, party line, text):
   - `hospital` «مستشفى رواء · المنشأة» / "Rawa Hospital · facility": «وصلت 10 علب قفازات من 30 ممزّقة والتغليف مبلول. أرفقنا 6 صور وتقرير الاستلام.» / "10 of 30 glove boxes arrived torn and the packing was wet. We attached 6 photos and the receiving report."
   - `box` «النخبة للتجهيزات · المزوّد» / "Al Nukhba Equipment · supplier": «الطلب طلع من المستودع سليم، والضرر صار أثناء الشحن. نقدر نبدّل العلب العشر.» / "The order left the warehouse intact; the damage happened in transit. We can replace the 10 boxes."
   - `truck-fast` «OTO · شركة الشحن» / "OTO · carrier": «التسليم كان 3 رجب 1:05 م، والسائق سجّل إن الكرتون مبلول.» / "Delivered 3 Rajab 1:05 pm; the driver noted the carton was wet."
3. Card «قرارك» / "Your decision": Radio Choice Rows (the first is selected):
   - «المزوّد يبدّل العلب العشر» / "Supplier replaces the 10 boxes". Sub-line: «يوصل البديل خلال يومين، والمبلغ يتحرّر بعد الاستلام» / "Replacement within 2 days; money released on receipt".
   - «استرداد للمنشأة بـ 2,400 ر.س» / "Refund SAR 2,400 to the facility". Sub-line: «ينخصم من تسوية المزوّد الجاية» / "Taken from the supplier's next settlement".
   - «نرفض النزاع» / "Reject the dispute". Sub-line: «المبلغ يتحرّر للمزوّد كامل» / "The supplier gets the full amount".

Side:
- «تفاصيل البلاغ» / "Case details": الطلب ‪SO-20470‬ · **المبلغ المعلّق / Held amount 2,400 ر.س** · فتحه / Opened by «عبدالله القحطاني · المستودع» / "Abdullah Al-Qahtani · store" · انفتح / Opened «5 رجب · 9:10 ص» · **المهلة / Deadline 10 رجب**.
- «المرفقات · 7» / "Attachments · 7": «صور الاستلام · 6» / "Receiving photos · 6" «صوّرها الفرع 3 رجب» / "Taken by the branch, 3 Rajab" + Outline sm «افتح» / "Open" · «تقرير الاستلام» / "Receiving report" «ملف PDF بحجم 240 ك.ب» / "PDF file · 240 KB" + «افتح». Not wired.

**Deadline rule:** opened 5 Rajab + 5 days = 10 Rajab. On DEMO_TODAY (8 Rajab) that leaves «باقي يومين» ✓. When it lapses, the held 2,400 goes back to the facility. This never happens under the fixed clock, but code it (§15).

---

## 8. 768 and states

### 8.1 Suppliers 768 — AR `1034:5598` · EN `1036:18601`
- Rail instead of the Sidebar. Page top: Round Default `send-2` (Invite, not wired), then Field «القسم» + Select «المزوّدون».
- Cards (one column, each card: name, meta «‏SP-0318 · الرياض», Badge, icon tile `box`, 2 icon lines):
  - SP-0318: `document-text` «مستندين من 3 متأكَّدة» / "2 of 3 documents verified"; `calendar-2` «رفع الطلب 6 رجب» / "Applied 6 Rajab". The card → request 768.
  - SP-0315: `warning-2` «رخصة المستودع ناقصة» / "**Warehouse licence missing**"; «رفع الطلب 2 رجب».
  - SP-0274: `wallet-money` «مبيعات هالشهر 142,600 ر.س»; `chart` «تقييم 4.8 من 5» / "Score 4.8 of 5".
  - SP-0233: `lock` «موقوف من 20 جمادى الآخرة · السجل منتهي» / "Suspended since 20 Jumada II · **CR expired**". EN name here is "Wiqaya **Medical** Consumables".
- **SP-0251 is not drawn at 768**, and there are no stats or alert at 768.

### 8.2 Supplier request 768 — AR `1034:6094` · EN `1036:19282`
- Page top: Round Outline `more` + Round Default `tick-circle` **Disabled** (Approve).
- Documents card titled «المستندات · 2 من 3» / "Documents · 2 of 3". Shorter metas: «‏CR 1010847712», «‏VAT 310984456700003», «‏WL-RYD-22814 · السلي». The VAT name is shortened to «شهادة الضريبة» / "VAT certificate".
- Warning Alert: «باقي رخصة المستودع. تأكّد إن العنوان يطابق السجل قبل الاعتماد.» / "The warehouse licence is left. Check the address matches the CR before approving."
- Details card with 4 rows (Contact «فهد العتيبي», Mobile, City, Categories): no Name and no IBAN.
- No timeline. The EN metas keep an RLM before "CR" / "VAT"; drop it in EN.

### 8.3 Disputes empty — AR `1034:6430` · EN `1036:19783`
- A full-width Empty card **with no side nav and no stats**.
- Icon `tick-circle`. Title «ما فيه نزاعات مفتوحة» / "No open disputes". Text: «كل البلاغات انحسمت. أي نزاع جديد يوصلك هنا ويوصلك إشعار.» / "Every case is settled. New disputes land here with a notification."
- Primary «افتح الطلبات» / "Open orders" → Orders.

### 8.4 Catalogue no duplicates — AR `1034:6750` · EN `1036:20373`
- A full-width Empty card with no side nav. Icon `document-text`. Title «ما فيه منتجات مكررة» / "No duplicate items".
- Text: «نوف تراجع الكتالوج كل ليلة وتنبّهك لو لقت نفس الباركود عند أكثر من مزوّد.» / "Noof checks the catalogue every night and tells you if a barcode shows up under more than one supplier."
- Primary «افتح الكتالوج» / "Open catalogue" → Catalogue. The merge toast lands here.

---

## 9. Dialogs (section `1032:5397`; AR id / EN id)

Every Dialog 512 has a Close `nabdi-x`. Footers have Outline (secondary) + Primary/Destructive; the Primary is rightmost in AR and last in EN.

### 9.1 Approve supplier — AlertDialog 440 · AR `1032:5487` · EN `1036:20954`
| Part | AR | EN |
|---|---|---|
| Title | تعتمد مؤسسة سنا للمستلزمات الطبية؟ | Approve Sana Medical Supplies? |
| Description | بتقدر تعرض منتجاتها للمنشآت من اليوم، وعمولة نبضي عليها ‪4%‬. ينحفظ الاعتماد في سجل التدقيق. | They can list products for facilities from today, with a 4% Nabdi commission. The approval is saved in the audit log. |
| Buttons | لا، ارجع · **اعتمده** | Go back · **Approve** |
→ toast 10.1. The 4% is the current rule.

### 9.2 Return for changes — Dialog 512 · AR `1032:5827` · EN `1036:20978`
| Part | AR | EN |
|---|---|---|
| Title / description | رجّع الطلب للتعديل · نرسل للمزوّد وش ينقصه بالرسائل النصية والإيميل. | Return for changes · We tell the supplier what is missing by SMS and email. |
| Select (Filled) · وش الناقص / What is missing | رخصة المستودع | Warehouse licence |
| Textarea · ملاحظتك للمزوّد / Your note to the supplier | العنوان في الرخصة ما يطابق السجل التجاري. ارفعوا رخصة محدّثة. | The licence address does not match the CR. Please upload an updated licence. |
| Buttons | إلغاء · **رجّعه** | Cancel · **Return it** |
→ toast 10.2.

### 9.3 Reject supplier — AlertDialog 440 (Destructive) · AR `1032:5950` · EN `1036:21020`
| Title | ترفض طلب مؤسسة سنا؟ | Reject Sana Medical Supplies? |
|---|---|---|
| Description | ما يقدرون يقدّمون مرة ثانية قبل 90 يوم. نبلغهم بالسبب، وينحفظ الرفض في سجل التدقيق. | They cannot apply again for 90 days. We tell them why, and the rejection is saved in the audit log. |
| Buttons | إلغاء · **ارفض** (Destructive) | Cancel · **Reject** |
→ toast 10.3. There is no reason field, although the copy says «نبلغهم بالسبب» (§14.8).

### 9.4 Suspend supplier — Dialog 512 (Destructive) · AR `1032:6031` · EN `1036:21048`
| Title / description | توقف الخليج للمستلزمات؟ · منتجاتهم تختفي من الكتالوج، والطلبات المفتوحة تكمل لين توصل. | Suspend Gulf Supplies? · Their products leave the catalogue; open orders still get delivered. |
|---|---|---|
| Select · السبب / Reason | رخصة المستودع انتهت | Warehouse licence expired |
| Info Alert | ينحفظ الإيقاف في سجل التدقيق، ونبلغ المزوّد بالرسائل النصية والإيميل. | The suspension is saved in the audit log; we tell the supplier by SMS and email. |
| Buttons | إلغاء · **أوقفه** (Destructive) | Cancel · **Suspend** |
→ toast 10.4.

### 9.5 Block facility buying — AlertDialog 440 (Destructive) · AR `1032:6112` · EN `1036:21096`
| Title | توقف الشراء لصيدليات الريحان؟ | Block buying for Al Rayhan Pharmacies? |
|---|---|---|
| Description | ما يقدرون يطلبون جديد، والطلبات المفتوحة تكمل. ينحفظ القرار في سجل التدقيق. | They cannot place new orders; open orders continue. The decision is saved in the audit log. |
| Buttons | إلغاء · **أوقف الشراء** | Cancel · **Block buying** |
→ toast 10.5.

### 9.6 Commission — Dialog 512 · AR `1032:6193` · EN `1036:21120`
| Part | AR | EN |
|---|---|---|
| Title / description | غيّر عمولة نبضي · العمولة الحين ‪4%‬ من قيمة الأصناف قبل الضريبة. | Change Nabdi commission · The commission is now 4% of item value before VAT. |
| Input (Filled) · العمولة الجديدة / New commission | ‪3.5%‬ · help «بين ‪2%‬ و ‪8%‬» | 3.5% · "Between 2% and 8%" |
| Date Field (Hijri Short, Filled) · تبدأ من / Starts on | 1 شعبان 1448 · caption «تنطبق على الطلبات الجديدة بس» | 1 Sha'ban 1448 · "Applies to new orders only" |
| Warning Alert | الطلبات اللي قبل 1 شعبان تبقى على ‪4%‬. التغيير ينحفظ في سجل التدقيق باسمك. | Orders before 1 Sha'ban stay at 4%. The change is saved in the audit log under your name. |
| Link | شوف سجل التدقيق | View audit log |
| Buttons | إلغاء · **كمّل** | Cancel · **Continue** |
→ swaps to 9.7. There is **no reason Select and no note** (§14.7).

### 9.7 Commission confirm — AlertDialog 440 · AR `1032:6288` · EN `1036:21182`
| Title | متأكد تغيّر العمولة؟ | Change the commission? |
|---|---|---|
| Description | العمولة الجديدة ‪3.5%‬ تبدأ من 1 شعبان 1448 على الطلبات الجديدة بس، ونبلغ المزوّدين الـ 46 قبلها بأسبوع. | The new 3.5% starts 1 Sha'ban 1448 on new orders only; we tell all 46 suppliers a week before. |
| Buttons | لا، ارجع · **إيه، غيّرها** | Go back · **Yes, change it** |
→ toast 10.6. «46» = approved suppliers (computed). The confirm has no audit link (the edit dialog has it).

### 9.8 Merge items — Dialog 512 · AR `1032:6369` · EN `1036:21206`
| Part | AR | EN |
|---|---|---|
| Title / description | ادمج 3 منتجات مكررة · نفس الباركود ‪6281100294417‬. اختر المنتج اللي يبقى في الكتالوج. | Merge 3 duplicate items · Same barcode 6281100294417. Pick the item that stays in the catalogue. |
| Radio (selected) | قفازات نيتريل M · CT-1180 / الخليج للمستلزمات · 42 ر.س | Nitrile gloves M · CT-1180 / Gulf Supplies · SAR 42 |
| Radio | قفاز نيتريل وسط · CT-2207 / النخبة للتجهيزات · 39 ر.س | Nitrile glove medium · CT-2207 / Al Nukhba Equipment · SAR 39 |
| Radio | قفازات فحص M · CT-2251 / مؤسسة سنا · 44 ر.س | Exam gloves M · CT-2251 / Sana Supplies · SAR 44 |
| Info Alert | المزوّدين الثلاثة يبقون، وأسعارهم تنعرض تحت منتج واحد. | All 3 suppliers stay; their prices show under one item. |
| Buttons | إلغاء · **ادمجها** | Cancel · **Merge** |
→ toast 10.7 → the Catalogue no duplicates state. Opened from any of the 3 duplicate rows.

### 9.9 Resolve dispute — AlertDialog 440 · AR `1032:6463` · EN `1036:21274`
| Title | تحسم النزاع بالتبديل؟ | Resolve by replacement? |
|---|---|---|
| Description | النخبة للتجهيزات تبدّل 10 علب خلال يومين، والمبلغ المعلّق 2,400 ر.س يتحرّر بعد الاستلام. نبلغ الطرفين وينحفظ القرار في سجل التدقيق. | Al Nukhba replaces 10 boxes within 2 days; the held SAR 2,400 is released on receipt. We tell both sides and save the decision in the audit log. |
| Buttons | لا، ارجع · **احسمه** | Go back · **Resolve** |
→ toast 10.8. Only the **replace** confirm is drawn (§15).

### 9.10 Invite supplier — Dialog 512 · AR `1032:6544` · EN `1036:21298`
| Part | AR | EN |
|---|---|---|
| Title / description | ادعُ مزوّد · نرسل له رابط التسجيل بالرسائل النصية والإيميل. | Invite supplier · We send the sign-up link by SMS and email. |
| Input · اسم المنشأة / Business name | شركة الدواء الأولى للتوريد | Al Dawaa Al Oula Supply Co. |
| Input · الجوال / Mobile | ‪+966 50 318 4472‬ (use the DS phone input) | same |
| Input · الإيميل / Email | procurement@aldawaa-supply.sa | same |
| Buttons | إلغاء · **أرسل الدعوة** | Cancel · **Send invite** |
→ toast 10.10. For the name, see §14.16.

---

## 10. Toasts (AR `1032:6700`–`1032:6920` · EN `1036:21356`–`1036:21527`; all Success, title + description)

| # | After | AR id / EN id | AR | EN | Then (prototype) |
|---|---|---|---|---|---|
| 10.1 | Approve | `1032:6700` / `1036:21356` | اعتمدنا مؤسسة سنا · أرسلنا لهم رسالة نصية وإيميل | Sana Supplies approved · We sent them an SMS and email | → Suppliers list |
| 10.2 | Return | `1032:6722` / `1036:21383` | رجّعنا الطلب للمزوّد · نبلغك لما يرفعون الرخصة | Request returned · We'll tell you when they upload the licence | → Suppliers |
| 10.3 | Reject | `1032:6744` / `1036:21399` | رفضنا الطلب · انحفظ في سجل التدقيق | Request rejected · Saved in the audit log | → Suppliers |
| 10.4 | Suspend | `1032:6766` / `1036:21415` | أوقفنا الخليج للمستلزمات · انحفظ في سجل التدقيق | Gulf Supplies suspended · Saved in the audit log | stay |
| 10.5 | Block buying | `1032:6788` / `1036:21431` | أوقفنا الشراء لصيدليات الريحان · انحفظ في سجل التدقيق | Buying blocked for Al Rayhan · Saved in the audit log | stay |
| 10.6 | Commission | `1032:6810` / `1036:21447` | العمولة الجديدة تبدأ 1 شعبان · انحفظت في سجل التدقيق | New commission starts 1 Sha'ban · Saved in the audit log | stay |
| 10.7 | Merge | `1032:6832` / `1036:21463` | دمجنا 3 منتجات · تحت قفازات نيتريل M | 3 items merged · Under Nitrile gloves M | → Catalogue no duplicates |
| 10.8 | Resolve | `1032:6854` / `1036:21479` | انحسم النزاع · بلّغنا المستشفى والمزوّد | Dispute resolved · We told the hospital and the supplier | → Disputes list |
| 10.9 | Noof save | `1032:6876` / `1036:21495` | حفظنا إعدادات نوف · تبدأ من فحص بكرة الصبح | Noof settings saved · From tomorrow morning's check | stay |
| 10.10 | Invite | `1032:6898` / `1036:21511` | أرسلنا الدعوة · بالرسائل النصية والإيميل | Invite sent · By SMS and email | stay |
| 10.11 | Mark verified | `1032:6920` / `1036:21527` | تأكّدنا من رخصة المستودع · المستندات كاملة | Warehouse licence verified · All documents checked | → ready state |

Names, document names and dates come from the record: 10.1 uses the short name «مؤسسة سنا» / "Sana Supplies"; 10.11's description shows «المستندات كاملة» only at 3 of 3; 10.6 uses the chosen date; 10.8 «المستشفى» should be the facility's kind (§15). **No Export toast is drawn** (§15).

---

## 11. Flows (prototype, 10 per language)

1. Overview / Suppliers list → SP-0318 request → «تأكّدت منه» → 10.11 → ready → Approve 9.1 → 10.1 → Suppliers.
2. Request → Return 9.2 → 10.2 → Suppliers.
3. Request → Reject 9.3 → 10.3 → Suppliers.
4. Suppliers list → SP-0274 profile → Suspend 9.4 → 10.4.
5. Facilities → FC-0112 → Block buying 9.5 → 10.5. FC-0112's orders → SO-20488.
6. Orders / Overview → SO-20488.
7. Disputes / Overview / Orders SO-20470 → DR-0142 → Resolve 9.9 → 10.8 → Disputes.
8. Commissions → Change commission 9.6 → 9.7 → 10.6.
9. Catalogue duplicate row → Merge 9.8 → 10.7 → no-duplicates state.
10. Suppliers → Invite 9.10 → 10.10. Noof → Save → 10.9.

Not wired in Figma (code links): Home crumb, Message supplier / facility, Ask for more photos, Add catalogue item, audit-log link, Open file, Show more items, Export.

---

## 12. Seed deltas (Figma vs `src/data/seed/supply.js` + `aggregates.json` `supply`) and the money ties

### 12.1 Counts that must compute from the store (brief §6a)
| Drawn | Rule | Seed today |
|---|---|---|
| Side nav المزوّدون **[2]** | suppliers with `stage === 'new'` (SP-0318 + SP-0315) | ✓ 2 |
| Side nav النزاعات **[1]** | disputes with `kind === 'dispute' && status === 'open'` | ✓ 1 |
| Side nav الكتالوج **[3]** | catalogue items with `status === 'duplicate'` (3 items, 1 barcode group) | ✓ 3 (not yet in any count helper) |
| Sidebar Supply **3** | `navCounts.supply` = 2 + 1 (the catalogue is NOT in it) | ✓ `counts.js` |
| Suppliers «طلبات انضمام 2 · وحدة تنتظر مستند» | stage new · of those, `status === 'missingDocument'` = 1 | ✓ |
| Overview «وطلبين جديدة» | stage new = 2 | aggregates caption hard-codes it → compute |
| Orders «بانتظار قبول المزوّد 17 · أقدمها من أمس» | `waitingSupplier` count + age of the oldest (7 Rajab = «من أمس») | ✓ 17 |
| Disputes «نزاعات مفتوحة 1 · باقي … يومين», Overview «1» | open disputes + days to the nearest deadline (10 − 8 = 2) | ✓ |
| Catalogue «مكررة 3», «بانتظار المراجعة 12» | duplicate / pendingReview | ✓ 3 / 12 |
| Commission confirm «المزوّدين الـ 46» | approved suppliers = aggregate 46 + approvals in the demo − suspensions | aggregate 46 (5 approved rows seeded): use `aggregates.approved + Δ` |

The other drawn stats are **platform totals** that stay in aggregates: sales 1.86M (+14%), 412 orders this week (486,300), 218 buying facilities, 264 registered, 46 approved in 9 cities, 4.6 average score, 38 shipping, 7 returns / 5 closed, 3 days average, 74,400 commission this month, 466,848 / 31 suppliers, 3,412 items / 18 categories.

### 12.2 Money: the commission at 4% of item value before VAT, off the supplier's net
Rule (brief §6c): `commission = percentOf(itemsBeforeVat, rules.commissions.supply)`, and supplier net = facility total − commission. Figma draws no VAT on Nabdi's supply commission (§14.3).

**SO-20488** ties only with a pre-VAT item value that has halalas:
- items **1,604,348** h (16,043.48)
- VAT `vat()` half up = 240,652 (2,406.52)
- total **1,845,000** (18,450.00 ✓)
- commission 4% = **64,174** (641.74; drawn 642)
- supplier net **1,780,826** (17,808.26; drawn 17,808)

With 16,043.00 the total would be 18,449.45 ≠ 18,450. Store `itemsValue` (pre-VAT) on every order and derive VAT, total, commission and net. The drawn 4 lines = 13,140.00 (40×42, 120×28, 200×24, 20×165), so the other 20 lines = 2,903.48 (one `otherItems` line or 20 fictional lines). Per computed-wins: show 16,043.48 / 2,406.52 / 641.74 / 17,808.26.

**Supplier week settlement** (Commissions table). The drawn rows tie as `sales − 4% × sales − held`, with **sales treated as the pre-VAT item value**:

| Supplier | Sales | 4% | Held | Net computed | Drawn |
|---|---|---|---|---|---|
| SP-0274 Gulf | 142,600.00 | 5,704.00 | 0 | 136,896.00 | 136,896 ✓ |
| SP-0251 Nukhba | 98,320.00 | **3,932.80** | 2,400.00 (DR-0142) | **91,987.20** | 3,933 / 91,987 |
| SP-0262 Al Seha | 61,450.00 | 2,458.00 | 0 | 58,992.00 | ✓ (seed stores these as `weekSettlement`; compute instead) |

**Week stat 466,848** = 486,300 − 4% (19,452) exactly, i.e. weekly sales − commission with **no held amount**. With Nukhba's 2,400 held, the computed transfer is **464,448**. Recommend: compute `transfer = Σ(sales) − Σ(commission) − Σ(held)` over a seeded week total (aggregate 486,300 for the 28 undrawn suppliers + the 3 drawn lines), and report 464,448 vs the drawn 466,848 (or show 466,848 as "before holds"; lead decides). «لـ 31 مزوّد» = 3 drawn + 28 aggregate.

**Overview «عمولة نبضي · 4%» 19,452** = 4% of 486,300. The Orders list amounts (18,450, 42,300…) are facility totals **with VAT**, so if 486,300 is the sum of order totals, the pre-VAT commission is 4% × 486,300 / 1.15 = **16,914.78**. Lead must fix what «المبيعات» means (§14.3). Recommendation: «المبيعات» on Overview / Commissions / profiles = item value before VAT, and order amounts = facility totals with VAT. Then 19,452 and the table tie as drawn.

**«عمولة هالشهر 74,400»** = 4% × 1.86M ✓ (aggregate; compute from the aggregate sales × rate so a rate change can't drift).

### 12.3 The held «جزء معلّق»
- The held amount = the open dispute's `amount` (DR-0142 2,400), charged on the supplier's open-week line (`supplierId` SP-0251).
- The badge «جزء معلّق» / "Part on hold" shows while the line has a held amount > 0, and the meta says «نزاع مفتوح» / "open dispute". Otherwise the badge is «جاهزة» / "Ready" with «N طلب».

How the line changes after a decision:
- **Replace:** still held until the replacement is received (released then; the demo never receives, so the line stays «جزء معلّق» but the dispute closes as `replace` with `releaseOn`). Gap §15.
- **Refund from the next settlement:** the hold is released this week and −2,400 is charged on Nukhba's **next** week line. The facility gets 2,400.
- **Reject:** the hold is released and the line goes to ready, net 94,387.20.
- **Deadline lapses (10 Rajab):** the held amount goes back to the facility (= refund).

Seed needs `disputes[DR-0142].held = 240000`, `heldOnSettlement` (week id) and `deadline` ✓ (already 10 Rajab).

### 12.4 Commission rule and its change
- The current rate isn't in the store: `COMMISSION_RATES.supply = 0.04` (constant) and the aggregates `commissions.rate`.
- Add **`rules.commissions.supply: 0.04`** (Wave 5 `rules` slice, `since: 1 Muharram 1448`). Add `'supply'` to a SUPPLY field group in `finance-rules.js`, or a small `supply` group, so it reuses `rules.scheduled` / `rules.history` / `upcomingValue` / `rulesAt`.
- The change writes `rules.scheduled` {rule: 'commissions.supply', 0.04 → 0.035, appliesFrom 1 Sha'ban 1448} + `rules.history` + audit (area **'supply'**, action `supply.commission`, like the seeded AU-20790 3% → 4%).
- Limits: 2%–8%, min applies-from = today + 7 days (the confirm says suppliers are told a week before).
- Orders keep the rate of their order date (`order.rate` stamped at creation; seed orders = 0.04).

### 12.5 Supplier score (weights 30/25/20/15/10)
Add `SCORE_WEIGHTS = { delivery: 0.3, quality: 0.25, accuracy: 0.2, price: 0.15, response: 0.1 }` and per-supplier `scores`. Compute `rating = round1(Σ w·s)` and drop the stored `rating`. Proposed sub-scores (all tie to the drawn ratings):

| Supplier | delivery · quality · accuracy · price · response | Σ → rating |
|---|---|---|
| SP-0274 (drawn) | 4.9 · 4.8 · 4.7 · 4.6 · 4.9 | 4.79 → **4.8** ✓ |
| SP-0251 | 4.4 · 4.6 · 4.5 · 4.7 · 4.3 | 4.505 → **4.5** |
| SP-0262 | 4.6 · 4.6 · 4.6 · 4.6 · 4.6 | **4.6** |
| SP-0233 | 3.8 · 4.0 · 3.9 · 4.1 · 3.7 | 3.905 → **3.9** |

Use integer tenths to avoid float drift (Σ w×s×100, round half up). SP-0274 also needs `onTime: { onTime: 50, total: 52 }` (96%) and `ordersThisMonth: 52`.

### 12.6 Records to add or change (`supply.js`)
**Suppliers**
- SP-0318:
  - `shortName` «مؤسسة سنا» / "Sana Supplies".
  - `contact` {name «فهد العتيبي» / "Fahad Al-Otaibi", title «المدير» / "Manager", mobile}.
  - `categories` [consumables, sterilisation].
  - `iban`.
  - **`docs` as 3 records** `[{key:'cr', number:'1010847712', validUntil: 14 Shawwal 1449, status:'verified', by:'AD-03 Sara', at:7 Rajab}, {key:'vatCertificate', number, note:'matches', status:'verified', …}, {key:'warehouseLicence', number:'WL-RYD-22814', location «السلي، الرياض» / "Al Sulay, Riyadh", status:'pending'}]`. `docs.done` and `docs.total` are derived; drop the stored counts.
  - `timeline`, or derive it from requestedOn + the doc stamps.
  - CR / VAT / IBAN: see §14.5.
- SP-0315: missing doc = **warehouseLicence** per Figma 768 (the seed says vatCertificate, §14.9).
- SP-0274:
  - `approvedOn` 12 Safar 1447, `cr` drawn 1010552398 (§14.5), `warehouseLicence.validUntil` 3 Ramadan 1448.
  - `scores`, `onTime`, `ordersThisMonth` 52.
- SP-0233: suspended reason = warehouse licence expired (AU-20833) vs 768 «السجل منتهي» (§14.10).
- All: `rate` (stamped commission), `status` derived from stage + docs.
- New stages/fields: `returned` {missing, note, at}, `rejected` {reapplyAfter = +90 days}, `suspended` {reason, at}.

**Facilities**
- FC-0112: `shortName` «صيدليات الريحان» / "Al Rayhan Pharmacies", `contact` «نورة الشهري · المشتريات» / "Noura Al-Shehri · Purchasing", `cr` 1010733205 (§14.5), `payment` net30, `monthlyLimit` 30,000,000 h, `suppliersUsed` 9 (aggregate field), `noofSuggestions` {accepted 41, total 57}, `branches` names (العليا، النرجس، الملقا …).
- `buyingBlocked` {at, by, reason?}; the status «موقوف الشراء» is not drawn (§15).
- FC-0094 status `inDispute` → derive from its open disputes.

**Supply orders**
- Every order: `itemsValue` (pre-VAT), `rate` 0.04, `branch`, `summary` («قفازات ومحاقن وشاش»).
- SO-20488 also needs: `lines` (4 drawn + rest), `timeline` stamps (7 Rajab 11:20 / 11:32 / 13:05, 8 Rajab 9:00, ETA 9 Rajab), `orderedBy` Noura, `suggestedByNoof: true`, carrier OTO.
- New SO-20455 (FC-0112 Narjis, glucose meters, delivered, 9,860, 4 Rajab) and SO-20431 (FC-0112 Malqa, masks, 3,200, 1 Rajab, **has a return**). Link **RT-0388.orderId = SO-20431** (the same facility and supplier; 640 «كمية زيادة»).
- **Move the extra waitingSupplier orders off FC-0112** (SO-20477, 20482, 20484, 20489, 20493). Otherwise the facility's latest orders aren't SO-20488 / 20455 / 20431 (§14.12).
- `waitingSupplier` total stays 17.

**Disputes**
- DR-0142: `held` 2,400, `openedBy` «عبدالله القحطاني · المستودع» / "Abdullah Al-Qahtani · store", `openedAt` 5 Rajab 9:10, `claims` (3 parties, AR/EN as §7), `attachments` [photos 6 (3 Rajab), report PDF 240 KB], `boxes` {damaged 10, total 30}, `options` (replace within 2 days / refund next settlement / reject), `resolution` {decision, at, by, releaseOn?}.
- RT-0388: add `facilityName` «صيدليات الريحان» / "Al Rayhan Pharmacies" (the table uses the short name).
- EN issue strings: "damaged gloves", "extra quantity", "wrong size", "4 days late" (the seed has "Damaged gloves", "4-day delay"…).

**Catalogue**
- `category` (consumables / devices) on every item.
- Barcode **6281100294417** for the nitrile group (seed 6280000011801).
- EN names "5 ml syringe", "Digital BP monitor"; note "main" (seed "Primary").
- After a merge: CT-2207 and CT-2251 → `mergedInto: 'CT-1180'`, CT-1180 `status: 'unified'`, `offers: [{supplierId, price}]` × 3, «من 39 ر.س».
- `supplierCount` stays as drawn (6, 4) for the unified rows.

**Week supplier settlement**: see §12.7.

**Noof for Supply settings**: see §12.8.

**Aggregates `supply`**
- facilities `purchasesThisMonth.caption` = «من 1 رجب» / "Since 1 Rajab" (now null).
- overview approved caption → computed («وطلبين جديدة» / "2 new requests").
- commissions captions EN "From SAR 1.86M sales", "31 suppliers · Sun 11 Rajab".
- orders.waiting caption EN "Oldest since yesterday".
- Add `thisWeek: { sales: 48630000, deliveryDays: 2 }` (average order = sales / 412, computed = 1,180.34 → «1,180»).
- Add `weekOthers: { suppliers: 28, sales }` for the undrawn settlement lines.

### 12.7 Do Supply settlements tie into Wave 5 Finance?
**No line-level tie.**
- ST-1448-28's 26 provider lines and its Wafeq journal must keep tying to brief §6c. Adding supplier lines would break every Wave 5 number.
- Figma's Finance page shows no Supply lines, and the Supply Commissions page shows no ST- id.

Recommendation:
- Keep a separate `supplySettlements` slice: one open week, lines per supplier {supplierId, orders, sales (pre-VAT), held, carried}. The commission and net are computed.
- Link it to the Finance week by **date only** (`transferOn` = ST-1448-28's Sun 11 Rajab, «مع تسويات المالية»). A Finance run is the transfer moment (flow 21 "transfer: finance"); nothing to add in Wave 5.
- Optional: a read-only Info row on the Finance run later.
- A dispute refund lands on the supplier's **next** supply week (create it the way `ensureNextWeek` does).
- No new ID prefix is drawn; propose `SST-1448-28` (report as new).

### 12.8 Where Noof for Supply settings live
Recommend a **separate `data.supplyNoof`** object, not inside Wave 8's patient Noof rules. Reasons: the modules are self-contained (brief §7 rule 13) and the Supply role owns it (`supply.noof`).

```
supplyNoof: {
  refillSuggestions: true,
  expiryWarning: { on: true, days: 90 },
  priceCompare: { on: true, offers: 3 },
  autoSend: false,
  autoSendLocked: true,
  suggestionLimit: 500000,   // halalas (5,000 SAR)
  checkAt: '06:00', frequency: 'daily',
  language: 'user',
  updatedAt, updatedBy,
}
```

Save writes it plus an audit entry (area 'supply', action `supply.noof`). The toast copy «تبدأ من فحص بكرة الصبح» follows from `checkAt`.

---

## 13. Code: what exists, what each block maps to, what is missing

| Block | Existing | Missing / to add |
|---|---|---|
| Routes | `/supply`, `/supply/[section]` (8 keys), `/supply/suppliers/requests/[id]`, `/supply/suppliers/[id]`, `/supply/facilities/[id]`, `/supply/orders/[id]`, `/supply/disputes/[id]`: all placeholders (`SectionPage`, `DetailPage`). `static-ids` supplierRequests / suppliers / facilities / supplyOrders / disputes; `id-fallback` covers all 5; `record-href` ✓ (`isRequest('suppliers')` = stage new/returned/rejected) | After Approve, SP-0318 moves to `/supply/suppliers/SP-0318`, which is not pre-rendered (`suppliers` excludes requests). Pre-render every supplier id under both routes, or rely on the 404 fallback, and redirect the request page once approved. Same for SO-20455 / 20431 (seed them so they pre-render) |
| Side nav | `portal/section-nav.jsx` (≥1024 card, <1024 Select) ✓; `routes.js` sections + icons ✓ | Counts {suppliers, disputes, catalogue} from a `supplyCounts(state)` helper |
| Page top | `routes.js` supply actions: Export everywhere, invite `add` (`supplier.review`), change commission `compactIcon percentage-square`, add item `add`, Noof save `compactIcon tick-circle` | Icons per Figma: invite **`send-2`**, add item **`box`**, commission `percentage-square` (1440 too); Noof Save has no icon at 1440; Overview/Facilities/Orders/Disputes = Export only ✓ |
| Messages | `pages.supply` (title, 8 sections, 4 actions); `data.status.suppliers / supplierSettlements / facilities / supplyOrders / disputes / catalogue`; `data.disputeKind`, `disputeResolution` | `messages/*/supply.json` with all the copy above. Statuses: settlement **`partOnHold` «جزء معلّق» / "Part on hold"**, order **`hasReturn` «فيه مرتجع» / "Has a return"**, facility `buyingBlocked`, dispute resolution **`replaced`** («انقفل · استبدال»), supplier doc states. Crumb label for commissions EN "Commissions & settlements" (nav keeps "Commissions"). Deny copy for role tooltips (§15) |
| Lists | `nabdi/data-table`, `stat-card`, `growth/list-patterns` (`StatCardsRow`, `ShowMoreRow`) | — |
| Documents | `flow/DocumentsCard`, `DocumentCheckRow` (statuses verified / pending «تأكّدت منه»), `DocumentViewerDialog` | Supplier doc icons (`document-text`, `receipt-2`, `box`); viewer for «افتح الملف» (alert copy) is not drawn here: reuse the A viewer |
| Timeline | `ops/ActivityTimelineCard` | — |
| Info rows | `flow/InfoCard`, `InfoRows`, `Money` | — |
| Score card | none | New composition `SupplyScoreCard` (5 rows: name + «وزنها N%» caption + value). Build it from DS parts (separators, Label/Body); no meter is drawn |
| Claims card | none | 3 party statements (icon tile + party line + text) |
| Decision card | `nabdi/choice-row` (Radio) | — |
| Commission change | `flow/SensitiveChange` (current → new, applies-from Hijri, reason Select + note, confirm with audit link); `finance-rules.js` scheduling helpers | Supply mode: percent input 2–8% with help «بين 2% و 8%», scope caption «تنطبق على الطلبات الجديدة بس», Figma's Warning alert copy; add reason + note (§14.7) |
| Domain | `settlement.js` `COMMISSION_RATES.supply = 0.04`, `percentOf`; `money.js` `vat`; `audit.js` `addAudit`; `refund-flow`'s `ensureNextWeek` idea | New `lib/domain/supply.js`: `supplyCounts`, `docsProgress(supplier)`, `canApprove`, `applyVerifyDoc / applyApproveSupplier / applyReturnSupplier / applyRejectSupplier / applySuspendSupplier / applyInviteSupplier`, `applyBlockFacility`, `orderAmounts(order)` (§12.2), `supplierScore`, `weekLines(state)` + `held`, `applyResolveDispute(decision)` + `disputeDaysLeft` + lapse, `duplicateGroups` + `applyMerge`, `applySupplyNoof`, `applySupplyCommission` (via rules) |
| Roles | `ACTIONS`: `supplier.review`, `supply.dispute`, `supply.commission`, `supply.catalogue`, `supply.noof` (all super + supply); matrix `supply` area: super F, finance V, financeManager V, supply F, auditor V | Add **`supplier.suspend`**, **`facility.block`**, **`supply.message`** (super + supply), or reuse `supplier.review`. The invite uses `supplier.review` ✓. Finance / FM / auditor see every action disabled with a tooltip |
| Audit | area key `'supply'` already used by AU-20833 / AU-20790 | Entries for verify? (no), approve, return, reject, suspend, block, commission, merge, resolve, Noof save, invite |
| Admin for the supply role | AD-09 Turki Al-Otaibi (supply), **invite pending, never signed in** | The role switcher «شوف البوابة كـ… إدارة التوريد» signs in as a pending invitee (§14.15) |

---

## 14. Conflicts (Figma vs brief, lead patterns, seed, earlier waves)

1. **Empty states drop the side nav.**
   - Disputes empty and Catalogue no duplicates are full-page Empty cards with no side nav and no stats. The sidebar still shows Supply 3.
   - Disputes empty also hides the returns and closed rows, which still exist.
   - Recommend:
     - keep the side nav and the stats;
     - Disputes: show the Empty card only when the list has no rows. With open = 0 but returns present, show the table plus the stat «0».
     - Catalogue: after a merge, keep the stats and the table, drop the duplicates alert, and show the Empty card in place of the duplicates part. Or follow Figma literally (lead decides).
2. **Week settlement 466,848 vs held.** 466,848 = weekly sales − 4%, with no holds. The computed transfer with DR-0142 held is **464,448** (§12.2).
3. **VAT and «المبيعات».**
   - Order detail: 4% of the pre-VAT item value. Commissions table and Overview: 4% of «المبيعات» as-is.
   - If sales are VAT-inclusive totals (order list amounts are), every commission figure there is ~15% high.
   - Also, Nabdi's supply commission carries **no VAT** in Figma, while provider commissions do (§6c) and Wave 5 added VAT to the off-Nabdi charge.
   - Lead decides. Recommend: sales = pre-VAT item value (labels unchanged), and no VAT line on the supply commission (as drawn); report it to the user.
4. **Rounding.** Commission 3,932.80 (drawn 3,933), net 91,987.20 (drawn 91,987); SO-20488 16,043.48 / 2,406.52 / 641.74 / 17,808.26 (drawn rounded). Computed wins.
5. **Real-looking identifiers.** These are drawn: SP-0318 CR 1010847712, VAT 310984456700003, IBAN SA03 8000 0000 6080 1016 7519 (bank code 80), mobile +966 55 214 8830; SP-0274 CR 1010552398; FC-0112 CR 1010733205; invite mobile +966 50 318 4472. The seed uses placeholders (`10100003xx`, `3000000000xxx03`). Wave 5 lead decision #4: keep the seed placeholders. Same here; report.
6. **Who checked the documents.** The timeline says «سارة العنزي» checked CR/VAT and the licence. Sara is **support** (AD-03), and support has no Supply access in the matrix (`supply: none`). In the demo, stamp the acting admin (Reem / Turki); keep Sara on the seeded 7 Rajab step, or change it to Turki. Lead decides.
7. **Commission dialog vs §6b.** It has no reason Select and no note, and the audit link is on the edit dialog, not the confirm. Apply Wave 5 decision #5: keep Figma's fields, add reason + note, and add the «شوف سجل التدقيق» link on the confirm. New copy; report.
8. **Reject without a reason.** «نبلغهم بالسبب» but the Alert has no reason field. Wave 2 provider reject had a reason. Recommend: add a reason Select (+ note) or reuse the Return reasons. Block-facility and Suspend have no note either; suspend has a reason Select only. Lead pattern: «edit dialog gets a reason Select + note».
9. **SP-0315's missing document.** Figma 768: warehouse licence missing; seed: `vatCertificate`. Figma wins → warehouseLicence.
10. **SP-0233's suspension reason.** 768: «السجل منتهي» / "CR expired"; seed audit AU-20833 and the suspend dialog's default: «رخصة المستودع انتهت». Pick one (recommend the audit's licence reason and change the 768 meta → «الرخصة منتهية»). Report.
11. **Locked auto-send switch** is drawn `State=Default` (enabled) Off, and the Switch instances inside the RTL rows are `Dir=LTR`. Code: a disabled Switch + Tooltip with «مقفلة لكل المنشآت…» (its description). Not editable by any role.
12. **Order lists vs the seed.**
   - Overview «آخر الطلبات» (SO-20488, 20481, 20470) and the Orders list (5 rows, not date-sorted) don't show the 8 Rajab extras.
   - FC-0112's latest orders (SO-20488, SO-20455, SO-20431) clash with the seeded 7–8 Rajab waitingSupplier orders on FC-0112.
   - Recommend: drawn rows first in seed order, extras after; move the extras off FC-0112; add SO-20455 / SO-20431.
   - The Overview table also routes the SO-20470 row to the **dispute**, not the order. Code: the row opens SO-20470; the dispute is linked from the order (gap).
13. **Gulf's numbers.** «مبيعات هالشهر 142,600 · 52 طلب» (profile, list) equals the **week** settlement line «142,600 · 52 طلب» (and SP-0262 61,450 month = week). Accept as drawn: month fields and week lines are separate seed values that happen to match.
14. **routes.js icons.** Invite `add` → **`send-2`**; Add item `add` → **`box`**; Noof Save has no 1440 icon.
15. **The supply role's admin is a pending invite.** AD-09 Turki Al-Otaibi has `joined: null`, and the Supply admin invite AU-20871 is drawn. `?as=supply` / «شوف البوابة كـ…» would show a never-signed-in admin acting. Accept (demo), or seed Turki as active and keep a different pending invitee. Lead decides.
16. **Invite example name.** «شركة الدواء الأولى للتوريد» / "Al Dawaa Al Oula Supply Co." + `aldawaa-supply.sa` is close to a real Saudi pharmacy chain («الدواء»). The user rule: renamed fictional names. Recommend that the design chat renames it, or the code uses empty fields with this as placeholder text only. Report.
17. **Barcode.** Merge dialog 6281100294417 vs seed 6280000011801 → use Figma's.
18. **A request supplier with a catalogue item.** CT-2251 belongs to SP-0318 (still a request), but approval copy says products show «من اليوم». Accept (items uploaded with the request, pending), or flag CT-2251 as `pendingSupplier`. Lead decides.
19. **EN names to keep verbatim:**
   - "Gulf Supplies" (short); "Al Nukhba Equipment"; "Sana Supplies"; "Wiqaya Medical Consumables" (768 only; list says "Wiqaya Consumables").
   - "Al Rayhan Pharmacies" (Facilities, Disputes) vs crumb/dialog "Al Rayhan".
   - "Rawa Hospital", "Taiba Hospital" (Disputes short names), "Al-Andalus Clinics".
   - Badges "Part on hold", "Has a return", "Closed · refunded".
   - EN side nav "Commissions" vs crumb "Commissions & settlements".
20. **AR plural.** «14 فرع» (Figma) vs WAVE1_MAP «14 فروع»; «3 فروع», «فرعين», «فرع واحد», «5 فروع». Use Figma's words.
21. **Dispute timing.** OTO says delivered «3 رجب 1:05 م», which is also SO-20470's **order** time in the Orders list «3 رجب · 1:05 م». Accept as drawn (the order list shows the order time).
22. **Commission scope wording.** The dialog says «الطلبات اللي قبل 1 شعبان تبقى على 4%» → stamp `rate` on each order at creation.

---

## 15. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Suppliers and requests
- Return with other missing docs: Select options (السجل التجاري، شهادة الضريبة، رخصة المستودع، بيانات الآيبان، other). The returned request page is not drawn (stage `returned`, badge «رجّعناه للتعديل» exists in data.json); its actions are probably disabled, or «ذكّره» (reminder).
- Rejected request page («يقدر يقدّم بعد 90 يوم · من [date]»).
- The approved SP-0318 profile: there are no sales or score yet, so show «—» and «جديد».
- After Approve: suppliers [2] → 1, sidebar 3 → 2, approved 46 → 47.
- Document viewer for «افتح الملف» (from the alert): use the A viewer with supplier rows.
- Suppliers list rows other than SP-0318 / SP-0274 (SP-0315 / SP-0251 / SP-0233) aren't wired: open their request or profile pages (the SP-0233 profile shows «فعّل المزوّد» «Reactivate»? Not drawn; propose a disabled-for-now or an unsuspend flow with audit).
- Invite → a new supplier record? Propose a pending invite row (not drawn) or just log the message + audit.
- The Invite field validation copy is not drawn.

Facilities
- The facility status after Block buying («موقوف الشراء» / "Buying blocked", Destructive) and its unblock action are not drawn. Facility rows other than FC-0112 aren't wired.
- «راسل المنشأة / المزوّد» dialog: portal + email + SMS (never single-channel; reuse Wave 5's Message provider 10.6 pattern with channel choices).

Orders
- «حمّل الفاتورة» (client-side PDF; file name proposal `SO-20488-invoice.pdf`; no patient data in Supply).
- «فيه 20 صنف ثاني · شوفها كلها» (expand in place).
- Other order details (only SO-20488 is drawn); order rows → order pages; SO-20470 order page → its dispute link.
- Show more / pager for the 21 orders; filters (none drawn).

Disputes
- Confirm copy for **refund** and **reject** decisions (only replace is drawn). Proposal:
  - «تحسم النزاع بالاسترداد؟ نرجّع 2,400 ر.س للمستشفى وتنخصم من تسوية النخبة الجاية…»
  - «ترفض النزاع؟ المبلغ المعلّق 2,400 ر.س يتحرّر للنخبة كامل…»
- Toast 10.8's «المستشفى» must read the facility kind.
- After resolve: DR-0142 shows «انقفل · استبدال / استرداد / رفض» and the page is read-only (no action). Facility FC-0094 status → active; open disputes 0 → Empty (§14.1).
- «اطلب صور زيادة» → a message to the facility (portal + SMS + email) + a timeline note.
- Attachments «افتح» (a viewer with a placeholder preview).
- Return (RT-) detail pages: only DR-0142 is drawn; RT rows aren't wired.
- Deadline lapse: code `disputeDaysLeft` and an auto-refund on reading the store once `DEMO_TODAY > deadline`. It never triggers with the fixed clock; unit-test it.

Commissions and settlements
- After the confirm: the stat keeps 4% with a scheduled note («من 1 شعبان: ‪3.5%‬»), as in Wave 5 decision #5. Not drawn.
- The Commissions table row ⋯ menu and the row → supplier link.
- Show more for the 28 undrawn suppliers.

Catalogue
- «أضف منتج للكتالوج» (not drawn; propose a dialog: name, category, barcode, unit; new copy).
- The 12 pendingReview items: no review UI is drawn.
- Merge from a row picks that row as the default? (The drawn default is CT-1180 «الأساسي».)
- Unified item detail («من 28 ر.س» with the supplier prices).

Noof for Supply
- Select options for the check frequency (e.g. «كل يوم الساعة 6 الصبح», «مرتين باليوم», «كل أسبوع») and the language («حسب لغة المستخدم», «العربية», «English»).
- Save disabled until dirty; validation for the limit (> 0).
- Save is a sensitive change per §6b (Noof rules)? Figma shows direct save → toast. Recommend: no confirm, but an audit entry (lead decides).

All sections
- **Export**: no toast drawn. Reuse Wave 5 11.11 «جهّزنا الملف · `supply-<section>-1448-07-08.xlsx`» and log it in the audit. Exports have no patient data (Supply has none).
- Loading / Error / No results states (no filter bars are drawn, so no-results only from header search).
- 768 frames other than Suppliers and Request (one-column rule; dialogs → Bottom Sheets).
- **Role views:** none drawn.
  - Finance / finance manager / auditor open Supply read-only (matrix V). Their actions are disabled with a tooltip, e.g. «إدارة التوريد والمشرف العام بس» / "Supply admin and super admin only" (new copy).
  - The request path's «يقدر عليه مشرف التوريد» suggests that wording.
  - Operations / support / marketing: Supply is hidden from their sidebar.
- The «Home» crumb, Overview rows, and every unwired row (code links).

---

## 16. Frames not read

- Read in full (structure, copy, variants, icons, reactions): all 39 AR frames.
- EN: every frame's copy (compact text dumps; EN layouts mirror AR).
- Not read:
  - the shell (Sidebar / Rail / Header internals, coded in Wave 1);
  - the canvas captions;
  - EN instance variants and icon names (use the AR ones);
  - badge tones on the EN rows (same as AR).
- `get_design_context` was not called. Screenshots: `1025:923`, `1027:3632`, `1034:6430`.

---

## 17. Lead decisions (plumbing)

Applied in the seed / store / read model; builders build on them and do not reopen them. Tests: `tests/unit/supply-seed.test.js`.

1. **Commission (§12.2, §12.4, §14.3).**
   - `rules.commissions.supply = 0.04` (`src/data/seed/finance.js`). A change reuses `rules.scheduled` / `rules.history` with rule `'commissions.supply'` and the Wave 5 audit pattern (area `'supply'`, action `supply.commission`). `finance-rules.js` now knows the rule: `FIELD_KIND` rate, `RULE_LIMITS { min: 0.02, max: 0.08 }` (`fieldError` honours `min`), `RULE_TEXT`. It is **not** in `COMMISSION_FIELDS`, so Finance's edit dialog never shows it; `applyRulesChange` only takes `points` / `commissions` groups with `rules.edit`, so the Supply builder writes its own `applySupplyCommission` (role `supply.commission`, history + scheduled + audit, providers notice → suppliers notice). No seeded history row for 3% → 4% (AU-20790 is the record); the Finance change log would show it otherwise.
   - Commission = 4% of the **pre-VAT item value**, no VAT on it, off the supplier's net. Every order stores `itemsValue`, `vat` (15% half up), `total` (facility total with VAT) and `rate`; read them with `orderAmounts(order)` → `{ itemsValue, vat, total, rate, commission, supplierNet }`.
   - SO-20488: 16,043.48 + 2,406.52 = 18,450.00; commission 641.74; supplier net 17,808.26. Its 4 drawn lines = 13,140.00, `otherItems` { count 20, 2,903.48 }.
   - Every drawn facility total ties (itemsValue = `netFromGross(total)`) **except SO-20476**: 6,980 has no pre-VAT value in halalas; it shows **6,980.01** (computed wins). Fictional SO-20486 moved 3,460 → 3,450 so it ties.
   - «المبيعات» on Overview / Commissions / profiles = pre-VAT item value; order amounts in lists = facility totals with VAT.
2. **Supply settlements.** New slice `data.supplySettlements` (`SST-1448-28`, new id prefix): week 4–10 Rajab, transfer Sun 11 Rajab, `financeSettlementId: 'ST-1448-28'` (date link only; ST-1448-28's provider lines untouched).
   - Lines store `{ supplierId, orders, sales (pre-VAT), rate }`; `others` = the 28 undrawn suppliers as one total (306 orders, 183,930). Read with `supplyWeekLines(state)` / `supplyWeekTotals(state)` in **`src/lib/domain/supply.js`**.
   - Held = open disputes with `heldOnSettlement === week.id`, `held > 0` and no `heldReleasedAt`. Status `partOnHold` («جزء معلّق», label added to data.json) while held > 0, else `ready`.
   - Gulf 142,600 − 5,704 = 136,896 · **Nukhba 98,320 − 3,932.80 − 2,400 = 91,987.20** · Al Seha 61,450 − 2,458 = 58,992.
   - Week: sales 486,300 − commission 19,452 − held 2,400 = **transfer 464,448** (computed; Figma's 466,848 is before the hold), 31 suppliers, 412 orders. `aggregates.supply.commissions.weekSettlement.value` is now `null` (computed).
   - Release on a decision: set `dispute.heldReleasedAt`; reject → Nukhba back to ready at 94,387.20 (tested). Refund → release + charge −2,400 on Nukhba's next week (create `SST-1448-29` like `ensureNextWeek`).
3. **Score.** Each supplier has `scores { delivery, quality, accuracy, price, response }`; the stored `rating` is gone. `supplierScore(supplierOrScores)` = weighted 30/25/20/15/10 in integer maths, one decimal half up; `supplierScoreExact` gives 4.79. SP-0274 4.8 · SP-0251 4.5 · SP-0262 4.6 · SP-0233 3.9 (sub-scores as §12.5). SP-0274 also has `onTime { 50, 52 }` (`onTimePercent` → 96) and `ordersThisMonth` 52.
4. **Disputes.** DR-0142: `claims` (facility / supplier / carrier, AR + EN as §7), `attachments` (6 photos `DR-0142-receiving-photo-1…6.jpg` + `DR-0142-receiving-report.pdf` 240 KB = 7), `openedAt` 5 Rajab 9:10, `openedBy`, `deadline` 10 Rajab (= opened + 5; `deadlineFor`, `disputeDaysLeft` → 2, `disputeLapsed`), `held` 2,400, `heldOnSettlement`, `boxes { 10, 30 }`, `options` (replace 2 days / refund 2,400 / reject), **`decision: null`** (→ `{ key, at, by, releaseOn? }`; also set `resolution` + `status: 'closed'` so the list badge «انقفل · …» works). Returns keep RT- ids; **RT-0388 → `orderId: 'SO-20431'`** (same facility and supplier). EN issues lower-case: "damaged gloves", "extra quantity", "wrong size", "4 days late".
5. **Catalogue.** The 3 duplicates share barcode **6281100294417**, `mergedInto: null`, one `offers [{ supplierId, price }]` each; every item has a `category` (consumables · devices · sterilisation · lab). Pre-merge state seeded. A merge keeps CT-1180 (`status: 'unified'`, `offers` × 3, «من 39 ر.س») and sets the others `mergedInto: 'CT-1180'`. `duplicatesCount` / `duplicateGroups` ignore merged items. EN "5 ml syringe", "Digital BP monitor", note "main".
6. **SP-0318.** `documents` = 3 records `{ key, state, number, validUntil, uploadedOn, checkedBy, checkedAt, … }`: CR `verified`, VAT `verified`, warehouse licence **`uploaded`** (WL-RYD-22814, Al Sulay). `docsProgress(s)` → 2 of 3, first open `warehouseLicence`; `canApproveSupplier(s)` only at 3 of 3. The old `docs { done, total, missing }` summary is dropped for all suppliers (derive it). SP-0315's open document is the **warehouse licence** (`missing`), as drawn at 768. Also `shortName`, `contact`, `categories`, `iban` placeholder.
7. **FC-0112.** `shortName`, `contact` (Noura Al-Shehri · Purchasing), `cr` placeholder, `payment { transfer, net30 }`, `monthlyLimit` 300,000, `branchList` (Olaya · Narjis · Malqa; `branches: 14` stays the count), `suppliersUsed` 9, `noofSuggestions { 41, 57 }`, `buyingBlocked: false` (on every facility). New **SO-20455** (Narjis, glucose meters, SP-0251, delivered, 9,860, 4 Rajab) and **SO-20431** (Malqa, masks, SP-0274, `hasReturn` «فيه مرتجع» — label added, 3,200, 1 Rajab). The 5 extra waiting orders moved off FC-0112 (SO-20477/20489 → FC-0131, SO-20482/20493 → FC-0087, SO-20484 → FC-0094); waiting total still 17, oldest 7 Rajab.
8. **Noof for Supply.** `data.supplyNoof` = refill on · expiry warning 90 days · price comparison 3 · `autoSend: false` + `autoSendLocked: true` · limit 5,000 SAR (500,000 h) · daily at 06:00 · language `user` · `updatedAt/By` null. Save → audit (area `supply`, action `supply.noof`).
9. **People and identity.**
   - CR / VAT / IBAN / phones stay placeholders (`1010000318`, `300000000031803`, `SA00 0000 0000 0000 0000 0318`, `+966 55 000 0318`). Figma's real-looking numbers are not used.
   - The request timeline's checker is **Reem Al-Harbi (AD-01, super)**: support (Sara) has no Supply access, operations has none either (matrix `supply` = super F · supply F), and the supply admin Turki (AD-09) is a pending invite who never signed in. Documents store `checkedBy: 'AD-01'`; the timeline shows «7 رجب · ريم الحربي» / "7 Rajab · Reem Al-Harbi". In the demo, «تأكّدت منه» stamps the acting admin.
   - SP-0233's suspension reason is «رخصة المستودع انتهت» / "Warehouse licence expired" everywhere (`suspension`, AU-20833, the 768 card meta instead of «السجل منتهي»); its warehouse licence document is `expired`.
   - The invite example is renamed (close to a real chain): **«شركة الإمداد الأولى للتوريد» / "Al Imdad Al Oula Supply Co."**, `procurement@alimdad-supply.sa`, mobile placeholder `+966 50 000 0000`. Report to the user.
10. **Roles** (`roles.js`, brief §6i / DESIGN_LOG flows 20–21 = super + supply admin). Existing: `supplier.review` (approve / return / reject), `supply.dispute`, `supply.commission`, `supply.catalogue` (merge), `supply.noof`. **Added:** `supplier.invite`, `supplier.suspend`, `supply.blockBuying`, `supply.message` (message supplier / facility, ask for more photos) — all `['super', 'supply']`. Finance, finance manager and auditor open Supply read-only and see these disabled with the role tooltip.
11. **Static ids.** `suppliers` pre-renders **every** supplier (SP-0318 and SP-0315 included, so an approved request opens `/supply/suppliers/<id>`); `supplierRequests` = SP-0318, SP-0315; `supplyOrders` includes SO-20455 / SO-20431; `disputes` covers DR- and RT- (one route); `facilities` all 5.
12. **Store and messages.** `SCHEMA` 6 → 7; `SEED.data` adds `supplySettlements`, `supplyNoof`. Namespace `supply` with PARTS `['sections', 'suppliers', 'orders', 'catalogue']`; empty `messages/{ar,en}/supply.json` + `supply/{sections,suppliers,orders,catalogue}.json` (one part per builder).
13. **Aggregates.** Platform totals stay: sales month 1.86M (+14%), 412 orders this week, 218 buying facilities, 46 approved suppliers (9 cities), 264 registered, 4.6 average, 38 shipping, 7 returns / 5 closed, 3 days, 74,400 commission this month, 3,412 items / 18 categories, delivery time 2 days (`thisWeek.deliveryDays`). Facilities purchases caption now «من 1 رجب» / "Since 1 Rajab". **Compute, don't read from aggregates:**
    - «وطلبين جديدة» on Overview → `joinRequests(state).total` (the aggregate caption is now `null`);
    - Suppliers stats «2 · وحدة تنتظر مستند» → `joinRequests`;
    - «46» (stat + commission confirm «المزوّدين الـ 46») → `approvedSuppliersCount(state)` (46 + approvals − suspensions);
    - week settlement 464,448 «لـ 31 مزوّد · الأحد 11 رجب» → `supplyWeekTotals`;
    - Overview «هالأسبوع»: sales 486,300 / commission 19,452 / average order 486,300 / 412 = 1,180.34 («1,180») → `supplyWeekTotals`;
    - «عمولة هالشهر 74,400» = aggregate sales × `supplyRate(state)`;
    - open disputes 1 + «باقي يومين» → `openDisputes` + `disputeDaysLeft`;
    - side nav [2] [1] [3] → `supplyBadgeCounts(state)` (the placeholder `module-page.jsx` still has its own copy: switch it);
    - «مستندين من 3 متأكَّدة» / «2 من 3» → `docsProgress`;
    - score 4.8 / on-time 96% → `supplierScore` / `onTimePercent`.

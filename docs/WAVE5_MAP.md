# Wave 5 Finance & settlements — Figma map

Read-only extraction from file B `CRBmOBCdC0imlvtisr9uCf`, page «Finance & settlements» `1002:3`, for coding Wave 5. Nothing in Figma was edited.

How it was read (same method as WAVE4_MAP):
- `get_metadata` + `get_design_context` (with screenshot) on Weekly `1017:545`; then **read-only** `use_figma` dumps of every frame in the 5 sections (text in layer order, component set + variant per instance, Iconsax icon names, prototype reactions incl. after-timeout swaps). `get_design_context` costs ~30k tokens per 1440 frame, so it was used once as the reference and the dumps for the rest.
- Screenshots checked: Weekly AR `1017:55` (from design context), Finance view AR `1019:4059`, Rules AR `1017:2544`.
- **Figma wins on screen.** Conflicts → §12, gaps → §13, unread → §14. Lead decisions in the task (1 point = 5 halalas, demo clock, `settlementRelease`, halalas + VAT half up, role tooltips) are applied, not reopened; where Figma differs it is flagged.
- **Reading order.** AR frames lay children left→right in code order; every list below gives the **reading order** (AR right→left, EN left→right). AR page tops: Tabs on the right, action group on the left with the Primary rightmost, then the Outline sm "Tab end". Dialog footers: Secondary · Primary, Primary rightmost in AR / last in EN.
- Money in Figma drops ".00" (`174,639 ر.س`, `SAR 9,420`) and keeps real decimals (`47,218.43`) → `formatAmount(h, { decimals: 'auto' })`. Negative: `‎−240‎ ر.س` / `SAR −240`.

Sections: 0 Frames · 1 Shared patterns · 2 Weekly · 3 History · 4 Refunds · 5 Points & commissions · 6 Settlement run (6 frames + 768) · 7 ST-1448-27 · 8 Taiba statement · 9 States · 10 Dialogs · 11 Toasts · 12 Seed deltas + money ties · 13 Code map · 14 Conflicts · 15 Gaps · 16 Not read.

---

## 0. Frames and node ids (82 = 41 AR + 41 EN; all verified on the live page)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Tabs `1017:53` | Weekly | `1017:55` | `1024:6033` | `/finance?tab=weekly` (default) |
| | History | `1017:1058` | `1024:7444` | `/finance?tab=history` |
| | Refunds | `1017:1840` | `1024:8488` | `/finance?tab=refunds` |
| | Points & commissions | `1017:2544` | `1024:9487` | `/finance?tab=rules` |
| | Weekly 768 | `1017:3139` | `1024:10334` | |
| | Rules 768 | `1017:3836` | `1024:11195` | |
| Run `1019:2719` | ST-1448-28 · Wafeq (finance, step 2) | `1019:2721` | `1024:11816` | `/finance/settlements/ST-1448-28` |
| | Bank file & statements (step 3–4) | `1019:3166` | `1024:12531` | same, step state |
| | Approve (finance manager) | `1019:3623` | `1024:13264` | same |
| | Finance view (Approve disabled) | `1019:4059` | `1024:13980` | same, role = finance |
| | Transferred | `1019:4519` | `1024:14718` | same, after transfer |
| | ST-1448-27 detail | `1019:4958` | `1024:15438` | `/finance/settlements/ST-1448-27` |
| | Approve 768 | `1019:5341` | `1024:16102` | |
| Statement `1020:4647` | Taiba ST-1448-28 | `1020:4649` | `1024:16663` | `/finance/settlements/ST-1448-28/statements/PR-0009` |
| | Taiba 768 | `1020:5077` | `1024:17359` | |
| States `1020:5446` | Wafeq failed | `1020:5448` | `1024:17900` | run page, failure state |
| | History no results | `1020:5879` | `1024:18626` | History tab, search `ST-1448-35` |
| Overlays `1022:5783` | 12 dialogs / alerts | `1022:5992`…`1022:7528` | `1024:19406`…`1024:20016` | §10 |
| | 12 toasts | `1022:7686`…`1022:7928` | `1024:20083`…`1024:20270` | §11 |

Signed-in user per frame (sidebar card + header avatar): tabs, ST-1448-27, statement, no results = **Reem** «ريم الحربي · مشرفة عامة» «رح» / "Reem Al-Harbi · Super admin" "RH". Wafeq, Bank file, Finance view, Wafeq failed = **Majed** «ماجد القرني · المالية» «مق» / "Majed Al-Qarni · Finance" "MQ". Approve, Transferred, Approve 768 = **Hind** «هند السالم · المدير المالي» «هس» / "Hind Al-Salem · Finance manager" "HS". Sidebar Finance badge = **1** in every frame; the sidebar is never role-filtered in Figma (finance view still shows Banners, Notifications…).

Breadcrumbs: tabs «الرئيسية › المالية والتسويات» / "Home › Finance & settlements"; run and ST-27 add the id «… › ST-1448-28»; statement adds «كشف طيبة» / "Taiba statement".

---

## 1. Shared patterns on page 1002:3

| Figma part | Variant | Code (existing) |
|---|---|---|
| Tabs | `Tabs{Segmented, default}` reading order: التسوية الأسبوعية · سجل التسويات · المبالغ المستردة · النقاط والعمولات / Weekly settlement · Settlement history · Refunds · Points & commissions | page-top (`placeholder/routes.js` finance already has the 4 tab keys) |
| Tab end | `Button{Outline, sm}` `export` «صدّر» / "Export" → toast 11.11 (all 4 tabs) | page-top `export` |
| Weekly Primary | `Button{Default}` `arrow-swap-horizontal` «جهّز التسوية» / "Run settlement" → **navigates to the run page (Wafeq frame)** | routes.js uses `compactIcon: 'wallet-money'` → Figma 768 icon is **`arrow-swap-horizontal`** (§14.12) |
| 768 page top | Round Outline `more` (→ Export toast on tabs) + Round Default with the page's primary icon | page-top compact |
| Stat Card | 268×162, 4 per row 1440, 2 per row 768 (Weekly 768 keeps 2 only: Net + Completed payments), all `Trend=Neutral` | `nabdi/stat-card` |
| Filter bar | `Filter Bar{Desktop}`: search + ⌘K · Select · Select · Outline «مسح الفلاتر» `refresh` · count line (History, Refunds only) | `nabdi/filter-bar` |
| Table | `Table Row{Header/Row}` 60 px, last cell ⋯ `more` on every row | `nabdi/data-table` |
| Steps card | «خطوات التسوية · ST-1448-28» register: 5 steps, current = filled primary number, done = `tick-circle` marker, future = outline number; long connectors on the tab, short (29 px) on the run page; 768 run page shows **only the current label** (Approve & transfer) with ✓ markers | `flow/SettlementStepsCard` (`compactLabels`) |
| Record header card | 736×98: icon tile `arrow-swap-horizontal` (run) / `hospital` (statement), title + meta (meta starts with RLM, id LTR), Soft badge | `flow/SettlementHeaderCard`, `RecordHeaderCard` |
| Info rows card | label start, value end, 44 px rows | `flow/InfoCard` / `InfoRows` |
| Timeline «السجل» / "Activity" | 24 px dots: done `tick-circle`, current `clock`, future empty | `ops/ActivityTimelineCard` |
| Run item | icon tile 40 + title + meta + Outline sm action, or Success Soft «خلصت» / "Done" | `flow/RunItem`, `RunItemsCard` |
| Exception row / Report row | 78 px: icon tile 40 (`warning-2` / `danger` / `info-circle` / `message-text`) + title (Label 16) + meta (Body sm muted) + Outline sm action at the end (none on the info row) | `flow/RunItem` (same shape) |
| Alerts | Info, Success, Warning (`danger`), Destructive (`info-circle`), Default (Noof quote) | `ui/alert` |
| Role tooltip | DS Tooltip drawn open under the disabled Primary «يعتمدها المدير المالي» / "The finance manager approves this" | `flow/RoleBlocked` / page-top `disabledReason` |
| Dialog 512 / Alert 440 / Toast 360 | as Wave 4 (AR toast 360×76, EN 360×68; all toasts `Tone=Success`, `tick-circle`, auto-dismiss 1.6 s in the prototype) | `nabdi/responsive-dialog`, `ui/alert-dialog`, `nabdi/notify.js` |

Layout of run / ST-27 / statement pages (1440): **Main 736 (start side) + Side 360**, gap 24, no tabs; the action group sits on the end side of the Tabs row. 768: one column, Main cards first, then the Side cards.

---

## 2. Weekly — `/finance?tab=weekly` (AR `1017:55` · EN `1024:6033`; 768 `1017:3139` / `1024:10334`)

### 2.1 Page top
Primary «جهّز التسوية» / "Run settlement" (`arrow-swap-horizontal`) → run page (proto → `1019:2721` Wafeq; 768 Round → `1019:5341` Approve 768, a prototype shortcut). Tab end «صدّر» / "Export" → toast 11.11. Auditor: «شوف التسوية» (already in routes.js; not drawn).

### 2.2 Stats (reading order)

| # | Label AR / EN | Value AR / EN | Caption AR / EN | Icon |
|---|---|---|---|---|
| 1 | المدفوعات المكتملة / Completed payments | 1,642,380 ر.س / SAR 1,642,380 | 26 مزود · من 4 رجب / 26 providers · since 4 Rajab | `wallet-money` |
| 2 | عمولة نبضي مع الضريبة / Nabdi commission incl. VAT | 174,639 ر.س | منها ضريبة 22,779 ر.س / **VAT SAR 22,779** | `percentage-square` |
| 3 | رسوم الدفع مع الضريبة / Payment fees incl. VAT | 47,218.43 ر.س | يتحمّلها المزود / Paid by the provider | `card` |
| 4 | صافي للمزودين / Net to providers | 1.41 مليون ر.س / SAR 1.41M | بالضبط 1,411,102.57 ر.س / Exactly SAR 1,411,102.57 | `empty-wallet` |

All four are **computed from the store** (live totals, §12.3), not aggregates. 768 keeps only #4 then #1 (reading order Net, Completed payments).

### 2.3 Card · Run steps
Title «خطوات التسوية · ST-1448-28» / "Settlement steps · ST-1448-28". Steps: الاستثناءات · قيود وافق · ملف البنك · الكشوف · اعتماد وتحويل / Exceptions · Wafeq entries · Bank file · Statements · Approve & transfer; current = 1. Note line: «الأسبوع من 4 لين 10 رجب · ينقفل السبت 10 رجب 11:59 م · نحوّل الأحد 11 رجب (20 ديسمبر)» / "Week 4–10 Rajab · closes Sat 10 Rajab 11:59 pm · transfer Sun 11 Rajab (20 Dec)". 768: number markers only, label only on step 1.

### 2.4 Card · Exceptions «استثناءات لازم تنحل قبل الأحد» / "Exceptions to clear before Sunday"

| Icon | Title AR / EN | Meta AR / EN | Action |
|---|---|---|---|
| `warning-2` | مركز توازن للعلاج الطبيعي: الآيبان الجديد ما تأكّد / Tawazun Physiotherapy: new IBAN not confirmed | نوقف تحويل 32,880 ر.س لين يأكّده البنك / We hold SAR 32,880 until the bank confirms it | «راسل المزود» / "Message provider" `message-text` → dialog 10.6 |
| `danger` | مختبرات دقة: معترضين على خصم 180 ر.س / Diqqa Labs: disputing a SAR 180 deduction | استرداد الزيارة HC-3316 المتأخرة · التذكرة مفتوحة / Refund for late visit HC-3316 · ticket open | «افتح التذكرة» / "Open ticket" `message-question` → `/bookings/tickets/NB-T-2310` (not wired in Figma) |
| `info-circle` | صيدلية دار الدواء: الرصيد بالسالب 240 ر.س / Dar Al-Dawa Pharmacy: balance SAR −240 | المرتجعات أكثر من المبيعات هالأسبوع · ينتقل للأسبوع الجاي / Returns exceed sales this week · carried to next week | none |

### 2.5 Table (columns reading order: المزود · المدفوعات · الخصومات · الوضع · الصافي · ⋯ / Provider · Payments · Deductions · Status · Net)

| Row | Provider AR / EN | Meta AR («‏عمولة ‪10%‬ · …») / EN | Payments | Deductions | Badge AR / EN | Net |
|---|---|---|---|---|---|---|
| PR-0009 | مستشفى طيبة التخصصي / Taiba Specialist Hospital | عمولة 10% · استرداد RF-0912 / 10% commission · refund RF-0912 | 214,600 | 32,648.75 | **Success** جاهز / Ready | 181,951.25 |
| PR-0017 | مستشفى رواء التخصصي / Rawa Specialist Hospital | عمولة 10% · استرداد RF-0908 | 168,250 | 25,535.94 | Success جاهز | 142,714.06 |
| PR-0040 | صيدليات الريحان الطبية / Al Rayhan Pharmacies | عمولة 5% · استرداد RF-0915 | 52,180 | 4,562.52 | Success جاهز | 47,617.48 |
| PR-0128 | مركز توازن للعلاج الطبيعي / Tawazun Physiotherapy Centre | عمولة 10% · آيبان جديد / new IBAN | 38,400 | 5,520 | **Warning** موقوف / On hold | 32,880 |
| PR-0146 | مختبرات دقة الطبية / Diqqa Medical Labs | عمولة 10% · فيه اعتراض / disputed | 24,960 | 3,768 | **Warning** عليه اعتراض / Disputed | 21,192 |
| PR-0143 | صيدلية دار الدواء / Dar Al-Dawa Pharmacy | عمولة 5% · مرتجعات / returns | 3,150 | 3,390 | **Secondary (outline muted)** ينتقل للجاي / Carried over | ‎−240‎ |

Show more «اعرض 20 مزود زيادة» / "Show 20 more providers" (`arrow-down-2`); 768 shows 4 cards → «اعرض 22 مزود زيادة» / "Show 22 more providers" (= 26 − shown, computed). Row Taiba → statement page (only wired row; 768 card Taiba → statement 768).

768 cards (320×248, 2 per row): name + meta + Badge, icon tile `hospital`, Separator, 3 icon lines `wallet-money` payments · `money` deductions · `empty-wallet` net, bottom Spacer. Order (reading): Taiba, Rawa / Al Rayhan, Tawazun.

---

## 3. History — `/finance?tab=history` (AR `1017:1058` · EN `1024:7444`)

Filter bar: search «دوّر برقم التسوية أو المزود» / "Search by settlement no. or provider" · Select «1448» · Select «كل الأوضاع» / "All statuses" · «مسح الفلاتر» · count «28 تسوية في 1448» / "28 settlements in 1448".

Stats (reading order):

| Label | Value | Caption | Icon |
|---|---|---|---|
| آخر تحويل / Last transfer | 1.30 مليون ر.س / SAR 1.30M | بالضبط 1,296,415.80 ر.س · 4 رجب / Exactly SAR 1,296,415.80 · 4 Rajab | `arrow-swap-horizontal` |
| حوّلنا في 1448 / Transferred in 1448 | 32.4 مليون ر.س / SAR 32.4M | 27 تسوية / 27 settlements | `wallet-money` |
| وقت وصول التحويل / Transfer arrival | يوم عمل / 1 working day | من سجل البنك / **From bank records** | `clock` |
| قيود وافق / Wafeq entries | 27 من 27 / 27 of 27 | كلها مرحّلة / All posted | `tick-circle` |

After the demo transfers ST-1448-28: Last transfer → 1,378,462.57 · 11 Rajab, Transferred in 1448 +1.378M → 28 settlements, Wafeq 28 of 28 (computed on top of `aggregates.finance.history`).

Table columns (reading): التسوية · المدفوعات · التحويل · الوضع · الصافي / Settlement · Payments · Transfer · Status · Net. Settlement cell = id + meta «‏من 26 جمادى الآخرة لين 3 رجب · 25 مزود» / "26 Jumada II – 3 Rajab · 25 providers".

| Row | Meta AR / EN | Payments | Transfer AR / EN | Badge | Net |
|---|---|---|---|---|---|
| ST-1448-27 | من 26 جمادى الآخرة لين 3 رجب · 25 مزود / 26 Jumada II – 3 Rajab · 25 providers | 1,528,940 | الأحد 4 رجب / Sun 4 Rajab | Success حوّلناها / Transferred | 1,296,415.80 |
| ST-1448-26 | من 19 لين 25 جمادى الآخرة · 25 مزود / 19–25 Jumada II · 25 providers | 1,471,205 | الأحد 26 جمادى الآخرة | Success | 1,248,930.40 |
| ST-1448-25 | من 12 لين 18 جمادى الآخرة · 24 مزود | 1,402,660 | الأحد 19 جمادى الآخرة | Success | 1,190,822.15 |
| ST-1448-24 | من 5 لين 11 جمادى الآخرة · 24 مزود | 1,385,100 | الأحد 12 جمادى الآخرة | Success | 1,176,410.60 |

Seed rows match ✓. ST-1448-28 (open) is **not** in the History list. Show more «اعرض تسويات أقدم» / "Show older settlements". Row ST-1448-27 → `/finance/settlements/ST-1448-27` (only wired row).

---

## 4. Refunds — `/finance?tab=refunds` (AR `1017:1840` · EN `1024:8488`)

Filter bar: «دوّر برقم الاسترداد أو المريض» / "Search by refund no. or patient" · Select «هالشهر» / "This month" · Select «كل المستويات» / "All levels" · Clear · count «38 استرداد في رجب» / "38 refunds in Rajab".

Stats (reading order):

| Label | Value | Caption | Icon | Source |
|---|---|---|---|---|
| بانتظار موافقة / Waiting for approval | 3 | اثنين عند المالية وواحد عند المدير المالي / 2 with finance, 1 with the finance manager | `timer-1` | store (RF-0912, RF-0916 finance; RF-0914 manager) |
| مستردة هالأسبوع / Refunded this week | 9,420 ر.س | 14 استرداد / 14 refunds | `money` | must equal run «المبالغ المستردة» (§12) |
| على المزودين / Charged to providers | 6,180 ر.س | تنخصم من تسوياتهم / **Deducted from settlements** | `hospital` | conflict §14.3 |
| تلقائي / Automatic | 41% | المزود ألغى أو ما حضر / Provider cancelled or no-show | `refresh` | aggregates |

Table columns (reading): الاسترداد · المستوى · على مين · الوضع · المبلغ / Refund · Level · Charged to · Status · Amount. Refund cell = reason + «‏RF-xxxx · patient».

| Row | Reason AR / EN | Patient | Level | Charged to AR / EN | Badge AR / EN | Amount |
|---|---|---|---|---|---|---|
| RF-0912 | استرداد جزئي لزيارة منزلية / Partial refund for a home visit | نورة العتيبي | المالية / Finance | مستشفى طيبة / Taiba Hospital | بانتظار المالية / Waiting for finance | 1,800 |
| RF-0914 | عملية ما تمّت بعد الدفع / Procedure not done after payment | فيصل الدوسري | المدير المالي / Finance manager | مستشفى رواء / Rawa Hospital | بانتظار المدير المالي / **With manager** | 2,600 |
| RF-0915 | صنف ما وصل / **Item missing** | نورة العتيبي | الدعم / Support | صيدليات الريحان / Al Rayhan Pharmacies | اعتمده الدعم / Approved by support | 62 |
| RF-0908 | المزود ألغى الموعد / Provider cancelled | عبدالرحمن الزهراني | تلقائي / Automatic | مستشفى رواء | تلقائي / Automatic | 1,350 |
| RF-0906 | المريض ما عجبه العلاج / **Patient unhappy with treatment** | خالد المطيري | المالية | نبضي / Nabdi | مرفوض / Declined | 450 |

(Badge tones were not captured per row; use Wave 4's refund status tones.) No Show more. Below the table: Info Alert «سلّم الموافقات: الدعم لين 500 ر.س، المالية لين 2,000 ر.س، وفوقها المدير المالي. لو المزود غلطان ينخصم المبلغ من تسويته.» / "Approval ladder: support up to SAR 500, finance up to SAR 2,000, the finance manager above. If the provider was at fault, the amount comes off their settlement." Rows → `/bookings/refunds/[id]` (not wired in Figma, a code link).

---

## 5. Points & commissions — `/finance?tab=rules` (AR `1017:2544` · EN `1024:9487`; 768 `1017:3836` / `1024:11195`)

Stats (reading order):

| Label | Value | Caption | Icon |
|---|---|---|---|
| التزام النقاط / Points liability | **386,240 ر.س / SAR 386,240** | عند 41,280 مستخدم / Held by 41,280 users | `gift` |
| نقاط انصرفت هالشهر / Points redeemed this month | 52,610 | من 1 رجب / Since 1 Rajab | `ticket-discount` |
| عمولة هالأسبوع / Commission this week | 151,860 ر.س | قبل الضريبة / Before VAT | `percentage-square` |
| بلاغات برّا نبضي / Off-Nabdi reports | 3 | جديدة هالأسبوع / New this week | `message-text` |

Rules row (equal height 342; 1440 reading order: Loyalty points · Commissions; 768: Loyalty points first):

**Card «نقاط الولاء» / "Loyalty points"** + Outline sm «عدّل» / "Edit" (`edit-2`-style icon start) → dialog 10.7

| Label | Value AR / EN |
|---|---|
| الكسب / Earn | ‪2%‬ من كل دفعة / 2% of every payment |
| قيمة النقطة / Point value | **نقطة = 1 ر.س / 1 point = SAR 1** → code: «نقطة = 0.05 ر.س» (lead decision, §14.1) |
| الصلاحية / Valid for | 12 شهر من الكسب / 12 months from earning |
| التزام النقاط الحين / Points liability now | **386,240 ر.س / SAR 386,240** (§14.1) |
| تنتهي هالشهر / Expiring this month | 18,420 نقطة / 18,420 points |

**Card «العمولات» / "Commissions"** + «عدّل» → dialog 10.9

| Label | Value |
|---|---|
| المراكز والمستشفيات / Centres and hospitals | ‪10%‬ |
| الصيدليات / Pharmacies | ‪5%‬ |
| أول حجز للمريض عند المزود / Patient’s first booking with a provider | ‪15%‬ |
| الخدمات الإضافية / Add-on services | ‪5%‬ |
| نافذة الإحالة / Referral window | 6 شهور لكل مريض / 6 months per patient |
| عمولة الجمعيات / Charity commission | مقفلة إلا لو فعّلناها للجمعية / Off unless set per charity |

Reports row (equal height 356; 1440 reading order: Off-Nabdi reports 676 · Change log 420; 768: reports then change log):

**Card «بلاغات برّا نبضي (من رسائل نوف)» / "Off-Nabdi reports (from Noof follow-ups)"** — rows, icon `message-text`, Outline sm «راجع» / "Review" → dialog 10.11 (all three open the same Fahad dialog):

| Title AR / EN | Meta AR / EN |
|---|---|
| فهد العنزي راجع مركز توازن برّا نبضي / Fahad Al-Anazi visited Tawazun outside Nabdi | ردّ على رسالة المتابعة · 6 رجب · جلسة علاج طبيعي / Replied to the follow-up · 6 Rajab · physio session |
| منيرة السبيعي دفعت لمستشفى طيبة كاش / Munira Al-Subaie paid Taiba Hospital in cash | قالت لنوف إن الدكتور طلب الدفع بالعيادة · 5 رجب / Told Noof the doctor asked for payment at the clinic · 5 Rajab |
| سلمان الحربي كمّل علاجه مع نفس الطبيب / Salman Al-Harbi continued with the same doctor | داخل نافذة الإحالة (شهرين من أول حجز) · 3 رجب / Inside the referral window (2 months from first booking) · 3 Rajab |

**Card «سجل التغييرات» / "Change log"** — timeline, all done (`tick-circle`):
1. عمولة الصيدليات من 4% إلى 5% · يطبّق من 1 جمادى الآخرة 1448 · هند السالم / Pharmacy commission 4% → 5% · Applies from 1 Jumada II 1448 · Hind Al-Salem
2. صلاحية النقاط من 6 إلى 12 شهر · يطبّق من 1 ربيع الآخر 1448 · هند السالم / Points validity 6 → 12 months · Applies from 1 Rabi II 1448 · Hind Al-Salem
3. نافذة الإحالة من 3 إلى 6 شهور · يطبّق من 1 صفر 1448 · ريم الحربي / Referral window 3 → 6 months · Applies from 1 Safar 1448 · Reem Al-Harbi

Then Outline (default size, full width) «شوف سجل التدقيق» / "View audit log" (`shield-tick`-style icon) → `/settings/audit` (Wave 9; code link) and caption «أي تغيير يطبّق على الدفعات الجديدة بس، ويتسجّل باسم اللي غيّره.» / "Every change applies to new payments only and is logged under who made it." New rule changes from 10.7/10.9 prepend a step here (scheduled, not done: see §15).

---

## 6. Settlement run ST-1448-28 — `/finance/settlements/ST-1448-28`

Common to all run frames:
- **Header card**: «تسوية الأسبوع من 4 لين 10 رجب» / "Settlement for 4–10 Rajab"; meta «‏ST-1448-28 · من 13 لين 19 ديسمبر 2026 · 26 مزود» / "ST-1448-28 · 13–19 Dec 2026 · 26 providers"; badge by state: Info «قيد التشغيل» / "Running" (steps 1–4), Warning «بانتظار الاعتماد» / "Waiting for approval" (step 5), Success «حوّلناها» / "Transferred", Destructive «ما رحّلنا» / "Not posted" (Wafeq failed).
- **Side · Card «ملخص الأسبوع» / "Week summary"**: المدفوعات المكتملة / Completed payments 1,642,380 · عمولة نبضي مع الضريبة / Nabdi commission incl. VAT 174,639 · رسوم الدفع مع الضريبة / Payment fees incl. VAT 47,218.43 · المبالغ المستردة / Refunds 9,420 · الصافي للمزودين / Net to providers 1,411,102.57.
- **Side · Card «السجل» / "Activity"** (5 steps, texts per state below).
- **Main**: header → (role / error / done Alert) → steps card → state card.

### 6.1 Step 2 · Wafeq (AR `1019:2721` · EN `1024:11816`, Majed)
- Primary «رحّل القيود لوافق» / "Post to Wafeq" (`arrow-swap-horizontal`-type icon start) → dialog 10.1.
- Steps: 1 ✓, 2 current.
- **Card «قيود وافق · 6 أسطر» / "Wafeq entries · 6 lines"** (info rows):

| Label AR / EN | Amount |
|---|---|
| مدين · مقاصة بوابات الدفع (MyFatoorah وTamara) / Debit · payment gateway clearing (MyFatoorah and Tamara) | 1,642,380 |
| دائن · مستحقات المزودين / Credit · payable to providers | 1,411,102.57 |
| دائن · إيراد عمولة نبضي / Credit · Nabdi commission revenue | 151,860 |
| دائن · ضريبة المخرجات على العمولة / Credit · output VAT on commission | 22,779 |
| دائن · رسوم الدفع مع ضريبتها / Credit · payment fees with VAT | 47,218.43 |
| دائن · مبالغ مستردة للمرضى / Credit · refunds to patients | 9,420 |

  Success Alert «المدين يساوي الدائن: 1,642,380 ر.س. الشركة في وافق «نبضي للخدمات الصحية».» / "Debit equals credit: SAR 1,642,380. Wafeq company: Nabdi Health Services." Balances ✓ (credits sum to 1,642,380.00).
- Activity: ✓ انقفل الأسبوع · «السبت 10 رجب 11:59 م · تلقائي» / Week closed · "Sat 10 Rajab 11:59 pm · automatic" — ✓ راجعنا الاستثناءات · «موقوف واحد وواحد ينتقل للجاي · ماجد القرني» / Exceptions reviewed · "1 on hold, 1 carried over · Majed Al-Qarni" — **current** ترحيل قيود وافق · «الأحد 11 رجب» / Post Wafeq entries · "Sun 11 Rajab" — ملف البنك والكشوف · «المالية» / Bank file and statements · "Finance" — اعتماد وتحويل · «المدير المالي» / Approve & transfer · "Finance manager".

### 6.2 Steps 3–4 · Bank file & statements (AR `1019:3166` · EN `1024:12531`, Majed)
- Primary «أرسل للاعتماد» / "Send for approval" → toast 11.4 → Finance view.
- Steps: 1–2 ✓, 3 current.
- **Card «ملف البنك والكشوف» / "Bank file and statements"** (run items):
  1. done `tick-circle` «قيود وافق رحّلناها» / "Wafeq entries posted" · «‏JV-1448-0928 · 6 أسطر · 6:42 ص» / "JV-1448-0928 · 6 lines · 6:42 am" · Badge «خلصت» / "Done".
  2. `document-download` «ملف تحويلات البنك» / "Bank transfer file" · «24 تحويل · 1,378,462.57 ر.س · مركز توازن موقوف» / "24 transfers · SAR 1,378,462.57 · Tawazun on hold" · Outline sm «صدّر ملف البنك» / "Export bank file" → dialog 10.3.
  3. `send-2` «كشوف المزودين» / "Provider statements" · «26 كشف · بوابة المزود والبريد» / "26 statements · provider portal and email" · Outline sm «أرسل الكشوف» / "Send statements" → dialog 10.4.
  (Items 2–3 flip to «خلصت» after their dialogs: not drawn, §15.)
- Activity: ✓ انقفل الأسبوع · ✓ راجعنا الاستثناءات · «ماجد القرني» — ✓ رحّلنا قيود وافق · «‏JV-1448-0928 · 6:42 ص» / Wafeq entries posted · "JV-1448-0928 · 6:42 am" — **current** ملف البنك والكشوف · «المالية» — اعتماد وتحويل · «المدير المالي».

### 6.3 Step 5 · Approve (AR `1019:3623` · EN `1024:13264`, Hind)
- Action group (reading): Primary «اعتمد وحوّل» / "Approve & transfer" (`tick-circle`) → alert 10.5 · Tab end Outline sm «حمّل ملف البنك» / "Download bank file" (`document-download`) → toast 11.2.
- Steps: 1–4 ✓, 5 current.
- **Card «التحويل» / "Transfer"**:

| Label AR / EN | Value AR / EN |
|---|---|
| المبلغ اللي بنحوّله / Amount to transfer | 1,378,462.57 ر.س |
| عدد التحويلات / Transfers | 24 مزود / 24 providers |
| من حساب نبضي / From Nabdi account | الراجحي · اللي آخره 0091 / Al Rajhi · ending 0091 |
| ملف البنك / Bank file | `NB-BF-1448-28` |
| موقوف / On hold | مركز توازن · 32,880 ر.س لين يتأكّد الآيبان / Tawazun · SAR 32,880 until the IBAN is confirmed |
| ينتقل للأسبوع الجاي / Carried to next week | صيدلية دار الدواء · ‎−240‎ ر.س / Dar Al-Dawa Pharmacy · SAR −240 |

- Activity: ✓ رحّلنا قيود وافق · «‏JV-1448-0928 · 6:42 ص» — ✓ صدّرنا ملف البنك · «‏NB-BF-1448-28 · 24 تحويل · 7:05 ص» / Bank file exported · "NB-BF-1448-28 · 24 transfers · 7:05 am" — ✓ أرسلنا الكشوف · «26 مزود · البوابة والبريد · 7:10 ص» / Statements sent · "26 providers · portal and email · 7:10 am" — **current** بانتظار اعتماد المدير المالي · «هند السالم» / Waiting for the finance manager · "Hind Al-Salem" — يوصل للمزودين · «خلال يوم عمل» / Reaches providers · "Within 1 working day". (The activity list scrolls: the week-closed / exceptions steps drop off once 5 rows are reached.)

### 6.4 Finance view (AR `1019:4059` · EN `1024:13980`, Majed)
Same as 6.3, plus:
- Primary «اعتمد وحوّل» **State=Disabled**; Tooltip drawn open under it: «يعتمدها المدير المالي» / "The finance manager approves this". Tab end «حمّل ملف البنك» stays enabled.
- Info Alert between header and steps: «الاعتماد والتحويل عند المدير المالي. أرسلنا لهند السالم تنبيه.» / "Approval and transfer sit with the finance manager. We alerted Hind Al-Salem."
- Transfer card height 408 (vs 474): same rows.
Code: `settlement.approve` = `['financeManager']` only → **super admin also sees it disabled** with the same tooltip (brief: "only the finance manager approves or transfers").

### 6.5 Transferred (AR `1019:4519` · EN `1024:14718`, Hind)
- Tab end only: «حمّل التقرير» / "Download report" (`document-download`) → toast 11.11 (Export ready; file name should be a settlement report, §15).
- Success Alert: «حوّلنا 1,378,462.57 ر.س لـ 24 مزود الأحد 11 رجب 10:05 ص · مرجع البنك TRF-1448-28-0091» / "We transferred SAR 1,378,462.57 to 24 providers on Sun 11 Rajab 10:05 am · bank ref TRF-1448-28-0091".
- Steps all ✓. Transfer card as 6.3.
- Activity: ✓ رحّلنا قيود وافق · «‏JV-1448-0928 · 6:42 ص» — ✓ صدّرنا ملف البنك · «‏NB-BF-1448-28 · 7:05 ص» / "NB-BF-1448-28 · 7:05 am" — ✓ أرسلنا الكشوف · «26 مزود · 7:10 ص» / "26 providers · 7:10 am" — ✓ اعتمدتها هند السالم وحوّلناها · «10:05 ص · في سجل التدقيق» / Approved by Hind Al-Salem and transferred · "10:05 am · in the audit log" — **current** يوصل للمزودين · «خلال يوم عمل».

### 6.6 Approve 768 (AR `1019:5341` · EN `1024:16102`)
Round Primary `tick-circle` → alert 10.5; Round ⋯ `more` → **toast 11.2 directly** (Download bank file; the ⋯ menu is not drawn). One column: Header → Steps (only label «اعتماد وتحويل» on the current step, ✓ markers) → Transfer → Week summary → Activity.

### 6.7 Run reachability on Thursday (lead question)
Frames are dated **Sun 11 Rajab** (week closes Sat 10 Rajab 11:59 pm); the demo clock is **Thu 8 Rajab 4:30 pm** and must not move (brief §6a). Proposal:
- «جهّز التسوية» on Thursday opens the run page (as the prototype does) and the run is a **rehearsal of the Sunday run**: the run keeps `transferOn = Sun 11 Rajab`; every run event is stamped with the run day + the drawn times (close Sat 10 Rajab 23:59 automatic, exceptions reviewed by the acting admin, JV 6:42, bank file 7:05, statements 7:10, transfer 10:05), not `DEMO_NOW`. The Weekly tab keeps live totals until the run freezes them.
- Step 1 (exceptions) is the Weekly tab itself; pressing «جهّز التسوية» marks it done («راجعنا الاستثناءات», actor = current admin) and lands on step 2. Tawazun becomes `held`, Dar Al-Dawa `carried`; Diqqa's dispute does **not** block (Figma transfers Diqqa's 21,192 to 24 providers = 26 − Tawazun − Dar) → seed `exceptions[1].blocking` must be `false`.
- Once the run is frozen (after Wafeq posting), later refund changes (e.g. a RF-0912 decline) go to next week, not into the posted JV (§12.4).
- Alternative (if the user prefers): gate «جهّز التسوية» until Sat 10 Rajab with a tooltip and seed a second, already-running moment via `?moment=run`. Not recommended: the brief wants the run reachable today.

---

## 7. ST-1448-27 detail (AR `1019:4958` · EN `1024:15438`, Reem)

- Tab end «حمّل التقرير» / "Download report" → toast 11.11. No Primary.
- Header: «تسوية الأسبوع من 26 جمادى الآخرة لين 3 رجب» / "Settlement for 26 Jumada II – 3 Rajab"; meta «‏ST-1448-27 · من 6 لين 12 ديسمبر 2026 · 25 مزود» / "ST-1448-27 · 6–12 Dec 2026 · 25 providers"; Success «حوّلناها».
- **No steps card.** Main: Card «التحويل» (height 538): المحوّل / Transferred 1,296,415.80 · عدد التحويلات / Transfers 25 مزود · من حساب نبضي الراجحي · اللي آخره 0091 · مرجع البنك / Bank reference `TRF-1448-27-0091` · قيد وافق / Wafeq entry `JV-1448-0915`.
- Side: Week summary 1,528,940 · 162,587 · 43,957.03 · 25,980.17 · 1,296,415.80 (ties: 1,528,940 − 162,587 − 43,957.03 − 25,980.17 = 1,296,415.80 ✓; commission 141,380 + VAT 21,207; fees 38,223.50 = 2.5% + VAT 5,733.53 → 43,957.03 ✓).
- Activity (all ✓, 4 steps): رحّلنا قيود وافق · «‏JV-1448-0915 · الأحد 4 رجب 6:38 ص» / "JV-1448-0915 · Sun 4 Rajab 6:38 am" — صدّرنا ملف البنك وأرسلنا الكشوف · «25 مزود · 7:02 ص» / Bank file exported, statements sent · "25 providers · 7:02 am" — اعتمدتها هند السالم وحوّلناها · «9:48 ص» — وصلت للمزودين · «الاثنين 5 رجب» / Reached providers · "Mon 5 Rajab".
- Other history rows (26/25/24) reuse this layout with their own numbers (not drawn).

---

## 8. Taiba statement — `/finance/settlements/ST-1448-28/statements/PR-0009` (AR `1020:4649` / 768 `1020:5077` · EN `1024:16663` / `1024:17359`)

- Action group (reading): Primary «أرسل الكشف» / "Send statement" (`send-2`) → dialog 10.12 · Tab end «حمّل PDF» / "Download PDF" (`document-download`) → toast 11.12. 768: Round `send-2` + Round ⋯ `more` (→ PDF toast directly).
- Header: icon `hospital`, «كشف مستشفى طيبة التخصصي» / "Taiba Specialist Hospital statement", meta «‏ST-1448-28 · من 4 لين 10 رجب · 412 دفعة مكتملة» / "ST-1448-28 · 4–10 Rajab · 412 completed payments", Success «جاهز» / "Ready".
- **Card «المدفوعات حسب الخدمة» / "Payments by service"**: الكشف والعيادات · 286 دفعة / Clinics · 286 payments 128,400 · الرعاية المنزلية · 74 زيارة / Home care · 74 visits 54,900 · الأشعة والمختبر · 52 طلب / Imaging and lab · 52 orders 31,300 · المجموع / Total 214,600 (ties ✓, 412 ✓).
- **Card «الخصومات» / "Deductions"**: عمولة نبضي · ‪10%‬ / Nabdi commission · 10% 21,460 · ضريبة على العمولة · ‪15%‬ / VAT on commission · 15% 3,219 · رسوم الدفع · ‪2.5%‬ / Payment fees · 2.5% 5,365 · ضريبة على الرسوم · ‪15%‬ / VAT on fees · 15% 804.75 · استرداد RF-0912 · غلطة المزود / Refund RF-0912 · provider at fault 1,800 · مجموع الخصومات / Total deductions 32,648.75.
- **Card «الصافي» / "Net"**: الصافي للمزود / Net to provider 181,951.25 · يتحوّل إلى / Paid to الراجحي · اللي آخره 4417 / Al Rajhi · ending 4417 · موعد التحويل / Transfer date الأحد 11 رجب (20 ديسمبر) / Sun 11 Rajab (20 Dec).
- Side · **Card «المزود» / "Provider"**: الاسم / Name مستشفى طيبة التخصصي · السجل التجاري / CR no. `1010458821` · الرقم الضريبي / VAT no. `300458821700003` · العمولة في العقد / Contract commission ‪10%‬ · الآيبان / IBAN «متأكَّد · اللي آخره 4417» / "Verified · ending 4417".
- Side · **Card «الكشف» / "Statement"** timeline: ✓ جهّزناه تلقائي · «الخميس 8 رجب · مسودة» / Prepared automatically · "Thu 8 Rajab · draft" — **current** يتحدّث لين ينقفل الأسبوع · «السبت 10 رجب 11:59 م» / Updates until the week closes · "Sat 10 Rajab 11:59 pm" — نرسله مع التسوية · «بوابة المزود والبريد» / Sent with the settlement · "Provider portal and email".
- 768 order: Header → Payments → Deductions → Net → Provider → Statement.
- Live: if RF-0912 is declined (Wave 4), the RF-0912 row disappears and totals become 30,848.75 / **183,751.25** (§12.4). Other providers' statements use the same layout from their line (the per-service split is drawn for Taiba only, §15).

---

## 9. States

### 9.1 Wafeq failed (AR `1020:5448` · EN `1024:17900`, Majed)
- Primary «جرّب مرة ثانية» / "Try again" (`refresh`) → dialog 10.2 Posting (retry).
- Header badge **Destructive** «ما رحّلنا» / "Not posted".
- Destructive Alert (`info-circle`): «وافق ما ردّ، وما رحّلنا ولا قيد. التسوية ما تتأثر، جرّب بعد دقايق.» / "Wafeq didn’t respond and no entries were posted. The settlement is safe, try again in a few minutes."
- Steps: 1 ✓, 2–5 numbers (step 2 not marked current). Wafeq card + Success "balanced" alert as 6.1 (height 408). Activity as 6.1.
- Nothing in the prototype leads into this frame (§15: how to trigger).

### 9.2 History no results (AR `1020:5879` · EN `1024:18626`)
Search filled «‏ST-1448-35» (EN also starts with RLM, a Figma slip), count line «ما فيه نتائج للبحث» / "No results for this search"; stats unchanged; DS Empty: «ما لقينا تسوية بهالبحث» / "No settlement matches this search" · «تأكّد من رقم التسوية، أو دوّر باسم المزود.» / "Check the settlement number, or search by provider name." · Outline «امسح البحث» / "Clear search" (`refresh`).

---

## 10. Dialogs (section `1022:5783`; AR ids / EN ids). All dialogs: Close Ghost sm `nabdi-x`; footer Secondary «إلغاء» / "Cancel" + Primary. Alerts: «رجوع» / "Back" + Primary.

### 10.1 Post to Wafeq — Dialog 512 · AR `1022:5992` · EN `1024:19406`
| Part | AR | EN |
|---|---|---|
| Title / description | ترحّل القيود لوافق؟ · ‏ST-1448-28 · من 4 لين 10 رجب | Post entries to Wafeq? · ST-1448-28 · 4–10 Rajab |
| Input **disabled** · الشركة في وافق / Wafeq company | نبضي للخدمات الصحية | Nabdi Health Services |
| Date Field (Hijri, filled) · تاريخ القيد / Entry date + Gregorian under | الأحد 11 رجب 1448 · 20 ديسمبر 2026 | Sun 11 Rajab 1448 · 20 Dec 2026 |
| Info Alert | 6 أسطر، والمدين يساوي الدائن: 1,642,380 ر.س. القيد يطلع في وافق باسمك. | 6 lines, debit equals credit: SAR 1,642,380. The entry shows in Wafeq under your name. |
| Buttons | إلغاء · **رحّل القيود** | Cancel · **Post entries** |
→ swaps to 10.2.

### 10.2 Posting — Dialog 512 (progress, no footer) · AR `1022:6250` · EN `1024:19471`
Title «نرحّل القيود لوافق…» / "Posting entries to Wafeq…"; description «لا تقفل الصفحة، ياخذ أقل من دقيقة.» / "Keep this page open, it takes under a minute."; Progress bar (4 of 6 drawn); caption «4 من 6 أسطر · مقاصة بوابات الدفع ومستحقات المزودين خلصت» / "4 of 6 lines · gateway clearing and provider payables done". Close button drawn. After 1.6 s → toast 11.1 → navigate to Bank file frame. Code: animate 1…6 lines (caption text for other counts not drawn, §15).

### 10.3 Export bank file — Dialog 512 · AR `1022:6336` · EN `1024:19492`
| Part | AR | EN |
|---|---|---|
| Title / description | صدّر ملف البنك · ‏ST-1448-28 · 24 تحويل | Export bank file · ST-1448-28 · 24 transfers |
| Input disabled · من حساب / From account | الراجحي · حساب نبضي اللي آخره 0091 | Al Rajhi · Nabdi account ending 0091 |
| Select · صيغة الملف / File format | تحويلات جماعية (SARIE) | Bulk transfers (SARIE) |
| Warning Alert (`danger`) | مركز توازن مستبعد (32,880 ر.س) لين يتأكّد الآيبان، ونضيفه للأسبوع الجاي. | Tawazun is left out (SAR 32,880) until the IBAN is confirmed; we add it next week. |
| Caption | المجموع 1,378,462.57 ر.س. الملف يترفع لبوابة الراجحي للشركات. | Total SAR 1,378,462.57. The file is uploaded to Al Rajhi business banking. |
| Buttons | إلغاء · **صدّر الملف** | Cancel · **Export file** |
→ toast 11.2.

### 10.4 Send statements — Dialog 512 · AR `1022:6463` · EN `1024:19554`
Title «أرسل كشوف المزودين» / "Send provider statements"; description «26 كشف · كل مزود يشوف كشفه بس» / "26 statements · each provider sees only theirs"; label «أرسلها عبر» / "Send by"; channels (Choice Row Checkbox, reading order) **بوابة المزود ✓ · البريد ✓ · واتساب ☐** / Provider portal ✓ · Email ✓ · WhatsApp ☐; caption «الكشف فيه المدفوعات والخصومات والصافي وموعد التحويل.» / "The statement lists payments, deductions, net and transfer date."; buttons إلغاء · **أرسل الكشوف** / Send statements → toast 11.3.

### 10.5 Approve & transfer — AlertDialog 440 · AR `1022:6733` · EN `1024:19623`
- Title: «تعتمد تحويل 1,378,462.57 ر.س لـ 24 مزود؟» / "Approve transferring SAR 1,378,462.57 to 24 providers?"
- Description: «يطلع من حساب نبضي في الراجحي (اللي آخره 0091) ويوصل للمزودين خلال يوم عمل. مركز توازن موقوف لين يتأكّد الآيبان. بعد الاعتماد ما ينلغى، ويتسجّل في سجل التدقيق باسمك.» / "It leaves Nabdi’s Al Rajhi account (ending 0091) and reaches providers within 1 working day. Tawazun stays on hold until the IBAN is confirmed. Once approved it can’t be undone, and it is logged in the audit log under your name."
- Buttons: رجوع · **اعتمد وحوّل** / Back · **Approve & transfer** → toast 11.5 → Transferred. Audit entry (area settlements).

### 10.6 Message provider — Dialog 512 · AR `1022:6815` · EN `1024:19647`
Title «راسل المزود» / "Message provider"; description = provider name «مركز توازن للعلاج الطبيعي» / "Tawazun Physiotherapy Centre"; Textarea «الرسالة» / "Message" filled: «هلا، الآيبان الجديد ما تأكّد من البنك للحين. ارفعوا خطاب البنك من البوابة (الإعدادات › الحساب البنكي) عشان نحوّل لكم 32,880 ر.س.» / "Hi, your new IBAN isn’t confirmed by the bank yet. Upload the bank letter in the portal (Settings › Bank account) so we can transfer SAR 32,880."; «أرسلها عبر» / "Send by": **بوابة المزود ✓ · البريد ✓ · رسالة نصية ☐** / Provider portal ✓ · Email ✓ · SMS ☐; buttons إلغاء · **أرسل الرسالة** / Send message → toast 11.6.

### 10.7 Edit points — Dialog 512 · AR `1022:6987` · EN `1024:19718`
| Part | AR | EN |
|---|---|---|
| Title / description | عدّل نقاط الولاء · التغيير يطبّق على الدفعات الجديدة بس | Edit loyalty points · Changes apply to new payments only |
| Field row (reading) · الكسب من كل دفعة / Earned per payment (Input %) + hint | ‪3%‬ · «الحين ‪2%‬» | 3% · "Now 2%" |
| … · قيمة النقطة / Point value (Input) | **1 ر.س** | **SAR 1** (code: 0.05, §14.1) |
| Select · الصلاحية / Valid for | 12 شهر من الكسب | 12 months from earning |
| Date Field (Hijri) · يطبّق من / Applies from + Gregorian | الأحد 18 رجب 1448 · 27 ديسمبر 2026 | Sun 18 Rajab 1448 · 27 Dec 2026 |
| Info Alert | التزام النقاط يزيد تقريباً 8,200 ر.س بالأسبوع. | Points liability grows by about SAR 8,200 a week. |
| Buttons | إلغاء · **كمّل** | Cancel · **Continue** |
EN field order: Earned per payment first, then Point value (same reading order as AR). → alert 10.8. No reason Select / note (brief §6b, §14.6).

### 10.8 Confirm points — AlertDialog 440 · AR `1022:7100` · EN `1024:19803`
Title «تغيّر كسب النقاط من ‪2%‬ إلى ‪3%‬؟» / "Change points earning from 2% to 3%?"; description «يطبّق من الأحد 18 رجب 1448 (27 ديسمبر 2026) على الدفعات الجديدة بس. النقاط اللي انكسبت قبل ما تتغيّر. يتسجّل في سجل التدقيق باسمك.» / "Applies from Sun 18 Rajab 1448 (27 Dec 2026) to new payments only. Points already earned don’t change. It is logged in the audit log under your name."; buttons رجوع · **اعتمد التغيير** / Back · **Confirm change** → toast 11.7. No «شوف سجل التدقيق» link drawn (WAVE0 gap 14).

### 10.9 Edit commissions — Dialog 512 · AR `1022:7182` · EN `1024:19827`
| Part | AR | EN |
|---|---|---|
| Title / description | عدّل العمولات · التغيير يطبّق على الدفعات الجديدة بس | Edit commissions · Changes apply to new payments only |
| Row 1 (reading) | المراكز والمستشفيات ‪10%‬ · الصيدليات ‪5%‬ | Centres and hospitals 10% · Pharmacies 5% |
| Row 2 (reading) | أول حجز عند المزود ‪15%‬ · الخدمات الإضافية **‪6%‬** + «الحين ‪5%‬» | First booking with a provider 15% · Add-on services **6%** + "Now 5%" |
| Select · نافذة الإحالة / Referral window | 6 شهور لكل مريض | 6 months per patient |
| Date Field · يطبّق من | الأحد 18 رجب 1448 · 27 ديسمبر 2026 | Sun 18 Rajab 1448 · 27 Dec 2026 |
| Caption | العقود اللي فيها عمولة خاصة ما تتغيّر. | Contracts with their own commission don’t change. |
| Buttons | إلغاء · **كمّل** | Cancel · **Continue** |
Charity commission is not in the dialog (set per charity, Wave 3). → alert 10.10.

### 10.10 Confirm commission — AlertDialog 440 · AR `1022:7306` · EN `1024:19915`
Title «تغيّر عمولة الخدمات الإضافية من ‪5%‬ إلى ‪6%‬؟» / "Change add-on services commission from 5% to 6%?"; description «يطبّق من الأحد 18 رجب 1448 (27 ديسمبر 2026) على الدفعات الجديدة بس، ونبلغ المزودين قبلها بأسبوع. يتسجّل في سجل التدقيق باسمك.» / "Applies from Sun 18 Rajab 1448 (27 Dec 2026) to new payments only, and providers are told a week before. It is logged in the audit log under your name."; رجوع · **اعتمد التغيير** → toast 11.8. Title must list every changed field (only one drawn, §15).

### 10.11 Review off-Nabdi report — Dialog 512 · AR `1022:7388` · EN `1024:19939`
| Part | AR | EN |
|---|---|---|
| Title / description | راجع البلاغ · فهد العنزي · مركز توازن للعلاج الطبيعي | Review report · Fahad Al-Anazi · Tawazun Physiotherapy Centre |
| Default Alert (`info-circle`) | ردّه على نوف: «رحت لنفس المركز ودفعت لهم مباشرة، أرخص لي.» · 6 رجب | His reply to Noof: “I went to the same centre and paid them directly, it’s cheaper for me.” · 6 Rajab |
| Label | القرار | Decision |
| Radio ✓ | نطالب المزود بعمولة الجلسة (32 ر.س) — «داخل نافذة الإحالة: أول حجز كان عن طريق نبضي في 12 جمادى الآخرة.» | Charge the provider the session commission (SAR 32) — "Inside the referral window: the first booking came through Nabdi on 12 Jumada II." |
| Radio | نتواصل مع المريض نتأكّد | Contact the patient to confirm |
| Radio | نتجاهل البلاغ | Dismiss the report |
| Textarea · ملاحظة / Note | ثاني بلاغ عن نفس المركز هالشهر. | Second report about this centre this month. |
| Buttons | إلغاء · **احفظ القرار** | Cancel · **Save decision** |
→ toast 11.9. SAR 32 = 10% of the 320 session (HC-3312 price) ✓; VAT on the charge not shown (§14.9).

### 10.12 Send Taiba statement — Dialog 512 · AR `1022:7528` · EN `1024:20016`
Title «أرسل كشف طيبة» / "Send Taiba statement"; description «‏ST-1448-28 · 181,951.25 ر.س» / "ST-1448-28 · SAR 181,951.25" (live net); «أرسله عبر» / "Send by": **بوابة المزود ✓ · البريد ✓ · واتساب ☐**; caption «البريد يروح لمسؤول المالية في المستشفى المسجّل في العقد.» / "Email goes to the hospital’s finance contact on the contract."; إلغاء · **أرسل الكشف** / Send statement → toast 11.10.

---

## 11. Toasts (AR `1022:7686`–`1022:7928` · EN `1024:20083`–`1024:20270`; all Success, title + description)

| # | After | AR id / EN id | AR | EN | Then |
|---|---|---|---|---|---|
| 11.1 | Posting done | `1022:7686` / `1024:20083` | رحّلنا القيود لوافق · ‏JV-1448-0928 · 6 أسطر | Entries posted to Wafeq · JV-1448-0928 · 6 lines | → step 3 |
| 11.2 | Export bank file / Download bank file | `1022:7708` / `1024:20110` | جهّزنا ملف البنك · ‏NB-BF-1448-28.xml · 24 تحويل | Bank file ready · NB-BF-1448-28.xml · 24 transfers | |
| 11.3 | Send statements | `1022:7730` / `1024:20126` | أرسلنا 26 كشف · على بوابة المزود والبريد | 26 statements sent · By provider portal and email | |
| 11.4 | Send for approval | `1022:7752` / `1024:20142` | أرسلناها لهند السالم تعتمدها · نبلّغك أول ما تعتمد | Sent to Hind Al-Salem for approval · We’ll tell you once she approves | → finance view |
| 11.5 | Approve & transfer | `1022:7774` / `1024:20158` | حوّلنا 1,378,462.57 ر.س · 24 مزود · في سجل التدقيق | SAR 1,378,462.57 transferred · 24 providers · in the audit log | → Transferred |
| 11.6 | Message provider | `1022:7796` / `1024:20174` | أرسلنا رسالتك لمركز توازن · على البوابة والبريد | Message sent to Tawazun · By portal and email | |
| 11.7 | Confirm points | `1022:7818` / `1024:20190` | اعتمدنا تغيير النقاط · يطبّق من 18 رجب · في سجل التدقيق | Points change confirmed · Applies from 18 Rajab · in the audit log | |
| 11.8 | Confirm commission | `1022:7840` / `1024:20206` | اعتمدنا تغيير العمولة · يطبّق من 18 رجب · في سجل التدقيق | Commission change confirmed · Applies from 18 Rajab · in the audit log | |
| 11.9 | Save report decision | `1022:7862` / `1024:20222` | حفظنا القرار · نضيف 32 ر.س لتسوية توازن الجاية | Decision saved · We add SAR 32 to Tawazun’s next settlement | |
| 11.10 | Send Taiba statement | `1022:7884` / `1024:20238` | أرسلنا كشف طيبة · على البوابة والبريد | Taiba statement sent · By portal and email | |
| 11.11 | Export (tabs) / Download report | `1022:7906` / `1024:20254` | جهّزنا الملف · `finance-1448-07-08.xlsx` | File ready · finance-1448-07-08.xlsx | |
| 11.12 | Download PDF | `1022:7928` / `1024:20270` | جهّزنا ملف PDF · `ST-1448-28-taiba.pdf` | PDF ready · ST-1448-28-taiba.pdf | |

Channel lines («على البوابة والبريد» / "By portal and email") must follow the ticked channels; names / amounts / ids come from the record (11.6 «لمركز توازن» = provider short name; 11.9 amount + provider).

---

## 12. Seed deltas (Figma vs `src/data/seed/*`) and the money ties

All sums below were recomputed in halalas with `providerStatement()` / `settlementTotals()` from the current repo (`vat()` half up, basis points).

### 12.1 Does the current seed tie?
- **Top line: yes.** `settlementTotals(ST-1448-28.totals)` → payments 164,238,000 · commission 15,186,000 + VAT 2,277,900 = 174,639.00 · fees 4,105,950 + VAT 615,893 = 47,218.43 · refunds 942,000 · **net 141,110,257** · held 3,288,000 · carried 24,000 · **transfer 137,846,257** ✓. Σ line payments = 164,238,000 ✓; Σ line nets = 141,110,257 ✓; Σ nets of the 24 transferred lines (23 ready + Diqqa disputed) = 137,846,257 ✓.
- **Taiba: yes.** 214,600 − 21,460 − 3,219 − 5,365 − 804.75 − 1,800 = **181,951.25** ✓ (seed `breakdown` matches).
- **Components: no.** The 26 lines do not add up to the stored component totals; the stored `totals` are hard-coded and the line `deductions` were fitted so only the nets tie:

| Component | Σ of the 26 lines (rules per line) | Drawn total | Gap |
|---|---|---|---|
| Commission | 153,072.50 | 151,860.00 | +1,212.50 |
| Commission VAT (per line) | 22,960.89 | 22,779.00 | +181.89 |
| Fees | 41,059.50 | 41,059.50 | 0 |
| Fees VAT (per line, half up) | 6,158.96 | 6,158.93 | +0.03 |
| Refunds / other deductions in lines | 8,025.58 (RF-0912 1,800 + RF-0908 1,350 + RF-0915 62 + Diqqa 180 + Dar Al-Dawa returns 3,118.31 + PR-0011 1,120 + PR-0066 395.28) | 9,420.00 | −1,394.42 |

  So the Wafeq journal (from totals) would not equal the sum of the 26 statements.
- **Al Rayhan (drawn):** rules give commission 2,609 + VAT 391.35 + fees 1,304.50 + VAT 195.68 (195.675 half up) + RF-0915 62 = **4,562.53**, net **47,617.47**; Figma draws 4,562.52 / 47,617.48 (designer rounded 195.675 down). Per brief §6a report the computed value.
- **Refund records:** only 3 refunds point at ST-1448-28 (RF-0912 1,800 pending, RF-0915 62, RF-0908 1,350 = 3,212). The «14 استرداد · 9,420» need 14 records summing 9,420.

### 12.2 Proposed seed (all components tie, verified by script)
Keep the 6 drawn lines (Al Rayhan computed, §12.1), change the 20 extra lines as below, and make every refund a record. Result: Σ payments 1,642,380.00 · Σ commission 151,860.00 · Σ commission VAT (per line) 22,779.00 · Σ fees 41,059.50 · Σ fees VAT (per line) 6,158.93 · Σ refunds 9,420.00 · Σ nets **1,411,102.57** · transfer **1,378,462.57**. The per-line VAT sums equal the brief's total-level VAT, so per-line rounding and the worked example agree.

| Line | Payments now → new (SAR) | Rate | Refunds charged (SAR) |
|---|---|---|---|
| PR-0031 Najd Smile | 88,420 → **88,404.86** | 10% | |
| PR-0058 Al-Andalus | 72,860 → **72,890.33** | 10% | |
| PR-0063 Samaa | 18,930 → **18,907.44** | 10% | |
| PR-0014 Al-Yasmin | 64,250 → **64,266.68** | 10% | |
| PR-0035 Nakheel Pharmacies | 96,120 → **120,343.14** | 5% | |
| PR-0038 Rawafed Pharmacy | 21,870 → **21,896.86** | 5% | |
| PR-0055 Hemam | 29,810 → **29,817.37** | 10% | |
| PR-0074 Ghaim | 23,180 → **23,155.58** | 10% | |
| PR-0083 Manar | 113,310 → **89,067.74** | 10% | |
| PR-0011 Al-Nada | 121,480 (same) | 10% | 1,120 (make RF records) |
| PR-0066 Al-Ofoq | 96,450 (same) | 10% | 395.28 (make RF records) |
| PR-0061 Al-Reem | 57,320 (same) | 10% | **+1,394.41 (new RF record)** |
| other 8 extras | unchanged | | |

(Drawn lines keep: Diqqa 180 = a refund record on HC-3316 charged to PR-0146, disputed via NB-T-2310; Dar Al-Dawa 3,118.31 = pharmacy returns as refund records, so its line is payments 3,150 − 271.69 − 3,118.31 = −240.) The 9,420 then = 1,800 + 1,350 + 62 + 180 + 3,118.31 + 1,120 + 395.28 + 1,394.41 = **9,420.00** ✓, split into **14** RF records (e.g. Dar Al-Dawa returns as 4 records, PR-0011 as 2, PR-0061 as 2). New RF ids must stay below the Wave 4 `nextId('RF')` range or the browser-made refund will reuse a seeded id (RF-0915 is drawn as the next id in Wave 4; use RF-08xx for the extra seeded ones).

If the lead prefers not to touch the extras: keep `totals` hard-coded (the current approach) and compute live totals as **seeded totals + deltas** (§12.4). Then the Wafeq journal ties to Figma but the 26 statements don't add up to it (only Taiba's is drawn).

### 12.3 Line shape (proposed) and how totals are computed
`lines[]`: `{ providerId, providerName, rate, payments, otherDeductions?, status: ready|onHold|disputed|carriedOver, note, byService? }` — **no stored `deductions` / `net` / `refundIds`**. Per line: `providerStatement({ gross: payments, rate, refunds: lineRefunds })` where
`lineRefunds = Σ refunds where r.settlementId === st.id && r.chargedTo === 'provider' && r.providerId === line.providerId && !r.settlementRelease && r.status ∈ {auto, approved, waitingFinance, waitingManager}`
(pending refunds count: the seed's RF-0912 is pending and already deducted; a decline sets `settlementRelease` → it leaves). Week totals = Σ lines; VAT per line (the proposed seed makes this equal the total-level VAT); transfer = Σ nets of lines not `onHold` and not negative; held = Σ onHold nets; carried = −Σ negative nets. The meta «استرداد RF-0912» lists the line's refund ids from the same query.

### 12.4 How the totals react (demo flows)
| Flow | Effect |
|---|---|
| RF-0912 declined (Wave 4) | Taiba refunds −1,800 → deductions 30,848.75, net **183,751.25**; week refunds 7,620 · net **1,412,902.57** · transfer **1,380,262.57**; Wafeq credit payables 1,412,902.57, refunds 7,620 (debit still 1,642,380, balanced); Refunds tab «مستردة هالأسبوع» 7,620 · 13. |
| RF-0912 approved | no change (already deducted) — status only. |
| New refund in the browser with provider fault (Wave 4 `applyRequest`, `settlementId` = open ST) | adds to its provider's line refunds while ST-1448-28 is open; e.g. a support refund of 62 on OR-11846 → Al Rayhan −62. If its provider has no line (no payments this week) → show it as a new line or carry it (gap §15). |
| Provider-fault switch off (`applyProviderFault`) | `chargedTo` nabdi, `settlementId` null → leaves the line. |
| After Wafeq posting (run frozen) | totals freeze into `run.snapshot`; later refund changes go to ST-1448-29 (next open week) — needs `openSettlement()` to return the next week once ST-1448-28 is posted (gap §15). |
| Off-Nabdi «نطالب المزود» | +32 (and VAT? §14.9) on Tawazun's **next** settlement (ST-1448-29), not this one. |
| RF-0916 (Tawazun 640, waitingFinance, no `settlementId`) | not in ST-1448-28 (Figma Tawazun line has no refund). Keep `settlementId` absent. |

### 12.5 Missing fields (to add)
**ST-1448-28** (`finance.js`):
- `run`: `{ step: 'exceptions'|'wafeq'|'bankFile'|'statements'|'approve'|'transferred', failedAt?, events: [...] }` — events with the drawn run-day stamps (close Sat 10 Rajab 23:59 auto · exceptions reviewed (actor) · JV 6:42 · bank file 7:05 · statements 7:10 · transfer 10:05, all Sun 11 Rajab).
- Wafeq: `wafeqEntry: 'JV-1448-0928'` ✓ (exists) + `wafeqCompany` «نبضي للخدمات الصحية» / "Nabdi Health Services", entry date = `transferOn`, `journal` = 6 lines computed from totals (keys: gatewayClearing Dr · providerPayables Cr · commissionRevenue Cr · outputVat Cr · paymentFeesWithVat Cr · patientRefunds Cr). Seed `bankFile: null` until exported → then `'NB-BF-1448-28'`, file `NB-BF-1448-28.xml`, format `sarie`, account `{ bank: Al Rajhi, last4: '0091' }`.
- Transfer: `bankRef: 'TRF-1448-28-0091'`, `transferredAt` Sun 11 Rajab 10:05, approver AD-05.
- Statements: `statementsSentAt`, channels (portal, email; WhatsApp off).
- `exceptions[1].blocking` → **false** (Diqqa does not block the transfer in Figma).
- Taiba line: `paymentsCount: 412`, `byService: [{ key: 'clinics', count 286, amount 128,400 }, { key: 'homeCare', count 74, amount 54,900 }, { key: 'imagingLab', count 52, amount 31,300 }]`.
- Rename drawn line names to the Figma Finance spelling or keep `providerName` per line as drawn: «صيدليات الريحان الطبية» / "Al Rayhan Pharmacies", «مركز توازن للعلاج الطبيعي» / "Tawazun Physiotherapy Centre" (seed «مركز توازن» / "Tawazun Centre"), «مختبرات دقة الطبية» / "Diqqa Medical Labs" (seed «مختبرات دقة» / "Diqqa Labs").

**ST-1448-27** (`finance.js`): `wafeqEntry` **`JV-1448-0915`** (seed `JV-1448-0927`), `bankRef: 'TRF-1448-27-0091'`, `bankFile` id style `NB-BF-1448-27` (seed `NB-BF-1448-0027`; not drawn), commission 141,380 (+VAT 21,207 → 162,587), fees 38,223.50 (+VAT 5,733.53 → 43,957.03), refunds 25,980.17, events (JV Sun 4 Rajab 6:38 · bank file + statements 7:02 · approved by AD-05 9:48 · reached Mon 5 Rajab). ST-26/25/24: same fields, not drawn → fill from the money rules.

**Refunds** (`finance.js`): 14 records for ST-1448-28 (§12.2); RF-0915 reason EN "**Item missing**", RF-0906 EN "**Patient unhappy with treatment**" (seed «…» EN differ); provider short names as the Refunds tab draws them («مستشفى طيبة», «مستشفى رواء», «صيدليات الريحان», «نبضي»; seed RF-0908 «رواء» / "Rawa" → «مستشفى رواء» / "Rawa Hospital").

**Off-Nabdi reports** — new `offNabdiReports` (or `followUps` with `result: 'paidOutside'`, one source with Noof Wave 8):
| id (new) | user | provider | reply / date | kind | decision default |
|---|---|---|---|---|---|
| FU-xxxx | **Fahad Al-Anazi «فهد العنزي» — not in `users.js` (add U-)** | PR-0128 Tawazun | «رحت لنفس المركز ودفعت لهم مباشرة، أرخص لي.» · 6 Rajab · physio session · first booking via Nabdi 12 Jumada II · session 320 → commission 32 | sameProviderOutside | new |
| FU-xxxx | Munira Al-Subaie U-21118 | PR-0009 Taiba | «الدكتور طلب الدفع بالعيادة» · 5 Rajab | paidCash | new |
| FU-xxxx | Salman Al-Harbi U-18742 | (provider not named; «نفس الطبيب») | inside referral window, 2 months from first booking · 3 Rajab | sameDoctor | new |
The current seed's 3 paidOutside follow-ups (FU-30412 Najd Smile 300, FU-30377 Al-Ruya 450, FU-30361 Al-Yasmin 200) are different people/providers (§14.8). Decision record: `{ decision: 'charge'|'contactPatient'|'dismiss', note, amount, settlementId: next, decidedBy, at }` + audit.

**Rules** — new `rules` slice (or in `platform.js`):
- `points: { earnRate: 0.02, pointValueHalalas: 5, validityMonths: 12, liability, expiringThisMonth: 18,420 points, redeemedThisMonth: 52,610 points, holders: 41,280 }`, `commissions: { centre: 0.1, pharmacy: 0.05, firstBooking: 0.15, addOn: 0.05, referralMonths: 6, charity: null }` (charity = rate or null, lead decision), `scheduled: []` for future changes.
- **Change history** (3 drawn rows) as audit entries / rule history: pharmacy 4% → 5% from 1 Jumada II 1448 by AD-05; points validity 6 → 12 months from **1 Rabi II 1448** by AD-05; referral window 3 → 6 months from 1 Safar 1448 by AD-01. The seed's AU-20815 (points validity) has `appliesFrom` **5 Jumada II** → change to 1 Rabi II 1448 (Figma) or keep and accept the difference.
- Aggregates `finance.rules.pointsLiability` = 386,240 `unit: points` — Figma shows **ر.س** (§14.1).

**Taiba** (`providers.js` / `provider-profiles.js`): IBAN ending **4417**, verified (profile `ibanLast4: '7720'`); CR `1010458821` / VAT `300458821700003` drawn vs seed placeholders (§14.5).

**Tawazun** PR-0128: `iban: { status: 'unconfirmed', changedOn }`; Dar Al-Dawa PR-0143 negative balance carried.

**Aggregates** (`aggregates.json` `finance`): captions to match Figma EN — weekly commission "VAT SAR 22,779" (now "Incl. VAT 22,779"), AR «منها ضريبة 22,779 ر.س» (now without ر.س); net caption «بالضبط 1,411,102.57 ر.س» / "Exactly SAR 1,411,102.57" (now without currency) and computed live; history "From bank records" (now "From the bank log"); refunds "Deducted from settlements" (now "Taken from their settlements"). Weekly stats move from aggregates to the store (live).

---

## 13. Code: what exists, what each block maps to, what is missing

| Block | Existing | Missing / to add |
|---|---|---|
| Routes | `/finance` (ModulePage placeholder), `/finance/settlements/[id]`, `/finance/settlements/[id]/statements/[providerId]` (DetailPage placeholders); `static-ids` pre-renders every settlement + every (settlement, line) pair; `record-href` settlements ✓ | statement href helper (`/finance/settlements/{id}/statements/{providerId}`); `/bookings/tickets/NB-T-2310` link from the exception |
| Page top | `placeholder/routes.js` finance: 4 tabs, export, primary «جهّز التسوية» (`settlement.prepare`) / auditor «شوف التسوية» | `compactIcon` → `arrow-swap-horizontal`; primary must navigate (`href` to the open run) and start the run (§6.7) |
| Messages | `pages.finance` (title, tabs, run, viewSettlement), `portal.flow.settlement` (steps, statuses running/waiting/transferred, done), `pages.deny.settlement.prepare`, `data.status.refunds` | `notPosted` «ما رحّلنا» status, line statuses (ready/onHold/disputed/carriedOver), all copy above; `deny.settlement.approve` = «يعتمدها المدير المالي» / "The finance manager approves this"; deny for rules.edit / offNabdi.decide (not drawn: §15) |
| Steps / header / run items | `flow/SettlementStepsCard`, `SettlementHeaderCard`, `RunItem`, `RunItemsCard` | Destructive header badge state; `step` "failed" (step 2 shown as plain number) |
| Info cards / statement | `flow/InfoCard`, `StatementCards` | — |
| Timeline | `ops/ActivityTimelineCard` | — (done/current/future already in Wave 4) |
| Change history | `flow/ChangeHistoryCard` (table) | Figma here is a **timeline** card + Outline audit button + caption, not the table |
| Rule edit → confirm | `flow/SensitiveChange` (edit dialog with current/new, applies-from Hijri date, reason Select + note, confirm alert with «شوف سجل التدقيق») | Figma's points/commission dialogs are **multi-field** (2–5 inputs + Select + date) with no reason/note → extend SensitiveChange to a multi-field mode or build both dialogs from its parts (§14.6) |
| Domain | `settlement.js` (`providerStatement`, `settlementTotals`, `COMMISSION_RATES`, `PAYMENT_FEE_RATE`, `REFERRAL_MONTHS`, `settlementWeek`), `points.js` (`POINT_VALUE_HALALAS = 5`, `EARN_RATE`, `POINTS_VALIDITY`), `refunds.js`, `refund-flow.js` (`settlementOf`, `openSettlement`, `settlementRelease` on decline), `audit.js` (`addAudit`, `nextId`), `roles.js` (`settlement.prepare` super/finance/FM · `settlement.approve` FM only · `rules.edit` super/FM · `offNabdi.decide` super/finance/FM · `report.export` incl. auditor) | `lib/domain/finance.js`: `lineOf/statementOf(state, st, providerId)`, `weekTotals(state, st)` (§12.3), `journal(totals)`, run actions `applyStartRun / applyPostWafeq (fail + retry) / applyExportBankFile / applySendStatements / applySendForApproval / applyApproveTransfer`, `applyRulesChange`, `applyReportDecision`, `applyMessageProvider`, `applySendStatement`; audit areas `settlements` (approve & transfer), `commissions` (points / commission rules), off-Nabdi decision |
| Roles | — | **«راسل المزود» needs finance**: `provider.message` = super/operations/support, but the exception sits on the finance page and finance prepares the run → add finance + FM (new action `settlement.message` or extend) |
| Counts | sidebar Finance badge = open settlements (1) ✓ | Refunds tab «بانتظار موافقة 3» from the store (RF-0912, RF-0916, RF-0914) |

---

## 14. Conflicts (Figma vs brief, lead decisions, seed, earlier waves)

1. **Point value.** Figma: «نقطة = 1 ر.س» (Rules card + 768) and Edit points «قيمة النقطة 1 ر.س» / "SAR 1". Lead: `POINT_VALUE_HALALAS = 5` → show «نقطة = 0.05 ر.س» / "1 point = SAR 0.05" (new copy, report). Numbers that depend on it: **«التزام النقاط 386,240 ر.س»** (stat + card row; aggregates store 386,240 *points* → SAR **19,312.00** at 5 halalas), **«التزام النقاط يزيد تقريباً 8,200 ر.س بالأسبوع»** (Edit points impact; at 1 pt = SAR 1 a +1% earn on ~1.64M/week ≈ 16,424 SAR of points; at 5 halalas the SAR value of 2%→3% is the same 16,424 if earn is value-based, so 8,200 can't be derived either way — compute: Δearn × weekly payments × redemption share, or show points), «18,420 نقطة» and «52,610» are points ✓. Design chat patches the frames.
2. **Liability unit.** Stat «386,240 ر.س» vs aggregates `unit: points`. Decide: show «386,240 نقطة» + «19,312 ر.س» caption, or SAR 19,312.
3. **Refunds charged to providers.** Refunds tab «على المزودين 6,180 ر.س» vs the run deducting all **9,420** from provider net and the Wafeq Cr «مبالغ مستردة للمرضى 9,420» (paid from provider payables). If 3,240 were on Nabdi, provider net would be 1,414,342.57. Recommend: compute the stat from the store (Σ provider-charged = 9,420 with §12.2, or move 3,240 to Nabdi and re-tie). Lead decides.
4. **Al Rayhan 1 halala** (§12.1): drawn 4,562.52 / 47,617.48 vs half-up 4,562.53 / 47,617.47.
5. **Taiba identity.** Statement CR `1010458821`, VAT `300458821700003`, IBAN ending **4417** verified; seed = placeholders `10100000xx` / `3000000000xx0003` and profile `ibanLast4: '7720'`. Brief §6a: placeholder CR/VAT/IBAN (fictional). Figma's look real-format; recommend keep placeholders and show the seed values (report), or adopt Figma's as fictional — user call. Also Taiba name: Finance draws «مستشفى طيبة التخصصي» / "Taiba Specialist Hospital"; providers seed «مستشفى طيبة» / "Taiba Hospital".
6. **Rule dialogs vs brief §6b.** Edit points / Edit commissions have **no reason Select and no note**; confirms have **no «شوف سجل التدقيق» link**; edit dialogs are multi-field (brief pattern = one value current → new). Recommend: keep Figma fields, add the §6b reason Select + note (as the other waves did) and the audit link — new copy, report.
7. **Commission change scope.** Confirm says providers are told a week before — 18 Rajab is 10 days after Thu 8 Rajab ✓; the minimum date for «يطبّق من» = today + 7 days (rule, not drawn).
8. **Off-Nabdi data.** Figma reports (Fahad Al-Anazi/Tawazun, Munira/Taiba cash, Salman/same doctor) ≠ seed follow-ups (Najd Smile 300, Al-Ruya 450, Al-Yasmin 200, file C Noof). Fahad Al-Anazi is not a seeded user; Salman Al-Harbi U-18742 is **blocked** and in Makkah. Finance page wins on screen; Noof Follow-ups tab (Wave 8) must read the same records. Count «3 جديدة هالأسبوع» ✓ either way.
9. **Off-Nabdi charge amount.** «32 ر.س» = 10% of 320, no VAT; every other Nabdi commission carries 15% VAT → 32 + 4.80 = 36.80 on the next settlement? Recommend VAT applies (report).
10. **Provider states.** Tawazun PR-0128 is a provider **request at the contract stage** (awaiting stamp), Diqqa PR-0146 a request **in review** (seed rate 8%, line rate 10%), Dar Al-Dawa PR-0143 a **new request** — yet all three have paid bookings and ST-1448-28 lines. Either make them active providers (Providers badges and Wave 2 flows move) or accept the inconsistency; Figma Finance draws them as active payees. Lead decides; Diqqa rate 8% vs 10% must match.
11. **Taiba weeks.** Provider profile (Wave 2) draws ST-1448-27 = 1–7 Rajab, sales 27,840, "scheduled" for 11 Rajab, no VAT lines; Finance draws ST-1448-27 = 26 Jumada II – 3 Rajab transferred 4 Rajab, and ST-1448-28 Taiba payments 214,600. Already flagged in WAVE2_MAP §10 #16–17; Finance wins inside Finance.
12. **Weekly 768 primary icon.** routes.js `wallet-money` vs Figma `arrow-swap-horizontal`; 768 Primary goes straight to Approve 768 in the prototype (shortcut; code goes to the run's current step).
13. **JV numbering.** ST-1448-28 = JV-1448-0928 but ST-1448-27 = JV-1448-0915 (seed JV-1448-0927). Keep each as drawn.
14. **Bank-file ids.** Figma `NB-BF-1448-28` (2-digit week); seed history `NB-BF-1448-0027` (4-digit). Use `NB-BF-1448-<week>`.
15. **Role tooltip for super admin.** `settlement.approve` = FM only, so Reem (super admin) sees «اعتمد وحوّل» disabled — consistent with "only the finance manager approves" but the brief elsewhere says "super admin always" for refunds. Keep FM only (lead decision).
16. **Message provider rights** (§13): finance can't message providers under the current `provider.message` action.
17. **Sidebar** in the finance view shows modules finance can't open; code filters by `roles.js` (same as Wave 4 §12.16).
18. **EN differences** to keep verbatim: "Tawazun Physiotherapy Centre" (Wave 4 EN said "Tawazun Physio Centre"), "With manager" (refunds badge, Wave 4 «With manager» ✓), "Item missing", "Patient unhappy with treatment", "VAT SAR 22,779", "From bank records", "Deducted from settlements", "Exceptions to clear before Sunday". History no-results EN search value starts with RLM (drop it in EN).
19. **Gregorian in Arabic**: «13 لين 19 ديسمبر 2026», «20 ديسمبر 2026», «(20 ديسمبر)» use Arabic month names, against brief §6a "Latin-only «17 Dec 2026»" (same as Waves 1–4; Figma wins).
20. **Refund ids in the line meta** («استرداد RF-0912») vs §12.3: when a line has several refunds (Dar Al-Dawa returns, PR-0011) the meta must list one or a count («مرتجعات» drawn for Dar Al-Dawa).

---

## 15. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Run
- **Trigger for Wafeq failure** (nothing in the prototype reaches 9.1): propose `?fail=wafeq` (tests) and a deterministic first-attempt failure only when that flag is set; retry → Posting → success.
- Posting progress captions for 1–3, 5, 6 lines (only «4 من 6 أسطر» drawn).
- After Export bank file / Send statements: run items switch to «خلصت» and «أرسل للاعتماد» enables only when both are done (Bank file frame shows them pending with the primary enabled). Disabled reason copy for «أرسل للاعتماد» before that.
- Statements step label in the stepper: bank file and statements share frame 6.2; step 4 becomes current after the bank file — not drawn.
- **Finance manager view at steps 2–4** and **super admin / auditor views** of every step: not drawn. Auditor: every action disabled with a read-only tooltip (copy not drawn, e.g. «المدقق يشوف بس»); super admin: steps 2–4 enabled, step 5 disabled (FM only).
- **After approval in the finance view** (Majed sees Transferred): not drawn; alert copy «أرسلنا لهند السالم تنبيه» implies a My alerts item for Hind (Wave 9) — add an alert record.
- Exceptions step done/undone rules; Tawazun IBAN confirmed during the run (line → ready, transfer 1,411,342.57); Diqqa dispute resolved (refund reversed → +180).
- Next week ST-1448-29 creation after posting (for later refunds and the off-Nabdi charge).
- 768 ⋯ menus (run, statement, tabs): content not drawn (prototype jumps to a toast).
- Download report file name for Transferred / ST-1448-27 (drawn toast = `finance-1448-07-08.xlsx`): propose `ST-1448-28-report.pdf`.
- Wafeq failed 768, Transferred 768, Wafeq/Bank file 768, Finance view 768, ST-1448-27 768: not drawn (one-column rule).

Tabs
- History / Refunds 768 frames; Refunds row ⋯ menu; select option lists (year, statuses, levels, months); Loading / Error states for all tabs; No results for Refunds.
- Rows for statements of the 25 other providers (Taiba's per-service split only): show Payments as one total row or split by booking kind from the store.
- Show more on Weekly (20 more lines) and History (older ST-1448-23…01: not seeded).
- Exception «افتح التذكرة» target ticket page; «راسل المزود» for Diqqa/Dar Al-Dawa not drawn (only Tawazun).

Rules
- Scheduled rule changes: after confirm, the card still shows the current value; show «من 18 رجب: ‪6%‬» on the row and a scheduled (clock) step on top of the change log — not drawn. Effective on 18 Rajab by the demo clock.
- Validation copy for percent fields (0–100, max decimals) and min applies-from date (today + 7 for commissions).
- Edit dialogs at 768 (Bottom Sheet), confirm alerts at 768.
- Report decisions «نتواصل مع المريض» / «نتجاهل البلاغ»: toasts not drawn (only «حفظنا القرار · نضيف 32 ر.س…»); report row after decision (badge «اتخذنا قرار»?) not drawn; reports 2 and 3 dialogs (Munira cash, Salman same doctor) not drawn — amounts unknown.
- Role views of Rules (finance = view only per matrix «العمولات والنقاط»: finance V, FM full): «عدّل» disabled with tooltip (copy not drawn, e.g. «المدير المالي والمشرف العام بس يعدّلون العمولات والنقاط»); support has no Finance access.
- Off-Nabdi decision audit entry (charge = money) — propose yes.

Statement
- «أرسل الكشف» before the week closes (statement is a draft «مسودة» on Thursday): allowed? Toast says sent — propose allowed, marked «مسودة» in the message.
- After send: timeline step «نرسله مع التسوية» → done? Not drawn.
- Statement of a held / carried-over provider (Tawazun, Dar Al-Dawa) — badge «موقوف» / «ينتقل للجاي» and net row copy.

## 16. Frames not read

- Read in full (structure, copy, variants, reactions): all 41 AR frames. EN: every frame's copy (compact text dump; EN layouts mirror AR). Badge tones on the Refunds rows were not captured per row (use Wave 4 tones). Icon names inside EN instances and the edit-button icons («عدّل», «شوف سجل التدقيق») were not resolved (generic "Icon start"); use the AR/Wave 3 equivalents (`edit-2`, `shield-tick`).
- Not read: canvas captions (`1017:1057`… and `1024:20286`–`1024:20314`), the sidebar beyond the user card and Finance badge, Header internals (shell coded).
- `get_design_context` was called once (Weekly content `1017:545`); `get_screenshot` on `1019:4059` and `1017:2544`.

---

## 17. Lead decisions (plumbing commit)

1. **Seed (§12.2 adopted).** Lines store payments only; deductions / net are computed from the money rules + refund records (`src/data/seed/finance.js` `line()`, and live in `src/lib/domain/finance.js` `lineOf` / `weekTotals`). 14 refund records = 9,420 (RF-0881…0891 added, approved, charged to the provider, `settlementId: 'ST-1448-28'`). Every component ties; Al Rayhan shows the computed 4,562.53 / 47,617.47. No stored `totals` on ST-1448-28 any more: read `weekTotals(state, st)`.
2. **Points (§14.1–2).** 1 point = 5 halalas: show «نقطة = 0.05 ر.س» / "1 point = SAR 0.05". Liability shown in points with its SAR value: «386,240 نقطة» + «تعادل 19,312 ر.س» (rules.points.liabilityPoints). Edit points impact is computed: Δ earn rate × this week's payments (e.g. 2% → 2.5% ≈ 8,200 ر.س بالأسبوع, rounded to the nearest 100).
3. **Refunds tab «على المزودين» (§14.3).** Computed from the store: provider-charged refunds in the open settlement (9,420 with the seed). Report the difference from the drawn 6,180.
4. **Taiba identity (§14.5).** Keep the seed placeholders (CR / VAT / IBAN ending 7720, as Wave 2 draws); Finance line names as drawn («مستشفى طيبة التخصصي»).
5. **Rule dialogs (§14.6).** Keep Figma's fields; add the §6b reason Select + note as in earlier waves, and the «شوف سجل التدقيق» link on the confirm. Applies-from minimum = today + 7 days (commissions and points). Changes are scheduled (`rules.scheduled`) and prepend to `rules.history` + an audit entry (area commissions).
6. **Off-Nabdi (§14.8–9).** The three drawn reports are Noof follow-ups FU-30377 (Fahad Al-Anazi U-21352, new user) · FU-30361 (Munira, Taiba, cash) · FU-30352 (Salman, same doctor) with `offNabdi` fields; FU-30412 (Noof-drawn) is `finance: 'reviewed'`. Read with `offNabdiReports(state)`. «نطالب المزود» adds the 32 commission + 15% VAT (36.80) to the provider's next settlement and writes an audit entry; the drawn toast keeps «32 ر.س».
7. **Provider states (§14.10).** Accept: Tawazun / Diqqa / Dar Al-Dawa keep their Wave 2 request stages; Finance lines treat them as payees. Diqqa line rate 10% as drawn.
8. **Run on Thursday (§6.7).** «جهّز التسوية» starts the run for ST-1448-28. Run events are stamped with the drawn run-day times (Sun 11 Rajab 6:42 / 7:05 / 7:10 / 10:05); the demo clock itself doesn't move. Wafeq failure only with `?fail=wafeq` on the run page (first attempt fails, retry succeeds). After posting, totals freeze in `run.snapshot`, ST-1448-28 status → `running`, and ST-1448-29 (11–17 Rajab, transfer 18 Rajab) is created open, so later refunds and charges go there.
9. **Roles.** Approve & transfer: finance manager only (super admin disabled with the drawn tooltip). New action `settlement.message` (super · finance · financeManager) for «راسل المزود». Auditor: everything disabled with a read-only tooltip; rules «عدّل»: `rules.edit` (super · financeManager), finance sees it disabled.
10. **Ids.** Bank files `NB-BF-1448-<week>`, bank refs `TRF-1448-<week>-0091`, JV as drawn (ST-27 = JV-1448-0915). Weekly 768 primary icon `arrow-swap-horizontal`.
11. **Store.** SCHEMA 6; `data.rules`; namespace `finance` (+ parts tabs · run · statement · rules).

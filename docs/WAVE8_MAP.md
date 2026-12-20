# Wave 8 Shipping & delivery + Noof — Figma map

Read-only extraction from file C `afc9UXD5DRL9n7NsIVm1cP`, pages «Shipping & delivery» `1002:4` and «Noof» `1002:5`, for coding Wave 8. Nothing in Figma or in the source was edited.

How it was read (same method as WAVE5/6/7_MAP):
- Read-only `use_figma` dumps of every AR frame: text in layer order, component set + variant of each instance, Iconsax icon names, prototype reactions (incl. after-timeout navigations), and the bubble fill variables. EN frames were read as compact text dumps (+ the EN detail page-action order and the EN reactions of the Noof detail/settings frames).
- `get_design_context` and screenshots were not needed: dumps + WAVE1_MAP §4.10–4.11 / §6 + the Wave 0 `ops/noof-conversation` composition were enough.
- **Figma wins on screen.** Conflicts are in §14, gaps in §15. Computed numbers win over drawn ones (brief §6a): differences in §12.
- **Reading order.** AR frames lay their children out left→right in code order. Every list below gives the **reading order** (AR right→left, EN left→right).

Sections: 0 Frames · 1 Shared patterns · 2 Shipping tabs · 3 Shipment SH-90377 · 4 Noof tabs · 5 Conversation NF-88213 (+ taken over) · 8 768 + states · 9 Dialogs · 10 Toasts · 11 Flows · 12 Seed deltas + maths · 13 Code map · 14 Conflicts · 15 Gaps · 16 Not read · 17 Lead decisions · 18 Builder split.

---

## 0. Frames and node ids (76 = 38 AR + 38 EN; all verified on the live pages)

### Shipping & delivery `1002:4` (19 AR + 19 EN)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Tabs `1017:53` | Shipments | `1017:55` | `1023:2913` | `/shipping` = `?tab=shipments` |
| | Late | `1017:1172` | `1023:4371` | `?tab=late` |
| | Zones & fees | `1017:1619` | `1023:5150` | `?tab=zones` |
| | Settings | `1017:2085` | `1023:5975` | `?tab=settings` |
| Detail & states `1018:1837` | Shipment SH-90377 (late) | `1018:1839` | `1023:6717` | `/shipping/SH-90377` |
| | Late 768 | `1018:2283` | `1023:7427` | `?tab=late` at 768 |
| | Late empty | `1018:2815` | `1023:8115` | `?tab=late`, 0 late (sidebar count hidden) |
| Overlays `1019:2818` | Dialog Notify patient (512) | `1019:3027` | `1023:8755` | |
| | Dialog Open ticket (512) | `1019:3211` | `1023:8840` | |
| | Dialog Edit zone (512) | `1019:3328` | `1023:8893` | → Confirm fees |
| | Dialog New zone (512) | `1019:3586` | `1023:8956` | |
| | Alert Confirm fees (440, audit link) | `1019:3747` | `1023:9033` | |
| | Alert Save settings (440) | `1019:3805` | `1023:9066` | |
| | Toasts Notified · Ticket · Fees · Zone added · Settings · Printed | `1019:3917` `3939` `3961` `3983` `4005` `4027` | `1023:9090` `9117` `9133` `9149` `9165` `9181` | |

### Noof `1002:5` (19 AR + 19 EN)

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Tabs `1021:53` | Conversations | `1021:55` | `1025:8469` | `/noof` = `?tab=conversations` |
| | Handed over | `1021:1168` | `1025:9670` | `?tab=handed-over` |
| | Follow-ups | `1021:1631` | `1025:10480` | `?tab=follow-ups` |
| | Settings (1440×1241) | `1021:2090` | `1025:11289` (1440×1159) | `?tab=settings` |
| Conversation & states `1022:1875` | Conversation NF-88213 (waiting) | `1022:1877` | `1025:12103` | `/noof/NF-88213` |
| | Taken over (1440×943, composer) | `1022:2271` | `1025:12763` | same, after Take over |
| | Handed over 768 | `1022:2671` | `1025:13444` | `?tab=handed-over` at 768 |
| | Handed over empty | `1022:3203` | `1025:13980` | 0 handovers |
| Overlays `1022:3566` | Alert Take over (440) | `1022:3650` | `1025:14606` | |
| | Dialog Create ticket (512) | `1022:3867` | `1025:14630` | |
| | Dialog Add knowledge (512) | `1022:3984` | `1025:14683` | also «عدّل» on each item |
| | Alert Save rules (440, audit link) | `1022:4074` | `1025:14744` | |
| | Alert Hand back (440) | `1022:4128` | `1025:14777` | |
| | Toasts Taken · Ticket · Knowledge · Settings · Handed back · Reply | `1022:4240` `4262` `4284` `4306` `4328` `4350` | `1025:14801` `14828` `14844` `14860` `14876` `14892` | |

Signed-in user in every frame: **Reem** «ريم الحربي · مشرفة عامة» «رح» / "RH". No role views drawn. No 768 frames for Shipments, Zones, Settings, SH-90377, Conversations, Follow-ups, Noof Settings or the conversation page.

Breadcrumbs (Portal Header):
- Lists: «الرئيسية › الشحن والتوصيل» / "Home › Shipping & delivery"; «الرئيسية › نوف» / "Home › Noof".
- Details: «الرئيسية › الشحن والتوصيل › SH-90377», «الرئيسية › نوف › NF-88213». The module crumb links to **Shipments** / **Conversations** in the prototype (code: DETAILS `parent`, §14.14).
- 768: two levels «الشحن والتوصيل › المتأخرة» / "Shipping & delivery › Late", «نوف › المحوّلة» / "Noof › Handed over".
- Sidebar counts drawn: Shipping **3**, Noof **12** (Late empty frame: Shipping count hidden).

---

## 1. Shared patterns on both pages

| Figma part | Spec | Code (existing) |
|---|---|---|
| Page layout 1440 | Sidebar 256 + Main 1184 (content 1120). **No side nav.** Tabs row: Tabs `Style=Segmented` at the start, Page actions at the end | `portal/page-top.jsx` + `routes.js` tabs |
| Tabs | Shipping «الشحنات · المتأخرة · المناطق والرسوم · الإعدادات» / "Shipments · Late · Zones & fees · Settings" (354). Noof «المحادثات · المحوّلة · رسائل المتابعة · الإعدادات» / "Conversations · Handed over · Follow-ups · Settings" (344). **768 short AR**: «المناطق» (Shipping tab 3), «المتابعة» (Noof tab 3); EN 768: "Zones" short, Noof EN unchanged | `pages.shipping.tabs`, `pages.noof.tabs` (no short set yet) |
| Stat Card | 4 × 268 on Shipments and Conversations only, all `Trend=Neutral` | `nabdi/stat-card` |
| Filter Bar `Variant=Desktop` | Shipments and Conversations only. Reading order: count · search (636) · Select (180) · Select (160) · «مسح الفلاتر» `refresh` | `nabdi/filter-bar` |
| Table | `Table Row{Header/Row}` 1118, rows h60, last cell ⋯ `more` (Icon Button Ghost sm square). First column = name line + «‏ID · meta» line | `nabdi/data-table` |
| Note alert | One `Alert` (1120×50) under the tabs on Late (Warning `danger`), Zones (Info `info-circle`), Handed over (Warning `danger`), Follow-ups (Info `info-circle`) | `ui/alert` |
| Detail layout | **Main col 736 (start) + Side 360 (end)**, gap 24; actions on the Tabs row (no tabs); no record header card | as Waves 5–7 |
| Card head | Label 16 title; optional end slot = Button `Link` sm («شوف سجل التدقيق», «افتح التذكرة») | `GroupCard` |
| Info rows | label start, value end, h44 | `growth/parts InfoRows` |
| Settings cards | Form groups (Select pairs 335 + 335), Choice Row `Control=Switch` + Separators, Choice Row `Control=Radio` | `nabdi/choice-row`, `shared/form-group` |
| Dialog 512 / Alert 440 / Toast 360 | Toast AR 360×76, EN 360×68, all `Tone=Success` + `tick-circle`, after 1.6 s close or navigate (§10) | `nabdi/responsive-dialog`, `ui/alert-dialog`, `nabdi/notify.js` |
| Footers | AR: Outline (إلغاء / رجوع) left, Primary right ✓. EN: Outline first, Primary last ✓. **No destructive dialogs** on either page | — |
| Empty | `Empty{}` in a card 1120×336: icon, title, description, one Primary action | `ui/empty` |
| 768 cards | Card 656×212: top (icon tile 40 + name + «‏ID · meta» + Badge), Separator, two icon lines (icon 16 + text), Rail instead of sidebar, no page actions, no stats/alert | Wave 6/7 768 card pattern |

---

## 2. Shipping tabs

### 2.1 Shipments — AR `1017:55` · EN `1023:2913`
Actions: **Outline sm «صدّر» / "Export" `export`** only (no primary).

Stats (reading order):

| Label AR / EN | Value | Caption AR / EN | Icon | Source |
|---|---|---|---|---|
| شحنات اليوم / Shipments today | 486 | عن طريق OTO / Through OTO | `truck-fast` | aggregates ✓ |
| وصلت في وقتها / On time | ‪96.2%‬ | آخر 30 يوم / Last 30 days | `tick-circle` | aggregates ✓ |
| متأخرة / Late | 3 | أقدمها من أمس / Oldest from yesterday | `danger` | **computed** (status late; caption from the oldest `dueAt`: «أقدمها من أمس» / «من اليوم») |
| متوسط التوصيل / Average delivery | 5.4 ساعات / 5.4 hours | داخل الرياض / Within Riyadh | `timer-1` | aggregates ✓ |

Filter Bar: count «6 شحنات من 486» / "6 of 486 shipments" · search «دوّر برقم الطلب أو البوليصة» / "Search by order or waybill no." · «كل المناطق» / "All zones" (layer «Clinic», 180) · «كل الأوضاع» / "All statuses" (160) · «مسح الفلاتر» / "Clear filters".

Columns (reading order): الشحنة · شركة الشحن · المنطقة · الوضع · الموعد · ⋯ / Shipment · Carrier · Zone · Status · Due.

| Shipment (name / «‏ID · order») AR / EN | Carrier | Zone | Badge | Due |
|---|---|---|---|---|
| صيدلية الريحان ← نورة العتيبي · ‏SH-90412 · OR-55871 / Al Rayhan → Noura Al-Otaibi | سمسا / SMSA | الرياض · نفس اليوم / Riyadh · same day | Info «بالطريق» / "On the way" | اليوم 6:00 م / Today 6:00 pm |
| صيدلية الريحان ← خالد المطيري · ‏SH-90398 · OR-55860 | ريدبوكس / Redbox | الرياض · نفس اليوم | Success «وصلت» / "Delivered" | اليوم 4:00 م |
| صيدليات الدواء ← ريما الشهري · ‏SH-90377 · OR-55844 / Al-Dawaa → Reema Al-Shehri | أرامكس / Aramex | جدة · اليوم الثاني / Jeddah · next day | **Destructive «متأخرة» / "Late"** | أمس 8:00 م / Yesterday 8:00 pm |
| صيدلية النهدي ← سلمان القحطاني · ‏SH-90371 · OR-55839 / Al Nahdi → Salman Al-Qahtani | جي آند تي / J&T | الدمام · اليوم الثاني / Dammam · next day | Info «بالطريق» | اليوم 8:00 م |
| صيدلية الريحان ← هند السالم · ‏SH-90366 · OR-55831 | سمسا | أبها · اليوم الثاني / Abha · next day | Secondary «تتجهّز» / "Preparing" | بكرة 8:00 م / Tomorrow 8:00 pm |
| صيدليات الدواء ← فهد الدوسري · ‏SH-90359 · OR-55826 | سبل / SPL | المدينة · اليوم الثاني / Madinah · next day | Info «بالطريق» | اليوم 8:00 م |

Only the SH-90377 row is wired (→ detail). Pharmacy names are Figma's real chains → the seed's fictional names (§12.1).

### 2.2 Late — AR `1017:1172` · EN `1023:4371`
Actions: Outline sm «صدّر» only. Alert Warning `danger`: «3 شحنات تأخرت عن موعدها. بلّغ المريض بالنصية أو واتساب، ولو تأخرت أكثر من يومين افتح تذكرة.» / "3 shipments are past their due time. Tell the patient by SMS or WhatsApp, and open a ticket if it is more than 2 days late." No stats, no filter.

Columns (reading order): الشحنة · السبب من OTO · متأخرة من · الوضع · المريض · ⋯ / Shipment · Reason from OTO · Late since · Status · Patient.

| Shipment (name / «‏ID · carrier · city») | Reason | Late since | Badge | Patient | → |
|---|---|---|---|---|---|
| صيدليات الدواء ← ريما الشهري · ‏SH-90377 · أرامكس · جدة / Al-Dawaa → Reema Al-Shehri · SH-90377 · Aramex · Jeddah | العنوان ناقص · رقم المبنى / Address incomplete · building no. | أمس 8:00 م / Yesterday 8:00 pm | **Destructive «متأخرة يوم» / "1 day late"** | انبلّغ / Notified | row → detail |
| صيدلية النهدي ← عبدالله الغامدي · ‏SH-90302 · سمسا · الطائف | ضغط عند شركة الشحن / Carrier backlog | اليوم 12:00 م / Today 12:00 pm | Warning «متأخرة» / "Late" | ما انبلّغ / Not notified | ⋯ → **Notify** |
| صيدلية الريحان ← منيرة الحربي · ‏SH-90288 · ريدبوكس · الرياض | ما أحد استلم / No one to receive it | اليوم 2:00 م / Today 2:00 pm | Warning «متأخرة» | ما انبلّغ | ⋯ → **Notify** |

Note: the Shipments tab shows SH-90377 as «متأخرة» (Destructive) while Late shows «متأخرة يوم» (Destructive) and today's lates as Warning «متأخرة». Rule (§17.6): late since a previous day → Destructive «متأخرة يوم / يومين…»; late today → Warning «متأخرة».

### 2.3 Zones & fees — AR `1017:1619` · EN `1023:5150`
Actions: **Primary «منطقة جديدة» / "New zone" `add`** → New zone dialog.
Alert Info: «تغيير الرسوم يطبّق على الطلبات الجديدة بس، من التاريخ اللي تختاره، وينحفظ في سجل التدقيق.» / "Fee changes apply to new orders only, from the date you pick, and are saved in the audit log."

Columns (reading order): المنطقة · نفس اليوم · اليوم الثاني · الوضع · الطلبات هالشهر · ⋯ / Zone · Same day · Next day · Status · Orders this month.

| Zone (name / «‏ID · cut-off») AR / EN | Same day | Next day | Badge | Orders | → |
|---|---|---|---|---|---|
| الرياض · ‏ZN-01 · الطلب قبل 2:00 م / Riyadh · ZN-01 · order before 2:00 pm | 25 ر.س / SAR 25 | 20 ر.س / SAR 20 | Success «شغّالة» / "Active" | 6,840 | **row → Edit zone** |
| جدة · مكة · المدينة · ‏ZN-02 · الطلب قبل 2:00 م | 30 ر.س | 25 ر.س | Success «شغّالة» | 4,215 | ⋯ → Edit zone (Riyadh copy) |
| الدمام · الخبر · ‏ZN-03 · الطلب قبل 2:00 م | 30 ر.س | 25 ر.س | Success | 2,390 | — |
| باقي مناطق المملكة · ‏ZN-04 · اليوم الثاني بس / Rest of the Kingdom · ZN-04 · next day only | — | 35 ر.س | Success | 1,960 | — |

### 2.4 Settings — AR `1017:2085` · EN `1023:5975`
Actions: **Primary «احفظ الإعدادات» / "Save settings" `tick-circle`** → Save settings alert.

Main col 736 (top → bottom):

| Card | Content (reading order) AR / EN |
|---|---|
| آخر وقت للطلب / Order cut-off | row: **«آخر وقت لتوصيل نفس اليوم» / "Same-day cut-off"** Select «2:00 م» / "2:00 pm" + hint «بعده ينتقل الطلب لليوم الثاني» / "After it, orders move to next day" · **«أيام التوصيل» / "Delivery days"** Select «السبت إلى الخميس» / "Saturday to Thursday" |
| البوليصة / Waybill | Choice Row Switch on «تطلع البوليصة تلقائي» / "Create the waybill automatically" — «أول ما توافق الصيدلية على الطلب تطلع البوليصة من OTO» / "As soon as the pharmacy accepts the order, OTO creates the waybill"; Separator; Switch on «أرسل رابط التتبع للمريض» / "Send the tracking link to the patient" — «بالنصية وواتساب، ومعها إشعار التطبيق» / "By SMS and WhatsApp, with an app notification" |
| اختيار شركة الشحن / Choosing the carrier | Radio rows: ● «الأرخص اللي يوصل في الوقت» / "Cheapest that arrives on time" — «OTO يقارن أكثر من 25 شركة» / "OTO compares 25+ carriers" · ○ «الأسرع دايم» / "Always the fastest" — «حتى لو كان أغلى» / "Even if it costs more" · ○ «شركة ثابتة لكل منطقة» / "A fixed carrier per zone" — «تختارها من المناطق والرسوم» / "Set it under Zones & fees" |

Side 360:
- Card «الربط مع OTO» / "OTO connection": الحالة / Status «متصل» / "Connected" · شركات الشحن / Carriers «27 شركة» / "27 carriers" · آخر مزامنة / Last sync «اليوم · 9:41 ص» / "Today · 9:41 am" · الحساب / Account «nabdi-ops».
- Card «آخر تغيير» / "Last change" (stretched to equal height, 403) + Link sm «شوف سجل التدقيق» / "View audit log" (not wired): التغيير / Change «آخر وقت من 1:00 م إلى 2:00 م» / "Cut-off from 1:00 pm to 2:00 pm" · بواسطة / By «ريم الحربي» · يطبّق من / Applies from «1 جمادى الآخرة 1448».

---

## 3. Shipment SH-90377 — AR `1018:1839` · EN `1023:6717`

Actions (AR reading order, right→left): **Primary «بلّغ المريض» `sms`** → Notify · Outline «افتح تذكرة» `message-text` → Open ticket · **Outline sm** «اطبع البوليصة» `document-text` → toast Printed.
EN order (left→right): "Open a ticket" · "Print waybill" · **"Notify the patient"** — not a mirror of AR (§14.9).

Main col 736:
- Alert **Destructive** `info-circle`: «متأخرة يوم: OTO يقول العنوان ناقص رقم المبنى. أرامكس بتحاول مرة ثانية اليوم قبل 8:00 م.» / "1 day late: OTO says the address is missing the building number. Aramex will try again today before 8:00 pm."
- Card «التتبع من OTO» / "Tracking from OTO": timeline 6 steps (rail dot 24 + line; done = `tick-circle`, next = `clock`, last = empty dot):
  1. انطلب الطلب / Order placed — الثلاثاء 6 رجب · 3:12 م / Tue 6 Rajab · 3:12 pm
  2. طلعت البوليصة تلقائي / Waybill created automatically — الثلاثاء 6 رجب · 3:20 م · أرامكس / … · Aramex
  3. استلمتها شركة الشحن / Picked up by carrier — الأربعاء 7 رجب · 10:05 ص
  4. ما قدرنا نوصلها / Delivery attempt failed — الأربعاء 7 رجب · 6:40 م · العنوان ناقص / … · address incomplete (drawn with `tick-circle`, not an error dot)
  5. محاولة ثانية / Second attempt — اليوم قبل 8:00 م / Today before 8:00 pm (`clock`)
  6. وصلت / Delivered — «—»
- Card «الطلب» / "Order": رقم الطلب / Order no. «OR-55844» · الصيدلية / Pharmacy «صيدليات الدواء · فرع الروضة» / "Al-Dawaa · Al Rawdah branch" · الأصناف / Items «3 أصناف · منها دواء مبرّد» / "3 items · 1 needs cooling" · رسوم التوصيل / Delivery fee «25 ر.س · اليوم الثاني» / "SAR 25 · next day".

Side 360:
- Card «البوليصة» / "Waybill": رقم البوليصة / Waybill no. «AWB 4471 2098 113» · شركة الشحن / Carrier «أرامكس عن طريق OTO» / "Aramex via OTO" · اختارها / Chosen by «الأرخص اللي يوصل في الوقت» / "Cheapest that arrives on time" · الوزن / Weight «1.2 كجم» / "1.2 kg".
- Card «المريض» / "Patient" (stretched, 530): الاسم «ريما الشهري» · الجوال «‪+966 54 ••• 7720‬» · العنوان / Address «جدة · حي الروضة · شارع الأمير سلطان» / "Jeddah · Al Rawdah · Prince Sultan St" · آخر رسالة / Last message «أمس 7:10 م · نصية وواتساب» / "Yesterday 7:10 pm · SMS and WhatsApp".

---

## 4. Noof tabs

### 4.1 Conversations — AR `1021:55` · EN `1025:8469`
Actions: Outline sm «صدّر» only.

Stats (reading order):

| Label AR / EN | Value | Caption AR / EN | Icon | Source |
|---|---|---|---|---|
| محادثات اليوم / Conversations today | 3,412 | التطبيق وواتساب والموقع / App, WhatsApp and website | `message-text` | aggregates ✓ |
| حلّتها نوف / Solved by Noof | ‪87%‬ | بدون موظف / Without staff | `tick-circle` | aggregates ✓ |
| محوّلة / Handed over | 12 | تنتظر موظف / Waiting for staff | `profile-2-user` | **computed** (= sidebar) |
| متوسط رد نوف / Noof reply time | 4 ثواني / 4 seconds | آخر 30 يوم / Last 30 days | `timer-1` | aggregates ✓ |

Filter Bar: «6 محادثات من 3,412» / "6 of 3,412 conversations" · «دوّر بالاسم أو الجوال» / "Search by name or mobile" · «كل القنوات» / "All channels" · «كل الأوضاع» / "All statuses" · «مسح الفلاتر».

Columns (reading order): المستخدم · الموضوع · آخر رسالة · الوضع · الرسائل · ⋯ / User · Topic · Last message · Status · Messages.

| User / «‏ID · channel» | Topic AR / EN | Last | Badge | Msgs |
|---|---|---|---|---|
| منيرة الحربي · ‏NF-88213 · واتساب | انخصم مبلغ الحجز مرتين / Booking charged twice | اليوم · 9:38 ص / Today · 9:38 am | Warning «محوّلة لموظف» / "With staff" | 9 |
| سلمان القحطاني · ‏NF-88207 · التطبيق | أقرب عيادة أسنان تفتح الحين / Nearest dental clinic open now | اليوم · 9:31 ص | Success «حلّتها نوف» / "Solved by Noof" | 6 |
| نورة العتيبي · ‏NF-88199 · التطبيق | وين وصل طلب الصيدلية / Where is my pharmacy order | اليوم · 9:24 ص | Success | 4 |
| فهد الدوسري · ‏NF-88190 · واتساب | يبي يكلم موظف / Asked for a person | اليوم · 9:12 ص | Warning «محوّلة لواتساب» / "Moved to WhatsApp" | 3 |
| هند السالم · ‏NF-88184 · الموقع | أسعار الزيارة المنزلية / Home visit prices | اليوم · 9:05 ص | Success | 5 |
| عبدالله الغامدي · ‏NF-88171 · التطبيق | ألم في الصدر وضيق نفس / Chest pain and short of breath | اليوم · 8:51 ص | Destructive «طوارئ · 997» / "Emergency · 997" | 2 |

Only NF-88213 is wired (→ detail).

### 4.2 Handed over — AR `1021:1168` · EN `1025:9670`
No actions. Alert Warning `danger`: «12 محادثة تنتظر موظف. أقدمها من 18 دقيقة، والهدف أقل من 15 دقيقة.» / "12 conversations are waiting for staff. The oldest has waited 18 minutes; the target is under 15."

Columns (reading order): المستخدم · ليش تحوّلت · تنتظر من · الوضع · مع مين · ⋯ / User · Why it was handed over · Waiting · Status · With.

| User / «‏ID · channel» | Why AR / EN | Waiting | Badge | With | → |
|---|---|---|---|---|---|
| فهد الدوسري · ‏NF-88190 · واتساب | طلب يكلم موظف / Asked for a person | 18 دقيقة / 18 min | Warning «تنتظر» / "Waiting" | ما أحد / No one | — |
| منيرة الحربي · ‏NF-88213 · واتساب | شكوى دفع / Payment complaint | 11 دقيقة | Warning «تنتظر» | ما أحد | row → detail; ⋯ → **Take over** alert |
| ريما الشهري · ‏NF-88166 · التطبيق | نوف ما عرفت ترد مرتين / Noof could not answer twice | 6 دقائق / 6 min | Info «مع موظف» / "With staff" | سارة العنزي / Sarah Al-Anazi | — |
| خالد المطيري · ‏NF-88152 · واتساب | يبي يلغي موعد بعد وقت الإلغاء / Cancel after the free window | 3 دقائق / 3 min | Info «مع موظف» | ماجد القرني / Majed Al-Qarni | — |

### 4.3 Follow-ups — AR `1021:1631` · EN `1025:10480`
No actions. Alert Info: «نوف ترسل سؤال بعد كل زيارة أو طلب. لو قال المريض إنه دفع برا نبضي، يروح البلاغ للمالية تلقائي.» / "Noof asks a question after every visit or order. If the patient says they paid outside Nabdi, the report goes to Finance automatically."

Columns (reading order): المريض ← المزود · السؤال · الرد · النتيجة · انرسلت · ⋯ / Patient → provider · Question · Reply · Result · Sent.

| Patient → provider / «‏ID · kind» | Question | Reply | Badge | Sent |
|---|---|---|---|---|
| هند السالم ← عيادات نجد سمايل · ‏FU-30412 · بعد الزيارة / Hind Al-Salem → Najd Smile · FU-30412 · after visit | كيف كانت زيارتك؟ / How was your visit? | دفعت 300 ريال كاش للعيادة / I paid SAR 300 cash at the clinic | Warning «دفع برا نبضي» / "Paid outside Nabdi" | أمس 7:00 م / Yesterday 7:00 pm |
| نورة العتيبي ← مستشفى طيبة · ‏FU-30405 · بعد الزيارة | كيف كانت زيارتك؟ | ممتازة، الدكتور واضح / Great, the doctor was clear | Success «تقييم 5» / "Rated 5" | أمس 6:30 م |
| ريما الشهري ← صيدليات الدواء · ‏FU-30398 · بعد الطلب / … · after order | وصلك طلبك كامل؟ / Did your order arrive complete? | للحين ما وصل / Not yet | Destructive «شكوى شحن» / "Shipping complaint" | أمس 9:00 م |
| فهد الدوسري ← عيادات الأندلس · ‏FU-30390 · بعد الزيارة | كيف كانت زيارتك؟ | — | Secondary «ما ردّ» / "No reply" | أمس 5:00 م |

No row is wired (log: follow-up rows → Finance off-Nabdi reports, file B).

### 4.4 Settings — AR `1021:2090` (1440×1241) · EN `1025:11289`
Actions (AR reading order): **Primary «احفظ الإعدادات» `tick-circle`** → Save rules · Outline «أضف معلومة» / "Add knowledge" `add` → Add knowledge. EN: Add knowledge · Save settings.

Main col 736:
- Card «الأجوبة والمعلومات» / "Answers and knowledge": 4 rows h78 with Separators. Row reading order: icon tile 40 `document-text` · question + meta · Outline sm «عدّل» / "Edit" (→ Add knowledge dialog).
  1. وش سياسة الإلغاء؟ / What is the cancellation policy? — الحجوزات · عُدّل 2 رجب / Bookings · edited 2 Rajab
  2. متى يرجع المبلغ بعد الاسترداد؟ / When does a refund arrive? — الدفع · عُدّل 28 جمادى الآخرة / Payments · edited 28 Jumada II
  3. كم رسوم التوصيل؟ / How much is delivery? — الشحن · عُدّل 1 رجب / Shipping · edited 1 Rajab
  4. وش الفرق بين الزيارة المنزلية والعادية؟ / Home visit vs clinic visit? — الخدمات · عُدّل 20 جمادى الآخرة / Services · edited 20 Jumada II
  - Footer caption: «148 معلومة · 4 تظهر هنا» / "148 items · 4 shown".
- Card «متى تحوّل نوف لموظف» / "When Noof hands over": 4 Choice Row Switch (all **on**) + Separators:
  - لو طلب المستخدم يكلم موظف / When the user asks for a person — تحوّل على طول / Hands over at once
  - شكوى دفع أو استرداد / Payment or refund complaint — تحوّل وتفتح تذكرة دفع / Hands over and opens a payment ticket
  - لو ما عرفت ترد مرتين / When Noof cannot answer twice — تحوّل لموظف في نفس القناة / Hands over in the same channel
  - أعراض طارئة / Emergency symptoms — ترد على طول: اتصل على 997، وتبلّغ الموظف / Replies at once: call 997, and alerts staff
- Card «أوقات الموظفين» / "Staff hours": row (reading order) «الأحد إلى الخميس» / "Sunday to Thursday" Select «8:00 ص إلى 12:00 ص» / "8:00 am to 12:00 am" · «الجمعة والسبت» / "Friday and Saturday" Select «4:00 م إلى 12:00 ص» / "4:00 pm to 12:00 am"; caption «برا الأوقات ترد نوف وتقول للمستخدم متى يرد عليه الموظف.» / "Outside these hours Noof replies and tells the user when staff will answer."

Side 360:
- Card «التحويل لواتساب» / "WhatsApp handover": رقم نبضي / Nabdi number «‪+966 11 ••• 0920‬» · الحالة «متصل» · الموظفين المتاحين الحين / Staff online now «4 من 6» / "4 of 6".
- Card «آخر تغيير» / "Last change" (stretched to 828) + Link «شوف سجل التدقيق»: التغيير «شغّلنا قاعدة الأعراض الطارئة» / "Turned on the emergency rule" · بواسطة «ريم الحربي» · يطبّق من «3 رجب 1448».

The 15-minute wait target is only in the Handed-over alert (not a setting).

---

## 5. Conversation NF-88213 — waiting AR `1022:1877` · EN `1025:12103`; taken over AR `1022:2271` · EN `1025:12763`

Actions (AR reading order):
- Waiting: **Primary «خذ المحادثة» / "Take over" `profile-2-user`** → Take over alert · Outline «سوّ تذكرة» / "Create a ticket" `message-text` → Create ticket.
- Taken over: **Primary «رجّعها لنوف» / "Hand back to Noof" `refresh`** → Hand back · Outline «سوّ تذكرة».
- EN: Create a ticket · Take over / Hand back to Noof ✓.

Side 360:
- Card «المستخدم» / "User": الاسم «منيرة الحربي» · الجوال «‪+966 50 ••• 6614‬» · الحجز / Booking «350 ر.س · ‏BK-48390» / "BK-48390 · SAR 350" · القناة / Channel «واتساب».
- Card «التحويل» / "Handover" + Link sm «افتح التذكرة» / "Open ticket" (not wired): السبب / Reason «شكوى دفع» · القاعدة / Rule «شكوى دفع أو استرداد» / "Payment or refund complaint" · تنتظر من / Waiting «11 دقيقة» / "11 min" → taken over: **«مع ريم الحربي» / "With Reem Al-Harbi"** (label unchanged, §14.12) · التذكرة / Ticket «NB-T-2287 · دفع» / "NB-T-2287 · Payment".

Main col 736:
- Alert: waiting Warning `danger` «نوف حوّلت المحادثة لأن فيها شكوى دفع. تنتظر موظف من 11 دقيقة.» / "Noof handed this over because it is a payment complaint. Waiting for staff for 11 minutes."; taken Info `info-circle` «أنت ماسكة المحادثة الحين، ونوف واقفة. ردودك توصل لمنيرة على واتساب.» / "You have this conversation now and Noof is paused. Your replies reach Munira on WhatsApp."
- Card «المحادثة» / "Conversation": transcript (row = bubble 468 + spacer 218, gap 12):
  1. user (`muted`, start) «السلام عليكم، انخصم مبلغ الحجز مرتين من بطاقتي» / "Hi, the booking amount was charged twice on my card" — «منيرة · 9:26 ص»
  2. Noof (`accent`, end) «هلا منيرة، شيّكت على حجزك BK-48390: فيه عملية وحدة ناجحة بـ 350 ر.س، والثانية معلّقة من البنك وترجع خلال 3 أيام عمل.» / "Hi Munira, I checked booking BK-48390: one payment of SAR 350 went through, and the second is on hold at the bank and returns within 3 working days." — «نوف · 9:26 ص»
  3. user «بس أنا أشوفها مخصومة مو معلّقة، أبي أكلم أحد» / "But I see it taken, not on hold. I want to talk to someone" — «منيرة · 9:37 ص»
  4. Noof «أكيد، حوّلتك لفريق نبضي. بيرد عليك موظف خلال دقائق هنا في واتساب.» / "Sure, I have passed you to the Nabdi team. Someone will reply here on WhatsApp within minutes." — «نوف · 9:38 ص»
  5. (taken over only) staff (`primary` fill, end) «هلا منيرة، معك ريم من فريق نبضي. شيّكت مع البنك والمبلغ الثاني بيرجع لبطاقتك، وفتحت لك تذكرة نتابعها.» / "Hi Munira, this is Reem from the Nabdi team. I checked with the bank: the second amount will go back to your card, and I opened a ticket to follow it." — «ريم · 9:41 ص»
- Composer (taken over only) after a Separator: Textarea 594×96 `State=Placeholder` «اكتبي ردك هنا» / "Write your reply here" + **Primary «أرسل» / "Send" `send-2`** (84) → toast Reply; caption «يوصل على واتساب · المستخدم يشوف اسمك الأول بس» / "Goes by WhatsApp · the user sees your first name only".

Fills verified: user `muted`, Noof `accent`, staff `primary` — matches `ops/noof-conversation.jsx` (user at the logical start).

---

## 8. 768 and states

### 8.1 Late 768 — AR `1018:2283` · EN `1023:7427`
Crumb «الشحن والتوصيل › المتأخرة»; short tabs «الشحنات · المتأخرة · المناطق · الإعدادات» / "Shipments · Late · Zones · Settings"; **no Export, no alert**. Cards (icon tile `truck-fast`): name «صيدليات الدواء ← ريما الشهري», «‏SH-90377 · أرامكس · جدة», Badge; line `danger` reason; line `sms` «انبلّغ المريض» / "Patient notified" · «ما انبلّغ المريض» / "Patient not notified". SH-90377 card → detail.

### 8.2 Late empty — AR `1018:2815` · EN `1023:8115`
Tabs + Outline «صدّر» kept. Empty `truck-fast`: «ما فيه شحنات متأخرة» / "No late shipments" — «كل الشحنات ماشية في وقتها. نرسل لك تنبيه أول ما تتأخر وحدة.» / "Every shipment is on time. We alert you as soon as one runs late." — Primary «شوف الشحنات» / "View shipments" → Shipments. Sidebar Shipping count hidden.

### 8.3 Handed over 768 — AR `1022:2671` · EN `1025:13444`
Crumb «نوف › المحوّلة»; short tab «المتابعة»; no alert. Cards (icon tile `message-text`): name, «‏NF-… · channel», Badge; reason line (icon per reason: `profile-2-user` asked, `wallet-money` payment, `danger` failed twice); second line `timer-1` «تنتظر من 18 دقيقة» / "Waiting 18 min" or `profile-2-user` «مع سارة العنزي» / "With Sarah Al-Anazi". 3 cards (NF-88190, 88213, 88166). NF-88213 → detail.

### 8.4 Handed over empty — AR `1022:3203` · EN `1025:13980`
Empty `message-text`: «ما فيه محادثات تنتظر» / "No conversations waiting" — «نوف ماسكة كل المحادثات الحين. أول ما تحوّل وحدة تظهر هنا.» / "Noof is handling every conversation now. Handovers show up here." — Primary «شوف المحادثات» / "View conversations" → Conversations.

---

## 9. Dialogs (AR id / EN id)

### 9.1 Notify patient — Dialog 512 · AR `1019:3027` · EN `1023:8755`
Title «بلّغ المريض» / "Notify the patient"; sub «ريما الشهري · SH-90377» / "Reema Al-Shehri · SH-90377"; close `nabdi-x`.
«يوصل عن طريق» / "Sent by": Choice Row Checkbox ✓ «رسالة نصية» / "SMS" · ✓ «واتساب» · ✓ «إشعار التطبيق» / "App notification" · ☐ «الإيميل» / "Email".
«الرسالة» / "Message" Textarea (filled): «هلا ريما، طلبك من صيدليات الدواء تأخر يوم لأن العنوان ناقص رقم المبنى. أرسلي رقم المبنى هنا: nabdi.sa/a/9F2» / "Hi Reema, your Al-Dawaa order is a day late because the address is missing the building number. Send it here: nabdi.sa/a/9F2".
Footer «إلغاء» · **«أرسل» / "Send"** → toast Notified. = Send-to-user block (`ChannelChoices`, never app-only).

### 9.2 Open ticket — Dialog 512 · AR `1019:3211` · EN `1023:8840`
Title «افتح تذكرة» / "Open a ticket"; sub «تنربط بالشحنة SH-90377 والطلب OR-55844» / "Linked to shipment SH-90377 and order OR-55844".
Row (reading order): «النوع» / "Class" Select «شحن» / "Shipping" · «المسؤول» / "Owner" Select «فريق التشغيل» / "Operations team". «ملاحظة» / "Note" Textarea «تأخر يوم والمريضة ردّت على الرسالة. تابعوا مع أرامكس.» / "A day late and the patient replied. Follow up with Aramex." + hint «مدة الرد 48 ساعة» / "48-hour response time".
Footer «إلغاء» · **«افتح التذكرة» / "Open ticket"** → toast Ticket.

### 9.3 Edit zone — Dialog 512 · AR `1019:3328` · EN `1023:8893`
Title «عدّل رسوم الرياض» / "Edit Riyadh fees"; sub «ZN-01 · تطبق على الطلبات الجديدة بس» / "ZN-01 · applies to new orders only".
Row (reading order): «نفس اليوم (ر.س)» / "Same day (SAR)" Input «22» + hint «الحالي 25» / "Now 25" · «اليوم الثاني (ر.س)» / "Next day (SAR)" Input «20» + hint «ما تغيّر» / "Unchanged".
«يطبّق من» / "Applies from" Date Field `Calendar=Hijri, Display=Short` «15 رجب 1448» + hint «يوافق 24 ديسمبر 2026» / "Same as 24 Dec 2026".
Footer «إلغاء» · **«كمّل» / "Continue"** → Confirm fees (swap). **No reason / note fields** (§14.5).

### 9.4 New zone — Dialog 512 · AR `1019:3586` · EN `1023:8956`
Title «منطقة جديدة» / "New zone"; sub «تقدر تضيف مدن لها رسوم خاصة» / "Add cities with their own fees".
«اسم المنطقة» / "Zone name" Input «القصيم» / "Qassim" · «المدن» / "Cities" Select «بريدة · عنيزة · الرس» / "Buraydah · Unaizah · Ar Rass" (multi) · row: «نفس اليوم (ر.س)» Input «—» + hint «اتركه فاضي لو ما فيه» / "Leave empty if not offered" · «اليوم الثاني (ر.س)» Input «30» · «يبدأ من» / "Starts" Date Field Hijri «15 رجب 1448».
Footer «إلغاء» · **«أضف المنطقة» / "Add zone"** → toast Zone added.

### 9.5 Confirm fees — Alert 440 · AR `1019:3747` · EN `1023:9033`
«تغيّر رسوم الرياض؟» / "Change the Riyadh fees?" — «نفس اليوم من 25 إلى 22 ر.س. يطبّق من 15 رجب 1448 (24 ديسمبر 2026) على الطلبات الجديدة بس، وينحفظ في سجل التدقيق.» / "Same day from SAR 25 to SAR 22. Applies from 15 Rajab 1448 (24 Dec 2026) to new orders only, and is saved in the audit log." Link sm «شوف سجل التدقيق» (closes). Footer «رجوع» / "Back" · **«غيّر الرسوم» / "Change fees"** → toast Fees.

### 9.6 Save shipping settings — Alert 440 · AR `1019:3805` · EN `1023:9066`
«تحفظ إعدادات الشحن؟» / "Save the shipping settings?" — «آخر وقت لنفس اليوم يصير 2:00 م. يطبّق على الطلبات من بكرة 9 رجب، وينحفظ في سجل التدقيق.» / "Same-day cut-off becomes 2:00 pm. Applies to orders from tomorrow 9 Rajab, and is saved in the audit log." No audit link. Footer «رجوع» · **«احفظ» / "Save"** → toast Settings.

### 9.7 Take over — Alert 440 · AR `1022:3650` · EN `1025:14606`
«تمسكين المحادثة؟» / "Take over the conversation?" — «نوف بتوقف ويوصل لمنيرة: «معك ريم من فريق نبضي». تقدرين ترجّعينها لنوف بعدين.» / "Noof pauses and Munira gets: “This is Reem from the Nabdi team.” You can hand it back to Noof later." Footer «إلغاء» · **«امسكها» / "Take over"** → toast Taken.

### 9.8 Create ticket — Dialog 512 · AR `1022:3867` · EN `1025:14630`
Title «سوّ تذكرة» / "Create a ticket"; sub «تنربط بالمحادثة NF-88213 والحجز BK-48390» / "Linked to conversation NF-88213 and booking BK-48390". Row: «النوع» Select «دفع» / "Payment" · «المسؤول» Select «فريق المالية» / "Finance team". «ملاحظة» «المستخدمة تقول المبلغ انخصم مرتين. البنك يقول الثانية معلّقة. تابعوا لين ترجع.» / "The user says she was charged twice. The bank says the second is on hold. Follow up until it is returned." + hint «المحادثة كاملة تنحفظ مع التذكرة» / "The full conversation is saved with the ticket". Footer «إلغاء» · **«سوّ التذكرة» / "Create ticket"** → toast Ticket.

### 9.9 Add knowledge — Dialog 512 · AR `1022:3984` · EN `1025:14683`
Title «أضف معلومة لنوف» / "Add knowledge for Noof"; sub «نوف تستخدمها في ردودها من أول ما تحفظها» / "Noof uses it in replies as soon as you save".
«السؤال» / "Question" Input «متى يرجع المبلغ المعلّق من البنك؟» / "When does a held bank amount come back?" · «القسم» / "Category" Select «الدفع» / "Payments" · «الجواب بالعربي» / "Arabic answer" Textarea (RTL in both UIs) «المبلغ المعلّق مو خصم. يرجع لبطاقتك خلال 3 إلى 5 أيام عمل حسب البنك.» · «الجواب بالإنجليزي» / "English answer" Textarea `Dir=LTR` «A held amount is not a charge. It returns to your card in 3 to 5 working days, depending on the bank.»
Footer «إلغاء» · **«احفظ المعلومة» / "Save knowledge"** → toast Knowledge.

### 9.10 Save rules — Alert 440 · AR `1022:4074` · EN `1025:14744`
«تحفظ قواعد التحويل؟» / "Save the handover rules?" — «شغّلت «لو ما عرفت ترد مرتين». يطبّق على المحادثات الجديدة من الحين، وينحفظ في سجل التدقيق.» / "You turned on “When Noof cannot answer twice”. Applies to new conversations from now, and is saved in the audit log." Link «شوف سجل التدقيق» (closes). Footer «رجوع» · **«احفظ»** → toast Settings.

### 9.11 Hand back — Alert 440 · AR `1022:4128` · EN `1025:14777`
«ترجّعين المحادثة لنوف؟» / "Hand the conversation back to Noof?" — «نوف ترجع ترد على منيرة، والتذكرة NB-T-2293 تبقى مفتوحة.» / "Noof replies to Munira again, and ticket NB-T-2293 stays open." Footer «إلغاء» · **«رجّعها» / "Hand back"** → toast Handed back.

---

## 10. Toasts (all Success `tick-circle`; title + description; after 1.6 s)

| Key | AR | EN | Then |
|---|---|---|---|
| shipping notified | انبلّغت المريضة · نصية وواتساب وإشعار التطبيق | Patient notified · SMS, WhatsApp and app notification | close |
| shipping ticket | انفتحت التذكرة · NB-T-2291 · فريق التشغيل | Ticket opened · NB-T-2291 · Operations team | close |
| zone fees | تغيّرت رسوم الرياض · من 15 رجب 1448 | Riyadh fees changed · From 15 Rajab 1448 | → Zones |
| zone added | انضافت منطقة القصيم · ZN-05 · تبدأ 15 رجب | Qassim zone added · ZN-05 · starts 15 Rajab | → Zones |
| shipping settings | انحفظت الإعدادات · تطبّق من بكرة | Settings saved · Applies from tomorrow | → Settings |
| waybill printed | راحت البوليصة للطابعة · AWB 4471 2098 113 | Waybill sent to printer · AWB 4471 2098 113 | close |
| noof taken | مسكتي المحادثة · نوف واقفة · NF-88213 | You have the conversation · Noof paused · NF-88213 | → Taken over |
| noof ticket | انسوّت التذكرة · NB-T-2293 · فريق المالية | Ticket created · NB-T-2293 · Finance team | close |
| knowledge | انضافت المعلومة · نوف تستخدمها الحين | Knowledge added · Noof uses it now | → Settings |
| noof rules | انحفظت القواعد · للمحادثات الجديدة | Rules saved · For new conversations | → Settings |
| handed back | رجعت المحادثة لنوف · NF-88213 | Back with Noof · NF-88213 | → Handed over |
| reply | انرسل ردك · على واتساب | Reply sent · On WhatsApp | close |

No Export toast (§15).

---

## 11. Flows (prototype; 5 per page per language)

Shipping: «Shipments» (1017:55 / 1023:2913) · «Late shipment» (1018:1839 / 1023:6717) · «Zone fees» (1017:1619 / 1023:5150) · «Shipping settings» (1017:2085 / 1023:5975) · «Late · tablet» (1018:2283 / 1023:7427).
Noof: «Noof conversations» (1021:55 / 1025:8469) · «Take over a conversation» (1022:1877 / 1025:12103) · «Follow-ups» (1021:1631 / 1025:10480) · «Noof settings» (1021:2090 / 1025:11289) · «Handed over · tablet» (1022:2671 / 1025:13444).

Wired paths:
1. Shipments / Late / Late 768: SH-90377 → detail. Detail crumb «الشحن والتوصيل» → Shipments.
2. Late SH-90302 / SH-90288 ⋯ → Notify (SH-90377 copy) → «أرسل» → toast (close).
3. Detail: «بلّغ المريض» → Notify → toast · «افتح تذكرة» → Open ticket → «افتح التذكرة» → toast · «اطبع البوليصة» → toast.
4. Zones: ZN-01 row / ZN-02 ⋯ → Edit zone → «كمّل» → Confirm fees → «غيّر الرسوم» → toast → Zones. «منطقة جديدة» → New zone → «أضف المنطقة» → toast → Zones.
5. Settings: «احفظ الإعدادات» → Save → «احفظ» → toast → Settings.
6. Late empty «شوف الشحنات» → Shipments.
7. Noof Conversations NF-88213 → detail; Handed over NF-88213 row → detail, its ⋯ → Take over; 768 NF-88213 card → detail. Detail crumb «نوف» → Conversations.
8. Detail «خذ المحادثة» → Take over → «امسكها» → toast → Taken over. «سوّ تذكرة» (both states) → Create ticket → «سوّ التذكرة» → toast (close).
9. Taken over: «أرسل» → toast Reply (close). «رجّعها لنوف» → Hand back → «رجّعها» → toast → Handed over.
10. Noof Settings: «أضف معلومة» and the 4 «عدّل» → Add knowledge → «احفظ المعلومة» → toast → Settings. «احفظ الإعدادات» → Save rules → «احفظ» → toast → Settings.
11. Handed over empty «شوف المحادثات» → Conversations.

Not wired (log): sidebar, Home crumb, Export, filters, ticket links (→ `/bookings/tickets/[id]`), follow-up rows (→ Finance off-Nabdi reports), audit links (→ `/settings/audit`).

---

## 12. Seed deltas (Figma vs `src/data/seed/shipping.js`, `noof.js`, `aggregates.json`) and the maths

Demo now = Thu 8 Rajab 1448 / 17 Dec 2026, 4:30 pm Riyadh.

### 12.1 Shipments (`shipments`)
All 8 ids, order refs, users, carriers, zones, speeds, statuses and due times match the drawn rows ✓ (6 on Shipments + SH-90302 / SH-90288 on Late). Pharmacy names stay the seed's fictional ones (brief §6a): Figma «صيدليات الدواء» / "Al-Dawaa" → «صيدلية دار الدواء» / "Dar Al-Dawa Pharmacy"; «صيدلية النهدي» / "Al Nahdi" → «صيدلية الواحة» / "Al Waha Pharmacy". The detail's «صيدليات الدواء · فرع الروضة» → «صيدلية دار الدواء · فرع الروضة» / "Dar Al-Dawa Pharmacy · Al Rawdah branch".

Late durations from the demo clock:

| Id | Due | Late by at 4:30 pm | Drawn | Calendar days late |
|---|---|---|---|---|
| SH-90377 | 7 Rajab 8:00 pm | **20 h 30 min** | «متأخرة يوم» Destructive · «أمس 8:00 م» | 1 |
| SH-90302 | 8 Rajab 12:00 pm | 4 h 30 min | «متأخرة» Warning · «اليوم 12:00 م» | 0 |
| SH-90288 | 8 Rajab 2:00 pm | 2 h 30 min | «متأخرة» Warning · «اليوم 2:00 م» | 0 |

Ticket threshold "more than 2 days late" = 48 h after due: SH-90377 reaches it Fri 9 Rajab 8:00 pm (due Wed 7 Rajab 8:00 pm + 48 h) — never inside the demo day (the frame's manual «افتح تذكرة» is the path). «أقدمها من أمس» = the oldest late due is yesterday ✓.

Add to **SH-90377** (detail; others get fictional values of the same shape, §15):

| Field | Value |
|---|---|
| `waybill` | `'AWB 4471 2098 113'` (others: fictional AWB numbers, same 3-4-3 grouping) |
| `chosenBy` | `'cheapest'` (= settings carrier rule) |
| `weightG` | 1200 («1.2 كجم» / "1.2 kg") |
| `address` | tx('جدة · حي الروضة · شارع الأمير سلطان', 'Jeddah · Al Rawdah · Prince Sultan St') |
| `branch` | tx('فرع الروضة', 'Al Rawdah branch') |
| `items` / `cooled` | 3 / 1 («3 أصناف · منها دواء مبرّد») |
| `fee` | from the zone at order time: ZN-02 next day **2500 h** («25 ر.س · اليوم الثاني») |
| `lastMessage` | { at: 7 Rajab 7:10 pm, channels: ['sms', 'whatsapp'] } (= `late.patientNotified: true`) |
| `nextAttempt` | today before 8:00 pm |
| `tracking` | placed 6 Rajab 3:12 pm · waybill 3:20 pm (aramex) · picked up 7 Rajab 10:05 am · failed 6:40 pm (address incomplete) · second attempt (pending, today before 8:00 pm) · delivered (—) |

The patient row reads the user store (U-20951 «+966 54 ••• 7720» ✓ matches).

### 12.2 Zones (`zones`) and fee maths
ZN-01…04 names, fees, cut-off labels, status and orders match ✓. ZN-04 `feeHistory` 30 → 35 until 14 J2 matches the seeded audit AU-20822 ✓.

Fees are what the patient pays (brief: amounts in halalas; Figma never shows a VAT split). If a VAT line is ever needed (invoices), it is VAT-inclusive, half up per line:

| Fee | Halalas | Net = round(fee / 1.15) | VAT |
|---|---|---|---|
| Riyadh same day now | 2500 | 2174 (2173.91) | 326 |
| Riyadh same day from 15 Rajab | 2200 | 1913 (1913.04) | 287 |
| Riyadh next day | 2000 | 1739 (1739.13) | 261 |
| Jeddah / Dammam same day | 3000 | 2609 (2608.70) | 391 |
| Jeddah / Dammam next day | 2500 | 2174 | 326 |
| Rest next day | 3500 | 3043 (3043.48) | 457 |
| Qassim next day (new) | 3000 | 2609 | 391 |

**Sample change** (brief §6e, audit AU-20931): ZN-01 sameDay 2500 → 2200 from **15 Rajab 1448 = 24 Dec 2026** (8 Rajab + 7 days ✓, Thursday). Scheduled: the zone keeps 25 until 14 Rajab; `pendingFees { sameDay: 2200, from: '2026-12-24' }`, applied by the demo clock on that date (never in the demo day). Use the DRAWN_CHANGE pattern: exactly this change → id **AU-20931**, at **today 9:12 am** (drawn «اليوم 9:12 ص»); any other change → DEMO_NOW + next id.

New zone: next id **ZN-05** ✓ (drawn); `cities ['buraydah','unaizah','arrass']`, `fees { sameDay: null, nextDay: 3000 }`, `startsAt 15 Rajab`, status `scheduled` until then, `ordersThisMonth 0`, cut-off `null` (no same day) → «اليوم الثاني بس».

### 12.3 Shipping settings (new slice `shippingSettings`)
`{ deliveryDays: 'satThu', sameDayCutoff: '14:00', autoWaybill: true, trackingLink: true, carrierRule: 'cheapest', account: 'nabdi-ops', carriers: 27, lastChange: auditId }`. OTO status / last sync read the existing `integrations` row `oto` (connected, 9:41 ✓).
«آخر تغيير» cut-off 1:00 → 2:00 pm, Reem, applies from 1 Jumada II 1448 → add one **older seeded audit entry** (area `shipping`, action `shipping.settings`, at e.g. 28 Jumada I, a free id below AU-20860 such as AU-20826).
The Save dialog's drawn sentence («يصير 2:00 م») describes a change to the value already stored → sentence built from the diff (§14.6).

### 12.4 Conversations (`conversations`)
16 rows (6 drawn on Conversations + NF-88166/88152 on Handed over + 8 fictional handovers) ✓; Noof badge = 12 ✓ (handedOver & not solved: 8 waiting + 4 with staff). Drawn values ✓ (topics, channels, counts, waits 18/11/6/3, with Sarah / Majed).

| Change | Why |
|---|---|
| **NF-88213 transcript** (4 messages above + `ticketId 'NB-T-2287'`, `bookingId 'BK-48390'`, `rule 'payment'`) | detail page |
| NF-88213 clock: transcript drawn 9:26–9:38 am, but «تنتظر من 11 دقيقة» puts the handover at **4:19 pm** (seed `nowPlus(-11)`). See §17.3 | computed wait wins |
| NF-88213 mobile «+966 50 ••• 6614» vs user U-15207 «+966 56 ••• 0388» → **use the store** (Wave 7 §12.7 precedent) | one user record |
| `handover.rule` key per row (`askPerson · payment · failTwice · emergency`) — reason labels stay the drawn ones | Handover card «القاعدة» |
| Transcripts for every other row (§15): short fictional ones; NF-88171 emergency = user symptom + Noof «اتصل على 997 الحين…» + «بلّغنا الموظف» | every row opens the same layout |
| Sort: Conversations tab by last message (newest first); Handed over by wait (longest first) — the 8 fictional rows (17/15/14/12/9/8/5/4 min) interleave with the drawn 4 | computed order |

Taken over adds: `handover.state 'withStaff'`, `withId` = acting admin, `takenAt` DEMO_NOW, status stays `withStaff` (Conversations badge «محوّلة لموظف»); badge count unchanged (still handed over). Hand back: `handedOver false`, `handover.state 'backWithNoof'`, `handedBackAt`, status `withNoof` (§15) → Noof badge **12 → 11**, Dashboard needs-attention row too.

### 12.5 Tickets (`tickets` in `bookings.js`) and bookings
- **NB-T-2287 · دفع** (Noof's payment ticket) and **BK-48390** (350 SAR) are not seeded. Adding an open ticket opened today changes Wave 4's «تذاكر مفتوحة 23 · 8 جديدة اليوم». Proposal (§17.4): **re-id the fictional NB-T-2320** («انخصم مني ومافيه حجز», payment, AD-04, opened today 8:20 am) into **NB-T-2287**: user U-15207, `bookingId 'BK-48390'`, `source 'noof'`, `conversationId 'NF-88213'`, subject «انخصم مبلغ الحجز مرتين» / "Booking charged twice", opened at the handover time (today) → counts unchanged.
- **BK-48390**: U-15207, provider fictional (e.g. PR-0009 Taiba, a clinic booking), 35,000 h, confirmed, `payments: [{ ok 35,000 }, { held 35,000 }]`. Adds 1 booking row: check the Bookings stats that count rows (Wave 4 «حجوزات اليوم» is an aggregate; lists show seeded rows).
- New tickets from the demo: Figma toasts **NB-T-2291** (Shipping) and **NB-T-2293** (Noof); `nextTicketId` gives **NB-T-2327**, then 2328 (§17.5).
- Ticket class labels: data has `ticketCategory.shipping «الشحن»`, payment «الدفع»…; Figma Select and Handover row write the short «شحن» / «دفع». Use the Figma words in these two dialogs and the Handover row (Select option labels `data.ticketClassShort`).

### 12.6 Follow-ups (`followUps`)
FU-30412 / 30405 / 30398 / 30390 ✓ (text, kinds, results, times). Keep FU-30377 / 30361 / 30352 exactly as Wave 5 uses them (off-Nabdi reports, `finance: 'new'`).
- The tab shows **7 rows** (4 drawn + the 3 Finance ones, 6 / 5 / 3 Rajab) → computed. Figma's order (7:00 pm, 6:30 pm, **9:00 pm**, 5:00 pm) isn't by time; sort by `sentAt` desc → FU-30398 first (§14.10).
- Add `link`: paidOutside with `offNabdi` → Finance report (§15); FU-30398 shippingComplaint → `shipmentId 'SH-90377'` (Reema's Dar Al-Dawa order OR-55844 is the late one ✓).
- FU-30412 comment says "reviewed last week" but it was sent yesterday 7 Rajab → fix the comment (reviewed this morning); no data change.

### 12.7 Noof settings + knowledge (new slices `noofSettings`, `noofKnowledge`)
- `noofSettings { rules: { askPerson: true, payment: true, failTwice: true, emergency: true }, hours: { sunThu: ['08:00','24:00'], friSat: ['16:00','24:00'] }, whatsapp: { number: '+966 11 ••• 0920', status: 'connected', staffOnline: 4, staffTotal: 6 }, waitTargetMin: 15 }`.
- `noofKnowledge` 4 rows: KN-0148 «وش سياسة الإلغاء؟» bookings 2 Rajab · KN-0147 «متى يرجع المبلغ بعد الاسترداد؟» payments 28 J2 · KN-0146 «كم رسوم التوصيل؟» shipping 1 Rajab · KN-0145 «وش الفرق بين الزيارة المنزلية والعادية؟» services 20 J2 — each with ar/en answers to write (§15). Prefix **KN-** is new (not in the brief's id list; report). Total «148» → aggregates `noof.counts.knowledge: 148` + items added in the demo («149 معلومة»). The list shows the 4 most recently edited.
- Last change «شغّلنا قاعدة الأعراض الطارئة · ريم الحربي · 3 رجب 1448» = **AU-20884** (§17.2).

### 12.8 Aggregates
`shipping.stats` / `noof.stats` ✓ (486, 96.2%, 5.4 h; 3,412, 87%, 4 s). Add `noof.counts.knowledge 148`. «6 شحنات من 486» / «6 محادثات من 3,412» = filtered seeded rows «من» aggregate (seed gives **8** and **16**: computed wins). Note: Reports draws «نوف حلّتها بدون موظف 81%» (1448 so far) vs 87% here (last 30 days) — different periods, both stay.

### 12.9 Audit entries made by the Wave 8 flows

| Flow | Entry | Area / action |
|---|---|---|
| Riyadh same day 25 → 22 from 15 Rajab | **AU-20931** (drawn id, today 9:12 am) when exactly this; else next id | `shipping` / `zone.fee`, before/after per fee, appliesFrom, appliesTo «الطلبات الجديدة بس» |
| New zone | next id | `shipping` / `zone.add` |
| Shipping settings save | next id | `shipping` / `shipping.settings`, appliesFrom tomorrow 9 Rajab |
| Noof rules / hours save | next id (AU-20884 is the seeded older one, §17.2) | `shipping` (matrix area «الشحن ونوف») section `noof` / `noof.rules` |
| Knowledge add/edit, take over, hand back, reply, notify, tickets | no audit (not in §6b) | — |

---

## 13. Code: what exists, what each block maps to, what is missing

| Block | Existing | Missing / to add |
|---|---|---|
| Routes | `/shipping`, `/shipping/[id]`, `/noof`, `/noof/[id]` placeholders (`ModulePage`, `DetailPage`); `static-ids.shipments / conversations`; `id-fallback` both; DETAILS `shipment`, `conversation` (no `parent`); `record-href` ✓ | DETAILS `parent`: shipment → `/shipping?tab=late` when late else shipments (or Figma's Shipments, §14.14); conversation → `/noof?tab=handed-over` when handed over else conversations |
| Page top | `routes.js` shipping: Shipments/Late `primary: EXPORT` | **Export = Outline sm** (`export` slot, like Wave 7) on Shipments, Late, Late empty, Conversations; Zones Primary «منطقة جديدة» `add` ✓; Settings Primary `tick-circle` ✓; noof settings secondary needs icon `add`; 768: no Export (Late, Handed over) |
| Messages | `pages.shipping/noof` (titles, tabs, actions); `pages.roles.shipping.*`, `noof.settings` tooltips; `data.status.shipments/zones/conversations/handovers/followUps`, `carrier`, `channel`, `followUpKind`; `portal/ops.json` noof (alert, composer) | New namespaces **`shipping`** (parts `list`, `detail`) and **`noof`** (parts `conversations`, `settings`) — copy above; short 768 tabs; statuses `zones.scheduled` «تبدأ {date}», `conversations.withNoof` «رجعت لنوف», `handovers.backWithNoof`; `ticketClassShort`; ticket owner team labels «فريق التشغيل · فريق الدعم · فريق المالية» |
| Lists | `stat-card`, `data-table`, `filter-bar`, 768 card pattern (Wave 6/7) | — |
| Detail | `growth/parts InfoRows`, `ops/activity-timeline ActivityTimelineCard` (tracking steps), `ops/noof-conversation` (`NoofTranscript`, `HandoverAlert`, `TakeOverComposer`) | Shipment page, conversation page, timeline step states (done / next `clock` / pending) |
| Send-to-user | `ops/send-to-user.jsx` (`SendToUserDialog`, `ChannelChoices`, never app-only), `channels.js` | Notify patient = SendToUserDialog with the message Textarea, defaults SMS + WhatsApp + app, email off |
| Sensitive change | `flow/sensitive-change.jsx` (edit → confirm; values with unit 'ر.س'; reason optional) | Edit zone = two values (same day + next day) + Hijri date, **no reason** (Figma) — either extend SensitiveChange for 2 values or a zone-specific edit dialog + its confirm Alert (§17.7) |
| Tickets | `lib/domain/tickets.js` `applyNewTicket`, `nextTicketId`, `TICKET_CLASSES` | Called from Shipping / Noof with `bookingId`/`shipmentId`/`conversationId`; owner team → admin (ops → AD-02 Fahad, support → AD-03 Nawal lead, finance → AD-04 Majed) |
| Domain | `counts.js` (shipping = late, noof = handed over & not solved), `audit.js addAudit` + DRAWN pattern (charities.js) | New `src/lib/domain/shipping.js` (tab filters, `lateBy`, `lateLabel`, `lateStats`, `zoneFeeNow(zone, date)`, `applyZoneFees` (+ DRAWN AU-20931), `applyNewZone`, `applyShippingSettings`, `applyNotifyPatient` (log to `messages`), `applyShipmentTicket`, `trackingSteps`) and `src/lib/domain/noof.js` (`handoverRows`, `waitMinutes`, `applyTakeOver`, `applyReply`, `applyHandBack`, `applyNoofTicket`) + `noof-settings.js` (`rulesDiff`, `applyNoofRules`, `applySaveKnowledge`, `followUpLink`) |
| Roles | `shipping.handle` (super, ops), `shipping.fees` (super, financeManager), `noof.handle` (super, ops, support), `noof.settings` (super, ops); MODULE_AREAS shipping (super, ops, finance manager, auditor), noof (super, ops, support, auditor) | `noof.knowledge` = noof.settings; tooltips for Notify / Open ticket / Print (`shipping.handle`), Take over / Reply / Hand back / Create ticket (`noof.handle`). Finance manager sees Shipping read-only except Zones |
| Store | SCHEMA 8; `shipments`, `zones`, `conversations`, `followUps` in SEED | **SCHEMA 9**; `shippingSettings`, `noofSettings`, `noofKnowledge`; seed changes §12 |

---

## 14. Conflicts (Figma vs brief, store, earlier waves)

1. **Pharmacy names.** Figma draws real chains («صيدليات الدواء», «صيدلية النهدي»); the seed already uses fictional ones (Dar Al-Dawa PR-0143, Al Waha). Keep the seed (brief §6a). Side note (older, not new): PR-0143 is still a *request* (contract not issued) yet ships orders, has settlement lines and refunds in earlier waves.
2. **Noof emergency rule audit.** The brief lists «the Noof emergency rule» among entries the flows create (AU-20884, 3 Rajab 10:20 am), but the Settings frame shows it as the **last change already live** (applies from 3 Rajab), NF-88171 was handled as an emergency this morning, and the Save rules dialog's example turns on a *different* rule («لو ما عرفت ترد مرتين»), which itself has live handovers today (NF-88166 + 3). The four can't all be true. §17.2.
3. **Save rules example** («شغّلت «لو ما عرفت ترد مرتين»») and **Save shipping settings example** («آخر وقت لنفس اليوم يصير 2:00 م») describe changes to values that the Settings frames already show as current. Build the sentence from the diff; Save disabled until something changed.
4. **«12 محادثة تنتظر موظف»** counts all 12 open handovers, of which 4 are already «مع موظف». The stat caption «تنتظر موظف» says the same. Keep 12 (= sidebar, Dashboard), oldest wait from the *waiting* rows only (18 min).
5. **Edit zone vs §6b.** The pattern asks for reason (Select) + note; Figma's Edit zone has neither (fee inputs + Hijri date only). Keep Figma (as Wave 7 kept the matrix confirm-only); audit `reason: null`.
6. **Gregorian inside Arabic.** «يوافق 24 ديسمبر 2026» and «(24 ديسمبر 2026)» use the Arabic month name; brief §6a: Gregorian lines inside Arabic are Latin-only («24 Dec 2026»). Earlier waves' rule wins → «يوافق 24 Dec 2026» (report).
7. **Transcript clock.** NF-88213 transcript 9:26–9:38 am, staff reply 9:41 am, list «اليوم · 9:38 ص», but «تنتظر من 11 دقيقة» at a 4:30 pm demo clock. §17.3.
8. **Majed Al-Qarni (finance) holds a Noof chat** (NF-88152) though finance has no Noof access in the roles matrix (support handles handovers). Keep as drawn (seed AD-04) or swap to a support admin (§17.9).
9. **SH-90377 page actions** — AR: Notify (Primary) · Open ticket (Outline default) · Print (Outline **sm**); EN: Open a ticket · Print waybill · Notify. EN is not the mirror of AR (mirror = Print · Open ticket · Notify). Follow the house rule "EN = AR mirrored, primary last" → EN «Print waybill · Open a ticket · Notify the patient»; one size (default) for all three (report).
10. **Follow-ups order** isn't by time (§12.6). Sort by `sentAt` desc.
11. **Patient gender in copy.** «انبلّغت المريضة» (toast) and «هلا ريما… أرسلي» (Notify) are feminine for Reema; SH-90302 / SH-90288 reuse the same dialog for Abdullah / Munira. Users have no gender field → §17.10.
12. **Handover «تنتظر من» row after take-over** keeps the label «تنتظر من» with the value «مع ريم الحربي». Code: label «مع مين» / "With" once taken (Handed-over column name).
13. **Ticket ids** NB-T-2291 / NB-T-2293 (drawn toasts, free) vs `nextTicketId` (NB-T-2327). §17.5. The Hand back dialog names NB-T-2293 (the ticket created in the dialog), while the conversation's own ticket is NB-T-2287: hand back must name the ticket(s) actually linked (NB-T-2287 always; plus the created one).
14. **Detail crumbs.** Figma's module crumb → Shipments / Conversations; code: the owning tab (Late / Handed over) as earlier waves did.
15. **Export = Primary in routes.js** (WAVE1_MAP §4.10) vs Figma Outline sm. Follow Figma.
16. **Shipments count.** «6 شحنات من 486» with 6 rows drawn; the seed has 8 (SH-90302 / SH-90288 only drawn on Late). Show all 8 → «8 شحنات من 486». Same for Conversations «16 محادثة من 3,412».
17. **Taken-over transcript.** The staff bubble already sits in the transcript right after Take over (no reply was sent yet in the prototype; the composer toast comes after). §17.3.
18. **Ticket owner «فريق المالية»** for a payment ticket: finance has bookings «View» only in the matrix, but Wave 4 already seeds payment tickets owned by Majed (AD-04). Keep.
19. **Notify on a «انبلّغ» row.** SH-90377 is already notified (yesterday 7:10 pm) and its page still offers Primary «بلّغ المريض». Allow re-notify (updates «آخر رسالة»).
20. **Knowledge «عدّل»** opens the *Add* dialog with the Add title and another question's values. Code: same dialog in edit mode with the item's values (title copy §15).

---

## 15. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Shipping
- **Other shipment pages** `/shipping/SH-…`: same layout; no alert unless late; on-time tracking steps per status (preparing → «تتجهّز الحين في الصيدلية» / "Being prepared at the pharmacy"; on the way → «طلعت مع المندوب» / "Out for delivery"; delivered → «وصلت · اليوم 3:52 م»). Delivered: actions Outline sm «اطبع البوليصة» only. Late from today: Warning alert «متأخرة: {reason}. {carrier} بتحاول مرة ثانية {when}.» / "Late: {reason}. {carrier} will try again {when}."
- **Late labels**: «متأخرة» (today) · «متأخرة يوم» · «متأخرة يومين» · «متأخرة {n} أيام» / "Late · 1 day late · 2 days late · {n} days late". ≥ 2 days: Warning caption on the row «افتح تذكرة» / "Open a ticket" (rule from the alert) and Open ticket preselected.
- **Notify on other rows**: message built per shipment («هلا {الاسم}، طلبك من {الصيدلية} تأخر {المدة} لأن {السبب}. …»); for reasons without an address fix, drop the link sentence and end with «بنبلّغك أول ما يطلع مع المندوب.» / "We'll tell you as soon as it's out for delivery." Disabled channels with reason (no email → «ما عنده إيميل» / "No email on file"). Sending logs a message per channel in `messages` (Send log) and sets `late.patientNotified` + `lastMessage`.
- **Print waybill**: toast only (no file), as drawn.
- **Zones row menu** (⋯): «عدّل الرسوم» / "Edit fees" · «اعرض الطلبات» (no) → keep one action; scheduled zones show the row caption «22 ر.س من 15 رجب» / "SAR 22 from 15 Rajab" under the current fee; new zone status Info «تبدأ 15 رجب» / "Starts 15 Rajab".
- **Edit zone validation**: integer or .50 riyals, > 0, ≤ 200; «اكتب رسوم صحيحة» / "Enter a valid fee"; no change → «كمّل» disabled; date min = tomorrow. Confirm text from the diff, both fees when both changed («نفس اليوم من 25 إلى 22 ر.س، واليوم الثاني من 20 إلى 18 ر.س.»).
- **New zone validation**: name required «اكتب اسم المنطقة» / "Name the zone"; at least one city «اختر مدينة وحدة على الأقل» / "Pick at least one city"; cities = the live cities not in a zone (Settings › Cities list, Wave 9; seed a small list now: بريدة · عنيزة · الرس · حائل · تبوك · جازان · نجران).
- **Settings**: Selects — delivery days «السبت إلى الخميس · كل أيام الأسبوع · الأحد إلى الخميس»; cut-off 12:00 م … 4:00 م (half-hours). Save disabled until dirty; sentence from the diff (cut-off, days, switches, carrier rule: «طفّيت «تطلع البوليصة تلقائي»» …). The Last change card shows the newest shipping settings audit entry.
- **Export** (Shipments, Late): CSV with id, order, carrier, zone, status, due, reason — **no patient names / mobiles / addresses**; toast «جهّزنا الملف · shipments-1448-07-08.csv» (Wave 5/6/7 export toast) + audit.
- **Filters**: zone Select (4 + new), status Select (بالطريق · وصلت · متأخرة · تتجهّز), search order / SH / AWB; no results = the Wave 7 no-results Empty pattern.
- **768**: Shipments / Zones as cards; Settings + detail one column (side cards under main); dialogs → Bottom Sheets.
- **Roles**: operations full; finance manager: Zones edit/new enabled, everything else disabled with the existing tooltips (`pages.roles.shipping.handle`); auditor read-only; support/finance/marketing/supply: Shipping hidden.

Noof
- **Other conversation pages**: same layout; solved ones without the Handover card (side = User card only, alert none), actions disabled? → Primary «خذ المحادثة» stays (an admin can step in), Create ticket stays. With staff (another admin): Take over disabled + tooltip «{الاسم} ماسكة المحادثة» / "{name} has this conversation"; emergency NF-88171: Destructive alert «نوف ردّت بـ«اتصل على 997» وبلّغت الموظف.» / "Noof replied “call 997” and alerted staff."
- **Take over side effects**: post the intro bubble «هلا {الاسم}، معك {اسمك الأول} من فريق نبضي.» (staff, DEMO_NOW) — §17.3; Noof badge unchanged; alert switches to Info; «مع {admin}».
- **Reply**: appends a staff bubble («ريم · 4:30 م»), always on WhatsApp (handover number) — never app-only; empty reply → Send disabled.
- **Hand back**: status «رجعت لنوف» / "Back with Noof" (Info Soft) on the Conversations tab; leaves Handed over; linked tickets stay open (copy names them: «والتذكرة NB-T-2287 تبقى مفتوحة» / "…ticket NB-T-2287 stays open"; two tickets → «والتذاكر NB-T-2287 و NB-T-2327 تبقى مفتوحة»).
- **Create ticket**: class default from the handover rule (payment → دفع, failTwice → نوف, askPerson → as the topic suggests: نوف), owner team from the class (payment → المالية, shipping → التشغيل, others → الدعم); the transcript is attached to the ticket thread as the first entry «المحادثة من نوف · NF-88213» / "Noof conversation · NF-88213".
- **Ticket link** «افتح التذكرة» → `/bookings/tickets/NB-T-2287` (support/ops can open Bookings ✓).
- **Follow-up rows** (⋯ / row): paidOutside with an off-Nabdi report → `/finance?tab=rules&report=FU-…` (needs Finance to open the review dialog from the param — cross-module, lead asks the Finance owner; until then the Finance tab); FU-30412 (reviewed) → same, read-only; shippingComplaint → `/shipping/SH-90377`; rated / no reply → the user profile `/users/U-…`. Roles that can't open the target see plain rows (modular rule). Badge for a reviewed report: keep «دفع برا نبضي».
- **Knowledge edit** title «عدّل المعلومة» / "Edit knowledge", Primary «احفظ التعديل» / "Save changes", toast «انحفظت المعلومة · نوف تستخدمها الحين» / "Knowledge saved · Noof uses it now". Validation: question + both answers required «اكتب الجواب بالعربي» / "Write the Arabic answer"; categories الحجوزات · الدفع · الشحن · الخدمات · الحساب / Bookings · Payments · Shipping · Services · Account. Answers to write for the 4 seeded items (Saudi tone; cancellation = free until 24 h before…, refund «3 إلى 5 أيام عمل», delivery = the zone fees, home visit vs clinic).
- **Rules / hours**: hours Selects (half-hour steps, «12:00 ص» = midnight); turning **emergency** off is blocked? Propose: allowed but the confirm adds Warning «بدون هالقاعدة نوف ما تبلّغ الموظف عن الأعراض الطارئة.» (report). Sentence from the diff: «شغّلت … / طفّيت … / غيّرت أوقات الأحد إلى الخميس لـ…».
- **Export** (Conversations): CSV id, channel, status, last message time, message count — **no names, mobiles or topics** (topics can be health details); toast + audit.
- **Filters**: channel (التطبيق · واتساب · الموقع), status (5 + رجعت لنوف); search name / masked last 4 digits.
- **768**: Conversations / Follow-ups as cards; conversation page one column (side cards under the transcript, composer sticky at the bottom); Settings one column.
- **Roles**: support = Conversations / Handed over / Follow-ups + take over / reply / hand back / ticket; Settings tab visible read-only with tooltip `pages.roles.noof.settings`; auditor read-only; finance manager: Noof hidden (opens Shipping only).
- **Loading / Error** for every list (Skeleton; Error + «جرّب مرة ثانية»).

---

## 16. Frames not read

- Read in full (structure, copy, variants, icons, reactions): all 38 AR frames.
- EN: every frame's copy (compact text dumps); EN page-action order of SH-90377; EN reactions of NF-88213, taken over and Noof Settings (log: EN links copied 1:1).
- Not read: shell internals (Sidebar / Rail / Header, Wave 1), canvas captions, EN instance variants (= AR), table column widths (use the Wave 7 table rhythm), timeline dot colours.
- `get_design_context` and screenshots not used.

---

## 17. Lead decisions (accepted 2026-12-20)

Copy and layout: Figma word for word, except computed values (counts, waits, late labels, dates, ids, diff sentences) and the fixes below. 768 as earlier waves (cards, no Export at 768, short tabs «المناطق» / «المتابعة»).

1. **AU-20884 (Noof emergency rule, §14.2).** Seeded as an older audit entry («شغّلنا قاعدة الأعراض الطارئة», Reem, 3 Rajab 10:20 am, applies 3 Rajab), all 4 rules stored **on** as drawn. The Save rules sentence is built from the real diff; Save disabled until something changed. (Report to the user: the brief listed it as flow-made.)
2. **NF-88213 clock (§14.7, §14.17).** Computed wins: the transcript is rebased to the computed handover at **4:19 pm** (waiting 11 min at the 4:30 pm demo clock): bubbles 4:07 · 4:07 · 4:18 · 4:19 pm, list «اليوم · 4:19 م». Take over posts the short intro bubble «هلا منيرة، معك ريم من فريق نبضي.» (brief §6e) at DEMO_NOW; Figma's longer bubble 5 is a reply text.
3. **NB-T-2287 + BK-48390 (§12.5).** The fictional NB-T-2320 is renamed **NB-T-2287** (Munira U-15207, payment, AD-04, `source 'noof'`, `conversationId 'NF-88213'`, `bookingId 'BK-48390'`, opened at the handover 4:19 pm today) so Wave 4's «23 · 8 جديدة اليوم» don't move; **BK-48390** is seeded (350 SAR, one payment ok + one held).
4. **New ticket ids.** The computed next NB-T- id (Wave 4 rule): **NB-T-2327**, 2328…, not the drawn NB-T-2291 / NB-T-2293.
5. **Late badge.** Due today → Warning «متأخرة»; due an earlier day → Destructive «متأخرة يوم / يومين / N أيام» (calendar days, Riyadh), on both the Shipments and Late tabs. ≥ 48 h late: «افتح تذكرة» suggested (never inside the demo day).
6. **Zone fees are VAT-inclusive** (halalas incl. VAT); net / VAT split per §12.2 (`feeSplit`, half up per line).
7. **Edit zone as drawn** (two fee inputs + Hijri date, no reason field) → Confirm fees alert → toast → audit: **AU-20931** at today 9:12 am only when the change is exactly ZN-01 same day 2500 → 2200 from 15 Rajab 1448 (24 Dec 2026); otherwise DEMO_NOW + the next AU id. Stored as `pendingFees` until its date.
8. **Gender.** Arabic wording follows the person, from stored data, never from the name: `userGender(user)` / `isFemaleUser(user)` / `userSexKey(user)` in `src/lib/domain/users.js` («انبلّغت المريضة» / «انبلّغ المريض»; unknown → neutral). Every seeded user already stores it as `profile.sex` (Wave 3 user-profiles.js); an optional top-level `gender: 'f' | 'm'` wins when present. Admins keep `isShe()` (providers.js).
9. **NF-88152 (§14.8).** Majed (finance) has no Noof access → the chat is with **Nawal Al-Harbi (AD-03, support team lead)**: a cancellation after the free window is a policy exception for the lead. Figma difference (reported).
10. **Follow-up links.** Finance › Points & commissions accepts `?report=<FU-id>`: the report row is highlighted and scrolled to, and its review dialog opens when undecided and the role may decide. Off-Nabdi reports (FU-30377 / 30361 / 30352) link there; FU-30398 → `/shipping/SH-90377`; the rest (incl. the reviewed FU-30412, which has no off-Nabdi report) → the user profile.
11. **SH-90377 page actions (§14.9).** EN mirrors AR: AR right→left Notify (Primary) · Open a ticket · Print waybill; EN left→right Print waybill · Open a ticket · Notify the patient (primary last). One button size for all three.
12. **Gregorian inside Arabic** keeps `formatGregorian` (Arabic month name, Latin digits: «24 ديسمبر 2026»), as earlier waves.
13. **Export is Outline** (`routes.js` fixed) on Shipments, Late and Conversations. Computed counts win over «6 من 486» / «6 من 3,412» (→ «8 شحنات من 486», «16 محادثة من 3,412»); platform totals stay from aggregates. «12 بانتظار الفريق» / «12 محادثة تنتظر موظف» = the open handovers computed from the store (12 = sidebar; 8 of them still waiting, 4 with staff; oldest wait from the waiting rows). Follow-ups newest first.
14. **Store.** SCHEMA 8 → 9; new slices `shippingSettings`, `noofSettings`, `noofKnowledge` (KN- ids, new prefix); seed changes §12; older audit entries AU-20884 and AU-20812 (cut-off 1:00 → 2:00 pm, 26 Jumada I, applies 1 Jumada II).
15. **Namespaces.** `shipping` (parts `list`, `detail`) and `noof` (parts `conversations`, `settings`); module-level copy (tabs short, actions, late label, rules, categories, time) in the root files; shared composition copy stays in `portal/ops.json`.

## 18. Suggested split (3 parallel builders after the lead's plumbing)

Lead plumbing first (one commit): §17.13 seed + SCHEMA 9, `src/lib/domain/shipping.js`, `noof.js`, `noof-settings.js` skeletons with the pure helpers + tests (`lateLabel`, `lateBy`, `zoneFeeNow`, `zoneFeeDiff`, `waitMinutes`, `handoverRows`, `rulesDiff`, `followUpLink`), roles additions, namespaces/parts, `routes.js` action fixes (Export Outline, 768), DETAILS parents, Finance `?report=` param, ticket owner-team map in `tickets.js`.

| Builder | Owns (folders) | Builds |
|---|---|---|
| **A · Shipping** | `src/app/[locale]/(app)/shipping/**`, `src/components/modules/shipping/**`, `messages/*/shipping/*.json`, `apply*` in `shipping.js` | Shipments + filters + export, Late + Notify (Send-to-user) + 768 cards + empty, SH-90377 and other shipment pages (tracking, waybill, patient, order) + Open ticket + Print, Zones + Edit zone → Confirm → audit (AU-20931) + New zone (ZN-05), Settings + Save → audit |
| **B · Noof conversations** | `src/app/[locale]/(app)/noof/[id]/**`, `src/components/modules/noof/{conversations,conversation}/**`, `messages/*/noof/conversations.json`, `noof.js` | Conversations tab (stats, filters, export), Handed over tab (alert, waits, 768 cards, empty), conversation page (waiting / taken / solved / emergency / with someone else), Take over → intro bubble, composer Reply, Hand back, Create ticket (→ `applyNewTicket`) |
| **C · Noof follow-ups + settings** | `src/components/modules/noof/{follow-ups,settings}/**`, `messages/*/noof/settings.json`, `noof-settings.js` | Follow-ups tab (7 rows, sort, links to Finance / Shipping / Users), Settings (knowledge list + Add / Edit dialog, rules switches + hours + Save rules → audit, WhatsApp card, Last change card) |

Shared exports (lead-owned, read-only for builders): `portal/compositions/ops/*` (noof-conversation, send-to-user, activity-timeline, channels), `flow/sensitive-change.jsx`, `lib/domain/tickets.js`, `audit.js`, `counts.js`.
- The Noof page shell (`/noof/page.jsx` tab switch) belongs to **B**; it imports C's `FollowUpsTab` and `NoofSettingsTab` from `src/components/modules/noof/{follow-ups,settings}/index.js` (C delivers those exports first, as Wave 7's CampaignsTab).
- Page-top actions for Noof Settings (Add knowledge / Save) come from `routes.js` (lead) and dispatch to C's handlers through the same `after`/action slot Wave 7 used.

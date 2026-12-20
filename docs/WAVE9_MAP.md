# Wave 9 Settings, My alerts, Help + Reports — Figma map

Read-only extraction from file A `00DD9W3Jfe3TQPJLWTzfwU`, page «Settings & help» `2:5`, and file B `CRBmOBCdC0imlvtisr9uCf`, page «Reports» `1002:5`, for coding Wave 9. Nothing in Figma or in the source was edited.

How it was read (same method as WAVE5–8_MAP):
- Read-only `use_figma` dumps of every AR frame: text in layer order, component set + variant of each instance, Iconsax icon names, prototype reactions (incl. after-timeout navigations) and the page flow starting points. EN frames were read as compact text dumps (copy + order).
- WAVE1_MAP §1 (Admin team, Sara), §3 (Audit log, AU-20917), §4.7 (Reports 1448), §4.12 (My alerts, Help) were re-checked against the live frames: still true. This map adds everything WAVE1_MAP did not read (Roles, Cities, VAT, Integrations, 768, no results, every dialog/sheet/toast, alerts empty, Reports 1447 body, custom, loading, 768, Export / Choose period).
- `get_design_context` and screenshots were not needed.
- **Figma wins on screen.** Conflicts are in §14, gaps in §15. Computed numbers win over drawn ones (brief §6a): differences in §12.
- **Reading order.** AR frames lay their children out left→right in code order. Every list below gives the **reading order** (AR right→left, EN left→right).

Sections: 0 Frames · 1 Shared patterns · 2 Settings sections · 3 Audit entry + Admin page · 4 My alerts + Help · 5 Reports · 8 768 + states · 9 Dialogs + sheet · 10 Toasts · 11 Flows · 12 Seed deltas + maths · 13 Code map · 14 Conflicts · 15 Gaps · 16 Not read · 17 Proposed lead decisions · 18 Builder split · 19 Role-tooltip inventory (for Wave 10).

---

## 0. Frames and node ids (all verified on the live pages; AR + EN = 50 frames on A, 18 on B)

### File A · Settings & help `2:5`

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Settings · Sections `46:4374` | Admin team | `46:4376` | `53:9242` | `/settings/team` (= `/settings`) |
| | Roles & permissions | `46:5114` | `53:10455` | `/settings/roles` |
| | Audit log | `46:5700` | `53:11325` | `/settings/audit` |
| | Cities & specialties | `47:5583` | `53:12234` | `/settings/cities` |
| | VAT & invoices | `47:6040` | `53:12969` | `/settings/vat` |
| | Integrations | `47:6480` | `53:13690` | `/settings/integrations` |
| Settings · Detail & states `48:6523` | Audit entry AU-20917 | `48:6525` | `53:14493` | `/settings/audit/AU-20917` |
| | Admin Sara Al-Anazi | `48:6936` | `53:15182` | `/settings/team/AD-07` |
| | Admin team · Auditor view | `48:7359` | `53:15884` | `/settings/team?as=auditor` |
| | Admin team 768 (768×1050 / EN 768×978) | `48:7937` | `53:17026` | `/settings/team` at 768 |
| | Audit log no results | `48:8267` | `53:17541` | `/settings/audit` + filters |
| Alerts & help `50:8137` | My alerts · All | `50:8139` | `53:18195` | `/alerts` (= `?tab=all`) |
| | Needs action empty | `50:8685` | `53:19024` | `/alerts?tab=action`, 0 items |
| | Help centre | `50:9042` | `53:19638` | `/help` |
| Settings · Overlays `51:9049` | Dialog Invite admin (512) | `51:9381` | `53:20383` | |
| | Dialog Change role (512) → | `51:9533` | `53:20462` | swap → Confirm role |
| | Alert Confirm role (440, audit link) | `51:9711` | `53:20521` | |
| | Dialog Pause admin (512, **destructive**) | `51:9805` | `53:20554` | |
| | Alert Save matrix (440, audit link) | `51:9881` | `53:20600` | |
| | Alert Save invoices (440, audit link) | `51:9935` | `53:20633` | |
| | Dialog Add city (512) | `51:10025` | `53:20666` | |
| | Dialog Renew key (512) | `51:10145` | `53:20724` | |
| | Dialog Contact support (512) | `51:10249` | `53:20763` | |
| | Sheet Help article (480×1024) | `51:10319` | `53:20836` | |
| | Toasts Invite · Role · Paused · Matrix · Invoices · City · Key · Test · Support · Password · Sessions · Read | `51:10464` `10486` `10508` `10530` `10552` `10574` `10596` `10618` `10640` `10662` `10684` `10706` | `53:20888` `20915` `20931` `20947` `20963` `20979` `20995` `21011` `21027` `21043` `21059` `21075` | |

### File B · Reports `1002:5`

| Section | Frame | AR | EN | Route |
|---|---|---|---|---|
| Reports · Pages `1039:75` | 1448 so far (1440×2021) | `1040:1046` | `1042:2136` (×1997) | `/reports` = `?period=1448` |
| | 1447 | `1040:1911` | `1042:3525` | `?period=1447` |
| | Custom period empty | `1040:2744` | `1042:4597` | `?period=custom&from=…&to=…` before 1 Ramadan 1446 |
| | Loading (flow start, after-timeout → 1448) | `1040:3118` | `1042:5236` | first paint |
| | 768 (768×3557 / EN ×3321) | `1040:3589` | `1042:5917` | 1448 at 768 |
| Reports · Overlays `1041:2206` | Dialog Export report (512) | `1041:2606` | `1042:6973` | |
| | Dialog Choose period (400) | `1041:2942` | `1042:7081` | |
| | Toast Exported (Success) · Download (**Info**) | `1041:3084` · `1041:3112` | `1042:7129` · `1042:7156` | |

Signed-in user in every frame: **Reem** «ريم الحربي · مشرفة عامة» «رح» / "RH", except the auditor view (sidebar «عبدالعزيز الزهراني · مدقق» / "Abdulaziz Al-Zahrani · Auditor"; header avatar still «رح»). No other role views drawn. Sidebar active item: Settings on the 11 settings frames, **none** on My alerts / Help, Reports on file B.

Breadcrumbs (reading order):
- Settings sections: «الرئيسية › الإعدادات › فريق الإدارة | الأدوار والصلاحيات | سجل التدقيق | المدن والتخصصات | الضريبة والفواتير | الربط» / "Home › Settings › Admin team | Roles & permissions | Audit log | Cities & specialties | VAT & invoices | Integrations". The «الإعدادات» crumb → Admin team.
- Details: «… › سجل التدقيق › AU-20917» («سجل التدقيق» → Audit log), «… › فريق الإدارة › سارة العنزي» («فريق الإدارة» → Admin team).
- 768: two levels «الإعدادات › فريق الإدارة» / "Settings › Admin team".
- «الرئيسية › تنبيهاتي» / "Home › My alerts"; «الرئيسية › المساعدة» / "Home › Help"; «الرئيسية › التقارير» / "Home › Reports".
- Header on every frame: avatar → Help `50:9042` (stands in for the user-menu «المساعدة»), bell → My alerts `50:8139`, Language Switch → EN twin.

---

## 1. Shared patterns

| Figma part | Spec | Code (existing) |
|---|---|---|
| Settings layout 1440 | Sidebar 256 + Main 1184 (content 1120). **Section row** = Section body 848 (start) + **Card · Section nav 248** (end in code order = **reading start**: the nav sits on the right in AR, left in EN). Tabs row above: **no tabs**, Page actions at the end | `portal/section-nav.jsx` + `SectionPage` (placeholder) — the Supply pattern |
| Section nav | 6 items h44 (active h48), icon 20 + label: `profile-2-user` فريق الإدارة · `shield-tick` الأدوار والصلاحيات · `document-text` سجل التدقيق · `location` المدن والتخصصات · `receipt-2` الضريبة والفواتير · `link` الربط / Admin team · Roles & permissions · Audit log · Cities & specialties · VAT & invoices · Integrations. 768 → Select «القسم» / "Section" (Field 656) | `routes.js` settings.sections ✓ (same keys + icons) |
| Page actions | Team Primary «ادعُ مشرف» `user-add` · Roles Primary «احفظ التغييرات» `tick-circle` · Audit **Outline sm** «صدّر» `export` · Cities Primary «أضف مدينة» `add` · VAT Primary «احفظ التغييرات» `tick-circle` · Integrations **none** (no tabs row) · Audit entry Outline «افتح ملف المزود» `hospital` · Admin page Primary «غيّر الدور» `edit-2` + Outline «أرسل رابط كلمة المرور» `key` · Alerts **Outline** «علّم الكل مقروء» `tick-circle` · Help **Outline** «تواصل مع الدعم» `headphone` · Reports Primary «صدّر التقرير» `export` (768: round icon-only Primary) | `routes.js` (fixes §13) |
| Stat Card | 4 × 1 row, `Trend=Neutral` (Admin team 848 wide → 4 × ~200; Reports 4 × 268) | `nabdi/stat-card` |
| Alert | Info `info-circle` under the actions on Team, Roles, Cities (between cards), Integrations, Audit entry; Reports privacy note at the bottom | `ui/alert` |
| Table | `Table Row{Header/Row}` 848, last cell ⋯ (Icon Button Ghost sm square), first column = name + «‏ID/email · meta» line | `nabdi/data-table` |
| Cards | Card head (Label 16) + optional end slot (Badge Secondary Soft count, or Button Link sm «شوف سجل التدقيق» / «شوف الأدوار»), Info rows (label start, value end, h44), Choice Row Switch + Separators, Form groups (Field pairs 391 + 391) | `GroupCard`, `flow/info-rows.jsx`, `nabdi/choice-row`, `shared/form-group` |
| Dialog 512 / Alert 440 / Sheet 480 / Toast 360 | Dialog: header (title + sub, close `nabdi-x` Ghost sm), body, footer. Alert 440: title, body, optional Link sm «شوف سجل التدقيق», footer «رجوع» · Primary. Toast AR 360×76 / EN 360×68 `Tone=Success` `tick-circle` (Reports Download = `Tone=Info` `info-circle`), 1.6 s → close or navigate (§10) | `nabdi/responsive-dialog`, `ui/alert-dialog`, `ui/sheet`, `nabdi/notify.js` |
| Footers | AR: Outline (إلغاء / رجوع) left, Primary right ✓; EN: Outline first, Primary last ✓. **One destructive**: Pause admin (`Destructive` footer button; the in-card «أوقف الحساب» is Destructive sm) | — |
| Empty | `Empty{}` in a card (1120 or 848 × 336): icon, title, description, one action | `ui/empty` |
| Row lists | 686×78 rows: icon tile 40 (start) · title + «source · time» · end slot (Badge + Outline sm button), Separators | `portal/list-row.jsx` |

---

## 2. Settings sections

### 2.1 Admin team — AR `46:4376` · EN `53:9242` (copy and rows = WAVE1_MAP §1, re-verified)
Actions: **Primary «ادعُ مشرف» / "Invite an admin" `user-add`** → Invite admin.

Stats (reading order): «المشرفين / Admins» **10** «في 6 أدوار / Across 6 roles» `profile-2-user` · «متصلين الحين / Online now» **4** «آخر دخول قبل دقيقة / Last sign-in a minute ago» `tick-circle` · «دعوات معلّقة / Pending invites» **1** «تنتهي بعد 5 أيام / Expires in 5 days» `send-2` · «موقوفين / Paused» **1** «ما يقدر يدخل / Cannot sign in» `lock`.

Alert Info: «التحقق بخطوتين إجباري لكل المشرفين. أي تغيير في الدور ينحفظ في سجل التدقيق.» / "Two-step verification is required for every admin. Any role change is saved in the audit log."

Columns (reading order): المشرف · الدور · آخر دخول · الوضع · ⋯ / Admin · Role · Last active · Status. 10 rows exactly as WAVE1_MAP §1 (name + «‏email»). Badges: Success Soft «نشط» / "Active" ×8, **Warning** Soft «دعوة معلّقة» / "Invite pending" (Turki), **Secondary** Soft «موقوف» / "Paused" (Badr). Only the Sara row is wired (→ `48:6936`). Row layer names carry AD- ids that differ from the seed (§14.3).

### 2.2 Roles & permissions — AR `46:5114` · EN `53:10455`
Actions: **Primary «احفظ التغييرات» / "Save changes" `tick-circle`** → Save matrix alert.

Alert Info `info-circle`: «التعديل يطبّق من لحظة الحفظ على كل مشرف في الدور، وينحفظ في سجل التدقيق. المشرف العام عنده كل شي وما ينقفل.» / "Changes apply to everyone in the role as soon as you save, and are saved in the audit log. The super admin has everything and cannot be limited."

Card · Role matrix 848×638: head row h48 «القسم» (222) + 8 role columns (78): «مشرف عام · العمليات · الدعم · المالية · المدير المالي · التسويق · التوريد · مدقق» / "Section · Super admin · Operations · Support · Finance · Finance mgr · Marketing · Supply · Auditor"; 12 rows h48 with Separators; cell text «كامل / Full» · «عرض / View» · «—» (h44 cells) · limits «لين 500 / Up to 500», «لين 2,000 / Up to 2,000», «تجهيز / Prepare», «اعتماد / Approve», «التحويلات / Handovers». No lock icon is drawn on the super admin column (code adds one, WAVE0).
Legend caption: «كامل = يشوف ويعدّل · عرض = يشوف بس · — = ما يظهر له. اضغط أي خانة عشان تغيّرها.» / "Full = view and edit · View = view only · — = hidden. Select any cell to change it."

**Matrix (Figma, both languages identical):**

| Area | Super | Ops | Support | Finance | Fin mgr | Marketing | Supply | Auditor |
|---|---|---|---|---|---|---|---|---|
| المستخدمين / Users | Full | View | Full | View | View | — | — | View |
| المزودين والجمعيات / Providers & charities | Full | Full | View | View | View | — | — | View |
| الحجوزات والتذاكر / Bookings & tickets | Full | Full | Full | View | View | — | — | View |
| المبالغ المستردة / Refunds | Full | — | لين 500 | لين 2,000 | Full | — | — | View |
| التسويات / Settlements | Full | — | — | تجهيز | اعتماد | — | — | View |
| العمولات والنقاط / Commissions & points | Full | — | — | View | Full | — | — | View |
| البانرات والإشعارات / Banners and notifications | Full | — | — | — | — | Full | — | View |
| الشحن ونوف / Shipping & Noof | Full | Full | التحويلات | — | — | — | — | View |
| نبضي للتوريد / Nabdi Supply | Full | — | — | View | View | — | Full | View |
| التقارير / Reports | Full | — | — | Full | Full | — | — | View |
| الفريق والإعدادات / Team & settings | Full | — | — | — | — | — | — | View |
| سجل التدقيق / Audit log | Full | — | — | — | View | — | — | View |

**`src/lib/domain/roles.js` `ADMIN_ROLE_CELLS` matches this cell for cell (96 / 96).** Area keys, labels (AR + EN) and the short role head labels also match. The mismatches are in how code *uses* the matrix (§14.1).

### 2.3 Audit log — AR `46:5700` · EN `53:11325`
Actions: **Outline sm «صدّر» / "Export" `export`** (not wired).
Filters (reading order): Input «دوّر برقم التغيير أو الاسم» / "Search by change ID or name" (wired → No results) · Select «كل الأقسام» / "All areas" · Select «آخر 30 يوم» / "Last 30 days". Count line «6 تغييرات من 214» / "6 of 214 changes".
Columns (reading order): التغيير · بواسطة · يطبّق من · النوع · ⋯ / Change · By · Applies from · Type. Rows = WAVE1_MAP §3 (AU-20931 · 20917 · 20905 · 20896 · 20884 · 20871). Type badges: **Info** «رسوم / Fee», **Warning** «عمولة / Commission», **Warning** «حد / Limit», **Secondary** «قاعدة / Rule» ×2, **Info** «فريق / Team». Only AU-20917 is wired (→ entry). Meta line «‏AU-… · <section> · <time>» (sections drawn: الشحن · المزودين · الجمعيات · الإشعارات · نوف · الفريق / Shipping · Providers · Charities · Notifications · Noof · Team).
EN row 4 shortened to "Reminders now go by WhatsApp + SMS" (AR «مصفوفة الإشعارات: تذكير الموعد صار واتساب و SMS»).

### 2.4 Cities & specialties — AR `47:5583` · EN `53:12234`
Actions: **Primary «أضف مدينة» / "Add a city" `add`** → Add city.
- Card «المدن» / "Cities" + Badge Secondary «14 مدينة شغّالة» / "14 cities live": 7 Choice Row `Control=Switch` + Separators: الرياض «64 مزود · توصيل نفس اليوم» / Riyadh "64 providers · same-day delivery" (on) · جدة «38 مزود» (on) · الدمام «18 مزود» (on) · مكة المكرمة «12 مزود» / Makkah (on) · المدينة المنورة «11 مزود» / Madinah (on) · الخبر «9 مزود» / Khobar (on) · **حائل «طلبين انضمام · ما فتحت للمرضى للحين» / Hail "2 join requests · not open to patients yet" (off)**. Caption «و8 مدن ثانية · 186 مزود في كل المدن» / "And 8 more cities · 186 providers in all".
- Alert Info: «لو قفلت مدينة، تختفي من التطبيق للحجوزات الجديدة بس. الحجوزات اللي قبلها تكمل عادي.» / "Turning a city off hides it in the app for new bookings only. Existing bookings carry on as normal."
- Card «التخصصات» / "Specialties" + Badge «33 تخصص» / "33 specialties": Info rows (name start, count end): طب الأسرة 42 · الأسنان 36 · الأطفال 29 · النساء والولادة 24 · الجلدية 21 · العلاج الطبيعي 18 («‏N مزود» / "N providers"; EN Family medicine · Dentistry · Paediatrics · Obstetrics & gynaecology · Dermatology · Physiotherapy). Caption «الأسماء من قائمة تخصصات نبضي وتطلع نفسها في التطبيق وبوابة المزود. و27 تخصص ثاني.» / "Names come from the Nabdi specialty list and show the same in the app and provider portal. And 27 more."
- No switches or actions on specialties (read-only). No reactions on the city switches (toggle has no drawn confirm).

### 2.5 VAT & invoices — AR `47:6040` · EN `53:12969`
Actions: **Primary «احفظ التغييرات» / "Save changes" `tick-circle`** → Save invoices alert.
- Card «بيانات الضريبة» / "VAT details": pair 1 (reading) «الاسم النظامي» Input «نبضي للخدمات الصحية» / "Legal name" "Nabdi Health Services" · «السجل التجاري» Input «‪1010000000‬» / "CR number"; pair 2 «الرقم الضريبي» Input «‪300000000000003‬» / "VAT number" · «نسبة الضريبة» Select «‪15%‬» / "VAT rate" + hint «تنطبق على العمولة ورسوم الدفع والتوصيل» / "Applies to commission, payment fees and delivery".
- Card «الفواتير» / "Invoices": pair (reading) «بداية رقم الفاتورة» Input «‪NB-INV-1448-‬» / "Invoice number prefix" · «فاتورة العمولة» Select «كل أسبوع مع التسوية» / "Commission invoice" "Weekly, with the settlement"; Separator; Switch on «أرسل الفاتورة للمزود» — «بالإيميل وفي بوابة المزود» / "Send the invoice to the provider" — "By email and in the provider portal"; Separator; Switch on «الفوترة الإلكترونية (المرحلة الثانية)» — «مربوطة مع فاتورة · آخر إرسال اليوم 9:00 ص» / "E-invoicing (phase 2)" — "Connected to Fatoora · last sent today 9:00 am".
- Card «آخر تغيير» / "Last change" + Link sm «شوف سجل التدقيق» (→ Audit log): التغيير «فاتورة العمولة صارت أسبوعية» / "Commission invoice now weekly" · بواسطة «هند السالم» · يطبّق من «1 جمادى الآخرة 1448».
- All Inputs are `State=Filled` (no Disabled): CR / VAT number / legal name look editable (§15).

### 2.6 Integrations — AR `47:6480` · EN `53:13690`
No page actions, no tabs row. Alert Info: «المفاتيح محفوظة ومشفّرة وما تظهر كاملة لأحد. المشرف العام بس يقدر يغيّرها.» / "Keys are stored encrypted and never shown in full. Only the super admin can change them."
3 rows × 2 cards 416×244 (equal height), reading order per row: **MyFatoorah · Tamara / Wafeq · OTO / WhatsApp · Unifonic**. Card = head (name + Badge) · Info rows · foot (Outline sm buttons, reading order «اختبر الاتصال» `refresh` then «جدّد المفتاح» `key`).

| Card AR / EN | Badge | Info rows (label → value) AR / EN | Buttons |
|---|---|---|---|
| MyFatoorah · الدفع / MyFatoorah · Payments | Success «متصل» / "Connected" | طرق الدفع «مدى · فيزا · ماستركارد · Apple Pay» / Methods "mada · Visa · Mastercard · Apple Pay" · حساب التاجر «‪NB-MF-2291‬» / Merchant account · آخر عملية «قبل دقيقتين» / Last payment "2 min ago" | Test |
| تمارا · قسّمها / Tamara · Pay later | **Warning** «المفتاح ينتهي قريب» / "Key expires soon" | الخدمة «قسّمها على 4 دفعات» / Service "Split in 4 payments" · المفتاح «ينتهي بعد 12 يوم» / Key "Expires in 12 days" · آخر عملية «قبل 40 دقيقة» / "40 min ago" | Test · **Renew key** |
| وافق · المحاسبة / Wafeq · Accounting | Success | يرحّل «قيود التسوية كل أحد» / Posts "Settlement entries every Sunday" · الشركة «نبضي للخدمات الصحية» / Company "Nabdi Health Services" · آخر ترحيل «‏الأحد 4 رجب · JV-1448-0927» / Last posting "Sun 4 Rajab · JV-1448-0927" | Test |
| OTO · الشحن / OTO · Shipping | Success | شركات الشحن «27 شركة» / Carriers "27 carriers" · البوليصة «تلقائي لما تقبل الصيدلية» / Waybill "Automatic when the pharmacy accepts" · آخر مزامنة «اليوم 9:41 ص» / Last sync "Today 9:41 am" | Test |
| واتساب للأعمال / WhatsApp Business | Success | الرقم «‪+966 11 ••• 0920‬» / Number · القوالب المعتمدة «18 قالب · 2 تحت المراجعة» / Approved templates "18 templates · 2 in review" · آخر رسالة «قبل دقيقة» / "1 min ago" | Test |
| Unifonic · الرسائل النصية / Unifonic · SMS | Success | اسم المرسل «‪Nabdi‬» / Sender name · الرصيد «48,200 رسالة» / Balance "48,200 messages" · آخر رسالة «قبل 3 دقائق» / "3 min ago" | Test |

Every «اختبر الاتصال» → toast Test (drawn with the MyFatoorah copy). «جدّد المفتاح» → Renew key.

---

## 3. Audit entry + Admin page

### 3.1 Audit entry AU-20917 — AR `48:6525` · EN `53:14493` (copy = WAVE1_MAP §3, re-verified)
Actions: **Outline «افتح ملف المزود» / "Open provider profile" `hospital`** (not wired; code → `/providers/PR-0009?tab=contract`). Main 848 one column (side nav at reading start): Alert Info «التغيير ينطبق على المدفوعات الجديدة بس من 1 شعبان 1448. المدفوعات اللي قبلها تبقى على 10%.» → Card «التغيير» (6 Info rows: البند · قبل · بعد · يطبّق من «1 شعبان 1448 · 9 يناير 2027» · ينطبق على · السبب) → Card «مين ومتى» (بواسطة «هند السالم · المدير المالي» · الوقت «الأربعاء 7 رجب 1448 · 2:14 م» · الجهاز · عنوان IP «‪10.0.•••.24‬») → Card «السجل» / "Activity" timeline 4 steps (3 done `tick-circle`, last «يبدأ التطبيق — 1 شعبان 1448» pending dot). EN "1 Shaaban 1448 · 9 Jan 2027" (Latin month short); AR «9 يناير 2027» (Arabic month name).

### 3.2 Admin Sara Al-Anazi — AR `48:6936` · EN `53:15182` (copy = WAVE1_MAP §1, re-verified)
Actions (AR reading order): **Primary «غيّر الدور» `edit-2`** → Change role · Outline «أرسل رابط كلمة المرور» `key` → toast Password. EN: Send password link · Change role ✓.
- Card · Admin: head (icon tile `profile-2-user` · «سارة العنزي» + «‏AD-07 · ‪sara.a@nabdi.sa‬» · Badge Success «نشط»), Info rows الدور «الدعم» · الجوال «‪+966 55 ••• 4120‬» · التحقق بخطوتين «مفعّل · تطبيق التحقق» · انضمت «12 ربيع الأول 1447» (feminine «انضمت», «وش تقدر تسوي» / "What she can do").
- Card «وش تقدر تسوي» + Link sm «شوف الأدوار» (→ Roles): المستخدمين «كامل» · الحجوزات والتذاكر «كامل» · المبالغ المستردة «لين 500 ر.س» / "Up to SAR 500" · الشحن ونوف «التحويلات» / "Handovers". = the support column **without its View cells** (Providers «عرض» is not listed) → rule: list Full + limited cells only (§15).
- Card «الجلسات» / "Sessions" + Outline sm «اطلعها من كل الأجهزة» `logout` / "Sign out everywhere" → toast Sessions: «Chrome على Windows · الرياض — الحين» · «Safari على iPhone · الرياض — أمس 10:12 م».
- Card «إيقاف الحساب» / "Pause account": body (WAVE1_MAP) + **Destructive sm «أوقف الحساب» `lock`** → Pause admin.

---

## 4. My alerts + Help

### 4.1 My alerts · All — AR `50:8139` · EN `53:18195`
Tabs `Style=Segmented` (reading) «الكل · غير مقروءة · تحتاج إجراء» / "All · Unread · Needs action" (only «تحتاج إجراء» wired → Needs action empty). Actions: **Outline «علّم الكل مقروء» / "Mark all as read" `tick-circle`** → toast Read.
Layout: Main col 736 (start) + Side 360 (end).
- Card «اليوم» / "Today" (4 rows) and Card «أمس» / "Yesterday" (3 rows); rows 686×78 = icon tile (`danger` shipping · `profile-2-user` Noof · `hospital` provider · `wallet-money` settlement · `key` Tamara · `shield-tick` audit · `send-2` invite) · title + «source · time» · Badge Info Soft «جديد» / "New" (unread only) · Outline sm action. Copy = WAVE1_MAP §4.12 (EN: "12 conversations are waiting for staff in Noof", "The Tamara key expires in 12 days", "Hind Al-Salem changed the Taiba Hospital commission", "Turki Al-Otaibi has not accepted the invite yet", "Settlement ST-1448-28 closes Saturday, with 2 exceptions"; sources "Shipping & delivery · Noof · Providers · Finance & settlements · Integrations · Audit log · Admin team"; times «9:30 ص» "9:30 am" …).
- Wired: «جدّد المفتاح» → Integrations; «شوف التغيير» → Audit entry AU-20917; «أرسلها مرة ثانية» → toast **Invite** (Sultan copy — §14.10). Not wired (cross-page): شوف المتأخرة · افتح المحوّلة · افتح الطلب · افتح التسوية.
- Side: Card «وش يوصلني» / "What reaches me" (3 Switch rows on: bell · daily email 8:00 am · SMS urgent); Card «آخر 7 أيام» / "Last 7 days" (stretched to 479 = equal height): تنبيهات 46 · احتاجت إجراء 11 · خلصت 9 / Alerts · Needed action · Done.

### 4.2 Needs action empty — AR `50:8685` · EN `53:19024`
Tabs only (no Mark-all action, no side cards). Empty `notification` in Card 1120×336: «ما عليك شي الحين» / "Nothing needs you right now" — «أول ما يجي شي يحتاج قرارك يظهر هنا ويوصلك في الجرس.» / "As soon as something needs your decision it shows here and in the bell." — Primary «شوف كل التنبيهات» / "View all alerts" → All. Tab «الكل» → All.

### 4.3 Help centre — AR `50:9042` · EN `53:19638`
Actions: **Outline «تواصل مع الدعم» / "Contact support" `headphone`** → Contact support.
- Card «وش تبي تعرف؟» / "What do you need help with?" + Input search (Placeholder) «دوّر في المقالات، مثلاً: تغيير العمولة» / "Search articles, e.g. change a commission" (not wired).
- 2 rows × 3 topic cards 360×148 (icon tile · title · description · count), reading order:
  1. `teacher` البداية مع لوحة الإدارة — «الشاشات والأدوار وأول يوم» — 6 مقالات / Getting started — "Screens, roles and your first day" — 6 articles
  2. `hospital` المزودين والعقود — «الاعتماد والمستندات والعمولة» — 9 / Providers and contracts — "Approval, documents and commission"
  3. `wallet-money` التسويات والمالية — «الأسبوع ووافق وملف البنك» — 8 / Settlements and finance — "The week, Wafeq and the bank file"
  4. `message-text` التذاكر والاسترداد — «المهلة وسلم الموافقات» — 7 / Tickets and refunds — "Deadlines and the approval ladder"
  5. `notification` البانرات والإشعارات — «القوالب والحملات والنشر» — 5 / Banners and notifications — "Templates, campaigns and publishing"
  6. `shield-tick` الأدوار والأمان — «الصلاحيات وسجل التدقيق» — 6 / Roles and security — "Permissions and the audit log"
  (Topics not wired; total 41 articles.)
- Main col 736: Card «الأكثر قراءة» / "Most read" 5 rows (icon `document-text` · title + «topic · N دقائق» · Outline sm «اقرأ» / "Read" → Help article sheet, all 5 open the same sheet):
  كيف أعتمد مزود جديد خطوة بخطوة «المزودين · 4 دقائق» / How to approve a new provider, step by step "Providers · 4 min" · سلم الاسترداد: مين يوافق على وش «التذاكر · 3 دقائق» / The refund ladder: who approves what · كيف تشتغل التسوية الأسبوعية «المالية · 5 دقائق» / How the weekly settlement works · تغيير العمولة بدون ما يتأثر اللي قبل «المالية · 3 دقائق» / Changing a commission without touching past payments · متى تحوّل نوف المحادثة لموظف «نوف · 2 دقيقة» / When Noof hands a conversation to staff "Noof · 2 min".
- Side 360: Card «الدعم الفني لنبضي» / "Nabdi technical support" (stretched 502): الهاتف «‪+966 11 ••• 0900‬» · الإيميل «‪admin-help@nabdi.sa‬» · واتساب «‪+966 50 ••• 3300‬» · الأوقات «الأحد إلى الخميس، 8 ص إلى 10 م» / "Sun to Thu, 8 am to 10 pm"; caption «للأعطال العاجلة برا الدوام اتصل على الرقم، يرد عليك المناوب.» / "For urgent outages after hours, call the number and the on-call engineer answers."
- **No guided-tours card and no «جولة سريعة» item** (brief §6j puts them on Help in Wave 10, §15).

---

## 5. Reports (file B)

### 5.1 Page frame (1448 `1040:1046` / 1447 `1040:1911`, same layout)
Tabs `Segmented` (reading) «1448 حتى الآن · 1447 · فترة مخصّصة» / "1448 so far · 1447 · Custom period" — 1447 / 1448 tabs navigate, **«فترة مخصّصة» opens the Choose period dialog** (overlay). Actions: **Primary «صدّر التقرير» / "Export report" `export`** → Export dialog.
Period line (icon `calendar-2`): 1448 «من 1 محرم إلى 8 رجب 1448 · 16 يونيو إلى 17 ديسمبر 2026» / "1 Muharram to 8 Rajab 1448 · 16 June to 17 December 2026"; 1447 «من 1 محرم إلى 29 ذو الحجة 1447 · 26 يونيو 2025 إلى 15 يونيو 2026»; custom «من 1 محرم إلى 30 صفر 1446 · 7 يوليو إلى 3 سبتمبر 2024».
Stats (reading, icons): الحجوزات والطلبات `receipt-2` · قيمة الطلبات `wallet-money` · دخل نبضي `money` · المزودون النشطون `hospital`.
Body rows (reading order): row 1 Card «الطلبات حسب النوع» 360 (donut + centre «N طلب / orders» + 4 legend rows + foot) · Card «قيمة الطلبات حسب الشهر» 736 (vertical bars «بالمليون ريال»; the current month lighter) — row 2 Card «جودة الخدمة» 360 (6 Info rows) · Card «الطلبات حسب المدينة» 736 (6 horizontal bars + foot) — row 3 Card «أكثر المزودين طلبات · حسب قيمة الطلبات» 360 (5 provider rows `hospital` + Outline «كل المزودين» `hospital`, not wired → Providers › Activated) · Card «تقارير جاهزة للتنزيل» 736 (6 rows: icon tile `money` · `task` · `wallet-money` · `receipt-2` · `hospital` · `message-text`, title + description, **Outline sm «PDF» · «Excel» `document-download`** (AR reading PDF then Excel; EN "PDF · Excel") → toast **Download**) — then Alert Info privacy note.

### 5.2 Values (1448 = WAVE1_MAP §4.7; 1447 read now)

| Item | 1448 so far | 1447 |
|---|---|---|
| Bookings and orders | 96,480 «منها 21,350 طلب صيدلية» | 142,300 «منها 29,600 طلب صيدلية» |
| Order value | 38,640,200 ر.س | 51,920,400 ر.س |
| Nabdi revenue | 3,512,400 ر.س | 4,718,600 ر.س |
| Active providers | 186 «في 14 مدينة» | 141 «في 11 مدينة» |
| By type: clinic · pharmacy · home · imaging & lab | 52,310 · 21,350 · 11,640 · 11,180 | **79,800 · 29,600 · 14,200 · 18,700** |
| By month (millions, Muh → last) | 5.1 · 5.6 · 6.0 · 6.4 · 6.9 · 7.0 · 1.6 (Rajab, 8 days) | **3.2 · 3.5 · 3.7 · 3.9 · 4.1 · 4.3 · 4.4 · 4.6 · 5.2 · 4.4 · 4.9 · 5.7** |
| Month foot | «رجب لين الحين (8 أيام) · أعلى شهر جمادى الآخرة 7.0 مليون ر.س» | «أعلى شهر ذو الحجة 5.7 مليون ر.س» / "Highest month Dhu al-Hijjah, SAR 5.7 million" |
| Quality: rating · reviews · solved 48 h · refunded · Noof solved · on time | 4.7 · 38,120 · 94% · 1.2% · 81% · 96% | **4.6 · 51,400 · 91% · 1.5% · 74% · 94%** |
| By city: Riyadh · Jeddah · Dammam · Makkah · Madinah · Other | 38,900 · 21,400 · 11,200 · 8,600 · 6,900 · 9,480 (Riyadh 40%) | **59,100 · 32,800 · 16,400 · 12,300 · 9,700 · 12,000 (Riyadh 42%)** |
| Top 5 (volume · value) | Taiba 8,940 · 3,214,600 · Rawa 6,120 · 2,486,300 · Al Rayhan 7,830 طلب · 1,102,400 · Al-Ruya 2,310 · 968,200 · Najd Smile 1,980 · 742,900 | **Taiba 11,420 · 4,105,300 · Rawa 8,260 · 3,318,700 · Al Rayhan 9,940 طلب · 1,397,800 · Al-Ruya 3,050 · 1,240,600 · Najd Smile 2,610 · 968,400** |

1447 axis AR labels: محرم · صفر · ربيع 1 · ربيع 2 · جمادى 1 · جمادى 2 · رجب · شعبان · رمضان · شوال · ذو القعدة · ذو الحجة; EN Muh · Saf · Rab I · Rab II · Jum I · Jum II · Raj · Sha · Ram · Shw · Dhq · Dhh. 1447 has no lighter bar (closed year).

### 5.3 Custom period empty — AR `1040:2744` · EN `1042:4597`
Tabs + Primary Export + period line; Empty `graph` in Card 1120×336: «ما فيه بيانات في هالفترة» / "No data for this period" — «نبضي بدأت تستقبل الحجوزات في 1 رمضان 1446. جرّب فترة بعدها.» / "Nabdi started taking bookings on 1 Ramadan 1446. Try a period after that." — Primary «غيّر الفترة» / "Change the period" → Choose period. Tabs 1448 / 1447 navigate.

### 5.4 Loading — AR `1040:3118` · EN `1042:5236`
Tabs + Primary + `Skeleton{Type=Card}` ×4 (stats) + empty body row; after-timeout → 1448 (flow start «Reports · AR»).

---

## 8. 768 and states

### 8.1 Admin team 768 — AR `48:7937` · EN `53:17026`
Rail; crumb «الإعدادات › فريق الإدارة»; actions = **Icon Button Primary round** (`user-add`, → Invite); Field «القسم» Select «فريق الإدارة» (656); no stats, no alert. Cards 656×176 (icon tile `profile-2-user` · name · «‏AD-xx · role» · Badge; Separator; one icon line): فهد الشمري «‏AD-04 · العمليات» Active, `clock` «آخر دخول قبل 5 دقائق» · سارة العنزي «‏AD-07 · الدعم» (→ Sara) · تركي العتيبي «‏AD-11 · إدارة التوريد» Warning «دعوة معلّقة», `send-2` «الدعوة تنتهي بعد 5 أيام» / "Invite expires in 5 days" · بدر السبيعي «‏AD-02 · العمليات» Secondary «موقوف», `lock` «موقوف من 24 جمادى الآخرة» / "Paused since 24 Jumada II". Foot «4 من 10 مشرفين · اعرض الكل» / "4 of 10 admins · show all". (Visible AD- ids conflict with the seed: §14.3.)

### 8.2 Reports 768 — AR `1040:3589` · EN `1042:5917`
Rail; crumb «الرئيسية › التقارير»; tabs full labels; Primary round icon-only `export`. One column: period line · stats 2 × 2 (reading: bookings · value / revenue · providers) · month chart · type donut · city bars · quality · ready-made reports · top providers · privacy alert. EN 768 stat label "Order value" + "SAR 38,640,200" (1440 EN: "Order value (SAR)" + bare number).

### 8.3 Audit log no results — AR `48:8267` · EN `53:17541`
Filters filled: «‪AU-30412‬» · «الضريبة» / "VAT" · «آخر 7 أيام» / "Last 7 days"; count line hidden; Empty `search-normal-1` in Card 848×336: «ما لقينا تغيير بهالرقم» / "No change with that ID" — «جرّب رقم ثاني أو وسّع الفترة. السجل يحفظ كل تغيير من أول يوم.» / "Try another ID or a wider period. The log keeps every change from day one." — Primary «امسح الفلاتر» / "Clear filters" → Audit log.

### 8.4 Auditor view — AR `48:7359` · EN `53:15884`
= Admin team with: sidebar user «عبدالعزيز الزهراني · مدقق», Primary «ادعُ مشرف» `State=Disabled` + Tooltip **«المشرف العام بس يدعو مشرفين»** / "Only the super admin can invite admins". Rows unchanged (⋯ still drawn).

### 8.5 Not drawn
No 768 frames for Roles, Audit log, entry, Cities, VAT, Integrations, Sara, My alerts, Help, Reports 1447/custom. No Loading / Error for settings lists; no Unread-tab frame; no role views other than the auditor's Admin team.

---

## 9. Dialogs and sheet (AR id / EN id)

### 9.1 Invite admin — Dialog 512 · `51:9381` / `53:20383`
Title «ادعُ مشرف» / "Invite an admin"; sub «يوصله رابط بالإيميل ورسالة SMS، والرابط ينتهي بعد 7 أيام» / "They get a link by email and SMS; it expires in 7 days".
«الاسم» / "Name" Input «سلطان الدوسري» / "Sultan Al-Dosari" · pair (reading) «الإيميل» Input «‪sultan.d@nabdi.sa‬» / "Email" · «الجوال» Input «‪+966 54 ••• 2208‬» / "Mobile" · «الدور» / "Role" Select «الدعم» / "Support" + hint «يقدر يفتح التذاكر ويوافق على الاسترداد لين 500 ر.س» / "Can handle tickets and approve refunds up to SAR 500" · Alert Info «التحقق بخطوتين إجباري من أول دخول.» / "Two-step verification is required from the first sign-in."
Footer «إلغاء» · **«أرسل الدعوة» / "Send invite"** → toast Invite.

### 9.2 Change role — Dialog 512 · `51:9533` / `53:20462`
Title «غيّر دور سارة العنزي» / "Change Sara Al-Anazi’s role"; sub «AD-07 · يطبّق من أول ما تأكد» / "AD-07 · applies as soon as you confirm".
Pair (reading) «الدور الحالي» Input `Disabled` «الدعم» / "Current role" "Support" · «الدور الجديد» Select «المالية» / "New role" "Finance". «السبب» / "Reason" **Textarea** «انتقلت لفريق المالية من بداية شعبان.» / "She is moving to the finance team from the start of Shaaban." Caption «بتطلع من أجهزتها وتدخل من جديد بالصلاحيات الجديدة.» / "She will be signed out and sign in again with the new permissions." **No «يطبّق من» date** (applies now).
Footer «إلغاء» · **«كمّل» / "Continue"** → swap Confirm role.

### 9.3 Confirm role — Alert 440 · `51:9711` / `53:20521`
«تغيّر دور سارة؟» / "Change Sara’s role?" — «من الدعم إلى المالية. يطبّق الحين، وتطلع من أجهزتها، وينحفظ في سجل التدقيق.» / "From Support to Finance. It applies now, she is signed out, and it is saved in the audit log." Link sm «شوف سجل التدقيق» (→ Audit log). Footer «رجوع» · **«غيّر الدور» / "Change role"** → toast Role.

### 9.4 Pause admin — Dialog 512 · `51:9805` / `53:20554` (destructive)
Title «توقف حساب سارة العنزي؟» / "Pause Sara Al-Anazi’s account?"; sub «تطلع من كل الأجهزة على طول، وتذاكرها ترجع لقائدة الفريق» / "She is signed out everywhere at once, and her tickets go back to the team lead".
«السبب» Select «إجازة طويلة» / "Reason" "Long leave" · «ملاحظة للفريق» Textarea «إجازة لين 1 رمضان. نرجّع الحساب لما ترجع.» / "Note for the team" "On leave until 1 Ramadan. We will restore the account when she is back."
Footer «إلغاء» · **Destructive «أوقف الحساب» / "Pause account"** → toast Paused.

### 9.5 Save matrix — Alert 440 · `51:9881` / `53:20600`
«تحفظ الصلاحيات؟» / "Save the permissions?" — «التسويق صار يشوف التقارير. يطبّق الحين على لمى القحطاني، وينحفظ في سجل التدقيق.» / "Marketing can now view reports. It applies now to Lama Al-Qahtani, and is saved in the audit log." Link «شوف سجل التدقيق». Footer «رجوع» · **«احفظ» / "Save"** → toast Matrix.

### 9.6 Save invoices — Alert 440 · `51:9935` / `53:20633`
«تحفظ إعدادات الفواتير؟» / "Save the invoice settings?" — «بداية رقم الفاتورة تصير ‪NB-INV-1448-‬ بدل ‪NB-INV-‬. يطبّق على الفواتير الجديدة من 1 شعبان 1448 (9 يناير 2027)، واللي طلعت ما تتغير.» / "The invoice number prefix becomes NB-INV-1448- instead of NB-INV-. Applies to new invoices from 1 Shaaban 1448 (9 Jan 2027); issued ones do not change." Link «شوف سجل التدقيق». Footer «رجوع» · **«احفظ»** → toast Invoices. (The VAT page has **no «يطبّق من» date field**: the date appears only in this sentence, §14.6.)

### 9.7 Add city — Dialog 512 · `51:10025` / `53:20666`
Title «أضف مدينة» / "Add a city"; sub «تقدر تقبل المزودين فيها قبل لا تفتحها للمرضى» / "You can accept providers there before opening it to patients".
Pair (reading) «المدينة» Select «الطائف» / "City" "Taif" · «المنطقة» Select «منطقة مكة المكرمة» / "Region" "Makkah Region". Choice Row Switch **off** «افتحها للمرضى من الحين» — «لو قفلتها، ما تظهر في التطبيق» / "Open it to patients now" — "If off, it does not show in the app".
Footer «إلغاء» · **«أضف المدينة» / "Add city"** → toast City.

### 9.8 Renew key — Dialog 512 · `51:10145` / `53:20724`
Title «جدّد مفتاح تمارا» / "Renew the Tamara key"; sub «المفتاح الحالي ينتهي بعد 12 يوم» / "The current key expires in 12 days".
«المفتاح الجديد» / "New key" Input «‪••••••••••••3f9a‬» + hint «ينحفظ مشفّر وما يظهر كامل مرة ثانية» / "Stored encrypted and never shown in full again"; caption «نختبر الاتصال قبل الحفظ. لو فشل، يبقى المفتاح القديم شغّال.» / "We test the connection before saving. If it fails, the old key keeps working."
Footer «إلغاء» · **«اختبر واحفظ» / "Test and save"** → toast Key.

### 9.9 Contact support — Dialog 512 · `51:10249` / `53:20763`
Title «تواصل مع الدعم الفني» / "Contact technical support"; sub «نرد خلال ساعة في أوقات الدوام» / "We reply within an hour during working hours".
«الموضوع» Select «مشكلة في الربط» / "Subject" "Integration problem" · «اكتب المشكلة» Textarea «اختبار الاتصال مع تمارا يطلع خطأ 401 من الصبح.» / "Describe the problem" "The Tamara connection test has returned error 401 since this morning." · «وين نرد عليك» / "Where should we reply": Choice Row Checkbox ✓ «واتساب» · ✓ «الإيميل» (EN order Email · WhatsApp = mirror ✓).
Footer «إلغاء» · **«أرسل» / "Send"** → toast Support → Help.

### 9.10 Help article — Sheet 480×1024 · `51:10319` / `53:20836`
Head (reading): title «تغيير العمولة بدون ما يتأثر اللي قبل» / "Changing a commission without touching past payments" · Outline sm «سكّر» / "Close". Meta «المالية · 3 دقائق قراءة · آخر تحديث 2 رجب 1448» / "Finance · 3 min read · updated 2 Rajab 1448". Intro «أي تغيير في العمولة يطبّق على المدفوعات الجديدة بس. المدفوعات اللي قبل تاريخ البداية تبقى على النسبة القديمة، وتطلع كذا في كشف المزود.» / "Any commission change applies to new payments only. Payments before the start date keep the old rate, and show that way in the provider statement."
Steps: «1. افتح ملف المزود › العقد والعمولة.» · «2. اضغط «عدّل العمولة» واكتب النسبة الجديدة.» · «3. اختر تاريخ البداية من التقويم الهجري.» · «4. أكّد. يوصل المزود إشعار، وينحفظ التغيير في سجل التدقيق.» / "1. Open the provider profile › Contract & commission." · "2. Select “Edit commission” and enter the new rate." · "3. Pick the start date on the Hijri calendar." · "4. Confirm. The provider is notified and the change is saved in the audit log."
Alert Info «تغيير العمولة يحتاج دور المدير المالي أو المشرف العام.» / "Changing a commission needs the finance manager or super admin role." Spacer, Separator, feedback row (reading): «ساعدك المقال؟» · Outline sm «إيه» · Outline sm «لا» / "Was this helpful? · Yes · No" (both close the sheet).

### 9.11 Export report — Dialog 512 · B `1041:2606` / `1042:6973`
Title «صدّر تقرير» / "Export a report"; sub «نجهّز الملف ويبدأ التنزيل على طول.» / "We prepare the file and the download starts right away."
«التقرير» Select «الإيرادات والعمولات» / "Report" "Revenue and commission" · pair (reading) «من» Date Field `Calendar=Hijri, Display=Short` «1 محرم 1448» + «16 يونيو 2026» · «إلى» «8 رجب 1448» + «17 ديسمبر 2026» (EN "16 June 2026", "17 December 2026") · «الصيغة» / "Format": Radio ● «ملف PDF للطباعة والمشاركة» / "PDF for printing and sharing" · ○ «ملف Excel للتحليل» / "Excel for analysis" · Checkbox ✓ «أرسل نسخة لإيميلي» / "Email me a copy" · Alert Info «التصدير ينحفظ في سجل التدقيق باسمك.» / "Exports are saved in the audit log under your name."
Footer «إلغاء» · **«صدّر» / "Export"** → toast Exported.

### 9.12 Choose period — Dialog 400 · B `1041:2942` / `1042:7081`
Title «اختر الفترة» / "Choose a period"; sub «التاريخ الهجري أول، والميلادي تحته.» / "Hijri date first, Gregorian below it." Stacked: «من» Date Field Hijri «1 محرم 1446» + «7 يوليو 2024» · «إلى» «30 صفر 1446» + «3 سبتمبر 2024».
Footer «إلغاء» · **«اعرض التقرير» / "Show report"** → navigate Custom period (empty for this sample).

---

## 10. Toasts (title + description; 1.6 s)

| Key | AR | EN | Tone | Then |
|---|---|---|---|---|
| invite | انرسلت الدعوة · سلطان الدوسري · الدعم | Invite sent · Sultan Al-Dosari · Support | Success | → Admin team |
| role | تغيّر الدور · سارة العنزي · المالية | Role changed · Sara Al-Anazi · Finance | Success | → Sara page |
| paused | انوقف الحساب · سارة العنزي طلعت من كل الأجهزة | Account paused · Sara Al-Anazi is signed out everywhere | Success | → Admin team |
| matrix | انحفظت الصلاحيات · تطبّق الحين | Permissions saved · Applied now | Success | → Roles |
| invoices | انحفظت إعدادات الفواتير · من 1 شعبان 1448 | Invoice settings saved · From 1 Shaaban 1448 | Success | → VAT |
| city | انضافت الطائف · مقفلة للمرضى للحين | Taif added · Not open to patients yet | Success | → Cities |
| key | تجدّد المفتاح · تمارا · الاتصال شغّال | Key renewed · Tamara · connection OK | Success | → Integrations |
| test | الاتصال شغّال · MyFatoorah · رد خلال ثانية | Connection OK · MyFatoorah · replied within a second | Success | close |
| support | وصلت رسالتك · NB-S-0412 · نرد خلال ساعة | Message received · NB-S-0412 · reply within an hour | Success | → Help |
| password | انرسل رابط كلمة المرور · لإيميل سارة العنزي | Password link sent · To Sara Al-Anazi’s email | Success | close |
| sessions | طلعت من كل الأجهزة · سارة العنزي · جهازين | Signed out everywhere · Sara Al-Anazi · 2 devices | Success | close |
| read | كلها مقروءة · 7 تنبيهات | All marked as read · 7 alerts | Success | close |
| report exported | جهّزنا التقرير · بدأ تنزيل تقرير الإيرادات والعمولات لسنة 1448، ووصلتك نسخة على إيميلك. | Report ready · The 1448 revenue and commission report is downloading, and a copy is in your email. | Success | close |
| report download | بدأ التنزيل · الملف يوصل خلال ثواني. | Download started · The file arrives in a few seconds. | **Info** | close |

No toast drawn for: city switch on/off, alert-delivery switches, audit Export, help feedback, resume a paused admin, cancel an invite.

---

## 11. Flows (prototype)

File A page flows (18): Admin team · Roles & permissions · Audit log · Cities & specialties · VAT & invoices · Integrations · Admin team · tablet · My alerts · Help — each «· AR» (`46:4376`, `46:5114`, `46:5700`, `47:5583`, `47:6040`, `47:6480`, `48:7937`, `50:8139`, `50:9042`) and «· EN» (`53:9242` … `53:19638`). File B: Reports · AR (`1040:3118`, Loading) · Reports · tablet · AR (`1040:3589`) + EN twins (`1042:5236`, `1042:5917`).

Wired paths:
1. Section nav: every item ↔ every section; «الإعدادات» crumb → Admin team.
2. Admin team: Sara row → Sara page; «ادعُ مشرف» → Invite → «أرسل الدعوة» → toast → Admin team. 768: round Primary → Invite; Sara card → Sara page.
3. Sara page: «غيّر الدور» → Change role → «كمّل» → Confirm role → «غيّر الدور» → toast → Sara page («شوف سجل التدقيق» → Audit log). «أرسل رابط كلمة المرور» → toast. «اطلعها من كل الأجهزة» → toast. «أوقف الحساب» → Pause → «أوقف الحساب» → toast → Admin team. «شوف الأدوار» → Roles. Crumb «فريق الإدارة» → Admin team.
4. Roles: «احفظ التغييرات» → Save matrix → «احفظ» → toast → Roles (audit link → Audit log). Cells not wired.
5. Audit log: search Input → No results → «امسح الفلاتر» → Audit log. AU-20917 row → entry (crumb «سجل التدقيق» → Audit log).
6. Cities: «أضف مدينة» → Add city → «أضف المدينة» → toast → Cities.
7. VAT: «احفظ التغييرات» → Save invoices → «احفظ» → toast → VAT. «شوف سجل التدقيق» (Last change) → Audit log.
8. Integrations: each «اختبر الاتصال» → toast Test; Tamara «جدّد المفتاح» → Renew → «اختبر واحفظ» → toast → Integrations.
9. My alerts: «تحتاج إجراء» → empty → «الكل» / «شوف كل التنبيهات» → All. «علّم الكل مقروء» → toast. «جدّد المفتاح» → Integrations; «شوف التغيير» → AU-20917; «أرسلها مرة ثانية» → Invite toast.
10. Help: «تواصل مع الدعم» → Contact → «أرسل» → toast → Help. 5 × «اقرأ» → article sheet («سكّر» / «إيه» / «لا» close).
11. Header everywhere: bell → My alerts, avatar → Help, language → EN twin.
12. Reports: Loading → 1448 (timeout); 1448 ↔ 1447 tabs; «فترة مخصّصة» → Choose period → «اعرض التقرير» → Custom empty → «غيّر الفترة» → Choose period. «صدّر التقرير» → Export → «صدّر» → toast. Each PDF / Excel → Download toast.

Not wired (log / cross-page): sidebar, Home crumb, Audit Export, row ⋯ menus, every row but the hero ones, audit «افتح ملف المزود», alert actions into Shipping / Noof / PR-0142 / settlement, help search + topics, matrix cells, city switches, Reports «كل المزودين», top provider rows.

---

## 12. Seed deltas (Figma vs `src/data/seed/{admins,platform,aggregates.json}`) and the maths

Demo now = Thu 8 Rajab 1448 / 17 Dec 2026, 4:30 pm Riyadh. Reem AD-01 super admin.

### 12.1 Admin team (`admins`)
10 rows, names, emails, roles, titles, last-active texts and statuses all match ✓ (WAVE1 seed). Seed ids AD-01 Reem · AD-02 Fahad · AD-07 Sara · AD-03 Nawal · AD-04 Majed · AD-05 Hind · AD-06 Lama · AD-08 Abdulaziz · AD-09 Turki · AD-10 Badr; Figma's 768 cards print **AD-04 Fahad · AD-11 Turki · AD-02 Badr** (and its 1440 layer names carry the same scheme) — keep the seed, report (§14.3). Next id for an invite = **AD-11** (Sultan Al-Dosari).

Stats, computed:
| Stat | Rule | Seed value | Drawn |
|---|---|---|---|
| المشرفين | all admins | 10 ✓ | 10 |
| «في N أدوار» | distinct `role` across all admins | **8** (super, operations ×2, support ×2, finance, financeManager, marketing, auditor, supply) | «في 6 أدوار» ✗ (§14.4) |
| متصلين الحين | `online` | 4 (Reem, Fahad, Sara, Nawal) ✓ | 4 |
| «آخر دخول …» | newest `lastActive` among the others than me | Fahad 5 min ago → «آخر دخول قبل 5 دقائق»; drawn «قبل دقيقة» | keep the drawn sentence as the label only when it ties; else computed |
| دعوات معلّقة | status invited | 1 ✓, caption from `inviteExpiresOn` 13 Rajab − 8 Rajab = **5 days** ✓ | 1 · 5 أيام |
| موقوفين | status paused | 1 ✓ | 1 |

Invite link «ينتهي بعد 7 أيام»: Turki invited 2 Rajab + 7 = 9 Rajab, not 13 (§14.5). After a demo invite: 11 admins, pending 2 («تنتهي بعد 7 أيام» for Sultan, 15 Rajab), AD-11 `status: 'invited'`, `invitedBy` = acting admin.

Change role flow (sample): Sara support → finance: `role 'finance'`, `title` = role label («المالية»), `sessions: []` (signed out), `online: false`; side effect: `adminForRole('support')` now returns **Nawal** (AD-03) — the role switcher's «الدعم» view changes person (OK, report). Sara's open tickets keep their owner unless paused (brief says role change = signed out only).
Pause flow (sample): Sara → `status 'paused'`, `pausedAt` DEMO_NOW, `pausedBy`, `pauseReason`, `sessions []`, `online false`; tickets `ownerId === 'AD-07' && status !== 'resolved'` → owner **AD-03 Nawal** (team lead, `teamLead: true`), each with a ticket trail event («رجعت لقائدة الفريق لأن حساب سارة انوقف»). Seed today: Sara owns NB-T-2304 (+ any others with ownerId AD-07). Stats: paused 2, online 3.

### 12.2 Roles matrix
Figma = code `ADMIN_ROLE_CELLS` (96 cells ✓). Save matrix sample: Marketing · Reports «—» → «عرض» → Lama Al-Qahtani (the only marketing admin) gets Reports in her sidebar. The matrix must become **store data** (`data.roleMatrix`, seeded from `ADMIN_ROLE_CELLS`) so that saving "applies now" (§17.2).

### 12.3 Audit log (`audit`) — drawn vs seeded vs produced
Seed today: **14 entries** — AU-20884 (Noof emergency rule, Wave 8 decision) + 13 older ones AU-20790…AU-20860 (incl. AU-20812 Wave 8).

| Drawn row | Source | Today |
|---|---|---|
| AU-20931 Riyadh 25 → 22 | Shipping zone flow (DRAWN_FEE_CHANGE, today 9:12 am) | made by flow ✓ — but its `kind` is `'rule'` → shows «قاعدة», drawn **«رسوم»** (§14.7) |
| AU-20917 Taiba 10% → 9% | Provider commission flow (DRAWN_CHANGE, 7 Rajab 2:14 pm) + alert AL-113 | flow ✓ |
| AU-20905 Wasl 50,000 → 75,000 | Charity settings flow (6 Rajab 11:30 am) | flow ✓ (kind `limit` when the single change is the case limit ✓) |
| AU-20896 Matrix reminder WhatsApp + SMS | Notification matrix flow (MATRIX_DRAWN_CHANGE, Lama, 5 Rajab 3:05 pm) | flow ✓ |
| AU-20884 Noof emergency rule | **seeded** (Wave 8 decision 1) | seeded ✓ |
| AU-20871 Invite Turki as Supply admin | brief: the "Supply admin invite" flow | **no flow can make it**: Turki is seeded already invited (2 Rajab 1:45 pm) → seed AU-20871 as an older entry (§17.4) |

**The «214» maths.** `aggregates.audit.olderTotal = 208` = every entry older than the drawn ones (13 of them stored as rows). Proposed rule: **total = olderTotal + count(entries with id ≥ AU-20871)**. With AU-20871 + AU-20884 seeded: **210** on first load; after the 4 drawn flows (Riyadh fee, Taiba, Wasl, matrix) = **214** ✓ = Figma. Every further flow (exports included, ids AU-20932+) adds 1.
**The «6 من 214» count** = rows matching the filters. Default «آخر 30 يوم» = at ≥ 8 Jumada II 1448 (17 Nov 2026): seeded AU-20860, 20855, 20852, 20846, 20840, 20833, 20822 (12 J2) are inside → after the 4 flows the list shows **13** rows («13 تغيير من 214»); Figma's 6 = only the drawn ones. Computed wins (§14.8).

Entries produced by earlier waves (all must list, filter and open on the entry page):

| Area (matrix) | Section | Action keys | Kind → badge |
|---|---|---|---|
| commissions | providers | `commission.change` | commission |
| providers | providers | `provider.suspend`, `provider.reactivate` (+ seeded `provider.contract`) | status |
| commissions | charities | `charity.settings` | limit / rule |
| providers | charities | `charity.approve`, `charity.reject`, `charity.suspend`, `charity.reactivate` | status |
| users | users | `user.block`, `user.unblock`, `user.points.add`, `user.points.deduct` | status / rule |
| bookings | bookings | `bookings.export` | export |
| refunds | finance | `refund.approve`, `refund.decline`, `refund.chargedTo` (+ seeded `refund.ceiling`) | status / change / limit |
| settlements | finance | `settlement.bankFile`, `settlement.transfer`, `settlement.export.*`, `offNabdi.charge`, `finance.export` | export / status / charge |
| commissions | finance | `points.rules`, `commission.rules` (+ seeded `points.validity`) | rule |
| supply | supply | `supplier.approve`, `.return`, `.reject`, `.suspend`, `.unsuspend`, `supplier.invite`, `supply.blockBuying`, `supply.unblockBuying`, `supply.dispute`, `supply.commission`, `supply.catalogue` ×2, `supply.noof`, `supply.export` | status / rule / change / create / settings / export |
| growth | banners | `banner.export` | export |
| growth | notifications | `notifications.matrix`, `template.edit`, `messages.export` | rule / template / export |
| growth | **— (missing)** | `campaign.schedule`, `campaign.cancel` (notifications-campaigns.js: **no `section`, no `kind`**) | — (§14.9) |
| shipping | shipping | `zone.fee`, `zone.add`, `shipping.settings`, `shipments.export` | rule (→ fee), export |
| shipping | noof | `noof.rules`, `conversations.export` | rule / export |
| team | team / settings | seeded `admin.pause`, `admin.role`, `invoice.prefix` | team / rule |

Kinds in use: `commission · status · limit · rule · export · template · charge · change · create · settings · team` (+ `fee` from AU-20822) → type badge map in §15.
Target types in use: `provider · charity · user · refund · settlement · file · rule · rules · matrix · template · campaign · zone · settings · supplier · supplierInvite · facility · dispute · catalogue · admin · setting` → entry page action map in §15.

Wave 9 flows add: `team` / `admin.invite` · `admin.role` · `admin.pause` · `admin.resume` · `admin.cancelInvite` · `admin.signOut` (§17.6) · `roles.matrix` · `city.add` · `city.toggle` · `invoice.settings` · `integration.key` · `audit.export` · `report.export` (area `reports`).

### 12.4 VAT & invoices (new slice `invoiceSettings`)
`{ legalName: tx('نبضي للخدمات الصحية','Nabdi Health Services'), cr: '1010000000', vatNumber: '300000000000003', vatRate: 0.15, invoiceCycle: 'weekly', prefix: 'NB-INV-', pendingPrefix: null, sendToProvider: true, eInvoicing: { phase: 2, connected: true, lastSentAt: today 9:00 am } }`.
Sample change: prefix `NB-INV-` → `NB-INV-1448-` from **1 Shaaban 1448 = 9 Jan 2027** (stored `pendingPrefix { value, from }`; the page shows the pending value with a caption, applied by the demo clock on that date). Seeded AU-20808 («بادئة الفواتير صارت NB-INV-1448», Reem, applies 1 J2) contradicts both the page's «آخر تغيير» and this sample → rewrite AU-20808 as «فاتورة العمولة صارت أسبوعية» / "Commission invoice now weekly", by **Hind Al-Salem**, section `vat`, kind `rule`, applies 1 Jumada II 1448, before «كل شهر» after «كل أسبوع مع التسوية» (§17.5).

### 12.5 Cities & specialties (new slice `cities`; specialties = domain constant)
14 live + Hail off. Drawn 6 + proposed 8 others (all fictional counts, adding to 186):

| Key | AR / EN | Region | Providers | Live |
|---|---|---|---|---|
| riyadh | الرياض / Riyadh | الرياض | 64 (same-day) | ✓ |
| jeddah | جدة | مكة المكرمة | 38 | ✓ |
| dammam | الدمام | الشرقية | 18 | ✓ |
| makkah | مكة المكرمة / Makkah | مكة المكرمة | 12 | ✓ |
| madinah | المدينة المنورة / Madinah | المدينة المنورة | 11 | ✓ |
| khobar | الخبر / Khobar | الشرقية | 9 | ✓ |
| abha | أبها / Abha | عسير | 7 | ✓ (SH-90366 ships to Abha) |
| khamis | خميس مشيط / Khamis Mushait | عسير | 5 | ✓ |
| buraydah | بريدة / Buraydah | القصيم | 6 | ✓ (Wave 8 New zone) |
| unaizah | عنيزة / Unaizah | القصيم | 3 | ✓ |
| arrass | الرس / Ar Rass | القصيم | 2 | ✓ |
| tabuk | تبوك / Tabuk | تبوك | 4 | ✓ |
| jazan | جازان / Jazan | جازان | 4 | ✓ |
| najran | نجران / Najran | نجران | 3 | ✓ |
| hail | حائل / Hail | حائل | 0 · 2 join requests | **off** |

64+38+18+12+11+9 = 152; + 34 = **186** ✓ (= Providers activated, Reports, Dashboard «في 14 مدينة»). Provider counts are platform totals (aggregates), not provider rows. Add city sample: **الطائف / Taif**, region «منطقة مكة المكرمة», `live false` → cities 16, live stays 14. The Wave 8 shipping `OPEN_CITY` list includes **Hail** (off here) → New zone must read the live cities not in a zone (§14.12).
Specialties: the 33 from `provider-portal-web/src/lib/domain/specialties.js` (copy, don't import), drawn labels win for the 6 drawn rows («الأسنان», «الأطفال», "Paediatrics", "Obstetrics & gynaecology"); counts aggregate (42 · 36 · 29 · 24 · 21 · 18, others fictional).

### 12.6 Integrations (`integrations`)
| Key | Field | Seed | Figma | Change |
|---|---|---|---|---|
| all | `name` | «MyFatoorah · الدفع», «Tamara · الدفع لاحقًا», «Wafeq · المحاسبة», «WhatsApp Business», «Unifonic · SMS» | «MyFatoorah · الدفع», **«تمارا · قسّمها»** / "Tamara · Pay later", **«وافق · المحاسبة»**, **«واتساب للأعمال»**, **«Unifonic · الرسائل النصية»** | use Figma names (AR + EN) |
| tamara | `lastEventAt` | nowPlus(−26) | «قبل 40 دقيقة» | nowPlus(**−40**) |
| tamara | `keyExpiresOn` | 20 Rajab ✓ (12 days) | ✓ | renew → `keyExpiresOn` 20 Rajab **1449**, status `connected`, `keyLast4 '3f9a'`, AL-114 resolved |
| myfatoorah | add `methods`, `merchant 'NB-MF-2291'` | — | drawn | add |
| wafeq | `lastEventAt` 4 Rajab 10:30, add `lastEntry 'JV-1448-0927'` | ✓ | drawn | add |
| oto | 27 carriers, auto waybill | from `shippingSettings` ✓ | ✓ | read Wave 8 slice |
| whatsapp | add `number` (= Noof number) | — | «18 قالب · 2 تحت المراجعة» | **approved = 15 (aggregate) + seeded approved (3) = 18; in review = 1 (aggregate) + seeded pending (1) = 2** — moves with Wave 7's re-review flow |
| unifonic | `sender 'Nabdi'`, balance 48,200 ✓ | | ✓ | add sender |
Keys masked (`••••••••••••` + last 4).

### 12.7 My alerts (`alerts`)
Seed AL-118 · 117 · 116 · 115 · 114 · 112 = the drawn rows ✓; AL-113 («هند السالم غيّرت عمولة مستشفى طيبة», 7 Rajab 2:14 pm) is made by the Taiba flow ✓.

| Id | Group | Read | Needs action | Action → |
|---|---|---|---|---|
| AL-118 | اليوم 9:30 ص | no («جديد») | yes | `/shipping?tab=late` |
| AL-117 | اليوم 9:20 ص | no | yes | `/noof?tab=handed-over` |
| AL-116 | اليوم 8:55 ص | no | yes | `/providers/requests/PR-0142` |
| AL-115 | اليوم 8:00 ص | yes | yes | `/finance/settlements/ST-1448-28` (run page) — or `/finance?tab=weekly` |
| AL-114 | أمس 6:00 م | no | yes | `/settings/integrations` (+ open Renew key, `?renew=tamara`) |
| AL-113 (flow) | أمس 2:14 م | **flow sets unread** (drawn without «جديد») | no | `/settings/audit/AU-20917` |
| AL-112 | أمس 11:00 ص | yes | yes | resend invite AD-09 (in place) |

Grouping: Hijri calendar day of `at` (Riyadh) vs DEMO_TODAY: «اليوم» · «أمس» · older → «أقدم» / "Earlier" (gap). Sort newest first. Unread tab = `!read` (seed 4, +1 after the Taiba flow). Needs-action tab = `needsAction && !resolved` (seed 6). «علّم الكل مقروء» → marks every unread as read; toast count = how many changed (seed **4**, drawn «7» = all rows, §14.11). Text with counts («3 شحنات متأخرة…», «12 محادثة…», «ناقصه مستندين») stays as stored (an alert is a past message), but **needs-action clears from the store** when its condition is gone (§17.7). Last 7 days 46 / 11 / 9 = `aggregates.alerts.last7Days` ✓.

### 12.8 Reports (`aggregates.reports`)
- **1448 ✓** — all stats, type, months, quality, city, top 5 match Figma.
- **1447 ✗** — the Wave 1 placeholder body values are fictional and differ from the drawn ones: replace `ordersByType` (79,800 · 29,600 · 14,200 · 18,700), `valueByMonth` (320,000,000 · 350… · 570,000,000 halalas per §5.2), `quality` (4.6 · 51,400 · 0.91 · 0.015 · 0.74 · 0.94), `byCity` (59,100 · 32,800 · 16,400 · 12,300 · 9,700 · 12,000), `topProviders` (11,420 / 410,530,000 · 8,260 / 331,870,000 · 9,940 / 139,780,000 · 3,050 / 124,060,000 · 2,610 / 96,840,000).
- Tie checks (unit-test): 1448 type sum 52,310 + 21,350 + 11,640 + 11,180 = **96,480** ✓; months 5.1 + 5.6 + 6.0 + 6.4 + 6.9 + 7.0 + 1.6 = **38.6 M** ≈ 38,640,200 ✓; city sum **96,480** ✓, Riyadh 38,900 / 96,480 = 40.3% → «40%» ✓. 1447 type sum 79,800 + 29,600 + 14,200 + 18,700 = **142,300** ✓; months sum **51.9 M** ≈ 51,920,400 ✓; city sum **142,300** ✓, Riyadh 59,100 / 142,300 = 41.5% → «42%» ✓; highest month Dhu al-Hijjah 5.7 ✓. Revenue / value: 1448 9.09%, 1447 9.09% (consistent).
- Periods: 1 Muharram 1448 = 16 Jun 2026, 8 Rajab 1448 = 17 Dec 2026, 1 Muharram 1447 = 26 Jun 2025, 29 Dhu al-Hijjah 1447 = 15 Jun 2026, 1 Muharram 1446 = 7 Jul 2024, 30 Safar 1446 = 3 Sep 2024 (Umm al-Qura, compute with `Intl`, test).
- **What computes from the store:** nothing on the page (all platform totals); only the period line, the empty rule (`to < 1 Ramadan 1446` = 1 Mar 2025 → Empty), the export audit entry and the toast's report name / year. «المزودون النشطون 186 في 14 مدينة» should read the same aggregate as Settings › Cities (one source).
- **Custom period with data** (not drawn): add monthly aggregates for Ramadan 1446 → Dhu al-Hijjah 1446 (4 months, fictional, from 0 growing) so any custom range sums whole months; partial months pro-rated by days; type / city split = the period's months' mix; quality and top providers = the year of the end date (caption «حسب سنة 1448» gap) (§17.9).
- Export audit: area `reports`, section `reports`, kind `export`, action `report.export`, change «صدّر تقرير الإيرادات والعمولات (1 محرم – 8 رجب 1448) · PDF» / "Exported the revenue and commission report (1 Muharram – 8 Rajab 1448) · PDF", target `{ type: 'file', id: <file name> }`. The in-card PDF / Excel buttons (Download toast) export the same report for the current tab period → audit too (brief: every export logged).

### 12.9 New slices / counters
`roleMatrix`, `cities`, `invoiceSettings`, `alertPrefs` (per admin: bell / dailyEmail / urgentSms, all on), `supportRequests` (NB-S-, first **NB-S-0412** = drawn), `helpFeedback` (optional). SCHEMA 9 → **10**.

---

## 13. Code: what exists, what each block maps to, what is missing

| Block | Existing | Missing / to add |
|---|---|---|
| Routes | `/settings` → team, `/settings/[section]` (6 keys) `SectionPage`, `/settings/audit/[id]` + `/settings/team/[id]` `DetailPage` (static ids `audit`, `admins`), `/alerts`, `/help`, `/reports` `ModulePage`; DETAILS `audit` (section audit), `admin` (section team, named); `record-href` ✓ | DETAILS `audit.parent '/settings/audit'`, `admin.parent '/settings/team'`; flow-made ids (AU-20932+, AD-11) via the 404 fallback ✓ |
| Page top (`routes.js`) | settings actions per section; alerts secondary; help primary; reports primary | team icon **`user-add`** (not `add`); roles action key **`roles.matrix`** (not `admin.role`); audit export Outline ✓; **help = Outline** (secondary) `headphone` (not primary); reports Primary `export` ✓ (768 icon-only); integrations none ✓; admin page + audit entry actions (detail pages) |
| Section nav | `portal/section-nav.jsx` (Supply) + 768 Select | — |
| Roles matrix | `portal/compositions/records/roles-matrix.jsx` (`RolesMatrix`, editable cells via Dropdown Menu, locked super column, legend) | wire to `data.roleMatrix`, dirty state, Save → confirm sentence from the diff |
| Roles domain | `roles.js` constant matrix, `accessLevel`, `MODULE_AREAS`, `ACTIONS`, `can`, `canOpen`; `session.js` `useAccess` | matrix from the store (§17.2); `settings` module opens for **team OR audit** (finance manager: Audit log only); every admin opens own `/settings/team/<me>`; new actions §17.3 |
| Audit | `audit.js` `addAudit`, `nextId`, `FIRST_FLOW_ID 20932`, `DEMO_DEVICE` | `src/lib/domain/audit-log.js` (read model): `auditTotal(state)`, `filterAudit({ q, section, period })`, `auditTypeBadge(kind)`, `auditSectionLabel`, `auditTargetAction(entry)`, `auditTimeline(entry)` fallback, `applyAuditExport` |
| Team | admins seed; `session.js adminForRole/currentUser`; user menu «ملفي الشخصي» → `/settings/team/<id>` ✓ | `src/lib/domain/team.js`: `teamStats`, `canPermissions(role, matrix)` (Full + limited only), `applyInvite`, `applyResendInvite`, `applyCancelInvite`, `applyRoleChange`, `applyPause` (tickets → team lead), `applyResume`, `applySignOutEverywhere`, `applyPasswordLink` (no audit), `applyRoleMatrix` + `matrixDiff` sentence |
| Platform settings | `integrations` seed; shipping `OPEN_CITY` | `src/lib/domain/platform-settings.js`: cities (`applyAddCity`, `applyToggleCity`), specialties constant (33), `invoiceSettings` (`invoiceDiff`, `applyInvoiceSettings`, scheduled prefix), integrations (`applyTestConnection`, `applyRenewKey`, masked key) |
| Alerts | `alerts` seed, `hasUnread` (bell) | `src/lib/domain/alerts.js`: `alertGroups(state)` (اليوم / أمس / أقدم), `alertHref(alert)`, `isResolved(state, alert)`, `applyMarkRead(id)`, `applyMarkAllRead`, `applyAlertPrefs` |
| Help | — | `src/lib/domain/help.js` (topics, articles AR + EN, search), `applyContactSupport` (NB-S-) |
| Reports | `aggregates.reports` (1447 body wrong), `growth/charts.jsx` + `records/charts.jsx` (vbars, hbars, donut), Wave 5/6/7 export helpers (`lib/csv`, `lib/pdf`) | `src/lib/domain/reports.js`: `reportPeriod(tab, from, to)`, `reportFor(period)` (aggregates + monthly sums), `isBeforeLaunch`, `applyReportExport` |
| Messages | `pages.settings` (section labels), shell / data | new namespaces **`settings`** (parts `team`, `roles`, `audit`, `platform`), **`alerts`**, **`help`**, **`reports`** — add to `NAMESPACES` / `PARTS` in `src/i18n/request.js` |
| Store | SCHEMA 9 | **SCHEMA 10**; slices §12.9; seed changes §12 |

---

## 14. Conflicts (Figma vs brief, store, earlier waves)

1. **Roles matrix vs how code uses it** (cells themselves match 96/96):
   - `MODULE_AREAS.shipping` opens Shipping for the **finance manager** (zone fees, Wave 8) though the matrix gives «الشحن ونوف» «—». Keep (earlier decision) but the Roles page then tells a lie; either show the finance manager cell as «الرسوم» / "Fees" (limited) or keep hidden-from-matrix exception (§17.2).
   - **Audit log: finance manager = «عرض»** but `settings` opens only via `team` (super + auditor) → the finance manager can't reach the Audit log today. Settings must open for team OR audit, showing only the Audit section to the finance manager.
   - Matrix is a constant: «يطبّق الحين» can't work until it lives in the store.
   - `ACTIONS` and the matrix are two sources: after a matrix edit (e.g. Operations · Refunds «—» → «كامل»), `refund.request` still excludes operations. Proposal §17.2.
   - «ملفي الشخصي» must open `/settings/team/<me>` for every role (brief §5d) while Settings is hidden for most roles.
2. **Brief: audit entries "appear when the demo runs its flow"** vs AU-20871 (Turki invite): Turki is seeded as already invited, so the invite flow can't produce AU-20871 → seed it (like AU-20884).
3. **Admin ids.** Figma 768 prints AD-04 Fahad, AD-11 Turki, AD-02 Badr (1440 layer names likewise; Sara AD-07 on both). Seed (Wave 1) uses AD-02 Fahad, AD-09 Turki, AD-10 Badr. Keep the seed (Wave 1 decision; AD-04/05/06 are used across waves: Majed, Hind, Lama).
4. **«في 6 أدوار»** — the 10 admins hold 8 different roles (7 among active ones). Computed: «في 8 أدوار».
5. **Invite expiry.** Dialog: link expires after 7 days; Turki invited 2 Rajab → 9 Rajab, but stats / 768 say «تنتهي بعد 5 أيام» (13 Rajab, seed). Keep 13 Rajab with a seeded resend on 6 Rajab (`resentAt`), so both are true.
6. **VAT page vs Save invoices.** The page shows prefix «NB-INV-1448-» and no date field; the confirm says it becomes NB-INV-1448- instead of NB-INV- from 1 Shaaban. Read: the frame shows the form after typing. Code: stored prefix `NB-INV-`, the Input is editable; the start date is fixed to the next Hijri month start? → gap: add a Hijri Date Field «يطبّق من» under the prefix (6b pattern) or fix «أول الشهر الهجري الجاي» (§17.5). Seed AU-20808 contradicts «آخر تغيير» (§12.4).
7. **AU-20931 type.** Drawn «رسوم» (Info) but Wave 8 `applyZoneFees` writes `kind: 'rule'` → change to `'fee'` (AU-20822 already `fee`).
8. **«6 تغييرات من 214»** with only the drawn rows: seeded entries inside the last 30 days also show → 13 rows after the 4 flows; total 214 ties (§12.3).
9. **Campaign audit entries** (`campaign.schedule`, `campaign.cancel`) have no `section` / `kind` → they can't be filtered or badged; add `section: 'notifications'`, `kind: 'status'` (Wave 7 file, lead edit).
10. **Resend invite → «انرسلت الدعوة · سلطان الدوسري · الدعم»** (Alerts reuses the Invite toast). Code: the toast names the real invitee «تركي العتيبي · إدارة التوريد».
11. **«كلها مقروءة · 7 تنبيهات»** but only 4 are unread (5 after the Taiba flow). Computed count. Brief: "mark all read → Empty", Figma: Mark-all → toast; the drawn Empty is the **Needs action** tab. Mark all read empties **Unread** (gap Empty copy, §15); Needs action empties only when items are resolved.
12. **Cities vs Wave 8.** Hail is off for patients here; Wave 8 New zone offers Hail as an open city. Settings › Cities is the source: New zone lists live cities not in a zone.
13. **Hind edits invoices** («آخر تغيير · هند السالم») though Team & settings is «—» for the finance manager. Keep as history (seeded), report.
14. **Brief §6f Help** lists guided tours card + «جولة سريعة» — not in the Help frame (Wave 10).
15. **Gregorian in Arabic** («9 يناير 2027», «16 يونيو إلى 17 ديسمبر 2026», «7 يوليو 2024») keeps `formatGregorian` with the Arabic month name (Wave 8 decision 12); EN audit entry uses "9 Jan 2027", EN Reports/dialogs "16 June 2026" (full month) — follow each frame.
16. **Reports EN stat label** "Order value (SAR)" + bare number (1448 1440) vs "Order value" + "SAR …" (1447, 768). Use one: "Order value" + "SAR …" (report).
17. **Sara «What she can do»** omits her View rows (Providers «عرض»). Rule = Full + limited cells only.
18. **Integrations names in Arabic** («تمارا», «وافق», «واتساب للأعمال») vs seed Latin names; brief: text logos. Use Figma.
19. **Change role has no Hijri date and no Select reason** (brief §6b pattern asks for both): keep Figma (applies now, reason = free Textarea). Pause has Select reason + note ✓.
20. **Unifonic EN** "Unifonic · SMS" (AR «الرسائل النصية»): ✓ just language.
21. **Help sheet** opens from all 5 «اقرأ» with one article; Contact support replies only by WhatsApp / Email (an admin, not a patient: never-app-only rule n/a).

---

## 15. Gaps (needed by the flows, not drawn — DS fills + Saudi AR / EN copy)

Settings · team
- **Row ⋯ menu** (Dropdown Menu, banner pattern): «افتح الملف» / "Open profile" · «غيّر الدور» / "Change role" · «أرسل رابط كلمة المرور» / "Send password link" · separator · Destructive «أوقف الحساب» / "Pause account". Paused row: «رجّع الحساب» / "Restore account" (Alert «ترجّع حساب بدر السبيعي؟» — «يقدر يدخل من جديد بنفس دوره، ويحتاج التحقق بخطوتين.» / "Restore Badr Al-Subaie’s account?" — "He can sign in again with the same role, with two-step verification." → toast «رجع الحساب · بدر السبيعي» / "Account restored · Badr Al-Subaie" + audit). Invited row: «أرسلها مرة ثانية» / "Resend invite" · Destructive «ألغِ الدعوة» / "Cancel invite" (toast «انلغت الدعوة · تركي العتيبي» / "Invite cancelled · Turki Al-Otaibi").
- **Self / last super admin**: on my own page «غيّر الدور» and «أوقف الحساب» disabled + tooltip «ما تقدر تغيّر دورك أو توقف حسابك بنفسك» / "You can’t change your own role or pause your own account"; the only super admin can't lose the role: «لازم يبقى مشرف عام واحد على الأقل» / "There must be at least one super admin".
- **Invite validation**: name «اكتب الاسم» / "Enter the name"; email shape + `@nabdi.sa` not enforced; duplicate email «فيه مشرف بهالإيميل» / "An admin already has this email"; mobile Phone Input Group; role hints per role (8): ops «يتابع المزودين والجمعيات والحجوزات والشحن» / "Handles providers, charities, bookings and shipping"; support (drawn); finance «يجهّز التسوية ويوافق على الاسترداد لين 2,000 ر.س» / "Prepares settlements and approves refunds up to SAR 2,000"; finance manager «يعتمد التسوية والعمولات والاسترداد فوق 2,000 ر.س» / "Approves settlements, commissions and refunds above SAR 2,000"; marketing «البانرات والإشعارات والحملات» / "Banners, notifications and campaigns"; supply «قسم نبضي للتوريد كامل» / "The whole Nabdi Supply section"; auditor «يشوف كل شي وما يعدّل» / "Sees everything, changes nothing"; super «كل شي، ومعه الفريق والإعدادات» / "Everything, incl. team and settings".
- **Admin page for other states**: invited (no sessions card; card «الدعوة» with sent / expires + resend), paused (Alert Warning «الحساب موقوف من {date} · {reason}» / "Paused since {date} · {reason}", primary «رجّع الحساب»). Auditor role: «وش يقدر يسوي» list empty → line «يشوف كل الأقسام بس، وما يعدّل شي.» / "Can view every section, and changes nothing." Gender of copy: «انضمت / وش تقدر تسوي / تطلع» from `isShe(adminId)` (providers.js).
- **Sessions**: none → «ما عنده جلسات مفتوحة» / "No open sessions"; button disabled.
- **768** for team (drawn), Sara page / roles / audit / cities / VAT / integrations → one column, matrix scrolls sideways with the area column sticky (composition ✓), dialogs → Bottom Sheets.

Settings · roles
- Cell edit menu: Full / View / — (+ the original limit when the cell had one); the super column locked + tooltip «المشرف العام عنده كل شي» / "The super admin has everything". Dirty cells marked (Badge dot) and «احفظ التغييرات» disabled until dirty; «تراجع» / "Discard" Outline beside it while dirty (gap, report).
- Confirm sentence from the diff, one clause per change: «{role} صار {يشوف|يعدّل} {area}» / «{role} ما عاد يشوف {area}» + «يطبّق الحين على {names}» (names of admins in that role; none → «ما فيه مشرفين في هالدور للحين» / "No admins hold this role yet").
- Effect: role views and sidebars update at once; the signed-in role losing access to the page it's on → Dashboard + existing session toast.

Settings · audit
- **Type badge map** (kind → AR / EN, variant): fee «رسوم» / Fee Info · commission «عمولة» / Commission Warning · limit «حد» / Limit Warning · rule «قاعدة» / Rule Secondary · team «فريق» / Team Info · status «حالة» / Status Secondary · export «تصدير» / Export Secondary · template «قالب» / Template Secondary · charge «مطالبة» / Charge Warning · change «تعديل» / Change Secondary · create «إضافة» / Added Info · settings «إعدادات» / Settings Secondary · key «مفتاح» / Key Warning.
- **Section filter «كل الأقسام»** options (= meta labels): المزودين · الجمعيات · المستخدمين · الحجوزات · المالية · التوريد · البانرات · الإشعارات · الشحن · نوف · الفريق · الصلاحيات · الضريبة · المدن · الربط · التقارير / Providers · Charities · Users · Bookings · Finance · Supply · Banners · Notifications · Shipping · Noof · Team · Roles · VAT · Cities · Integrations · Reports. Period: آخر 7 أيام · آخر 30 يوم · آخر 90 يوم · 1448 · كل السجل / Last 7 days · Last 30 days · Last 90 days · 1448 · All time. Search: AU id, target name, who.
- **Entry page for every entry**: alert line by `appliesTo` («التغيير ينطبق على {appliesTo} من {date}.»; none → no alert); rows without before/after hide; target action by type: provider «افتح ملف المزود» · charity «افتح ملف الجمعية» / "Open charity profile" · user «افتح ملف المستخدم» / "Open user profile" · refund «افتح الاسترداد» / "Open refund" · settlement «افتح التسوية» / "Open settlement" · zone / settings(shipping) «افتح الشحن» / "Open shipping" · rule(noof) «افتح إعدادات نوف» / "Open Noof settings" · matrix / template / campaign «افتح الإشعارات» / "Open notifications" · supplier / facility / dispute / catalogue «افتح في نبضي للتوريد» / "Open in Nabdi Supply" · admin «افتح ملف المشرف» / "Open admin profile" · file (export) none. Uses `entry.href` when present. Roles that can't open the target: button disabled with the module tooltip. Timeline fallback when an entry has none: «{verb} {who}» at `at` + «يبدأ التطبيق» at appliesFrom.
- **Export** (Outline): CSV of the filtered rows (id, time, section, change, by, applies from, type) — no IPs; toast «جهّزنا الملف · audit-1448-07-08.csv» + audit `audit.export`.
- Loading / Error («ما قدرنا نحمّل السجل» / "We couldn’t load the log" + «جرّب مرة ثانية»).

Settings · platform
- **City switch** → Alert «تقفل {city} للمرضى؟» — «تختفي من التطبيق للحجوزات الجديدة بس، والحجوزات اللي قبلها تكمل.» / "Close {city} to patients?" — "It disappears from the app for new bookings only; earlier bookings carry on." · footer «رجوع» · Destructive «اقفلها» / "Close it"; opening: Alert «تفتح {city} للمرضى؟» — «تظهر في التطبيق من الحين.» / "Open {city} to patients?" — "It shows in the app from now." · Primary «افتحها» / "Open it". Toasts «انقفلت {city} للمرضى» / "{city} closed to patients", «انفتحت {city} للمرضى» / "{city} open to patients"; audit `city.toggle`. Riyadh off blocked? (allowed, warns). «و8 مدن ثانية» → Outline Link «اعرض كل المدن» / "Show all cities" expands. Add city: city options = cities of the chosen region not yet added; duplicate blocked.
- **Specialties**: «و27 تخصص ثاني» → «اعرض الكل» expands the 33 (read-only, no edit).
- **VAT**: CR / VAT number / legal name / VAT rate shown **Disabled** with hint «تتغيّر من السجل التجاري والزكاة بس» / "Changed only through the CR and ZATCA records" (report: Figma draws them Filled); editable = prefix, cycle (كل أسبوع مع التسوية · كل شهر / Weekly, with the settlement · Monthly), the 2 switches. Save disabled until dirty; sentence from the diff. Prefix validation «‏NB-INV-» + up to 8 Latin letters/digits/hyphens.
- **Test connection** per card: toast with the card's name; WhatsApp «رد خلال ثانية»; a failing mock? none in demo. **Renew key** validation «اكتب المفتاح الجديد» / "Enter the new key" (min 16 chars), shows last 4; audit `integration.key` (target integration, before «ينتهي 20 رجب 1448» after «ينتهي 20 رجب 1449»), AL-114 resolved. Keys: super only; others see «جدّد المفتاح» and «اختبر الاتصال» disabled with «المشرف العام بس يغيّر المفاتيح» / "Only the super admin can change keys" (test: super only too, report).

My alerts
- **Unread empty**: Empty `notification` «قريت كل التنبيهات» / "You’ve read every alert" — «أي تنبيه جديد يظهر هنا ويوصلك في الجرس.» / "New alerts show here and in the bell." — «شوف كل التنبيهات». **All empty** (never in seed): «ما عندك تنبيهات للحين» / "No alerts yet".
- Clicking an alert action marks it read. Resolved needs-action alerts lose the button? → keep the button, add Badge Success Soft «خلص» / "Done".
- «أقدم» / "Earlier" group card for alerts older than yesterday.
- Alert-delivery switches save at once, toast «انحفظ» / "Saved" (no audit). Bell switch off: «الجرس» can't be off? (allowed; the page still lists them).
- Role views: each admin sees alerts `to` them or with no `to` and a source module they can open (AL-118 shipping is hidden for support; AL-116 for finance…) — modular rule.

Help
- **Search**: filters article titles + topics; no result Empty «ما لقينا مقال بهالكلمة» / "No article matches that" — «جرّب كلمة ثانية أو تواصل مع الدعم.» / "Try another word or contact support." + «تواصل مع الدعم».
- **Topic cards** → topic list (same card layout as «الأكثر قراءة», title «{topic} · {n} مقالات»), articles open the sheet. Article bodies for the other 4 most-read + 41 topic articles: write short Saudi AR + EN (steps + role note), same shape as the drawn one; minimum = the 5 most read, the rest title-only rows with «قريب» / "Coming soon"? (lead: write the 5, list the rest titles only).
- Feedback «إيه / لا» → inline caption «شكرًا، وصلنا رأيك» / "Thanks for the feedback" (no toast drawn; both close in Figma — keep close + toast-less).
- Contact support validation: subject Select (مشكلة في الربط · مشكلة في الصلاحيات · خطأ في رقم أو تسوية · اقتراح · شي ثاني / Integration problem · Permissions problem · Wrong number or settlement · Suggestion · Something else), text required «اكتب المشكلة» / "Describe the problem", at least one reply channel «اختر وين نرد عليك» / "Pick where we reply". NB-S- next id.
- Tours slot (Wave 10): leave room for the guided-tours card on Help (end of the main col).

Reports
- Custom period **with data**: same page as 1448 with the custom period line; Choose period validation «تاريخ النهاية قبل البداية» / "The end date is before the start"; max = today; before 1 Ramadan 1446 → Empty (drawn).
- Export dialog report Select = the 6 ready-made reports; dates default to the tab's period; Excel = CSV-as-Excel; PDF via `lib/pdf`; file names `nabdi-revenue-1448.pdf`; toast sentence built from report + period («لسنة 1448» when the period is a whole year/so-far, else «من {from} إلى {to}») + «، ووصلتك نسخة على إيميلك» only when the checkbox is on. **No patient details** in any file.
- «كل المزودين» → `/providers?tab=active`; top provider rows → provider profile (PR-0009, -0017, -0040, -0024, -0031).
- Roles: report.export for super, finance, finance manager, auditor; others who open Reports after a matrix change see Export disabled «المالية والمدير المالي والمشرف العام والمدقق بس يصدّرون التقارير» / "Only finance, the finance manager, the super admin and auditors export reports".
- Error state («ما قدرنا نحمّل التقرير» + «جرّب مرة ثانية»).

---

## 16. Frames not read

- Read in full (structure, copy, variants, icons, reactions): every AR frame on A 2:5 (incl. the auditor view's tooltip / disabled state) and on B 1002:5 except the 1448 body (re-checked through the 768 + WAVE1_MAP §4.7 and the reactions only).
- EN: copy of every frame (text dumps, reading order); EN reactions = AR (log: 168 copied, 0 misses) — checked on My alerts.
- Not read: shell internals, canvas captions, EN instance variants, chart bar heights / colours (use chart-1 / lighter current month, brief §4), Skeleton details.
- `get_design_context` and screenshots not used.

---

## 17. Lead decisions (accepted 2026-12-20)

**Lead answers (2026-12-20):** 1–10 accepted as proposed below (11–15 follow from them), with these clarifications — all implemented in the Wave 9 plumbing:
- **(1) Matrix = store, one access source.** `data.roleMatrix` (seeded from `ADMIN_ROLE_CELLS`) is read by `accessLevel` / `can` / `canOpen` / `hiddenModulesFor` / the Settings section rules through `ACTION_AREA` (action → area); a matrix save applies now (helpers without a `matrix` read the live store document, `registerMatrixSource` in store.js; hooks subscribe via `useRoleMatrix`). Rule: no area → the ACTIONS list; cell «—» → no; «عرض» → no except the reading rights (`report.export`, `audit.export`, `report.open`) for the roles listed; Full → yes (a granted right applies) except `LISTED_ONLY` (`settlement.approve`, the «اعتماد» holder only); a limited cell → the roles listed. With the seed matrix every role × action equals the 26-flow table (unit-tested). Documented exceptions (`ACCESS_EXCEPTIONS`): the finance manager opens Shipping for zone fees (Wave 1 user decision; the fee actions `zone.edit` / `zone.new` / `shipping.fees` ride on «العمولات والنقاط»); a limited «الشحن ونوف» cell (support «التحويلات») opens Noof only. «ملفي الشخصي» (`/settings/team/<me>`) opens for every role; other admin pages and the Team / Roles / Cities / VAT / Integrations sections need «الفريق والإعدادات», the Audit log (list + entries) needs «سجل التدقيق» (the finance manager reaches Audit log with View; bare `/settings` shows the role's first section). New action keys: `admin.invite` · `admin.resend` · `admin.cancelInvite` · `admin.role` · `admin.pause` · `admin.resume` · `admin.password` · `admin.signOut` · `roles.matrix` · `city.edit` · `invoice.edit` · `integration.test` · `integration.key` (super) · `audit.export` (super, finance manager, auditor) · `alerts.read` · `alerts.prefs` · `help.contact` (everyone, own). `platform.edit` kept (super).
- **(2)** AU-20871 seeded (Turki's invite, Reem, 2 Rajab 1:45 pm); total = 208 + entries with id ≥ AU-20871 → 210 at load, 214 after the 4 drawn flows. Computed wins for the 30-day count (since 17 Nov 2026 = **7** Jumada II, 30 days before today — §12.3's «8 Jumada II» is 18 Nov; the rows are the same: 9 at load, 13 after the flows).
- **(3)** VAT prefix change applies from the next Hijri month start (1 Shaaban 1448 = 9 Jan 2027) as `pendingPrefix`; CR, VAT number and rate read-only. AU-20808 rewritten to the drawn «آخر تغيير» (Hind, applies 1 Jumada II, section `vat`, action `invoice.settings`).
- **(4)** Sign out everywhere and report exports write audit entries; password link, resend and test connection don't.
- **(5)** Needs action computed live (`alerts.js isResolved`); mark-all-read counts what it actually marked (toast «4 تنبيهات» at load, not the drawn 7). Alerts from Settings sources show to roles that open that section.
- **(6)** Pause hands open tickets to the team lead AD-03 (pausing the lead → the acting admin).
- **(7)** Reports custom periods sum the monthly figures (`aggregates.reports.monthly`, 1 Ramadan 1446 → 8 Rajab 1448, exact halalas / counts that sum to each year's stats); the 1447 aggregates = Figma's values; tie checks in `tests/unit/wave9-seed.test.js`.
- **(8)** Shipping › New zone reads Settings › Cities: live cities not in a zone (Hail closed → not offered; Abha and Khamis Mushait now offered).
- **(9)** Computed admin stats win; seeded AD- ids stay (a new invite = AD-11). **(10)** Figma integration names win.
- One-line fixes: AU-20931 kind `fee` (shipping.js), Wave 7 campaign entries get `section 'notifications'`, `kind 'status'`; routes.js Help = Outline (`secondary`, `headphone`), Team `user-add`, Roles `roles.matrix`, Cities `city.edit`, VAT `invoice.edit`, Audit Export `audit.export`; role tooltips `settings.deny.*` in Figma's short style for Settings only (Wave 10 unifies the rest).


Copy and layout: Figma word for word, except computed values (counts, dates, ids, names in toasts, diff sentences) and the fixes below.

1. **Matrix cells = code** (no change to `ADMIN_ROLE_CELLS`). The Roles page renders `data.roleMatrix` (seeded from it).
2. **Matrix in the store, one access source.** `accessLevel(role, area, matrix)`; `MODULE_AREAS` reads the store matrix; each `ACTIONS` key gets an area (`ACTION_AREA`) and an action is allowed when the role is listed **and** the area cell is full / limited (view → disabled with tooltip; none → module hidden). Exceptions kept as code rules: finance manager opens Shipping (zone fees), the auditor exports reports and the audit log. Settings opens for team OR audit (finance manager: Audit log only); every admin opens their own `/settings/team/<me>` (and no other admin page).
3. **New action keys**: `admin.invite` · `admin.role` · `admin.pause` · `admin.resume` · `admin.password` · `admin.signOut` · `roles.matrix` · `city.edit` · `invoice.edit` · `integration.test` · `integration.key` (all super) · `audit.export` (super, financeManager, auditor) · `alerts.*` / `help.contact` (everyone, own) · `report.export` ✓.
4. **AU-20871 seeded** (Turki invite, Reem, 2 Rajab 1:45 pm, applies 2 Rajab, team / `admin.invite`, kind `team`) with Turki's `resentAt` 6 Rajab (expiry 13 Rajab stays «5 أيام»). Audit total = 208 + count(id ≥ AU-20871): 210 → 214 after the 4 drawn flows.
5. **VAT**: stored prefix `NB-INV-`; Save with a changed prefix applies from **the first day of the next Hijri month** (shown in the confirm; sample 1 Shaaban 1448 = 9 Jan 2027) as `pendingPrefix`; legal / CR / VAT number / rate read-only (Disabled + hint). AU-20808 rewritten to the drawn «فاتورة العمولة صارت أسبوعية · هند السالم · 1 جمادى الآخرة 1448».
6. **Audit for Wave 9**: invite, resend (no), cancel invite, role change, pause, resume, **sign out everywhere (yes, security)**, password link (no), matrix, city add / toggle, invoice settings, renew key, test connection (no), audit export, report export (incl. in-card PDF / Excel).
7. **Alerts stay stored messages; needs-action is live.** `isResolved(state, alert)`: shipping → 0 late, noof → 0 open handovers, provider request → stage moved on / docs complete, settlement → transferred, integration → key renewed, invite → accepted or cancelled. Mark-all-read toast = number actually marked; AL-113 created unread (drawn without «جديد» — report). Role views filter alerts by module access.
8. **Pause hands tickets to the team lead** (Nawal AD-03); pausing Nawal hands hers to the super admin acting. Role change only signs the admin out.
9. **Reports**: fix the 1447 aggregates to Figma (§12.8); add monthly aggregates from Ramadan 1446 so custom ranges sum; type / city from the months, quality + top providers from the end date's year; empty before 1 Ramadan 1446.
10. **Cities**: new `cities` slice (§12.5, 14 live + Hail off); Shipping New zone reads it (drops Hail).
11. **Integrations**: Figma names; WhatsApp template counts = aggregate offset + seeded templates; test connection super only.
12. **Admin stats computed**: «في 8 أدوار», «آخر دخول قبل 5 دقائق» (newest other admin).
13. **Zone fee audit kind → `fee`** (Wave 8 file); campaign entries get `section 'notifications'`, `kind 'status'` (Wave 7 file).
14. **Store**: SCHEMA 9 → 10; slices `roleMatrix`, `cities`, `invoiceSettings`, `alertPrefs`, `supportRequests`; seed AU-20871, AU-20808 rewrite, Tamara −40 min, integration fields.
15. **Namespaces**: `settings` (parts `team`, `roles`, `audit`, `platform`), `alerts`, `help`, `reports`.

---

## 18. Suggested split (3 parallel builders after the lead's plumbing)

Lead plumbing first (one commit): §17.14 seed + SCHEMA 10; `roles.js` matrix-from-store + `ACTION_AREA` + new actions + settings/profile access rule (§17.2–3) with tests (every role × module, matrix edit changes the sidebar); `audit-log.js` read model skeleton (`auditTotal`, badge / section maps); `team.js`, `platform-settings.js`, `alerts.js`, `help.js`, `reports.js` skeletons with pure helpers + tests (`teamStats`, `matrixDiff`, `invoiceDiff`, `alertGroups`, `isResolved`, `reportPeriod`, Hijri period edges, 1447/1448 tie checks); namespaces + parts in `i18n/request.js`; `routes.js` fixes (team `user-add`, roles `roles.matrix`, help Outline, 768 icon-only); DETAILS parents; the `settings/[section]/page.jsx` dispatch; Wave 7/8 one-line fixes (§17.13).

| Builder | Owns (folders) | Builds |
|---|---|---|
| **A · Team + roles** | `src/components/modules/settings/{team,roles,admin}/**`, `src/app/[locale]/(app)/settings/team/**`, `messages/*/settings/{team,roles}.json`, `apply*` in `team.js` | Admin team (stats, table, ⋯ menu, 768 cards, auditor view), Invite (+ resend / cancel), admin page (Sara + any admin, own profile, invited / paused states), Change role → Confirm → toast → audit, Pause (tickets → lead) / Restore, password link, sign out everywhere, Roles matrix edit → Save matrix → audit (applies now) |
| **B · Audit + platform** | `src/components/modules/settings/{audit,cities,vat,integrations}/**`, `src/app/[locale]/(app)/settings/audit/**`, `messages/*/settings/{audit,platform}.json`, `audit-log.js`, `platform-settings.js` | Audit log (filters, count, every earlier wave's entries, badges, no results, export → audit), entry page for every entry (target action, timeline fallback), Cities (switch confirm, add city, show all, specialties 33), VAT & invoices (diff → confirm → scheduled prefix → audit, Last change card from the newest `vat` entry), Integrations (6 cards, test, renew key → audit, alert AL-114 resolved) |
| **C · Alerts + Help + Reports** | `src/components/modules/{alerts,help,reports}/**`, `src/app/[locale]/(app)/{alerts,help,reports}/**`, `messages/*/{alerts,help,reports}.json`, `alerts.js`, `help.js`, `reports.js` | My alerts (3 tabs, Today / Yesterday / Earlier, actions → items, mark read / all, empties, prefs, role filtering), Help (search, topics, most read, article sheet + feedback, contact support NB-S-), Reports (Loading → 1448, 1447, custom + Choose period + empty, charts, ready-made PDF / Excel, Export dialog → files + audit, 768) |

Shared exports (lead-owned, read-only for builders): `portal/section-nav.jsx`, `portal/compositions/records/roles-matrix.jsx`, `flow/info-rows.jsx`, `ops/activity-timeline.jsx`, `growth/charts.jsx`, `records/charts.jsx`, `lib/csv`, `lib/pdf`, `audit.js`, `roles.js`, `session.js`.
- The Settings section shell (`settings/[section]/page.jsx`) is the lead's; it imports A's `TeamSection`, `RolesSection` from `src/components/modules/settings/{team,roles}/index.js` and B's `AuditSection`, `CitiesSection`, `VatSection`, `IntegrationsSection` from `…/{audit,cities,vat,integrations}/index.js` (each builder delivers its export first).
- Page-top actions come from `routes.js` (lead) and dispatch to the builders' handlers through the same action slot Waves 7–8 used.
- Cross-builder links: C's alert actions → B's `/settings/integrations?renew=tamara` and `/settings/audit/<id>`, A's invite resend (`applyResendInvite` from `team.js`, A-owned, exported).

---

## 19. Role-tooltip inventory (current patterns, for the Wave 10 unification)

11 access hooks, each with its own message namespace:

| Hook (file) | Namespace | Pattern |
|---|---|---|
| `providers/shared/access.js` | `providers.deny.*` | «{roles} والمشرف العام بس {verb plural}» («التشغيل والمشرف العام بس يدعون مزودين») |
| `users/shared/access.js` | `users.deny.*` | same («الدعم والمشرف العام بس يحظرون…») |
| `charities/shared/access.js` | `charities.deny.*` | same |
| `bookings/shared/access.js` | `bookings.deny.*` | same («الدعم والعمليات والمشرف العام بس يراسلون المرضى»); refund approval uses Figma's «توافق عليه المالية: المبلغ فوق 500 ر.س» (`bookings/refunds/dialogs.jsx`) |
| `finance/shared/access.js` | `finance.deny.*` | roles-list + Figma short «يعتمدها المدير المالي» + auditor «المدقق يشوف بس» |
| `supply/shared/access.js` | `supply.deny.*` | roles-list + auditor + Figma «تأكّد من رخصة المستودع أول» (state, not role) |
| `notifications/shared/access.js` | `notifications.deny.*` | short no-verb «التسويق والمشرف العام بس» + auditor |
| `notifications/campaigns/access.js` | `pages.deny.*` | roles-list |
| `shipping/shared/access.js` | `pages.deny.*` + `shipping.deny.*` | roles-list + auditor + «… بس يطبعون البوليصة» |
| `noof/shared/access.js`, `noof/settings/access.js` | `pages.deny.*` + `noof.settings.deny.auditor` | roles-list + auditor |
| `banners` (`shared/flows.jsx`, list, form) | `pages.deny.*` via `access.reason` | roles-list |

Duplicated strings: `pages.deny.provider.invite` = `providers.deny.invite`, `pages.deny.charity.invite` = `charities.deny.invite`, `pages.deny.user.message` = `users.deny.message`, `pages.deny.settlement.prepare` = `finance.deny.settlement.prepare`. Three styles live side by side: (a) roles list + verb (most), (b) Figma's short verb-first («يعتمدها المدير المالي», «المشرف العام بس يدعو مشرفين» — singular verb, Wave 9), (c) auditor-only «المدقق يشوف بس» (finance, supply, notifications, shipping, noof — not providers / users / charities / bookings, where the auditor gets the roles list). Wave 9 adds (b): «المشرف العام بس يدعو مشرفين» / "Only the super admin can invite admins"; proposal for its siblings until Wave 10: «المشرف العام بس يغيّر الأدوار» · «المشرف العام بس يوقف الحسابات» · «المشرف العام بس يغيّر الصلاحيات» · «المشرف العام بس يغيّر إعدادات المنصة» · «المشرف العام بس يغيّر المفاتيح», all under one new `settings.deny.*`.

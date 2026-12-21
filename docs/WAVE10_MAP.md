# Wave 10 Dashboard, guided tours, final pass — map

Read-only extraction for coding Wave 10 (brief §8 Wave 10: «A 2:2 section 57:10239 (from live data); all 26 tours with
role labels; every cross-page link (5d); `design-sync.json` complete»). Nothing in Figma or in the source was edited.

How it was read (same method as WAVE5–9_MAP):
- File A `00DD9W3Jfe3TQPJLWTzfwU`, page «Auth & dashboard» `2:2`, section «Dashboard» `57:10239`: read-only `use_figma`
  dumps of all 8 frames (layer tree, component set + variant per instance, every visible text, prototype reactions),
  plus the icon of the 768 round actions. EN frames as full text dumps. Breadcrumbs of every AR 768 frame in files A, B
  (`CRBmOBCdC0imlvtisr9uCf`) and C (`afc9UXD5DRL9n7NsIVm1cP`) for todo (d).
- WAVE1_MAP §5 (Dashboard copy) re-checked against the live frames: still true, except the Stat Card trend (§1.3).
- Live numbers computed with the repo's own helpers on `seedState()` (a throw-away vitest probe outside the repo).
- Charity engine read from `D:\INetwork\Nabdi\Charity Portal\charity-portal-web` @ f97c7a8.
- `get_design_context` and screenshots were not needed (the dumps carry layout, variants and copy).
- **Figma wins on screen; computed numbers win over drawn ones** (brief §6a). Differences are listed, both values.
- **Reading order.** AR frames lay children left→right in layer order. Every list below is **reading order** (AR
  right→left, EN left→right).

Sections: 0 Frames · 1 Dashboard · 2 Tours · 3 Final-pass gaps · 4 Builder split + lead plumbing · 5 Questions / lead decisions.

---

## 0. Frames and node ids (verified with get_metadata / use_figma on 2026-12-21)

| Frame | AR | EN | Size AR / EN | Route |
|---|---|---|---|---|
| Dashboard 1440 | `58:10873` | `59:11460` | 1440×1328 / 1440×1300 | `/` |
| Dashboard 768 | `58:11552` | `59:12461` | 768×2344 / 768×2188 | `/` at 768 |
| Auditor view (1440) | `58:12149` | `59:13218` | 1440×1328 / 1440×1300 | `/?as=auditor` |
| Loading (1440) | `58:12695` | `59:14140` | 1440×1240 | first paint after sign-in |

Captions `58:11551` `58:12148` `58:12694` `58:13192`, EN captions `59:14800–14803` (not UI).

Prototype: Loading → AFTER_TIMEOUT **1.5 s** → 1440 (`58:12695 ⇒ 58:10873`, EN `59:14140 ⇒ 59:11460`). The only other
reactions are the Language Switch (AR ⇄ EN twin, all 6 non-loading frames). **No needs-attention, CTA, integration or
audit link is wired in Figma** (prototype links can't cross pages): every target below comes from brief §5d.

Signed-in user: Reem «ريم الحربي · مشرفة عامة · رح» / "Reem Al-Harbi · Super admin · RH"; auditor view: sidebar
«عبدالعزيز الزهراني · مدقق · عز» / "Abdulaziz Al-Zahrani · Auditor · AZ", header avatar «عز» / "AZ" (unlike Settings
48:7359, here the header avatar follows the role too). Sidebar active item: Dashboard. Sidebar counts drawn
4 · 1 · 3 · 1 · 3 · 12 · 3 (= `FIGMA_COUNTS`, live at load).

**Not drawn:** a first-visit tours Alert, the role switcher, any other role's view, an error state, a needs-attention
empty state, 768 loading, 768 auditor view.

---

## 1. Dashboard

### 1.1 Layout 1440 (`58:10873`; Main 1184, Content padding 32, vertical gap 24)

1. **Header** (Portal Header RTL): breadcrumb **one crumb «لوحة التحكم» / "Dashboard"** (no «الرئيسية»), search
   «دوّر على مزود أو مستخدم» + ⌘K, Language Switch «English» (EN frame says **"Arabic"**, shell standard is «العربية»),
   bell, avatar. The Loading frames show **two** crumbs «الرئيسية › لوحة التحكم» / "Home › Dashboard" (inconsistent; keep
   the 1440 single crumb, as the code already does).
2. **Greeting row** (Tabs row 1120×66): Greeting (start) «مساء الخير، ريم» + date line «الخميس 8 رجب 1448 · 17 ديسمبر
   2026»; Page actions (end): Outline «التقارير» · Primary «ادعُ مزود» (reading order AR: Primary rightmost of the
   pair, i.e. «ادعُ مزود» then «التقارير» from the right edge).
3. **Stats**: 4 × Stat Card in one row (each 268 wide): Bookings today `Trend=Up` · Order value in Rajab `Neutral` ·
   Active providers `Neutral` · User satisfaction `Neutral`.
4. **Body row 1** (gap 24): **Card · Needs attention 736** (reading start) · **Card · Integrations 360** (end). Equal
   height 499.
5. **Body row 2**: **Card · Bookings in the last 12 days 736** (start) · **Card · Recent changes 360** (end). Equal
   height 401; Recent changes pins «افتح سجل التدقيق» to the bottom (Spacer), the chart card pins its foot sentence.
6. Sidebar 256 (Portal Sidebar RTL).

Card anatomy (all cards: padding 25, head row h30, gap 8):
- **Needs attention**: head = title «يحتاج انتباهك» + Badge Warning Soft «4» (head end). List of 4 rows h104 with
  Separators. Row (reading order): Icon tile 40 (`hospital` · `message-text` · `magic-star` · `wallet-money`) · text
  stack (title SemiBold / detail / meta muted) · Button **Outline sm** at the end.
- **Integrations**: head «حالة الربط»; 6 rows (h70/66) with Separators: text stack (name / meta) · Badge Soft at the end
  (Success «متصل», Warning «المفتاح ينتهي قريب»). No icons, no logos (rule 12).
- **Recent changes**: head «آخر التغييرات الحساسة»; 3 rows with Separators: Icon tile `shield-tick` · text (change /
  meta); Spacer; full-width **Outline default** «افتح سجل التدقيق».
- **Trend**: titles «الحجوزات آخر 12 يوم» + subtitle; Plot 170 high, 4 grid lines, 12 columns 48 (bar 28, value above,
  current day = chart-2, WAVE0_MAP §1 note 3), axis labels; Spacer; foot sentence.

### 1.2 768 (`58:11552`) and auditor view (`58:12149`)

**768:** Rail (no sidebar), header crumb «لوحة التحكم» only (no search, as the shell). Greeting row keeps the greeting;
actions become **Icon Button Round**: Outline `more` (⋯ = «التقارير» inside) + Default `user-add` (= «ادعُ مزود»).
Stats **2 × 2** (reading: Bookings today · Order value / Active providers · User satisfaction). Then one column, full
width 656: Needs attention → Integrations → Trend → Recent changes. Same copy, same values. Trend plot gap 6 instead
of 10. Code: `GreetingRow` already folds to `CompactPrimary` + `MoreMenu` below 1024 (page-top.jsx:197-208); the compact
icon must be `user-add` (code passes `icon: 'add'`, dashboard-page.jsx:29 → set `compactIcon: 'user-add'`, and use
`user-add` on 1440 too unless Figma's 1440 Primary has no icon — it has a text-only label in the dump).

**Auditor view** — differences from 1440, nothing else changes:
- Greeting «مساء الخير، عبدالعزيز» / "Good evening, Abdulaziz"; header avatar «عز» / "AZ"; sidebar card auditor.
- Primary «ادعُ مزود» **State=Disabled** + floating Tooltip «التشغيل والمشرف العام بس يدعون مزودين» / "Only operations
  and the super admin can invite providers" (code: `pages.deny.provider.invite`, EN capitalises "Operations": §3.3e).
- Settlement row button «شوف التسوية» / "View settlement" (instead of «جهّز التسوية»).
- Same 4 rows, same integrations, same audit card + «افتح سجل التدقيق» enabled. «التقارير» enabled.

### 1.3 Every text (AR / EN, word for word)

| Part | AR | EN |
|---|---|---|
| Crumb | لوحة التحكم | Dashboard |
| Greeting | مساء الخير، ريم (`greeting.evening`; morning «صباح الخير، {name}» exists) | Good evening, Reem |
| Date line | الخميس 8 رجب 1448 · 17 ديسمبر 2026 | Thursday 8 Rajab 1448 · 17 December 2026 |
| Actions | التقارير · ادعُ مزود | Reports · Invite a provider |
| Stat 1 | حجوزات اليوم · 612 · «لين الحين · ‪8%‬ أكثر من الخميس الماضي» (Trend=Up; the % is LRE-embedded in Figma) | Bookings today · 612 · So far · 8% more than last Thursday |
| Stat 2 | قيمة الطلبات في رجب · 1,638,900 ر.س · من 1 إلى 8 رجب | Order value in Rajab · SAR 1,638,900 · 1 to 8 Rajab |
| Stat 3 | المزودون النشطون · 186 · في 14 مدينة | Active providers · 186 · In 14 cities |
| Stat 4 | رضا المستخدمين · 4.7 من 5 · من 38,120 تقييم | User satisfaction · 4.7 of 5 · From 38,120 reviews |
| Needs attention | يحتاج انتباهك · Badge 4 | Needs attention · 4 |
| Row 1 | 4 مزودين ينتظرون الاعتماد / PR-0142 ناقصه مستندين، والباقي جاهزين للعقد. / أقدم طلب من 3 أيام / [راجع الطلبات] | 4 providers are waiting for approval / PR-0142 is missing 2 documents; the rest are ready for a contract. / Oldest request 3 days ago / [Review requests] |
| Row 2 | 3 شكاوى مفتوحة / وحدة منها مصعّدة لقائدة فريق الدعم. / أقرب مهلة باقي 5 ساعات / [افتح الشكاوى] | 3 open complaints / One is escalated to the support team lead. / Nearest deadline in 5 hours / [Open complaints] |
| Row 3 | 12 محادثة نوف محوّلة لواتساب / تنتظر موظف يرد عليها. / أقدمها من 40 دقيقة / [افتح المحوّلة] | 12 Noof chats handed over to WhatsApp / Waiting for a staff member to reply. / Oldest 40 minutes ago / [Open handovers] |
| Row 4 | التسوية الأسبوعية ST-1448-28 / تقفل السبت، والتحويل الأحد لـ 24 مزود. / المبلغ 1,378,462.57 ر.س · فيها استثناءين / [جهّز التسوية] (auditor [شوف التسوية]) | Weekly settlement ST-1448-28 / Closes Saturday; transfer to 24 providers on Sunday. / SAR 1,378,462.57 · 2 exceptions to clear / [Prepare settlement] (auditor [View settlement]) |
| Integrations | حالة الربط | Integrations |
| Int. rows | MyFatoorah · الدفع / آخر دفعة قبل دقيقتين / متصل · Tamara · الدفع لاحقًا / المفتاح ينتهي بعد 12 يوم / المفتاح ينتهي قريب · Wafeq · المحاسبة / آخر قيد الأحد 4 رجب / متصل · OTO · الشحن / آخر مزامنة 9:41 ص / متصل · WhatsApp Business / آخر رسالة قبل دقيقة / متصل · Unifonic · SMS / الرصيد 48,200 رسالة / متصل | MyFatoorah · Payments / Last payment 2 min ago / Connected · Tamara · Pay later / Key expires in 12 days / Key expires soon · Wafeq · Accounting / Last entry Sun 4 Rajab / Connected · OTO · Shipping / Last sync 9:41 am / Connected · WhatsApp Business / Last message 1 min ago / Connected · Unifonic · SMS / Balance 48,200 messages / Connected |
| Trend | الحجوزات آخر 12 يوم / من 26 جمادى الآخرة إلى 8 رجب 1448 · اليوم لين الحين | Bookings in the last 12 days / 26 Jumada II to 8 Rajab 1448 · today so far |
| Bars (26 → 8) | 548 · 571 · 592 · 603 · 566 · 412 · 489 · 584 · 597 · 618 · 629 · 612; axis 26 · 27 · 28 · 29 · «1 رجب» · 2 … 8 | axis … "1 Raj" … |
| Trend foot | الجمعة أهدأ يوم، والذروة الأربعاء 7 رجب بـ 629 حجز. | Friday is the quietest day; the peak was Wednesday 7 Rajab with 629 bookings. |
| Recent changes | آخر التغييرات الحساسة | Recent sensitive changes |
| Change rows | عمولة مستشفى طيبة من ‪10%‬ إلى ‪9%‬ / هند السالم · يطبّق من 1 شعبان 1448 · أمس 2:14 م · رسوم التوصيل في نفس اليوم بالرياض من 25 إلى 22 ر.س / ريم الحربي · يطبّق من 15 رجب 1448 · اليوم 9:12 ص · حد حالات جمعية وصل من 50,000 إلى 75,000 / هند السالم · يطبّق من 1 شعبان 1448 · 6 رجب | Taiba Hospital commission from 10% to 9% / Hind Al-Salem · Applies from 1 Shaaban 1448 · yesterday 2:14 pm · Riyadh same-day fee from SAR 25 to 22 / Reem Al-Harbi · Applies from 15 Rajab 1448 · today 9:12 am · Wasl case limit from 50,000 to 75,000 / Hind Al-Salem · Applies from 1 Shaaban 1448 · 6 Rajab |
| Audit link | افتح سجل التدقيق | Open the audit log |
| Auditor tooltip | التشغيل والمشرف العام بس يدعون مزودين | Only operations and the super admin can invite providers |

Note: WAVE1_MAP §5 says all KPIs `Trend=Neutral`; the live frames have **Bookings today `Trend=Up`** (others Neutral).

### 1.4 DS components

Portal Sidebar / Portal Rail / Portal Header (shell) · `GreetingRow` + `PageActions` (`portal/page-top.jsx`) · Button
Outline default / Default / Outline sm · Icon Button Round (768) · `StatCard` (`nabdi/stat-card.jsx`, `trend` up /
neutral) · Card + head (`FlowCardHead` from `compositions/flow/info-rows.jsx` or the module's CardHeader) · Badge Soft
(Warning / Success) · Separator / `ListRows` + `ListRow` (`portal/list-row.jsx`, icon tile 40) · `IconTile` ·
`TrendBars` (`compositions/growth/charts.jsx:228`, written for this card) · SimpleTooltip via `disabledReason` ·
Skeleton `Type=Card` (`ui/skeleton.jsx`, `SkeletonCard`) · for the new first-visit tours Alert: `ui/alert` (Info) with an
action slot (Outline + Primary).

### 1.5 Numbers: source and Figma-vs-computed

Computed on `seedState()` (DEMO_NOW = Thu 8 Rajab 1448 16:30 +03).

| Number | Figma | Computed at load | Source (repo) | Note |
|---|---|---|---|---|
| Greeting | مساء | evening | `lib/clock.js greetingKey()` | ✓ |
| Date line | الخميس 8 رجب 1448 · 17 ديسمبر 2026 | same | `dateLine(today())` in `placeholder/dashboard-page.jsx:17` | ✓ (move with the page) |
| Bookings today 612 + caption | [P] | 612 | `AGGREGATES.dashboard.kpis[bookingsToday]` | platform total, show as seeded |
| Order value 1,638,900 | [P] | 163890000 halalas | `AGGREGATES.dashboard.kpis[orderValueRajab]` | ✓ |
| Active providers 186 | 186 | 186 | `providers.js providerStats(state).active` (aggregate + store delta) | use the helper, not the aggregate: activating PR-0143 → 187 |
| «في 14 مدينة» | 14 | 14 | `settings-platform.js citySummary(state).live` | turning a city off moves it |
| Satisfaction 4.7 / 38,120 | [P] | same | `AGGREGATES.dashboard.kpis[satisfaction]` | ✓ |
| Needs-attention badge | 4 | 4 (super, auditor) | number of rows shown for the role (§1.7) | 3 for ops / support / finance / FM, 0 for marketing / supply |
| Row 1 count «4 مزودين» | 4 | **4** | `counts.js navCounts(state).providers` (`inProviderReview`) = sidebar badge | ✓; PR-0143 activated → 3 |
| Row 1 detail | «PR-0142 ناقصه مستندين، والباقي جاهزين للعقد» | **2 requests miss documents** (PR-0142: iban + signatory · PR-0145: moh, vat, iban, signatory); PR-0146 all in, 2 to review; only PR-0143 ready | `provider-requests.js docSummary(p).toSend`, `requestPhase(p)` | **Differs.** «والباقي جاهزين للعقد» is false on the live seed. Proposal §5 Q1 |
| Row 1 meta «أقدم طلب من 3 أيام» | 3 days | **2 days** (oldest `requestedOn` = PR-0143, 6 Rajab) | min `requestedOn` of `inProviderReview` rows vs `today()` | **Differs** → «أقدم طلب من يومين» |
| Row 2 count «3 شكاوى مفتوحة» | 3 | **3** = tickets due in < 6 h (NB-T-2304 212 min, NB-T-2301 320, NB-T-2307 340) | `counts.js ticketsCloseToSla(state)` = sidebar Bookings badge | ✓ count; but 23 tickets are open (`bookings.js tabStats('tickets').open`) and NB-T-2309 is **past** due |
| Row 2 detail «وحدة منها مصعّدة» | 1 escalated | **0 of the 3** are escalated; NB-T-2309 (escalated) is 110 min past due and not in the badge set | `tickets.js isOpenTicket`, `slaState`, `minutesLeft` | **Differs** (WAVE1_REVIEW:69 predicted it). §5 Q2 |
| Row 2 meta «أقرب مهلة باقي 5 ساعات» | 5 h | **3 h 32 min** (NB-T-2304) | `tickets.js minutesLeft` / `durationParts` | **Differs** |
| Row 3 count «12 محادثة» | 12 | **12** | `noof.js handoverSummary(state).count` = `navCounts.noof` | ✓ |
| Row 3 detail «تنتظر موظف يرد عليها» | all waiting | 8 waiting · 4 with staff | `handoverSummary().waiting / withStaff` | copy can stay; or «8 منها تنتظر موظف» |
| Row 3 meta «أقدمها من 40 دقيقة» | 40 | **18 min** (NF-88190) | `handoverSummary().oldestWaitMin` | **Differs** |
| Row 4 id | ST-1448-28 | ST-1448-28 (`status open`, `runStatus` open) | `finance.js weeklySettlement(state)` | ✓ |
| «تقفل السبت … الأحد» | Sat / Sun | weekEnd 2026-12-19 (Sat) · transferOn 2026-12-20 (Sun) | `st.weekEnd`, `st.transferOn` | ✓ |
| «لـ 24 مزود» | 24 | **24** paid (26 lines, 1 on hold, 1 carried) | `weekTotals(state, st).paidProviders` | ✓ |
| Amount 1,378,462.57 | 1,378,462.57 | **137846257** halalas | `weekTotals().transfer` | ✓ (moves with refunds / holds) |
| «فيها استثناءين» | 2 | **3** (ibanUnconfirmed PR-0128 blocking · disputedDeduction PR-0146 · carriedOver PR-0143) | `finance-tabs.js exceptionsOf(state, st).length` | **Differs** → «فيها 3 استثناءات» (1 blocking) |
| Integration badges | 5 Success + Tamara Warning | same | `settings-platform.js orderedIntegrations` + `integrationBadge` | ✓; renew Tamara → Success |
| Tamara «بعد 12 يوم» | 12 | 12 | `keyDaysLeft(i)` | ✓ |
| Int. metas | as drawn | match `lastEventAt` (-2 min, 4 Rajab, 9:41, -1 min), `balanceMessages` 48200 | `data.integrations` (seed `platform.js:168-181`) | static copies also in `AGGREGATES.dashboard.integrations` — prefer the store |
| Int. names | «Tamara · الدفع لاحقًا», «Wafeq · المحاسبة», «WhatsApp Business», «Unifonic · SMS» | store names = Settings 47:6480: «تمارا · قسّمها», «وافق · المحاسبة», «واتساب للأعمال», «Unifonic · الرسائل النصية» | `data.integrations[].name` | **Figma vs Figma** conflict. §5 Q4 |
| Trend 12 values | 548 … 612 | same | `AGGREGATES.dashboard.trend.days` (`soFar` on 17 Dec) | ✓; label days with Hijri from `date` |
| Trend foot | Friday quietest · peak Wed 7 Rajab 629 | same if computed: min = Fri 2 Rajab 412, max = Wed 7 Rajab 629 | compute from `trend.days` (aggregate also stores the foot) | compute |
| Recent changes (3 rows) | Taiba 10→9 % (Hind, yesterday 2:14 pm) · Riyadh fee 25→22 (Reem, today 9:12 am) · Wasl limit 50,000→75,000 (Hind, 6 Rajab) | **at load:** AU-20884 «شغّلنا قاعدة الأعراض الطارئة» (rule, Reem, 12 Dec) · AU-20860 «سقف استرداد الدعم من 300 إلى 500 ر.س» (limit, Reem) · AU-20822 «رسوم باقي المناطق لليوم الثاني من 30 إلى 35 ر.س» (fee) | newest `data.audit` by `audit-log.js byNewest`, kinds {fee, commission, limit, rule, key, settings} (excl. team / status / export / template / create) | **Differs by design** (brief §6a: the drawn three are made by the Wave 2/3/8 flows; they appear on top when run, stamped with DEMO_NOW «اليوم 4:30 م»). Meta = `by.name` · «يطبّق من» Hijri(`appliesFrom`) · relative day of `at` |

### 1.6 Links (brief §5d) and current state

| Control | Target | Code today |
|---|---|---|
| «التقارير» | `/reports` (action `report.open`; disabled + `pages.deny.report.open` for ops / support / marketing / supply) | wired, `dashboard-page.jsx:28` |
| «ادعُ مزود» | `/providers?invite=1` (opens `InviteProviderDialog`, `providers-list.jsx:9`); `provider.invite` super + operations, others disabled + tooltip | wired, `dashboard-page.jsx:29` (icon `add` → `user-add`) |
| Row 1 «راجع الطلبات» | `/providers?tab=new` | **not built** |
| Row 2 «افتح الشكاوى» | `/bookings?tab=tickets` | **not built** |
| Row 3 «افتح المحوّلة» | `/noof?tab=handed-over` | **not built** |
| Row 4 «جهّز التسوية» / «شوف التسوية» | §5d: `/finance?tab=weekly`; brief §6a says «جهّز التسوية» opens the ST-1448-28 run (`settlementHref(id)`) | **not built** — §5 Q3 |
| Integration warning (Tamara row) | `/settings/integrations?renew=tamara` (integrations-section.jsx:132 reads `renew`) for `integration.key`; `/settings/integrations` for the auditor; plain text for roles without the Integrations section | **not built** |
| Change rows | `/settings/audit/<AU-id>` (`recordHref('audit', e)`) when the role opens the audit section | **not built** |
| «افتح سجل التدقيق» | `/settings/audit` (super, finance manager, auditor: `settingsSectionsFor(role)` includes `audit`) | **not built** |
| Loading | first paint after sign-in: Skeleton layout of `58:12695` for 1.5 s, then the page (verify-form.jsx:69 `router.replace(safeNext(...))` → `/`); proposal: a one-shot `session.justSignedIn` flag set by `verifySignInCode`, cleared by the Dashboard | **not built** (only the 1.5 s «Verifying» state exists, auth-parts.jsx:17) |

**Current state.** `src/app/[locale]/(app)/page.jsx` renders `DashboardPage` from
`src/components/modules/placeholder/dashboard-page.jsx`: crumb + `GreetingRow` (greeting, date line, both actions) +
`WaveEmpty` («نبنيها في الموجة 10») — the **only** remaining `data-slot="wave-placeholder"` render in the app.
Messages: `pages.dashboard.{title, greeting.{morning,evening}, actions.{reports,invite}}` (pages.json).

### 1.7 Per-role view (roles matrix `data.roleMatrix` via `canOpen` / `can`, seed matrix)

| Role (seed admin) | Rows shown (canOpen) | Badge | Settlement button | Invite | Reports | Integrations card | Recent changes + audit link |
|---|---|---|---|---|---|---|---|
| super (Reem AD-01) | providers · bookings · noof · finance | 4 | «جهّز التسوية» | enabled | enabled | warning row → renew | yes |
| operations (Fahad AD-02) | providers · bookings · noof | 3 | — | enabled | disabled + tooltip | rows, no link | no audit section → §5 Q5 |
| support (Sara AD-07) | providers · bookings · noof | 3 | — | disabled + tooltip | disabled | no link | §5 Q5 |
| finance (Majed AD-04) | providers · bookings · finance | 3 | «جهّز التسوية» | disabled | enabled | no link | §5 Q5 |
| financeManager (Hind AD-05) | providers · bookings · finance | 3 | «جهّز التسوية» | disabled | enabled | no link | yes (audit section) |
| marketing (Lama AD-06) | none | — | — | disabled | disabled | no link | §5 Q5 |
| supply (Turki AD-09) | none (Supply not a row) | — | — | disabled | disabled | no link | §5 Q5 |
| auditor (Abdulaziz AD-08) | all 4 (as drawn) | 4 | «شوف التسوية» | disabled + Figma tooltip | enabled | link → Integrations (view) | yes |

Rule proposed: a row shows when the role opens its module **and** its count > 0; the button reads «جهّز التسوية» when
`can(role, 'settlement.prepare')`, else «شوف التسوية». Marketing and supply see no rows → needs-attention empty state
(new copy, §5 Q5) or a role row (Supply: `navCounts.supply` 3 → «3 أشياء تنتظرك في التوريد» → `/supply`).

### 1.8 Proposed domain module `src/lib/domain/dashboard.js` (builder A, pure + unit-tested)

`dashboardKpis(state)` · `needsAttention(state, role, matrix)` → `[{ key, count, detail, meta, href, action, icon }]`
(uses `navCounts`, `inProviderReview`, `docSummary`, `ticketsCloseToSla`, `handoverSummary`, `weeklySettlement`,
`weekTotals`, `exceptionsOf`, `runStatus`) · `integrationRows(state, role)` · `recentChanges(state, n = 3)` ·
`trendFoot(days)`. Tests: seed values = §1.5 computed column; activating PR-0143 → row 1 = 3; renewing Tamara → no
warning; transferring ST-1448-28 → row 4 moves to ST-1448-29 or hides (decide: hide when `runStatus === 'transferred'`
and the next week has 0 lines).

---

## 2. Tours

### 2.1 Engine to port (Charity `charity-portal-web` @ f97c7a8)

| Charity file | Lines | Copy as | Adapt |
|---|---|---|---|
| `src/components/portal/tours/context.js` | 10 | same path | none |
| `src/components/portal/tours/use-tour-start.js` | 20 | same | none |
| `src/components/portal/tours/logic.js` | 410 | same | `tourProblems` imports `FLOW_BY_KEY, rolesFor` from roles.js (logic.js:21, 391-405): Main has no FLOWS → validate `t.flow` against the new tour-flow table and `ability` / `needs` against `ACTIONS` (roles.js:174) |
| `src/components/portal/tours/tour-host.jsx` | 1040 | same | `RUN_KEY 'nc.tour.run'` → `'na.tour.run'`; `CROSS_USER ['register','sign-in']` → `['sign-in']`; role badges from `ROLE_LABELS` (Main labels, roles.js:5) |
| `src/components/portal/tours/tours-sheet.jsx` | 88 | same | none (DS Sheet + Badge + Separator) |
| `src/lib/domain/tours.js` | 951 | same path, **registry rewritten** | 26 tours (§2.3), `tourAccess(user, tour)` from the tour's flow roles + `can(role, ability, matrix)` / `canOpen` (Main `can(role, action, matrix)` takes a role, not a user); `SUGGESTED` per Main role; `TOUR_MODULES`; tokens (§2.4); keep `tourUserKey`, `tourProgress`, `activeTour`, `tourCard`, `quickTourFor`, `planTour`, `fillTokens` |
| `src/lib/domain/tour-actions.js` | 72 | same | `restoreDemo()` uses `reset()` (Main store.js:89 already keeps `tours` + `rememberedEmail`) and `setAsRole` |
| `messages/{ar,en}/tours.json` (`ui`, `card`, 2 tours) + `tours/{cases,money,admin}.json` | | `messages/*/tours.json` + parts | Main tone: **singular** imperative (Charity uses plural «اضغطوا»): «اضغط «التالي»», no «تم»; module names; parts per builder area |
| `tests/unit/tours.test.js` | | `tests/unit/tours.test.js` | 26 tours, ids 1–26, every role that can run a tour gets ≥ 1 step, AR + EN title/text per step, no «تم», every `data-tour` id exists in `src` (`tab-*` from routes / tabs, `nav-*` from nav-config) |

How it works (summary):
- **Do-it steps.** Each step has `advanceOn`: `click` · `input` · `route` (+`path`) · `open` (+`selector`) · `gone`
  (a dialog's confirm pressed and gone; Cancel/Esc steps back) · `manual` (Next). The ring + dim highlight the first
  **visible** match of `[data-tour="…"]` (or a raw CSS selector); page actions fall back to `page-more` below 1024
  (`MORE_STANDINS`, logic.js:37). The card waits («ننتظرك تسويها…») and moves on by itself.
- **Never stuck.** A step whose target is missing for `waitFor` ms (6 s default) is **explained** (copy `missing` or
  `ui.nothingHere`) and Next carries on; a disabled click target (role-gated) is explained with `ui.blockedNote` or
  skipped when `optional`; a `:token` route with no row → `noRow` → explained at once, and a `seed` tour offers
  «رجّعوا بيانات التجربة» (`restoreDemo`: reset, progress kept, same `?as=` view, restart).
- **Progress per admin.** `state.tours[tourUserKey]` with key `<userId>:<asRole|me>` = `{ pending, step, steps (plan with
  tokens filled), startedAt, runId, done: {key: at}, dismissed: {key: at} }`, written through `write()`
  (start / step / end). The live run is also in `sessionStorage` (survives reloads in the tab); a run found only in the
  store sleeps until the user is on its page (never hijacks the Dashboard). **Main store already has `tours: {}` outside
  `data` and `reset()` keeps it** (store.js:28, 89-92) → `?reset=1` keeps progress with no change.
- **Role labels.** `tourRoles(key)` → badges on the card and in Help («المالية · قراءة»).
- **Entry points (Main, brief §6j):**
  1. Help › guided-tours card: replace the stub `TourCard` (`modules/help/help-page.jsx:249-265`, `data-tour="help-tour"`,
     links to `/help?tour=start`) with the Charity `ToursCard` pattern (charity `help-page.jsx:155-185`: 4 suggested
     `TourRow`s + «كل الجولات (N)» → `ToursSheet`).
  2. Help «جولة سريعة» / "Quick tour": the same card's Primary (current copy `help.tour.{title, body, cta}`) →
     `useTourStart()(quickTourFor(state))`; keep `?tour=start` as a deep link that starts the quick tour once.
  3. Dashboard first-visit Alert (new, not drawn): Info Alert above the stats while the admin has no `done` /
     `dismissed` entry for the dashboard tour: «ابدأ الجولة» → `start('dashboard')` (tour 26, every role), «مو الحين»
     (Outline) → `endTour('dashboard','closed')`. Copy proposal: AR title «أول مرة هنا؟» body «جولة قصيرة توريك وش
     يحتاج انتباهك اليوم ووين تلقى كل شي بدورك ({role}).» · EN "First time here?" / "A short tour of what needs your
     attention today and where everything is for your role ({role})." (new copy → report for the user).
  4. Optional (Provider/Charity have it): «جولة سريعة» in the account menu (`portal/user-menu.jsx:65-75`) — not in §6j;
     skip unless the lead wants parity.
- Mount: `<TourProvider>` in `src/app/[locale]/layout.jsx:32` (the placeholder comment is already there), above both
  route groups.

### 2.2 Existing `data-tour` anchors (grep, 2026-12-21)

| Anchor | File |
|---|---|
| `nav`, `nav-<module>` (13 modules), `identity`, `user-menu` | `portal/portal-sidebar.jsx:54,98,114,144`, `portal/portal-rail.jsx:61,74,87,105`, `portal/portal-header.jsx:50` |
| `user-menu-<key>` (profile · settings · help · view-as · language · logout), `user-menu-view-as` | `portal/user-menu.jsx:107,124` |
| `tab-<value>` (every TabsRow tab) | `portal/page-top.jsx:236` |
| `page-export` / `page-secondary` / `page-after` / `page-primary` / `page-more`; Dashboard `greeting-secondary` / `greeting-primary` / `greeting-more` | `portal/page-top.jsx:191-206, 261` |
| `notifications-bell` (header bell — **links to `/notifications`, see §3.1 #0**) | `nabdi/dashboard-header.jsx:162` |
| FlowAction / RoleBlocked `tour` prop | `compositions/flow/role-gate.jsx:41,80,87` |
| `provider-edit-commission` | `providers/profile/contract-tab.jsx:107` |
| `charity-edit-settings` | `charities/profile/commission-tab.jsx:70` |
| `user-adjust-points` | `users/profile/points-tab.jsx:61` |
| `finance-message-provider` | `finance/shared/exceptions.jsx:30` |
| `run-bank-file`, `run-statements` | `finance/run/run-page.jsx:316,326` |
| `rules-audit-log` | `finance/rules/rules-tab.jsx:324` |
| `sign-in-form`, `sign-in-alert`, `sign-in-forgot`, `sign-in-submit` | `auth/sign-in-form.jsx:113-168` |
| `verify-form`, `verify-code-otp`, `verify-code-resend`, `verify-email-instead`, `verify-submit` | `auth/verify-form.jsx:105-128`, `auth/auth-parts.jsx:102,117` |
| `forgot-email-form`, `forgot-send`, `forgot-code-form`, `forgot-code-otp`, `forgot-not-received`, `forgot-verify`, `forgot-password-form`, `forgot-rules`, `forgot-save` | `auth/forgot-flow.jsx` |
| `help-tour` | `help/help-page.jsx:256` |
| `channel-copy` (doc example only) | `nabdi/copy-field.jsx:17` |

Dialog confirms: AlertDialogs can be targeted without new attributes by the raw selector
`[data-slot=alert-dialog-content] [data-slot=alert-dialog-action]` (`ui/alert-dialog.jsx:87`). ResponsiveDialog primaries
have **no** slot → each used dialog needs `data-tour="dialog-confirm"` on its primary (Charity convention).

### 2.3 The 26 flows (DESIGN_LOG «Flow → roles») → tours

Columns: **key** (tour id = flow #), roles (DESIGN_LOG word for word, mapped to role keys), ability (roles.js action that
gates the "do" steps; view-only roles get the read steps), module group, steps (`advanceOn` · target · file).
**new** = anchor to add (attribute only). Tokens in §2.4. Titles are proposals (AR / EN).

**1 · `sign-in`** — all · module account · «سجّل دخولك بالرمز» / "Sign in with a code". CROSS_USER (runs across sign-out).
1. `click` `user-menu` (header) → 2. `route` `user-menu-logout` → path `/sign-in` (portal/user-menu.jsx:75) →
3. `input` `sign-in-form` → 4. `route` `sign-in-submit` → `/sign-in/verify` → 5. `input` `verify-code-otp` →
6. `route` `verify-submit` → `/` → 7. `manual` **new** `dashboard-stats` («هذي لوحتك»). The forgot-password path
(`sign-in-forgot`, 3 steps on `/forgot-password`) and session expiry (30 min idle,
`portal/session/session-timeout.jsx`) are explained as `manual` text on step 3 / 7, not run.

**2 · `provider-request`** — super, operations · ability `provider.review` (+ `provider.invite`) · providers.
1. `route` `/providers?tab=new` · `manual` `tab-new` → 2. `click` `page-primary` (invite; providers-list.jsx) →
3. `input` **new** `provider-invite-channels` (InviteProviderDialog, providers/shared/dialogs.jsx) → 4. `gone` **new**
`dialog-confirm` (same) → 5. `route` **new** `provider-row` (first row, providers-list.jsx) path `/providers/requests/*`
→ 6. `click` **new** `request-doc` (first unverified DocumentCheckRow, providers/request/request-cards.jsx) →
7. `gone` **new** `doc-verify` (DocumentDialog, request-dialogs.jsx) → 8. `click` **new** `request-reminder`
(ReminderDialog opener) → 9. `gone` `dialog-confirm` (ReminderDialog) → 10. `manual` **new** `request-reject`
(explain reject: reason, re-apply after 30 days). Token `:providerRequest` (PR-0142, else any `docs` phase).

**3 · `provider-contract`** — super, operations (commission above template: finance manager) · `provider.contract` ·
providers. 1. `route` `/providers/requests/:readyRequest` (PR-0143) `manual` **new** `request-stepper` →
2. `click` **new** `request-issue-contract` → 3. `input` **new** `contract-commission` (IssueContractDialog) →
4. `gone` `dialog-confirm` → 5. `click` `page-primary` («اعتمد التوقيع والختم», `actions.approve`) → 6. `gone`
alert-action selector (ConfirmAlert) → 7. `click` `page-primary` («فعّل», `actions.activate`) → 8. `gone` alert-action →
9. `manual` `page-primary` («افتح الملف», `actions.openProfile`). Step on «العمولة فوق القالب» explained for ops.

**4 · `provider-commission`** — finance manager, super · `provider.commission` · providers.
1. `route` `/providers/:taiba?tab=contract` (PR-0009) `manual` `tab-contract` → 2. `click` `provider-edit-commission` ✓ →
3. `input` **new** `commission-new-rate` (SensitiveChange edit step, compositions/flow/sensitive-change.jsx) →
4. `click` **new** `change-continue` → 5. `gone` alert-action (confirm step, sensitive-change.jsx:255) → 6. `manual`
**new** `commission-history` (ChangeHistoryCard). Auditor / others: steps 1 + 6 (read).

**5 · `provider-message-suspend`** — super, operations (message: support too) · `provider.message` / `provider.suspend`.
1. `route` `/providers/:taiba` `click` `page-primary` (message) → 2. `input` **new** `message-channels` (MessageProviderDialog)
→ 3. `gone` `dialog-confirm` → 4. `click` `page-more` → **new** `menu-suspend` (row/page menu item) → 5. `input` **new**
`suspend-reason` (SuspendProviderDialog) → 6. `gone` `dialog-confirm` → 7. `route` `tab-suspended` path
`/providers?tab=suspended` → 8. `click` `menu-reactivate` + `gone` alert-action (so the demo ends with Taiba active).
Support gets 1–3 only (`needs: 'provider.suspend'` on 4–8).

**6 · `charity`** — super, operations (commission: finance manager) · `charity.review` / `charity.commission` /
`charity.suspend` · charities. 1. `route` `/charities?tab=new` `click` `page-primary` (invite) → 2. `gone`
`dialog-confirm` (InviteCharityDialog) → 3. `route` **new** `charity-row` → `/charities/requests/*` (CHR-0031) →
4. `click` **new** `request-doc` (charities/request/request-cards.jsx) → 5. `manual` **new** `charity-request-settings` →
6. `click` `page-primary` approve → 7. `gone` alert-action (ApproveAlert) → 8. `route` `/charities/:wasl?tab=commission`
→ 9. `click` `charity-edit-settings` ✓ → 10. `input` + `gone` (sensitive-change) → 11. `manual` suspend explained.

**7 · `user`** — super, support (operations view) · `user.block` / `user.points` · users.
1. `route` `/users` `input` **new** `users-search` (users-list.jsx FilterBar search) → 2. `route` **new** `user-row` →
`/users/*` (Noura U-20417) → 3. `click` `tab-points` → 4. `click` `user-adjust-points` ✓ → 5. `input` **new**
`points-amount` + `points-reason` (AdjustPointsDialog) → 6. `gone` alert-action (users/shared/dialogs.jsx:432 confirm) →
7. `click` `page-more` → **new** `menu-block` → 8. `input` **new** `block-reason` → 9. `gone` `dialog-confirm` → 10. `click`
**new** `menu-unblock` + `gone` alert-action. Operations: 1–3 read.

**8 · `user-message`** — super, support · `user.message` · users. 1. `route` `/users/:noura` `click` `page-primary` →
2. `input` **new** `send-channels` (MessageUserDialog → SendToUser block, compositions/ops/send-to-user.jsx) → 3. `gone`
`dialog-confirm` → 4. `route` `/users` `click` `page-primary` (message a group) → 5. `input` **new** `group-audience`
(MessageGroupDialog: group, city, send time) → 6. `gone` `dialog-confirm`.

**9 · `booking`** — super, operations, support · `booking.message` · bookings. 1. `route` `/bookings?tab=bookings`
`manual` `tab-bookings` → 2. `input` **new** `bookings-search` (bookings-list.jsx) → 3. `route` **new** `booking-row` →
`/bookings/*` (BK-48172) → 4. `click` `page-primary` (message patient, bookings/detail/parts.jsx) → 5. `input`
`send-channels` (MessagePatientDialog) → 6. `gone` `dialog-confirm` → 7. `manual` `tab-pharmacy` / `tab-home-visits` (read).

**10 · `ticket`** — super, support, operations · `ticket.handle` · bookings. 1. `route` `/bookings?tab=tickets` →
2. `route` **new** `ticket-row` → `/bookings/tickets/*` (NB-T-2304) → 3. `input` **new** `ticket-composer`
(ThreadCard composer, bookings/tickets/parts.jsx:234) → 4. `click` **new** `ticket-send` → 5. `click` `page-export`
(«حوّل», `actions.reassign`) → 6. `gone` `dialog-confirm` (ReassignDialog) → 7. `click` `page-secondary` («صعّد») →
8. `gone` `dialog-confirm` (EscalateDialog) → 9. `click` `page-primary` («حلّها») → 10. `input` `send-channels` +
`gone` `dialog-confirm` (ResolveDialog, never app-only).

**11 · `refund`** — support ≤500, finance ≤2,000, finance manager above (support sees approve disabled + tooltip) ·
`refund.request` · bookings. 1. `route` `/bookings/:booking` (a booking with a charge) `click` **new**
`booking-request-refund` → 2. `input` **new** `refund-amount` (RequestRefundDialog, bookings/refunds/dialogs.jsx) →
3. `gone` `dialog-confirm` → 4. `route` `/bookings/refunds/:refund` (RF-0912) `manual` **new** `refund-ladder`
(RefundLadderCard) → 5. `click` `page-primary` (approve; refund-page.jsx) — disabled for support → explained →
6. `gone` alert-action (ApproveRefundDialog, dialogs.jsx:264) · alt `page-export` decline.

**12 · `settlement-prepare`** — finance, finance manager · `settlement.prepare` · money. 1. `route`
`/finance?tab=weekly` `manual` **new** `weekly-exceptions` (finance/tabs/weekly.jsx) → 2. `click`
`finance-message-provider` ✓ + `gone` `dialog-confirm` → 3. `route` `page-primary` («جهّز التسوية») →
`/finance/settlements/*` → 4. `click` **new** `run-post-wafeq` + `gone` `dialog-confirm` (PostWafeqDialog) →
5. `click` `run-bank-file` ✓ + `gone` → 6. `click` `run-statements` ✓ + `gone` → 7. `click` **new**
`run-send-approval` → 8. `manual` (Wafeq failure → «جرّب مرة ثانية» explained). Token `:openSettlement`.

**13 · `settlement-approve`** — finance manager (finance: view) · `settlement.approve` · money. 1. `route`
`/finance/settlements/:openSettlement` → 2. `click` **new** `run-approve` (disabled for finance → explained) →
3. `gone` `dialog-confirm` (ApproveTransferDialog) → 4. `manual` **new** `run-transferred`. Needs the run at step 5:
`when: 'runAtApprove'` else explained (or run 12 first).

**14 · `rules`** — finance manager, super (reports: finance) · `rules.edit` / `offNabdi.decide` · money. 1. `route`
`/finance?tab=rules` → 2. `click` **new** `rules-edit-points` / `rules-edit-commissions` (RuleChangeFlow,
edit-dialogs.jsx) → 3. `input` + `click` continue → 4. `gone` alert-action (edit-dialogs.jsx:304) → 5. `click`
`rules-audit-log` ✓ `manual` → 6. `click` **new** `offnabdi-row` (ReviewReportDialog) → 7. `gone` `dialog-confirm`.
Finance: 6–7 only (`needs: 'offNabdi.decide'`).

**15 · `banner`** — marketing, super · `banner.edit` / `banner.publish` / `banner.reorder` · growth. 1. `route`
`/banners` `route` `page-primary` → `/banners/new` → 2. `input` **new** `banner-target`, `banner-placement`,
`banner-audience` (compositions/growth/banner-form.jsx) → 3. `input` **new** `banner-image` → 4. `manual` **new**
`banner-preview` → 5. `click` `page-primary` (publish) → 6. `gone` alert-action (PublishAlert, banners/shared/flows.jsx:44)
→ 7. `route` `tab-active` → 8. `manual` **new** `banner-reorder` (ReorderList, keyboard too).

**16 · `template`** — marketing, super · `template.edit` · growth. 1. `route` `/notifications?tab=matrix` `manual`
**new** `notifications-matrix` → 2. `route` `tab-templates` → 3. `route` **new** `template-row` → `/notifications/templates/*`
(TP-021) → 4. `input` **new** `template-body` (compositions/growth/template-editor.jsx) → 5. `click` **new**
`template-variable` → 6. `manual` **new** `template-preview` → 7. `click` `page-primary` (save; WhatsApp re-review
alert-action `gone`, templates-tab.jsx:117).

**17 · `campaign`** — marketing, super · `campaign.send` / `campaign.schedule` · growth. 1. `route`
`/notifications?tab=campaigns` `route` `page-primary` → `/notifications/campaigns/new` → 2–5. `input` + `click`
**new** `wizard-next` per step (campaign-wizard.jsx, 4 steps) → 6. `gone` alert-action (ScheduleCampaignAlert,
campaigns/dialogs.jsx:29) → 7. `route` `tab-log`.

**18 · `shipping`** — operations, super (fees: finance manager) · `shipping.notify` / `zone.edit` /
`shipping.settings` · platform. 1. `route` `/shipping?tab=late` → 2. `click` **new** `late-notify` (first row,
late-tab.jsx) → 3. `gone` `dialog-confirm` (NotifyDialog) → 4. `route` `tab-zones` → 5. `click` **new** `zone-edit`
(ZN-01, zones-tab.jsx) → 6. `input` + `gone` alert-action (EditZoneFlow, zone-dialogs.jsx:184) → 7. `route`
`tab-settings` `manual` **new** `shipping-cutoff`. Ops: 1–3 + 7; FM: 4–6.

**19 · `noof`** — operations, support, super · `noof.takeOver` / `noof.rules` · platform. 1. `route`
`/noof?tab=handed-over` → 2. `route` **new** `handover-row` → `/noof/*` (NF-88213) → 3. `click` **new** `noof-take-over`
→ 4. `gone` alert-action (TakeOverAlert, noof/conversation/dialogs.jsx:77) → 5. `input` **new** `take-over-composer`
(`[data-slot="take-over-composer"] textarea` raw selector works) → 6. `click` **new** `noof-hand-back` or **new**
`noof-ticket` + `gone` → 7. `route` `tab-settings` `manual` **new** `noof-rules` (support: explained).

**20 · `supplier`** — supply admin, super · `supplier.review` / `supplier.invite` / `supplier.suspend` · platform.
1. `route` `/supply/suppliers` → 2. `route` **new** `supplier-row` → `/supply/suppliers/requests/*` (SP-0318) →
3. `click` **new** `supplier-doc` (mark verified) → 4. `click` `page-primary` (approve) → 5. `gone` alert-action
(ConfirmAlert, supply/suppliers/request-dialogs.jsx:43) · alt `page-secondary` return / `page-export` reject explained
→ 6. `click` `page-primary` on `/supply/suppliers` (invite) + `gone` `dialog-confirm`.

**21 · `supply-ops`** — supply admin, super (transfer: finance) · `supply.dispute` / `supply.commission` /
`supply.catalogue` · platform. 1. `route` `/supply/disputes` → 2. `route` **new** `dispute-row` → `/supply/disputes/*`
(DR-0142) → 3. `input` **new** `dispute-decision` (ResolveDisputeDialog) → 4. `gone` `dialog-confirm` → 5. `route`
`/supply/commissions` `click` **new** `supply-commission-edit` + `gone` alert-action (commission-dialog.jsx:195) →
6. `route` `/supply/catalogue` `click` **new** `catalogue-merge` + `gone` `dialog-confirm` (MergeItemsDialog) →
7. `route` `/supply/noof` `manual`. Finance: 5 read.

**22 · `team`** — super (auditor: audit read) · `admin.invite` / `admin.role` / `roles.matrix` · settings.
1. `route` `/settings/team` `click` `page-primary` (invite) → 2. `input` + `gone` `dialog-confirm` (InviteDialog,
settings/team/dialogs.jsx) → 3. `route` **new** `admin-row` → `/settings/team/*` (Sara AD-07) → 4. `click`
`page-primary` («غيّر الدور») → 5. `gone` alert-action (ChangeRoleFlow confirm, dialogs.jsx:246) → 6. `route`
`/settings/roles` `click` **new** `roles-matrix-cell` (compositions/records/roles-matrix.jsx) → 7. `gone` alert-action
(roles-section.jsx:99) → 8. `route` `/settings/audit` `input` **new** `audit-filter`. Auditor: 8 only.

**23 · `platform`** — super · `city.edit` / `invoice.edit` / `integration.key` · settings. 1. `route`
`/settings/cities` `click` **new** `city-switch` → `gone` alert-action (cities-section.jsx:140) → 2. `click`
`page-primary` (add city) + `gone` `dialog-confirm` (AddCityDialog) → 3. `manual` **new** `specialties` (33) →
4. `route` `/settings/vat` `input` **new** `vat-prefix` → `click` `page-primary` → `gone` alert-action
(vat-section.jsx:90) → 5. `route` `/settings/integrations` `click` **new** `integration-renew` (Tamara) → `gone`
`dialog-confirm` (RenewKeyDialog).

**24 · `reports`** — super, finance, finance manager, auditor · `report.export` · reports. 1. `route` `/reports`
`click` `tab-1447` → 2. `click` `tab-custom` + `input` **new** `period-from` / `period-to` (ChoosePeriodDialog,
reports/dialogs.jsx) → 3. `gone` `dialog-confirm` → 4. `click` `page-primary` (export) → 5. `input` **new**
`export-format` + `gone` `dialog-confirm` (ExportDialog).

**25 · `alerts-help`** — all · `alerts.read` / `help.contact` · help. 1. `route` `/` `click` `notifications-bell`
(→ `/alerts`, after the §3.1 #0 fix; rename the anchor `alerts-bell`) → 2. `click` `tab-action` → 3. `click` **new**
`alert-action` (first alert's action, alerts-page.jsx:154-170) → 4. `route` `/help` `input` **new** `help-search` →
5. `click` **new** `help-article` (opens article sheet) → 6. `click` `page-primary` («تواصل مع الدعم») + `gone`
`dialog-confirm` (ContactSupportDialog).

**26 · `dashboard`** — all (Invite a provider: super, operations; auditor sees it disabled + tooltip) · ability none ·
shell. 1. `route` `/` `manual` **new** `dashboard-stats` → 2. `manual` **new** `needs-attention` → 3. `route` **new**
`attention-<key>` (the role's first row button, e.g. `/providers?tab=new`) → 4. `route` `nav-dashboard` path `/` →
5. `manual` **new** `dashboard-integrations` → 6. `manual` **new** `dashboard-trend` → 7. `manual` **new**
`dashboard-changes` (only roles with the audit section: `needs: 'audit.export'` or a `when` fact) → 8. `click`
`greeting-primary` (invite; disabled for 6 roles → explained with the tooltip) → 9. `manual` `user-menu`
(«شوف البوابة كـ…» explained: switch roles to see other views). Started by the Dashboard first-visit Alert.

Suggested 4 per role (Help card; `SUGGESTED`): super `dashboard, provider-request, settlement-prepare, team` ·
operations `dashboard, provider-request, ticket, shipping` · support `dashboard, ticket, refund, noof` · finance
`dashboard, settlement-prepare, refund, reports` · financeManager `dashboard, settlement-approve, rules,
provider-commission` · marketing `dashboard, banner, campaign, template` · supply `dashboard, supplier, supply-ops,
alerts-help` · auditor `dashboard, reports, team, alerts-help` (auditor's runnable tours = read variants; see Q7).
Modules for the Sheet: `account · providers · users · charities · bookings · money · growth · platform · settings ·
reports · help · shell`.

### 2.4 Tokens (`TOUR_TOKENS`, `tourTokens(state, user)`)

`providerRequest` (first `inProviderReview` in `docs` phase: PR-0142) · `readyRequest` (`requestPhase === 'ready'`:
PR-0143) · `taiba` (PR-0009, else first active) · `charityRequest` (CHR-0031) · `wasl` (CHR-0007) · `noura` (U-20417) ·
`booking` (BK-48172) · `ticket` (first open: NB-T-2304) · `refund` (RF-0912 waiting finance) · `openSettlement`
(`weeklySettlement` not transferred) · `template` (TP-021) · `lateShipment` (SH-90377) · `zone` (ZN-01) · `handover`
(NF-88213 / first waiting) · `supplierRequest` (SP-0318) · `dispute` (DR-0142) · `admin` (AD-07) · facts
`runAtApprove`, `tamaraSoon`, `hasAuditSection`. Tours that consume seed state (3, 4, 6, 7, 11–14, 19–23) get `seed: true`.

### 2.5 Anchor work list (attribute-only, `data-tour`)

Shared shell (lead): `alerts-bell` (rename / alias of `notifications-bell`, nabdi/dashboard-header.jsx:162),
`header-search` (dashboard-header.jsx search pill + `header-search-button`), `language-switch`
(nabdi/language-switch.jsx), `crumb-home` (dashboard-header.jsx:124 first link), `dialog-confirm` convention doc.
Module anchors (§2.3 «new»): ~70 ids across providers (8), charities (4), users (8), bookings (10), finance (8), banners
(6), notifications (7), shipping (4), noof (6), supply (7), settings (9), reports (4), alerts/help (4), dashboard (8,
builder A owns). First-row-only rule for list rows (`data-tour={i === 0 ? 'provider-row' : undefined}`), same id on the
table row and the 768 card.

---

## 3. Final-pass gaps

### 3.1 §5d «Wire the links Figma couldn't» — audit

| # | Item | State | Where |
|---|---|---|---|
| 0 | (found) Header bell → My alerts (Figma: bell → `50:8139`) | **Wrong target**: links to `/notifications` (the Notifications module), tooltip/aria «الإشعارات» | `nabdi/dashboard-header.jsx:160-165`; fix to `/alerts`, label «تنبيهاتي» / "My alerts" (portal-header can pass `bellHref`) |
| 1 | Every sidebar item and every «الرئيسية» crumb | wired | `portal/nav-config.js:12-53`; crumbs `{ href: '/' }` in every PageCrumbs; header fallback `dashboard-header.jsx:50-54` |
| 2 | Verify code → Dashboard (Loading 1.5 s first) | **half**: verify → `/` after the 1.5 s «Verifying» (verify-form.jsx:65-69, auth-parts.jsx:17); no Dashboard Loading | builder A (§1.6) |
| 3 | Needs-attention rows → Providers New · Bookings Tickets · Noof Handed over · Finance Weekly | **not wired** (no body) | builder A |
| 4 | «ادعُ مزود» → Invite dialog on Providers | wired (`/providers?invite=1`) | dashboard-page.jsx:29, providers-list.jsx:9 |
| 5 | «التقارير» → Reports | wired | dashboard-page.jsx:28 |
| 6 | «افتح سجل التدقيق» → Settings › Audit log | **not wired** | builder A |
| 7 | Integration warnings → Settings › Integrations | **not wired** on Dashboard (alerts do it: `alerts.js:61`) | builder A |
| 8 | User profile booking/order rows → detail | wired | users/profile/orders-tab.jsx:20,42,48 (`bookingHref`) |
| 9 | Charity case rows → read-only case Sheet | **not wired** («Rows are not wired») | charities/profile/cases-tab.jsx:5; builder C: DS Sheet with the case summary, no link out |
| 10 | Finance refund rows → `/bookings/refunds/[id]` | wired | finance/tabs/refunds.jsx:183 |
| 11 | Exception «افتح التذكرة» → ticket | wired | finance/shared/exceptions.jsx:32 |
| 12 | Off-Nabdi report rows ↔ Noof follow-ups | wired both ways | noof/follow-ups/follow-ups-tab.jsx:8,118,137; finance/rules/rules-tab.jsx:44,56 (`?report=FU-…`) |
| 13 | Shipping + Noof ticket links → `/bookings/tickets/[id]` | wired | shipping/detail/shipment-page.jsx:127, shipping/shared/dialogs.jsx:143, noof/conversation/conversation-page.jsx:115,202, noof/conversation/dialogs.jsx:188 |
| 14 | Noof follow-up rows → Finance › Points & commissions off-Nabdi | wired | = #12 |
| 15 | Every «شوف سجل التدقيق» → `/settings/audit` **filtered to the entry just made** | **mostly not**: bare `/settings/audit` in finance/rules/edit-dialogs.jsx:310 · finance/rules/rules-tab.jsx:324 · noof/settings/settings-tab.jsx:378 · notifications/tabs/matrix-tab.jsx:112 · settings/cities/cities-section.jsx:146 · settings/team/dialogs.jsx:252 · settings/roles/roles-section.jsx:105 · shipping/zones/zone-dialogs.jsx:190 · supply/sections/commission-dialog.jsx:183,201 · `compositions/flow/sensitive-change.jsx:120` default. `?q=<id>` used by providers/profile/contract-tab.jsx:141,217 and charities/profile/commission-tab.jsx:107,297 — **but `settings/audit/audit-section.jsx` never reads `?q`** (no useSearchParams) so the filter is lost. Entry-exact links already: vat-section.jsx:239, shipping/settings/settings-tab.jsx:222, noof/settings/settings-tab.jsx:330, alerts.js:62, providers.js:275, charities.js:272 | builder C: audit-section reads `?q=` (and/or link to `/settings/audit/<AU-id>` of the entry the write returned) |
| 16 | Audit entry «افتح ملف المزود» → provider profile | wired | settings/audit/entry-page.jsx:51-59 (`auditTargetAction`) |
| 17 | My alerts actions → their items | wired | alerts-page.jsx:154-170, `alerts.js alertHref` :56-64 |
| 18 | Reports «كل المزودين» → Providers › Activated | wired | reports/reports-page.jsx:385 |
| 19 | Supply: message supplier / facility · ask for more photos · add catalogue item · open file · export | wired | supply/orders/order-page.jsx:108, sections/orders.jsx:116, facilities/facility-page.jsx:103, disputes/dispute-page.jsx:102, catalogue/catalogue-section.jsx:83, suppliers/request-page.jsx:270, `export:` in 7 supply files |
| 20 | Table ⋯ row menus (banner 1005:4051 pattern) | wired in 34 module files (`ProviderRowMenu` / row-menus) | spot-check in Playwright |
| 21 | Every row opens its detail | wired per wave except #9 | — |
| 22 | «اعرض … زيادة» loads the next seeded rows | wired per wave | — |
| 23 | 768 tabs that only exist at 1440 | wired per wave | — |
| 24 | Export buttons and filters | wired per wave | — |
| 25 | (found) Help «مقالات أكثر قراءة» Badge «قريب» rows | stub | help/help-page.jsx:145-148 (`help.mostRead.soon`) — check the decision in WAVE9_REVIEW |
| 26 | (found) Help «جولة سريعة» → `/help?tour=start` | stub (no tours) | help/help-page.jsx:249-265 → builder B |

### 3.2 `design-sync.json` completeness

`frames` holds **only** `shell` (+ `$note`): **every** §5c screen → route is missing. Add one entry per route with
`{ 1440, 768, route, other }` AR + EN ids: `auth` (A 2:2 ids §5c; EN WAVE2_MAP §0) · `dashboard` (§0 here) · `providers`
+ `providers/requests/[id]` + `providers/[id]` (A 2:3; EN WAVE2_MAP §0) · `users` + `users/[id]`, `charities` +
`charities/requests/[id]` + `charities/[id]` (A 2:4; EN WAVE3_MAP §0) · `bookings` + 4 details (B 1002:2; EN
WAVE4_MAP §0) · `finance` + run + statement (B 1002:3; WAVE5_MAP §0) · `supply/[section]` + 5 details (B 1002:4;
WAVE6_MAP §0) · `banners` + form, `notifications` + 4 details (C 1002:2/3; WAVE7_MAP §0) · `shipping` + detail, `noof`
+ detail (C 1002:4/5; WAVE8_MAP §0) · `settings/[section]` + audit entry + team admin, `alerts`, `help`, `reports`
(A 2:5, B 1002:5; WAVE9_MAP §0) · `session-expired` (A 9:7447 / 9:7904). Overlays (dialogs / toasts) go under each
entry's `other`. `sets` (77) and `local` (23) look complete (not audited item by item).

### 3.3 Todo carried from earlier waves

**a. AlertDialogs without `onEscapeKeyDown`** (DS `ui/alert-dialog.jsx:43-46` always `preventDefault`s Escape; with a
handler the use can close or step back). Checked props over the 6 lines after each `<AlertDialogContent`. Missing (21):
banners/shared/flows.jsx:45 · bookings/refunds/dialogs.jsx:265 · bookings/refunds/refund-page.jsx:326 ·
charities/profile/commission-tab.jsx:292 · charities/request/request-dialogs.jsx:55 · charities/shared/dialogs.jsx:331 ·
finance/rules/edit-dialogs.jsx:305 · finance/run/dialogs.jsx:303 · notifications/campaigns/dialogs.jsx:30, :58, :83 ·
notifications/tabs/matrix-tab.jsx:107 · notifications/tabs/templates-tab.jsx:118 · providers/request/request-dialogs.jsx:390
· providers/shared/dialogs.jsx:372 · supply/disputes/dialogs.jsx:90 · supply/sections/commission-dialog.jsx:196 ·
supply/suppliers/request-dialogs.jsx:44 · users/shared/dialogs.jsx:183, :433 · **compositions/flow/sensitive-change.jsx:256**
(shared: fixes the provider commission flow and any user of `SensitiveChange`). Already have it (10): noof/conversation/
dialogs.jsx:78,128 · noof/settings/settings-tab.jsx:357 · settings/cities/cities-section.jsx:141 ·
settings/roles/roles-section.jsx:100 · settings/team/dialogs.jsx:247,344 · settings/vat/vat-section.jsx:91 ·
shipping/settings/settings-tab.jsx:108 · shipping/zones/zone-dialogs.jsx:185. **Keep blocked on purpose:**
portal/session/session-timeout.jsx:75 (session expired: must choose). Pattern: confirm step of a 2-step flow → back to
the edit step (zone-dialogs.jsx:185); single alert → `onOpenChange(false)`.

**b. Shell focus return.**
- Tablet sidebar overlay: handled — `onCloseAutoFocus` returns to the Rail expand button (`app-shell.jsx:101-106`);
  closing by a link navigates (focus to `<body>`: move it to `#main` or the page's first heading on route change).
- **Page-action dialogs** return focus to `<body>` (WAVE8_REVIEW nit 7: Notify, New zone, Add knowledge, «ادعُ مزود»):
  `PageActions` (`portal/page-top.jsx:191-208`) renders the full row and the compact `MoreMenu` / `CompactPrimary`
  twins; at ≥1024 the trigger survives, so the remount comes from the action objects being rebuilt (Link vs Button by
  `href`, `ActionButton` / `RoleBlocked` wrapper switch). Below 1024 the trigger is a DropdownMenu item that unmounts.
  Fix once: keep a ref to the last pressed page-action (`data-tour` id) and refocus it (or the ⋯ trigger) from the
  dialog's `onCloseAutoFocus` via a small hook exported from page-top.
- User menu: DropdownMenu returns focus to `user-menu` (Radix default), but after «شوف البوابة كـ…» the header avatar
  and sidebar card remount with the new user (initials change) → focus lost; below md the second Bottom Sheet
  (`user-menu.jsx:70-84`, `setTimeout` open) has no return target. Return focus to the `[data-tour="user-menu"]` that
  is visible.

**c. Ticket page: full Noof transcript for tickets created from Noof.** Today `SourceRecordCard`
(`bookings/tickets/parts.jsx:368-400`, used at ticket-page.jsx:113) shows «المحادثة المرتبطة · المحادثة NF-…» + topic
+ link only. Tickets with `conversationId`: seeded NB-T-2287 (NF-88213, `bookings.js:82`) and every ticket made by
`applyNoofTicket` (`noof.js:291`, `links: { conversationId, source: 'noof' }`, tickets.js:244). Category `noof` tickets
NB-T-2302 / 2305 / 2306 / 2317 / 2322 have **no** conversationId (no transcript to show). Build: a Card «محادثة نوف» with
`NoofTranscript` (`compositions/ops/noof-conversation.jsx:43`) fed by `noof.js transcriptOf(c)` (:134), read-only,
collapsed to the last N with «اعرض المحادثة كاملة» (Collapsible), at the main column under the thread; 768 below the
thread. New copy for the user to check.

**d. 768 crumbs: Figma vs code.** Code (`nabdi/dashboard-header.jsx:105-117`) folds any 3+ trail below 1024 to
«الرئيسية › … › last» (and shows 2-crumb trails whole). Figma 768 (AR, read now):

| Frame | Figma 768 | Code at 768 |
|---|---|---|
| A 48:7937 Admin team | «الإعدادات › فريق الإدارة» | «الرئيسية › … › فريق الإدارة» (settings/team/frame.jsx:32) |
| B 1034:5598 Supply › Suppliers | «نبضي للتوريد › المزوّدون» | «الرئيسية › … › المزوّدون» (supply/shell/supply-shell.jsx:43) |
| B 1034:6094 Supplier request | «المزوّدون › مؤسسة سنا» | «الرئيسية › … › مؤسسة سنا» (supply/suppliers/request-page.jsx:78) |
| C 1005:3676 Banners All | «البانرات والعروض › الكل» (tab as last crumb) | «الرئيسية › البانرات والعروض» (banners-list.jsx:57) |
| C 1010:3113 Notifications Send log | «الإشعارات › سجل الإرسال» | «الرئيسية › الإشعارات» (notifications/shell/notifications-page.jsx:23) |
| C 1018:2283 Shipping Late | «الشحن والتوصيل › المتأخرة» | «الرئيسية › الشحن والتوصيل» (shipping/shell/shipping-page.jsx:22) |
| C 1022:2671 Noof Handed over | «نوف › المحوّلة» | «الرئيسية › نوف» (noof/shell/noof-page.jsx:23) |
| A/B detail 768 (PR-0142 19:13372, Taiba 23:12003, Noura 32:7969, CHR-0031 34:10098, Wasl 36:11745, BK-48172 1004:3304, NB-T-2304 1007:4396, RF-0912 1008:5534, ST-1448-28 1019:5341, Taiba statement 1020:5077) | **full 3 levels** «الرئيسية › module › record» | «الرئيسية › … › record» (middle folded) |
| A/B list 768 (Providers 17:6346 etc., Users 30:6594, Charities 33:9914, Bookings 1003:5404/6213, Finance 1017:3139/3836, Reports 1040:3589) | «الرئيسية › module» | same ✓ |
| Dashboard 58:11552 | «لوحة التحكم» | same ✓ |

So two different 768 conventions exist in Figma: files A/B (Waves 2–5, Reports) keep Home; Supply (Wave 6), file C
(Waves 7–8) and Settings (Wave 9) drop Home and show «module › tab/section/record». Proposal: add a per-page
`compact` trail to `PageCrumbs` (e.g. `items` + `compactItems`, or `keep`/`hideBelowLg` flags the header already
half-supports via `keep`) and follow each frame; never fold A/B 3-level detail trails at 768 (they fit at 768).

**e. Disabled role tooltips — distinct strings in use** (messages/ar, every key under a `deny` node: **105 distinct
strings**). Styles side by side:
1. Roles list + verb, plural («التشغيل والمشرف العام بس يدعون مزودين») — providers, charities, users, bookings, supply,
   shipping, noof, banners, notifications (`pages.deny.*` + module `deny.*`), ~70 strings.
2. Short Figma style, singular «المشرف العام بس يدعو مشرفين» — settings (`settings.deny.*`, 14 keys, Wave 9).
3. Auditor «المدقق يشوف بس» — finance, finance/run, noof/settings, notifications, shipping, supply (6 keys).
4. No verb «التسويق والمشرف العام بس» — banners `deny.role`, notifications `deny.role`, «التسويق والدعم والمشرف العام
   بس» notifications `deny.resend`.
5. State reasons (not role): «لازم تكتمل المستندات أول», «تأكّد من {doc} أول», «صدّر ملف البنك أول», «التذكرة محلولة…»,
   «{name} ماسكة المحادثة» … — keep as they are.
Inconsistencies to fix:
- Same action, two strings: `pages.deny.admin.role` «المشرف العام بس يعدّل الأدوار والصلاحيات» vs `settings.deny.admin.role`
  «المشرف العام بس يغيّر الأدوار»; `pages.deny.platform.edit` «… يعدّل إعدادات المنصة» vs `settings.deny.platform.edit`
  «… يغيّر إعدادات المنصة»; `pages.deny.ticket.handle` «الدعم والتشغيل والمشرف العام بس يفتحون تذاكر» vs
  `bookings.deny.ticket` «الدعم والعمليات والمشرف العام بس يفتحون تذاكر» vs `bookings/tickets.deny.handle` «… يتعاملون مع
  التذاكر»; `pages.deny.supplier.review` = `supply.deny.supplier.invite` («يدعون مزوّدين») though review ≠ invite
  (`supply.deny.supplier.review` «يعتمدون طلبات المزوّدين أو يرفضونها»).
- **Operations named two ways**: «التشغيل» (Figma, most keys) vs «العمليات» (`bookings.deny.message`,
  `bookings.deny.ticket`; ROLE_LABELS.operations = «العمليات»).
- Order of roles varies («المالية والمدير المالي والمدقق والمشرف العام» vs «المشرف العام والمدير المالي والمدقق»).
- EN capitalisation: "Only Operations and the super admin…" (pages.json) vs Figma auditor tooltip "Only operations and
  the super admin can invite providers".
- Auditor gets the roles sentence on providers / users / charities / bookings / noof conversation (WAVE8_REVIEW nit 5)
  but «المدقق يشوف بس» elsewhere.
- 11 access hooks (WAVE9_MAP §19 list) each build their own reason.
Proposal: one helper `denyReason(role, action, matrix)` in roles.js → `pages.deny.<action>` (one key per ACTIONS key,
Figma style 1, «التشغيل», order = ROLES order, super last) + `pages.deny.auditor` for the auditor everywhere; module
`deny.*` copies of role reasons deleted; state reasons stay in modules. Unit test: every ACTIONS key has AR + EN.

### 3.4 Wave placeholders still rendering

- `WaveEmpty` (`data-slot="wave-placeholder"`, `placeholder/placeholder-parts.jsx:48`) renders **only** on the
  Dashboard (`placeholder/dashboard-page.jsx:35`).
- Dead after Wave 10: `ModulePage` / `TabbedTop` (`placeholder/module-page.jsx:21-71`, no importer), `SectionPage`
  (only the unreachable fallback in `settings/shell/settings-page.jsx:36` — every section now has a BODY),
  `placeholder/detail-page.jsx` (no importer), `pages.wave` message, `MODULES.*.wave` fields (`placeholder/routes.js`),
  `common.comingSoon` fallback in `useResolveActions` (:34). `routes.js` itself stays (MODULES, DETAILS, sectionKeys are
  live imports). Builder C removes the dead parts after A moves the Dashboard out of `placeholder/`.

---

## 4. Builder split (3 parallel, non-overlapping) + lead plumbing first

### 4.1 Lead plumbing (one commit, before the builders)

1. **Store.** `SCHEMA = 10` can stay: tours use the existing top-level `tours` (outside `data`, kept by `reset()`).
   Bump to 11 **only** if the seed changes (e.g. dashboard integration names in data, a `justSignedIn` session flag —
   session isn't seed, so no). First-visit dismissal = `tours[userKey].dismissed.dashboard` (no new slice).
2. **Seed.** None required. Optional: `AGGREGATES.dashboard.integrations` names if Q4 = Dashboard names.
3. **Messages.** `NAMESPACES` (`src/i18n/request.js:9`) += `'dashboard'`, `'tours'`; `PARTS.tours = ['ops', 'money',
   'growth', 'platform']` (files `messages/{ar,en}/tours.json` with `ui` + `card` + shell tours, and `tours/<part>.json`,
   each `{}`), `messages/{ar,en}/dashboard.json` `{}`. Move `pages.dashboard.*` into `dashboard` (or keep and let A
   reference it).
4. **Tour engine skeleton** so A and C can import: copy `context.js` + `use-tour-start.js` verbatim, mount a
   `<TourProvider>` stub in `src/app/[locale]/layout.jsx:32` (B replaces the body).
5. **Shared anchors** (attribute only): §2.5 shell list (`alerts-bell`, `header-search`, `language-switch`,
   `crumb-home`) in `nabdi/dashboard-header.jsx`, `nabdi/language-switch.jsx`; and **all module anchors of §2.3**
   (one mechanical pass, so B never edits module files and C's fixes don't collide). Alternatively B edits them, but
   then B and C both touch module files (overlap).
6. **AlertDialog Escape (todo a)** is the same kind of one-line edit across 21 module files: do it in the same lead
   pass (or give it to C, after step 5 lands).
7. `design-sync.json` is lead-owned plumbing (brief §8 step 2): fill `frames` (§3.2), or hand it to C explicitly.
8. Tour-flow table: `src/lib/domain/tour-flows.js` (or in tours.js) = the 26 rows (key, roles, ability, module) —
   B owns it, but the lead should confirm Q6/Q7 first.

### 4.2 Builders

| Builder | Owns (folders / files) | Builds |
|---|---|---|
| **A · Dashboard** | `src/components/modules/dashboard/**` (new; moves `placeholder/dashboard-page.jsx` here), `src/app/[locale]/(app)/page.jsx`, `src/lib/domain/dashboard.js` (new), `messages/*/dashboard.json`, `tests/unit/dashboard.test.js`, `tests/e2e/dashboard.spec.js` | 1440 / 768 / auditor / Loading (1.5 s after sign-in, Skeleton layout of 58:12695), needs-attention from live data per role (§1.5, §1.7), integrations (warning → renew), trend (TrendBars, current day chart-2, computed foot), recent changes (newest sensitive audit entries, rows → entry), «افتح سجل التدقيق», empty state for marketing / supply, first-visit tours Alert (imports `useTourStart` from the lead's skeleton), dashboard anchors (`dashboard-stats`, `needs-attention`, `attention-<key>`, `dashboard-integrations`, `dashboard-trend`, `dashboard-changes`). `compactIcon: 'user-add'`. |
| **B · Tours** | `src/components/portal/tours/**`, `src/lib/domain/tours.js`, `src/lib/domain/tour-actions.js`, `src/lib/domain/tour-flows/*.js`, `messages/*/tours.json` + `messages/*/tours/*.json`, `src/components/modules/help/help-page.jsx` (TourCard → ToursCard + quick tour), `tests/unit/tours*.test.js`, `tests/e2e/tours-*.spec.js` | Port the engine (§2.1), 26 tours (§2.3) with tokens (§2.4), role badges, suggested per role, AR + EN copy (Saudi, singular, no «تم»), Help card + «كل الجولات» Sheet, quick tour, `?tour=start`, e2e for 3 pilots (26 dashboard, 10 ticket, 12 settlement) + a smoke walk of all 26 per role at 1440 / 768 on `serve:pages`. |
| **C · Final pass** | `nabdi/dashboard-header.jsx` (bell → `/alerts`, crumbs at 768), `portal/page-crumbs` API, `portal/page-top.jsx` + `portal/user-menu.jsx` + `portal/app-shell/app-shell.jsx` (focus return), `bookings/tickets/parts.jsx` (Noof transcript), `settings/audit/audit-section.jsx` (`?q=`), the 10 bare «شوف سجل التدقيق» link files (§3.1 #15) → entry links, `charities/profile/cases-tab.jsx` (case Sheet), role-tooltip unification (`roles.js denyReason`, `messages/*/pages.json deny`, the 11 access hooks, module `deny.*` clean-up), `placeholder/**` dead code, `design-sync.json` if delegated | §3.1 #0, #9, #15; §3.3 a (if not lead), b, c, d, e; §3.4. Must not touch `modules/dashboard/**`, `portal/tours/**`, `help/help-page.jsx`. |

Cross-builder contract: A and C both need the header (C changes crumbs; A only declares `PageCrumbs`); B's tours
target A's anchors (names fixed in §2.3 / tour 26) and C's renamed `alerts-bell` (lead step 5 adds it).

---

## 5. Questions / lead decisions (blocking marked ●)

1. ● **Row 1 detail** «PR-0142 ناقصه مستندين، والباقي جاهزين للعقد» is false on the live seed (2 requests miss docs,
   1 ready, 1 in review). Options: (a) computed sentence «{n} منها ناقصها مستندات، و{m} جاهز للعقد» / "{n} are missing
   documents; {m} is ready for a contract" (new copy); (b) keep Figma's sentence only while PR-0142 is the only one
   missing (never true at load). Proposal (a). Also meta → «أقدم طلب من يومين».
2. ● **Row 2 «شكاوى مفتوحة»** definition: (a) = sidebar badge (tickets due < 6 h: 3, none escalated, nearest 3 h 32 min);
   (b) due < 6 h **or past due** (4, incl. escalated NB-T-2309 → «وحدة منها مصعّدة» true; badge would also be 4 ≠
   Figma 4·1·3·1·3·12·3). Proposal (a) with computed detail «ما فيها مصعّدة» / or drop the escalation line when 0, and
   meta from `minutesLeft`.
3. **Row 4 target**: §5d says Finance › Weekly; §6a says «جهّز التسوية» opens the run. Proposal: «جهّز التسوية» → the
   run (`settlementHref`, same as Finance weekly's primary), «شوف التسوية» → `/finance?tab=weekly`. «استثناءين» → computed
   «فيها 3 استثناءات».
4. **Integration names**: Dashboard frame names (Tamara · الدفع لاحقًا, Wafeq · المحاسبة, WhatsApp Business, Unifonic ·
   SMS) vs Settings frame / store names (تمارا · قسّمها, وافق · المحاسبة, واتساب للأعمال, Unifonic · الرسائل النصية).
   Proposal: Dashboard keeps its drawn names (a `dashboardName` per integration in the seed or a map in dashboard.js).
5. **Roles without rows / without the audit section** (ops, support, finance, marketing, supply): show the Recent
   changes card with the «افتح سجل التدقيق» button disabled + tooltip «المشرف العام والمدير المالي والمدقق بس يفتحون
   سجل التدقيق» (new), or hide the card and let the trend card span? And for marketing / supply (0 rows): DS Empty
   «ما عندك شي يحتاج انتباهك الحين» / "Nothing needs your attention right now", or a role row (supply → `/supply`,
   `navCounts.supply`; marketing → scheduled banners / draft campaign)? Proposal: card stays, button disabled; supply gets
   its Supply row; marketing the Empty.
6. **Tour 1 (sign-in)** makes the admin sign out first (do-it). OK, or read-only on the sign-in page?
7. **Read-only roles in tours**: DESIGN_LOG lists viewers per flow only in a few rows («operations view», «finance: view»,
   «auditor: audit read»). Should the auditor get read variants of every flow (all modules open, nothing to do) or only
   tours 22, 24, 25, 26? Proposal: auditor = 22 (audit part), 24, 25, 26 + a read variant only where the table names a
   viewer.
8. **Dashboard Loading**: show it only after sign-in (1.5 s, as the prototype) or on every cold load until hydration?
   Proposal: after sign-in only; cold loads use the existing shell skeleton.
9. **768 crumbs**: follow each frame (two conventions, §3.3d) or unify? Proposal: follow the frames.
10. **Header bell** fix (→ `/alerts`) changes the e2e `alerts.spec.js:125` locator id if the anchor is renamed; keep
    `notifications-bell` as an alias or update the spec.
11. New copy to list for the user: first-visit Alert, needs-attention computed sentences, empty state, audit tooltip,
    Noof transcript card title, 26 tour titles / steps, role-tooltip rewrites.

## 6. Lead decisions (2026-12-21, answers to §5)
1. Row 1 detail is computed: «{n} منها ناقصها مستندات، و{m} جاهز للعقد» / "{n} missing documents, {m} ready for contract" (plural-aware ICU). Oldest request age computed too.
2. «شكاوى مفتوحة» = the sidebar badge (tickets due within 6 h, 3 at load). Detail line = nearest deadline computed («أقرب موعد بعد 3 س 32 د»); drop the escalation line unless one of the counted tickets is escalated.
3. «جهّز التسوية» → the ST-1448-28 run (`/finance/settlements/ST-1448-28/`); «شوف التسوية» → Finance › Weekly.
4. Integration names come from the store (Settings › Integrations naming) — one source; report the Dashboard-frame wording difference.
5. Roles with no needs-attention rows (marketing, supply…): the card stays and shows the DS Empty «ما فيه شي ينتظرك الحين» / "Nothing waiting for you right now". Roles that can't open the audit log: the recent-changes card stays, rows are not shown (no leak), Empty text + «افتح سجل التدقيق» visible but disabled with the role tooltip. Stat cards only for areas the role can view (others hidden is a data card, not an action — keep the grid equal-height).
6. Tour 1 (sign in) does NOT sign the admin out: it opens `/sign-in` in tour mode over the live session; any code continues to the Dashboard as normal.
7. Auditor tours are read-only walkthroughs: they point at each control, explain disabled actions; no write steps.
8. Dashboard Loading (1.5 s) only right after sign-in/verify; a cold load shows the skeleton only until the store hydrates.

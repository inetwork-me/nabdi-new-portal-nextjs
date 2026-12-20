# Wave 2 Auth + Providers — Figma map

Read-only extraction from file A `00DD9W3Jfe3TQPJLWTzfwU` (Auth & dashboard page 2:2, no shell; Providers page 2:3), for coding Wave 2. Nothing in Figma was edited.

Rules used (same as WAVE1_MAP):
- Copy is word for word from `get_design_context` (AR and EN twins both read). Nothing was translated by me; "EN not read" where missing.
- Node ids were resolved with get_metadata / get_design_context; ids match the brief §5c and the design log.
- **Figma wins over the brief.** Every conflict is in section 10, gaps in 11, unread frames in 12.
- Shell (sidebar, header, user menu), Session expired and the Providers list page tops / row data are in WAVE1_MAP §0, §2, §4.1, §6 — only corrections are listed here (section 3).
- Prototype "leads to" lines come from the design log ("Not wired", "Choices"), the brief and frame names: the interaction tool was not used.

Sections: 1 Auth screens · 2 Auth states + toasts · 3 Providers list (corrections) · 4 Request PR-0142 · 5 Request PR-0143 · 6 Taiba profile · 7 Providers dialogs + alerts · 8 List states · 9 Providers toasts · 10 Conflicts · 11 Gaps · 12 Frames not read.

---

## 1. Auth (file A, page 2:2, no shell)

Read with get_design_context: AR 1440 Sign in `9:4375` (whole frame), Verify `9:5146` (Body), Forgot 1 `9:5933` (Body), Forgot 2 `9:6126` (whole frame), Forgot 3 `9:6608` (Body); EN 1440 Sign in `11:7273` (whole frame), Verify `11:7523`, Forgot 1 `11:8122`, Forgot 2 `11:8321`, Forgot 3 `11:8536` (Bodies). 768: metadata only on `9:5402` and `9:7227`.
Copy is word for word. Prototype targets marked (log) come from DESIGN_LOG; marked (inferred) are from frame names / button roles (get_interaction_context not used).

### 1.0 Shared auth layout (all 5 screens)

**1440 (900 high):** two columns, no shell.
- **Brand panel** (`9:4510` AR / `11:7274` EN): 520 wide, fill `--primary` #5B3A8E, padding 56, content top + footer at the bottom (space-between). It sits on the **logical end side**: left in AR, right in EN (corrected in review, Figma 9:4375 / 11:7273). There are no images or illustrations, only the vector Nabdi logo (`Nabdi Logo` component 2:276, the On-dark variant, 120 × 49) and three Iconsax icons.
- **Form side** (`9:4376` / `11:7290`): fills the rest (920), padding 64 / 40. Top bar = Language Switch (on the start edge: right in AR, left in EN, per its placement x=0 in the RTL frame). The **Body** column is 480 wide, centred vertically, gap 24.

**768 (1024 high)** (`9:5402`, `9:7227`): **the brand panel is dropped.** The Form side is full width, padding 40. The top bar holds the Language Switch + the Nabdi logo (104 × 42, on the end side opposite the switch). Body is **600** wide. Same content and order as 1440 (checked on Sign in and Forgot 3). The other 768 frames (`9:5600`, `9:6834`, `9:7020`; EN `11:7712`, `11:7907`, `11:8748`, `11:8929`, `11:9126`) were not opened; same pattern assumed.

**Brand panel copy** (same on every auth screen; AR checked on `9:4375` + `9:6126`):

| Part | Node (AR / EN) | AR | EN |
|---|---|---|---|
| Title (Heading 1, 36) | 9:4635 / 11:7277 | لوحة إدارة نبضي | Nabdi Admin |
| Text (Body lg 18) | 9:4636 / 11:7278 | كل نبضي في مكان واحد: المزودين والجمعيات والحجوزات والتسويات. | All of Nabdi in one place: providers, charities, bookings and settlements. |
| Point 1 · icon `shield-tick` (20) | 9:4638 / 11:7281 | دخول بخطوتين لكل أعضاء الفريق | Two-step sign-in for every team member |
| Point 2 · icon `security-user` | 9:4642 / 11:7284 | كل واحد يشوف اللي تسمح له صلاحياته بس | Everyone sees only what their role allows |
| Point 3 · icon `document-text` | 9:4648 / 11:7287 | كل تغيير حساس يتسجّل في سجل التدقيق | Every sensitive change is kept in the audit log |
| Footer (Caption 12) | 9:4654 / 11:7289 | © 2026 نبضي · لوحة الإدارة · للاستخدام الداخلي | © 2026 Nabdi · Admin console · internal use |

All brand text is white (`--primary-foreground`).

**Language Switch** (component 2:3720, icon `global`): AR page shows «English», EN page shows «العربية». It keeps the route. In Figma it links each AR frame to its EN twin and back (log: 18 language-switch links each way).

**Common parts:**
- Title block: title = Heading 2 (30), subtitle = Body 16 in `--muted-foreground`.
- Field: label (Label sm 14) above a DS **Input** (default, h 36).
- Note: `--muted` card, radius-lg, padding 16/12, a 16 px icon + Body sm text in muted.
- Action rows: two equal-width buttons (flex 1, gap 12). **Secondary = Outline** with a back arrow (`arrow-right` in AR, `arrow-left` in EN) and **Primary = Default**. The primary is rightmost in AR and last (right) in EN.

### 1.1 Sign in — `/sign-in` (AR `9:4375` / 768 `9:5402` · EN `11:7273` / 768 `11:7712`)

| Item | Node (AR / EN) | Component | AR | EN |
|---|---|---|---|---|
| Title | 9:4656 / 11:7296 | text | حيّاك في لوحة إدارة نبضي | Welcome to Nabdi Admin |
| Subtitle | 9:4657 / 11:7297 | text | ادخل بإيميل العمل وكلمة المرور، وبعدها رمز تحقق على جوالك. | Sign in with your work email and password, then a code on your phone. |
| Email label | 9:4804 / 11:7299 | text | إيميل العمل | Work email |
| Email input | 9:4787 / 11:7300 | Input, icon start `sms` | value `reem.alharbi@nabdiapp.com` | same |
| Password label | 9:4819 / 11:7302 | text | كلمة المرور | Password |
| Password input | 9:4805 / 11:7303 | Input, icon start `lock`, icon end `eye-slash` (show/hide) | `••••••••••••` | same |
| Remember | 9:4966 / 11:7306 | Choice Row + **Checkbox** (checked) | خلّ الإيميل محفوظ على هالجهاز | Remember my email on this device |
| Forgot link | 9:4980 / (in 11:7304) | Button **Link · sm** | نسيت كلمة المرور؟ | Forgot password? |
| Continue | 9:4994 / (in 11:7294) | Button **Default**, full width (480) | كمّل | Continue |
| Note · icon `info-circle` | 9:5005 / 11:7309 | Note | اللوحة لفريق نبضي فقط. المزودين والجمعيات يدخلون من بواباتهم. | This console is for the Nabdi team only. Providers and charities sign in from their own portals. |

- Order: title block → email → password → remember row → Continue → note.
- Remember row: the checkbox row sits on the start side and the Forgot link on the end side (AR: checkbox right, link left; EN: checkbox left, link right).
- No placeholders are drawn: the fields show filled values.
- Prototype: Continue → **Signing in** state `9:8226` (AFTER_TIMEOUT 1.5 s) → Verify code (log). Forgot link → Forgot password step 1 (inferred).

### 1.2 Verify code — `/sign-in/verify` (AR `9:5012` / 768 `9:5600` · EN `11:7502` / 768 `11:7907`)

| Item | Node (AR / EN) | Component | AR | EN |
|---|---|---|---|---|
| Title | 9:5289 / 11:7525 | text | رمز التحقق | Verification code |
| Subtitle | 9:5290 / 11:7526 | text | أرسلنا رمز من 6 أرقام برسالة نصية لجوالك اللي آخره 412. | We sent a 6-digit code by text message to your phone ending in 412. |
| Code | 9:5336 / (in 11:7527) | **Input OTP**, State=Filled, 6 slots 44 × 48, gap 8, centred; digits `4 8 2 9 1 6` (Inter SemiBold 20, always LTR) | — | — |
| Email instead | 9:5362 / (in 11:7529) | Button **Link · sm** | أرسله على الإيميل بدالها | Send it to my email instead |
| Timer · icon `timer-1` | 9:5360 / 11:7532 | caption (muted, 12) | رمز جديد بعد 0:45 | New code in 0:45 |
| Back | 9:5382 / 11:7535 | Button **Outline**, icon `arrow-right` (AR) / `arrow-left` (EN) | رجوع | Back |
| Verify | 9:5372 / 11:7536 | Button **Default**, with an icon-start glyph (asset only, the icon component isn't named in the output) | تحقق وادخل | Verify and sign in |
| Note · icon `shield-tick` | 9:5397 / 11:7538 | Note | الرمز صالح 5 دقائق، ونطلبه في كل دخول. | The code is valid for 5 minutes and is asked at every sign-in. |

- Resend row: the timer is on the start side and the link on the end side (AR: timer right; EN: timer left).
- **No "Resend" button is drawn.** There is only the countdown «رمز جديد بعد 0:45». After 0:00 the code should show a resend link (gap, see the end of this part). Toast «New code» `9:10510` is the resend result.
- Prototype: Verify → **Verifying** `9:9696` → Dashboard Loading `58:12695` (1.5 s) → Dashboard `58:10873` (log). On 768, Verify → Dashboard 768 `58:11552` (log). Back → Sign in (inferred). «أرسله على الإيميل بدالها» → toast «Code sent» `9:10488` (inferred from the toast names).

### 1.3 Forgot password · step 1 Email — `/forgot-password` (AR `9:5799` / 768 `9:6834` · EN `11:8101` / 768 `11:8748`)

**Stepper** (`9:6089` / `11:8123`, named «Register steps»): 3 steps, each a 28 px circle marker + label, joined by 2 px connectors that flex. It runs right→left in AR and left→right in EN.
- Current step: filled `--primary` marker with a white number; label in foreground.
- Upcoming step: card marker with a border and a muted number; label muted.
- Done step: filled primary marker with the Iconsax `tick-circle` icon; label muted; the connector after it turns primary.

| Step | AR | EN |
|---|---|---|
| 1 | الإيميل | Email |
| 2 | الرمز | Code |
| 3 | كلمة جديدة | New password |

| Item | Node (AR / EN) | Component | AR | EN |
|---|---|---|---|---|
| Title | 9:6091 / 11:8139 | text | نسيت كلمة المرور؟ | Forgot password? |
| Subtitle | 9:6092 / 11:8140 | text | اكتب إيميل العمل، ونرسل لك رمز على الإيميل والجوال المسجّلين. | Enter your work email and we will send a code to your registered email and phone. |
| Email label | 9:6104 / 11:8142 | text | إيميل العمل | Work email |
| Email input | 9:6093 / 11:8143 | Input, icon `sms` | `reem.alharbi@nabdiapp.com` | same |
| Back | 9:6114 / 11:8145 | Outline + back arrow | رجوع لتسجيل الدخول | Back to sign in |
| Primary | 9:6105 / (in 11:8144) | Default | أرسل الرمز | Send code |

- Stepper state: step 1 is current.
- There is no note on this step.
- Prototype: Send code → step 2, probably with toast `9:10488` (inferred). Back → Sign in (inferred).

### 1.4 Forgot password · step 2 Code (AR `9:6126` / 768 `9:7020` · EN `11:8300` / 768 `11:8929`)

| Item | Node (AR / EN) | Component | AR | EN |
|---|---|---|---|---|
| Title | 9:6419 / 11:8338 | text | اكتب الرمز | Enter the code |
| Subtitle | 9:6420 / 11:8339 | text | أرسلنا رمز من 6 أرقام لإيميلك ولجوالك اللي آخره 412. | We sent a 6-digit code to your email and to your phone ending in 412. |
| Code | (in 9:6438) / (in 11:8340) | **Input OTP**, State=Typing: `4 8 2`, slot 4 focused (ring border `--ring` #8A63D6 + 3 px Focus/Ring + caret), slots 5–6 empty | — | — |
| Didn't get it | (in 9:6452) / (in 11:8342) | Button **Link · sm** | ما وصلني الرمز | I didn’t get a code |
| Timer · `timer-1` | 9:6441 / 11:8345 | caption | رمز جديد بعد 0:52 | New code in 0:52 |
| Back | 9:6462 / 11:8348 | Outline + back arrow | رجوع | Back |
| Primary | (in 9:6472) / (in 11:8347) | Default | تحقق | Verify |

- Stepper state: step 1 done (tick), step 2 current, step 3 upcoming.
- There is no note on this step.
- Prototype: Verify → step 3; Back → step 1; «ما وصلني الرمز» → toast «New code» `9:10510` (inferred).

### 1.5 Forgot password · step 3 New password (AR `9:6474` / 768 `9:7227` · EN `11:8515` / 768 `11:9126`)

| Item | Node (AR / EN) | Component | AR | EN |
|---|---|---|---|---|
| Title | 9:6768 / 11:8553 | text | كلمة مرور جديدة | New password |
| Subtitle | 9:6769 / 11:8554 | text | اختر كلمة مرور قوية ما استخدمتها قبل. | Choose a strong password you haven’t used before. |
| New password label | 9:6782 / 11:8556 | text | كلمة المرور الجديدة | New password |
| New password input | 9:6770 / 11:8557 | Input, `lock` + `eye-slash` | `••••••••••••••` | same |
| Confirm label | 9:6795 / 11:8559 | text | أكّد كلمة المرور | Confirm password |
| Confirm input | 9:6783 / 11:8560 | Input, `lock` + `eye-slash` | `••••••••••••••` | same |
| Rule 1 · `tick-circle` 16 | 9:6797 / 11:8563 | rule row | 12 حرف أو أكثر | 12 characters or more |
| Rule 2 | 9:6801 / 11:8566 | rule row | فيها رقم ورمز | Includes a number and a symbol |
| Rule 3 | 9:6805 / 11:8569 | rule row | مو وحدة من آخر 5 كلمات مرور | Not one of your last 5 passwords |
| Back | 9:6818 / 11:8572 | Outline + back arrow | رجوع | Back |
| Primary | (in 9:6828) / (in 11:8571) | Default | احفظ كلمة المرور | Save password |
| Note · `info-circle` | 9:6829 / 11:8575 | Note | بعد ما تحفظها، نطلّعك من الأجهزة الثانية كلها. | Once saved, you are signed out on every other device. |

- Stepper state: steps 1 and 2 done, step 3 current.
- All three rules are drawn **met**: a tick icon (a separate asset from the stepper tick, likely success-coloured) and foreground text. **No "unmet" rule state is drawn** (gap).
- Prototype: Save → Sign in with the **Password changed** alert `9:10042` (log / brief §6h). Back → step 2 (inferred).

### 1.6 Icons used (Iconsax linear, via the DS Icon set)
`sms` (email field) · `lock` + `eye-slash` (password fields) · `info-circle` · `shield-tick` · `security-user` · `document-text` · `timer-1` · `tick-circle` · `arrow-right` (AR back) / `arrow-left` (EN back) · `global` (Language Switch).
The Verify primary button has an icon-start glyph that the output didn't name (instance `I9:5372;6:1059`).


---

## 2. Auth states + toasts (A section «Auth · States» `9:8225`, Overlays `9:10393`)

All six states are full 1440 frames: Brand panel (same as Sign in) + Form side. Only the Body (480 wide, centered) differs. The list below gives only what changes from the base screen:
- Sign in body: `9:4509`.
- Verify code body: Verify `9:5012`. The Wrong code and Verifying bodies below repeat its full copy.

EN frames mirror the layout:
- The brand panel is on the right, and the form side is on the left.
- The Language Switch is at the top-right of the form side.
- Alert, Note and Toast icons sit before the text.
- The Secondary «Back» uses arrow-left.

Common Body order with an alert: Title block → **Form alert** (inserted under the title, Alert component `9:8921`, radius-xl, soft tone + 1 px tone border, icon 16 + one Label-sm line, no separate title) → Work email → Password → Remember row → Continue → Note.

### 2.1 Signing in (AR `9:8226` body `9:8360` · EN `11:10554` body `11:10575`)

| Part | AR | EN |
|---|---|---|
| Continue `9:8551` / `11:10588` | Button default, **State=Loading**: label «كمّل» + Spinner (Icon/nabdi-loader-circle = Iconsax loader-circle), opacity 80 | "Continue" + Spinner, State=Loading |
| Fields | not disabled (normal Input look, same values: reem.alharbi@nabdiapp.com / ••••••••••••, checkbox checked) | EN fields not read (same layout per metadata) |
| Alert | none | none |

Prototype (design log): AFTER_TIMEOUT 1.5 s → Verify code (`9:5012` / EN `11:7502`).

### 2.2 Wrong password (AR `9:8575` body `9:8709` · EN `11:10776` body `11:10797`)

| Part | AR | EN |
|---|---|---|
| Form alert `9:8982` / `11:10801` | **Destructive** tone (destructive-soft bg, destructive border), icon Icon/info-circle (circle-alert) | same tone + icon |
| Alert text | الإيميل أو كلمة المرور غلط. باقي لك محاولتين، وبعدها يتقفل الدخول 15 دقيقة. | The email or password is wrong. You have 2 tries left before sign-in locks for 15 minutes. |
| Password input `9:8866` | **Invalid** state: border-destructive + Focus/Ring destructive (3 px, #BB392E40); value stays ••••••••••••, eye-slash + lock icons | EN input not read |
| Email input | normal (not invalid) | not read |
| Continue | Default (enabled) «كمّل» | not read ("Continue" per base) |

### 2.3 Locked (AR `9:8996` body `9:9130` · EN `11:11005` body `11:11026`)

| Part | AR | EN |
|---|---|---|
| Form alert `9:9343` / `11:11030` | **Warning** tone (warning-soft bg, warning border), icon Icon/danger (triangle-alert) | same |
| Alert text | قفلنا الدخول 15 دقيقة بعد 5 محاولات غلط. جرّب بعد 14 دقيقة، أو غيّر كلمة المرور. | Sign-in is locked for 15 minutes after 5 wrong tries. Try again in 14 minutes, or reset your password. |
| Email + Password inputs `9:9275` / `9:9289` | **Disabled**: muted bg, opacity 50, text muted-foreground | not read |
| Remember email row `9:9302` | opacity 50 (disabled) | not read |
| Forgot link «نسيت كلمة المرور؟» | stays **enabled** (Link, Default) | not read |
| Continue «كمّل» | **State=Disabled** (opacity 50) | not read |

The lock countdown is only in the alert text («جرّب بعد 14 دقيقة» / "Try again in 14 minutes"). There is no separate timer element. Code should count down the minutes left.

### 2.4 Wrong code (AR `9:9356` body `9:9490` · EN `11:11238` body `11:11259`)

Verify-code layout: Title block → Code (Input OTP centered) → Code error → Resend row → Actions → Note.

| Part | AR | EN |
|---|---|---|
| Title `9:9633` / `11:11261` | رمز التحقق | Verification code |
| Subtitle | أرسلنا رمز من 6 أرقام برسالة نصية لجوالك اللي آخره 412. | We sent a 6-digit code by text message to your phone ending in 412. |
| Input OTP `9:9635` / `11:11264` | **State=Invalid**: all 6 slots border-destructive, digits 4 8 2 9 1 6 (LTR, Inter SemiBold 20, slots 44×48) | same |
| Code error `9:9655` / `11:11265` (caption 12, destructive, centered; no Alert) | الرمز غلط. باقي لك محاولتين، وبعدها نرسل رمز جديد. | That code is wrong. You have 2 tries left, then we send a new code. |
| Resend link (Button Link sm) `9:9660` / `11:11267` | أرسله على الإيميل بدالها | Send it to my email instead |
| Timer `9:9659` / `11:11268` (caption, muted, Icon/timer-1) | رمز جديد بعد 0:45 | New code in 0:45 |
| Resend row order | AR: timer on the right (start), link on the left | EN: timer left, link right |
| Secondary (Outline) `9:9680` / `11:11272` | رجوع + Icon/arrow-right | Back + Icon/arrow-left |
| Primary `9:9670` / `11:11273` | تحقق وادخل + Icon/shield-tick; rightmost | Verify and sign in + shield-tick; last (right) |
| Note `9:9694` / `11:11274` (muted box, Icon/shield-tick) | الرمز صالح 5 دقائق، ونطلبه في كل دخول. | The code is valid for 5 minutes and is asked at every sign-in. |

### 2.5 Verifying (AR `9:9696` body `9:9830` · EN `11:11445` body `11:11466`)

| Part | AR | EN |
|---|---|---|
| Input OTP `9:9975` | **State=Filled** (normal border), 4 8 2 9 1 6 | same layout (not read beyond Primary) |
| Code error | none | none |
| Primary `9:10009` / `11:11479` | «تحقق وادخل» + Spinner (nabdi-loader-circle) + shield-tick icon still shown, opacity 80 (Loading) | "Verify and sign in" + shield-tick + Spinner, opacity 80 |
| Secondary «رجوع» | Outline, enabled as drawn | not read |
| Title / subtitle / resend / timer / note | same as 2.4 | same as 2.4 |

Prototype (design log, Wave 10): Verifying → Dashboard Loading `58:12695` (EN `59:14140`) → Dashboard 1440 (AFTER_TIMEOUT 1.5 s).

### 2.6 Password changed (AR `9:10042` body `9:10176` · EN `11:11655` body `11:11676`)

| Part | AR | EN |
|---|---|---|
| Form alert `9:10380` / `11:11680` | **Success** tone (success-soft bg, success border), icon Icon/tick-circle (circle-check) | same |
| Alert text | غيّرنا كلمة المرور. ادخل بالكلمة الجديدة. | Your password is changed. Sign in with the new one. |
| Fields | normal: same email value, password shown filled ••••••••••••, checkbox checked | not read |
| Continue | Default «كمّل» | not read |

The base title and subtitle are unchanged. Entry point: Forgot password step 3 primary leads here (prototype from the design log; step 3 is covered in another part).

### 2.7 Toasts (Overlays `9:10393`)

Toast component `9:10394` (Sonner, 360 wide, popover bg, Shadow/lg, Icon wrap = **info-soft** circle + Icon/info-circle → `notify.info`). Component note: bottom-end on desktop, top on mobile, 5 s.

| Toast | AR title | AR description | EN title | EN description |
|---|---|---|---|---|
| Code sent `9:10488` / EN `11:11880` | أرسلنا الرمز على إيميلك | reem.alharbi@nabdiapp.com | We sent the code to your email | reem.alharbi@nabdiapp.com |
| New code `9:10510` / EN `11:11911` | أرسلنا رمز جديد | على جوالك اللي آخره 412 وعلى إيميلك | We sent a new code | To your phone ending in 412 and your email |

Triggers: «أرسله على الإيميل بدالها» → Code sent; resend when the timer ends → New code. The design log lists these as OVERLAY links but does not give their exact sources.


---

## 3. Providers list — corrections and additions to WAVE1_MAP §4.1 / §6

WAVE1_MAP §4.1 page top (breadcrumb, tabs, actions, filters, stats, table counts) checked against AR New 15:4376, Waiting 15:5728, Activated 15:6352 and EN 27:11613 / 27:12771 / 27:13639. They match. Only the items below are new or corrected.

### 3.1 Corrections to WAVE1_MAP

| Where | WAVE1_MAP says | Figma says | Node |
|---|---|---|---|
| §6 New, Docs column, PR-0143 / PR-0145 / PR-0146 | `6/6` · `2/6` · `6/6` | AR «6 من 6» · «2 من 6» · «6 من 6»; EN "6 of 6" · "2 of 6" · "6 of 6" (same pattern as PR-0142 «4 من 6» / "4 of 6") | 15:5646 · 15:5672 · 15:5699; EN 27:11613 |
| §6 New, Requested, PR-0143 | `6 رجب` | «6 رجب 1448» / "6 Rajab 1448" | 15:5646 |
| §6 New, Requested, PR-0145 / PR-0146 | `8 رجب` | «8 رجب 1448» / "8 Rajab 1448" | 15:5672 · 15:5699 |
| §4.1 Table counts, Suspended EN | EN not read | "0 providers" | EN 28:24171 (I28:24180;42:448) |
| §4.1 Suspended empty state EN | (AR only) | title "No suspended providers" · body "When you suspend a provider, they show here with the reason and date, and you can reactivate them from here." · button "See activated providers" | EN 28:24171 (28:24188) |

### 3.2 Table columns (DS Table Row; first column = provider name + meta line; last column = ⋯)

Column order is logical (start → end). Every row ends with a ghost Icon Button, icon `more` (iconsax), no label ("Col / Actions", e.g. I15:5613;14:811). No row menu is drawn (design log "Not wired: table row ⋯ menus").

| Tab | Col 1 | Col 2 | Col 3 | Col 4 | Col 5 | Col 6 |
|---|---|---|---|---|---|---|
| New 15:4376 (header 15:5599) | المزود / Provider | المستندات / Documents | تاريخ الطلب / Requested | الوضع / Status | العمولة المقترحة / Suggested commission | ⋯ |
| Waiting 15:5728 | المزود / Provider | رقم العقد / Contract no. | أُرسل العقد / Contract sent | الوضع / Status | العمولة / Commission | ⋯ |
| Activated 15:6352 | المزود / Provider | الفروع / Branches | مفعّل من / Active since | الوضع / Status | العمولة / Commission | ⋯ |

Provider cell = name (line 1) + «‏PR-xxxx · type · city» (line 2), e.g. «‏PR-0142 · مجمع طبي · الرياض» / "PR-0142 · Medical complex · Riyadh".

### 3.3 Status badge variants (DS Badge, Soft)

| Badge AR / EN | Variant | Rows |
|---|---|---|
| مستندات ناقصة / Missing docs | Warning | PR-0142, PR-0145 |
| جاهز للعقد / Ready for contract | Success | PR-0143 |
| قيد المراجعة / In review | Info | PR-0146 |
| بانتظار التوقيع / Awaiting signature | Warning | PR-0131 |
| بانتظار الختم / Awaiting stamp | Info | PR-0128 |
| مفعّل اليوم / Activated today | Info | PR-0143 (Activated tab) |
| مفعّل / Active | Success | PR-0009, 0017, 0024, 0031, 0040, 0052 |

### 3.4 Other list details (1440)

- Page actions (tabs row, end side): Outline «صدّر» / "Export" (icon `export`) + Primary «ادعُ مزود» / "Invite provider" (icon `user-add`), primary rightmost in AR, last in EN. Same on every tab and on Loading / Error.
- Filter Bar: Search (icon `search-normal-1`, ⌘K hint) · Select «كل المدن» · Select «كل الأنواع» (chevron `arrow-down-2`) · Outline reset «مسح الفلاتر» (icon `refresh`); under it the result count (Active filters line): «4 طلبات» / «عقدين» / «186 مزود» / "0 providers".
- Stat Cards: 4 in one row (equal height), order New · Waiting · Activated · Suspended. Same 4 stats on every tab.
- Activated tab ends with Outline button «اعرض 20 مزود زيادة» / "Show 20 more providers" (16:5775), centred under the table.
- Tabs = DS Tabs (Segmented style), active tab white with label in primary.

### 3.5 768 layouts (AR New 17:6346 · Activated 17:7065 · Waiting 26:11343; EN twins 27:14735 / 27:15468 / 27:16146 not re-read)

- Rail (64) instead of the sidebar; header has no search box (breadcrumb · language · bell · avatar).
- Page actions fold to two round icon buttons: Outline ⋯ «More actions» (icon `more`) + Primary round icon (`user-add`) = Invite. (17:6582 / 17:6593.)
- Filter Bar mobile form: Search (fills) + Outline icon button "Filters (3)" (icon `filter`). No selects, no reset, no result-count line.
- Stat Cards 2 × 2 (row 1: New · Waiting; row 2: Activated · Suspended).
- Table → 2-column cards ("Provider cards", 2 per row). Card = Top (icon tile + name + «‏PR-xxxx · type · city» + status Badge) and 2–3 icon lines:

| Tab | Line 1 (icon) | Line 2 (icon) | Line 3 (icon) |
|---|---|---|---|
| New | «المستندات: 4 من 6» (`document-text`) | «طلب 7 رجب 1448» (`calendar-2`) | «العمولة المقترحة 10%» (`wallet-money`) |
| Waiting | «‪NB-CT-1448-0405‬» (`document-text`) | «أُرسل 2 رجب 1448» (`calendar-2`) | «العمولة 10%» (`wallet-money`) |
| Activated | «3 فروع» (`location`) | «العمولة 10%» (`wallet-money`) | — |

- Card icon tile by type: hospital/complex/lab/physio/eye → `hospital` (PR-0024 eye centre uses `eye`), pharmacy → `box`, home care → `truck-fast`.
- Card order (AR, right→left then down): New: PR-0142 · PR-0143 / PR-0145 · PR-0146. Activated: PR-0143 · PR-0009 / PR-0017 · PR-0024 (4 cards) + Outline «اعرض 20 مزود زيادة» (17:7650). Waiting: PR-0131 · PR-0128.
- No ⋯ on the cards; the whole card is the link.

### 3.6 Where rows lead (prototype, design log "Representative links")

- New: PR-0142 → Request PR-0142 19:12730; PR-0143 → PR-0143 Docs complete 20:6972; PR-0145 → PR-0142 frame; PR-0146 → PR-0143 frame. In code: each row opens `/providers/requests/[id]` with its own data.
- Activated: every row → Taiba Overview 21:8011 (code: `/providers/[id]` with its own data).
- Waiting: not stated in the log (gap, see 9). Code: `/providers/requests/[id]` in the "contract sent" state (20:7602 layout).
- Invite → Invite dialog 24:11317. Export: not wired.

---

## 4. Request PR-0142 (AR 19:12730 · EN 28:13875 · 768 AR 19:13372 · 768 EN 28:14858 metadata not read)

Route `/providers/requests/PR-0142`. Missing documents; Issue contract disabled.

### 4.1 Page top

| Part | AR | EN | Node |
|---|---|---|---|
| Breadcrumb | الرئيسية › مزودو الخدمة › PR-0142 (last crumb current, «مزودو الخدمة» is a link) | Home › Providers › PR-0142 | I19:12969;2:3914 |
| Actions row (no tabs; actions only, end side) | Outline «ارفض الطلب» (icon `close-circle`) · Outline «أرسل تذكير واتساب» (icon `message`) · **Primary «أصدر العقد»** (icon `document-text`, **disabled** = reduced opacity) | Outline "Reject request" · Outline "Send WhatsApp reminder" · **Primary "Issue contract"** (disabled) | 19:13006 · 19:13018 · 19:13030 |

- AR order right→left: Primary «أصدر العقد», then «أرسل تذكير واتساب», then «ارفض الطلب» (Tab end slot). EN: Reject · Send WhatsApp reminder · Issue contract (primary last).
- No Tooltip is drawn on the disabled «أصدر العقد». The reason is the Warning Alert under the stepper (4.3).
- 768: actions fold to Outline round ⋯ (19:13604, `more`) + Primary round icon (19:13615, `document-text`, disabled) — reject and reminder live in the ⋯ menu (menu not drawn).

### 4.2 Layout

- 1440: two columns. Main (736) on the start side: stepper card → Alert → Provider card → Documents card. Side (360) on the end side: Applicant → Suggested commission → Activity. In AR the main column is on the right and the side column on the left. Gap 24.
- 768: one column: stepper → Alert → Provider → Documents → Applicant → Suggested commission → Activity (all full width 656).

### 4.3 Stepper ("Onboarding steps", 19:13048) — 5 steps, current = 2

| # | AR | EN | State |
|---|---|---|---|
| 1 | الطلب | Request | done (primary marker with `tick-circle`) |
| 2 | المستندات | Documents | **current** (primary marker, number 2) |
| 3 | العقد | Contract | upcoming (card marker, border) |
| 4 | التوقيع والختم | Signature & stamp | upcoming |
| 5 | التفعيل | Activation | upcoming |

EN 768: only the current step label is shown (design log; 28:14858 not read).

### 4.4 Alert (DS Alert, Warning, icon `danger`) 19:13075

- AR: «أصدر العقد» يتفعّل لما تكتمل المستندات الست. ناقص شهادة الآيبان وهوية المفوّض بالتوقيع.
- EN: “Issue contract” turns on when all six documents are in. The IBAN certificate and the signatory’s ID are missing.
- No title line; description only.

### 4.5 Provider card 19:13087

| Part | AR | EN |
|---|---|---|
| Icon tile | `hospital` | `hospital` |
| Name | مجمع عيادات النخبة | Al-Nokhba Clinics Complex |
| Meta | ‏PR-0142 · مجمع طبي · الرياض، حي الملقا | PR-0142 · Medical complex · Al Malqa, Riyadh |
| Badge (Warning) | مستندات ناقصة | Missing documents |
| Row الفروع / Branches | فرعين · الملقا والنرجس | 2 · Al Malqa and Al Narjis |
| Row العيادات / Clinics | 9 عيادات · 24 طبيب | 9 clinics · 24 doctors |
| Row ساعات العمل / Working hours | كل يوم · 8 ص لين 11 م | Daily · 8 am to 11 pm |
| Chips label | التخصصات | Specialties |
| Chips (Badge Secondary Soft) | طب الأسرة · الأطفال · النساء والولادة · الجلدية · الأسنان · العظام | Family medicine · Paediatrics · Obstetrics & gynaecology · Dermatology · Dentistry · Orthopaedics |

Separator under the top; info rows = label on start, value on end.

### 4.6 Documents card «المستندات · 4 من 6» / "Documents · 4 of 6" (19:13151)

Each row: icon tile `document-text` · name + meta · status Badge · Outline sm button. Rows separated by Separators.

| # | Name AR / EN | Meta AR | Meta EN | Badge | Button | Node |
|---|---|---|---|---|---|---|
| 1 | السجل التجاري / Commercial registration | رقم ‪1010734521‬ · ساري لين 12 ربيع الأول 1450 | No. 1010734521 · valid until 12 Rabi I 1450 | مطابق / Verified (Success) | «شوف» / "View" (icon `eye`) | 19:13177 |
| 2 | ترخيص وزارة الصحة / Ministry of Health licence | رقم ‪1448-RYD-30922‬ · ساري لين 4 شعبان 1449 | No. 1448-RYD-30922 · valid until 4 Shaaban 1449 | مطابق / Verified | شوف / View | 19:13200 |
| 3 | شهادة ضريبة القيمة المضافة / VAT certificate | الرقم الضريبي ‪310734521900003‬ | VAT no. 310734521900003 | مطابق / Verified | شوف / View | 19:13223 |
| 4 | العنوان الوطني / National address | ‪RAKA3412‬ · الملقا، الرياض | RAKA3412 · Al Malqa, Riyadh | مطابق / Verified | شوف / View | 19:13246 |
| 5 | شهادة الآيبان / IBAN certificate | ما وصلت · طلبناها 7 رجب | Not received · requested 7 Rajab | ناقص / Missing (Warning) | «اطلبه» / "Request it" (icon `sms`) | 19:13269 |
| 6 | هوية المفوّض بالتوقيع / Signatory ID | ما وصلت · طلبناها 7 رجب | Not received · requested 7 Rajab | ناقص / Missing | اطلبه / Request it | 19:13292 |

- «شوف» → Document view dialog 24:11925 (Verified / Return with note live in that dialog — mapped by the dialog part).
- «اطلبه» → WhatsApp reminder dialog 24:11757 (same as the page-top «أرسل تذكير واتساب»).

### 4.7 Side cards

**Card «مقدّم الطلب» / "Applicant"** (19:13299)

| Label AR / EN | Value AR | Value EN |
|---|---|---|
| الاسم / Name | فيصل الشمري | Faisal Al-Shammari |
| الصفة / Role | المدير التنفيذي | Chief executive |
| الجوال / Mobile | ‪0551 908 213‬ | 0551 908 213 |
| البريد / Email | faisal@alnokhba.sa | faisal@alnokhba.sa |

**Card «العمولة المقترحة» / "Suggested commission"** (19:13315)

| Label AR / EN | Value AR | Value EN |
|---|---|---|
| قالب العقد / Contract template | مجمعات طبية · الإصدار 4 | Medical complexes · v4 |
| عمولة حجوزات نبضي / Nabdi bookings commission | 10% | 10% |
| رسوم بوابة الدفع / Payment gateway fees | 2.5% | 2.5% |
| التسوية / Settlement | أسبوعية · كل أحد | Weekly · every Sunday |

**Card «السجل» / "Activity"** (19:13331) — vertical timeline (dot + line)

| # | Title AR / EN | Desc AR | Desc EN | Dot |
|---|---|---|---|---|
| 1 | وصل الطلب / Request received | 7 رجب · 10:12 ص · من موقع نبضي | 7 Rajab · 10:12 am · from the Nabdi website | `tick-circle` (done) |
| 2 | تحقّقنا من السجل التجاري / Commercial registration checked | 7 رجب · 10:14 ص · تلقائي | 7 Rajab · 10:14 am · automatic | `tick-circle` |
| 3 | بانتظار مستندين / Waiting for 2 documents | أرسلنا تذكير برسالة نصية · 8 رجب · 9:00 ص | SMS reminder sent · 8 Rajab · 9:00 am | `clock` (current) |
| 4 | إصدار العقد / Issue contract | — | — | empty dot (upcoming) |

### 4.8 Where buttons lead (prototype + log)

| Button | Leads to |
|---|---|
| «أصدر العقد» | disabled (no link) |
| «أرسل تذكير واتساب» / «اطلبه» | WhatsApp reminder dialog 24:11757 → toast |
| «ارفض الطلب» | Reject dialog 24:12034 (destructive) → toast |
| «شوف» | Document view dialog 24:11925 |
| Crumb «مزودو الخدمة» | Providers › New 15:4376 |

---


---

## 5. Request PR-0143 · Dar Al-Dawa Pharmacy (3 states)

File A `00DD9W3Jfe3TQPJLWTzfwU`, page 2:3, section Contract PR-0143 `20:6970`. Route `/providers/requests/PR-0143`.
1440 only. No 768 frame exists for PR-0143 (use the PR-0142 768 layout `19:13372` / `28:14858`).

| State | AR frame | EN frame |
|---|---|---|
| Docs complete | `20:6972` «Provider request · AR · PR-0143» | `28:15602` |
| Contract sent | `20:7602` «… · Contract sent» | `28:16501` |
| Ready to activate | `20:8275` «… · Ready» | `28:17452` |

Copy is word for word from get_design_context (AR and EN read for all 3 states). Shell (sidebar, header) is the same as WAVE1_MAP §0. Sidebar EN shows Providers 4.

### 5.1 Layout (same in all 3 states)

- **Header breadcrumb** (`20:7211`): «الرئيسية › مزودو الخدمة › PR-0143» / "Home › Providers › PR-0143". Current crumb = `PR-0143` (LTR).
- **Tabs row** (`20:7281`): no tabs. Actions-only row on the end side.
  - AR group order (left → right on screen): Tab end (Outline sm 32) · [Secondary] · Primary (default 36). The primary sits rightmost inside the group.
  - EN order: Tab end · [Secondary] · Primary, so the primary is last.
- **Body row** (`20:7600`), 2 columns with a 24 gap:
  - **Main column** 736 wide, on the start side (right in AR).
  - **Side column** 360 wide, on the end side.
- **Main column**, in order:
  1. Stepper card «Onboarding steps» (`20:7283`). It has 5 steps; a done step shows Icon tick-circle in its marker, and an open step shows its number.
  2. Status alert (DS Alert, full width).
  3. Card · Provider.
  4. Card · Contract (states 2–3 only).
  5. Card · Signature & stamp (state 3 only).
  6. Card · Documents · 6 of 6.
- **Side column**, in order: Card · Applicant · Card · Commission · Card · Activity (a vertical timeline).
  - Each timeline dot is either Icon tick-circle (done), Icon clock (current), or empty (future).
- **Rows:** every info row is a label (start side) with its value (end side), 44 high. Doc rows are separated by DS Separator.
- **Icons (Iconsax):**
  - reject = close-circle;
  - Issue contract = document-text;
  - WhatsApp reminder = message;
  - Approve signature, Activate = tick-circle (the only icons in those frames besides clock / info-circle);
  - View / View contract = eye;
  - provider tile = box;
  - doc tiles = document-text;
  - alert icons: tick-circle (success), info-circle (info).

### 5.2 Stepper labels (`20:7310`)

| # | AR | EN |
|---|---|---|
| 1 | الطلب | Request |
| 2 | المستندات | Documents |
| 3 | العقد | Contract |
| 4 | التوقيع والختم | Signature & stamp |
| 5 | التفعيل | Activation |

Steps done (tick) per state:

| State | Done steps | Next step |
|---|---|---|
| Docs complete | 1–2 | 3 |
| Contract sent | 1–3 | 4 |
| Ready | 1–4 | 5 |

### 5.3 Docs complete (`20:6972` / `28:15602`)

**Actions** (`20:7280`):

| Button | Variant | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Tab end `20:7254` | Outline sm | ارفض الطلب | Reject request | close-circle | Reject dialog `24:12034` |
| Primary `20:7268` | Default | أصدر العقد | Issue contract | document-text | Issue contract dialog `24:12148` → toast → Contract sent `20:7602` |

**Status alert** `20:7311`: Alert **Success** (success-soft fill, success border).

| AR | EN |
|---|---|
| المستندات الست كاملة ومطابقة. تقدر تصدر العقد الحين. | All six documents are in and verified. You can issue the contract now. |

**Card · Provider** (`20:7324`):
- Top row: an icon tile (box), then the name and meta, then a Badge.
- After a Separator come 3 info rows and a «الخدمات» / "Services" label with 4 chips (Badge Secondary Soft).

| Part | AR | EN |
|---|---|---|
| Name | صيدلية دار الدواء | Dar Al-Dawa Pharmacy |
| Meta | ‏PR-0143 · صيدلية · جدة، حي الروضة | PR-0143 · Pharmacy · Al Rawdah, Jeddah |
| Badge (Success Soft) | جاهز للعقد | Ready for contract |
| الفروع / Branches | فرع واحد · الروضة | 1 · Al Rawdah |
| الصيدلي المسؤول / Pharmacist in charge | د. هند باعشن | Dr. Hind Baashen |
| ساعات العمل / Working hours | 24 ساعة | 24 hours |
| Chips (AR order) | صرف الوصفات · توصيل للبيت · أجهزة طبية · منتجات العناية | Prescriptions · Home delivery · Medical devices · Care products |

**Card · Documents** (`20:7378`):
- Title: «المستندات · 6 من 6» / "Documents · 6 of 6".
- Each row is an icon tile (document-text), then the name and meta, then the Badge «مطابق» / "Verified" (Success Soft), then a «شوف» / "View" button (Outline sm, eye).
- View → Document view dialog `24:11925`.

| Node | AR name | AR meta | EN name | EN meta |
|---|---|---|---|---|
| `20:7403` | السجل التجاري | رقم ‪4030287765‬ · ساري لين 3 رمضان 1450 | Commercial registration | No. 4030287765 · valid until 3 Ramadan 1450 |
| `20:7426` | ترخيص وزارة الصحة | رقم ‪1448-JED-11873‬ · ساري لين 20 ذو القعدة 1449 | Ministry of Health licence | No. 1448-JED-11873 · valid until 20 Dhu al-Qadah 1449 |
| `20:7449` | شهادة ضريبة القيمة المضافة | الرقم الضريبي ‪300287765400003‬ | VAT certificate | VAT no. 300287765400003 |
| `20:7472` | العنوان الوطني | ‪JERA7721‬ · الروضة، جدة | National address | JERA7721 · Al Rawdah, Jeddah |
| `20:7495` | شهادة الآيبان | آيبان ينتهي بـ ‪4410‬ · البنك الأهلي | IBAN certificate | IBAN ending 4410 · SNB |
| `20:7518` | هوية المفوّض بالتوقيع | منصور الغامدي · تنتهي 1452 | Signatory ID | Mansour Al-Ghamdi · expires 1452 |

**Card · Applicant** (`20:7525`), titled «مقدّم الطلب» / "Applicant":

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| الاسم | منصور الغامدي | Name | Mansour Al-Ghamdi |
| الصفة | المالك | Role | Owner |
| الجوال | 0503 114 872 (LTR) | Mobile | 0503 114 872 |
| البريد | mansour@daraldawa.sa | Email | mansour@daraldawa.sa |

**Card · Commission** (`20:7541`), titled «العمولة» / "Commission":

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| قالب العقد | صيدليات · الإصدار 3 | Contract template | Pharmacies · v3 |
| عمولة طلبات الصيدلية | 5% | Pharmacy orders commission | 5% |
| رسوم بوابة الدفع | 2.5% | Payment gateway fees | 2.5% |
| التسوية | أسبوعية · كل أحد | Settlement | Weekly · every Sunday |

The Applicant and Commission cards are identical in all 3 states.

**Card · Activity** (`20:7557`), titled «السجل» / "Activity":

| # | Dot | AR title | AR desc | EN title | EN desc |
|---|---|---|---|---|---|
| 1 | tick | وصل الطلب | 6 رجب · 4:40 م · من موقع نبضي | Request received | 6 Rajab · 4:40 pm · from the Nabdi website |
| 2 | tick | اكتملت المستندات | 7 رجب · 11:05 ص · راجعها سلطان العنزي | Documents complete | 7 Rajab · 11:05 am · reviewed by Sultan Al-Anazi |
| 3 | clock | إصدار العقد | بانتظارك | Issue contract | Waiting for you |
| 4 | empty | التوقيع والختم | — | Signature & stamp | — |
| 5 | empty | التفعيل | — | Activation | — |

### 5.4 Contract sent (`20:7602` / `28:16501`). Changes only

**Actions** (`20:7910`):

| Button | Variant | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Tab end `20:7878` | Outline sm | ارفض الطلب | Reject request | close-circle | Reject dialog `24:12034` |
| Secondary `20:7888` | Outline | أرسل تذكير واتساب | Send WhatsApp reminder | message | WhatsApp reminder dialog `24:11757` (the one drawn for missing docs; no contract-reminder variant is drawn) |
| Primary `20:7900` | Default | اعتمد التوقيع والختم | Approve signature & stamp | tick-circle | Ready `20:8275` (no dialog drawn in between) |

- **Stepper:** steps 1–3 done; step 4 is next.
- **Status alert** `20:7942`: Alert **Info** (info-soft fill, info border, info-circle icon).

| AR | EN |
|---|---|
| أرسلنا العقد لمنصور الغامدي يوقّعه عبر نفاذ ويرفع النسخة المختومة. نبلغك أول ما يوصل. | We sent the contract to Mansour Al-Ghamdi to sign through Nafath and upload the stamped copy. We’ll tell you once it’s in. |

- **Provider badge** `20:7961`: Warning Soft «بانتظار التوقيع» / "Awaiting signature".

**New Card · Contract** (`20:8022`), between the Provider and Documents cards:
- Title: «العقد» / "Contract".
- Head end: Badge Warning «بانتظار التوقيع» / "Awaiting signature", then the button «شوف العقد» / "View contract" (Outline sm, eye; no contract viewer drawn).

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| رقم العقد | NB-CT-1448-0412 (LTR) | Contract no. | NB-CT-1448-0412 |
| القالب | صيدليات · الإصدار 3 | Template | Pharmacies · v3 |
| عمولة طلبات الصيدلية | 5% | Pharmacy orders commission | 5% |
| يبدأ | من يوم التفعيل | Starts | On activation day |
| المدة | سنتين · يتجدد تلقائي | Term | 2 years · auto-renews |
| المفوّض بالتوقيع | منصور الغامدي | Signatory | Mansour Al-Ghamdi |
| التوقيع | إلكتروني عبر نفاذ + نسخة مختومة | Signing | Electronic through Nafath + stamped copy |

**Activity** (`20:8227`). The step 1 and step 2 descriptions are shortened in this state (the source and reviewer are dropped).

| # | Dot | AR title | AR desc | EN title | EN desc |
|---|---|---|---|---|---|
| 1 | tick | وصل الطلب | 6 رجب · 4:40 م | Request received | 6 Rajab · 4:40 pm |
| 2 | tick | اكتملت المستندات | 7 رجب · 11:05 ص | Documents complete | 7 Rajab · 11:05 am |
| 3 | tick | أصدرنا العقد | 8 رجب · 11:20 ص · ريم الحربي | Contract issued | 8 Rajab · 11:20 am · Reem Al-Harbi |
| 4 | clock | التوقيع والختم | أرسلناه بالبريد وواتساب | Signature & stamp | Sent by email and WhatsApp |
| 5 | empty | التفعيل | — | Activation | — |

Documents card unchanged (6 × «مطابق»).

### 5.5 Ready to activate (`20:8275` / `28:17452`). Changes only

**Actions** (`20:8571`):

| Button | Variant | AR | EN | Icon | Leads to |
|---|---|---|---|---|---|
| Tab end `20:8551` | Outline sm | ارفض الطلب | Reject request | close-circle | Reject dialog `24:12034` |
| Primary `20:8561` | Default | فعّل المزود | Activate provider | tick-circle | Activate alert `25:11314` (first settlement Sun 18 Rajab) → toast → Activated list `15:6352` (PR-0143 row «مفعّل اليوم») |

- **Stepper:** steps 1–4 done; step 5 is next.
- **Status alert** `20:8604`: Alert **Success**.

| AR | EN |
|---|---|
| وقّع منصور الغامدي العقد ورفع النسخة المختومة، وراجعناها. باقي التفعيل. | Mansour Al-Ghamdi signed the contract and uploaded the stamped copy, and we checked it. Only activation is left. |

- **Provider badge** `20:8622`: Success Soft «جاهز للتفعيل» / "Ready to activate".
- **Contract card** `20:8682`: the same 7 rows. Its head badge becomes Success «موقّع ومختوم» / "Signed & stamped".

**New Card · Signature & stamp** (`20:8708`), between the Contract and Documents cards:
- Title: «التوقيع والختم» / "Signature & stamp".
- Rows use the doc-row pattern (Badge «مطابق» / "Verified" + «شوف» / "View").

| Node | AR name | AR meta | EN name | EN meta |
|---|---|---|---|---|
| `20:8733` | العقد الموقّع إلكترونيًا | وقّعه منصور الغامدي عبر نفاذ · 8 رجب · 2:31 م | Electronically signed contract | Signed by Mansour Al-Ghamdi through Nafath · 8 Rajab · 2:31 pm |
| `20:8756` | النسخة المختومة | ملف PDF · 4 صفحات · 1.8 ميجا | Stamped copy | PDF · 4 pages · 1.8 MB |

**Activity** (`20:8938`):

| # | Dot | AR title | AR desc | EN title | EN desc |
|---|---|---|---|---|---|
| 1 | tick | وصل الطلب | 6 رجب · 4:40 م | Request received | 6 Rajab · 4:40 pm |
| 2 | tick | اكتملت المستندات | 7 رجب · 11:05 ص | Documents complete | 7 Rajab · 11:05 am |
| 3 | tick | أصدرنا العقد | 8 رجب · 11:20 ص · ريم الحربي | Contract issued | 8 Rajab · 11:20 am · Reem Al-Harbi |
| 4 | tick | وقّع وختم المزود | 8 رجب · 2:35 م · عبر نفاذ | Provider signed & stamped | 8 Rajab · 2:35 pm · through Nafath |
| 5 | clock | التفعيل | بانتظارك | Activation | Waiting for you |

### 5.6 Notes for code

**Seed start.** Brief §6a: "PR-0143 docs complete, contract not issued yet".
- The Activity times for contract issued (8 Rajab 11:20) and signature (2:31 / 2:35 pm) are design moments.
- In the demo, stamp them with the demo clock when the actions run. Keep 8 Rajab as the date (DEMO_TODAY).

**Signature timestamps.** The signed-contract doc row says 2:31 pm, while the Activity step says 2:35 pm. Both are in Figma; keep both as drawn. The 4 minutes may stand for the Nafath signature and then the stamp upload.

**Fixed values.** Contract card values are fixed for PR-0143. Template and commission come from the Issue contract dialog (5% sample).

**Not drawn:**
- a contract viewer behind «شوف العقد»;
- a confirm dialog for «اعتمد التوقيع والختم»;
- a contract-specific WhatsApp reminder (the drawn reminder dialog is about missing documents);
- a 768 frame.


---

## 6. Taiba Hospital profile (`/providers/[id]?tab=overview|reviews|settlements|contract`, PR-0009)

Frames (file A, page 2:3). Content node = the frame's `Content` child (shell sidebar + header are the shared Portal Sidebar / Portal Header, mapped in WAVE1_MAP §0).

| Tab | AR 1440 | AR Content | EN 1440 | EN Content |
|---|---|---|---|---|
| Overview | `21:8011` | `21:8280` | `28:18447` | `28:18450` |
| Reviews | `22:8706` | `22:8975` | `28:20162` | `28:20165` |
| Settlements | `22:9327` | `22:9596` | `28:21071` | `28:21074` |
| Contract & commission | `21:8642` | `21:8911` | `28:19328` | `28:19331` |
| Overview 768 | `23:12003` | `23:12220` | `28:21980` | `28:21983` |

Layout: Content padding 32 (24 at 768), vertical gap 24. Order on every tab: Tabs row → 4 Stat Cards (equal width, gap 16) → tab body. Stat Card = DS Stat Card (icon tile primary-soft 36, label, value Heading 2, caption in Delta; no delta badge drawn).

### 6.1 Page top (shared by all 4 tabs)

Breadcrumb (Portal Header `21:8250` AR / `28:18449` EN):

| AR | EN |
|---|---|
| الرئيسية › مزودو الخدمة › مستشفى طيبة | Home › Providers › Taiba Hospital |

«مزودو الخدمة» / "Providers" is a link; the last crumb is the current page.

Tabs row (`21:8378` AR · Tabs = DS Tabs, Segmented/glass track, 4 Tab Triggers; active label in primary):

| # | AR | EN | query |
|---|---|---|---|
| 1 | نظرة عامة | Overview | `overview` |
| 2 | التقييمات | Reviews | `reviews` |
| 3 | التسويات | Settlements | `settlements` |
| 4 | العقد والعمولة | Contract & commission | `contract` |

Page actions (end side of the tabs row; AR: primary rightmost, EN: primary last):

| Layer | AR | EN | DS | Icon (Iconsax) | Leads to |
|---|---|---|---|---|---|
| Tab end `21:8293` | أوقف المزود | Suspend provider | Button **Outline, sm (32)** — not Destructive | lock | Suspend dialog `25:11738` |
| Primary `21:8307` | راسل المزود | Message provider | Button **Default (primary), default (36)** | sms | Message provider dialog `26:12218` |

«عدّل العمولة» / "Edit commission" is NOT on the page top; it sits in the Current commission card on the Contract tab (6.5). No ⋯ at 1440.

### 6.2 Overview (`21:8280` AR · `28:18450` EN)

Stats (Stat Card × 4; AR order right→left = Bookings, Sales, Rating, Complaints):

| Layer | Icon | AR label | AR value | AR caption | EN label | EN value | EN caption |
|---|---|---|---|---|---|---|---|
| Stat · Bookings this month `21:8379` | calendar-2 | حجوزات هالشهر | 1,284 | زاد 8% عن الشهر اللي فات | Bookings this month | 1,284 | Up 8% vs last month |
| Stat · Sales this week `21:8413` | wallet-money | مبيعات الأسبوع | 27,840 ر.س | من 1 لين 7 رجب 1448 | Sales this week | SAR 27,840 | 1–7 Rajab 1448 |
| Stat · Rating `21:8441` | star-1 | التقييم | 4.6 | من 2,318 تقييم | Rating | 4.6 | From 2,318 reviews |
| Stat · Open complaints `21:8467` | message-question | شكاوى مفتوحة | 2 | أقدمها من 5 رجب | Open complaints | 2 | Oldest from 5 Rajab |

Body row (`21:8640`): two columns, gap 24 — **Main 736** (start side: right in AR) + **Side 360** (end side). Side cards gap 16.

**Card · Provider** `21:8494` (Main, top; header card of the profile):
- Top row: icon tile 40 (hospital) · name «مستشفى طيبة» / "Taiba Hospital" (Title) · meta «‏PR-0009 · مستشفى · مكة المكرمة، العزيزية» / "PR-0009 · Hospital · Al Aziziyah, Makkah" · Badge Soft **Success** «مفعّل» / "Active" (end side).
- Separator, then info rows (label muted start, value end):

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| الفروع | 3 فروع | Branches | 3 branches |
| الأقسام | 14 قسم · 86 طبيب | Departments | 14 departments · 86 doctors |
| مفعّل من | 14 محرم 1447 | Active since | 14 Muharram 1447 |
| مدير الحساب | سلطان العنزي | Account manager | Sultan Al-Anazi |

**Card · Branches** `21:8563` (Main, under Provider) — title «الفروع» / "Branches"; list rows with Separator; each row = icon tile 40 (location) + title + description + Badge Soft:

| AR title | AR description | AR badge | EN title | EN description | EN badge |
|---|---|---|---|---|---|
| فرع العزيزية · الرئيسي | 7 أقسام · 41 طبيب · 24 ساعة | شغّال (Success) | Al Aziziyah · main | 7 departments · 41 doctors · 24 hours | Open (Success) |
| فرع الشوقية | 5 أقسام · 31 طبيب · 8 ص لين 12 ص | شغّال (Success) | Al Shawqiyah | 5 departments · 31 doctors · 8 am to midnight | Open (Success) |
| فرع النسيم | قسمين · 14 طبيب · مقفل للصيانة لين 12 رجب | مقفل مؤقتًا (Warning) | Al Naseem | 2 departments · 14 doctors · closed for maintenance until 12 Rajab | Temporarily closed (Warning) |

No branch actions drawn (rows are not links).

**Card · Latest settlement** `21:8576` (Side, 1st) — title «آخر تسوية» / "Latest settlement", head badge Soft **Info** «تتحوّل الأحد 11 رجب» / "Paid Sunday 11 Rajab":

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| الأسبوع | من 1 لين 7 رجب 1448 | Week | 1–7 Rajab 1448 |
| المبيعات | 27,840 ر.س | Sales | SAR 27,840 |
| عمولة نبضي · 10% | 2,784 ر.س | Nabdi commission · 10% | SAR 2,784 |
| رسوم بوابة الدفع · 2.5% | 696 ر.س | Payment gateway fee · 2.5% | SAR 696 |
| الصافي للمزود | 24,360 ر.س | Net to provider | SAR 24,360 |

**Card · Contact** `21:8596` (Side, 2nd) — «التواصل» / "Contact":

| AR label | value | EN label |
|---|---|---|
| المفوّض | د. عبدالله بخاري / Dr. Abdullah Bukhari | Authorised contact |
| الجوال | ‪0555 210 447‬ (LTR) | Mobile |
| البريد | ops@taiba-hospital.sa | Email |

**Card · Recent activity** `21:8609` (Side, 3rd) — «آخر النشاط» / "Recent activity"; timeline of 3 steps (dot with tick-circle + connecting line, newest first):

| AR title | AR meta | EN title | EN meta |
|---|---|---|---|
| قفل فرع النسيم مؤقتًا | 6 رجب · من بوابة المزود | Al Naseem branch closed temporarily | 6 Rajab · from the provider portal |
| حوّلنا تسوية ST-1448-26 | 4 رجب · 23,912 ر.س | Settlement ST-1448-26 paid | 4 Rajab · SAR 23,912 |
| أضاف 3 أطباء | 2 رجب · فرع الشوقية | Added 3 doctors | 2 Rajab · Al Shawqiyah |

### 6.3 Reviews (`22:8975` AR · `28:20165` EN)

Stats:

| Layer | Icon | AR label · value · caption | EN label · value · caption |
|---|---|---|---|
| Stat · Rating `22:9084` | star-1 | التقييم · 4.6 · من 2,318 تقييم | Rating · 4.6 · From 2,318 reviews |
| Stat · Reviews this month `22:9117` | message-text | تقييمات هالشهر · 214 · منها 92% أربع نجوم وفوق | Reviews this month · 214 · 92% are 4 stars or more |
| Stat · Reported reviews `22:9143` | danger | بلاغات على تقييمات · 1 · ينتظر مراجعة الدعم | Reported reviews · 1 · Waiting for Support review |
| Stat · Provider replies `22:9167` | message | ردّ المزود · 78% · متوسط الرد خلال يوم | Provider replies · 78% · Replies within a day on average |

**Reviews table** `22:9193` (DS Table Row; header muted 40, rows 60). Columns in logical order (start → end):

| # | AR | EN | width |
|---|---|---|---|
| 1 | التقييم | Rating | fill (2-line: patient initials · booking, then comment) |
| 2 | الفرع | Branch | 200 |
| 3 | التاريخ | Date | 170 |
| 4 | الوضع | Status | 130 (Badge Soft) |
| 5 | النجوم | Stars | 120 (text «★ n.0» in `--warning` amber, Price style) |
| 6 | — | — | 48 (Icon Button ⋯ `more`) |

Rows:

| Row | AR line 1 | AR comment | EN line 1 | EN comment | Branch AR / EN | Date AR / EN | Status AR / EN (tone) | Stars |
|---|---|---|---|---|---|---|---|---|
| `22:9208` | ن. ع. · حجز BK-48211 | «الدكتور شرح لي كل شي بهدوء، والانتظار ما طوّل.» | N. A. · booking BK-48211 | “The doctor explained everything calmly, and the wait was short.” | العزيزية / Al Aziziyah | 8 رجب 1448 / 8 Rajab 1448 | منشور / Published (Success) | ★ 5.0 |
| `22:9236` | س. ق. · حجز BK-48174 | «المواعيد مضبوطة بس المواقف زحمة.» | S. Q. · booking BK-48174 | “Appointments on time, but parking is crowded.” | الشوقية / Al Shawqiyah | 7 رجب 1448 / 7 Rajab 1448 | منشور / Published (Success) | ★ 4.0 |
| `22:9261` | ف. م. · حجز BK-48102 | تعليق فيه رقم جوال ورابط | F. M. · booking BK-48102 | Comment with a phone number and a link | العزيزية / Al Aziziyah | 6 رجب 1448 / 6 Rajab 1448 | مبلّغ عنه / Reported (Warning) | ★ 1.0 |
| `22:9289` | ع. ح. · حجز BK-48066 | «الاستقبال ممتاز والنتائج وصلتني على الجوال.» | A. H. · booking BK-48066 | “Great reception, and results reached my phone.” | الشوقية / Al Shawqiyah | 5 رجب 1448 / 5 Rajab 1448 | منشور / Published (Success) | ★ 5.0 |

Row 3 comment is a placeholder description (no quote marks): the reported comment itself isn't shown.

**Privacy note** `22:9314` (DS Alert, Info, icon info-circle):
- AR: «الأسماء مختصرة لحماية خصوصية المرضى. إخفاء أي تقييم يحتاج سبب ويتسجّل في سجل التدقيق.»
- EN: "Names are shortened to protect patient privacy. Hiding a review needs a reason and is logged in the audit log."

No filter bar, no Show more, no Hide-review dialog drawn (see gaps).

### 6.4 Settlements (`22:9596` AR · `28:21074` EN)

Stats:

| Layer | Icon | AR label · value · caption | EN label · value · caption |
|---|---|---|---|
| Stat · Sales this month `22:9673` | wallet-money | مبيعات الشهر · 27,840 ر.س · من 1 لين 7 رجب 1448 | Sales this month · SAR 27,840 · 1–7 Rajab 1448 |
| Stat · Nabdi commission `22:9697` | percentage-square | عمولة نبضي · 2,784 ر.س · 10% من المبيعات | Nabdi commission · SAR 2,784 · 10% of sales |
| Stat · Payment gateway fees `22:9723` | card | رسوم بوابة الدفع · 696 ر.س · 2.5% من المبيعات | Payment gateway fees · SAR 696 · 2.5% of sales |
| Stat · Net to provider `22:9747` | money | الصافي للمزود · 24,360 ر.س · يتحوّل الأحد 11 رجب | Net to provider · SAR 24,360 · Paid Sunday 11 Rajab |

**Settlements table** `22:9775`. Columns (start → end):

| # | AR | EN | width |
|---|---|---|---|
| 1 | التسوية | Settlement | fill (ST id + week line) |
| 2 | المبيعات | Sales | 200 |
| 3 | التحويل | Transfer | 170 (date) |
| 4 | الوضع | Status | 130 (Badge Soft) |
| 5 | الصافي | Net | 120 (Price, bold) |
| 6 | — | — | 48 (Icon Button ⋯ `more`) |

| Row | ID | Week AR | Week EN | Sales | Transfer AR / EN | Status AR / EN (tone) | Net |
|---|---|---|---|---|---|---|---|
| `22:9790` | ST-1448-27 | من 1 لين 7 رجب 1448 | 1–7 Rajab 1448 | 27,840 ر.س / SAR 27,840 | 11 رجب 1448 / 11 Rajab 1448 | مجدولة / Scheduled (Info) | 24,360 ر.س / SAR 24,360 |
| `22:9818` | ST-1448-26 | من 23 لين 29 جمادى الآخرة 1448 | 23–29 Jumada II 1448 | 27,328 ر.س / SAR 27,328 | 4 رجب 1448 / 4 Rajab 1448 | محوّلة / Paid (Success) | 23,912 ر.س / SAR 23,912 |
| `22:9843` | ST-1448-25 | من 16 لين 22 جمادى الآخرة 1448 | 16–22 Jumada II 1448 | 25,104 ر.س / SAR 25,104 | 26 جمادى الآخرة 1448 / 26 Jumada II 1448 | محوّلة / Paid (Success) | 21,966 ر.س / SAR 21,966 |
| `22:9868` | ST-1448-24 | من 9 لين 15 جمادى الآخرة 1448 | 9–15 Jumada II 1448 | 26,480 ر.س / SAR 26,480 | 19 جمادى الآخرة 1448 / 19 Jumada II 1448 | محوّلة / Paid (Success) | 23,170 ر.س / SAR 23,170 |

Every net = sales − 10% − 2.5% (no VAT lines), e.g. 27,328 − 2,732.80 − 683.20 = 23,912.

**Settlement rule** `22:9893` (Alert Info):
- AR: «التسوية أسبوعية: تقفل كل سبت وتتحوّل الأحد اللي بعده للآيبان اللي ينتهي بـ 7720.»
- EN: "Settlements are weekly: they close every Saturday and are paid the next Sunday to the IBAN ending 7720."

### 6.5 Contract & commission (`21:8911` AR · `28:19331` EN)

No Stat row on this tab: Tabs row → Body row (Main fill + Side 360, gap 24).

**Card · Current contract** `21:9005` (Main, 1st) — title «العقد الحالي» / "Current contract"; head end: Badge Soft Success «ساري» / "In force" + Button Outline sm «شوف العقد» / "View contract" (icon eye):

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| رقم العقد | ‪NB-CT-1447-0021‬ (LTR) | Contract no. | NB-CT-1447-0021 |
| القالب | مستشفيات · الإصدار 4 | Template | Hospitals · v4 |
| بدأ | 14 محرم 1447 | Started | 14 Muharram 1447 |
| ينتهي | 13 محرم 1449 · يتجدد تلقائي | Ends | 13 Muharram 1449 · auto-renews |
| المفوّض بالتوقيع | د. عبدالله بخاري | Signatory | Dr. Abdullah Bukhari |

**Card · Current commission** `21:9037` (Main, 2nd) — «العمولة الحالية» / "Current commission"; head end Button **Outline sm** «عدّل العمولة» / "Edit commission" (icon edit-2) `21:9025` → Edit commission dialog `25:11532`:

| AR label | EN label | Value |
|---|---|---|
| حجوزات نبضي | Nabdi bookings | 10% |
| الرعاية المنزلية | Home care | 12% |
| طلبات المختبر | Lab orders | 8% |
| رسوم بوابة الدفع | Payment gateway fees | 2.5% |

Alert Info inside the card `21:9054`:
- AR: «أي تغيير على العمولة يطبّق على المدفوعات الجديدة بس، ويتسجّل في سجل التدقيق.»
- EN: "Any commission change applies to new payments only and is logged in the audit log."

**Card · History** `21:9066` (Main, 3rd) — «سجل تغييرات العمولة» / "Commission change history"; head end Button Outline sm «سجل التدقيق» / "Audit log" `21:9067` (icon not named in the export). Table `21:9080` columns (start → end): «التغيير» / "Change" (fill, 2 lines) · «بواسطة» / "By" (200) · «من تاريخ» / "From" (170). No ⋯ column.

| Row | AR change | AR sub-line | EN change | EN sub-line | By AR / EN | From AR / EN |
|---|---|---|---|---|---|---|
| `21:9095` | الرعاية المنزلية: من 15% إلى 12% | السبب: تجديد اتفاقية الرعاية المنزلية | Home care: 15% to 12% | Reason: home care agreement renewal | فهد القحطاني · مدير المالية / Fahad Al-Qahtani · Finance manager | 3 ربيع الآخر 1447 / 3 Rabi II 1447 |
| `21:9124` | بداية العقد: حجوزات نبضي 10% | من قالب المستشفيات · الإصدار 4 | Contract start: Nabdi bookings 10% | From the hospitals template · v4 | ريم الحربي · مشرفة عامة / Reem Al-Harbi · Super admin | 14 محرم 1447 / 14 Muharram 1447 |

**The scheduled 9% from 1 Shaaban 1448 row is NOT drawn** (the frame is the state before the change). The code adds it at the top after the Edit commission → Confirm flow (see conflicts).

**Card · Contract files** `21:9151` (Side, 1st) — «ملفات العقد» / "Contract files"; rows = icon tile 40 (document-text) + name + meta + Badge Soft Success «مطابق» / "Verified":

| AR name | AR meta | EN name | EN meta |
|---|---|---|---|
| العقد الموقّع | ملف PDF · 6 صفحات · 14 محرم 1447 | Signed contract | PDF · 6 pages · 14 Muharram 1447 |
| ملحق الرعاية المنزلية | ملف PDF · صفحتين · 3 ربيع الآخر 1447 | Home care annex | PDF · 2 pages · 3 Rabi II 1447 |

**Card · Renewal** `21:9182` (Side, 2nd) — «التجديد» / "Renewal":

| AR label | AR value | EN label | EN value |
|---|---|---|---|
| التجديد القادم | 13 محرم 1449 | Next renewal | 13 Muharram 1449 |
| التنبيه قبل | 60 يوم | Reminder before | 60 days |

### 6.6 Overview at 768 (`23:12003` AR · `28:21980` EN)

Only the Overview tab has a 768 frame. Differences from 1440:
- Sidebar = rail 64.
- Page actions `23:12249`: **two round Icon Buttons 36** — «More actions» Outline (icon `more`) + «Primary» filled (icon `sms`, = Message provider). «أوقف المزود» folds into the ⋯ menu (menu not drawn). Tabs stay full (4 triggers) on the start side.
- Stats: 2 × 2 grid (`23:12386` Bookings + Sales, `23:12387` Rating + Complaints), each 320 wide.
- Main column becomes full width (656): Card · Provider → Card · Branches → **Card · Latest settlement** moves below them.
- **Card · Contact and Card · Recent activity are not drawn at 768** (dropped).
- EN 768: same structure; branch row 3 description wraps to 2 lines (row 90 high). EN 768 copy not read separately (layer names match EN 1440).

### 6.7 Prototype hints (from design log + frame names)

| Control | Leads to |
|---|---|
| Tabs 1–4 (1440) | the 4 tab frames above (flow «Provider profile · AR/EN · 1440») |
| «راسل المزود» / Message provider | Message provider dialog `26:12218` → toast «Message sent» `26:12333` |
| «أوقف المزود» / Suspend provider | Suspend dialog `25:11738` (destructive) → toast (25:11884–25:12072 range) |
| «عدّل العمولة» / Edit commission | Edit commission dialog `25:11532` → Confirm commission alert `25:11656` → toast |
| «سجل التدقيق» / Audit log (history card) | Not wired in Figma (shows saved toast; audit log = Wave 9) → code: `/settings/audit` filtered to Taiba / commission |
| «شوف العقد» / View contract | not stated in log; nearest drawn viewer = Document view dialog `24:11925` |
| Breadcrumb «مزودو الخدمة» | Providers › Activated list `15:6352` |
| Row ⋯ (reviews, settlements) | not wired (no menu drawn) |
| 768 tabs 2–4 | not wired (no 768 frames) |
| Recent activity ST-1448-26, settlement rows | not wired → code: `/finance/settlements/[id]/statements/[providerId]` |


---

## 7. Providers dialogs and alert dialogs (file A `00DD9W3Jfe3TQPJLWTzfwU`, page 2:3, section `24:11108` «Providers · Overlays»)

Read with get_design_context (AR + EN, every frame below). Copy is word for word. Nothing translated by me.

Shared anatomy (every dialog / alert):
- Card surface, border, radius-xl 14, padding 24, gap 20, Shadow/lg. Header = Text (Title AR/Title 18 semibold + Description AR/Body sm muted) + Close Icon Button 32 (`Icon/nabdi-x`). Close sits at the start-of-reading end: AR on the left of the title, EN on the right.
- Alerts (`Alert · …`) have **no Close button** = AlertDialog. Dialogs have Close = Dialog.
- Footer = Secondary (Outline) + Primary, gap 8, grouped at the **end side** (AR: left edge, primary is the rightmost of the pair; EN: right edge, primary last). Matches the RTL button-order rule.
- Fields = label (AR/Label sm) above DS control, gap 6; field rows of 2 columns gap 16.
- Select triggers show only the chosen value. **No option lists are drawn for any Select** (see gaps).
- Channel and option rows are DS **Choice Row** (Checkbox + label). AR: label then checkbox on the right; EN: checkbox first.

### 7.1 Invite provider — Dialog 512 · AR `24:11317` · EN `28:25583`

Opened by «ادعُ مزود» / "Invite provider" on the Providers page top (and from the Dashboard CTA, cross-page).

| Part | AR | EN |
|---|---|---|
| Title | ادعُ مزود | Invite provider |
| Description | نرسل له رابط التسجيل، ويعبّي بياناته ومستنداته بنفسه. | We send them a sign-up link, and they fill in their details and documents themselves. |
| Row 1 · Select (start col) | نوع المزود = «مستشفى» | Provider type = "Hospital" |
| Row 1 · Select (end col) | المدينة = «الطائف» | City = "Taif" |
| Input (full width) | اسم الجهة = «مستشفى الشفاء الأهلي» | Organisation name = "Al-Shifa Private Hospital" |
| Row 3 · Input (start col) | البريد = `admin@alshifa-hosp.sa` | Contact mobile = `0566 402 118` |
| Row 3 · Input (end col) | جوال المسؤول = `0566 402 118` | Email = `admin@alshifa-hosp.sa` |
| Channels label | أرسل الرابط عبر | Send the link by |
| Channel Choice Rows (reading order), all **checked** | رسالة نصية · واتساب · البريد | SMS · WhatsApp · Email |
| Hint (caption, muted) | الرابط صالح 7 أيام، ونذكّره تلقائي بعد 3 أيام لو ما سجّل. | The link is valid for 7 days, and we remind them automatically after 3 days if they haven’t signed up. |
| Secondary (Outline) | إلغاء | Cancel |
| Primary | أرسل الدعوة | Send invite |

Notes: AR reading order is نوع المزود → المدينة (right to left) and جوال المسؤول → البريد; EN reading order is Provider type → City, Contact mobile → Email. The mobile value carries LRE/PDF marks (`‪…‬`) = LTR inside Arabic. Next: Primary → toast 9.1.

### 7.2 WhatsApp reminder — Dialog 512 · AR `24:11757` · EN `28:25709`

Opened from request PR-0142 (missing documents, «اطلبه» / reminder action).

| Part | AR | EN |
|---|---|---|
| Title | أرسل تذكير واتساب | Send WhatsApp reminder |
| Description | لفيصل الشمري · `0551 908 213` | To Faisal Al-Shammari · 0551 908 213 |
| Field label | الرسالة | Message |
| Textarea (prefilled preview) | هلا فيصل، باقي مستندين عشان نكمّل طلب مجمع عيادات النخبة في نبضي: شهادة الآيبان وهوية المفوّض بالتوقيع. ارفعها من الرابط نفسه، ونراجعها خلال يوم عمل. | Hi Faisal, two documents are left to complete Al-Nokhba Clinics Complex’s request on Nabdi: the IBAN certificate and the signatory’s ID. Upload them from the same link, and we’ll review them within one working day. |
| Choice Row (checked) | أرسل نفس الرسالة بالبريد كمان | Also send the same message by email |
| Secondary (Outline) | إلغاء | Cancel |
| Primary | أرسل التذكير | Send reminder |

The two missing documents named: «شهادة الآيبان» / "IBAN certificate" and «هوية المفوّض بالتوقيع» / "signatory’s ID". Next: Primary → toast 9.2.

### 7.3 Document view — Dialog 720 · AR `24:11925` · EN `28:25756`

Opened by a document row «شوف» / View on PR-0142 (drawn for the Commercial registration).

| Part | AR | EN |
|---|---|---|
| Title | السجل التجاري | Commercial registration |
| Description | مجمع عيادات النخبة · رفعه فيصل الشمري 7 رجب | Al-Nokhba Clinics Complex · uploaded by Faisal Al-Shammari on 7 Rajab |
| Preview box (muted fill, 300 tall, radius-lg, `Icon/document-text` 40) | معاينة الملف · صفحة 1 من 1 | File preview · page 1 of 1 |
| Info row | رقم السجل → `1010734521` | CR number → `1010734521` |
| Info row | الاسم في السجل → شركة النخبة للرعاية الطبية | Name on CR → Al-Nokhba Medical Care Co. |
| Info row | ساري لين → 12 ربيع الأول 1450 | Valid until → 12 Rabi I 1450 |
| Info row | التحقّق التلقائي → الرقم والاسم مطابقين | Automatic check → Number and name match |
| Secondary (Outline) | ارجعه بملاحظة | Return with a note |
| Primary | مطابق | Verified |

Info rows: label muted (start), value medium (end), justify-between, 44 tall (EN 40), no separators drawn. CR number set in Inter (LTR). Next: «مطابق» → toast 9.3. «ارجعه بملاحظة» has no own dialog (see gaps).

### 7.4 Reject request — Dialog 512, destructive · AR `24:12034` · EN `28:25801`

| Part | AR | EN |
|---|---|---|
| Title | ترفض طلب مجمع عيادات النخبة؟ | Reject Al-Nokhba Clinics Complex’s request? |
| Description | نرسل له السبب بالبريد والرسائل النصية، ويقدر يقدّم طلب جديد بعد 30 يوم. | We send the reason by email and SMS. They can apply again after 30 days. |
| Select · السبب / Reason (value shown) | المستندات ما اكتملت خلال 14 يوم | Documents not completed within 14 days |
| Textarea · ملاحظة للمزود / Note to the provider | ذكّرناكم مرتين وما وصلت شهادة الآيبان وهوية المفوّض. نرحّب بطلبكم من جديد لما تجهز. | We reminded you twice and the IBAN certificate and signatory ID didn’t arrive. You’re welcome to apply again when they’re ready. |
| Secondary (Outline) | رجوع | Back |
| Primary (**Destructive**) | ارفض الطلب | Reject request |

Reject reasons list: only the selected value is drawn. Next: → toast 9.4 (log: reject toast → New requests list).

### 7.5 Issue contract — Dialog 720 · AR `24:12148` · EN `28:25848`

Opened by «أصدر العقد» on PR-0143 (docs complete).

| Part | AR | EN |
|---|---|---|
| Title | أصدر العقد | Issue contract |
| Description | صيدلية دار الدواء · `PR-0143` | Dar Al-Dawa Pharmacy · PR-0143 |
| Card group 1 title | بنود العقد | Contract terms |
| Select · القالب / Template | صيدليات · الإصدار 3 | Pharmacies · v3 |
| Input · عمولة طلبات الصيدلية / Pharmacy orders commission | 5% | 5% |
| Hint under commission | من قالب الصيدليات | From the pharmacies template |
| Separator | — | — |
| Select · يبدأ / Starts | من يوم التفعيل | On activation day |
| Select · المدة / Term | سنتين · يتجدد تلقائي | 2 years · auto-renews |
| Card group 2 title | التوقيع | Signing |
| Input · المفوّض بالتوقيع / Signatory | منصور الغامدي | Mansour Al-Ghamdi |
| Input · البريد / Email | `mansour@daraldawa.sa` | `mansour@daraldawa.sa` |
| Separator · Choice Row (checked) | توقيع إلكتروني عبر نفاذ | Electronic signature through Nafath |
| Separator · Choice Row (checked) | يرفع نسخة مختومة بختم المنشأة | Uploads a copy with the company stamp |
| Secondary (Outline) | إلغاء | Cancel |
| Primary | أرسل العقد | Send contract |

Layout: Body = 2 Form/Group cards (card fill, border, radius-xl, px 24 py 20, gap 16), each with a Title-size group heading, field rows of 2 columns, separators between rows. Reading order AR: القالب → عمولة (row 1), يبدأ → المدة (row 2), المفوّض بالتوقيع → البريد; EN the same order. **No NB-CT contract number in the dialog**; NB-CT-1448-0412 appears only after send (on the Contract-sent frame `20:7602`, not part of this section). Next: → toast 9.5 → Contract sent frame.

### 7.6 Activate provider — AlertDialog 440 · AR `25:11314` · EN `28:25969`

| Part | AR | EN |
|---|---|---|
| Title | تفعّل صيدلية دار الدواء؟ | Activate Dar Al-Dawa Pharmacy? |
| Description | يظهر في تطبيق نبضي وموقعه من اليوم ويستقبل الطلبات. أول تسوية له الأحد 18 رجب 1448. | They appear in the Nabdi app and website from today and start receiving orders. Their first settlement is Sunday 18 Rajab 1448. |
| Secondary (Outline) | رجوع | Back |
| Primary | فعّل المزود | Activate provider |

No Gregorian date in the copy. Next: → toast 9.6 → Activated list (PR-0143 «مفعّل اليوم»).

### 7.7 Edit commission — Dialog 512 · AR `25:11532` · EN `28:25993`

Opened from Taiba › Contract & commission.

| Part | AR | EN |
|---|---|---|
| Title | عدّل العمولة | Edit commission |
| Description | مستشفى طيبة · العقد `NB-CT-1447-0021` | Taiba Hospital · contract NB-CT-1447-0021 |
| Select · البند / Item | حجوزات نبضي | Nabdi bookings |
| Input **Disabled** · العمولة الحالية / Current commission | 10% | 10% |
| Input · العمولة الجديدة / New commission | 9% | 9% |
| Date Field · يطبّق من / Applies from (`Icon/calendar-1`) | 1 شعبان 1448 | 1 Shaaban 1448 |
| Hint under date (Gregorian + scope) | 9 يناير 2027 · على المدفوعات الجديدة بس | 9 Jan 2027 · new payments only |
| Reason — **Textarea** (not a Select) · السبب / Reason | تخفيض متفق عليه مقابل زيادة الحجوزات في فرع الشوقية. | Agreed reduction in return for more bookings at the Al Shawqiyah branch. |
| Alert Info (inline, info-soft, `Icon/info-circle`) | الحجوزات المدفوعة قبل 1 شعبان تبقى على 10%. التغيير يتسجّل في سجل التدقيق باسمك. | Bookings paid before 1 Shaaban stay at 10%. The change is logged in the audit log under your name. |
| Secondary (Outline) | إلغاء | Cancel |
| Primary | راجع التغيير | Review change |

Reading order: العمولة الحالية (right) → العمولة الجديدة; EN Current → New. Item options not drawn. Next: «راجع التغيير» → 7.8.

### 7.8 Confirm commission — AlertDialog 440 · AR `25:11656` · EN `28:26080`

| Part | AR | EN |
|---|---|---|
| Title | تأكّد تغيير العمولة | Confirm commission change |
| Description | حجوزات نبضي لمستشفى طيبة من 10% إلى 9%، من 1 شعبان 1448. يطبّق على المدفوعات الجديدة بس، ويتسجّل في سجل التدقيق. | Nabdi bookings for Taiba Hospital from 10% to 9%, from 1 Shaaban 1448. Applies to new payments only and is logged in the audit log. |
| Secondary (Outline) | رجوع | Back |
| Primary | أكّد التغيير | Confirm change |

**No «شوف سجل التدقيق» link is drawn** in this alert (the audit log is only mentioned in text). Next: → toast 9.7 → Contract tab with history.

### 7.9 Suspend provider — Dialog 512, destructive · AR `25:11738` · EN `28:26104`

| Part | AR | EN |
|---|---|---|
| Title | توقف مستشفى طيبة؟ | Suspend Taiba Hospital? |
| Description | يختفي من تطبيق نبضي وما يستقبل حجوزات جديدة. الحجوزات المؤكدة (38 حجز) تبقى، والتسويات المستحقة تتحوّل في موعدها. | They disappear from the Nabdi app and stop receiving new bookings. Confirmed bookings (38) stay, and due settlements are paid on time. |
| Select · السبب / Reason (value shown) | ترخيص وزارة الصحة منتهي | Ministry of Health licence expired |
| Textarea · ملاحظة للمزود / Note to the provider | ارفعوا الترخيص المجدّد من بوابة المزود، ونرجّع حسابكم خلال يوم عمل. | Upload the renewed licence from the provider portal and we’ll restore your account within one working day. |
| Hint (caption) | نبلغه بالبريد والرسائل النصية، ويتسجّل الإيقاف في سجل التدقيق. | We notify them by email and SMS, and the suspension is logged in the audit log. |
| Secondary (Outline) | رجوع | Back |
| Primary (**Destructive**) | أوقف المزود | Suspend provider |

Suspend reasons list: only the selected value drawn. Next: → toast 9.8.

### 7.10 Message provider — Dialog 512 · AR `26:12218` · EN `28:26148`

Opened from the Taiba profile.

| Part | AR | EN |
|---|---|---|
| Title | راسل المزود | Message provider |
| Description | مستشفى طيبة · د. عبدالله بخاري | Taiba Hospital · Dr. Abdullah Bukhari |
| Input · الموضوع / Subject | إغلاق فرع النسيم مؤقتًا | Al Naseem branch temporary closure |
| Textarea · الرسالة / Message | هلا دكتور عبدالله، لاحظنا إن فرع النسيم مقفل لين 12 رجب. نبي نتأكد إن الحجوزات المؤكدة فيه انتقلت لفرع العزيزية وتواصلتوا مع المرضى. | Hi Dr. Abdullah, we noticed Al Naseem branch is closed until 12 Rajab. We want to make sure its confirmed bookings moved to Al Aziziyah and that patients were contacted. |
| Channels label | أرسلها عبر | Send by |
| Channel Choice Rows (reading order) | بوابة المزود ✓ · البريد ✓ · رسالة نصية ☐ | Provider portal ✓ · Email ✓ · SMS ☐ |
| Secondary (Outline) | إلغاء | Cancel |
| Primary | أرسل الرسالة | Send message |

Channels = portal + email + SMS (no WhatsApp drawn here). SMS **unchecked** in the drawing. Next: → toast 9.10.


---

## 8. List states

### 8.1 Loading (AR 23:9550 · EN 28:22628) — AFTER_TIMEOUT → New

- Same page top as New (tab 1 «طلبات جديدة» active, Export + Invite live, Filter Bar live).
- Result-count line: «جاري التحميل…» / "Loading…".
- Stat skeletons: 4 Skeleton cards (3 bars each) in the stats row (23:11924).
- Table skeleton: 6 rows × 6 bars (23:11949).
- No copy beyond the count line.

### 8.2 Error (AR 23:10273 · EN 28:23458)

- Same page top, tab 1 active. Result-count line «—» / "—". **No Stat Cards.**
- Error card (23:10720) with DS Empty (icon `danger` in the icon wrap):

| Part | AR | EN |
|---|---|---|
| Title | ما قدرنا نحمّل قائمة المزودين | We couldn’t load the providers list |
| Body | صار خلل في الاتصال. بياناتك سليمة، جرّب مرة ثانية بعد شوي. | There was a connection problem. Your data is safe. Try again in a moment. |
| Button (Outline, icon `refresh`) | جرّب مرة ثانية | Try again |

### 8.3 Suspended empty 768 (AR 23:11370 · EN 28:24950)

- Breadcrumb «الرئيسية › مزودو الخدمة» / "Home › Providers"; tab «موقوفون» / "Suspended" active.
- Page actions: round ⋯ + round Primary (Invite). Filter Bar: Search + Filters icon button. Stats 2 × 2.
- Empty card (DS Empty): «ما فيه مزود موقوف» · «لما توقف مزود يظهر هنا مع سبب الإيقاف وتاريخه، وتقدر ترجّعه من هنا.» · Outline «شوف المفعّلين» / EN "No suspended providers" · "When you suspend a provider, they show here with the reason and date, and you can reactivate them from here." · "See activated providers". Button → Activated tab.

---


---

## 9. Providers toasts — Sonner toast 360 wide (AR frames `25:11884`–`26:12333`, EN `28:26230`–`28:26407`)

Anatomy: Title (Label sm) + description (Caption muted) + round soft icon wrap. AR icon on the right, EN on the left. Description in every one.

| # | Follows | AR id | EN id | Tone / icon | AR title · description | EN title · description |
|---|---|---|---|---|---|---|
| 9.1 | 7.1 Send invite | `25:11884` | `28:26230` | success · `tick-circle` | أرسلنا الدعوة لمستشفى الشفاء الأهلي · بالرسائل النصية وواتساب والبريد | Invite sent to Al-Shifa Private Hospital · By SMS, WhatsApp and email |
| 9.2 | 7.2 Send reminder | `25:11906` | `28:26257` | success · `tick-circle` | أرسلنا التذكير لفيصل الشمري · بواتساب والبريد | Reminder sent to Faisal Al-Shammari · By WhatsApp and email |
| 9.3 | 7.3 Verified | `25:11928` | `28:26273` | success · `tick-circle` | علّمنا السجل التجاري مطابق · باقي مستندين | Commercial registration marked verified · 2 documents left |
| 9.4 | 7.4 Reject request | `25:11956` | `28:26289` | info · `info-circle` | رفضنا طلب مجمع عيادات النخبة · أرسلنا له السبب بالبريد والرسائل النصية | Al-Nokhba Clinics Complex’s request rejected · We sent the reason by email and SMS |
| 9.5 | 7.5 Send contract | `25:11978` | `28:26316` | success · `tick-circle` | أرسلنا العقد لمنصور الغامدي · يوقّعه عبر نفاذ ويرفع النسخة المختومة | Contract sent to Mansour Al-Ghamdi · They sign through Nafath and upload the stamped copy |
| 9.6 | 7.6 Activate provider | `25:12000` | `28:26332` | success · `tick-circle` | فعّلنا صيدلية دار الدواء · يظهر في التطبيق الحين | Dar Al-Dawa Pharmacy activated · They show in the app now |
| 9.7 | 7.8 Confirm change | `25:12022` | `28:26348` | success · `tick-circle` | حفظنا العمولة الجديدة · 9% من 1 شعبان 1448 · في سجل التدقيق | New commission saved · 9% from 1 Shaaban 1448 · in the audit log |
| 9.8 | 7.9 Suspend provider | `25:12050` | `28:26364` | warning · `danger` | أوقفنا مستشفى طيبة · أبلغناه بالبريد والرسائل النصية | Taiba Hospital suspended · We notified them by email and SMS |
| 9.9 | «صدّر» / Export on the list | `25:12072` | `28:26391` | success · `tick-circle` | جهّزنا ملف المزودين · `providers-1448-07-08.xlsx` | Providers file ready · providers-1448-07-08.xlsx |
| 9.10 | 7.10 Send message | `26:12333` | `28:26407` | success · `tick-circle` | أرسلنا رسالتك لمستشفى طيبة · في بوابة المزود والبريد | Message sent to Taiba Hospital · In the provider portal and by email |

DS Toast note (component 25:11790): bottom-end on desktop, top on mobile, 5 s; errors stay until dismissed; optional single action. No toast has an action button drawn.

---

## 10. Conflicts: Figma vs brief (Figma wins)

### Auth (§6h)
1. Forgot password step 2 timer reads **0:52** («رمز جديد بعد 0:52» / "New code in 0:52"); Verify shows 0:45. Treat 0:52 as a mid-countdown snapshot; start every countdown at 0:45 (`9:6126`).
2. Forgot step 2 has «ما وصلني الرمز» / "I didn’t get a code" instead of a send-to-email link (that link exists only on Verify `9:5012`).
3. Wrong code (`9:9356`) adds a rule the brief lacks: «باقي لك محاولتين، وبعدها نرسل رمز جديد» = count wrong codes (2 left) and auto-send a new code after that (toast New code `9:10510`).
4. Locked (`9:8996`) has no timer component: the minutes left live in the alert text («جرّب بعد 14 دقيقة») — compute the number from the lock time.
5. Remember-email checkbox is drawn **checked** by default; Figma's sample code is 482916 (brief: any code but `000000`).

### Providers list + PR-0142 (§6d)
6. Docs column reads «6 من 6» / "6 of 6" (not 6/6); request dates carry the year («6 رجب 1448») — corrects WAVE1_MAP §6.
7. PR-0142 document rows have **no Return-with-note button**: rows show «شوف» (received) / «اطلبه» (missing). «ارجعه بملاحظة» lives only in the Document view dialog `24:11925`.
8. PR-0142 Activity says the past reminder went by SMS («أرسلنا تذكير برسالة نصية»); the page action is a WhatsApp reminder. Keep both (seeded past = SMS, new = WhatsApp).
9. Disabled «أصدر العقد» has **no tooltip**; the Warning Alert explains why (data rule, not a role rule).
10. PR-0142 suggested commission is **10%** (template «مجمعات طبية · الإصدار 4»); the 5% sample belongs to PR-0143.

### PR-0143 (§6d)
11. "Mark signed & stamped" is drawn as «اعتمد التوقيع والختم» / "Approve signature & stamp".
12. Signed-contract row says 2:31 pm, Activity says 2:35 pm — both drawn, keep both.
13. From Contract sent on, the first two Activity entries lose their detail lines («من موقع نبضي», «راجعها سلطان العنزي»).
14. The commission side card shows in all 3 states, also before the contract is issued.

### Taiba profile (§6b / §6c / §6a)
15. Commission history has **no 9% from 1 Shaaban row**: the frame is the state before the change. Code adds that row (scheduled) after Edit → Confirm.
16. Settlements tab shows ST-1448-27 = 1–7 Rajab, **Scheduled**, paid Sun 11 Rajab; brief: ST-1448-27 transferred and ST-1448-28 (4–10 Rajab) open, paid 11 Rajab. Figma wins on screen; coder must reconcile with the Finance seed (report it).
17. Taiba weekly sales 27,840 with net 27,840 − 2,784 − 696 = 24,360 (no VAT lines); brief's Taiba ST-1448-28 statement is 214,600 → 181,951.25 with VAT on commission and fees.
18. Commission card has home care 12% and lab 8% — not in brief §6c.
19. History row author «فهد القحطاني · مدير المالية» / "Fahad Al-Qahtani · Finance manager" is not a seeded admin (brief: Hind Al-Salem, role «المدير المالي»).
20. Settlements stat «مبيعات الشهر» / "Sales this month" has a one-week caption (1–7 Rajab).
21. AR badge «تتحوّل الأحد 11 رجب» (future) vs EN "Paid Sunday 11 Rajab" (past) — both as drawn.
22. «أوقف المزود» on the page top is **Outline** (lock icon), not Destructive; the Suspend dialog's primary is destructive. «عدّل العمولة» is not on the page top but inside the Current commission card (Contract tab).

### Overlays (§6b / §6d / §6g)
23. Edit commission has **one reason Textarea**, no reason Select and no separate note (§6b says Select + Textarea).
24. Confirm commission alert has **no «شوف سجل التدقيق» link** (text only «ويتسجّل في سجل التدقيق»); toast has no action. §5d asks code to wire audit links — add as a Link only if the brief's rule is kept (report).
25. Issue contract dialog shows no NB-CT number; Starts and Term are Selects («من يوم التفعيل», «سنتين · يتجدد تلقائي»); commission labelled «عمولة طلبات الصيدلية», hint «من قالب الصيدليات».
26. Channels differ per dialog (§6g): Invite = SMS · WhatsApp · Email (no portal); Reminder = WhatsApp + email checkbox; Message provider = portal · email · SMS (SMS unchecked); Reject / Suspend = email + SMS in copy only, no channel controls.
27. Activation alert has only the Hijri date «الأحد 18 رجب 1448» (no Gregorian line).

## 11. Gaps (needed by the flows, not drawn — fill with DS parts, report new copy)

Auth
- No resend state when the 0:45 timer ends (proposal: the timer row becomes Link «أرسل رمز جديد» / "Send a new code" — new copy).
- No locked state for the code step; no 768 for any state.
- No unmet password-rule state and no "passwords don't match" error; no empty/invalid email error; no placeholders.
- No loading state on «أرسل الرمز» / «احفظ كلمة المرور» (reuse the Signing-in spinner pattern).
- Verify primary icon not named in the output (likely shield-tick per part B).

Providers
- Row ⋯ menus on all tables (lists, reviews, settlements): reuse the banner row-menu pattern (C `1005:4051`).
- Waiting-for-contract rows: no destination; use the PR-0143 Contract-sent layout `20:7602` with the row's data.
- 768: page-top ⋯ menu content, "Filters (3)" Bottom Sheet, profile tabs 2–4, PR-0143 768.
- No option lists for any Select (invite type/city, reject reasons, template, starts, term, commission item, suspend reasons) — only the chosen value is drawn; option sets are new copy.
- «ارجعه بملاحظة» has no own dialog/toast; Document view drawn only for the CR (other 5 docs reuse it).
- No contract viewer behind «شوف العقد» (PR-0143 + Taiba) — nearest: Document view `24:11925`.
- No confirm and no toast for «اعتمد التوقيع والختم»; no contract-specific WhatsApp reminder.
- No reactivate (unsuspend) alert/toast, though the Suspended empty state says «وتقدر ترجّعه من هنا».
- No error/invalid states in dialogs; no disabled-channel-with-reason state (§6g).
- No Hide-review dialog (mentioned by the Reviews privacy note).
- Profile tables: no filters / Show more drawn.
- Prototype links were not read directly (get_interaction_context is outside the allowed tools); every "leads to" line comes from the design log, brief and frame names.

## 12. Frames not read

- Auth 768: `9:5600`, `9:6834`, `9:7020` and all EN 768 (`11:7712`, `11:7907`, `11:8748`, `11:8929`, `11:9126`) — layout taken from `9:5402` / `9:7227` metadata.
- Auth EN states: only the changed parts were read (alerts, buttons, Wrong-code body); EN red password input (Wrong password), disabled fields (Locked) and fields (Password changed) not read — same layer structure as AR.
- Session expired `9:7447` / `11:9343` — already in WAVE1_MAP §2 (skipped).
- Providers EN 768 lists `27:14735` / `27:15468` / `27:16146`; PR-0142 EN 768 `28:14858`; AR Suspended 1440 `23:10780` (in WAVE1_MAP §4.1); Taiba EN 768 `28:21980` copy (metadata only).
- Overlay captions (AR `24:11693`…`26:12300`, EN `29:19415`–`29:19434`) — labels only.
- Shell (sidebar/header) on every Providers frame — mapped in WAVE1_MAP §0.

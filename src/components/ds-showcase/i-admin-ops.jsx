'use client'

// Showcase I — Operations: SLA badge, ticket thread, activity timeline, matrices, Noof, section nav, send-to-user
// (brief §5a, §6e, §6g; docs/WAVE0_MAP.md §12, §13, §16, §19, §20, §22). Product copy below is word for word from
// Figma (B 1007:3656 / 1014:14128, 1007:4890 / 1014:15629, 1004:2858 / 1014:12145; A 46:5114 / 53:10455,
// 39:12530 / 42:29795; C 1007:55 / 1015:9449, 1022:1877 / 1025:12103, 1022:2271 / 1025:12763; B 1025:55 / 1036:6768).
// Demo labels (state captions) are showcase text, not product copy.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { primaryRightmost } from '@/lib/reading-order'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Icon } from '@/components/icons'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { IconTile } from '@/components/portal/icon-tile'
import { SectionNav } from '@/components/portal/section-nav'
import {
  ActivityTimelineCard,
  ChannelChoices,
  EscalationAlert,
  HandoverAlert,
  NoofConversation,
  SendToUserDialog,
  SlaBadge,
  TicketStatusBadges,
  TicketThread,
  defaultUserChannels,
  useUserChannels,
} from '@/components/portal/compositions/ops'
import { NotificationMatrix, RolesMatrix } from '@/components/portal/compositions/records'

const B = (s) => <bdi dir="ltr">{s}</bdi>

/* ---------- Figma sample data ---------- */

const T2304 = {
  title: { ar: 'طلب صيدلية وصل ناقص', en: 'Pharmacy order arrived incomplete' },
  sub: { ar: 'نورة العتيبي · فتحتها 6 رجب · 8:02 م', en: 'Noura Al-Otaibi · opened 6 Rajab · 8:02 pm' },
  classLabel: { ar: 'المزود', en: 'Provider' },
  messages: [
    { id: 1, kind: 'user', initials: { ar: 'نع', en: 'NO' }, name: { ar: 'نورة العتيبي', en: 'Noura Al-Otaibi' }, meta: { ar: 'المستخدمة · من التطبيق · 6 رجب 8:02 م', en: 'User · from the app · 6 Rajab 8:02 pm' }, body: { ar: 'الطلب وصل بدون الكريم المرطب، والمبلغ انخصم كامل.', en: 'The order came without the moisturising cream, and she was charged in full.' } },
    { id: 2, kind: 'noof', initials: { ar: 'نف', en: 'NF' }, name: { ar: 'نوف', en: 'Noof' }, meta: { ar: 'تلقائي · 6 رجب 8:02 م', en: 'Automatic · 6 Rajab 8:02 pm' }, body: { ar: 'صنّفت التذكرة على المزود (صيدليات الريحان) وحوّلتها للدعم.', en: 'I classed this ticket as Provider (Al Rayhan Pharmacies) and passed it to support.' } },
    { id: 3, kind: 'note', initials: { ar: 'سع', en: 'SA' }, name: { ar: 'سارة العنزي', en: 'Sara Al-Anazi' }, meta: { ar: 'الدعم · 7 رجب 10:15 ص', en: 'Support · 7 Rajab 10:15 am' }, body: { ar: 'كلّمت الصيدلية، الكريم خلص من فرع الياسمين. بنرجّع قيمته لنورة على حساب الصيدلية.', en: 'I called the pharmacy: the cream ran out at the Al Yasmin branch. We’ll refund it to Noura, charged to the pharmacy.' } },
    { id: 4, kind: 'provider', initials: { ar: 'صر', en: 'AR' }, name: { ar: 'صيدليات الريحان الطبية', en: 'Al Rayhan Pharmacies' }, meta: { ar: 'المزود · 7 رجب 11:30 ص', en: 'Provider · 7 Rajab 11:30 am' }, body: { ar: 'نعتذر، الصنف خلص من الفرع. نتحمّل قيمته.', en: 'Sorry, the item ran out at the branch. We’ll cover its cost.' } },
  ],
  trail: [
    { key: 1, state: 'done', title: { ar: 'فتحتها نورة من التطبيق', en: 'Opened by Noura in the app' }, desc: { ar: '6 رجب · 8:02 م', en: '6 Rajab · 8:02 pm' } },
    { key: 2, state: 'done', title: { ar: 'صنّفتها نوف: المزود', en: 'Classed by Noof: Provider' }, desc: { ar: 'تلقائي', en: 'Automatic' } },
    { key: 3, state: 'done', title: { ar: 'استلمتها سارة العنزي', en: 'Taken by Sara Al-Anazi' }, desc: { ar: '7 رجب · 10:10 ص · الدعم', en: '7 Rajab · 10:10 am · Support' } },
    { key: 4, state: 'current', title: { ar: 'باقي 5 ساعات على الرد', en: '5 hours left to reply' }, desc: { ar: 'ينتهي 8 رجب · 8:02 م', en: 'Ends 8 Rajab · 8:02 pm' } },
    { key: 5, state: 'future', title: { ar: 'تتصعّد لنوال الحربي', en: 'Escalates to Nawal Al-Harbi' }, desc: { ar: 'لو ما انحلّت في الوقت', en: 'If not resolved in time' } },
  ],
}

const T2309 = {
  title: { ar: 'الشحنة متأخرة يومين', en: 'Order two days late' },
  sub: { ar: 'ريما الشهري · فتحتها 7 رجب · 2:40 م', en: 'Reema Al-Shehri · opened 7 Rajab · 2:40 pm' },
  classLabel: { ar: 'الشحن', en: 'Shipping' },
  alert: {
    ar: 'خلص وقت الرد قبل 40 دقيقة، فصعّدناها تلقائي لعبدالله القحطاني قائد العمليات، وأبلغنا فهد الشمري.',
    en: 'Response time ran out 40 minutes ago, so we escalated it to Abdullah Al-Qahtani, operations lead, and told Fahad Al-Shammari.',
  },
  messages: [
    { id: 1, kind: 'user', initials: { ar: 'رش', en: 'RS' }, name: { ar: 'ريما الشهري', en: 'Reema Al-Shehri' }, meta: { ar: 'المستخدمة · واتساب · 7 رجب 2:40 م', en: 'User · WhatsApp · 7 Rajab 2:40 pm' }, body: { ar: 'طلبي من دار الدواء لليوم ما وصل، وكان المفروض يوصل أمس.', en: 'My order from Dar Al-Dawa still hasn’t arrived. It was due yesterday.' } },
    { id: 2, kind: 'noof', initials: { ar: 'نف', en: 'NF' }, name: { ar: 'نوف', en: 'Noof' }, meta: { ar: 'تلقائي · 7 رجب 2:41 م', en: 'Automatic · 7 Rajab 2:41 pm' }, body: { ar: 'صنّفت التذكرة على الشحن (OTO) وحوّلتها للعمليات.', en: 'I classed this ticket as Shipping (OTO) and passed it to operations.' } },
  ],
  trail: [
    { key: 1, state: 'done', title: { ar: 'فتحتها ريما من واتساب', en: 'Opened by Reema on WhatsApp' }, desc: { ar: '7 رجب · 2:40 م', en: '7 Rajab · 2:40 pm' } },
    { key: 2, state: 'done', title: { ar: 'صنّفتها نوف: الشحن', en: 'Classed by Noof: Shipping' }, desc: { ar: 'تلقائي', en: 'Automatic' } },
    { key: 3, state: 'done', title: { ar: 'استلمها فهد الشمري', en: 'Taken by Fahad Al-Shammari' }, desc: { ar: '7 رجب · 3:05 م · العمليات', en: '7 Rajab · 3:05 pm · Operations' } },
    { key: 4, state: 'done', title: { ar: 'خلص وقت الرد', en: 'Response time ran out' }, desc: { ar: '8 رجب · 2:40 م', en: '8 Rajab · 2:40 pm' } },
    { key: 5, state: 'current', title: { ar: 'تصعّدت لعبدالله القحطاني', en: 'Escalated to Abdullah Al-Qahtani' }, desc: { ar: 'تلقائي · 8 رجب 2:40 م', en: 'Automatic · 8 Rajab 2:40 pm' } },
  ],
}

const BK_ACTIVITY = [
  { key: 1, state: 'done', title: { ar: 'حجز من التطبيق', en: 'Booked in the app' }, desc: { ar: '3 رجب · 9:12 م', en: '3 Rajab · 9:12 pm' } },
  { key: 2, state: 'done', title: { ar: 'دفع بمدى', en: 'Paid with mada' }, desc: { ar: '3 رجب · 9:13 م', en: '3 Rajab · 9:13 pm' } },
  { key: 3, state: 'done', title: { ar: 'ألغاه المزود', en: 'Cancelled by provider' }, desc: { ar: '7 رجب · 2:10 م · الطبيب اعتذر', en: '7 Rajab · 2:10 pm · doctor unavailable' } },
  { key: 4, state: 'done', title: { ar: 'رجّعنا المبلغ تلقائي', en: 'Refunded automatically' }, desc: { ar: <>7 رجب · 2:11 م · {B('RF-0908')}</>, en: '7 Rajab · 2:11 pm · RF-0908' } },
  { key: 5, state: 'done', title: { ar: 'أبلغنا المريض', en: 'Patient notified' }, desc: { ar: 'برسالة نصية وواتساب', en: 'By SMS and WhatsApp' } },
]
const BK_ALERT = {
  ar: 'المزود ألغى الموعد، فرجّعنا المبلغ كامل تلقائي. هذا أول مستوى في سلّم الاسترداد وما يحتاج موافقة.',
  en: 'The provider cancelled, so we refunded the full amount automatically. This is level 1 of the refund ladder and needs no approval.',
}

const NF_MESSAGES = [
  { id: 1, from: 'user', body: { ar: 'السلام عليكم، انخصم مبلغ الحجز مرتين من بطاقتي', en: 'Hi, the booking amount was charged twice on my card' }, meta: { ar: 'منيرة · 9:26 ص', en: 'Munira · 9:26 am' } },
  { id: 2, from: 'noof', body: { ar: <>هلا منيرة، شيّكت على حجزك {B('BK-48390')}: فيه عملية وحدة ناجحة بـ 350 ر.س، والثانية معلّقة من البنك وترجع خلال 3 أيام عمل.</>, en: 'Hi Munira, I checked booking BK-48390: one payment of SAR 350 went through, and the second is on hold at the bank and returns within 3 working days.' }, meta: { ar: 'نوف · 9:26 ص', en: 'Noof · 9:26 am' } },
  { id: 3, from: 'user', body: { ar: 'بس أنا أشوفها مخصومة مو معلّقة، أبي أكلم أحد', en: 'But I see it taken, not on hold. I want to talk to someone' }, meta: { ar: 'منيرة · 9:37 ص', en: 'Munira · 9:37 am' } },
  { id: 4, from: 'noof', body: { ar: 'أكيد، حوّلتك لفريق نبضي. بيرد عليك موظف خلال دقائق هنا في واتساب.', en: 'Sure, I have passed you to the Nabdi team. Someone will reply here on WhatsApp within minutes.' }, meta: { ar: 'نوف · 9:38 ص', en: 'Noof · 9:38 am' } },
]
const NF_STAFF = {
  id: 5,
  from: 'staff',
  body: { ar: 'هلا منيرة، معك ريم من فريق نبضي. شيّكت مع البنك والمبلغ الثاني بيرجع لبطاقتك، وفتحت لك تذكرة نتابعها.', en: 'Hi Munira, this is Reem from the Nabdi team. I checked with the bank: the second amount will go back to your card, and I opened a ticket to follow it.' },
  meta: { ar: 'ريم · 9:41 ص', en: 'Reem · 9:41 am' },
}

const SUPPLY_NAV = [
  { key: 'overview', icon: 'category', label: { ar: 'نظرة عامة', en: 'Overview' } },
  { key: 'facilities', icon: 'hospital', label: { ar: 'المنشآت', en: 'Facilities' } },
  { key: 'suppliers', icon: 'box', label: { ar: 'المزوّدون', en: 'Suppliers' }, count: 2 },
  { key: 'orders', icon: 'receipt-2', label: { ar: 'الطلبات', en: 'Orders' } },
  { key: 'disputes', icon: 'danger', label: { ar: 'النزاعات والمرتجعات', en: 'Disputes & returns' }, count: 1 },
  { key: 'commissions', icon: 'percentage-square', label: { ar: 'العمولات والتسويات', en: 'Commissions' } },
  { key: 'catalogue', icon: 'document-text', label: { ar: 'الكتالوج الموحّد', en: 'Unified catalogue' }, count: 3 },
  { key: 'noof', icon: 'message-text', label: { ar: 'نوف للتوريد', en: 'Noof for Supply' } },
]
const SETTINGS_NAV = [
  { key: 'team', icon: 'profile-2-user', label: { ar: 'فريق الإدارة', en: 'Admin team' } },
  { key: 'roles', icon: 'shield-tick', label: { ar: 'الأدوار والصلاحيات', en: 'Roles & permissions' } },
  { key: 'audit', icon: 'document-text', label: { ar: 'سجل التدقيق', en: 'Audit log' } },
  { key: 'cities', icon: 'location', label: { ar: 'المدن والتخصصات', en: 'Cities & specialties' } },
  { key: 'vat', icon: 'receipt-2', label: { ar: 'الضريبة والفواتير', en: 'VAT & invoices' } },
  { key: 'integrations', icon: 'link', label: { ar: 'الربط', en: 'Integrations' } },
]

// Fictional demo contacts (masked on screen).
const NOURA = { mobile: '0551240417', email: 'noura.o@mail.com', hasApp: true }
const NO_EMAIL = { mobile: '0551240417', hasApp: true }
const NO_WHATSAPP = { mobile: '0551240417', whatsapp: false, email: 'noura.o@mail.com', hasApp: false }

/* ---------- helpers ---------- */

const isPair = (v) => v && typeof v === 'object' && !React.isValidElement(v) && 'ar' in v
const localize = (L, list) => list.map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, isPair(v) ? L(v) : v])))

function TicketHeader({ data, status }) {
  const L = useL()
  return (
    <Card className="gap-1 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <IconTile icon="message-question" />
          <div className="flex min-w-0 flex-col">
            <span className="type-title text-foreground">{L(data.title)}</span>
            <span className="type-body-sm text-muted-foreground">{L(data.sub)}</span>
          </div>
        </div>
        <TicketStatusBadges status={status} classLabel={L(data.classLabel)} />
      </div>
    </Card>
  )
}

function ChannelsDemo({ contacts, label }) {
  const channels = useUserChannels(contacts)
  const [value, setValue] = React.useState(() => defaultUserChannels(channels))
  return (
    <Demo label={label} className="block">
      <Card className="max-w-[640px] md:p-6">
        <ChannelChoices channels={channels} value={value} onChange={setValue} />
      </Card>
    </Demo>
  )
}

/* ---------- showcase ---------- */

export function ShowcaseI() {
  const L = useL()
  const locale = useLocale()
  const tSend = useTranslations('portal.ops.send')
  const [nav1, setNav1] = React.useState('overview')
  const [nav2, setNav2] = React.useState('roles')
  const [sent, setSent] = React.useState(null)
  const [noofTaken, setNoofTaken] = React.useState([...NF_MESSAGES, NF_STAFF])

  return (
    <>
      <Section id="ops-sla" title="SLA badge" figma="C/B 1003:4640 · B 1007:4890" code="src/components/portal/compositions/ops/sla-badge.jsx">
        <Demo label={L({ ar: 'DS Badge من الدقائق الباقية: متأخرة · أقل من 6 ساعات · في الوقت', en: 'DS Badge from minutes left: over · under 6 h · on time' })}>
          <SlaBadge minutesLeft={-40} />
          <SlaBadge minutesLeft={300} />
          <SlaBadge minutesLeft={540} />
          <SlaBadge minutesLeft={1440} />
        </Demo>
        <Demo label={L({ ar: 'حالات إضافية: دقيقتين · 3 ساعات تأخير · يومين', en: 'Extra states: 2 min · 3 h over · 2 days' })}>
          <SlaBadge minutesLeft={2} />
          <SlaBadge minutesLeft={-180} />
          <SlaBadge minutesLeft={2880} />
        </Demo>
      </Section>

      <Section id="ops-ticket" title="Ticket thread + reply composer" figma="B 1007:3656 / 1014:14128 · 1007:4890 / 1014:15629" code="src/components/portal/compositions/ops/ticket-thread.jsx">
        <Demo label={L({ ar: 'NB-T-2304 · مفتوحة، فيها ملاحظة داخلية والرد', en: 'NB-T-2304 · open, with an internal note and the reply' })} className="block">
          <div className="flex max-w-[760px] flex-col gap-4">
            <TicketHeader data={T2304} status="open" />
            <TicketThread messages={localize(L, T2304.messages)} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'NB-T-2309 · متصعّدة', en: 'NB-T-2309 · escalated' })} className="block">
          <div className="flex max-w-[760px] flex-col gap-4">
            <TicketHeader data={T2309} status="escalated" />
            <EscalationAlert>{L(T2309.alert)}</EscalationAlert>
            <TicketThread messages={localize(L, T2309.messages)} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'بدون رد (للقراءة بس)', en: 'Read-only (no composer)' })} className="block">
          <TicketThread className="max-w-[760px]" messages={localize(L, T2304.messages).slice(0, 2)} composer={false} />
        </Demo>
      </Section>

      <Section id="ops-timeline" title="Activity timeline (24 px icon dots)" figma="B 1007:3656 · 1007:4890 · 1004:2858 / 1014:12145" code="src/components/portal/compositions/ops/activity-timeline.jsx">
        <div className="grid items-stretch gap-4 md:grid-cols-3">
          <ActivityTimelineCard title={L({ ar: 'مسار التذكرة', en: 'Ticket trail' })} steps={localize(L, T2304.trail)} />
          <ActivityTimelineCard title={L({ ar: 'مسار التذكرة', en: 'Ticket trail' })} steps={localize(L, T2309.trail)} />
          <ActivityTimelineCard
            title={L({ ar: 'السجل', en: 'Activity' })}
            steps={localize(L, BK_ACTIVITY)}
            footer={
              <Alert variant="info">
                <AlertDescription>{L(BK_ALERT)}</AlertDescription>
              </Alert>
            }
          />
        </div>
      </Section>

      <Section id="ops-roles" title="Roles matrix (text cells)" figma="A 46:5114 / 53:10455" code="src/components/portal/compositions/records/roles-matrix.jsx">
        <Demo label={L({ ar: 'تتعدّل: اضغط أي خانة · عمود المشرف العام مقفول', en: 'Editable: select any cell · super admin column locked' })} className="block">
          <RolesMatrix editable />
        </Demo>
        <Demo label={L({ ar: 'للقراءة بس (دور ما يقدر يعدّل)', en: 'Read-only (role without edit rights)' })} className="block">
          <RolesMatrix note={null} />
        </Demo>
      </Section>

      <Section id="ops-notifications" title="Notification matrix" figma="C 1007:55 / 1015:9449" code="src/components/portal/compositions/records/notification-matrix.jsx">
        <Alert variant="info">
          <AlertDescription>
            {L({ ar: 'رسائل المريض ما تطلع بالتطبيق لحاله: لازم معها رسالة نصية أو واتساب.', en: 'Patient messages never go by the app alone: SMS or WhatsApp always goes with them.' })}
          </AlertDescription>
        </Alert>
        <Demo label={L({ ar: 'صفوف المريض: آخر قناة نصية مقفولة مع تلميح', en: 'Patient rows: the last text channel is locked with a tooltip' })} className="block">
          <NotificationMatrix />
        </Demo>
      </Section>

      <Section id="ops-noof" title="Noof conversation" figma="C 1022:1877 / 1025:12103 · 1022:2271 / 1025:12763" code="src/components/portal/compositions/ops/noof-conversation.jsx">
        <Demo label={L({ ar: 'تنتظر موظف (11 دقيقة)', en: 'Waiting for staff (11 min)' })} className="block">
          <div className="flex max-w-[736px] flex-col gap-4">
            <HandoverAlert state="waiting" reason={L({ ar: 'شكوى دفع', en: 'a payment complaint' })} minutes={11} />
            <NoofConversation messages={localize(L, NF_MESSAGES)} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'بعد «خذ المحادثة»: نوف واقفة والرد على واتساب', en: 'After "Take over": Noof paused, replies go by WhatsApp' })} className="block">
          <div className="flex max-w-[736px] flex-col gap-4">
            <HandoverAlert state="taken" name={L({ ar: 'منيرة', en: 'Munira' })} />
            <NoofConversation
              takenOver
              messages={localize(L, noofTaken)}
              composerProps={{
                onSend: (text) => setNoofTaken((m) => [...m, { id: m.length + 1, from: 'staff', body: text, meta: L({ ar: 'ريم', en: 'Reem' }) }]),
              }}
            />
          </div>
        </Demo>
      </Section>

      <Section id="ops-section-nav" title="Side section nav" figma="B 1025:55 / 1036:6768 · A 46:5114 · 768 A 48:7937" code="src/components/portal/section-nav.jsx">
        <p className="type-caption text-muted-foreground">
          {L({ ar: 'من 1024 كرت على البداية، وتحتها حقل «القسم» مع Select (Bottom Sheet تحت 768). صغّر النافذة عشان تشوفه.', en: 'Card on the start side from 1024; below it a "Section" field with the Select (Bottom Sheet under 768). Narrow the window to see it.' })}
        </p>
        <div className="grid gap-6 md:grid-cols-2">
          <Demo label={L({ ar: 'نبضي للتوريد · 8 أقسام', en: 'Nabdi Supply · 8 sections' })} className="block">
            <SectionNav value={nav1} onValueChange={setNav1} items={localize(L, SUPPLY_NAV)} />
          </Demo>
          <Demo label={L({ ar: 'الإعدادات · 6 أقسام', en: 'Settings · 6 sections' })} className="block">
            <SectionNav value={nav2} onValueChange={setNav2} items={localize(L, SETTINGS_NAV)} />
          </Demo>
        </div>
      </Section>

      <Section id="ops-send" title="Send-to-user block (never app-only)" figma="A 39:12530 / 42:29795 · B 1009:6760 / 1014:20107" code="src/components/portal/compositions/ops/send-to-user.jsx">
        <ChannelsDemo contacts={NOURA} label={L({ ar: 'كل القنوات متاحة (البريد مو محدد مثل التصميم)', en: 'All channels available (Email unticked as drawn)' })} />
        <ChannelsDemo contacts={NO_EMAIL} label={L({ ar: 'ما عنده بريد: القناة تبان معطّلة مع السبب', en: 'No email: the row stays, disabled with its reason' })} />
        <ChannelsDemo contacts={NO_WHATSAPP} label={L({ ar: 'ما عنده واتساب ولا تطبيق: الرسالة النصية مقفولة', en: 'No WhatsApp, no app: SMS is locked on' })} />
        <Demo label={L({ ar: 'الحوار: راسل المستخدم · حلّ التذكرة', en: 'Dialogs: Message user · Resolve ticket' })}>
          {/* Triggers in ActionGroup order (reading order [Outline, Primary]; primary rightmost in AR, last in EN). */}
          <div className="flex flex-wrap items-center gap-2">
            {primaryRightmost([
              <SendToUserDialog
                key="message"
                title={L({ ar: 'راسل المستخدم', en: 'Message user' })}
                description={
                  <>
                    {L({ ar: 'نورة العتيبي', en: 'Noura Al-Otaibi' })} · {B('U-20417')}
                  </>
                }
                contacts={NOURA}
                onSend={({ channels }) => setSent(channels)}
                trigger={
                  <Button variant="outline">
                    <Icon name="message-text" />
                    {L({ ar: 'راسل المستخدم', en: 'Message user' })}
                  </Button>
                }
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ops-send-subject">{L({ ar: 'الموضوع', en: 'Subject' })}</Label>
                  <Input id="ops-send-subject" defaultValue={L({ ar: 'بخصوص شكواك على موعد الأسنان', en: 'About your dental appointment complaint' })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ops-send-message">{L({ ar: 'الرسالة', en: 'Message' })}</Label>
                  <Textarea
                    id="ops-send-message"
                    defaultValue={L({ ar: 'هلا نورة، تواصلنا مع العيادة وبنرجّع لك 150 ر.س خلال 3 أيام عمل. شكرًا على صبرك.', en: 'Hi Noura, we contacted the clinic and will refund SAR 150 within 3 working days. Thanks for your patience.' })}
                  />
                </div>
              </SendToUserDialog>,
              <SendToUserDialog
                key="resolve"
                title={L({ ar: 'حلّ التذكرة', en: 'Resolve ticket' })}
                description={
                  <>
                    {B('NB-T-2304')} · {L({ ar: 'نورة العتيبي', en: 'Noura Al-Otaibi' })}
                  </>
                }
                contacts={NOURA}
                required={['sms', 'whatsapp', 'app']}
                requiredReason={tSend('requiredResolve')}
                sendLabel={L({ ar: 'حلّ وأبلغها', en: 'Resolve and tell her' })}
                caption={L({ ar: 'نسألها بعدها عن رضاها عن الحل.', en: 'We then ask her how happy she is with the fix.' })}
                onSend={({ channels }) => setSent(channels)}
                trigger={
                  <Button>
                    <Icon name="tick-circle" />
                    {L({ ar: 'حلّ التذكرة', en: 'Resolve ticket' })}
                  </Button>
                }
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ops-resolve-how">{L({ ar: 'الحل', en: 'Resolution' })}</Label>
                  <ResponsiveSelect
                    id="ops-resolve-how"
                    defaultValue="refunded"
                    title={L({ ar: 'الحل', en: 'Resolution' })}
                    options={[{ value: 'refunded', label: L({ ar: 'رجّعنا قيمة الصنف', en: 'Item value refunded' }) }]}
                    className="w-full"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ops-resolve-msg">{L({ ar: 'رسالة للمستخدمة', en: 'Message to the user' })}</Label>
                  <Textarea
                    id="ops-resolve-msg"
                    defaultValue={L({ ar: 'هلا نورة، رجّعنا لك 62 ر.س قيمة الكريم، توصلك خلال 3 لين 5 أيام عمل. نعتذر عن الإزعاج.', en: 'Hi Noura, we refunded SAR 62 for the cream. It reaches you in 3 to 5 working days. Sorry for the trouble.' })}
                  />
                </div>
              </SendToUserDialog>,
            ], locale)}
          </div>
          {sent && (
            <span className="type-caption text-muted-foreground" role="status">
              {L({ ar: 'آخر إرسال (تجريبي):', en: 'Last send (demo):' })} <bdi dir="ltr">{sent.join(' · ')}</bdi>
            </span>
          )}
        </Demo>
      </Section>
    </>
  )
}

'use client'

// Showcase J — Growth, charts and page patterns (brief §5a, §6f; docs/WAVE0_MAP.md §17, §18, §21, §23).
// Product copy lives in messages/*/portal/growth.json; the sample data below is word for word from Figma
// (C 1008:1910 TP-021, 1009:2529 / 1009:2976 campaign, 1005:1856 dental banner, 1003:3324 reorder; B 1040:1046 Reports
// 1448 so far; A 58:10873 12-day trend; A 15:4376 / 17:6346 Providers). Demo labels (state captions) are showcase text.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Button } from '@/components/ui/button'
import { notify } from '@/components/nabdi/notify'
import { TabsRow } from '@/components/portal/page-top'
import {
  BannerForm,
  BannerImagesCard,
  BannerPreview,
  BannerReorder,
  CampaignWizard,
  Donut,
  ExpectedCostCard,
  HorizontalBars,
  ProviderCards,
  ProviderStats,
  ProvidersFilterBar,
  ProvidersTable,
  ReachCard,
  ShowMoreRow,
  SmsCounter,
  TemplateChannelsCard,
  TemplateEditor,
  TrendBars,
  VerticalBars,
  WhatsAppStatusCard,
} from '@/components/portal/compositions/growth'

const TODAY = '2026-12-17' // Thursday 8 Rajab 1448 (Figma demo day)
const KB = 1024
const CODE = 'src/components/portal/compositions/growth/'

/* ------------------------------------------------------------------ sample data (Figma) */

const TEMPLATE = {
  ar: 'هلا {اسم_المريض}، {اسم_المزود} اعتذر عن موعدك {الموعد}. احجز موعد ثاني من هنا: {رابط_الحجز}',
  en: 'Hi {patient_name}, {provider_name} cancelled your appointment {appointment}. Book another one here: {booking_link}',
}
const SAMPLES = {
  ar: { patient_name: 'نورة', provider_name: 'عيادات نجد سمايل', appointment: 'الأحد 11 رجب · 4:30 م', booking_link: 'nabdi.sa/b/7Q2' },
  en: { patient_name: 'Noura', provider_name: 'Najd Smile Clinics', appointment: 'Sun 11 Rajab · 4:30 pm', booking_link: 'nabdi.sa/b/7Q2' },
}
const TIME = { ar: '9:41 ص', en: '9:41 am' }

const CAMPAIGN_OPTIONS = {
  segment: [
    { value: 'families', label: { ar: 'عوائل عندهم أطفال', en: 'Families with children' } },
    { value: 'all', label: { ar: 'كل المستخدمين', en: 'All users' } },
  ],
  city: [
    { value: 'riyadh', label: { ar: 'الرياض', en: 'Riyadh' } },
    { value: 'jeddah', label: { ar: 'جدة', en: 'Jeddah' } },
  ],
  age: [{ value: '6m-12y', label: { ar: 'من 6 شهور إلى 12 سنة', en: '6 months to 12 years' } }],
  active: [
    { value: '6m', label: { ar: 'آخر 6 شهور', en: 'Last 6 months' } },
    { value: '3m', label: { ar: 'آخر 3 شهور', en: 'Last 3 months' } },
  ],
  template: [{ value: 'TP-040', label: { ar: '\u200FTP-040 · تذكير تطعيم', en: 'TP-040 · Vaccine reminder' } }],
  leadsTo: [{ value: 'flu', label: { ar: 'خدمة تطعيم الإنفلونزا', en: 'Flu vaccine service' } }],
  time: [{ value: '10:00', label: { ar: '10:00 ص بتوقيت الرياض', en: '10:00 am Riyadh time' } }],
  pace: [{ value: 'hour', label: { ar: 'على دفعات خلال ساعة', en: 'In batches over an hour' } }],
}
const REACH = { total: 31480, whatsapp: 27940, sms: 3540, skipped: 2215 }

const BANNER = {
  ar: { title: 'خصم 25% على تنظيف الأسنان', subtitle: 'عند نجد سمايل في الرياض لين 15 رجب', cta: 'احجز الحين' },
  en: { title: '25% off dental cleaning', subtitle: 'At Najd Smile in Riyadh until 15 Rajab', cta: 'Book now' },
  offerBadge: { ar: 'خصم 25%', en: '25% off' },
  targetType: 'offer',
  target: 'najd-cleaning',
  placements: { app: true, store: false, website: true },
  audience: 'all',
  city: 'riyadh',
  starts: '2026-12-10', // 1 Rajab 1448
  ends: '2026-12-24', // 15 Rajab 1448
  images: {
    app: { name: 'dental-app.jpg', size: 214 * KB, type: 'image/jpeg' },
    web: { name: 'dental-web.jpg', size: 388 * KB, type: 'image/jpeg' },
  },
}
const BANNER_OPTIONS = {
  target: [{ value: 'najd-cleaning', label: { ar: 'تنظيف الأسنان بخصم 25% · نجد سمايل', en: 'Dental cleaning 25% off · Najd Smile' } }],
  audience: [{ value: 'all', label: { ar: 'كل المستخدمين', en: 'All users' } }],
  city: [
    { value: 'riyadh', label: { ar: 'الرياض', en: 'Riyadh' } },
    { value: 'jeddah', label: { ar: 'جدة', en: 'Jeddah' } },
  ],
}

const REORDER = [
  { id: 'BN-0211', title: { ar: 'فحص شامل وأنت في بيتك', en: 'Full check-up at home' }, meta: { ar: '\u200FBN-0211 · خدمة · مستشفى طيبة', en: 'BN-0211 · Service · Taiba Hospital' }, ctr: '3.1%' },
  { id: 'BN-0214', title: { ar: 'خصم 25% على تنظيف الأسنان', en: '25% off dental cleaning' }, meta: { ar: '\u200FBN-0214 · عرض · نجد سمايل', en: 'BN-0214 · Offer · Najd Smile' }, ctr: '4.8%', offer: { ar: 'خصم 25%', en: '25% off' } },
  { id: 'BN-0209', title: { ar: 'توصيل مجاني من صيدليات الريحان', en: 'Free delivery from Al Rayhan' }, meta: { ar: '\u200FBN-0209 · مزود · صيدليات الريحان', en: 'BN-0209 · Provider · Al Rayhan' }, ctr: '2.6%' },
]

const TREND = [548, 571, 592, 603, 566, 412, 489, 584, 597, 618, 629, 612]
const TREND_DAYS = ['26', '27', '28', '29', { ar: '1 رجب', en: '1 Raj' }, '2', '3', '4', '5', '6', '7', '8']
const MONTHS = {
  ar: ['محرم', 'صفر', 'ربيع 1', 'ربيع 2', 'جمادى 1', 'جمادى 2', 'رجب'],
  en: ['Muh', 'Saf', 'Rab I', 'Rab II', 'Jum I', 'Jum II', 'Raj'],
}
const MONTH_VALUES = [5.1, 5.6, 6.0, 6.4, 6.9, 7.0, 1.6]
const CITIES = [
  ['riyadh', 38900],
  ['jeddah', 21400],
  ['dammam', 11200],
  ['makkah', 8600],
  ['madinah', 6900],
  ['other', 9480],
]
const TYPES = [
  ['clinic', 52310],
  ['pharmacy', 21350],
  ['home', 11640],
  ['imaging', 11180],
]

const PROVIDERS = [
  { id: 'PR-0142', name: { ar: 'مجمع عيادات النخبة', en: 'Al-Nokhba Clinics Complex' }, meta: { ar: '\u200FPR-0142 · مجمع طبي · الرياض', en: 'PR-0142 · Medical complex · Riyadh' }, docs: [4, 6], requested: '2026-12-16', status: 'missing', commission: '10%', icon: 'hospital' },
  { id: 'PR-0143', name: { ar: 'صيدلية دار الدواء', en: 'Dar Al-Dawa Pharmacy' }, meta: { ar: '\u200FPR-0143 · صيدلية · جدة', en: 'PR-0143 · Pharmacy · Jeddah' }, docs: [6, 6], requested: '2026-12-15', status: 'ready', commission: '5%', icon: 'box' },
  { id: 'PR-0145', name: { ar: 'مركز رعاية الأولى للرعاية المنزلية', en: 'Riaya Al-Oula Home Care Centre' }, meta: { ar: '\u200FPR-0145 · رعاية منزلية · الدمام', en: 'PR-0145 · Home care · Dammam' }, docs: [2, 6], requested: '2026-12-17', status: 'missing', commission: '12%', icon: 'truck-fast' },
  { id: 'PR-0146', name: { ar: 'مختبرات دقّة الطبية', en: 'Diqqa Medical Labs' }, meta: { ar: '\u200FPR-0146 · مختبر · المدينة المنورة', en: 'PR-0146 · Lab · Madinah' }, docs: [6, 6], requested: '2026-12-17', status: 'review', commission: '8%', icon: 'hospital' },
]

/* ------------------------------------------------------------------ helpers */

const pickOptions = (L, map) => Object.fromEntries(Object.entries(map).map(([k, list]) => [k, list.map((o) => ({ value: o.value, label: L(o.label) }))]))

function Frame({ label, children, className }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <div className="type-label-xs text-muted-foreground">{label}</div>}
      <div className={className ?? 'rounded-xl border border-dashed border-border bg-background p-4 md:p-6'}>{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ sections */

function TemplateSection() {
  const L = useL()
  const locale = useLocale()
  const template = {
    id: 'TP-021',
    name: L({ ar: 'المزود ألغى الموعد', en: 'Provider cancelled' }),
    event: 'provider-cancel',
    recipient: 'patient',
    ar: TEMPLATE.ar,
    en: TEMPLATE.en,
    channels: { app: true, sms: true, whatsapp: true, email: true },
    whatsapp: { status: 'pending', submitted: '2026-12-16' },
  }
  const events = [{ value: 'provider-cancel', label: L({ ar: 'إلغاء موعد من المزود', en: 'Appointment cancelled by provider' }) }]
  const recipients = [
    { value: 'patient', label: L({ ar: 'المريض', en: 'Patient' }) },
    { value: 'provider', label: L({ ar: 'المزود', en: 'Provider' }) },
  ]
  const [locked, setLocked] = React.useState({ app: true, sms: true, whatsapp: false, email: false })
  return (
    <Section id="growth-template" title="Template editor · TP-021" figma="C 1008:1910 · EN 1015:13183" code={`${CODE}template-editor.jsx`}>
      <Frame label={L({ ar: 'المحرر كامل (اضغط متغير يندخل مكان المؤشر؛ العدّاد يحسب الرسالة بالبيانات التجريبية)', en: 'Full editor (a variable goes in at the caret; the counter counts the message with sample data)' })}>
        <TemplateEditor
          key={locale}
          template={template}
          events={events}
          recipients={recipients}
          samples={SAMPLES}
          time={TIME}
          onSave={() => notify.success(L({ ar: 'حفظنا القالب', en: 'Template saved' }))}
          onSendTest={() => notify.success(L({ ar: 'أرسلنا التجربة', en: 'Test sent' }))}
        />
      </Frame>
      <Demo label="SMS counter: GSM-7 160 / 153 per part · Arabic or «·» (UCS-2) 70 / 67 per part">
        <div className="flex flex-col gap-1">
          <SmsCounter text="Your code is 4821" />
          <SmsCounter text="هلا نورة، موعدك بكرة الساعة 4:30 م" />
          <SmsCounter text={'هلا نورة، عيادات نجد سمايل اعتذر عن موعدك الأحد 11 رجب · 4:30 م. احجز موعد ثاني من هنا: nabdi.sa/b/7Q2'} />
          <SmsCounter text={'Hi Noura, Najd Smile Clinics cancelled your appointment Sun 11 Rajab · 4:30 pm. Book another one here: nabdi.sa/b/7Q2'} />
        </div>
      </Demo>
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame label={L({ ar: 'القنوات: النصية آخر قناة مفعّلة للمريض، ما تنطفي', en: 'Channels: SMS is the last of SMS/WhatsApp for a patient, it stays on' })}>
          <TemplateChannelsCard channels={locked} onChange={setLocked} recipient="patient" />
        </Frame>
        <Frame label={L({ ar: 'حالة واتساب: معتمد', en: 'WhatsApp status: approved' })}>
          <WhatsAppStatusCard status="approved" submitted="2026-12-16" />
        </Frame>
      </div>
    </Section>
  )
}

function CampaignSection() {
  const L = useL()
  const locale = useLocale()
  const [step, setStep] = React.useState(0)
  const campaign = {
    name: L({ ar: 'تذكير تطعيم الإنفلونزا', en: 'Flu shot reminder' }),
    segment: 'families',
    city: 'riyadh',
    age: '6m-12y',
    active: '6m',
    consent: true,
    skipRecent: true,
    template: 'TP-040',
    leadsTo: 'flu',
    sendDay: '2026-12-20', // Sunday 11 Rajab 1448
    time: '10:00',
    pace: 'hour',
    reach: REACH,
    preview: {
      text: L({
        ar: 'هلا نورة، موسم الإنفلونزا بدأ. طعّموا عيالكم في أقرب مركز لكم واحجزوا من هنا: nabdi.sa/f/flu',
        en: 'Hi Noura, flu season has started. Get your children vaccinated at a centre near you. Book here: nabdi.sa/f/flu',
      }),
      meta: L({ ar: 'نبضي · 10:00 ص', en: 'Nabdi · 10:00 am' }),
    },
  }
  return (
    <Section id="growth-campaign" title="Campaign wizard (4 steps)" figma="C 1009:2529 · 1009:2976 · EN 1015:14654 · 1015:15369" code={`${CODE}campaign-wizard.jsx`}>
      <Demo label={L({ ar: 'روح لخطوة', en: 'Jump to step' })}>
        {[0, 1, 2, 3].map((s) => (
          <Button key={s} size="sm" variant={s === step ? 'secondary' : 'outline'} aria-pressed={s === step} onClick={() => setStep(s)}>
            {s + 1}
          </Button>
        ))}
      </Demo>
      <Frame>
        <CampaignWizard
          key={locale}
          campaign={campaign}
          options={pickOptions(L, CAMPAIGN_OPTIONS)}
          step={step}
          onStepChange={setStep}
          today={TODAY}
          onCancel={() => setStep(0)}
          onSchedule={() => notify.success(L({ ar: 'جدولنا الحملة', en: 'Campaign scheduled' }))}
        />
      </Frame>
      <div className="grid gap-6 md:grid-cols-2">
        <ReachCard reach={REACH} />
        <ExpectedCostCard reach={REACH} />
      </div>
    </Section>
  )
}

function BannerSection() {
  const L = useL()
  const locale = useLocale()
  const content = { ...BANNER[locale], offer: BANNER.offerBadge[locale] }
  const [placement, setPlacement] = React.useState('website')
  const big = { ...BANNER, images: { ...BANNER.images, app: { name: 'dental-app.jpg', size: 640 * KB, type: 'image/jpeg' } } }
  return (
    <Section id="growth-banner" title="Banner form + live preview" figma="C 1005:1856 · EN 1014:6772 · too big 1005:2708 / 1014:7634" code={`${CODE}banner-form.jsx`}>
      <Frame label={L({ ar: 'النموذج كامل («بدّل» يقرا حجم الملف الحقيقي: صورة التطبيق فوق 300 ك.ب أو الموقع فوق 500 ك.ب تقفل النشر)', en: 'Full form ("Replace" reads the real file size: app over 300 KB or website over 500 KB blocks Publish)' })}>
        <BannerForm key={locale} banner={BANNER} options={pickOptions(L, BANNER_OPTIONS)} position={1} total={3} today={TODAY} />
      </Frame>
      <Frame label={L({ ar: 'الصورة أكبر من الحد (640 ك.ب): التنبيه، الصف بالأحمر، النشر مقفول', en: 'Image too big (640 KB): alert, error row, Publish disabled' })}>
        <BannerForm key={`big-${locale}`} banner={big} options={pickOptions(L, BANNER_OPTIONS)} position={1} total={3} today={TODAY} />
      </Frame>
      <div className="grid gap-6 lg:grid-cols-3">
        <BannerPreview placement="app" content={content} position={1} total={3} />
        <BannerPreview placement="store" content={content} position={1} total={3} />
        <BannerPreview placement={placement} onPlacementChange={setPlacement} content={content} position={1} total={3} />
      </div>
      <Frame label={L({ ar: 'كرت الصور لحاله: الحالة العادية', en: 'Images card alone: default' })}>
        <BannerImagesCard images={BANNER.images} />
      </Frame>
    </Section>
  )
}

function ReorderSection() {
  const L = useL()
  const locale = useLocale()
  const [tab, setTab] = React.useState('active')
  const items = REORDER.map((r) => ({ id: r.id, title: L(r.title), meta: L(r.meta), ctr: r.ctr, offer: r.offer ? L(r.offer) : null }))
  return (
    <Section id="growth-reorder" title="Drag reorder (Banners › Active)" figma="C 1003:3324 · EN 1014:4483" code={`${CODE}reorder-list.jsx`}>
      <Frame label={L({ ar: 'اسحب من المقبض، أو بالكيبورد: مسافة تمسك، الأسهم تحرك، مسافة تثبّت، Esc يرجّع', en: 'Drag by the handle, or keyboard: Space picks up, arrows move, Space drops, Esc puts back' })}>
        <BannerReorder
          key={locale}
          initial={items}
          tab={tab}
          onTabChange={setTab}
          onSave={() => notify.success(L({ ar: 'حفظنا الترتيب', en: 'Order saved' }))}
        />
      </Frame>
    </Section>
  )
}

function ChartsSection() {
  const L = useL()
  const locale = useLocale()
  const t = useTranslations('portal.growth.charts')
  const n = (v) => v.toLocaleString('en-US')
  return (
    <Section id="growth-charts" title="Charts (one chart per card, never gold)" figma="A 58:10873 · B 1040:1046 · EN 59:11460 / 1042:2136" code={`${CODE}charts.jsx`}>
      <TrendBars
        title={t('trend.title')}
        description={t('trend.desc')}
        footer={t('trend.foot')}
        tableHeaders={[t('trend.day'), t('trend.value')]}
        data={TREND.map((v, i) => ({ key: `d${i}`, label: L(TREND_DAYS[i]), value: v, current: i === TREND.length - 1 }))}
      />
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Donut
          title={t('type.title')}
          footer={t('type.foot')}
          total={n(TYPES.reduce((s, [, v]) => s + v, 0))}
          totalLabel={t('type.total')}
          tableHeaders={[t('type.kind'), t('type.value')]}
          data={TYPES.map(([k, v]) => ({ key: k, label: t(`type.${k}`), value: v }))}
        />
        <VerticalBars
          title={t('monthly.title')}
          description={t('monthly.desc')}
          footer={t('monthly.foot')}
          max={8}
          tableHeaders={[t('monthly.month'), t('monthly.value')]}
          data={MONTH_VALUES.map((v, i) => ({ key: `m${i}`, label: MONTHS[locale][i], value: v, current: i === MONTH_VALUES.length - 1 }))}
        />
      </div>
      <HorizontalBars
        title={t('city.title')}
        description={t('city.desc')}
        footer={t('city.foot')}
        tableHeaders={[t('city.city'), t('city.value')]}
        data={CITIES.map(([k, v]) => ({ key: k, label: t(`city.${k}`), value: v }))}
      />
    </Section>
  )
}

function PatternsSection() {
  const L = useL()
  const t = useTranslations('portal.growth.providers')
  const [tab, setTab] = React.useState('new')
  const [query, setQuery] = React.useState('')
  const [city, setCity] = React.useState('all')
  const [type, setType] = React.useState('all')
  const rows = PROVIDERS.map((p) => ({ ...p, name: L(p.name), meta: L(p.meta) }))
  const cities = [
    { value: 'all', label: t('allCities') },
    { value: 'riyadh', label: L({ ar: 'الرياض', en: 'Riyadh' }) },
    { value: 'jeddah', label: L({ ar: 'جدة', en: 'Jeddah' }) },
  ]
  const types = [
    { value: 'all', label: t('allTypes') },
    { value: 'hospital', label: L({ ar: 'مستشفى', en: 'Hospital' }) },
    { value: 'pharmacy', label: L({ ar: 'صيدلية', en: 'Pharmacy' }) },
  ]
  const onAction = (action, row) => notify.info(`${action} · ${row.id}`)
  const filter = (mode) => (
    <ProvidersFilterBar
      mode={mode}
      query={query}
      onQueryChange={setQuery}
      city={city}
      onCityChange={setCity}
      cities={cities}
      type={type}
      onTypeChange={setType}
      types={types}
      count={rows.length}
    />
  )
  return (
    <Section id="growth-patterns" title="Page patterns · Providers" figma="A 15:4376 · 768 17:6346 · show more 15:6352 · EN 27:11613 / 27:14735 / 27:13664" code={`${CODE}list-patterns.jsx`}>
      <TabsRow
        label={t('tabsLabel')}
        value={tab}
        onValueChange={setTab}
        tabs={['new', 'waiting', 'active', 'suspended'].map((k) => ({ value: k, label: t(`tabs.${k}`) }))}
        actions={{ export: { label: t('export'), onClick: () => {} }, primary: { label: t('invite'), icon: 'user-add', onClick: () => {} } }}
      />
      <Demo label="Filter Bar · desktop">
        <div className="w-full">{filter('desktop')}</div>
      </Demo>
      <Demo label="Filter Bar · compact (768 and phones)">
        <div className="w-full max-w-md">{filter('mobile')}</div>
      </Demo>
      <ProviderStats counts={{ new: 4, missing: 2, waiting: 2, active: 186, suspended: 0 }} />
      <Demo label="Stat cards at 768 (2×2)">
        <div className="w-full max-w-2xl">
          <ProviderStats counts={{ new: 4, missing: 2, waiting: 2, active: 186, suspended: 0 }} className="lg:grid-cols-2" />
        </div>
      </Demo>
      <Frame label={L({ ar: 'الجدول (من 1024): الوضع + ⋯ قائمة الصف', en: 'Table (from 1024): status + ⋯ row menu' })} className="">
        <ProvidersTable rows={rows} onAction={onAction} />
      </Frame>
      <Frame label={L({ ar: 'كروت 768 (تحت 1024)', en: '768 cards (below 1024)' })} className="max-w-3xl">
        <ProviderCards rows={rows} onAction={onAction} className="lg:grid" />
      </Frame>
      <ShowMoreRow count={20} />
    </Section>
  )
}

export function ShowcaseJ() {
  return (
    <>
      <TemplateSection />
      <CampaignSection />
      <BannerSection />
      <ReorderSection />
      <ChartsSection />
      <PatternsSection />
    </>
  )
}

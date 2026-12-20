'use client'

// Showcase H — Onboarding, money and sensitive changes (brief §5a, §6b, §6c; docs/WAVE0_MAP.md §8–§11, §14, §15, §24).
// Product copy is word for word from Figma (A 19:12730, 24:11925 / 28:25756, 25:11532 / 28:25993, 25:11656 / 28:26080,
// 21:8642; B 1019:2721 / 1024:11816, 1019:3166 / 1024:12531, 1019:3623 / 1024:13264, 1019:4059 / 1024:13980,
// 1019:4519 / 1024:14718, 1008:4583 / 1014:16436, 1008:5045 / 1014:17166, 1020:4649 / 1024:16663, 1028:3494).
// Marked «filled gap» = not drawn in Figma, decided in Wave 0 (see the Wave 0 report). Demo labels are showcase text.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { formatHijri } from '@/lib/dates'
import { formatMoney, sar, vat } from '@/lib/money'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  ActionGroup,
  ChangeHistoryCard,
  DocumentCheckRow,
  DocumentsCard,
  DocumentViewerDialog,
  InfoCard,
  RecordHeaderCard,
  RefundLadderCard,
  RequestStepper,
  RunItemsCard,
  SensitiveChange,
  SettlementHeaderCard,
  SettlementStepsCard,
  StatementCards,
} from '@/components/portal/compositions/flow'

const CODE = 'src/components/portal/compositions/flow/'
const ltr = (s) => <bdi dir="ltr">{s}</bdi>

/* ---------- 1. Request stepper + supplier documents ---------- */
function RequestStepperDemo() {
  const L = useL()
  const locale = useLocale()
  const supplierActions = {
    reject: { key: 'reject', label: L({ ar: 'ارفض', en: 'Reject' }), icon: 'close-circle', variant: 'destructive' },
    return: { key: 'return', label: L({ ar: 'رجّعه للتعديل', en: 'Return for changes' }), icon: 'refresh-2', variant: 'outline' },
    approve: {
      key: 'approve',
      label: L({ ar: 'اعتمد المزوّد', en: 'Approve supplier' }),
      icon: 'tick-circle',
      disabledReason: L({ ar: 'تأكّد من رخصة المستودع أول', en: 'Check the warehouse licence first' }),
      tooltipOpen: true,
    },
  }
  const supplierDocs = [
    {
      key: 'cr',
      status: 'confirmed',
      icon: 'document-text',
      name: L({ ar: 'السجل التجاري', en: 'Commercial registration' }),
      meta: (
        <>
          {ltr('CR 1010847712')}
          {L({ ar: ' · ساري لين 14 شوال 1449', en: ' · valid until 14 Shawwal 1449' })}
        </>
      ),
    },
    {
      key: 'vat',
      status: 'confirmed',
      icon: 'receipt-text',
      name: L({ ar: 'شهادة ضريبة القيمة المضافة', en: 'VAT certificate' }),
      meta: (
        <>
          {ltr('VAT 310984456700003')}
          {L({ ar: ' · مطابقة لاسم المنشأة', en: ' · matches the business name' })}
        </>
      ),
    },
    {
      key: 'wl',
      status: 'pending',
      icon: 'box',
      name: L({ ar: 'رخصة المستودع', en: 'Warehouse licence' }),
      meta: (
        <>
          {ltr('WL-RYD-22814')}
          {L({ ar: ' · المستودع في السلي، الرياض', en: ' · warehouse in Al Sulay, Riyadh' })}
        </>
      ),
    },
  ]
  return (
    <>
      <Demo label="Provider request · 5 steps · current = Documents (A 19:12730). EN hides the other labels below 1024; AR keeps them down to 768 (Figma 19:13372 / 28:14858).">
        <RequestStepper kind="provider" current={1} className="w-full" />
      </Demo>
      <Demo label="Forced compact labels (EN 768 look) · all done">
        <RequestStepper kind="provider" current={1} compactLabels className="w-full max-w-xl" />
        <RequestStepper kind="provider" current={5} className="w-full" />
      </Demo>
      <Demo label="Charity / supplier request · 3 steps (A 34:9391)">
        <RequestStepper kind="charity" current={1} className="w-full" />
      </Demo>
      <Demo label="Supplier request documents (B 1028:3494): confirmed rows, Mark verified, warning alert, Approve disabled with its role tooltip (drawn open)">
        <DocumentsCard
          className="w-full max-w-3xl"
          title={L({ ar: 'المستندات', en: 'Documents' })}
          docs={supplierDocs}
          footer={
            <div className="flex flex-col gap-4 pt-2">
              <Alert variant="warning">
                <AlertDescription className="type-label-sm">
                  {L({
                    ar: 'باقي رخصة المستودع. افتح الملف وتأكّد إن العنوان يطابق السجل قبل الاعتماد.',
                    en: 'The warehouse licence is left. Open the file and check the address matches the CR before approving.',
                  })}
                </AlertDescription>
              </Alert>
              {/* Figma order differs per language (not a mirror): AR 1028:3494 left → right Reject · Return · Approve;
                  EN 1036:14126 left → right Return for changes · Reject · Approve supplier. Primary last in both. */}
              <ActionGroup
                actions={[
                  ...(locale === 'ar' ? [supplierActions.reject, supplierActions.return] : [supplierActions.return, supplierActions.reject]),
                  supplierActions.approve,
                ]}
              />
            </div>
          }
        />
      </Demo>
    </>
  )
}

/* ---------- 2. Document check rows + viewer ---------- */
function DocumentsDemo() {
  const L = useL()
  const [viewing, setViewing] = React.useState(false)
  const view = () => setViewing(true)
  const missingMeta = L({ ar: 'ما وصلت · طلبناها 7 رجب', en: 'Not received · requested 7 Rajab' })
  const docs = [
    {
      key: 'cr',
      status: 'verified',
      name: L({ ar: 'السجل التجاري', en: 'Commercial registration' }),
      meta: (
        <>
          {L({ ar: 'رقم ', en: 'No. ' })}
          {ltr('1010734521')}
          {L({ ar: ' · ساري لين 12 ربيع الأول 1450', en: ' · valid until 12 Rabi I 1450' })}
        </>
      ),
      onView: view,
    },
    {
      key: 'moh',
      status: 'verified',
      name: L({ ar: 'ترخيص وزارة الصحة', en: 'Ministry of Health licence' }),
      meta: (
        <>
          {L({ ar: 'رقم ', en: 'No. ' })}
          {ltr('1448-RYD-30922')}
          {L({ ar: ' · ساري لين 4 شعبان 1449', en: ' · valid until 4 Shaaban 1449' })}
        </>
      ),
      onView: view,
    },
    {
      key: 'vat',
      status: 'verified',
      name: L({ ar: 'شهادة ضريبة القيمة المضافة', en: 'VAT certificate' }),
      meta: (
        <>
          {L({ ar: 'الرقم الضريبي ', en: 'VAT no. ' })}
          {ltr('310734521900003')}
        </>
      ),
      onView: view,
    },
    {
      key: 'address',
      status: 'verified',
      name: L({ ar: 'العنوان الوطني', en: 'National address' }),
      meta: (
        <>
          {ltr('RAKA3412')}
          {L({ ar: ' · الملقا، الرياض', en: ' · Al Malqa, Riyadh' })}
        </>
      ),
      onView: view,
    },
    { key: 'iban', status: 'missing', name: L({ ar: 'شهادة الآيبان', en: 'IBAN certificate' }), meta: missingMeta },
    { key: 'signatory', status: 'missing', name: L({ ar: 'هوية المفوّض بالتوقيع', en: 'Signatory ID' }), meta: missingMeta },
  ]
  return (
    <>
      <Demo label="PR-0142 · 4 of 6 (A 19:12730). View opens the viewer.">
        <DocumentsCard docs={docs} className="w-full max-w-3xl" />
      </Demo>
      <Demo label="Returned state (filled gap: Destructive Soft badge, the note in the meta line)">
        <div className="w-full max-w-3xl rounded-xl border border-border bg-card px-6">
          <DocumentCheckRow
            status="returned"
            name={L({ ar: 'شهادة الآيبان', en: 'IBAN certificate' })}
            meta={L({ ar: 'رجّعناه: الآيبان مو باسم المنشأة · 8 رجب', en: 'Returned: the IBAN isn’t in the business name · 8 Rajab' })}
            onView={view}
          />
        </div>
      </Demo>
      <Demo label="Document viewer (A 24:11925 / EN 28:25756)">
        <Button variant="outline" onClick={view}>
          {L({ ar: 'افتح العارض', en: 'Open the viewer' })}
        </Button>
      </Demo>
      <DocumentViewerDialog
        open={viewing}
        onOpenChange={setViewing}
        title={L({ ar: 'السجل التجاري', en: 'Commercial registration' })}
        description={L({ ar: 'مجمع عيادات النخبة · رفعه فيصل الشمري 7 رجب', en: 'Al-Nokhba Clinics Complex · uploaded by Faisal Al-Shammari on 7 Rajab' })}
        rows={[
          { key: 'no', label: L({ ar: 'رقم السجل', en: 'CR number' }), value: '1010734521', ltr: true },
          { key: 'name', label: L({ ar: 'الاسم في السجل', en: 'Name on CR' }), value: L({ ar: 'شركة النخبة للرعاية الطبية', en: 'Al-Nokhba Medical Care Co.' }) },
          { key: 'valid', label: L({ ar: 'ساري لين', en: 'Valid until' }), value: L({ ar: '12 ربيع الأول 1450', en: '12 Rabi I 1450' }) },
          { key: 'auto', label: L({ ar: 'التحقّق التلقائي', en: 'Automatic check' }), value: L({ ar: 'الرقم والاسم مطابقين', en: 'Number and name match' }) },
        ]}
        onReturn={() => setViewing(false)}
        onVerify={() => setViewing(false)}
      />
    </>
  )
}

/* ---------- 3. Settlement run ---------- */
function SettlementDemo() {
  const L = useL()
  const locale = useLocale()
  const head = {
    title: L({ ar: 'تسوية الأسبوع من 4 لين 10 رجب', en: 'Settlement for 4–10 Rajab' }),
    meta: (
      <>
        {ltr('ST-1448-28')}
        {L({ ar: ' · من 13 لين 19 ديسمبر 2026 · 26 مزود', en: ' · 13–19 Dec 2026 · 26 providers' })}
      </>
    ),
  }
  const wafeq = [
    { key: 'd', label: L({ ar: 'مدين · مقاصة بوابات الدفع (MyFatoorah وTamara)', en: 'Debit · payment gateway clearing (MyFatoorah and Tamara)' }), amount: sar(1642380) },
    { key: 'c1', label: L({ ar: 'دائن · مستحقات المزودين', en: 'Credit · payable to providers' }), amount: sar(1411102.57) },
    { key: 'c2', label: L({ ar: 'دائن · إيراد عمولة نبضي', en: 'Credit · Nabdi commission revenue' }), amount: sar(151860) },
    { key: 'c3', label: L({ ar: 'دائن · ضريبة المخرجات على العمولة', en: 'Credit · output VAT on commission' }), amount: sar(22779) },
    { key: 'c4', label: L({ ar: 'دائن · رسوم الدفع مع ضريبتها', en: 'Credit · payment fees with VAT' }), amount: sar(47218.43) },
    { key: 'c5', label: L({ ar: 'دائن · مبالغ مستردة للمرضى', en: 'Credit · refunds to patients' }), amount: sar(9420) },
  ]
  const debit = wafeq[0].amount
  const credit = wafeq.slice(1).reduce((s, r) => s + r.amount, 0)
  const runItems = [
    {
      key: 'wafeq',
      done: true,
      title: L({ ar: 'قيود وافق رحّلناها', en: 'Wafeq entries posted' }),
      meta: (
        <>
          {ltr('JV-1448-0928')}
          {L({ ar: ' · 6 أسطر · 6:42 ص', en: ' · 6 lines · 6:42 am' })}
        </>
      ),
    },
    {
      key: 'bank',
      icon: 'document-download',
      title: L({ ar: 'ملف تحويلات البنك', en: 'Bank transfer file' }),
      meta: L({
        ar: `24 تحويل · ${formatMoney(sar(1378462.57), 'ar')} · مركز توازن موقوف`,
        en: `24 transfers · ${formatMoney(sar(1378462.57), 'en')} · Tawazun on hold`,
      }),
      action: { label: L({ ar: 'صدّر ملف البنك', en: 'Export bank file' }), icon: 'document-download' },
    },
    {
      key: 'statements',
      icon: 'send-2',
      title: L({ ar: 'كشوف المزودين', en: 'Provider statements' }),
      meta: L({ ar: '26 كشف · بوابة المزود والبريد', en: '26 statements · provider portal and email' }),
      action: { label: L({ ar: 'أرسل الكشوف', en: 'Send statements' }), icon: 'send-2' },
    },
  ]
  const transfer = [
    { key: 'amount', label: L({ ar: 'المبلغ اللي بنحوّله', en: 'Amount to transfer' }), amount: sar(1378462.57) },
    { key: 'count', label: L({ ar: 'عدد التحويلات', en: 'Transfers' }), value: L({ ar: '24 مزود', en: '24 providers' }) },
    { key: 'from', label: L({ ar: 'من حساب نبضي', en: 'From Nabdi account' }), value: L({ ar: 'الراجحي · اللي آخره 0091', en: 'Al Rajhi · ending 0091' }) },
    { key: 'file', label: L({ ar: 'ملف البنك', en: 'Bank file' }), value: 'NB-BF-1448-28', ltr: true },
    {
      key: 'hold',
      label: L({ ar: 'موقوف', en: 'On hold' }),
      value: L({ ar: `مركز توازن · ${formatMoney(sar(32880), 'ar')} لين يتأكّد الآيبان`, en: `Tawazun · ${formatMoney(sar(32880), 'en')} until the IBAN is confirmed` }),
    },
    {
      key: 'carry',
      label: L({ ar: 'ينتقل للأسبوع الجاي', en: 'Carried to next week' }),
      value: L({ ar: `صيدلية دار الدواء · ${formatMoney(sar(-240), 'ar')}`, en: `Dar Al-Dawa Pharmacy · ${formatMoney(sar(-240), 'en')}` }),
    },
  ]
  const approveLabel = L({ ar: 'اعتمد وحوّل', en: 'Approve & transfer' })
  const downloadBank = { key: 'download', label: L({ ar: 'حمّل ملف البنك', en: 'Download bank file' }), icon: 'document-download', variant: 'outline' }
  return (
    <>
      <Demo label="Header card · Running / Waiting for approval / Transferred">
        <div className="grid w-full gap-4">
          <SettlementHeaderCard {...head} status="running" />
          <SettlementHeaderCard {...head} status="waiting" />
          <SettlementHeaderCard {...head} status="transferred" />
        </div>
      </Demo>
      <Demo label="Run steps · Wafeq entries (step 2) · Bank file (step 3) · Approve (step 5) · all done">
        <div className="grid w-full gap-4">
          <SettlementStepsCard step="wafeq" />
          <SettlementStepsCard step="bankFile" />
          <SettlementStepsCard step="approve" />
          <SettlementStepsCard step={5} />
        </div>
      </Demo>
      <Demo label="Wafeq entry JV-1448-0928 · 6 info rows + Success alert (B 1019:2721)">
        <InfoCard title={L({ ar: 'قيود وافق · 6 أسطر', en: 'Wafeq entries · 6 lines' })} rows={wafeq} className="w-full max-w-3xl">
          <Alert variant="success" className="mt-2">
            <AlertDescription className="type-label-sm">
              {L({
                ar: `المدين يساوي الدائن: ${formatMoney(debit, 'ar', { decimals: 'auto' })}. الشركة في وافق «نبضي للخدمات الصحية».`,
                en: `Debit equals credit: ${formatMoney(debit, 'en', { decimals: 'auto' })}. Wafeq company: Nabdi Health Services.`,
              })}
            </AlertDescription>
          </Alert>
          {debit !== credit && <p className="type-caption text-destructive">Entry does not balance</p>}
        </InfoCard>
      </Demo>
      <Demo label="Run items · done badge / Outline sm actions (B 1019:3166 / 1024:12531)">
        <RunItemsCard title={L({ ar: 'ملف البنك والكشوف', en: 'Bank file and statements' })} items={runItems} className="w-full max-w-3xl" />
      </Demo>
      <Demo label="Transfer info rows (B 1019:3623)">
        <InfoCard title={L({ ar: 'التحويل', en: 'Transfer' })} rows={transfer} className="w-full max-w-3xl" />
      </Demo>
      <Demo label="Finance view (B 1019:4059): Info alert + Approve & transfer disabled, tooltip drawn open">
        <div className="flex w-full max-w-3xl flex-col gap-4">
          <ActionGroup
            actions={[
              downloadBank,
              { key: 'approve', label: approveLabel, icon: 'tick-circle', disabledReason: L({ ar: 'يعتمدها المدير المالي', en: 'The finance manager approves this' }), tooltipOpen: true },
            ]}
          />
          <Alert variant="info">
            <AlertDescription className="type-label-sm">
              {L({ ar: 'الاعتماد والتحويل عند المدير المالي. أرسلنا لهند السالم تنبيه.', en: 'Approval and transfer sit with the finance manager. We alerted Hind Al-Salem.' })}
            </AlertDescription>
          </Alert>
        </div>
      </Demo>
      <Demo label="Finance manager view (B 1019:3623) · transferred alert (B 1019:4519)">
        <div className="flex w-full max-w-3xl flex-col gap-4">
          <ActionGroup actions={[downloadBank, { key: 'approve', label: approveLabel, icon: 'tick-circle' }]} />
          <Alert variant="success">
            <AlertDescription className="type-label-sm">
              {locale === 'ar' ? (
                <>
                  حوّلنا {formatMoney(sar(1378462.57), 'ar')} لـ 24 مزود الأحد 11 رجب 10:05 ص · مرجع البنك {ltr('TRF-1448-28-0091')}
                </>
              ) : (
                <>We transferred {formatMoney(sar(1378462.57), 'en')} to 24 providers on Sun 11 Rajab 10:05 am · bank ref TRF-1448-28-0091</>
              )}
            </AlertDescription>
          </Alert>
        </div>
      </Demo>
    </>
  )
}

/* ---------- 4. Refund ladder ---------- */
function RefundDemo() {
  const L = useL()
  const rows = [
    { key: 'l1', label: L({ ar: 'المستوى 1 · تلقائي', en: 'Level 1 · Automatic' }), value: L({ ar: 'لما يلغي المزود أو ما يحضر', en: 'When the provider cancels or doesn’t show' }) },
    { key: 'l2', label: L({ ar: 'المستوى 2 · الدعم', en: 'Level 2 · Support' }), value: L({ ar: 'لين 500 ر.س', en: 'Up to SAR 500' }) },
    { key: 'l3', label: L({ ar: 'المستوى 3 · المالية', en: 'Level 3 · Finance' }), value: L({ ar: 'لين 2,000 ر.س · هنا الحين', en: 'Up to SAR 2,000 · here now' }) },
    { key: 'l4', label: L({ ar: 'المستوى 4 · المدير المالي', en: 'Level 4 · Finance manager' }), value: L({ ar: 'فوق 2,000 ر.س', en: 'Above SAR 2,000' }) },
  ]
  const decline = { key: 'decline', label: L({ ar: 'ارفض', en: 'Decline' }), icon: 'close-circle', variant: 'outline' }
  const approve = { key: 'approve', label: L({ ar: 'وافق على الاسترداد', en: 'Approve refund' }), icon: 'tick-circle' }
  const supportReason = L({ ar: 'توافق عليه المالية: المبلغ فوق 500 ر.س', en: 'Finance approves this: the amount is above SAR 500' })
  return (
    <>
      <Demo label="RF-0912 · 1,800 of 4,500 → level 3 Finance (B 1008:4583 / EN 1014:16436)">
        <div className="flex w-full max-w-3xl flex-col gap-4">
          <ActionGroup actions={[decline, approve]} />
          <RecordHeaderCard
            icon="money"
            title={L({ ar: 'استرداد جزئي لزيارة منزلية', en: 'Partial refund for a home visit' })}
            meta={L({ ar: 'نورة العتيبي · طلبته سارة العنزي 8 رجب 11:20 ص', en: 'Noura Al-Otaibi · requested by Sara Al-Anazi 8 Rajab 11:20 am' })}
            badge={{ label: L({ ar: 'بانتظار المالية', en: 'Waiting for finance' }), variant: 'warning' }}
          />
          <RefundLadderCard level={2} rows={rows} />
        </div>
      </Demo>
      <Demo label="Support view (B 1008:5045 / EN 1014:17166): both actions disabled, tooltip drawn open, Info alert">
        <div className="flex w-full max-w-3xl flex-col gap-4">
          <ActionGroup actions={[{ ...decline, disabledReason: supportReason }, { ...approve, disabledReason: supportReason, tooltipOpen: true }]} />
          <Alert variant="info">
            <AlertDescription className="type-label-sm">
              {L({
                ar: 'المبلغ فوق سقف الدعم (500 ر.س)، فالموافقة عند المالية. تقدر تتابعه من هنا.',
                en: 'The amount is above the support ceiling (SAR 500), so finance approves it. You can follow it from here.',
              })}
            </AlertDescription>
          </Alert>
        </div>
      </Demo>
    </>
  )
}

/* ---------- 5. Sensitive change ---------- */
function SensitiveChangeDemo() {
  const L = useL()
  const locale = useLocale()
  const [open, setOpen] = React.useState(false)
  const [result, setResult] = React.useState(null)
  return (
    <>
      <Demo label="Taiba · Nabdi bookings 10% → 9% from 1 Shaaban 1448 (= 9 Jan 2027). Edit (A 25:11532 / EN 28:25993) → Confirm (A 25:11656 / EN 28:26080) with the audit link always on.">
        <Button variant="outline" onClick={() => setOpen(true)}>
          {L({ ar: 'عدّل العمولة', en: 'Edit commission' })}
        </Button>
        {result && (
          <span className="type-caption text-muted-foreground" dir="ltr">
            onConfirm → {JSON.stringify(result)}
          </span>
        )}
      </Demo>
      <SensitiveChange
        open={open}
        onOpenChange={setOpen}
        onConfirm={setResult}
        edit={{
          title: L({ ar: 'عدّل العمولة', en: 'Edit commission' }),
          description: L({ ar: 'مستشفى طيبة · العقد NB-CT-1447-0021', en: 'Taiba Hospital · contract NB-CT-1447-0021' }),
          scopeCaption: L({ ar: 'على المدفوعات الجديدة بس', en: 'new payments only' }),
          info: L({
            ar: 'الحجوزات المدفوعة قبل 1 شعبان تبقى على 10%. التغيير يتسجّل في سجل التدقيق باسمك.',
            en: 'Bookings paid before 1 Shaaban stay at 10%. The change is logged in the audit log under your name.',
          }),
        }}
        item={{
          label: L({ ar: 'البند', en: 'Item' }),
          value: 'bookings',
          options: [
            { value: 'bookings', label: L({ ar: 'حجوزات نبضي', en: 'Nabdi bookings' }) },
            { value: 'homeCare', label: L({ ar: 'الرعاية المنزلية', en: 'Home care' }) },
            { value: 'lab', label: L({ ar: 'طلبات المختبر', en: 'Lab orders' }) },
          ],
        }}
        values={{
          currentLabel: L({ ar: 'العمولة الحالية', en: 'Current commission' }),
          newLabel: L({ ar: 'العمولة الجديدة', en: 'New commission' }),
          current: '10',
          initial: '9',
          unit: '%',
        }}
        appliesFrom="2027-01-09"
        minDate="2026-12-20"
        reason={{
          initial: L({ ar: 'تخفيض متفق عليه مقابل زيادة الحجوزات في فرع الشوقية.', en: 'Agreed reduction in return for more bookings at the Al Shawqiyah branch.' }),
        }}
        confirm={{
          title: L({ ar: 'تأكّد تغيير العمولة', en: 'Confirm commission change' }),
          description: ({ value, appliesFrom }) =>
            locale === 'ar'
              ? `حجوزات نبضي لمستشفى طيبة من 10% إلى ${value}%، من ${formatHijri(appliesFrom, 'ar')}. يطبّق على المدفوعات الجديدة بس، ويتسجّل في سجل التدقيق.`
              : `Nabdi bookings for Taiba Hospital from 10% to ${value}%, from ${formatHijri(appliesFrom, 'en')}. Applies to new payments only and is logged in the audit log.`,
        }}
        auditHref="/settings"
      />
    </>
  )
}

/* ---------- 6. Change history + statement ---------- */
function TablesDemo() {
  const L = useL()
  const payments = [sar(128400), sar(54900), sar(31300)]
  const gross = payments.reduce((s, x) => s + x, 0)
  const commission = Math.round((gross * 10) / 100)
  const fees = Math.round((gross * 25) / 1000)
  const refund = sar(1800)
  const deductions = [commission, vat(commission), fees, vat(fees), refund]
  const totalDeductions = deductions.reduce((s, x) => s + x, 0)
  const history = [
    {
      key: 'scheduled',
      change: L({ ar: 'حجوزات نبضي: من 10% إلى 9%', en: 'Nabdi bookings: from 10% to 9%' }),
      note: L({ ar: 'السبب: تخفيض متفق عليه مقابل زيادة الحجوزات في فرع الشوقية.', en: 'Reason: agreed reduction in return for more bookings at the Al Shawqiyah branch.' }),
      badge: { label: L({ ar: 'مجدول', en: 'Scheduled' }), variant: 'info' },
      by: L({ ar: 'ريم الحربي · مشرفة عامة', en: 'Reem Al-Harbi · Super admin' }),
      from: L({ ar: '1 شعبان 1448', en: '1 Shaaban 1448' }),
    },
    {
      key: 'homecare',
      change: L({ ar: 'الرعاية المنزلية: من 15% إلى 12%', en: 'Home care: from 15% to 12%' }),
      note: L({ ar: 'السبب: تجديد اتفاقية الرعاية المنزلية', en: 'Reason: home care agreement renewed' }),
      by: L({ ar: 'فهد القحطاني · مدير المالية', en: 'Fahad Al-Qahtani · Finance manager' }),
      from: L({ ar: '3 ربيع الآخر 1447', en: '3 Rabi II 1447' }),
    },
    {
      key: 'start',
      change: L({ ar: 'بداية العقد: حجوزات نبضي 10%', en: 'Contract start: Nabdi bookings 10%' }),
      note: L({ ar: 'من قالب المستشفيات · الإصدار 4', en: 'From the hospitals template · version 4' }),
      by: L({ ar: 'ريم الحربي · مشرفة عامة', en: 'Reem Al-Harbi · Super admin' }),
      from: L({ ar: '14 محرم 1447', en: '14 Muharram 1447' }),
    },
  ]
  const groups = [
    {
      key: 'payments',
      title: L({ ar: 'المدفوعات حسب الخدمة', en: 'Payments by service' }),
      rows: [
        { key: 'clinics', label: L({ ar: 'الكشف والعيادات · 286 دفعة', en: 'Clinics · 286 payments' }), amount: payments[0] },
        { key: 'home', label: L({ ar: 'الرعاية المنزلية · 74 زيارة', en: 'Home care · 74 visits' }), amount: payments[1] },
        { key: 'imaging', label: L({ ar: 'الأشعة والمختبر · 52 طلب', en: 'Imaging and lab · 52 orders' }), amount: payments[2] },
        { key: 'total', label: L({ ar: 'المجموع', en: 'Total' }), amount: gross },
      ],
    },
    {
      key: 'deductions',
      title: L({ ar: 'الخصومات', en: 'Deductions' }),
      rows: [
        { key: 'commission', label: <>{L({ ar: 'عمولة نبضي · ', en: 'Nabdi commission · ' })}{ltr('10%')}</>, amount: deductions[0] },
        { key: 'vatCommission', label: <>{L({ ar: 'ضريبة على العمولة · ', en: 'VAT on commission · ' })}{ltr('15%')}</>, amount: deductions[1] },
        { key: 'fees', label: <>{L({ ar: 'رسوم الدفع · ', en: 'Payment fees · ' })}{ltr('2.5%')}</>, amount: deductions[2] },
        { key: 'vatFees', label: <>{L({ ar: 'ضريبة على الرسوم · ', en: 'VAT on fees · ' })}{ltr('15%')}</>, amount: deductions[3] },
        {
          key: 'refund',
          label: (
            <>
              {L({ ar: 'استرداد ', en: 'Refund ' })}
              {ltr('RF-0912')}
              {L({ ar: ' · غلطة المزود', en: ' · provider at fault' })}
            </>
          ),
          amount: deductions[4],
        },
        { key: 'total', label: L({ ar: 'مجموع الخصومات', en: 'Total deductions' }), amount: totalDeductions },
      ],
    },
    {
      key: 'net',
      title: L({ ar: 'الصافي', en: 'Net' }),
      rows: [
        { key: 'net', label: L({ ar: 'الصافي للمزود', en: 'Net to provider' }), amount: gross - totalDeductions },
        { key: 'to', label: L({ ar: 'يتحوّل إلى', en: 'Paid to' }), value: L({ ar: 'الراجحي · اللي آخره 4417', en: 'Al Rajhi · ending 4417' }) },
        { key: 'date', label: L({ ar: 'موعد التحويل', en: 'Transfer date' }), value: L({ ar: 'الأحد 11 رجب (20 ديسمبر)', en: 'Sun 11 Rajab (20 Dec)' }) },
      ],
    },
  ]
  return (
    <>
      <Demo label="Change history (A 21:8642). The «Scheduled» row and its badge are a filled gap (brief §6b: 9% from 1 Shaaban 1448).">
        <ChangeHistoryCard title={L({ ar: 'سجل تغييرات العمولة', en: 'Commission change history' })} rows={history} auditHref="/settings" className="w-full max-w-3xl" />
      </Demo>
      <Demo label={`Taiba statement ST-1448-28 (B 1020:4649 / EN 1024:16663) · computed net ${formatMoney(gross - totalDeductions, 'en')} (expected SAR 181,951.25)`}>
        <div className="flex w-full max-w-3xl flex-col gap-4">
          <RecordHeaderCard
            icon="building-3"
            title={L({ ar: 'كشف مستشفى طيبة التخصصي', en: 'Taiba Specialist Hospital statement' })}
            meta={
              <>
                {ltr('ST-1448-28')}
                {L({ ar: ' · من 4 لين 10 رجب · 412 دفعة مكتملة', en: ' · 4–10 Rajab · 412 completed payments' })}
              </>
            }
            badge={{ label: L({ ar: 'جاهز', en: 'Ready' }), variant: 'success' }}
          />
          <StatementCards groups={groups} />
        </div>
      </Demo>
    </>
  )
}

/* ---------- 7. In-card action row ---------- */
function ActionRowDemo() {
  const L = useL()
  return (
    <Demo label="ActionGroup: reading order [secondary…, primary]; AR primary rightmost, EN primary last. A disabled action keeps a tooltip naming who can do it (hover or focus).">
      <ActionGroup
        className="w-full max-w-3xl rounded-xl border border-border bg-card p-4"
        actions={[
          { key: 'decline', label: L({ ar: 'ارفض', en: 'Decline' }), icon: 'close-circle', variant: 'outline' },
          {
            key: 'approve',
            label: L({ ar: 'وافق على الاسترداد', en: 'Approve refund' }),
            icon: 'tick-circle',
            disabledReason: L({ ar: 'توافق عليه المالية: المبلغ فوق 500 ر.س', en: 'Finance approves this: the amount is above SAR 500' }),
          },
        ]}
      />
    </Demo>
  )
}

export function ShowcaseH() {
  return (
    <>
      <Section id="flow-request-stepper" title="Request stepper + supplier documents" figma="A 19:12730 · 19:13372 · 28:14858 · 34:9391 · B 1028:3494" code={`${CODE}request-stepper.jsx`}>
        <RequestStepperDemo />
      </Section>
      <Section id="flow-documents" title="Document check row + document viewer" figma="A 19:12730 · 24:11925 · 28:25756" code={`${CODE}document-check.jsx`}>
        <DocumentsDemo />
      </Section>
      <Section id="flow-settlement" title="Settlement run" figma="B 1019:2721 · 3166 · 3623 · 4059 · 4519 (EN 1024:11816…14718)" code={`${CODE}settlement-run.jsx`}>
        <SettlementDemo />
      </Section>
      <Section id="flow-refund" title="Refund ladder" figma="B 1008:4583 · 1014:16436 · 1008:5045 · 1014:17166" code={`${CODE}refund-ladder.jsx`}>
        <RefundDemo />
      </Section>
      <Section id="flow-sensitive-change" title="Sensitive-change dialog pair" figma="A 25:11532 · 25:11656 · 28:25993 · 28:26080 · C 1011:4004" code={`${CODE}sensitive-change.jsx`}>
        <SensitiveChangeDemo />
      </Section>
      <Section id="flow-tables" title="Change history + statement cards" figma="A 21:8642 · B 1020:4649 · 1024:16663" code={`${CODE}history-statement.jsx`}>
        <TablesDemo />
      </Section>
      <Section id="flow-role-actions" title="In-card actions with role tooltip" figma="B 1019:4059 · 1008:5045 · 1028:3494" code={`${CODE}role-gate.jsx`}>
        <ActionRowDemo />
      </Section>
    </>
  )
}

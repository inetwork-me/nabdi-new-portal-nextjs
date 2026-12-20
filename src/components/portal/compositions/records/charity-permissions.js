// Charity roles × abilities (WAVE0_MAP §4.14, file C Roles 2016:1260 · matrix 2016:1613 / EN 2019:6586), word for word
// from Figma, AR + EN. Shared data: the Wave 1+ Team › Roles page renders it and role checks can read it.
// Cell values: true = can (tick) · false = can't (minus) · 'member' = only when also a committee member («إذا عضو»)
// · 'nonMoney' = only for non-money matters («غير مالي»). Committee member is an add-on role on top of any other role.

/** The five charity roles, in column order (Figma: admin first at the start). icon = role card tile. */
export const CHARITY_ROLES = [
  {
    key: 'admin',
    icon: 'crown-1',
    label: { ar: 'مدير الجمعية', en: 'Charity admin' },
    desc: { ar: 'كل شي، ومنه الفريق والحساب البنكي', en: 'Everything, including the team and bank account' },
  },
  {
    key: 'caseManager',
    icon: 'clipboard-text',
    label: { ar: 'مسؤول الحالات', en: 'Case manager' },
    desc: { ar: 'المستفيدين والحالات واختيار المزود', en: 'Beneficiaries, cases and choosing the provider' },
  },
  {
    key: 'finance',
    icon: 'wallet-money',
    label: { ar: 'المسؤول المالي', en: 'Finance officer' },
    desc: { ar: 'الدفعات والفواتير والنزاعات', en: 'Payments, invoices and disputes' },
  },
  {
    key: 'committee',
    icon: 'security-user',
    addOn: true,
    label: { ar: 'عضو اللجنة', en: 'Committee member' },
    desc: { ar: 'يصوّت على عروض الحالات الكبيرة', en: 'Votes on offers for large cases' },
  },
  {
    key: 'viewer',
    icon: 'eye',
    label: { ar: 'مطّلع', en: 'Viewer' },
    desc: { ar: 'يشوف بس، بدون أي تعديل', en: 'View only, no changes' },
  },
]

const row = (key, ar, en, admin, caseManager, finance, committee, viewer) => ({
  key,
  label: { ar, en },
  cells: { admin, caseManager, finance, committee, viewer },
})

/** Ability groups (Cases · Beneficiaries · Money · Charity) with per-role cells, exactly as drawn. */
export const CHARITY_PERMISSION_GROUPS = [
  {
    key: 'cases',
    label: { ar: 'الحالات', en: 'Cases' },
    rows: [
      row('publishCase', 'ينشر حالة ويعدّلها', 'Publish and edit a case', true, true, false, false, false),
      row('viewOffers', 'يشوف العروض ويقارنها', 'View and compare offers', true, true, true, true, true),
      row('sendToCommittee', 'يرسل العروض للجنة', 'Send offers to the committee', true, true, false, false, false),
      row('vote', 'يصوّت على العروض', 'Vote on offers', 'member', 'member', 'member', true, false),
      row('chooseProvider', 'يختار المزود', 'Choose the provider', true, true, false, false, false),
    ],
  },
  {
    key: 'beneficiaries',
    label: { ar: 'المستفيدون', en: 'Beneficiaries' },
    rows: [
      row('editBeneficiaries', 'يضيف مستفيد ويعدّله', 'Add and edit beneficiaries', true, true, false, false, false),
      row('socialAssessment', 'يشوف التقييم الاجتماعي', 'See the social assessment', true, true, false, false, false),
    ],
  },
  {
    key: 'money',
    label: { ar: 'المال', en: 'Money' },
    rows: [
      row('releasePayments', 'يصرف العربون والدفعات', 'Release deposits and payments', true, false, true, false, false),
      row('approveInvoices', 'يعتمد الفاتورة والإضافات', 'Approve invoices and extras', true, false, true, false, false),
      row('openDispute', 'يفتح نزاع', 'Open a dispute', true, 'nonMoney', true, false, false),
      row('seePayments', 'يشوف المدفوعات والكشوف', 'See payments and statements', true, false, true, false, true),
    ],
  },
  {
    key: 'charity',
    label: { ar: 'الجمعية', en: 'Charity' },
    rows: [
      row('manageTeam', 'يدعو مستخدمين ويغيّر أدوارهم', 'Invite users and change roles', true, false, false, false, false),
      row('editCharity', 'يعدّل بيانات الجمعية والحساب البنكي', 'Edit charity details and bank account', true, false, false, false, false),
      row('reports', 'يشوف التقارير ويصدّرها', 'View and export reports', true, false, true, false, true),
    ],
  },
]

const ROWS = Object.fromEntries(CHARITY_PERMISSION_GROUPS.flatMap((g) => g.rows.map((r) => [r.key, r])))

/**
 * Can a user do this ability? roles = the user's role keys, e.g. ['finance', 'committee'] (committee is an add-on).
 * 'member' cells pass only when the user also holds 'committee'; 'nonMoney' passes only when ctx.nonMoney is true.
 */
export function charityCan(roles = [], ability, ctx = {}) {
  const r = ROWS[ability]
  if (!r) return false
  const list = Array.isArray(roles) ? roles : [roles]
  return list.some((role) => {
    const v = r.cells[role]
    if (v === 'member') return list.includes('committee')
    if (v === 'nonMoney') return !!ctx.nonMoney
    return v === true
  })
}

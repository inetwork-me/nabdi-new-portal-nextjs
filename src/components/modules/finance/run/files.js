// Files the run hands out (mocked, browser-made). No patient details in any of them (brief §7 rule 10): provider ids,
// names and amounts only; refunds by id.
//   Bank file  NB-BF-1448-28.xml: a SARIE-style bulk transfer list of the paid lines (held / negative lines left out).
//   Report     ST-1448-28-report.xlsx: one row per provider line (or the week's parts for a past week).
import { formatAmount } from '@/lib/money'
import { downloadBlob } from '@/lib/pdf'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'

const esc = (s) => String(s ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c])
const sar = (h) => formatAmount(h ?? 0, { decimals: true }).replace(/,/g, '')
/** Riyals as a number for spreadsheet cells. */
export const riyals = (h) => Number(((h ?? 0) / 100).toFixed(2))

/** The bank file's XML text. paid: live lines that are transferred (isPaid). */
export function bankFileXml(st, paid = []) {
  const total = paid.reduce((s, l) => s + l.net, 0)
  const rows = paid.map((l) => `  <Transfer provider="${esc(l.providerId)}" name="${esc(l.providerName?.en ?? '')}" amount="${sar(l.net)}" currency="SAR"/>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<BulkTransfer file="${esc(st.bankFile ?? '')}" settlement="${esc(st.id)}" format="SARIE" debitAccountLast4="${esc(st.bankAccount?.last4 ?? '')}" valueDate="${esc(st.transferOn)}" count="${paid.length}" total="${sar(total)}">`,
    ...rows,
    '</BulkTransfer>',
    '',
  ].join('\n')
}

export function downloadBankFile(st, paid, name) {
  downloadBlob(name, new Blob([bankFileXml(st, paid)], { type: 'application/xml' }))
}

/** Spreadsheet bytes from rows (first row = header). */
export function downloadXlsx(name, rows, { sheet, rtl }) {
  downloadBlob(name, new Blob([xlsxDocument(rows, { sheet, rtl })], { type: XLSX_TYPE }))
}

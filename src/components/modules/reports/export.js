'use client'

// Report files (WAVE9_MAP §9.11, §10, §15 "Reports"; lead decisions 6–7). The Export dialog and the in-card PDF / Excel
// buttons build the same file from reportSections() — platform counts and totals only, never a patient — log it
// (audit report.export, reports.js applyReportExport) and download it: PDF via lib/pdf (A4, RTL in Arabic), Excel via
// lib/xlsx (RTL sheet in Arabic; money in riyals). Toasts: dialog → Success «جهّزنا التقرير · بدأ تنزيل تقرير … لسنة 1448،
// ووصلتك نسخة على إيميلك.»; cards → Info «بدأ التنزيل · الملف يوصل خلال ثواني.».
import * as React from 'react'
import { formatHijri } from '@/lib/dates'
import { documentPdf, downloadBlob } from '@/lib/pdf'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { logReportExport, periodRange, periodYear, readyReport, reportFileName, reportFor, reportSections } from '@/lib/domain/reports'
import { notify } from '@/components/nabdi/notify'
import { useReportText } from './text'

/** Label + display value of one file row (labels from reports.*, values in Latin digits). */
function rowText(x, sectionKey, r) {
  const { t } = x
  let label
  if (sectionKey === 'summary') label = t(`file.rows.${r.key}`)
  else if (sectionKey === 'byMonth') label = `${x.monthLong(r.month)} ${r.year ?? ''}`.trim()
  else if (sectionKey === 'byType') label = t(`type.${r.key}`)
  else if (sectionKey === 'byCity') label = t(`city.${r.key}`)
  else if (sectionKey === 'topProviders') label = x.pick(r.name)
  const value = r.unit === 'money' ? x.money(r.value) : r.unit === 'percent' ? x.pct(r.value, 1) : r.unit === 'rating' ? t('quality.ratingOf', { value: String(r.value) }) : x.num(r.value)
  return { label, value }
}

/** → async ({ reportKey, period, format, emailCopy, origin }) => file name | null. */
export function useReportExport() {
  const x = useReportText()
  return React.useCallback(
    async ({ reportKey, period, format = 'pdf', emailCopy = false, origin = 'dialog' }) => {
      const { t, locale } = x
      const rep = readyReport(reportKey)
      const report = reportFor(period)
      if (!rep || !report || report.empty) {
        notify.error(t('export.error'))
        return null
      }
      // Months of a year tab carry no year: give them the tab's year for the file.
      const withYear = {
        ...report,
        valueByMonth: report.valueByMonth.map((m) => ({
          year: Number(report.sourceYear),
          ...m,
        })),
      }
      const sections = reportSections(reportKey, withYear)
      const file = reportFileName(reportKey, period, format)
      const entry = logReportExport({
        reportKey,
        period,
        format,
        emailCopy,
        file,
        origin,
      })
      if (!entry) {
        notify.error(t('export.error'))
        return null
      }
      const title = t('file.title', { report: x.pick(rep.title) })
      const sub = t('file.period', periodRange(period, locale))
      try {
        if (format === 'excel') {
          const table = [[t(`file.colItem`), t('file.colValue'), t('file.colVolume')]]
          for (const s of sections) {
            table.push([t(`file.sections.${s.key}`), '', ''])
            for (const r of s.rows) {
              const { label } = rowText(x, s.key, r)
              const v = r.unit === 'money' ? r.value / 100 : r.unit === 'percent' ? x.pct(r.value, 1) : r.value
              table.push([label, v, r.volume ?? ''])
            }
          }
          const bytes = xlsxDocument([[title], [sub], [], ...table, [], [t('file.footer')]], { sheet: t('file.sheet'), rtl: locale === 'ar' })
          downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
        } else {
          const blob = await documentPdf({
            dir: locale === 'ar' ? 'rtl' : 'ltr',
            title,
            subtitle: sub,
            sections: sections.map((s) => ({
              heading: t(`file.sections.${s.key}`),
              rows: s.rows.map((r) => {
                const { label, value } = rowText(x, s.key, r)
                return {
                  label,
                  value: r.volume != null ? `${t(`top.${r.volumeUnit === 'orders' ? 'orders' : 'bookings'}`, { count: x.num(r.volume) })} · ${value}` : value,
                }
              }),
            })),
            footer: t('file.footer'),
          })
          downloadBlob(file, blob)
        }
      } catch {
        notify.error(t('export.error'))
        return null
      }
      if (origin === 'card') {
        notify.info(t('export.downloadToast'), {
          description: t('export.downloadBody'),
        })
      } else {
        const name = locale === 'en' ? x.pick(rep.title).toLowerCase() : x.pick(rep.title)
        const copy = emailCopy ? t('export.copy') : ''
        const year = periodYear(period)
        const body = year
          ? t('export.toastBodyYear', { report: name, year, copy })
          : t('export.toastBodyRange', {
              report: name,
              from: formatHijri(period.from, locale),
              to: formatHijri(period.to, locale),
              copy,
            })
        notify.success(t('export.toast'), { description: body })
      }
      return file
    },
    [x],
  )
}

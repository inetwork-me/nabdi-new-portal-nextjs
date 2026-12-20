'use client'

// Supply list export (no toast drawn: Wave 5 11.11 reused, «جهّزنا الملف · supply-<section>-1448-07-08.xlsx»). The page
// passes the table (labels already applied); the file is built client-side (.xlsx), downloaded and logged in the audit
// (area supply). Supply has no patient data, so no row ever carries one.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { logSupplyExport, supplyExportFileName } from '@/lib/domain/supply-sections'
import { notify } from '@/components/nabdi/notify'
import { useSupplyText } from './text'

/** → (section, table: [[header…], [row…]…]) => file name | null. */
export function useSupplyExport() {
  const t = useTranslations('supply')
  const x = useSupplyText()
  return React.useCallback(
    (section, table) => {
      const file = supplyExportFileName(section, toHijri(DEMO_TODAY))
      const entry = logSupplyExport({ file, section, rows: Math.max(0, (table?.length ?? 1) - 1) })
      if (!entry) {
        notify.error(t('export.error'))
        return null
      }
      const bytes = xlsxDocument(table ?? [], { sheet: t(`nav.${section}`), rtl: x.locale === 'ar' })
      downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
      notify.success(t('export.toast'), { description: file })
      return file
    },
    [t, x.locale],
  )
}

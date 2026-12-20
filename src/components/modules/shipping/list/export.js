'use client'

// Shipments / Late export (no toast drawn: the Wave 5–7 «جهّزنا الملف · <file>» reused, WAVE8_MAP §15). .xlsx of the
// shown rows: id · order · waybill · carrier · zone · status · due · late reason — never the patient's name, mobile or
// address. Logged in the audit (area shipping, shipments.export).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { logShippingExport, shipmentBadge, shippingExportFileName, shippingExportRows } from '@/lib/domain/shipping'
import { notify } from '@/components/nabdi/notify'
import { useShipText } from '../shared'

/** → (tab, rows) => file | null. */
export function useShippingExport() {
  const t = useTranslations('shipping')
  const tl = useTranslations('shipping.list.export')
  const x = useShipText()
  return React.useCallback(
    (tab, rows) => {
      const file = shippingExportFileName(tab, toHijri(DEMO_TODAY))
      const data = shippingExportRows(rows)
      const entry = logShippingExport({ file, tab, rows: data.length })
      if (!entry) {
        notify.error(t('export.error'))
        return null
      }
      const keys = ['id', 'order', 'waybill', 'carrier', 'zone', 'status', 'due', 'reason']
      const status = (r) => {
        const b = shipmentBadge(rows.find((s) => s.id === r.id))
        return b.status === 'late' ? x.late(b.days) : x.status(b.status)
      }
      const table = [
        keys.map((k) => tl(k)),
        ...data.map((r) => [r.id, r.order, r.waybill, x.carrier(r.carrier), t('zoneLine', { zone: x.city(r.city), speed: x.speed(r.speed) }), status(r), x.absolute(r.dueAt), r.reason ? x.pick(r.reason) : '']),
      ]
      const bytes = xlsxDocument(table, { sheet: tl('sheet'), rtl: x.locale === 'ar' })
      downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
      notify.success(t('export.toast'), { description: file })
      return file
    },
    [t, tl, x],
  )
}

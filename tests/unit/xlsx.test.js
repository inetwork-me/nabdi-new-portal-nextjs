import { describe, expect, it } from 'vitest'
import { crc32, xlsxDocument } from '@/lib/xlsx'

// The built-in .xlsx writer (Providers export, Figma toast 9.9 providers-1448-07-08.xlsx): a valid ZIP with the parts
// Excel needs, Arabic kept as UTF-8, RTL sheet for Arabic.
const text = (bytes) => new TextDecoder().decode(bytes)

describe('xlsx', () => {
  it('crc32 matches the standard check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
  it('writes a ZIP with the workbook parts, the rows and an RTL sheet', () => {
    const bytes = xlsxDocument([['رقم', 'الاسم'], ['PR-0009', 'مستشفى طيبة & <ok>'], [1, null]], { sheet: 'مزودو الخدمة', rtl: true })
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    const s = text(bytes)
    for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/styles.xml']) expect(s).toContain(part)
    expect(s).toContain('rightToLeft="1"')
    expect(s).toContain('مستشفى طيبة &amp; &lt;ok&gt;')
    expect(s).toContain('<c r="A3"><v>1</v></c>')
    expect(s).toContain('name="مزودو الخدمة"')
  })
})

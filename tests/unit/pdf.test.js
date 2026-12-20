import { describe, expect, it } from 'vitest'
import { jpegPagesToPdf } from '@/lib/pdf'

describe('jpegPagesToPdf', () => {
  it('writes a PDF whose xref offsets point at each object', async () => {
    const page = { bytes: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]), width: 10, height: 14 }
    const blob = jpegPagesToPdf([page, page])
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const text = new TextDecoder('latin1').decode(bytes)
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/Count 2')
    const xref = Number(/startxref\n(\d+)/.exec(text)[1])
    expect(text.slice(xref, xref + 4)).toBe('xref')
    const offsets = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
    expect(offsets).toHaveLength(8) // catalog, pages, 2 × (page, contents, image)
    offsets.forEach((o, i) => expect(text.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`))
  })
})

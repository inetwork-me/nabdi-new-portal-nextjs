// Client-side PDF files (brief §6e "files are generated client-side; a simple PDF is fine"). No PDF library: each A4
// page is drawn on a canvas (the browser shapes Arabic and lays out RTL) and embedded as a JPEG image in a minimal
// PDF 1.4 document. Used by the Payment tab (invoice, case report, documents) and later by Payments & bills.
//   const pdf = await documentPdf({ dir: 'rtl', title, subtitle, sections: [{ heading, rows: [[label, value]] }], footer })
//   downloadBlob(`${id}.pdf`, pdf)
import { withBase } from '@/lib/demo'

const A4 = { w: 595.28, h: 841.89 } // points
const SCALE = 2 // canvas px per point
const enc = new TextEncoder()

/** Assemble a PDF from JPEG pages: [{ bytes: Uint8Array (JPEG), width, height (px) }] → Blob. */
export function jpegPagesToPdf(pages) {
  const chunks = []
  const offsets = []
  let length = 0
  const push = (part) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part
    chunks.push(bytes)
    length += bytes.length
  }
  const obj = (n, body) => {
    offsets[n] = length
    push(`${n} 0 obj\n`)
    for (const b of [].concat(body)) push(b)
    push('\nendobj\n')
  }
  const n = pages.length
  // 1 catalog · 2 pages · then per page: page, contents, image
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`)
  pages.forEach((p, i) => {
    const pageN = 3 + i * 3
    const draw = `q ${A4.w} 0 0 ${A4.h} 0 0 cm /Im${i} Do Q`
    obj(pageN, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im${i} ${pageN + 2} 0 R >> >> /Contents ${pageN + 1} 0 R >>`)
    obj(pageN + 1, [`<< /Length ${draw.length} >>\nstream\n`, draw, '\nendstream'])
    obj(pageN + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, '\nendstream'])
  })
  const xref = length
  const count = 3 + n * 3
  push(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for (let i = 1; i < count; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}

const fontFamily = () => (typeof document !== 'undefined' ? getComputedStyle(document.body).fontFamily : 'sans-serif')

async function canvasJpeg(canvas) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92))
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height }
}

/**
 * A plain document: title, subtitle, sections of label/value rows (a row may be { label, value, strong }), optional
 * paragraphs ({ text }) and a footer line on every page. dir 'rtl' for Arabic. → Promise<Blob> (application/pdf).
 */
export async function documentPdf({ dir = 'rtl', title, subtitle, sections = [], footer }) {
  if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready
  const W = Math.round(A4.w * SCALE)
  const H = Math.round(A4.h * SCALE)
  const M = 56 * SCALE // margin
  const family = fontFamily()
  const rtl = dir === 'rtl'
  const start = rtl ? W - M : M
  const end = rtl ? M : W - M
  const pages = []
  let canvas
  let ctx
  let y
  const newPage = () => {
    canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    ctx.direction = dir
    ctx.textBaseline = 'alphabetic'
    pages.push(canvas)
    y = M
    if (footer) {
      font(9, 400)
      ctx.fillStyle = '#6b6b7b'
      ctx.textAlign = 'center'
      ctx.fillText(footer, W / 2, H - M / 2)
    }
  }
  const font = (pt, weight) => void (ctx.font = `${weight} ${pt * SCALE}px ${family}`)
  const room = (need) => {
    if (y + need > H - M) newPage()
  }
  const text = (s, x, align, color = '#1d1b26') => {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(String(s ?? ''), x, y)
  }
  const fit = (s, maxW) => {
    let out = String(s ?? '')
    if (ctx.measureText(out).width <= maxW) return out
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1)
    return `${out.trimEnd()}…`
  }
  const wrap = (s, maxW) => {
    const words = String(s ?? '').split(/\s+/)
    const lines = []
    let line = ''
    for (const w of words) {
      const next = line ? `${line} ${w}` : w
      if (ctx.measureText(next).width > maxW && line) {
        lines.push(line)
        line = w
      } else line = next
    }
    if (line) lines.push(line)
    return lines
  }

  newPage()
  font(18, 700)
  y += 18 * SCALE
  text(title, start, 'start')
  if (subtitle) {
    font(10, 400)
    y += 18 * SCALE
    text(subtitle, start, 'start', '#6b6b7b')
  }
  y += 14 * SCALE
  for (const sec of sections) {
    room(48 * SCALE)
    y += 18 * SCALE
    if (sec.heading) {
      font(12, 700)
      text(sec.heading, start, 'start', '#5B3A8E')
      y += 8 * SCALE
    }
    for (const r of sec.rows ?? []) {
      const row = Array.isArray(r) ? { label: r[0], value: r[1] } : r
      if (row.text != null) {
        font(10, 400)
        for (const line of wrap(row.text, W - 2 * M)) {
          room(16 * SCALE)
          font(10, 400) // a new page sets the footer font
          y += 15 * SCALE
          text(line, start, 'start')
        }
        continue
      }
      room(24 * SCALE)
      y += 20 * SCALE
      font(10, row.strong ? 700 : 400)
      // Long labels are cut to 60% of the width so they never run into the value.
      text(fit(row.label, (W - 2 * M) * 0.6), start, 'start', row.strong ? '#1d1b26' : '#4a4858')
      text(row.value, end, 'end')
      ctx.strokeStyle = '#e7e5ee'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(M, y + 8 * SCALE)
      ctx.lineTo(W - M, y + 8 * SCALE)
      ctx.stroke()
    }
  }
  return jpegPagesToPdf(await Promise.all(pages.map(canvasJpeg)))
}

/** Save a Blob as a file in the browser's downloads. */
export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** A static file shipped with the site (public/…), through the base path. */
export const staticHref = (path) => withBase(path)

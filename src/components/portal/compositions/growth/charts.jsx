'use client'

// Admin charts (WAVE0_MAP §21; Dashboard A 58:10873 / EN 59:11460, Reports B 1040:1046 / EN 1042:2136). Started from the
// Charity report charts (records/charts.jsx now re-exports these). One chart per card; chart-1 purple-700, chart-2
// purple-300 for the CURRENT (unfinished) bar with a muted value label, chart-3 blue / chart-4 green for donut slices.
// Never gold. Card = the shared portal card (1px border, radius xl, px 24 py 20, gap 16, no shadow): title (Title) +
// desc (Body sm muted), the chart, then a foot line (Caption muted) pinned to the bottom so cards in a row line up.
// Every chart carries a text alternative: the drawing is aria-hidden and a visually hidden table holds the numbers.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { cn } from '@/lib/utils'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, formatNumber } from '@/components/ui/chart'
import { useMediaQuery } from '@/hooks/use-media-query'
import { MeterBar } from '@/components/portal/compositions/shared/meter-bar'

/** Visually hidden data table: the chart's text alternative. rows = [{ key, label, value (display text) }]. */
function ChartTable({ caption, headers, rows }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{headers?.[0]}</th>
          <th scope="col">{headers?.[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <th scope="row">{r.label}</th>
            <td>{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The chart card shell (DS Card, Chart Card layout). footer = one Caption line at the bottom. */
export function RecordsChartCard({ title, description, footer, children, className, ...props }) {
  return (
    <Card data-slot="records-chart-card" className={cn('h-full gap-4 shadow-none md:px-6 md:py-5', className)} {...props}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {children}
      {footer && <p className="mt-auto type-caption text-muted-foreground">{footer}</p>}
    </Card>
  )
}

function useAnimate() {
  return !useMediaQuery('(prefers-reduced-motion: reduce)')
}

/* ------------------------------------------------------------------ */

/**
 * Vertical bars «الصرف حسب الشهر» (2024:1051): plot 190, 4 grid lines, bars 32 wide radius 4 top, values above (12/16).
 * data: [{ key, label (axis: Hijri month), value (number), current? (the "so far" month → chart-2, value muted) }].
 * valueFormatter(v) → bar label text (default 1 decimal). tableHeaders: [label header, value header] for the sr table.
 * Arabic: first month at the right (axis reversed).
 * max: a fixed y-axis top (Reports keeps one scale for both years, map §10.2); default ceil(max × 1.1 / 10) × 10.
 * barSize: bar width (default 32; Reports passes 20 for 12 months, as the 1447 frame draws).
 */
export function VerticalBars({ title, description, footer, data = [], valueFormatter, tableHeaders, max: fixedMax, barSize = 32, className }) {
  const locale = useLocale()
  const rtl = locale === 'ar'
  const animate = useAnimate()
  const fmt = valueFormatter ?? ((v) => formatNumber(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
  const max = Math.max(0, ...data.map((d) => d.value ?? 0))
  const top = fixedMax > 0 ? Math.max(fixedMax, max) : Math.max(10, Math.ceil((max * 1.1) / 10) * 10)
  const ticks = [0, top / 3, (top * 2) / 3, top]
  const config = { value: { label: title, color: 'var(--chart-1)' } }

  const renderValue = (p) => {
    const d = data[p.index]
    // Recharts 3 passes the bar box as x / y / width / height (viewBox is not always set).
    const box = p.x != null ? p : (p.viewBox ?? {})
    if (!d || box.x == null) return null
    return (
      <text
        x={Number(box.x) + Number(box.width) / 2}
        y={Number(box.y) - 4}
        textAnchor="middle"
        fontSize={12}
        className={cn('tabular-nums', d.current ? 'fill-muted-foreground' : 'fill-foreground')}
      >
        {fmt(d.value)}
      </text>
    )
  }

  return (
    <RecordsChartCard title={title} description={description} footer={footer} className={className}>
      <ChartContainer config={config} aria-hidden="true" className="aspect-auto h-[218px] w-full" initialDimension={{ width: 680, height: 218 }}>
        <BarChart data={data} margin={{ top: 20, right: 0, left: 0, bottom: 0 }} barCategoryGap={12}>
          <CartesianGrid vertical={false} />
          <YAxis hide domain={[0, top]} ticks={ticks} />
          <XAxis dataKey="label" reversed={rtl} tickLine={false} axisLine={false} tickMargin={8} height={28} interval={0} />
          <Bar dataKey="value" barSize={barSize} radius={[4, 4, 0, 0]} isAnimationActive={animate}>
            {data.map((d) => (
              <Cell key={d.key ?? d.label} fill={d.current ? 'var(--chart-2)' : 'var(--chart-1)'} />
            ))}
            <LabelList dataKey="value" content={renderValue} />
          </Bar>
        </BarChart>
      </ChartContainer>
      <ChartTable
        caption={title}
        headers={tableHeaders}
        rows={data.map((d) => ({ key: d.key ?? d.label, label: d.srLabel ?? d.label, value: fmt(d.value) }))}
      />
    </RecordsChartCard>
  )
}

/* ------------------------------------------------------------------ */

/**
 * Horizontal bars «الطلبات حسب المدينة» (B 1040:1600). Figma draws rows, not a plotted chart, so this follows Figma:
 * label Body sm (104, start) · MeterBar chart1 (6 px, muted track, fill from the start) · value Label sm (64, centred, end).
 * data: [{ key, label, value }]. Ratio = value / max. Rows gap 14, row gap 12.
 */
export function HorizontalBars({ title, description, footer, data = [], valueFormatter = formatNumber, tableHeaders, className }) {
  const max = Math.max(0, ...data.map((d) => d.value ?? 0)) || 1
  return (
    <RecordsChartCard title={title} description={description} footer={footer} className={className}>
      <ul aria-hidden="true" className="flex flex-col gap-3.5">
        {data.map((d) => (
          <li key={d.key ?? d.label} className="flex min-h-6 items-center gap-3">
            <span className="w-26 shrink-0 truncate type-body-sm text-foreground max-md:w-20">{d.label}</span>
            <MeterBar value={((d.value ?? 0) / max) * 100} tone="chart1" className="flex-1" />
            <span className="w-16 shrink-0 text-center type-label-sm tabular-nums text-foreground">
              <bdi dir="ltr">{valueFormatter(d.value)}</bdi>
            </span>
          </li>
        ))}
      </ul>
      <ChartTable
        caption={title}
        headers={tableHeaders}
        rows={data.map((d) => ({ key: d.key ?? d.label, label: d.label, value: valueFormatter(d.value) }))}
      />
    </RecordsChartCard>
  )
}

/* ------------------------------------------------------------------ */

const SLICE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']
const DOT = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4']

/**
 * Donut «الطلبات حسب النوع» (B 1040:1565): 150 ring, inner radius 0.7, slices chart-1…chart-4 clockwise from the top.
 * Centre: total (Heading 3, Latin digits) over totalLabel (Caption muted). Legend rows py 10: dot 10 · label Body sm ·
 * value Label sm (legendValue(d) → text, e.g. «14 حالة»), Separators between.
 * data: [{ key, label, value }] (up to four slices, chart-1…chart-4; never gold).
 */
export function Donut({ title, description, footer, data = [], total, totalLabel, legendValue, tableHeaders, className }) {
  const animate = useAnimate()
  const slices = data.slice(0, 4)
  const sum = slices.reduce((s, d) => s + (d.value ?? 0), 0)
  const value = (d) => (legendValue ? legendValue(d) : formatNumber(d.value))
  const config = Object.fromEntries(slices.map((d, i) => [d.key ?? `s${i}`, { label: d.label, color: SLICE[i] }]))

  return (
    <RecordsChartCard title={title} description={description} footer={footer} className={className}>
      <div className="flex justify-center" aria-hidden="true">
        <div className="relative size-[150px] shrink-0">
          <ChartContainer config={config} className="aspect-square size-full" initialDimension={{ width: 150, height: 150 }}>
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="label"
                innerRadius={52.5}
                outerRadius={75}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                isAnimationActive={animate}
              >
                {slices.map((d, i) => (
                  <Cell key={d.key ?? i} fill={SLICE[i]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="type-h3 tabular-nums text-foreground">
              <bdi dir="ltr">{total ?? formatNumber(sum)}</bdi>
            </span>
            {totalLabel && <span className="type-caption text-muted-foreground">{totalLabel}</span>}
          </div>
        </div>
      </div>
      <ul aria-hidden="true" className="flex flex-col divide-y divide-border">
        {slices.map((d, i) => (
          <li key={d.key ?? i} className="flex items-center gap-2 py-2.5">
            <span className={cn('size-2.5 shrink-0 rounded-full', DOT[i])} />
            <span className="min-w-0 flex-1 type-body-sm text-foreground">{d.label}</span>
            <span className="shrink-0 type-label-sm tabular-nums text-foreground">
              <bdi dir="ltr">{value(d)}</bdi>
            </span>
          </li>
        ))}
      </ul>
      <ChartTable
        caption={[title, totalLabel ? `${total ?? formatNumber(sum)} ${totalLabel}` : null].filter(Boolean).join(' · ')}
        headers={tableHeaders}
        rows={slices.map((d, i) => ({ key: d.key ?? i, label: d.label, value: value(d) }))}
      />
    </RecordsChartCard>
  )
}

/* ------------------------------------------------------------------ */

/**
 * 12-day trend bars «الحجوزات آخر 12 يوم» (A 58:10873): column 48, bar 28 with r4 top corners, the value above each
 * bar; today (data[i].current) is chart-2 with a muted value, the other days chart-1. Same props as VerticalBars;
 * values are whole numbers.
 */
export function TrendBars({ valueFormatter = (v) => formatNumber(v), barSize = 28, ...props }) {
  return <VerticalBars valueFormatter={valueFormatter} barSize={barSize} {...props} />
}

/** Admin name for the chart card shell (same component). */
export const ChartPanel = RecordsChartCard

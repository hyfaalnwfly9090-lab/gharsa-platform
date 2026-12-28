'use client'

import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, ImageDown, Printer, RotateCcw } from 'lucide-react'
import { downloadDataUrl, renderColumnChartPng } from '@/lib/chart-image'
import { downloadDispenseWorkbook } from '@/lib/excel-export'
import { Button } from '@/components/ui/button'
import { CopyrightLine } from '@/components/copyright-line'
import { inputClass } from '@/components/form-field'
import { useCurrentStaff } from '@/lib/auth'
import { PLANT_CATEGORIES, WILAYAT, beneficiaryLabel, categoryLabel, type PlantCategory } from '@/lib/requests'
import { useRequests } from '@/lib/use-requests'
import {
  EMPTY_FILTERS,
  buildReportRows,
  downloadCsv,
  formatMuscatDate,
  formatMuscatTime,
  totalsByBeneficiary,
  totalsByCategory,
  totalsByMonthDay,
  totalsByWeekday,
  type ReportFilters,
} from '@/lib/reports'
import { formatArabicDate, formatMuscatDateTime, getMuscatParts } from '@/lib/scheduling'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'
import { BreakdownCard, ColumnChart } from './report-charts'

type ChartMode = 'week' | 'month'

const LETTERHEAD = 'منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية'

export function DispenseReports() {
  const { requests, loading, error: dbError } = useRequests()
  const { staff } = useCurrentStaff()
  const [filters, setFilters] = useState<ReportFilters>(EMPTY_FILTERS)
  const [mode, setMode] = useState<ChartMode>('week')

  const rows = useMemo(() => buildReportRows(requests, filters), [requests, filters])
  const chartData = useMemo(() => (mode === 'week' ? totalsByWeekday(rows) : totalsByMonthDay(rows)), [rows, mode])
  const byCategory = useMemo(() => totalsByCategory(rows), [rows])
  const byBeneficiary = useMemo(() => totalsByBeneficiary(rows), [rows])
  const grandTotal = rows.reduce((s, r) => s + r.total, 0)

  const update = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => setFilters((f) => ({ ...f, [key]: value }))
  const hasFilters = Object.values(filters).some(Boolean)
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to)

  const period =
    filters.from || filters.to
      ? `${filters.from ? formatArabicDate(filters.from) : 'البداية'} — ${filters.to ? formatArabicDate(filters.to) : 'اليوم'}`
      : 'جميع الفترات'
  const activeFilters = [
    filters.wilayat && `الولاية: ${filters.wilayat}`,
    filters.category && `الفئة: ${categoryLabel(filters.category)}`,
    filters.employee && `الموظف: ${filters.employee}`,
  ].filter(Boolean)

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function exportExcel() {
    setExporting(true)
    setExportError('')
    try {
      await downloadDispenseWorkbook(rows, {
        periodLabel: period,
        filtersLabel: activeFilters.length > 0 ? activeFilters.join(' · ') : 'بدون فلاتر',
        generatedBy: staff ? `${staff.fullName} (${staff.employeeId})` : '',
      })
    } catch {
      setExportError('تعذّر إنشاء ملف Excel، يرجى المحاولة مرة أخرى.')
    } finally {
      setExporting(false)
    }
  }

  function exportChartPng() {
    const title = mode === 'week' ? 'الشتلات المصروفة فعلياً حسب أيام الأسبوع' : 'الشتلات المصروفة فعلياً حسب أيام الشهر'
    const png = renderColumnChartPng(`${title} — ${period}`, chartData)
    if (png) downloadDataUrl(png, `ghrsa-chart-${mode}-${getMuscatParts(new Date()).dateKey}.png`)
  }

  return (
    <div className="print-root print-report flex flex-col gap-6">
      <header className="hidden flex-col gap-1 border-b-2 border-foreground pb-3 text-center print:flex">
        <p className="text-sm font-semibold">سلطنة عُمان</p>
        <p className="font-heading text-lg font-extrabold">{LETTERHEAD}</p>
        <h1 className="mt-2 font-heading text-xl font-extrabold">تقرير الشتلات المصروفة فعلياً</h1>
        <p className="text-sm">الفترة: {period}</p>
        {activeFilters.length > 0 && <p className="text-sm">{activeFilters.join(' · ')}</p>}
        <p className="text-xs">
          تاريخ الإصدار: {formatMuscatDateTime(new Date().toISOString())}
          {staff && ` · أصدره: ${staff.fullName} (${staff.employeeId})`}
        </p>
      </header>

      <div className="print:hidden">
        <PageTitle
          title="تقارير الصرف"
          description="تُحتسب من الطلبات التي حالتها «تم الصرف والاستلام» فقط، وبالكميات المصروفة فعلياً."
          action={
            <div className="flex flex-wrap gap-2">
              <Button onClick={exportExcel} disabled={rows.length === 0 || exporting}>
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                {exporting ? 'جارٍ تجهيز الملف…' : 'تصدير Excel منسّق (xlsx)'}
              </Button>
              <Button variant="outline" onClick={exportChartPng} disabled={rows.length === 0}>
                <ImageDown className="size-4" aria-hidden="true" />
                تحميل الرسم البياني (PNG)
              </Button>
              <Button variant="outline" onClick={() => downloadCsv(rows, getMuscatParts(new Date()).dateKey)} disabled={rows.length === 0}>
                <Download className="size-4" aria-hidden="true" />
                CSV
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" />
                طباعة التقرير
              </Button>
            </div>
          }
        />
        {exportError && (
          <p role="alert" className="mt-2 text-sm font-medium text-destructive">
            {exportError}
          </p>
        )}
      </div>

      <form
        onSubmit={(e) => e.preventDefault()}
        aria-label="فلاتر التقرير"
        className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6 print:hidden"
      >
        <FilterField id="f-from" label="من تاريخ">
          <input id="f-from" type="date" className={inputClass} value={filters.from} max={filters.to || undefined} onChange={(e) => update('from', e.target.value)} />
        </FilterField>
        <FilterField id="f-to" label="إلى تاريخ">
          <input id="f-to" type="date" className={inputClass} value={filters.to} min={filters.from || undefined} onChange={(e) => update('to', e.target.value)} />
        </FilterField>
        <FilterField id="f-wilayat" label="الولاية">
          <select id="f-wilayat" className={inputClass} value={filters.wilayat} onChange={(e) => update('wilayat', e.target.value)}>
            <option value="">جميع الولايات</option>
            {WILAYAT.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField id="f-category" label="الفئة">
          <select id="f-category" className={inputClass} value={filters.category} onChange={(e) => update('category', e.target.value as PlantCategory | '')}>
            <option value="">جميع الفئات</option>
            {PLANT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField id="f-employee" label="الموظف المُسلِّم">
          <input
            id="f-employee"
            type="search"
            className={inputClass}
            placeholder="الاسم أو الرقم الوظيفي"
            value={filters.employee}
            onChange={(e) => update('employee', e.target.value)}
          />
        </FilterField>
        <div className="flex items-end">
          <Button type="button" variant="ghost" className="w-full" disabled={!hasFilters} onClick={() => setFilters(EMPTY_FILTERS)}>
            <RotateCcw className="size-4" aria-hidden="true" />
            مسح الفلاتر
          </Button>
        </div>
        {invalidRange && (
          <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-6">
            تاريخ البداية بعد تاريخ النهاية، لذلك لا توجد نتائج.
          </p>
        )}
      </form>

      <dl className="grid grid-cols-3 divide-x rounded-2xl border bg-card">
        <Stat label="إجمالي الشتلات المصروفة" value={grandTotal} highlight />
        <Stat label="عمليات الصرف" value={rows.length} />
        <Stat label="الفترة" value={period} small />
      </dl>

      <section className="rounded-2xl border bg-card p-5 break-inside-avoid" aria-labelledby="chart-title">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="chart-title" className="font-heading text-lg font-bold">
              الشتلات المصروفة فعلياً {mode === 'week' ? 'حسب أيام الأسبوع' : 'حسب أيام الشهر'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {mode === 'week' ? 'أيام العمل من الأحد إلى الخميس.' : 'مجموع الشتلات لكل يوم من 1 إلى 31 خلال الفترة المحددة.'}
            </p>
          </div>
          <div role="group" aria-label="طريقة عرض الرسم" className="flex rounded-lg bg-secondary p-1 print:hidden">
            {(
              [
                ['week', 'أيام الأسبوع'],
                ['month', 'أيام الشهر'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  'rounded-md px-4 py-1.5 text-sm font-semibold transition-colors',
                  mode === value ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ColumnChart data={chartData} dense={mode === 'month'} label={`إجمالي الشتلات المصروفة ${mode === 'week' ? 'حسب أيام الأسبوع' : 'حسب أيام الشهر'}`} />
      </section>

      <div className="grid gap-6 md:grid-cols-2 print:grid-cols-2">
        <BreakdownCard title="حسب الفئة" data={byCategory} />
        <BreakdownCard title="حسب تصنيف الجهة" data={byBeneficiary} />
      </div>

      <section aria-labelledby="details-title" className="flex flex-col gap-3">
        <h2 id="details-title" className="font-heading text-lg font-bold">
          تفاصيل الصرف
        </h2>
        <div className="overflow-x-auto rounded-2xl border bg-card print:overflow-visible">
          <table className="w-full min-w-[960px] text-sm print:min-w-0 print:text-[10px]">
            <caption className="sr-only">تفاصيل عمليات الصرف</caption>
            <thead className="bg-secondary text-right">
              <tr>
                {['رقم الطلب', 'المستفيد والتصنيف', 'الولاية', 'الأصناف والكمية المصروفة', 'الموظف المُسلِّم', 'تاريخ ووقت الصرف'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-semibold print:px-1.5 print:py-1.5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                    لا توجد عمليات صرف مطابقة للفلاتر المحددة.
                  </td>
                </tr>
              )}
              {rows.map(({ request, delivery, items, total }) => (
                <tr key={request.id} className="border-t align-top">
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5" dir="ltr">
                    <span className="block text-end font-mono font-semibold text-primary">{request.id}</span>
                  </td>
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5">
                    <span className="block font-medium">{request.name}</span>
                    <span className="text-xs text-muted-foreground">{beneficiaryLabel(request.beneficiaryType)}</span>
                  </td>
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5">{request.wilayat}</td>
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5">
                    <ul className="flex flex-col gap-0.5">
                      {items.map((item, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <span>
                            {item.plantName} <span className="text-xs text-muted-foreground">({categoryLabel(item.category)})</span>
                          </span>
                          <span className="font-semibold tabular-nums">{item.dispensedQuantity ?? 0}</span>
                        </li>
                      ))}
                    </ul>
                    {items.length > 1 && (
                      <p className="mt-1 flex justify-between gap-3 border-t pt-1 text-xs font-semibold">
                        <span>المجموع</span>
                        <span className="tabular-nums">{total}</span>
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5">
                    <span className="block font-medium">{delivery.staffName}</span>
                    <span className="font-mono text-xs text-muted-foreground" dir="ltr">
                      {delivery.employeeId}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 print:px-1.5 print:py-1.5">
                    <span className="block">{formatMuscatDate(delivery.deliveredAt)}</span>
                    <span className="text-xs text-muted-foreground">{formatMuscatTime(delivery.deliveredAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 bg-secondary font-semibold">
                  <td colSpan={3} className="px-3 py-3 print:px-1.5 print:py-1.5">
                    الإجمالي ({rows.length} عملية)
                  </td>
                  <td className="px-3 py-3 print:px-1.5 print:py-1.5">
                    <span className="flex justify-between gap-3">
                      <span>الشتلات المصروفة</span>
                      <span className="font-heading tabular-nums">{grandTotal}</span>
                    </span>
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      <footer className="hidden justify-between gap-8 pt-10 text-sm print:flex">
        <p>توقيع الموظف المختص: ....................................</p>
        <p>اعتماد رئيسة القسم: ....................................</p>
      </footer>
      <CopyrightLine className="hidden border-t border-foreground pt-2 print:block" />
    </div>
  )
}

function FilterField({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}

function Stat({ label, value, highlight, small }: { label: string; value: string | number; highlight?: boolean; small?: boolean }) {
  return (
    <div className="flex flex-col gap-1 p-4">
      <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
      <dd
        className={cn(
          'font-heading font-extrabold tabular-nums',
          small ? 'text-sm leading-relaxed sm:text-base' : 'text-2xl sm:text-3xl',
          highlight && 'text-primary',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

import {
  BENEFICIARY_TYPES,
  PLANT_CATEGORIES,
  beneficiaryLabel,
  categoryLabel,
  normalizeDigits,
  type PlantCategory,
  type RequestItem,
  type StoredRequest,
} from './requests'
import { TIMEZONE, getMuscatParts } from './scheduling'

export type ReportFilters = {
  from: string
  to: string
  wilayat: string
  category: PlantCategory | ''
  employee: string
}

export const EMPTY_FILTERS: ReportFilters = { from: '', to: '', wilayat: '', category: '', employee: '' }

export type ReportRow = {
  request: StoredRequest
  delivery: NonNullable<StoredRequest['delivery']>
  items: RequestItem[]
  dateKey: string
  total: number
}

const dispensed = (item: RequestItem) => item.dispensedQuantity ?? 0

/** Only requests marked "delivered" count, using the actually dispensed quantities. */
export function buildReportRows(requests: StoredRequest[], f: ReportFilters): ReportRow[] {
  const query = normalizeDigits(f.employee.trim()).toLowerCase()
  const rows: ReportRow[] = []

  for (const request of requests) {
    if (request.status !== 'delivered' || !request.delivery) continue
    const delivery = request.delivery
    const dateKey = getMuscatParts(new Date(delivery.deliveredAt)).dateKey
    if (f.from && dateKey < f.from) continue
    if (f.to && dateKey > f.to) continue
    if (f.wilayat && request.wilayat !== f.wilayat) continue
    if (
      query &&
      !delivery.staffName.toLowerCase().includes(query) &&
      !delivery.employeeId.toLowerCase().includes(query)
    )
      continue

    const items = f.category ? request.items.filter((i) => i.category === f.category) : request.items
    if (items.length === 0) continue

    rows.push({ request, delivery, items, dateKey, total: items.reduce((s, i) => s + dispensed(i), 0) })
  }

  return rows.sort((a, b) => b.delivery.deliveredAt.localeCompare(a.delivery.deliveredAt))
}

export const WEEKDAY_LABELS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']

export function totalsByWeekday(rows: ReportRow[]) {
  const totals = WEEKDAY_LABELS.map(() => 0)
  for (const row of rows) {
    const weekday = getMuscatParts(new Date(row.delivery.deliveredAt)).weekday
    if (weekday <= 4) totals[weekday] += row.total
  }
  return WEEKDAY_LABELS.map((label, i) => ({ label, value: totals[i] }))
}

export function totalsByMonthDay(rows: ReportRow[]) {
  const totals = Array.from({ length: 31 }, () => 0)
  for (const row of rows) totals[Number(row.dateKey.slice(8, 10)) - 1] += row.total
  return totals.map((value, i) => ({ label: String(i + 1), value }))
}

export function totalsByCategory(rows: ReportRow[]) {
  const totals: Record<string, number> = {}
  for (const row of rows) for (const item of row.items) totals[item.category] = (totals[item.category] ?? 0) + dispensed(item)
  return PLANT_CATEGORIES.map((c) => ({ label: c.label, value: totals[c.value] ?? 0 }))
}

export function totalsByBeneficiary(rows: ReportRow[]) {
  const totals: Record<string, number> = {}
  for (const row of rows) totals[row.request.beneficiaryType] = (totals[row.request.beneficiaryType] ?? 0) + row.total
  return BENEFICIARY_TYPES.map((b) => ({ label: b.label, value: totals[b.value] ?? 0 }))
}

export function formatMuscatDate(iso: string) {
  return new Intl.DateTimeFormat('ar-OM-u-nu-latn', { timeZone: TIMEZONE, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
}

export function formatMuscatTime(iso: string) {
  return new Intl.DateTimeFormat('ar-OM-u-nu-latn', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(iso))
}

function csvCell(value: string | number) {
  let text = String(value)
  // Neutralise spreadsheet formula injection from user-entered text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

const CSV_HEADERS = [
  'رقم الطلب',
  'المستفيد',
  'التصنيف',
  'الولاية',
  'رقم الهاتف',
  'رقم الرسالة',
  'مصدر الطلب',
  'الفئة',
  'الصنف',
  'الكمية المطلوبة',
  'الكمية المصروفة فعلياً',
  'الموظف المُسلِّم',
  'الرقم الوظيفي',
  'تاريخ الصرف',
  'وقت الصرف',
]

export function buildCsv(rows: ReportRow[]) {
  const lines = [CSV_HEADERS.map(csvCell).join(',')]
  for (const { request, delivery, items } of rows) {
    const parts = getMuscatParts(new Date(delivery.deliveredAt))
    for (const item of items) {
      lines.push(
        [
          request.id,
          request.name,
          beneficiaryLabel(request.beneficiaryType),
          request.wilayat,
          request.phone,
          request.letterNumber || '',
          request.source === 'manual' ? 'يدوي' : 'إلكتروني',
          categoryLabel(item.category),
          item.plantName,
          item.quantity,
          dispensed(item),
          delivery.staffName,
          delivery.employeeId,
          parts.dateKey,
          parts.time,
        ]
          .map(csvCell)
          .join(','),
      )
    }
  }
  return '\uFEFF' + lines.join('\r\n')
}

export function downloadCsv(rows: ReportRow[], dateKey: string) {
  const blob = new Blob([buildCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ghrsa-dispense-report-${dateKey}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

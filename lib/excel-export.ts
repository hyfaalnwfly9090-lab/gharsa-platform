import type { Borders, Cell, Worksheet } from 'exceljs'
import { COPYRIGHT_TEXT } from '@/components/copyright-line'
import { renderColumnChartPng, type ChartPoint } from './chart-image'
import { beneficiaryLabel, categoryLabel } from './requests'
import {
  totalsByBeneficiary,
  totalsByCategory,
  totalsByMonthDay,
  totalsByWeekday,
  type ReportRow,
} from './reports'
import { getMuscatParts } from './scheduling'

const ORG_TITLE = 'منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية'
const DARK_GREEN = 'FF1F4A33'
const OLIVE = 'FF6B7A2E'
const LIGHT = 'FFF1F3EA'
const WHITE = 'FFFFFFFF'
const FONT = 'Arial'

const thin: Partial<Borders> = {
  top: { style: 'thin', color: { argb: 'FFD9DCCF' } },
  bottom: { style: 'thin', color: { argb: 'FFD9DCCF' } },
  left: { style: 'thin', color: { argb: 'FFD9DCCF' } },
  right: { style: 'thin', color: { argb: 'FFD9DCCF' } },
}

/** Prevents user-entered text from being interpreted as a spreadsheet formula. */
function safeText(value: string) {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

function styleHeader(cell: Cell) {
  cell.font = { name: FONT, bold: true, color: { argb: WHITE } }
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_GREEN } }
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  cell.border = thin
}

function styleBody(cell: Cell, zebra: boolean) {
  cell.font = { name: FONT }
  cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true }
  cell.border = thin
  if (zebra) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT } }
}

function styleTotal(cell: Cell) {
  cell.font = { name: FONT, bold: true, color: { argb: WHITE } }
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: OLIVE } }
  cell.alignment = { horizontal: 'right', vertical: 'middle' }
  cell.border = thin
}

function addTitleBlock(sheet: Worksheet, lastCol: string, subtitle: string) {
  sheet.mergeCells(`A1:${lastCol}1`)
  const title = sheet.getCell('A1')
  title.value = ORG_TITLE
  title.font = { name: FONT, bold: true, size: 16, color: { argb: WHITE } }
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_GREEN } }
  title.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(1).height = 34

  sheet.mergeCells(`A2:${lastCol}2`)
  const sub = sheet.getCell('A2')
  sub.value = subtitle
  sub.font = { name: FONT, bold: true, size: 12, color: { argb: DARK_GREEN } }
  sub.alignment = { horizontal: 'center', vertical: 'middle' }
  sheet.getRow(2).height = 24
}

function addFooter(sheet: Worksheet, row: number, lastCol: string) {
  sheet.mergeCells(`A${row}:${lastCol}${row}`)
  const cell = sheet.getCell(`A${row}`)
  cell.value = COPYRIGHT_TEXT
  cell.font = { name: FONT, italic: true, size: 10, color: { argb: 'FF5F6B62' } }
  cell.alignment = { horizontal: 'center' }
  sheet.headerFooter.oddFooter = `&C${COPYRIGHT_TEXT}`
}

/** Writes a 3-column table (label, value, in-cell REPT bar) and returns the next free row. */
function addBreakdownTable(sheet: Worksheet, startRow: number, heading: string, firstHeader: string, data: ChartPoint[]) {
  sheet.mergeCells(`A${startRow}:C${startRow}`)
  const h = sheet.getCell(`A${startRow}`)
  h.value = heading
  h.font = { name: FONT, bold: true, size: 13, color: { argb: DARK_GREEN } }
  h.alignment = { horizontal: 'right' }

  const headerRow = sheet.getRow(startRow + 1)
  ;[firstHeader, 'إجمالي الشتلات المصروفة', 'تمثيل بياني'].forEach((text, i) => {
    const cell = headerRow.getCell(i + 1)
    cell.value = text
    styleHeader(cell)
  })

  const max = Math.max(1, ...data.map((d) => d.value))
  const first = startRow + 2
  data.forEach((d, i) => {
    const r = first + i
    const row = sheet.getRow(r)
    row.getCell(1).value = d.label
    row.getCell(2).value = d.value
    row.getCell(3).value = { formula: `REPT("█",ROUND(B${r}/${max}*30,0))`, result: '█'.repeat(Math.round((d.value / max) * 30)) }
    for (let c = 1; c <= 3; c++) styleBody(row.getCell(c), i % 2 === 1)
    row.getCell(3).font = { name: FONT, color: { argb: DARK_GREEN } }
  })

  const last = first + data.length - 1
  const totalRow = sheet.getRow(last + 1)
  totalRow.getCell(1).value = 'الإجمالي'
  totalRow.getCell(2).value = { formula: `SUM(B${first}:B${last})`, result: data.reduce((s, d) => s + d.value, 0) }
  totalRow.getCell(3).value = ''
  for (let c = 1; c <= 3; c++) styleTotal(totalRow.getCell(c))

  return last + 3
}

function addChartImage(workbook: import('exceljs').Workbook, sheet: Worksheet, dataUrl: string, topRow: number, rows: number) {
  if (!dataUrl) return
  const imageId = workbook.addImage({ base64: dataUrl, extension: 'png' })
  sheet.addImage(imageId, { tl: { col: 4.2, row: topRow }, ext: { width: 600, height: 280 }, editAs: 'oneCell' })
  void rows
}

export type ExcelContext = { periodLabel: string; filtersLabel: string; generatedBy: string }

export async function downloadDispenseWorkbook(rows: ReportRow[], ctx: ExcelContext) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = ORG_TITLE
  workbook.created = new Date()

  const weekly = totalsByWeekday(rows)
  const monthly = totalsByMonthDay(rows)
  const grandTotal = rows.reduce((s, r) => s + r.total, 0)
  const nowParts = getMuscatParts(new Date())

  // Sheet 1: summary
  const summary = workbook.addWorksheet('ملخص الإحصائيات', {
    views: [{ rightToLeft: true, showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  summary.columns = [{ width: 26 }, { width: 24 }, { width: 36 }, { width: 4 }, ...Array.from({ length: 10 }, () => ({ width: 10 }))]
  addTitleBlock(summary, 'N', 'تقرير الصرف الفعلي — ملخص الإحصائيات')

  const meta: [string, string | number][] = [
    ['الفترة', ctx.periodLabel],
    ['الفلاتر المطبّقة', ctx.filtersLabel],
    ['عدد عمليات الصرف', rows.length],
    ['إجمالي الشتلات المصروفة فعلياً', grandTotal],
    ['تاريخ الإصدار (مسقط)', `${nowParts.dateKey} ${nowParts.time}`],
    ['أُصدر بواسطة', ctx.generatedBy],
  ]
  meta.forEach(([label, value], i) => {
    const row = summary.getRow(4 + i)
    row.getCell(1).value = label
    row.getCell(1).font = { name: FONT, bold: true, color: { argb: DARK_GREEN } }
    row.getCell(2).value = typeof value === 'string' ? safeText(value) : value
    row.getCell(2).font = { name: FONT, bold: typeof value === 'number' }
    summary.mergeCells(`B${4 + i}:C${4 + i}`)
    for (const c of [1, 2]) {
      row.getCell(c).border = thin
      row.getCell(c).alignment = { horizontal: 'right', vertical: 'middle', wrapText: true }
    }
  })

  let next = 4 + meta.length + 1
  next = addBreakdownTable(summary, next, 'حسب الفئة', 'الفئة', totalsByCategory(rows))
  next = addBreakdownTable(summary, next, 'حسب تصنيف الجهة', 'تصنيف الجهة', totalsByBeneficiary(rows))
  const weeklyTop = next
  next = addBreakdownTable(summary, next, 'توزيع المصروف حسب أيام الأسبوع', 'اليوم', weekly)
  const monthlyTop = next
  next = addBreakdownTable(summary, next, 'توزيع المصروف حسب أيام الشهر', 'يوم الشهر', monthly)

  addChartImage(workbook, summary, renderColumnChartPng('الشتلات المصروفة فعلياً حسب أيام الأسبوع', weekly), weeklyTop - 1, 15)
  addChartImage(workbook, summary, renderColumnChartPng('الشتلات المصروفة فعلياً حسب أيام الشهر', monthly), monthlyTop - 1, 15)
  addFooter(summary, next, 'N')

  // Sheet 2: details, one row per dispensed item
  const details = workbook.addWorksheet('تفاصيل الصرف', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  const headers = [
    ['رقم الطلب', 22],
    ['اسم المستفيد', 30],
    ['التصنيف', 16],
    ['الولاية', 14],
    ['الفئة', 16],
    ['اسم النبات', 22],
    ['الكمية المصروفة فعلياً', 14],
    ['اسم الموظف المُسلّم', 26],
    ['الرقم الوظيفي', 14],
    ['تاريخ ووقت الصرف الفعلي', 22],
  ] as const
  details.columns = headers.map(([, width]) => ({ width }))
  addTitleBlock(details, 'J', 'تفاصيل الصرف الفعلي')

  const headerRow = details.getRow(4)
  headers.forEach(([text], i) => {
    const cell = headerRow.getCell(i + 1)
    cell.value = text
    styleHeader(cell)
  })
  headerRow.height = 30

  let r = 5
  for (const { request, delivery, items } of rows) {
    const parts = getMuscatParts(new Date(delivery.deliveredAt))
    for (const item of items) {
      const row = details.getRow(r)
      const values: (string | number)[] = [
        request.id,
        safeText(request.name),
        beneficiaryLabel(request.beneficiaryType),
        safeText(request.wilayat),
        categoryLabel(item.category),
        safeText(item.plantName),
        item.dispensedQuantity ?? 0,
        safeText(delivery.staffName),
        safeText(delivery.employeeId),
        `${parts.dateKey} ${parts.time}`,
      ]
      values.forEach((v, i) => {
        const cell = row.getCell(i + 1)
        cell.value = v
        styleBody(cell, (r - 5) % 2 === 1)
      })
      row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' }
      r++
    }
  }

  const totalRow = details.getRow(r)
  details.mergeCells(`A${r}:F${r}`)
  totalRow.getCell(1).value = `الإجمالي (${rows.length} عملية صرف)`
  totalRow.getCell(7).value = r > 5 ? { formula: `SUM(G5:G${r - 1})`, result: grandTotal } : 0
  for (let c = 1; c <= 10; c++) styleTotal(totalRow.getCell(c))
  totalRow.getCell(7).alignment = { horizontal: 'center' }
  if (r > 5) details.autoFilter = { from: 'A4', to: `J${r - 1}` }
  addFooter(details, r + 2, 'J')

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ghrsa-dispense-report-${nowParts.dateKey}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

'use client'

import { useState } from 'react'
import { AlertTriangle, CalendarCheck, Check, Copy, FileDown, MessageCircle, Plus, Printer, Sprout } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { whatsAppUrl } from '@/lib/whatsapp'
import { cn } from '@/lib/utils'
import { CopyrightLine } from '@/components/copyright-line'
import { beneficiaryLabel, categoryLabel, type StoredRequest } from '@/lib/requests'
import { formatArabicDate } from '@/lib/scheduling'

function printCard(fileName?: string) {
  const previousTitle = document.title
  if (fileName) document.title = fileName
  const restore = () => {
    document.title = previousTitle
    window.removeEventListener('afterprint', restore)
  }
  window.addEventListener('afterprint', restore)
  window.print()
}

export function ConfirmationCard({
  request,
  onNew,
  newLabel = 'تقديم طلب جديد',
}: {
  request: StoredRequest
  onNew: () => void
  newLabel?: string
}) {
  const [copied, setCopied] = useState(false)
  const { schedule } = request
  const totalQty = request.items.reduce((sum, i) => sum + i.quantity, 0)

  async function copyId() {
    try {
      await navigator.clipboard.writeText(request.id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section aria-labelledby="confirm-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button onClick={() => printCard()} className="h-11">
          <Printer className="size-4" aria-hidden="true" />
          طباعة
        </Button>
        <Button
          variant="outline"
          onClick={() => printCard(`طلب-شتلات-${request.id}`)}
          className="h-11"
          aria-describedby="pdf-hint"
        >
          <FileDown className="size-4" aria-hidden="true" />
          حفظ / تحميل كملف PDF
        </Button>
        <Button variant="outline" onClick={copyId} className="h-11">
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? 'تم النسخ' : 'نسخ رقم الطلب'}
        </Button>
        <a
          href={whatsAppUrl(request)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: 'outline' }), 'h-11')}
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          إرسال عبر واتساب
          <span className="sr-only">(يفتح في نافذة جديدة)</span>
        </a>
        <Button variant="ghost" onClick={onNew} className="h-11 text-olive hover:text-primary">
          <Plus className="size-4" aria-hidden="true" />
          {newLabel}
        </Button>
      </div>
      <p id="pdf-hint" className="-mt-2 text-xs text-muted-foreground print:hidden">
        {'لحفظ PDF: اختر "حفظ كملف PDF" من قائمة الطابعة في النافذة التي ستظهر.'}
      </p>

      <article className="print-root overflow-hidden rounded-2xl border-2 border-primary bg-card shadow-sm print:shadow-none">
        <header className="flex items-center justify-between gap-3 bg-primary px-5 py-4 text-primary-foreground print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
          <div className="flex items-center gap-3">
            <Sprout className="size-7" aria-hidden="true" />
            <div className="flex flex-col">
              <h2 id="confirm-title" className="font-heading text-lg font-bold">
                تأكيد استلام طلب الشتلات
              </h2>
              <span className="text-xs text-primary-foreground/80">منصة غرسة · قسم التشجير والحدائق · دائرة الشؤون الفنية</span>
            </div>
          </div>
        </header>

        <div className="flex flex-col gap-5 p-5 md:p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">رقم الطلب</span>
              <span dir="ltr" className="font-mono text-2xl font-bold tracking-wider text-primary">
                {request.id}
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              {'تاريخ التقديم: '}
              <span className="font-medium text-foreground">{formatArabicDate(schedule.submittedDateKey)}</span>
              {' · '}
              <span dir="ltr">{schedule.submittedTime}</span>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-secondary p-4 print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
            <CalendarCheck className="mt-1 size-6 shrink-0 text-olive" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted-foreground">موعد الاستلام</span>
              <span className="font-heading text-xl font-bold text-primary">{formatArabicDate(schedule.pickupDate)}</span>
              <span className="text-sm">من الساعة 07:30 صباحاً إلى 12:00 ظهراً (بتوقيت مسقط)</span>
            </div>
          </div>

          {schedule.postponed && (
            <div role="note" className="flex items-start gap-3 rounded-xl border border-olive/40 p-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-olive" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <span className="font-semibold">سبب ترحيل موعد الاستلام</span>
                <ul className="flex list-disc flex-col gap-1 ps-5 text-sm leading-relaxed text-muted-foreground">
                  {schedule.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <Detail label="تصنيف المستفيد" value={beneficiaryLabel(request.beneficiaryType)} />
            <Detail label={request.beneficiaryType === 'individual' ? 'الاسم' : 'اسم الجهة'} value={request.name} />
            <Detail label="رقم الهاتف" value={<span dir="ltr">{request.phone}</span>} />
            <Detail label="الولاية / المنطقة" value={request.wilayat} />
            {request.letterNumber && <Detail label="رقم الرسالة الرسمية" value={<bdi dir="auto">{request.letterNumber}</bdi>} />}
          </dl>

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <caption className="sr-only">تفاصيل الشتلات المطلوبة</caption>
              <thead className="bg-secondary text-right print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">#</th>
                  <th scope="col" className="px-3 py-2 font-semibold">الفئة</th>
                  <th scope="col" className="px-3 py-2 font-semibold">اسم النبات</th>
                  <th scope="col" className="px-3 py-2 font-semibold">العدد</th>
                </tr>
              </thead>
              <tbody>
                {request.items.map((item, i) => (
                  <tr key={`${item.plantName}-${i}`} className="border-t">
                    <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2">{categoryLabel(item.category)}</td>
                    <td className="px-3 py-2 font-medium">{item.plantName}</td>
                    <td className="px-3 py-2">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-bold">
                  <td colSpan={3} className="px-3 py-2">
                    الإجمالي
                  </td>
                  <td className="px-3 py-2">{totalQty}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            يرجى إحضار هذه البطاقة (مطبوعة أو على الجوال) مع رقم الطلب عند الاستلام. تم حفظ نسخة من الطلب على هذا الجهاز.
          </p>
        </div>
        <footer className="border-t bg-secondary px-5 py-3 print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
          <CopyrightLine className="font-medium text-muted-foreground" />
        </footer>
      </article>
    </section>
  )
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}

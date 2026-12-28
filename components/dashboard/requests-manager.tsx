'use client'

import { useMemo, useState } from 'react'
import { ClipboardPlus, MessageCircle, Search } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { whatsAppUrl } from '@/lib/whatsapp'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { RequestForm } from '@/components/request-form'
import { inputClass } from '@/components/form-field'
import { useCurrentStaff } from '@/lib/auth'
import {
  beneficiaryLabel,
  categoryLabel,
  normalizeDigits,
  requestedTotal,
  type StoredRequest,
} from '@/lib/requests'
import { useRequests } from '@/lib/use-requests'
import { formatArabicDate, getMuscatParts } from '@/lib/scheduling'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'
import { DispenseDialog } from './dispense-dialog'
import { StatusBadge } from './status-badge'

type Filter = 'all' | 'today' | 'pending' | 'delivered' | 'no_show'

export function RequestsManager() {
  const { staff } = useCurrentStaff()
  const { requests, loading, error: dbError, reload } = useRequests()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('pending')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [manualOpen, setManualOpen] = useState(false)

  const today = getMuscatParts(new Date()).dateKey

  const sorted = useMemo(
    () => [...requests].sort((a, b) => a.schedule.pickupDate.localeCompare(b.schedule.pickupDate) || a.createdAt.localeCompare(b.createdAt)),
    [requests],
  )

  const matchesFilter = (r: StoredRequest, f: Filter) => {
    if (f === 'pending') return (r.status ?? 'pending') === 'pending'
    if (f === 'delivered') return r.status === 'delivered'
    if (f === 'no_show') return r.status === 'no_show'
    if (f === 'today') return r.schedule.pickupDate === today
    return true
  }

  const q = normalizeDigits(query).trim().toLowerCase().replace(/\s+/g, '')
  const visible = sorted.filter((r) => {
    if (!matchesFilter(r, filter)) return false
    if (!q) return true
    return [r.id, r.phone, r.name].some((v) => v && v.toLowerCase().replace(/\s+/g, '').includes(q))
  })

  const filters: { value: Filter; label: string }[] = [
    { value: 'pending', label: 'بانتظار الصرف' },
    { value: 'today', label: 'استلام اليوم' },
    { value: 'delivered', label: 'تم الصرف' },
    { value: 'no_show', label: 'لم يُستلم' },
    { value: 'all', label: 'الكل' },
  ]

  const selected = requests.find((r) => r.id === selectedId) ?? null

  return (
    <>
      <PageTitle
        title="الطلبات"
        description="ابحث عن الطلب، راجع الكميات، ثم أكّد الصرف عند حضور المستفيد."
        action={
          <Button onClick={() => setManualOpen(true)} className="h-11">
            <ClipboardPlus className="size-4" aria-hidden="true" />
            إضافة طلب يدوي
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="search" className="sr-only">
            بحث برقم الطلب أو رقم الهاتف
          </label>
          <input
            id="search"
            type="search"
            className={cn(inputClass, 'ps-9')}
            placeholder="بحث برقم الطلب أو رقم الهاتف"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div role="group" aria-label="تصفية الطلبات" className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const count = requests.filter((r) => matchesFilter(r, f.value)).length
            const active = filter === f.value
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                aria-pressed={active}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors',
                  active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-olive',
                )}
              >
                {f.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs',
                    active ? 'bg-primary-foreground/20' : 'bg-secondary text-muted-foreground',
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[860px] text-sm">
          <caption className="sr-only">جدول الطلبات</caption>
          <thead className="bg-secondary text-right">
            <tr>
              {['رقم الطلب', 'المستفيد', 'الهاتف', 'موعد الاستلام', 'الكمية', 'الحالة', ''].map((h, i) => (
                <th key={i} scope="col" className="px-3 py-3 font-semibold">
                  {h || <span className="sr-only">إجراءات</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                  {dbError
                    ? dbError
                    : loading
                      ? 'جارٍ تحميل الطلبات…'
                      : requests.length === 0
                        ? 'لا توجد طلبات بعد.'
                        : 'لا توجد نتائج مطابقة.'}
                </td>
              </tr>
            )}
            {visible.map((r) => (
              <tr key={r.id} className="border-t align-top hover:bg-secondary/40">
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1">
                    <span dir="ltr" className="text-end font-mono font-semibold text-primary">
                      {r.id}
                    </span>
                    {r.source === 'manual' && <span className="text-xs text-muted-foreground">إدخال يدوي</span>}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium">{r.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {beneficiaryLabel(r.beneficiaryType)} · {r.wilayat}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3" dir="ltr">
                  <span className="block text-end">{r.phone}</span>
                </td>
                
                <td className="px-3 py-3">
                  <span className={cn(r.schedule.pickupDate === today && 'font-semibold text-olive')}>
                    {formatArabicDate(r.schedule.pickupDate, false)}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <ul className="flex flex-col gap-1">
                    {r.items.map((item, i) => (
                      <li key={`${item.plantName}-${i}`} className="flex items-baseline gap-1.5 text-sm">
                        <span className="font-medium">{item.plantName}</span>
                        <span className="text-xs text-muted-foreground">({categoryLabel(item.category)})</span>
                        <span className="ms-auto font-semibold tabular-nums">{item.quantity}</span>
                      </li>
                    ))}
                    {r.items.length > 1 && (
                      <li className="flex items-baseline gap-1.5 border-t pt-1 text-xs font-semibold">
                        <span>الإجمالي</span>
                        <span className="ms-auto tabular-nums">{requestedTotal(r)}</span>
                      </li>
                    )}
                  </ul>
                </td>
                <td className="px-3 py-3">
                  <StatusBadge request={r} />
                </td>
                <td className="flex items-center justify-end gap-2 px-3 py-3">
                  <a
                    href={whatsAppUrl(r, r.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    واتساب
                    <span className="sr-only">{` — إرسال تفاصيل الطلب ${r.id} إلى ${r.phone} (يفتح في نافذة جديدة)`}</span>
                  </a>
                  <Button size="sm" variant={r.status === 'delivered' ? 'outline' : 'default'} onClick={() => setSelectedId(r.id)}>
                    {r.status === 'delivered' ? 'عرض' : 'صرف'}
                    <span className="sr-only">{` الطلب ${r.id}`}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && staff && (
        <DispenseDialog
          key={selected.id}
          request={selected}
          staff={staff}
          onClose={() => setSelectedId(null)}
          onSaved={reload}
        />
      )}

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="max-h-[92dvh] gap-4 overflow-y-auto bg-background p-4 sm:max-w-4xl md:p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">إضافة طلب يدوي</DialogTitle>
            <DialogDescription>
              يُسجَّل الطلب باسم {staff?.fullName} ويُجدول موعد الاستلام تلقائياً وفق القواعد نفسها.
            </DialogDescription>
          </DialogHeader>
          {manualOpen && staff && (
            <RequestForm
              createdBy={{ staffId: staff.id, staffName: staff.fullName, employeeId: staff.employeeId }}
              onDone={() => setManualOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

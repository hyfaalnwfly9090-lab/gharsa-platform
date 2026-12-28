'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { inputClass } from '@/components/form-field'
import type { StaffAccount } from '@/lib/auth'
import {
  beneficiaryLabel,
  categoryLabel,
  dispensedTotal,
  markDelivered,
  normalizeDigits,
  requestedTotal,
  type StoredRequest,
} from '@/lib/requests'
import { formatArabicDate, formatMuscatDateTime } from '@/lib/scheduling'
import { cn } from '@/lib/utils'
import { StatusBadge } from './status-badge'

type Props = { request: StoredRequest; staff: StaffAccount; onClose: () => void; onSaved?: () => void }

export function DispenseDialog({ request, staff, onClose, onSaved }: Props) {
  const delivered = request.status === 'delivered'
  const [quantities, setQuantities] = useState<string[]>(() => request.items.map((i) => String(i.quantity)))
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const parsed = quantities.map((q) => Number(normalizeDigits(q).trim()))
  const invalidIndex = parsed.findIndex((n, i) => !Number.isInteger(n) || n < 0 || n > request.items[i].quantity)
  const total = parsed.reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0)

  async function confirm() {
    if (invalidIndex !== -1) {
      setError(`الكمية المصروفة للصنف ${invalidIndex + 1} يجب أن تكون بين 0 و${request.items[invalidIndex].quantity}`)
      return
    }
    if (total === 0) {
      setError('لا يمكن تأكيد الصرف بكمية إجمالية صفر')
      return
    }
    setPending(true)
    try {
      await markDelivered(
        request,
        Object.fromEntries(parsed.map((n, i) => [i, n])),
        { staffId: staff.id, staffName: staff.fullName, employeeId: staff.employeeId },
      )
      setError('')
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر حفظ عملية الصرف.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pe-8">
            <DialogTitle className="text-lg font-bold">
              <span dir="ltr">{request.id}</span>
            </DialogTitle>
            <StatusBadge request={request} />
          </div>
          <DialogDescription>
            {request.name} · {beneficiaryLabel(request.beneficiaryType)}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-secondary p-3 sm:grid-cols-4">
          <Info label="الهاتف" value={<span dir="ltr">{request.phone}</span>} />
          <Info label="الولاية" value={request.wilayat} />
          <Info label="موعد الاستلام" value={formatArabicDate(request.schedule.pickupDate, false)} />
        </dl>

        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <caption className="sr-only">الأصناف والكميات</caption>
            <thead className="bg-secondary text-right">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">الصنف</th>
                <th scope="col" className="px-3 py-2 font-semibold">المطلوب</th>
                <th scope="col" className="px-3 py-2 font-semibold">المصروف فعلياً</th>
              </tr>
            </thead>
            <tbody>
              {request.items.map((item, i) => (
                <tr key={`${item.plantName}-${i}`} className="border-t">
                  <td className="px-3 py-2">
                    <span className="font-medium">{item.plantName}</span>
                    <span className="block text-xs text-muted-foreground">{categoryLabel(item.category)}</span>
                  </td>
                  <td className="px-3 py-2">{item.quantity}</td>
                  <td className="px-3 py-2">
                    {delivered ? (
                      <span className={cn('font-semibold', (item.dispensedQuantity ?? 0) < item.quantity && 'text-olive')}>
                        {item.dispensedQuantity ?? 0}
                      </span>
                    ) : (
                      <>
                        <label htmlFor={`disp-${i}`} className="sr-only">{`الكمية المصروفة من ${item.plantName}`}</label>
                        <input
                          id={`disp-${i}`}
                          inputMode="numeric"
                          className={cn(inputClass, 'h-9 w-24')}
                          value={quantities[i]}
                          aria-invalid={invalidIndex === i && Boolean(error)}
                          onChange={(e) => {
                            const next = [...quantities]
                            next[i] = e.target.value
                            setQuantities(next)
                            setError('')
                          }}
                        />
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t font-bold">
                <td className="px-3 py-2">الإجمالي</td>
                <td className="px-3 py-2">{requestedTotal(request)}</td>
                <td className="px-3 py-2">{delivered ? dispensedTotal(request) : total}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {delivered && request.delivery ? (
          <div className="flex items-start gap-3 rounded-xl border border-primary/30 p-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <dl className="grid flex-1 gap-2 sm:grid-cols-3">
              <Info label="الموظف المُسلِّم" value={request.delivery.staffName} />
              <Info label="الرقم الوظيفي" value={<span dir="ltr">{request.delivery.employeeId}</span>} />
              <Info label="تاريخ ووقت الصرف" value={formatMuscatDateTime(request.delivery.deliveredAt)} />
            </dl>
          </div>
        ) : (
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <UserCheck className="mt-0.5 size-4 shrink-0 text-olive" aria-hidden="true" />
            {`سيُسجَّل الصرف تلقائياً باسم ${staff.fullName} (الرقم الوظيفي ${staff.employeeId}) مع تاريخ ووقت التأكيد بتوقيت مسقط.`}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            إغلاق
          </Button>
          {!delivered && (
            <Button onClick={confirm} disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              <CheckCircle2 className="size-4" aria-hidden="true" />
              تم الصرف والاستلام
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  )
}

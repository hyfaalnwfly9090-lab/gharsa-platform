'use client'

import { useMemo, useState } from 'react'
import { useCurrentStaff } from '@/lib/auth'
import { dispensedTotal, requestedTotal } from '@/lib/requests'
import { useRequests } from '@/lib/use-requests'
import { formatMuscatDateTime } from '@/lib/scheduling'
import { inputClass } from '@/components/form-field'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'

export function StaffPerformance() {
  const { requests } = useRequests()
  const { accounts } = useCurrentStaff()
  const [employeeFilter, setEmployeeFilter] = useState('all')

  const operations = useMemo(
    () =>
      requests
        .filter((r) => r.status === 'delivered' && r.delivery)
        .sort((a, b) => b.delivery!.deliveredAt.localeCompare(a.delivery!.deliveredAt)),
    [requests],
  )

  const summary = useMemo(() => {
    const map = new Map<string, { name: string; employeeId: string; ops: number; dispensed: number; last?: string }>()
    for (const a of accounts) map.set(a.employeeId, { name: a.fullName, employeeId: a.employeeId, ops: 0, dispensed: 0 })
    for (const r of operations) {
      const d = r.delivery!
      const row = map.get(d.employeeId) ?? { name: d.staffName, employeeId: d.employeeId, ops: 0, dispensed: 0 }
      row.ops += 1
      row.dispensed += dispensedTotal(r)
      if (!row.last || d.deliveredAt > row.last) row.last = d.deliveredAt
      map.set(d.employeeId, row)
    }
    return [...map.values()].sort((a, b) => b.ops - a.ops)
  }, [accounts, operations])

  const visibleOps = employeeFilter === 'all' ? operations : operations.filter((r) => r.delivery!.employeeId === employeeFilter)

  return (
    <>
      <PageTitle title="أداء الموظفين" description="سجل عمليات الصرف مع اسم الموظف المُسلِّم ورقمه الوظيفي." />

      <div className="mb-6 overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="px-4 pt-4 text-right font-heading font-bold">ملخص لكل موظف</caption>
          <thead className="text-right text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">الموظف</th>
              <th scope="col" className="px-4 py-3 font-semibold">الرقم الوظيفي</th>
              <th scope="col" className="px-4 py-3 font-semibold">عمليات الصرف</th>
              <th scope="col" className="px-4 py-3 font-semibold">إجمالي الشتلات المصروفة</th>
              <th scope="col" className="px-4 py-3 font-semibold">آخر عملية</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.employeeId} className="border-t">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3" dir="ltr">
                  <span className="block text-end font-mono">{s.employeeId}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={cn('font-heading text-lg font-bold', s.ops > 0 ? 'text-primary' : 'text-muted-foreground')}>{s.ops}</span>
                </td>
                <td className="px-4 py-3">{s.dispensed}</td>
                <td className="px-4 py-3 text-muted-foreground">{s.last ? formatMuscatDateTime(s.last) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-heading text-lg font-bold">سجل عمليات الصرف</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="emp-filter" className="text-sm text-muted-foreground">
            الموظف
          </label>
          <select id="emp-filter" className={cn(inputClass, 'h-10 w-56')} value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)}>
            <option value="all">جميع الموظفين</option>
            {summary.map((s) => (
              <option key={s.employeeId} value={s.employeeId}>
                {s.name} ({s.employeeId})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[760px] text-sm">
          <caption className="sr-only">سجل عمليات الصرف</caption>
          <thead className="bg-secondary text-right">
            <tr>
              {['رقم الطلب', 'المستفيد', 'الموظف المُسلِّم', 'الرقم الوظيفي', 'تاريخ ووقت الصرف', 'المصروف / المطلوب'].map((h) => (
                <th key={h} scope="col" className="px-3 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleOps.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                  لا توجد عمليات صرف مسجلة بعد.
                </td>
              </tr>
            )}
            {visibleOps.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-3" dir="ltr">
                  <span className="block text-end font-mono font-semibold text-primary">{r.id}</span>
                </td>
                <td className="px-3 py-3">{r.name}</td>
                <td className="px-3 py-3 font-medium">{r.delivery!.staffName}</td>
                <td className="px-3 py-3" dir="ltr">
                  <span className="block text-end font-mono">{r.delivery!.employeeId}</span>
                </td>
                <td className="px-3 py-3">{formatMuscatDateTime(r.delivery!.deliveredAt)}</td>
                <td className="px-3 py-3">
                  {dispensedTotal(r)} / {requestedTotal(r)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

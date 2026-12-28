'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCurrentStaff } from '@/lib/auth'
import { beneficiaryLabel, categoryLabel } from '@/lib/requests'
import { useRequests } from '@/lib/use-requests'
import { DAILY_CAPACITY, formatArabicDate, getMuscatParts, isWorkday } from '@/lib/scheduling'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'
import { DispenseDialog } from './dispense-dialog'
import { StatusBadge } from './status-badge'

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return d.toISOString().slice(0, 7)
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  return new Intl.DateTimeFormat('ar-OM-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  )
}

export function DeliveryCalendar() {
  const { staff } = useCurrentStaff()
  const { requests, loading, error: dbError, reload } = useRequests()
  const today = getMuscatParts(new Date()).dateKey
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState(today)
  const [openId, setOpenId] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const map: Record<string, typeof requests> = {}
    for (const r of requests) (map[r.schedule.pickupDate] ??= []).push(r)
    return map
  }, [requests])

  const cells = useMemo(() => {
    const [y, m] = month.split('-').map(Number)
    const offset = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const list: (string | null)[] = Array.from({ length: offset }, () => null)
    for (let d = 1; d <= daysInMonth; d++) list.push(`${month}-${String(d).padStart(2, '0')}`)
    return list
  }, [month])

  const dayRequests = [...(byDay[selected] ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const openRequest = requests.find((r) => r.id === openId) ?? null

  return (
    <>
      <PageTitle title="تقويم مواعيد التسليم" description={`عدد الطلبات المحجوزة لكل يوم من أصل ${DAILY_CAPACITY} طلباً.`} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="month-title" className="flex flex-col gap-4 rounded-2xl border bg-card p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" size="icon" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="الشهر السابق">
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
            <div className="flex items-center gap-3">
              <h2 id="month-title" className="font-heading text-lg font-bold" aria-live="polite">
                {monthLabel(month)}
              </h2>
              {month !== today.slice(0, 7) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMonth(today.slice(0, 7))
                    setSelected(today)
                  }}
                >
                  اليوم
                </Button>
              )}
            </div>
            <Button variant="outline" size="icon" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="الشهر التالي">
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {WEEKDAYS.map((w) => (
              <div key={w} className="pb-1 text-center text-xs font-semibold text-muted-foreground">
                <span className="hidden sm:inline">{w}</span>
                <span className="sm:hidden" aria-hidden="true">{w.replace('ال', '')}</span>
              </div>
            ))}
            {cells.map((key, i) => {
              if (!key) return <div key={`blank-${i}`} aria-hidden="true" />
              const count = byDay[key]?.length ?? 0
              const workday = isWorkday(key)
              const full = count >= DAILY_CAPACITY
              const isSelected = key === selected
              const status = !workday ? 'عطلة' : full ? 'مكتمل' : 'متاح'
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(key)}
                  aria-pressed={isSelected}
                  aria-label={`${formatArabicDate(key)}: ${count} من ${DAILY_CAPACITY} طلباً، ${status}`}
                  className={cn(
                    'flex aspect-square min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg border text-sm transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 md:aspect-auto md:h-20',
                    !workday && 'border-transparent bg-muted/60 text-muted-foreground',
                    workday && !full && 'border-available/30 bg-available-soft text-available hover:border-available',
                    workday && full && 'border-full/40 bg-full-soft text-full hover:border-full',
                    key < today && 'opacity-60',
                    isSelected && 'ring-2 ring-foreground ring-offset-1 ring-offset-card',
                  )}
                >
                  <span className={cn('font-heading font-bold', key === today && 'underline underline-offset-4')}>
                    {Number(key.slice(8))}
                  </span>
                  <span dir="ltr" className="text-[11px] font-semibold md:text-xs">
                    {workday || count > 0 ? `${count}/${DAILY_CAPACITY}` : 'عطلة'}
                  </span>
                </button>
              )
            })}
          </div>

          <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="دليل الألوان">
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-available/30 bg-available-soft" aria-hidden="true" />
              متاح
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-full/40 bg-full-soft" aria-hidden="true" />
              {`مكتمل (${DAILY_CAPACITY}/${DAILY_CAPACITY})`}
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-muted" aria-hidden="true" />
              عطلة (الجمعة والسبت)
            </li>
          </ul>
        </section>

        <section aria-labelledby="day-title" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 md:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="day-title" className="font-heading font-bold">
              {formatArabicDate(selected)}
            </h2>
            <span
              dir="ltr"
              className={cn(
                'shrink-0 text-sm font-bold',
                dayRequests.length >= DAILY_CAPACITY ? 'text-full' : 'text-available',
              )}
            >
              {dayRequests.length}/{DAILY_CAPACITY}
            </span>
          </div>
          {dayRequests.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {dbError
                ? dbError
                : loading
                  ? 'جارٍ التحميل…'
                  : isWorkday(selected)
                    ? 'لا يوجد مستفيدون مجدولون في هذا اليوم.'
                    : 'يوم عطلة، لا يوجد تسليم.'}
            </p>
          ) : (
            <ol className="flex flex-col divide-y lg:max-h-[30rem] lg:overflow-y-auto">
              {dayRequests.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(r.id)}
                    className="flex w-full items-start justify-between gap-3 rounded-lg px-2 py-3 text-start hover:bg-secondary/60"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{r.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {beneficiaryLabel(r.beneficiaryType)}
                      </span>
                      <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                        {r.items.map((item, i) => (
                          <li key={`${item.plantName}-${i}`}>
                            {item.plantName} ({categoryLabel(item.category)}) · {item.quantity}
                          </li>
                        ))}
                      </ul>
                      <span dir="ltr" className="text-end font-mono text-xs text-primary">
                        {r.id}
                      </span>
                    </span>
                    <StatusBadge request={r} />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {openRequest && staff && (
        <DispenseDialog
          key={openRequest.id}
          request={openRequest}
          staff={staff}
          onClose={() => setOpenId(null)}
          onSaved={reload}
        />
      )}
    </>
  )
}

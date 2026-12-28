'use client'

import { useEffect, useState } from 'react'
import { formatArabicDate, getMuscatParts, isReceptionOpen } from '@/lib/scheduling'
import { cn } from '@/lib/utils'

export function ReceptionStatus() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  if (!now) {
    return <div className="h-8 w-64 rounded-full bg-primary-foreground/10" aria-hidden="true" />
  }

  const parts = getMuscatParts(now)
  const open = isReceptionOpen(parts)

  return (
    <p
      className="flex w-fit flex-wrap items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-sm backdrop-blur"
      aria-live="polite"
    >
      <span
        className={cn('size-2.5 rounded-full', open ? 'bg-olive ring-2 ring-primary-foreground/60' : 'bg-primary-foreground/50')}
        aria-hidden="true"
      />
      <span className="font-semibold">{open ? 'الاستقبال مفتوح الآن' : 'خارج وقت الاستقبال'}</span>
      <span className="text-primary-foreground/80">
        {formatArabicDate(parts.dateKey, false)} · <span dir="ltr">{parts.time}</span> بتوقيت مسقط
      </span>
    </p>
  )
}

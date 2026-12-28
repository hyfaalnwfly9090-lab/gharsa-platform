import { cn } from '@/lib/utils'

type Datum = { label: string; value: number }

export function ColumnChart({ data, label, dense }: { data: Datum[]; label: string; dense?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value))

  return (
    <figure className="overflow-x-auto print:overflow-visible">
      <figcaption className="sr-only">{label}</figcaption>
      <ol className={cn('flex h-64 items-stretch border-b border-border', dense ? 'min-w-[720px] gap-1 print:min-w-0' : 'gap-4 sm:gap-8')}>
        {data.map((d) => (
          <li key={d.label} className="flex min-w-0 flex-1 flex-col items-center">
            <span className="sr-only">
              {d.label}: {d.value} شتلة
            </span>
            <div className="flex w-full flex-1 flex-col items-center justify-end gap-1" aria-hidden="true">
              <span className={cn('font-heading font-bold tabular-nums', dense ? 'text-[11px]' : 'text-sm', d.value ? 'text-foreground' : 'text-muted-foreground')}>
                {d.value}
              </span>
              <div
                className={cn('w-full rounded-t-md transition-[height] duration-500', d.value ? 'bg-primary' : 'bg-secondary', !dense && 'max-w-16')}
                style={{ height: d.value ? `${(d.value / max) * 85}%` : '3px' }}
              />
            </div>
          </li>
        ))}
      </ol>
      <ol className={cn('flex pt-2', dense ? 'min-w-[720px] gap-1 print:min-w-0' : 'gap-4 sm:gap-8')} aria-hidden="true">
        {data.map((d) => (
          <li key={d.label} className={cn('min-w-0 flex-1 truncate text-center text-muted-foreground', dense ? 'text-[11px]' : 'text-sm font-medium')}>
            {d.label}
          </li>
        ))}
      </ol>
    </figure>
  )
}

export function BreakdownCard({ title, data }: { title: string; data: Datum[] }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const max = Math.max(1, ...data.map((d) => d.value))

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 break-inside-avoid">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading font-bold">{title}</h3>
        <span className="text-sm text-muted-foreground">
          الإجمالي <span className="font-heading font-bold text-foreground tabular-nums">{total}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {data.map((d) => (
          <li key={d.label} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium">{d.label}</span>
              <span className="tabular-nums">
                <span className="font-heading font-bold">{d.value}</span>
                <span className="ms-1.5 text-xs text-muted-foreground">({total ? Math.round((d.value / total) * 100) : 0}%)</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
              <div className="h-full rounded-full bg-olive" style={{ width: `${(d.value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

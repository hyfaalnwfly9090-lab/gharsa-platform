import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import type { StoredRequest } from '@/lib/requests'

export function StatusBadge({ request }: { request: StoredRequest }) {
  if (request.status === 'delivered') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
        تم الصرف
      </span>
    )
  }
  if (request.status === 'no_show') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-full/40 bg-full-soft px-2.5 py-1 text-xs font-semibold text-full">
        <XCircle className="size-3.5" aria-hidden="true" />
        لم يُستلم
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-olive/40 bg-secondary px-2.5 py-1 text-xs font-semibold text-olive">
      <Clock className="size-3.5" aria-hidden="true" />
      مجدول · بانتظار الصرف
    </span>
  )
}

'use client'

import { ShieldAlert } from 'lucide-react'
import { useCurrentStaff } from '@/lib/auth'

export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { staff } = useCurrentStaff()
  if (staff?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-10 text-center">
        <ShieldAlert className="size-8 text-olive" aria-hidden="true" />
        <h1 className="font-heading text-lg font-bold">غير مصرح</h1>
        <p className="text-sm text-muted-foreground">هذه الصفحة متاحة لرئيسة القسم فقط.</p>
      </div>
    )
  }
  return <>{children}</>
}

export function PageTitle({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-bold text-balance">{title}</h1>
        {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

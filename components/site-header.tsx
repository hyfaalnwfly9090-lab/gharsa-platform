'use client'

import Link from 'next/link'
import { LayoutDashboard, Sprout } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function SiteHeader() {
  return (
    <header className="bg-primary px-4 py-3 text-primary-foreground print:hidden">
      <div className="mx-auto flex max-w-5xl items-center gap-3">
        <span className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-olive text-olive-foreground">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-heading font-extrabold">منصة غرسة</span>
            <span className="text-xs text-primary-foreground/75">قسم التشجير والحدائق · دائرة الشؤون الفنية</span>
          </span>
        </span>
        <Link href="/dashboard" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'ms-auto border-primary-foreground/30 bg-transparent hover:bg-primary-foreground/10 hover:text-primary-foreground')}>
          <LayoutDashboard className="size-4" aria-hidden="true" />
          لوحة التحكم
        </Link>
      </div>
    </header>
  )
}

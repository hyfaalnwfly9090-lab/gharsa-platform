'use client'

import Link from 'next/link'
import { LayoutDashboard, Sprout } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function SiteHeader() {
  return (
    <header className="bg-primary px-4 py-4 text-primary-foreground print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
        <span className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-olive text-olive-foreground shadow-sm">
            <Sprout className="size-6" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-snug">
            <span className="font-heading text-base font-extrabold sm:text-lg">
              منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية
            </span>
            <span className="text-xs text-primary-foreground/75">سلطنة عُمان · تقديم طلبات الشتلات إلكترونياً</span>
          </span>
        </span>
        <Link
          href="/dashboard/login"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'ms-auto h-10 border-primary-foreground/30 bg-primary-foreground/10 px-4 text-sm text-primary-foreground hover:border-primary-foreground/60 hover:bg-primary-foreground/20 hover:text-primary-foreground',
          )}
        >
          <LayoutDashboard className="size-4" aria-hidden="true" />
          لوحة التحكم
        </Link>
      </div>
    </header>
  )
}

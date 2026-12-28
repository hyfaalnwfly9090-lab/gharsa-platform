'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BarChart3, CalendarDays, ClipboardList, Leaf, Loader2, LogOut, Sprout, TrendingUp, Users, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CopyrightLine } from '@/components/copyright-line'
import { ROLE_LABELS, signOut, useCurrentStaff } from '@/lib/auth'
import { markOverdueAsNoShow } from '@/lib/requests'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/dashboard', label: 'الطلبات والصرف', icon: ClipboardList, adminOnly: false },
  { href: '/dashboard/calendar', label: 'تقويم مواعيد التسليم', icon: CalendarDays, adminOnly: false },
  { href: '/dashboard/reports', label: 'تقارير الصرف', icon: BarChart3, adminOnly: true },
  { href: '/dashboard/performance', label: 'أداء الموظفين', icon: TrendingUp, adminOnly: true },
  { href: '/dashboard/catalog', label: 'إدارة الأصناف', icon: Leaf, adminOnly: true },
  { href: '/dashboard/staff', label: 'إدارة الموظفين', icon: Users, adminOnly: true },
]

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { hydrated, staff } = useCurrentStaff()
  const isLogin = pathname === '/dashboard/login'

  useEffect(() => {
    if (!hydrated) return
    if (!staff && !isLogin) router.replace('/dashboard/login')
    if (staff && isLogin) router.replace('/dashboard')
  }, [hydrated, staff, isLogin, router])

  const signedIn = Boolean(staff)
  useEffect(() => {
    if (!signedIn) return
    markOverdueAsNoShow()
    const timer = window.setInterval(() => markOverdueAsNoShow(), 60_000)
    return () => window.clearInterval(timer)
  }, [signedIn])

  if (isLogin && !staff) return <>{children}</>

  if (!hydrated || !staff || isLogin) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-muted-foreground" role="status">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        جارٍ التحقق من الجلسة...
      </div>
    )
  }

  const items = NAV.filter((n) => !n.adminOnly || staff.role === 'admin')

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-primary text-primary-foreground print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-olive text-olive-foreground">
              <Sprout className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-heading font-extrabold">لوحة تحكم غرسة</span>
              <span className="text-xs text-primary-foreground/75">قسم التشجير والحدائق</span>
            </span>
          </Link>
          <div className="ms-auto flex items-center gap-3">
            <div className="hidden flex-col text-end text-sm leading-tight sm:flex">
              <span className="font-semibold">{staff.fullName}</span>
              <span className="text-xs text-primary-foreground/75">
                {ROLE_LABELS[staff.role]} · <span dir="ltr">{staff.employeeId}</span>
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                signOut()
                router.replace('/dashboard/login')
              }}
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <LogOut className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              خروج
            </Button>
          </div>
        </div>
        <nav aria-label="أقسام لوحة التحكم" className="mx-auto max-w-7xl px-4">
          <ul className="-mb-px flex gap-1 overflow-x-auto">
            {items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-background text-primary'
                        : 'text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              )
            })}
            <li className="ms-auto">
              <Link
                href="/"
                className="flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm text-primary-foreground/80 hover:text-primary-foreground"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                واجهة المستفيدين
              </Link>
            </li>
          </ul>
        </nav>
      </header>
      <p className="bg-secondary px-4 py-2 text-center text-xs text-muted-foreground print:hidden">
        نسخة تجريبية: الحسابات والطلبات محفوظة في هذا المتصفح فقط.
      </p>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t px-4 py-5 print:hidden">
        <CopyrightLine className="font-medium text-muted-foreground" />
      </footer>
    </div>
  )
}

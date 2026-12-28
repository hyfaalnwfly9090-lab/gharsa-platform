'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2, LogIn, Sprout } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CopyrightLine } from '@/components/copyright-line'
import { Field, inputClass } from '@/components/form-field'
import { DEMO_CREDENTIALS, signIn } from '@/lib/auth'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('يرجى إدخال الرقم الوظيفي أو البريد الإلكتروني وكلمة المرور')
      return
    }
    setPending(true)
    setError('')
    const result = await signIn(email, password)
    setPending(false)
    if (result.ok) router.replace('/dashboard')
    else setError(result.error)
  }

  function fillDemo(c: (typeof DEMO_CREDENTIALS)[number]) {
    setEmail(c.employeeId)
    setPassword(c.password)
    setError('')
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-primary px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center text-primary-foreground">
          <span className="flex size-12 items-center justify-center rounded-xl bg-olive text-olive-foreground">
            <Sprout className="size-7" aria-hidden="true" />
          </span>
          <h1 className="font-heading text-2xl font-extrabold">دخول لوحة التحكم</h1>
          <p className="text-sm text-primary-foreground/80">منصة غرسة · قسم التشجير والحدائق</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-sm">
          <Field id="login-email" label="الرقم الوظيفي أو البريد الإلكتروني" required>
            <input
              id="login-email"
              type="text"
              autoCapitalize="none"
              spellCheck={false}
              dir="ltr"
              autoComplete="username"
              className={`${inputClass} text-right`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(error)}
            />
          </Field>
          <Field id="login-password" label="الرقم السري / كلمة المرور" required>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                className={`${inputClass} pe-3 ps-11 text-right`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(error)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 start-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            </div>
          </Field>
          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending} className="h-11 text-base">
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogIn className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
            تسجيل الدخول
          </Button>
        </form>

        <section aria-labelledby="demo-title" className="flex flex-col gap-3 rounded-2xl bg-primary-foreground/10 p-4 text-primary-foreground">
          <h2 id="demo-title" className="text-sm font-bold">الحسابات التجريبية</h2>
          <ul className="flex flex-col gap-2">
            {DEMO_CREDENTIALS.map((c) => (
              <li key={c.email} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold">{c.label}</span>
                  <span dir="ltr" className="truncate text-end font-mono text-xs text-primary-foreground/80">
                    {c.employeeId} {'·'} {c.email}
                  </span>
                  <span dir="ltr" className="text-end font-mono text-xs text-primary-foreground/80">
                    {c.password}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => fillDemo(c)}
                >
                  تعبئة
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/" className="text-center text-sm text-primary-foreground/80 underline-offset-4 hover:underline">
          العودة إلى واجهة تقديم الطلبات
        </Link>
        <footer className="border-t border-primary-foreground/15 pt-4">
          <CopyrightLine className="text-primary-foreground/70" />
        </footer>
      </div>
    </main>
  )
}

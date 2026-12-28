'use client'

import { useState, type FormEvent } from 'react'
import { Loader2, Pencil, Trash2, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, inputClass } from '@/components/form-field'
import { db } from '@/lib/db'
import { ROLE_LABELS, hashPassword, newSalt, useCurrentStaff, type Role, type StaffAccount } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'

export function StaffManager() {
  const { staff: me, accounts, reload, dbError } = useCurrentStaff()
  const [editing, setEditing] = useState<StaffAccount | 'new' | null>(null)
  const [pending, setPending] = useState(false)

  const activeAdmins = accounts.filter((a) => a.role === 'admin' && a.active).length
  const isLastAdmin = (a: StaffAccount) => a.role === 'admin' && a.active && activeAdmins <= 1

  async function toggleActive(account: StaffAccount) {
    setPending(true)
    await db.from('staff_accounts').update({ active: !account.active }).eq('id', account.id)
    await reload()
    setPending(false)
  }

  async function remove(account: StaffAccount) {
    if (!window.confirm(`حذف حساب ${account.fullName}؟ تبقى عمليات الصرف السابقة محفوظة في السجل.`)) return
    setPending(true)
    await db.from('staff_accounts').delete().eq('id', account.id)
    await reload()
    setPending(false)
  }

  return (
    <>
      <PageTitle
        title="إدارة الموظفين"
        description="أضف موظفي المشتل وحدّد صلاحياتهم. يُسجَّل اسم الموظف ورقمه الوظيفي تلقائياً مع كل عملية صرف."
        action={
          <Button onClick={() => setEditing('new')} className="h-11" disabled={pending}>
            <UserPlus className="size-4" aria-hidden="true" />
            إضافة حساب
          </Button>
        }
      />

      {dbError && (
        <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {dbError}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <caption className="sr-only">حسابات الموظفين</caption>
          <thead className="bg-secondary text-right">
            <tr>
              {['الاسم الكامل', 'الرقم الوظيفي', 'البريد الإلكتروني', 'الصلاحية', 'الحالة', ''].map((h, i) => (
                <th key={i} scope="col" className="px-3 py-3 font-semibold">
                  {h || <span className="sr-only">إجراءات</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {accounts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                  {dbError ? dbError : 'لا توجد حسابات.'}
                </td>
              </tr>
            )}
            {accounts.map((a) => {
              const self = a.id === me?.id
              const locked = self || isLastAdmin(a)
              return (
                <tr key={a.id} className="border-t">
                  <td className="px-3 py-3 font-medium">
                    {a.fullName}
                    {self && <span className="ms-2 text-xs text-muted-foreground">(أنت)</span>}
                  </td>
                  <td className="px-3 py-3" dir="ltr">
                    <span className="block text-end font-mono">{a.employeeId}</span>
                  </td>
                  <td className="px-3 py-3" dir="ltr">
                    <span className="block text-end">{a.email}</span>
                  </td>
                  <td className="px-3 py-3">{ROLE_LABELS[a.role]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-semibold',
                        a.active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground',
                      )}
                    >
                      {a.active ? 'نشط' : 'موقوف'}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(a)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        تعديل
                        <span className="sr-only">{` ${a.fullName}`}</span>
                      </Button>
                      <Button size="sm" variant="outline" disabled={locked || pending} onClick={() => toggleActive(a)}>
                        {a.active ? 'إيقاف' : 'تفعيل'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={locked || pending}
                        onClick={() => remove(a)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`حذف ${a.fullName}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <AccountDialog
          key={editing === 'new' ? 'new' : editing.id}
          account={editing === 'new' ? null : editing}
          accounts={accounts}
          lockRole={editing !== 'new' && (editing.id === me?.id || isLastAdmin(editing))}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </>
  )
}

function AccountDialog({
  account,
  accounts,
  lockRole,
  onClose,
  onSaved,
}: {
  account: StaffAccount | null
  accounts: StaffAccount[]
  lockRole: boolean
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [fullName, setFullName] = useState(account?.fullName ?? '')
  const [employeeId, setEmployeeId] = useState(account?.employeeId ?? '')
  const [email, setEmail] = useState(account?.email ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>(account?.role ?? 'staff')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Record<string, string> = {}
    const cleanEmail = email.trim().toLowerCase()
    const cleanId = employeeId.trim().toUpperCase()
    const others = accounts.filter((a) => a.id !== account?.id)
    if (fullName.trim().length < 5) next.fullName = 'أدخل الاسم الكامل'
    if (!/^[A-Z0-9-]{3,20}$/.test(cleanId)) next.employeeId = 'رقم وظيفي من 3 إلى 20 خانة (حروف لاتينية وأرقام و-)'
    else if (others.some((a) => a.employeeId === cleanId)) next.employeeId = 'الرقم الوظيفي مستخدم لحساب آخر'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) next.email = 'بريد إلكتروني غير صحيح'
    else if (others.some((a) => a.email.toLowerCase() === cleanEmail)) next.email = 'البريد مستخدم لحساب آخر'
    if (!account || password) {
      if (password.length < 8) next.password = 'كلمة المرور 8 أحرف على الأقل'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setPending(true)
    const credentials = password
      ? await (async () => {
          const salt = newSalt()
          return { salt, password_hash: await hashPassword(salt, password) }
        })()
      : null

    const payload = {
      full_name: fullName.trim(),
      employee_id: cleanId,
      email: cleanEmail,
      ...(lockRole ? {} : { role }),
      ...(credentials ?? {}),
    }

    const { error } = account
      ? await db.from('staff_accounts').update(payload).eq('id', account.id)
      : await db.from('staff_accounts').insert({ ...payload, active: true })

    setPending(false)
    if (error) {
      setErrors({ password: 'تعذّر حفظ الحساب في قاعدة البيانات. تحقق من البيانات والمحاولة مرة أخرى.' })
      return
    }
    await onSaved()
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{account ? 'تعديل حساب موظف' : 'إضافة حساب موظف'}</DialogTitle>
          <DialogDescription>
            {account ? 'اترك كلمة المرور فارغة للإبقاء على الحالية.' : 'سيتمكن الموظف من الدخول مباشرة بهذه البيانات.'}
          </DialogDescription>
        </DialogHeader>
        <form id="account-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field id="acc-name" label="الاسم الكامل" required error={errors.fullName}>
              <input id="acc-name" className={inputClass} value={fullName} maxLength={80} aria-invalid={Boolean(errors.fullName)} onChange={(e) => setFullName(e.target.value)} />
            </Field>
          </div>
          <Field id="acc-id" label="الرقم الوظيفي" required error={errors.employeeId}>
            <input id="acc-id" dir="ltr" className={cn(inputClass, 'text-right')} value={employeeId} maxLength={20} aria-invalid={Boolean(errors.employeeId)} onChange={(e) => setEmployeeId(e.target.value)} />
          </Field>
          <Field id="acc-role" label="الصلاحية" required hint={lockRole ? 'لا يمكن تغيير صلاحية هذا الحساب' : undefined}>
            <select id="acc-role" className={inputClass} value={role} disabled={lockRole} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="staff">{ROLE_LABELS.staff}</option>
              <option value="admin">{ROLE_LABELS.admin}</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field id="acc-email" label="البريد الإلكتروني" required error={errors.email}>
              <input id="acc-email" type="email" dir="ltr" className={cn(inputClass, 'text-right')} value={email} maxLength={120} aria-invalid={Boolean(errors.email)} onChange={(e) => setEmail(e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id="acc-pass" label={account ? 'تعديل الرقم السري (اختياري)' : 'الرقم السري / كلمة المرور'} required={!account} error={errors.password}>
              <input id="acc-pass" type="password" dir="ltr" autoComplete="new-password" className={cn(inputClass, 'text-right')} value={password} maxLength={72} aria-invalid={Boolean(errors.password)} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" form="account-form" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

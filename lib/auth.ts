import { db } from './db'
import { useHydrated } from './local-store'
import { useEffect, useState } from 'react'

export type Role = 'admin' | 'staff'

export type StaffAccount = {
  id: string
  fullName: string
  employeeId: string
  email: string
  role: Role
  salt: string
  passwordHash: string
  active: boolean
  createdAt: string
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'رئيسة القسم (مسؤول)',
  staff: 'موظف مشتل',
}

/** Demo accounts. Hashes are SHA-256 of `${salt}:${password}`. */
export const DEMO_CREDENTIALS = [
  { label: 'رئيسة القسم (Admin)', employeeId: 'TA-1001', email: 'haifa@ghrsa.om', password: 'Admin@2026' },
  { label: 'موظف مشتل', employeeId: 'TA-2045', email: 'nursery@ghrsa.om', password: 'Staff@2026' },
]

const SESSION_KEY = 'ghrsa:session:v1'
const INVALID_LOGIN = 'الرقم الوظيفي / البريد الإلكتروني أو كلمة المرور غير صحيحة'

type DbStaffRow = {
  id: string
  full_name: string
  employee_id: string
  email: string
  role: string
  salt: string
  password_hash: string
  active: boolean
  created_at: string
}

function rowToAccount(row: DbStaffRow): StaffAccount {
  return {
    id: row.id,
    fullName: row.full_name,
    employeeId: row.employee_id,
    email: row.email,
    role: (row.role as Role) ?? 'staff',
    salt: row.salt,
    passwordHash: row.password_hash,
    active: row.active,
    createdAt: row.created_at,
  }
}

export async function hashPassword(salt: string, password: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function newSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function fetchAccounts(): Promise<StaffAccount[]> {
  const { data, error } = await db.from('staff_accounts').select('*')
  if (error) throw new Error('تعذّر تحميل حسابات الموظفين من قاعدة البيانات.')
  return (data as DbStaffRow[]).map(rowToAccount)
}

async function seedAdmin() {
  const { error } = await db.from('staff_accounts').upsert(
    {
      full_name: 'م. هيفاء النوفلي',
      employee_id: 'TA-1001',
      email: 'haifa@ghrsa.om',
      role: 'admin',
      salt: 'admin-salt-01',
      password_hash: '11ccacdd1ccdae5c93e6863fab98a3735328429b90eb05313a4168430285b4e6',
      active: true,
    },
    { onConflict: 'employee_id' },
  )
  if (error) console.error('seed admin failed', error)
}

/** Accepts either the employee ID (case-insensitive) or the email address. */
export async function signIn(
  identifier: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let accounts: StaffAccount[]
  try {
    accounts = await fetchAccounts()
  } catch {
    return { ok: false, error: 'تعذّر الاتصال بقاعدة البيانات. تحقق من الشبكة وحاول مرة أخرى.' }
  }
  const id = identifier.trim().toLowerCase()
  const account = accounts.find((s) => s.email.toLowerCase() === id || s.employeeId.toLowerCase() === id)
  if (!account) return { ok: false, error: INVALID_LOGIN }
  const hash = await hashPassword(account.salt, password)
  if (hash !== account.passwordHash) return { ok: false, error: INVALID_LOGIN }
  if (!account.active) return { ok: false, error: 'هذا الحساب موقوف. تواصل مع رئيسة القسم.' }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ staffId: account.id }))
  window.dispatchEvent(new Event('ghrsa-session'))
  return { ok: true }
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event('ghrsa-session'))
}

function readSession(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as { staffId: string }).staffId : null
  } catch {
    return null
  }
}

/** Live staff session from sessionStorage + accounts from the database. */
export function useCurrentStaff() {
  const hydrated = useHydrated()
  const [staffId, setStaffId] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<StaffAccount[]>([])
  const [dbError, setDbError] = useState('')

  useEffect(() => {
    setStaffId(readSession())
    const onSession = () => setStaffId(readSession())
    window.addEventListener('ghrsa-session', onSession)
    return () => window.removeEventListener('ghrsa-session', onSession)
  }, [])

  const reload = () =>
    fetchAccounts()
      .then((rows) => {
        setAccounts(rows)
        setDbError('')
      })
      .catch(() => setDbError('تعذّر تحميل حسابات الموظفين من قاعدة البيانات.'))

  useEffect(() => {
    reload()
  }, [])

  const staff = staffId && accounts.length ? accounts.find((a) => a.id === staffId && a.active) ?? null : null
  return { hydrated, staff, accounts, reload, dbError }
}

export { fetchAccounts as fetchStaffAccounts, seedAdmin }

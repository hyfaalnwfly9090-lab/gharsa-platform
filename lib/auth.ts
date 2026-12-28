import { createLocalStore, useHydrated } from './local-store'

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
  { label: 'رئيسة القسم (Admin)', employeeId: 'TA-1001', email: 'admin@ghrsa.om', password: 'Admin@2026' },
  { label: 'موظف مشتل', employeeId: 'TA-2045', email: 'nursery@ghrsa.om', password: 'Staff@2026' },
]

const SEED_ACCOUNTS: StaffAccount[] = [
  {
    id: 'staff-admin',
    fullName: 'مريم بنت سالم الحارثية',
    employeeId: 'TA-1001',
    email: 'admin@ghrsa.om',
    role: 'admin',
    salt: 'admin-salt-01',
    passwordHash: '11ccacdd1ccdae5c93e6863fab98a3735328429b90eb05313a4168430285b4e6',
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'staff-nursery',
    fullName: 'خالد بن حمد البلوشي',
    employeeId: 'TA-2045',
    email: 'nursery@ghrsa.om',
    role: 'staff',
    salt: 'staff-salt-01',
    passwordHash: '08f164e93f0c221e90ef04087e7d8389cc0ea478c4680e4e5207b519b2efd35f',
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

export const staffStore = createLocalStore<StaffAccount[]>('ghrsa:staff:v1', () => SEED_ACCOUNTS)
export const sessionStore = createLocalStore<{ staffId: string } | null>('ghrsa:session:v1', () => null, 'session')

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

const INVALID_LOGIN = 'الرقم الوظيفي / البريد الإلكتروني أو كلمة المرور غير صحيحة'

/** Accepts either the employee ID (case-insensitive) or the email address. */
export async function signIn(identifier: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = identifier.trim().toLowerCase()
  const account = staffStore.get().find((s) => s.email.toLowerCase() === id || s.employeeId.toLowerCase() === id)
  if (!account) return { ok: false, error: INVALID_LOGIN }
  const hash = await hashPassword(account.salt, password)
  if (hash !== account.passwordHash) return { ok: false, error: INVALID_LOGIN }
  if (!account.active) return { ok: false, error: 'هذا الحساب موقوف. تواصل مع رئيسة القسم.' }
  sessionStore.set({ staffId: account.id })
  return { ok: true }
}

export function signOut() {
  sessionStore.clear()
}

export function useCurrentStaff() {
  const hydrated = useHydrated()
  const session = sessionStore.useValue()
  const accounts = staffStore.useValue()
  const staff = session ? accounts.find((a) => a.id === session.staffId && a.active) ?? null : null
  return { hydrated, staff }
}

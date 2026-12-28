import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('SUPABASE_CONFIG_MISSING')
}

export const db = createClient(url, anonKey, {
  auth: { persistSession: false },
})

export const DB_ERROR_MESSAGE = 'تعذّر الاتصال بقاعدة البيانات. تحقق من اتصال الشبكة وحاول مرة أخرى.'

export const SAVE_ERROR_MESSAGE =
  'تعذّر حفظ الطلب في قاعدة البيانات. لم يتم تسجيل الطلب — تحقق من الاتصال وحاول مجدداً.'

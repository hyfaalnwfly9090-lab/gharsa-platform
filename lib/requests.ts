import { db, SAVE_ERROR_MESSAGE } from './db'
import { getMuscatParts, RECEPTION_CLOSE_MIN, type ScheduleResult } from './scheduling'

export type BeneficiaryType = 'individual' | 'school' | 'government' | 'private' | 'afforestation'
export type PlantCategory = 'trees' | 'shrubs' | 'groundcover'

export const BENEFICIARY_TYPES: {
  value: BeneficiaryType
  label: string
  nameLabel: string
}[] = [
  { value: 'individual', label: 'أفراد', nameLabel: 'الاسم الكامل' },
  { value: 'school', label: 'مدارس', nameLabel: 'اسم المدرسة' },
  { value: 'government', label: 'جهة حكومية', nameLabel: 'اسم الجهة الحكومية' },
  { value: 'private', label: 'قطاع خاص', nameLabel: 'اسم الشركة / المؤسسة' },
  { value: 'afforestation', label: 'مشاريع تشجير', nameLabel: 'اسم المشروع / الجهة' },
]

export const PLANT_CATEGORIES: { value: PlantCategory; label: string; plants: string[] }[] = [
  {
    value: 'trees',
    label: 'أشجار',
    plants: ['النخيل', 'الغاف', 'السدر', 'النيم', 'اللوز الهندي (البيذام)', 'الجلموهر (البونسيانا)', 'المورينجا', 'اللبان', 'الكونوكاربس'],
  },
  {
    value: 'shrubs',
    label: 'شجيرات خضراء',
    plants: ['الجهنمية (البوغنفيليا)', 'الدفلة', 'الهيبسكس', 'الياسمين العربي', 'التيكوما', 'الدودونيا', 'اللانتانا', 'الأراك'],
  },
  {
    value: 'groundcover',
    label: 'مغطيات تربة',
    plants: ['النجيل (الثيل)', 'الوديليا', 'الأيبوميا', 'البورتولاكا', 'الكاربوبروتس', 'اللانتانا الزاحفة'],
  },
]

export const WILAYAT = [
  'مسقط', 'مطرح', 'بوشر', 'السيب', 'العامرات', 'قريات',
  'صحار', 'شناص', 'لوى', 'صحم', 'الخابورة', 'السويق',
  'الرستاق', 'العوابي', 'نخل', 'وادي المعاول', 'بركاء', 'المصنعة',
  'نزوى', 'بهلاء', 'منح', 'الحمراء', 'أدم', 'إزكي', 'سمائل', 'بدبد', 'الجبل الأخضر',
  'إبراء', 'المضيبي', 'بدية', 'القابل', 'وادي بني خالد', 'دماء والطائيين', 'سناو',
  'صور', 'جعلان بني بو علي', 'جعلان بني بو حسن', 'الكامل والوافي', 'مصيرة',
  'عبري', 'ينقل', 'ضنك', 'البريمي', 'محضة', 'السنينة',
  'صلالة', 'طاقة', 'مرباط', 'ثمريت', 'رخيوت', 'ضلكوت', 'سدح', 'شليم وجزر الحلانيات',
  'خصب', 'دبا', 'بخا', 'مدحاء', 'هيماء', 'الدقم', 'محوت', 'الجازر',
]

export type SeedlingItem = {
  id: string
  category: PlantCategory | ''
  plantName: string
  quantity: string
}

export type StaffRef = { staffId: string; staffName: string; employeeId: string }

export type RequestItem = {
  category: PlantCategory
  plantName: string
  quantity: number
  dispensedQuantity?: number
}

export type RequestStatus = 'pending' | 'delivered' | 'no_show'

export type StoredRequest = {
  id: string
  createdAt: string
  beneficiaryType: BeneficiaryType
  name: string
  phone: string
  wilayat: string
  items: RequestItem[]
  schedule: ScheduleResult
  source?: 'online' | 'manual'
  createdBy?: StaffRef
  status?: RequestStatus
  delivery?: StaffRef & { deliveredAt: string }
}

type DbRequestRow = {
  id: string
  created_at: string
  beneficiary_type: string
  name: string
  phone: string
  wilayat: string
  items: RequestItem[] | null
  schedule: ScheduleResult
  source: string | null
  created_by: StaffRef | null
  status: string | null
  delivery: (StaffRef & { deliveredAt: string }) | null
}

function rowToRequest(row: DbRequestRow): StoredRequest {
  return {
    id: row.id,
    createdAt: row.created_at,
    beneficiaryType: row.beneficiary_type as BeneficiaryType,
    name: row.name,
    phone: row.phone,
    wilayat: row.wilayat,
    items: row.items ?? [],
    schedule: row.schedule,
    source: (row.source as StoredRequest['source']) ?? 'online',
    createdBy: row.created_by ?? undefined,
    status: (row.status as RequestStatus) ?? 'pending',
    delivery: row.delivery ?? undefined,
  }
}

export async function fetchRequests(): Promise<StoredRequest[]> {
  const { data, error } = await db.from('seedling_requests').select('*').order('created_at', { ascending: true })
  if (error) throw new Error(DB_ERROR_TEXT)
  return (data as DbRequestRow[]).map(rowToRequest)
}

export async function insertRequest(record: StoredRequest) {
  const { error } = await db.from('seedling_requests').insert({
    id: record.id,
    created_at: record.createdAt,
    beneficiary_type: record.beneficiaryType,
    name: record.name,
    phone: record.phone,
    wilayat: record.wilayat,
    items: record.items,
    schedule: record.schedule,
    source: record.source ?? 'online',
    created_by: record.createdBy ?? null,
    status: record.status ?? 'pending',
    delivery: record.delivery ?? null,
  })
  if (error) throw new Error(SAVE_ERROR_MESSAGE)
}

export async function updateRequestStatus(id: string, status: RequestStatus) {
  const { error } = await db.from('seedling_requests').update({ status }).eq('id', id)
  if (error) throw new Error(DB_ERROR_TEXT)
}

export async function markDelivered(
  request: StoredRequest,
  dispensed: Record<number, number>,
  staff: StaffRef,
) {
  const items = request.items.map((item, i) => ({ ...item, dispensedQuantity: dispensed[i] ?? item.quantity }))
  const delivery = { ...staff, deliveredAt: new Date().toISOString() }
  const { error } = await db
    .from('seedling_requests')
    .update({ status: 'delivered', items, delivery })
    .eq('id', request.id)
  if (error) throw new Error(DB_ERROR_TEXT)
}

/** A scheduled request is missed once its pickup day has passed 12:00 (Asia/Muscat). */
export function isOverdue(request: StoredRequest, now: Date = new Date()) {
  if ((request.status ?? 'pending') !== 'pending') return false
  const { dateKey, minutes } = getMuscatParts(now)
  const pickup = request.schedule.pickupDate
  return pickup < dateKey || (pickup === dateKey && minutes >= RECEPTION_CLOSE_MIN)
}

export function dispensedTotal(request: StoredRequest) {
  return request.items.reduce((sum, i) => sum + (i.dispensedQuantity ?? 0), 0)
}

export function requestedTotal(request: StoredRequest) {
  return request.items.reduce((sum, i) => sum + i.quantity, 0)
}

export function countsByPickupDate(requests: StoredRequest[]) {
  const counts: Record<string, number> = {}
  for (const r of requests) {
    const key = r.schedule?.pickupDate
    if (key) counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

export function generateRequestId(dateKey: string, existing: StoredRequest[]) {
  const compact = dateKey.replaceAll('-', '')
  const sameDay = existing.filter((r) => r.id.includes(compact)).length
  return `GHR-${compact}-${String(sameDay + 1).padStart(3, '0')}`
}

export function normalizeDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
}

export function categoryLabel(value: PlantCategory) {
  return PLANT_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

export function beneficiaryLabel(value: BeneficiaryType) {
  return BENEFICIARY_TYPES.find((b) => b.value === value)?.label ?? value
}

const DB_ERROR_TEXT = 'تعذّر تحميل الطلبات من قاعدة البيانات.'
export { SAVE_ERROR_MESSAGE }

import { categoryLabel, normalizeDigits, type StoredRequest } from './requests'
import { formatArabicDate } from './scheduling'

export function buildWhatsAppMessage(request: StoredRequest) {
  const items = request.items.map((i) => `- ${i.plantName} (${categoryLabel(i.category)}): ${i.quantity}`)
  return [
    'منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية',
    '',
    `رقم الطلب: ${request.id}`,
    `المستفيد: ${request.name}`,
    '',
    'الأصناف:',
    ...items,
    '',
    `تاريخ الاستلام: ${formatArabicDate(request.schedule.pickupDate)}`,
    'وقت الاستلام: من 07:30 ص إلى 12:00 م (بتوقيت مسقط)',
    '',
    'يرجى إبراز رقم الطلب عند الاستلام.',
  ].join('\n')
}

/** Omani local numbers are 8 digits; prefix them with the 968 country code for wa.me. */
export function toWhatsAppNumber(phone: string) {
  const digits = normalizeDigits(phone).replace(/\D/g, '').replace(/^00/, '')
  if (digits.length === 8) return `968${digits}`
  return digits
}

/** Without a phone number, WhatsApp lets the user choose the recipient. */
export function whatsAppUrl(request: StoredRequest, phone?: string) {
  const text = encodeURIComponent(buildWhatsAppMessage(request))
  const number = phone ? toWhatsAppNumber(phone) : ''
  return `https://wa.me/${number}?text=${text}`
}

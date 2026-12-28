export const TIMEZONE = 'Asia/Muscat'
export const DAILY_CAPACITY = 50
export const RECEPTION_OPEN_MIN = 7 * 60
export const RECEPTION_CLOSE_MIN = 12 * 60

export type MuscatParts = {
  dateKey: string
  minutes: number
  weekday: number
  time: string
}

export type ScheduleResult = {
  submittedDateKey: string
  submittedTime: string
  pickupDate: string
  postponed: boolean
  reasons: string[]
}

export function getMuscatParts(date: Date): MuscatParts {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]))
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`
  const hour = Number(parts.hour)
  const minute = Number(parts.minute)
  return {
    dateKey,
    minutes: hour * 60 + minute,
    weekday: weekdayOf(dateKey),
    time: `${parts.hour}:${parts.minute}`,
  }
}

function toUTCDate(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function weekdayOf(key: string) {
  return toUTCDate(key).getUTCDay()
}

export function addDays(key: string, days: number) {
  const date = toUTCDate(key)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Working days are Sunday (0) through Thursday (4). */
export function isWorkday(key: string) {
  return weekdayOf(key) <= 4
}

function nextWorkday(key: string) {
  let next = addDays(key, 1)
  while (!isWorkday(next)) next = addDays(next, 1)
  return next
}

export function isReceptionOpen(parts: MuscatParts) {
  return (
    isWorkday(parts.dateKey) &&
    parts.minutes >= RECEPTION_OPEN_MIN &&
    parts.minutes < RECEPTION_CLOSE_MIN
  )
}

export function formatArabicDate(key: string, withYear = true) {
  return new Intl.DateTimeFormat('ar-OM-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(toUTCDate(key))
}

export function formatMuscatDateTime(iso: string) {
  return new Intl.DateTimeFormat('ar-OM-u-nu-latn', {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso))
}

export function computePickup(now: Date, counts: Record<string, number>): ScheduleResult {
  const parts = getMuscatParts(now)
  const { dateKey, minutes } = parts
  const tomorrow = addDays(dateKey, 1)
  const reasons: string[] = []
  let candidate: string

  if (isReceptionOpen(parts)) {
    candidate = tomorrow
    if (!isWorkday(candidate)) {
      reasons.push('اليوم التالي لتقديم الطلب يوافق عطلة نهاية الأسبوع (الجمعة والسبت).')
      candidate = nextWorkday(candidate)
    }
  } else {
    let receivedOn: string
    if (!isWorkday(dateKey)) {
      reasons.push('قُدّم الطلب في يوم عطلة، وأيام الاستقبال من الأحد إلى الخميس.')
      receivedOn = nextWorkday(dateKey)
    } else if (minutes < RECEPTION_OPEN_MIN) {
      reasons.push('قُدّم الطلب قبل بدء وقت الاستقبال (07:00 ص).')
      receivedOn = dateKey
    } else {
      reasons.push('قُدّم الطلب بعد انتهاء وقت الاستقبال (12:00 م).')
      receivedOn = nextWorkday(dateKey)
    }
    if (receivedOn !== dateKey) {
      reasons.push(`اعتُبر الطلب مستلماً في أول يوم استقبال: ${formatArabicDate(receivedOn, false)}.`)
    }
    candidate = nextWorkday(receivedOn)
  }

  const fullDays: string[] = []
  for (let guard = 0; guard < 400 && (counts[candidate] ?? 0) >= DAILY_CAPACITY; guard++) {
    fullDays.push(candidate)
    candidate = nextWorkday(candidate)
  }
  if (fullDays.length > 0) {
    reasons.push(
      `اكتمل الحد الأقصى للاستلام (${DAILY_CAPACITY} طلباً يومياً) في: ${fullDays
        .map((d) => formatArabicDate(d, false))
        .join('؛ ')}.`,
    )
  }

  const postponed = candidate !== tomorrow
  return {
    submittedDateKey: dateKey,
    submittedTime: parts.time,
    pickupDate: candidate,
    postponed,
    reasons: postponed ? reasons : [],
  }
}

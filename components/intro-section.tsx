import Image from 'next/image'
import { CalendarClock, PackageCheck, Users } from 'lucide-react'
import { ReceptionStatus } from './reception-status'

const RULES = [
  { icon: CalendarClock, title: 'وقت الاستقبال', text: 'الأحد – الخميس، 07:00 ص إلى 12:00 م' },
  { icon: PackageCheck, title: 'وقت الاستلام', text: 'في اليوم التالي، 07:30 ص إلى 12:00 م' },
  { icon: Users, title: 'الطاقة اليومية', text: '50 طلباً كحد أقصى لكل يوم استلام' },
]

export function IntroSection() {
  return (
    <section aria-labelledby="intro-title" className="print:hidden">
      <div className="relative overflow-hidden bg-primary">
        <Image
          src="/images/nursery.png"
          alt="صفوف من الشتلات الصغيرة في مشتل قسم التشجير"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="relative mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-24 pt-10 text-primary-foreground md:pb-28 md:pt-14">
          <ReceptionStatus />
          <h1 id="intro-title" className="font-heading text-3xl font-extrabold leading-snug text-balance md:text-5xl">
            اطلب شتلاتك وازرع أثراً أخضر
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-pretty text-primary-foreground/90 md:text-lg">
            قدّم طلب الشتلات دون الحاجة لتسجيل الدخول، وستحصل فوراً على رقم الطلب وموعد الاستلام المحدد وفق
            جدول الاستقبال بتوقيت مسقط.
          </p>
        </div>
      </div>
      <div className="relative mx-auto -mt-16 max-w-5xl px-4">
        <ul className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-3">
          {RULES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-olive">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="font-semibold">{title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{text}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

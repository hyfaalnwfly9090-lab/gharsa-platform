import { cn } from '@/lib/utils'

export const COPYRIGHT_TEXT = 'جميع الحقوق محفوظة © 2026 — م. هيفاء النوفلي | رئيسة قسم التشجير والحدائق'

export function CopyrightLine({ className }: { className?: string }) {
  return <p className={cn('text-pretty text-center text-xs leading-relaxed', className)}>{COPYRIGHT_TEXT}</p>
}

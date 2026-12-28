'use client'

import { useState, type FormEvent } from 'react'
import { Building2, Landmark, Loader2, School, Send, Trees, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  BENEFICIARY_TYPES,
  WILAYAT,
  countsByPickupDate,
  fetchRequests,
  generateRequestId,
  insertRequest,
  normalizeDigits,
  type BeneficiaryType,
  type PlantCategory,
  type SeedlingItem,
  type StaffRef,
  type StoredRequest,
} from '@/lib/requests'
import { computePickup } from '@/lib/scheduling'
import { cn } from '@/lib/utils'
import { Field, SectionTitle, inputClass } from './form-field'
import { SeedlingItems } from './seedling-items'
import { ConfirmationCard } from './confirmation-card'

const ICONS: Record<BeneficiaryType, typeof User> = {
  individual: User,
  school: School,
  government: Landmark,
  private: Building2,
  afforestation: Trees,
}

type Errors = {
  beneficiaryType?: string
  name?: string
  phone?: string
  wilayat?: string
  items: Record<string, { category?: string; plantName?: string; quantity?: string }>
}

const newItem = (): SeedlingItem => ({ id: crypto.randomUUID(), category: '', plantName: '', quantity: '' })

type RequestFormProps = {
  /** When set, the request is recorded as a manual entry made by this staff member. */
  createdBy?: StaffRef
  onDone?: () => void
}

export function RequestForm({ createdBy, onDone }: RequestFormProps = {}) {
  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiaryType | ''>('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [wilayat, setWilayat] = useState('')
  const [items, setItems] = useState<SeedlingItem[]>(() => [
    { id: 'item-1', category: '', plantName: '', quantity: '' },
  ])
  const [errors, setErrors] = useState<Errors>({ items: {} })
  const [submitting, setSubmitting] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [result, setResult] = useState<StoredRequest | null>(null)

  const typeConfig = BENEFICIARY_TYPES.find((b) => b.value === beneficiaryType)

  function validate(): Errors | null {
    const next: Errors = { items: {} }
    if (!beneficiaryType) next.beneficiaryType = 'يرجى اختيار تصنيف المستفيد'
    if (name.trim().length < 3) next.name = 'يرجى إدخال اسم صحيح (3 أحرف على الأقل)'
    const digits = normalizeDigits(phone).replace(/[\s-]/g, '').replace(/^(\+968|00968)/, '')
    if (!/^[279]\d{7}$/.test(digits)) next.phone = 'أدخل رقم هاتف عُماني صحيح مكوّن من 8 أرقام'
    if (wilayat.trim().length < 2) next.wilayat = 'يرجى تحديد الولاية أو المنطقة'

    for (const item of items) {
      const e: Errors['items'][string] = {}
      if (!item.category) e.category = 'اختر الفئة'
      if (item.plantName.trim().length < 2) e.plantName = 'أدخل اسم النبات'
      const qty = Number(normalizeDigits(item.quantity).trim())
      if (!Number.isInteger(qty) || qty < 1) e.quantity = 'عدد صحيح أكبر من 0'
      else if (qty > 5000) e.quantity = 'الحد الأقصى 5000'
      if (Object.keys(e).length) next.items[item.id] = e
    }

    const hasErrors =
      Object.keys(next).some((k) => k !== 'items' && next[k as keyof Errors]) || Object.keys(next.items).length > 0
    return hasErrors ? next : null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const found = validate()
    if (found) {
      setErrors(found)
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus()
      })
      return
    }
    setErrors({ items: {} })
    setSaveError('')
    setSubmitting(true)

    try {
      const existing = await fetchRequests()
      const now = new Date()
      const schedule = computePickup(now, countsByPickupDate(existing))
      const record: StoredRequest = {
        id: generateRequestId(schedule.submittedDateKey, existing),
        createdAt: now.toISOString(),
        beneficiaryType: beneficiaryType as BeneficiaryType,
        name: name.trim(),
        phone: normalizeDigits(phone).replace(/[\s-]/g, ''),
        wilayat: wilayat.trim(),
        items: items.map((i) => ({
          category: i.category as PlantCategory,
          plantName: i.plantName.trim(),
          quantity: Number(normalizeDigits(i.quantity).trim()),
        })),
        schedule,
        source: createdBy ? 'manual' : 'online',
        status: 'pending',
        ...(createdBy ? { createdBy } : {}),
      }

      await insertRequest(record)
      setResult(record)
      if (!createdBy) {
        requestAnimationFrame(() => document.getElementById('request')?.scrollIntoView({ behavior: 'smooth' }))
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'تعذّر حفظ الطلب. تحقق من الاتصال وحاول مجدداً.')
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setBeneficiaryType('')
    setName('')
    setPhone('')
    setWilayat('')
    setItems([newItem()])
    setResult(null)
  }

  if (result) return <ConfirmationCard request={result} onNew={onDone ?? resetForm} newLabel={onDone ? 'إغلاق' : undefined} />

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm md:p-8">
      <fieldset className="flex flex-col gap-4">
        <legend className="contents">
          <SectionTitle step={1} title="تصنيف المستفيد" description="اختر الفئة التي تمثلها لتظهر الحقول المناسبة." />
        </legend>
        <div
          role="radiogroup"
          aria-label="تصنيف المستفيد"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5"
        >
          {BENEFICIARY_TYPES.map((type) => {
            const Icon = ICONS[type.value]
            const selected = beneficiaryType === type.value
            return (
              <label
                key={type.value}
                className={cn(
                  'relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-3 text-center text-sm font-semibold transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card hover:border-olive hover:bg-secondary',
                )}
              >
                <input
                  type="radio"
                  name="beneficiaryType"
                  value={type.value}
                  checked={selected}
                  onChange={() => setBeneficiaryType(type.value)}
                  className="sr-only"
                  data-invalid={Boolean(errors.beneficiaryType)}
                />
                <Icon className={cn('size-6', selected ? 'text-primary-foreground' : 'text-olive')} aria-hidden="true" />
                {type.label}
              </label>
            )
          })}
        </div>
        {errors.beneficiaryType && <p className="text-xs font-medium text-destructive">{errors.beneficiaryType}</p>}
      </fieldset>

      <hr />

      <fieldset className="flex flex-col gap-4">
        <legend className="contents">
          <SectionTitle step={2} title="بيانات المستفيد" />
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="name" label={typeConfig?.nameLabel ?? 'الاسم الكامل أو اسم الجهة'} required error={errors.name}>
            <input
              id="name"
              className={inputClass}
              value={name}
              maxLength={120}
              autoComplete={beneficiaryType === 'individual' ? 'name' : 'organization'}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field id="phone" label="رقم الهاتف" required error={errors.phone} hint="مثال: 9XXXXXXX">
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              className={cn(inputClass, 'text-right')}
              value={phone}
              maxLength={16}
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field id="wilayat" label="الولاية / المنطقة" required error={errors.wilayat} hint="اختر من القائمة أو اكتب المنطقة">
            <input
              id="wilayat"
              list="wilayat-list"
              className={inputClass}
              value={wilayat}
              maxLength={60}
              aria-invalid={Boolean(errors.wilayat)}
              aria-describedby={errors.wilayat ? 'wilayat-error' : 'wilayat-hint'}
              onChange={(e) => setWilayat(e.target.value)}
            />
            <datalist id="wilayat-list">
              {WILAYAT.map((w) => (
                <option key={w} value={w} />
              ))}
            </datalist>
          </Field>
        </div>
      </fieldset>

      <hr />

      <fieldset className="flex flex-col gap-4">
        <legend className="contents">
          <SectionTitle step={3} title="تفاصيل الشتلات" description="يمكنك إضافة أكثر من صنف في الطلب نفسه." />
        </legend>
        <SeedlingItems
          items={items}
          errors={errors.items}
          onChange={(id, patch) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))}
          onAdd={() => setItems((prev) => [...prev, newItem()])}
          onRemove={(id) => setItems((prev) => prev.filter((i) => i.id !== id))}
        />
      </fieldset>

      {saveError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {saveError}
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-xl bg-secondary p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          يُحدَّد موعد الاستلام تلقائياً عند الإرسال وفق توقيت مسقط وعدد الطلبات المجدولة.
        </p>
        <Button type="submit" disabled={submitting} className="h-12 shrink-0 px-6 text-base">
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          )}
          إرسال الطلب
        </Button>
      </div>
    </form>
  )
}

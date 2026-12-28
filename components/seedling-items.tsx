'use client'

import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PLANT_CATEGORIES, categoryLabel, normalizeDigits, type PlantCategory, type SeedlingItem } from '@/lib/requests'
import { cn } from '@/lib/utils'
import { Field, inputClass } from './form-field'

type Errors = Record<string, { category?: string; plantName?: string; quantity?: string }>

type Props = {
  items: SeedlingItem[]
  errors: Errors
  onChange: (id: string, patch: Partial<SeedlingItem>) => void
  onAdd: () => void
  onRemove: (id: string) => void
}

export function SeedlingItems({ items, errors, onChange, onAdd, onRemove }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {items.map((item, index) => {
        const error = errors[item.id] ?? {}
        return (
          <fieldset key={item.id} className="rounded-xl border bg-secondary/40 p-4">
            <legend className="px-1 text-sm font-semibold">الصنف {index + 1}</legend>
            <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_10rem_auto] md:items-start">
              <Field id={`${item.id}-category`} label="الفئة" required error={error.category}>
                <select
                  id={`${item.id}-category`}
                  className={inputClass}
                  value={item.category}
                  aria-invalid={Boolean(error.category)}
                  onChange={(e) => onChange(item.id, { category: e.target.value as PlantCategory })}
                >
                  <option value="">اختر الفئة</option>
                  {PLANT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${item.id}-plant`} label="اسم النبات" required error={error.plantName}>
                <input
                  id={`${item.id}-plant`}
                  list="plant-names"
                  className={inputClass}
                  value={item.plantName}
                  maxLength={80}
                  aria-invalid={Boolean(error.plantName)}
                  onChange={(e) => onChange(item.id, { plantName: e.target.value })}
                />
                <datalist id="plant-names">
                  {[...new Set(PLANT_CATEGORIES.flatMap((c) => c.plants))].map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </Field>
              <Field id={`${item.id}-qty`} label="العدد" required error={error.quantity}>
                <input
                  id={`${item.id}-qty`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={5000}
                  dir="ltr"
                  className={cn(inputClass, 'text-right')}
                  value={item.quantity}
                  aria-invalid={Boolean(error.quantity)}
                  onChange={(e) => onChange(item.id, { quantity: normalizeDigits(e.target.value) })}
                />
              </Field>
              <div className="flex items-end pb-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={items.length === 1}
                  onClick={() => onRemove(item.id)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`حذف الصنف ${index + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </fieldset>
        )
      })}
      <Button type="button" variant="outline" onClick={onAdd} className="w-fit">
        <Plus className="size-4" aria-hidden="true" />
        إضافة صنف آخر
      </Button>
    </div>
  )
}

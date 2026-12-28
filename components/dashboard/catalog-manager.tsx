'use client'

import { useState, type FormEvent } from 'react'
import { Plus, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/components/form-field'
import { catalogStore, defaultCatalog } from '@/lib/catalog'
import { PLANT_CATEGORIES, type PlantCategory } from '@/lib/requests'
import { cn } from '@/lib/utils'
import { PageTitle } from './admin-only'

export function CatalogManager() {
  const catalog = catalogStore.useValue()

  return (
    <>
      <PageTitle
        title="إدارة الأصناف"
        description="الأصناف هنا تظهر كقائمة مقترحة للمستفيدين في نموذج الطلب، ويبقى بإمكانهم الكتابة الحرة."
        action={
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm('استعادة قائمة الأصناف الافتراضية؟ ستُحذف التعديلات الحالية.')) catalogStore.set(defaultCatalog())
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            استعادة الافتراضي
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {PLANT_CATEGORIES.map((c) => (
          <CategoryCard key={c.value} category={c.value} label={c.label} plants={catalog[c.value] ?? []} />
        ))}
      </div>
    </>
  )
}

function CategoryCard({ category, label, plants }: { category: PlantCategory; label: string; plants: string[] }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const inputId = `add-${category}`

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = value.trim().replace(/\s+/g, ' ')
    if (name.length < 2 || name.length > 60) return setError('أدخل اسماً بين 2 و60 حرفاً')
    if (plants.some((p) => p === name)) return setError('هذا الصنف موجود مسبقاً')
    catalogStore.set((prev) => ({ ...prev, [category]: [...(prev[category] ?? []), name] }))
    setValue('')
    setError('')
  }

  function remove(name: string) {
    catalogStore.set((prev) => ({ ...prev, [category]: (prev[category] ?? []).filter((p) => p !== name) }))
  }

  return (
    <section aria-labelledby={`${category}-title`} className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 id={`${category}-title`} className="font-heading text-lg font-bold">
          {label}
        </h2>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{plants.length} صنف</span>
      </div>
      <ul className="flex flex-wrap gap-2">
        {plants.length === 0 && <li className="text-sm text-muted-foreground">لا توجد أصناف.</li>}
        {plants.map((p) => (
          <li key={p} className="inline-flex items-center gap-1 rounded-full border bg-secondary/60 py-1 pe-1 ps-3 text-sm">
            {p}
            <button
              type="button"
              onClick={() => remove(p)}
              className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              aria-label={`حذف ${p}`}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-auto flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-semibold">
          إضافة صنف إلى {label}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            className={cn(inputClass, 'h-10')}
            value={value}
            maxLength={60}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setValue(e.target.value)
              setError('')
            }}
          />
          <Button type="submit" className="h-10 shrink-0">
            <Plus className="size-4" aria-hidden="true" />
            إضافة
          </Button>
        </div>
        {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      </form>
    </section>
  )
}

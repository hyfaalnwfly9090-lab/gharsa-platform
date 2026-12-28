import { useEffect, useState } from 'react'
import { db } from './db'
import { PLANT_CATEGORIES, type PlantCategory } from './requests'

export type Catalog = Record<PlantCategory, string[]>

export function defaultCatalog(): Catalog {
  return Object.fromEntries(PLANT_CATEGORIES.map((c) => [c.value, [...c.plants]])) as Catalog
}

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog>(defaultCatalog)
  const [loaded, setLoaded] = useState(false)

  const load = async (): Promise<void> => {
    const { data, error } = await db.from('catalog_plants').select('category, name')
    if (error) throw new Error('تعذّر تحميل الأصناف.')
    const next = defaultCatalog()
    for (const row of data as { category: string; name: string }[]) {
      const key = row.category as PlantCategory
      if (next[key] && !next[key].includes(row.name)) next[key].push(row.name)
    }
    setCatalog(next)
    setLoaded(true)
  }

  useEffect(() => {
    load().catch(() => setLoaded(true))
  }, [])
  async function add(category: PlantCategory, name: string) {
    const { error } = await db.from('catalog_plants').insert({ category, name })
    if (error) throw new Error('تعذّر إضافة الصنف إلى قاعدة البيانات.')
    setCatalog((prev) => ({ ...prev, [category]: prev[category].includes(name) ? prev[category] : [...prev[category], name] }))
  }

  async function remove(category: PlantCategory, name: string) {
    const { error } = await db.from('catalog_plants').delete().eq('category', category).eq('name', name)
    if (error) throw new Error('تعذّر حذف الصنف من قاعدة البيانات.')
    setCatalog((prev) => ({ ...prev, [category]: prev[category].filter((p) => p !== name) }))
  }

  async function resetDefaults() {
    for (const c of PLANT_CATEGORIES) {
      for (const name of c.plants) {
        await db.from('catalog_plants').upsert({ category: c.value, name }, { onConflict: 'category,name' })
      }
    }
    await load()
  }

  return { catalog, loaded, add, remove, resetDefaults }
}

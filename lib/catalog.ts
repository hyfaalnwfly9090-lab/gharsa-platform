import { createLocalStore } from './local-store'
import { PLANT_CATEGORIES, type PlantCategory } from './requests'

export type Catalog = Record<PlantCategory, string[]>

export function defaultCatalog(): Catalog {
  return Object.fromEntries(PLANT_CATEGORIES.map((c) => [c.value, [...c.plants]])) as Catalog
}

export const catalogStore = createLocalStore<Catalog>('ghrsa:catalog:v1', defaultCatalog)

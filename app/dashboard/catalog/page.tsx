import { AdminOnly } from '@/components/dashboard/admin-only'
import { CatalogManager } from '@/components/dashboard/catalog-manager'

export default function CatalogPage() {
  return (
    <AdminOnly>
      <CatalogManager />
    </AdminOnly>
  )
}

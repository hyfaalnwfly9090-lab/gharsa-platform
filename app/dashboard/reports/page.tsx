import { AdminOnly } from '@/components/dashboard/admin-only'
import { DispenseReports } from '@/components/dashboard/dispense-reports'

export default function ReportsPage() {
  return (
    <AdminOnly>
      <DispenseReports />
    </AdminOnly>
  )
}

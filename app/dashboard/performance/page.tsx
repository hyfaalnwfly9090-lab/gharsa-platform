import { AdminOnly } from '@/components/dashboard/admin-only'
import { StaffPerformance } from '@/components/dashboard/staff-performance'

export default function PerformancePage() {
  return (
    <AdminOnly>
      <StaffPerformance />
    </AdminOnly>
  )
}

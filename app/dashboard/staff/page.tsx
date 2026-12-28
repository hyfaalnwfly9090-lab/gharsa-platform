import { AdminOnly } from '@/components/dashboard/admin-only'
import { StaffManager } from '@/components/dashboard/staff-manager'

export default function StaffPage() {
  return (
    <AdminOnly>
      <StaffManager />
    </AdminOnly>
  )
}

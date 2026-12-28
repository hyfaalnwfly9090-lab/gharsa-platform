'use client'

import { useCallback, useEffect, useState } from 'react'
import { fetchRequests, isOverdue, updateRequestStatus, type StoredRequest } from '@/lib/requests'

const DB_LOAD_ERROR = 'تعذّر الاتصال بقاعدة البيانات. تحقق من الشبكة وحاول مرة أخرى.'

/** Loads requests from the database, auto-refreshes, and flips overdue pending requests to "no_show". */
export function useRequests() {
  const [requests, setRequests] = useState<StoredRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const rows = await fetchRequests()
      setRequests(rows)
      setError('')
      const overdue = rows.filter((r) => isOverdue(r))
      for (const r of overdue) {
        await updateRequestStatus(r.id, 'no_show')
        setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'no_show' } : x)))
      }
    } catch {
      setError(DB_LOAD_ERROR)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 60_000)
    return () => window.clearInterval(timer)
  }, [load])

  return { requests, loading, error, reload: load }
}

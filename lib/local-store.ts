import { useSyncExternalStore } from 'react'

type Updater<T> = T | ((prev: T) => T)

/** A tiny reactive wrapper around Web Storage that keeps all components (and tabs) in sync. */
export function createLocalStore<T>(key: string, fallback: () => T, kind: 'local' | 'session' = 'local') {
  const serverValue = fallback()
  const listeners = new Set<() => void>()
  let cachedRaw: string | null | undefined
  let cachedValue: T = serverValue

  const storage = () => (kind === 'local' ? window.localStorage : window.sessionStorage)

  function get(): T {
    if (typeof window === 'undefined') return serverValue
    let raw: string | null = null
    try {
      raw = storage().getItem(key)
    } catch {
      raw = null
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw
      try {
        cachedValue = raw ? (JSON.parse(raw) as T) : fallback()
      } catch {
        cachedValue = fallback()
      }
    }
    return cachedValue
  }

  function set(next: Updater<T>) {
    const value = typeof next === 'function' ? (next as (prev: T) => T)(get()) : next
    storage().setItem(key, JSON.stringify(value))
    listeners.forEach((listener) => listener())
  }

  function clear() {
    storage().removeItem(key)
    listeners.forEach((listener) => listener())
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) listener()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, get, () => serverValue)
  }

  return { get, set, clear, subscribe, useValue }
}

const noopSubscribe = () => () => {}

export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

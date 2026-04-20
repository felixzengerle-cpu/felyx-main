import { useState, useEffect } from 'react'

export function useViewPreference<T extends string>(key: string, defaultValue: T): [T, (v: T) => void] {
  const [view, setView] = useState<T>(() => {
    if (typeof window === 'undefined') return defaultValue
    const stored = window.localStorage.getItem(key)
    return (stored as T) ?? defaultValue
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(key, view)
  }, [key, view])

  return [view, setView]
}

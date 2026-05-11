'use client'

import { useEffect, useRef, useState } from 'react'

// Simple localStorage-backed form state. Restores on mount, writes on every
// update, and exposes a `clear` function for use after a successful submit.
export function useFormStorage<T extends object>(
  key: string,
  initial: T
): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const [state, setStateRaw] = useState<T>(initial)
  const hydrated = useRef(false)

  useEffect(() => {
    if (hydrated.current) return
    hydrated.current = true
    if (typeof window === 'undefined') return
    try {
      const stored = window.localStorage.getItem(key)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed && typeof parsed === 'object') {
          setStateRaw(prev => ({ ...prev, ...parsed }))
        }
      }
    } catch {
      /* noop */
    }
  }, [key])

  const setState = (next: T | ((prev: T) => T)) => {
    setStateRaw(prev => {
      const value =
        typeof next === 'function' ? (next as (p: T) => T)(prev) : next
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        /* noop */
      }
      return value
    })
  }

  const clear = () => {
    setStateRaw(initial)
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* noop */
    }
  }

  return [state, setState, clear]
}

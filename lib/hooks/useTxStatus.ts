'use client'

import { useEffect, useRef, useState } from 'react'
import type { TxStage, TxStatus } from '@/lib/blockchain'

interface UseTxStatusResult {
  status: TxStatus | null
  error: string | null
  stopped: boolean
}

const TERMINAL_STAGES: TxStage[] = ['FINALIZED', 'FAILED']

export function useTxStatus(txHash: string | null, intervalMs = 3000): UseTxStatusResult {
  const [status, setStatus] = useState<TxStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stopped, setStopped] = useState(false)
  const stoppedRef = useRef(false)

  useEffect(() => {
    if (!txHash) return
    stoppedRef.current = false
    setStopped(false)

    let cancelled = false
    const fetchOnce = async () => {
      try {
        const res = await fetch(`/api/blockchain/tx/${txHash}`)
        if (!res.ok) {
          setError(`HTTP ${res.status}`)
          return
        }
        const json = await res.json()
        if (cancelled) return
        if (json.data) {
          setStatus(json.data)
          if (TERMINAL_STAGES.includes(json.data.stage)) {
            stoppedRef.current = true
            setStopped(true)
          }
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'POLL_FAILED')
      }
    }

    fetchOnce()
    const id = setInterval(() => {
      if (stoppedRef.current) {
        clearInterval(id)
        return
      }
      fetchOnce()
    }, intervalMs)

    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [txHash, intervalMs])

  return { status, error, stopped }
}

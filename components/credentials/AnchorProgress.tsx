'use client'

import { useTxStatus } from '@/lib/hooks/useTxStatus'
import type { TxStage } from '@/lib/blockchain'

interface AnchorProgressProps {
  txHash: string | null
  signed: boolean
  stored: boolean
  anchorError?: string | null
}

interface Stage {
  id: string
  label: string
  detail: string
  predicate: (status: ReturnType<typeof useTxStatus>['status'], stored: boolean) => 'done' | 'active' | 'pending' | 'error'
}

function ord(stage: TxStage | null): number {
  switch (stage) {
    case 'BROADCASTING':
      return 1
    case 'MEMPOOL':
      return 2
    case 'PROPOSER_SELECTED':
      return 3
    case 'INCLUDED':
      return 4
    case 'CONFIRMED':
      return 5
    case 'FINALIZED':
      return 6
    case 'FAILED':
      return -1
    default:
      return 0
  }
}

const STAGES: { id: string; label: string; detail: string; rank: number }[] = [
  { id: 'sign', label: 'SIGN PAYLOAD', detail: 'RSA-2048 SHA-256 signature, off-chain', rank: 0.5 },
  { id: 'store', label: 'STORE OFF-CHAIN', detail: 'Postgres credentials row inserted', rank: 0.7 },
  { id: 'broadcast', label: 'BROADCAST TO SEPOLIA', detail: 'Tx signed by deployer, sent to RPC', rank: 1 },
  { id: 'mempool', label: 'MEMPOOL', detail: 'Awaiting inclusion by a block proposer', rank: 2 },
  { id: 'proposer', label: 'PROPOSER / RELAY', detail: 'Validator selected, block being built', rank: 3 },
  { id: 'included', label: 'INCLUDED IN BLOCK', detail: 'Tx mined, awaiting first confirmation', rank: 4 },
  { id: 'confirmed', label: 'CONFIRMED', detail: 'At least one block on top', rank: 5 },
  { id: 'finalized', label: 'FINALIZED', detail: '12+ confirmations, irreversible', rank: 6 }
]

export function AnchorProgress({ txHash, signed, stored, anchorError }: AnchorProgressProps) {
  const { status } = useTxStatus(txHash)
  const txOrd = ord(status?.stage || null)
  const failed = status?.stage === 'FAILED' || !!anchorError

  function stateOf(rank: number): 'done' | 'active' | 'pending' | 'error' {
    if (rank === 0.5) return signed ? 'done' : 'active'
    if (rank === 0.7) return stored ? 'done' : signed ? 'active' : 'pending'
    if (failed && rank >= 1) return rank === 1 ? 'error' : 'pending'
    if (!txHash && rank >= 1) return rank === 1 ? 'active' : 'pending'
    if (txHash) {
      if (rank === 1) return txOrd >= 1 ? 'done' : 'active'
      if (rank === 2) {
        if (txOrd >= 4) return 'done'
        if (txOrd >= 1) return 'active'
        return 'pending'
      }
      if (rank === 3) {
        if (txOrd >= 4) return 'done'
        if (txOrd >= 2) return 'active'
        return 'pending'
      }
      if (rank === 4) {
        if (txOrd >= 5) return 'done'
        if (txOrd >= 4) return 'active'
        return 'pending'
      }
      if (rank === 5) {
        if (txOrd >= 6) return 'done'
        if (txOrd >= 5) return 'active'
        return 'pending'
      }
      if (rank === 6) return txOrd >= 6 ? 'done' : 'pending'
    }
    return 'pending'
  }

  const stateColor: Record<'done' | 'active' | 'pending' | 'error', string> = {
    done: 'text-watcher-low border-watcher-low',
    active: 'text-white border-white',
    pending: 'text-watcher-dim border-watcher-dim',
    error: 'text-watcher-critical border-watcher-critical'
  }

  const stateLabel: Record<'done' | 'active' | 'pending' | 'error', string> = {
    done: 'DONE',
    active: 'LIVE',
    pending: 'WAIT',
    error: 'FAIL'
  }

  return (
    <div className="border-2 border-watcher-border bg-watcher-surface">
      <div className="border-b-2 border-watcher-border px-4 py-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.15em] text-watcher-muted">
          ANCHOR PIPELINE
        </span>
        {status && (
          <span className="font-mono text-xs text-watcher-muted">
            BLOCK {status.blockNumber || '—'} / CONF {status.confirmations}
          </span>
        )}
      </div>
      <div className="divide-y divide-watcher-border">
        {STAGES.map((s, idx) => {
          const state = stateOf(s.rank)
          return (
            <div key={s.id} className="px-4 py-3 flex items-center gap-4">
              <span className="font-mono text-xs text-watcher-dim w-6">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span
                className={`font-mono text-xs border px-2 py-0.5 ${stateColor[state]}`}
              >
                {stateLabel[state]}
              </span>
              <div className="flex-1 min-w-0">
                <div
                  className={`font-mono text-sm uppercase tracking-[0.05em] ${
                    state === 'pending' ? 'text-watcher-dim' : 'text-white'
                  }`}
                >
                  {s.label}
                </div>
                <div className="font-mono text-xs text-watcher-muted truncate">
                  {s.detail}
                </div>
              </div>
              {state === 'active' && (
                <span className="font-mono text-xs text-watcher-muted">
                  <span className="cursor-blink" />
                </span>
              )}
            </div>
          )
        })}
      </div>
      {anchorError && (
        <div className="border-t-2 border-watcher-critical bg-black px-4 py-3 font-mono text-xs text-watcher-critical">
          ANCHOR ERROR / {anchorError}
        </div>
      )}
      {status?.blockExplorerUrl && (
        <div className="border-t-2 border-watcher-border bg-watcher-raised px-4 py-2 font-mono text-xs">
          <a
            href={status.blockExplorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-watcher-low hover:underline break-all"
          >
            VIEW ON ETHERSCAN / {txHash}
          </a>
        </div>
      )}
    </div>
  )
}

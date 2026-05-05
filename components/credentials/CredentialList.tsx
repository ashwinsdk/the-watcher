import type { ReviewerCredential } from '@/types'
import { CredentialCard } from '@/components/credentials/CredentialCard'

interface CredentialListProps {
  credentials: ReviewerCredential[]
}

export function CredentialList({ credentials }: CredentialListProps) {
  if (credentials.length === 0) {
    return (
      <div className="border-2 border-watcher-border p-8 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
        NO CREDENTIALS ON FILE
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {credentials.map(c => (
        <CredentialCard key={c.id} credential={c} />
      ))}
    </div>
  )
}

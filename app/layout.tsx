import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/ui/Logo'
import { HeaderNav } from '@/components/ui/HeaderNav'
import { readSessionKey, readSessionUser } from '@/lib/session'
import './globals.css'

export const metadata: Metadata = {
  title: 'THE WATCHER',
  description:
    'Academic peer review integrity verification system. Observe. Analyze. Flag.'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const loggedIn = !!readSessionKey()
  const displayName = readSessionUser()

  return (
    <html lang="en">
      <body className="bg-black text-white min-h-screen flex flex-col">
        <header className="border-b-2 border-watcher-border bg-black sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3">
              <Logo size={36} />
              <span className="font-mono text-xs text-watcher-muted hidden md:inline">
                / PEER REVIEW INTEGRITY
              </span>
            </Link>
            <HeaderNav loggedIn={loggedIn} displayName={displayName} />
          </div>
          <div className="border-t border-watcher-border bg-watcher-surface px-6 py-1.5">
            <div className="max-w-7xl mx-auto flex items-center justify-between font-mono text-xs text-watcher-muted">
              <span className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-watcher-low" />
                {loggedIn ? 'PUBLISHER SESSION' : 'SYSTEM ONLINE'}
              </span>
              <span>OBSERVE / ANALYZE / FLAG</span>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-10">{children}</main>

        <footer className="border-t-2 border-watcher-border bg-watcher-surface mt-12">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 font-mono text-xs text-watcher-muted">
            <span>THE WATCHER / TAYLOR &amp; FRANCIS / EXPERIMENTAL</span>
            <span>SEPOLIA TESTNET / MVP BUILD</span>
          </div>
        </footer>
      </body>
    </html>
  )
}

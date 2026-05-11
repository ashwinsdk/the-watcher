'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

interface NavItem {
  href: string
  label: string
}

// Always visible
const PUBLIC_NAV: NavItem[] = [
  { href: '/', label: 'HOME' },
  { href: '/methodology', label: 'METHOD' },
  { href: '/profiles', label: 'PROFILES' }
]

// Visible only when an editor session is active
const EDITOR_NAV: NavItem[] = [
  { href: '/verify', label: 'VERIFY' },
  { href: '/dashboard', label: 'DASHBOARD' },
  { href: '/credentials', label: 'ISSUE' },
  { href: '/credentials/history', label: 'HISTORY' }
]

interface HeaderNavProps {
  loggedIn: boolean
  displayName: string | null
}

export function HeaderNav({ loggedIn, displayName }: HeaderNavProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [loggingOut, setLoggingOut] = useState(false)

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(href + '/')
  }

  function linkClass(active: boolean): string {
    return active
      ? 'px-3 py-2 font-mono text-xs uppercase tracking-[0.15em] text-white border border-white'
      : 'px-3 py-2 font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-white border border-transparent hover:border-watcher-border transition-colors'
  }

  async function logout() {
    setLoggingOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
      router.push('/')
      router.refresh()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <nav className="flex gap-1 items-center flex-wrap">
      {PUBLIC_NAV.map(item => (
        <Link key={item.href} href={item.href} className={linkClass(isActive(item.href))}>
          {item.label}
        </Link>
      ))}
      {loggedIn &&
        EDITOR_NAV.map(item => (
          <Link key={item.href} href={item.href} className={linkClass(isActive(item.href))}>
            {item.label}
          </Link>
        ))}

      {loggedIn ? (
        <div className="flex items-center gap-2 ml-2 pl-2 border-l border-watcher-border">
          <span
            className="font-mono text-xs uppercase tracking-[0.15em] text-watcher-low"
            title={`Logged in as ${displayName || 'editor'}`}
          >
            {displayName ? displayName.slice(0, 18) : 'EDITOR'}
          </span>
          <button
            onClick={logout}
            disabled={loggingOut}
            className="px-3 py-2 font-mono text-xs uppercase tracking-[0.15em] text-watcher-muted hover:text-watcher-critical border border-transparent hover:border-watcher-critical transition-colors disabled:opacity-50"
          >
            {loggingOut ? 'OUT…' : 'LOG OUT'}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 ml-2 pl-2 border-l border-watcher-border">
          <Link
            href="/login"
            className={
              isActive('/login')
                ? 'px-3 py-2 font-mono text-xs uppercase tracking-[0.15em] text-black bg-white border border-white'
                : 'px-3 py-2 font-mono text-xs uppercase tracking-[0.15em] text-white border border-white hover:bg-white hover:text-black transition-colors'
            }
          >
            EDITOR LOGIN
          </Link>
        </div>
      )}
    </nav>
  )
}

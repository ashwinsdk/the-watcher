import { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'ghost' | 'danger'
  fullWidth?: boolean
}

export function Button({
  children,
  variant = 'primary',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center px-6 py-3 border-2 font-bold text-sm tracking-[0.1em] uppercase transition-colors duration-100 disabled:cursor-not-allowed'

  const variants: Record<string, string> = {
    primary:
      'border-white bg-black text-white hover:bg-white hover:text-black disabled:border-watcher-border disabled:text-watcher-border disabled:hover:bg-black disabled:hover:text-watcher-border',
    ghost:
      'border-watcher-border bg-black text-watcher-muted hover:border-white hover:text-white',
    danger:
      'border-watcher-critical bg-black text-watcher-critical hover:bg-watcher-critical hover:text-black'
  }

  return (
    <button
      className={`${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}

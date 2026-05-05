import { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  bordered?: boolean
  raised?: boolean
}

export function Card({
  children,
  bordered = true,
  raised = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`${bordered ? 'border-2 border-watcher-border' : ''} ${
        raised ? 'bg-watcher-raised' : 'bg-watcher-surface'
      } p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

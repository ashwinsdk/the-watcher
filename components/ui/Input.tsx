import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block mb-2 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`block w-full px-4 py-3 bg-black border-2 ${
            error ? 'border-watcher-critical' : 'border-watcher-border'
          } text-white font-mono text-sm placeholder:text-watcher-dim focus:border-white focus:outline-none transition-colors ${className}`}
          {...props}
        />
        {error && (
          <p className="mt-1 text-xs font-mono text-watcher-critical uppercase">{error}</p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

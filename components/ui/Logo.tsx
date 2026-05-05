import Image from 'next/image'

interface LogoProps {
  size?: number
  showWordmark?: boolean
  invert?: boolean
}

export function Logo({ size = 32, showWordmark = true, invert = true }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <span
        className={`relative inline-block ${invert ? 'invert' : ''}`}
        style={{ width: size, height: size }}
      >
        <Image
          src="/the-watcher.png"
          alt="The Watcher"
          width={size}
          height={size}
          priority
        />
      </span>
      {showWordmark && (
        <span className="font-bold text-lg tracking-[0.2em] uppercase">
          THE WATCHER
        </span>
      )}
    </span>
  )
}

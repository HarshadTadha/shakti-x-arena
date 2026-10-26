import clsx from 'clsx'
import { brand } from '../../config/media'

/** The phoenix-crystal emblem from the SHAKTI X ARENA logo. */
export function LogoMark({ size = 40, className = '', glow = false }: { size?: number; className?: string; glow?: boolean }) {
  return (
    <img
      src={size > 120 ? brand.emblem : brand.emblemSmall}
      alt=""
      width={size}
      height={Math.round(size * 1.03)}
      decoding="async"
      className={clsx('select-none object-contain', glow && 'animate-glow', className)}
      style={{ width: size, height: Math.round(size * 1.03) }}
      draggable={false}
    />
  )
}

/** Emblem + wordmark lockup used in the navbar, footer and admin. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="group flex items-center gap-2 select-none">
      <LogoMark size={compact ? 38 : 46} className="transition-transform duration-500 group-hover:rotate-[-6deg] group-hover:scale-110" />
      <img
        src={brand.wordmark}
        alt="SHAKTI X ARENA"
        width={compact ? 104 : 124}
        height={compact ? 34 : 40}
        decoding="async"
        draggable={false}
        className="h-auto object-contain"
        style={{ width: compact ? 104 : 124 }}
      />
    </span>
  )
}

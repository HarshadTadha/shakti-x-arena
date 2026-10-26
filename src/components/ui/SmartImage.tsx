import { useState, type ImgHTMLAttributes } from 'react'
import clsx from 'clsx'

/**
 * Lazy, async-decoded image with the brand colour grade.
 * If a URL ever breaks, it falls back to a branded gradient instead of a broken icon.
 */
export function SmartImage({
  className,
  wrapperClassName,
  graded = true,
  priority = false,
  alt,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { wrapperClassName?: string; graded?: boolean; priority?: boolean }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Don't add `relative` when the caller positions the wrapper itself — otherwise `relative`
  // can override `absolute` and the image collapses to its natural height.
  const positioned = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(wrapperClassName ?? '')
  return (
    <div className={clsx(!positioned && 'relative', 'overflow-hidden bg-void-3', graded && 'grade-overlay', wrapperClassName)}>
      {!failed ? (
        <img
          {...rest}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={clsx(
            'h-full w-full object-cover transition-[opacity,transform] duration-700',
            graded && 'graded',
            loaded ? 'opacity-100' : 'opacity-0',
            className,
          )}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 grid-bg"
          style={{ background: 'radial-gradient(circle at 30% 20%, rgba(0,240,255,.25), transparent 50%), radial-gradient(circle at 80% 80%, rgba(168,85,247,.25), transparent 50%), #0c0c16' }}
        />
      )}
      {!loaded && !failed && <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.04] to-transparent" />}
    </div>
  )
}

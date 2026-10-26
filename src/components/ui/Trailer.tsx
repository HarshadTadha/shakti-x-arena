import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, X } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { getLenis } from '../../lib/scroll'

/** Official YouTube embed (privacy-enhanced domain). */
export function YouTubeEmbed({ id, autoplay = true, mute = false, controls = true, className, title }: { id: string; autoplay?: boolean; mute?: boolean; controls?: boolean; className?: string; title: string }) {
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: mute ? '1' : '0',
    controls: controls ? '1' : '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
  })
  return (
    <iframe
      className={className}
      src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}

export function TrailerModal({ open, onClose, title, youtube, mp4 }: { open: boolean; onClose: () => void; title: string; youtube?: string; mp4?: string }) {
  useEffect(() => {
    if (!open) return
    getLenis()?.stop()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => {
      window.removeEventListener('keydown', k)
      getLenis()?.start()
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open && (youtube || mp4) && (
        <motion.div className="fixed inset-0 z-[95] grid place-items-center bg-void/90 p-4 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal="true" aria-label={`${title} trailer`}>
          <motion.div
            initial={{ scale: 0.9, rotateX: 12, opacity: 0 }}
            animate={{ scale: 1, rotateX: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformPerspective: 1200 }}
            className="w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-display text-sm font-black uppercase tracking-wider text-white">{title} — official trailer</p>
              <div className="flex items-center gap-2">
                {youtube && (
                  <a href={`https://www.youtube.com/watch?v=${youtube}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-mute hover:text-white">
                    <ExternalLink size={13} /> YouTube
                  </a>
                )}
                <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white hover:border-cyan" aria-label="Close trailer">
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="aspect-video overflow-hidden rounded-2xl border border-cyan/30 bg-black shadow-[0_0_80px_rgba(0,229,255,.2)]">
              {youtube ? (
                <YouTubeEmbed id={youtube} title={`${title} trailer`} className="h-full w-full" />
              ) : (
                <video src={mp4} autoPlay controls playsInline className="h-full w-full" />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

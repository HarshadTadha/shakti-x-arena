import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { media } from '../../config/media'
import { Reveal, SectionHeading } from '../ui/Motion'
import { SmartImage } from '../ui/SmartImage'
import { getLenis } from '../../lib/scroll'
import { InstagramIcon } from '../ui/Icons'
import { useSiteData } from '../../lib/SiteData'

type Item = (typeof media.gallery)[number]

export function Lightbox({ items, index, onClose, onStep }: { items: readonly Item[]; index: number | null; onClose: () => void; onStep: (d: number) => void }) {
  useEffect(() => {
    if (index === null) return
    getLenis()?.stop()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      getLenis()?.start()
    }
  }, [index, onClose, onStep])

  return (
    <AnimatePresence>
      {index !== null && items[index] && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-void/95 p-4 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
        >
          <motion.figure
            key={index}
            initial={{ opacity: 0, scale: 0.92, rotateY: 15 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformPerspective: 1200 }}
            className="relative max-h-[85vh] max-w-5xl"
            onClick={(e) => e.stopPropagation()}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -80) onStep(1)
              if (info.offset.x > 80) onStep(-1)
            }}
          >
            <img src={items[index].src.replace(/w=\d+/, 'w=1600')} alt={items[index].alt} className="graded max-h-[78vh] w-auto rounded-2xl border border-white/10 object-contain" />
            <figcaption className="mt-4 text-center text-sm text-mute">
              {items[index].alt} · {index + 1}/{items.length}
            </figcaption>
          </motion.figure>
          <button onClick={onClose} className="absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/5 text-white" aria-label="Close">
            <X />
          </button>
          {[-1, 1].map((d) => (
            <button
              key={d}
              onClick={(e) => {
                e.stopPropagation()
                onStep(d)
              }}
              className={clsx('absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-white/5 text-white md:grid', d < 0 ? 'left-3' : 'right-3')}
              aria-label={d < 0 ? 'Previous photo' : 'Next photo'}
            >
              {d < 0 ? <ChevronLeft /> : <ChevronRight />}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Masonry gallery. `limit` for the home teaser, `filters` for the full gallery page. */
export function Gallery({ limit, filters = false, heading = true }: { limit?: number; filters?: boolean; heading?: boolean }) {
  const { socials } = useSiteData()
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState<number | null>(null)
  const cats = useMemo(() => ['All', ...Array.from(new Set(media.gallery.map((g) => g.cat)))], [])
  const items = useMemo(() => {
    const list = media.gallery.filter((g) => cat === 'All' || g.cat === cat)
    return limit ? list.slice(0, limit) : list
  }, [cat, limit])

  const close = useCallback(() => setOpen(null), [])
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length])

  return (
    <section id="gallery" className="cv-auto relative mx-auto max-w-7xl px-5 py-20 md:px-6 md:py-28">
      {heading && (
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Inside the arena"
            title={
              <>
                Lights. Rigs. <span className="text-gradient">Action.</span>
              </>
            }
          />
          <Reveal className="mb-12 flex gap-3 md:mb-16">
            {limit && (
              <Link to="/gallery" className="btn-ghost">
                Full gallery <ArrowRight size={16} />
              </Link>
            )}
            <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <InstagramIcon size={16} /> @shaktixarena
            </a>
          </Reveal>
        </div>
      )}

      {filters && (
        <LayoutGroup>
          <div className="mb-10 flex flex-wrap gap-2">
            {cats.map((c) => (
              <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={clsx('relative rounded-full px-5 py-2.5 text-sm font-semibold transition', cat === c ? 'text-void' : 'text-ink/70 hover:text-white')}>
                {cat === c && <motion.span layoutId="gal-tab" className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan to-blue" />}
                {cat !== c && <span className="absolute inset-0 rounded-full border border-white/10" />}
                <span className="relative">{c}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
      )}

      <motion.div layout className="columns-2 gap-3 md:columns-3 md:gap-5 [&>*]:mb-3 md:[&>*]:mb-5">
        <AnimatePresence mode="popLayout">
          {items.map((it, i) => (
            <motion.div
              layout
              key={it.src}
              initial={{ opacity: 0, scale: 0.9, rotateX: 20 }}
              whileInView={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.7, delay: (i % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformPerspective: 1000 }}
              className="break-inside-avoid"
            >
              <button onClick={() => setOpen(i)} className="group shine relative block w-full overflow-hidden rounded-2xl border border-white/10 text-left" aria-label={`Open photo: ${it.alt}`}>
                <SmartImage src={it.src} alt={it.alt} wrapperClassName={'tall' in it && it.tall ? 'aspect-[3/4]' : 'aspect-[4/3]'} className="transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-void/90 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                <span className="absolute left-3 top-3 rounded-full bg-void/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan backdrop-blur">{it.cat}</span>
                <span className="absolute bottom-3 left-3 right-12 translate-y-2 text-xs text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">{it.alt}</span>
                <span className="absolute right-3 top-3 grid h-9 w-9 scale-75 place-items-center rounded-full bg-void/70 text-cyan opacity-0 backdrop-blur transition group-hover:scale-100 group-hover:opacity-100">
                  <Expand size={16} />
                </span>
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      <Lightbox items={items} index={open} onClose={close} onStep={step} />
    </section>
  )
}

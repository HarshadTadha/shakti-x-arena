import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import clsx from 'clsx'
import { CARD_IMAGE, formatBytes, removeMedia, uploadImage, type ImageBudget } from '../../lib/media'

/**
 * Uploads to Supabase Storage (bucket "media") and returns the public URL.
 * Images are resized + compressed in the browser to `budget.maxKB` first, so the free 1 GB plan lasts.
 * Files uploaded here and then replaced/removed before saving are deleted straight away.
 */
export function ImageUpload({
  value,
  onChange,
  folder,
  budget = CARD_IMAGE,
  emptyLabel = 'Default photo',
  removeLabel = 'Use default',
  previewClassName = 'h-24 w-36',
  fit = 'cover',
}: {
  value: string | null
  onChange: (url: string | null) => void
  folder: string
  budget?: ImageBudget
  emptyLabel?: string
  removeLabel?: string
  previewClassName?: string
  fit?: 'cover' | 'contain'
}) {
  const input = useRef<HTMLInputElement>(null)
  const uploadedHere = useRef(new Set<string>())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [size, setSize] = useState<number | null>(null)

  /** Drop a file this component uploaded that is no longer used (never touches the saved original). */
  const discard = (url: string | null) => {
    if (url && uploadedHere.current.has(url)) {
      uploadedHere.current.delete(url)
      void removeMedia([url])
    }
  }

  const upload = async (picked: File) => {
    setError(null)
    setBusy(true)
    try {
      const { url, bytes } = await uploadImage(picked, folder, budget)
      uploadedHere.current.add(url)
      discard(value)
      setSize(bytes)
      onChange(url)
    } catch (e) {
      setError((e as Error).message || 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className={clsx('relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]', previewClassName)}>
          {value ? <img src={value} alt="" className={clsx('h-full w-full', fit === 'cover' ? 'object-cover' : 'object-contain')} /> : <div className="grid h-full place-items-center px-2 text-center text-[11px] text-mute">{emptyLabel}</div>}
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-void/70">
              <Loader2 className="animate-spin text-cyan" size={20} />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:border-cyan/60 disabled:opacity-50">
            <ImagePlus size={14} /> {busy ? 'Compressing…' : value ? 'Replace image' : 'Upload image'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                discard(value)
                setSize(null)
                onChange(null)
              }}
              className="inline-flex items-center gap-2 text-xs text-mute hover:text-magenta"
            >
              <Trash2 size={13} /> {removeLabel}
            </button>
          )}
          <span className="text-[11px] text-mute">
            {size !== null ? `Uploaded · ${formatBytes(size)}` : `Auto-compressed to ≤ ${budget.maxKB} KB`}
          </span>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/webp,image/avif,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void upload(f)
          e.target.value = ''
        }}
      />
      {error && <p className="mt-2 text-xs text-magenta">{error}</p>}
    </div>
  )
}

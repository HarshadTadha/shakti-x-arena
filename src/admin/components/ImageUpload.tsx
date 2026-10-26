import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { MEDIA_BUCKET, supabase } from '../../lib/supabase'

const MAX_MB = 5
const MAX_SIDE = 1920

/**
 * Scales big photos down to MAX_SIDE px and re-encodes them as WebP. A full-size camera photo
 * (8000px) would otherwise be drawn into every small card on the site and make it lag.
 */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 600 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85))
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file
  }
}

/** Uploads to Supabase Storage (bucket "media") and returns the public URL. */
export function ImageUpload({ value, onChange, folder }: { value: string | null; onChange: (url: string | null) => void; folder: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async (picked: File) => {
    setError(null)
    if (!picked.type.startsWith('image/')) return setError('Please choose an image file.')
    setBusy(true)
    const file = await shrink(picked)
    if (file.size > MAX_MB * 1024 * 1024) {
      setBusy(false)
      return setError(`Image must be under ${MAX_MB} MB. Tip: export as WebP.`)
    }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `${folder}/${crypto.randomUUID()}.${ext}`
    const { error: err } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type })
    setBusy(false)
    if (err) return setError(err.message)
    onChange(supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl)
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[11px] text-mute">Default photo</div>}
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-void/70">
              <Loader2 className="animate-spin text-cyan" size={20} />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => input.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:border-cyan/60">
            <ImagePlus size={14} /> {value ? 'Replace image' : 'Upload image'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-2 text-xs text-mute hover:text-magenta">
              <Trash2 size={13} /> Use default
            </button>
          )}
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

import { MEDIA_BUCKET, supabase } from './supabase'

/**
 * Supabase free plan: 1 GB file storage. Every upload is compressed in the browser to a small
 * size budget before it is sent, and the bucket itself rejects anything over 1 MB (see migration.sql).
 */
export const STORAGE_QUOTA_BYTES = 1024 * 1024 * 1024
export const BUCKET_FILE_LIMIT_BYTES = 1024 * 1024

export interface ImageBudget {
  /** Longest side in pixels after resizing. */
  maxSide: number
  /** Target file size in KB — quality and size are stepped down until the image fits. */
  maxKB: number
}

/** Zone photos & game covers. */
export const CARD_IMAGE: ImageBudget = { maxSide: 1600, maxKB: 350 }
/** Popup posters / banners (a 1080×1350 poster lands around 150–280 KB). */
export const POSTER_IMAGE: ImageBudget = { maxSide: 1400, maxKB: 300 }

const MIN_SIDE = 480

function toBlob(canvas: HTMLCanvasElement, type: string, q: number) {
  return new Promise<Blob | null>((r) => canvas.toBlob(r, type, q))
}

/**
 * Resize + re-encode until the file is under `maxKB`. Prefers WebP; falls back to JPEG on
 * browsers that can't encode WebP. Throws if the image can't be made small enough.
 */
export async function compressImage(file: File, { maxSide, maxKB }: ImageBudget): Promise<File> {
  const limit = maxKB * 1024
  const bmp = await createImageBitmap(file)
  try {
    const longest = Math.max(bmp.width, bmp.height)
    // Already small enough and not oversized → upload untouched
    if (file.size <= limit && longest <= maxSide) return file

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    let side = Math.min(maxSide, longest)
    let type = 'image/webp'
    let smallest: Blob | null = null

    while (side >= MIN_SIDE) {
      const scale = side / longest
      canvas.width = Math.round(bmp.width * scale)
      canvas.height = Math.round(bmp.height * scale)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
      for (const q of [0.86, 0.78, 0.7, 0.62, 0.55]) {
        const blob = await toBlob(canvas, type, q)
        if (!blob) continue
        if (type === 'image/webp' && blob.type !== 'image/webp') {
          type = 'image/jpeg' // Safari < 17 can't encode WebP
          break
        }
        if (!smallest || blob.size < smallest.size) smallest = blob
        if (blob.size <= limit) return asFile(blob, file.name)
      }
      if (type === 'image/jpeg' && !smallest) continue // retry this size as JPEG
      side = Math.round(side * 0.8)
    }
    if (smallest && smallest.size <= limit) return asFile(smallest, file.name)
    throw new Error(`Couldn't shrink this image under ${maxKB} KB. Try a simpler image or crop it.`)
  } finally {
    bmp.close()
  }
}

function asFile(blob: Blob, name: string) {
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'
  return new File([blob], name.replace(/\.[^.]+$/, '') + '.' + ext, { type: blob.type })
}

/** Compress + upload to the public "media" bucket. Returns the public URL. */
export async function uploadImage(picked: File, folder: string, budget: ImageBudget): Promise<{ url: string; bytes: number }> {
  if (!picked.type.startsWith('image/')) throw new Error('Please choose an image file.')
  const file = await compressImage(picked, budget)
  if (file.size > BUCKET_FILE_LIMIT_BYTES) throw new Error('Image is still over 1 MB after compression. Please use a smaller image.')
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type })
  if (error) throw error
  return { url: supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl, bytes: file.size }
}

/** Storage path inside our bucket for a public URL, or null if the URL isn't one of our uploads. */
export function mediaPathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`
  const i = url.indexOf(marker)
  if (i < 0) return null
  return decodeURIComponent(url.slice(i + marker.length).split('?')[0]) || null
}

/** Delete uploaded files by their public URLs. Non-bucket URLs are ignored. Returns the error, if any. */
export async function removeMedia(urls: (string | null | undefined)[]) {
  const paths = [...new Set(urls.map(mediaPathFromUrl).filter((p): p is string => !!p))]
  if (!paths.length) return null
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths)
  return error
}

/** After a successful save: the image that was replaced is no longer used anywhere → delete it. */
export function dropReplacedImage(original: string | null | undefined, saved: string | null | undefined) {
  if (original && original !== saved) void removeMedia([original])
}

/** After cancelling an edit: an image uploaded during the edit was never saved → delete it. */
export function dropUnsavedImage(original: string | null | undefined, draft: string | null | undefined) {
  if (draft && draft !== original) void removeMedia([draft])
}

/** Total bytes used by uploads, per folder. */
export async function storageUsage(folders = ['zones', 'games', 'promos']): Promise<{ total: number; files: number; byFolder: Record<string, number> }> {
  const byFolder: Record<string, number> = {}
  let total = 0
  let files = 0
  await Promise.all(
    folders.map(async (f) => {
      let offset = 0
      byFolder[f] = 0
      for (;;) {
        const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(f, { limit: 1000, offset })
        if (error || !data) break
        for (const o of data) {
          const size = Number((o.metadata as { size?: number } | null)?.size ?? 0)
          byFolder[f] += size
          total += size
          if (o.id) files++
        }
        if (data.length < 1000) break
        offset += 1000
      }
    }),
  )
  return { total, files, byFolder }
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}

import { supabase, DEMO } from './supabase'

const MAX_BYTES = 10 * 1024 * 1024
const LIMIT_CHARS = 850_000 // backend rejects data URLs larger than ~900k chars

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a readable image.')) }
    img.src = url
  })
}

function toBlob(canvas, type, q) {
  return new Promise((res) => canvas.toBlob(res, type, q))
}

const toDataURL = (blob) => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob)
})

/** Resize in the browser so uploads stay small and fast. */
async function shrink(file, max) {
  const img = await loadImage(file)
  const scale = Math.min(1, max / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const keepAlpha = file.type === 'image/png'
  if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h) }
  ctx.drawImage(img, 0, 0, w, h)
  return keepAlpha ? { blob: await toBlob(canvas, 'image/png'), ext: 'png' } : { blob: await toBlob(canvas, 'image/jpeg', 0.82), ext: 'jpg' }
}

/** Returns a URL (Supabase Storage) or, when storage is unavailable, a compact data URL. */
export async function uploadImage(file, { userId, folder = 'img', max = 900 } = {}) {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw new Error('Please choose a PNG, JPG or WebP image.')
  if (file.size > MAX_BYTES) throw new Error('That image is over 10 MB. Please choose a smaller one.')

  let size = max, out
  for (let i = 0; i < 4; i++) {
    out = await shrink(file, size)
    if (out.blob.size * 1.37 < LIMIT_CHARS) break
    size = Math.round(size * 0.75)
  }

  if (!DEMO && supabase && userId) {
    try {
      const path = `${userId}/${folder}-${Date.now()}.${out.ext}`
      const { error } = await supabase.storage.from('portfolio-images').upload(path, out.blob, { contentType: out.blob.type, upsert: true })
      if (!error) return supabase.storage.from('portfolio-images').getPublicUrl(path).data.publicUrl
      console.warn('Storage upload failed, using inline image instead:', error.message)
    } catch (e) { console.warn('Storage upload failed, using inline image instead:', e) }
  }
  const data = await toDataURL(out.blob)
  if (data.length > LIMIT_CHARS + 50_000) throw new Error('That image is too large even after shrinking. Try a smaller one.')
  return data
}

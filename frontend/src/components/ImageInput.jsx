import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { uploadImage } from '../lib/images'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from './Toast.jsx'

export default function ImageInput({ label, value, onChange, folder, max = 900, round = false, hint }) {
  const ref = useRef(null)
  const { user } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try { onChange(await uploadImage(file, { userId: user?.id, folder, max })) }
    catch (err) { toast(err.message, 'error') }
    finally { setBusy(false) }
  }

  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => ref.current?.click()} disabled={busy}
          className={`relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden border-2 border-dashed border-ink/20 bg-white text-ink/50 transition hover:border-brand hover:text-brand ${round ? 'rounded-full' : 'rounded-2xl'}`}
          aria-label={value ? `Change ${label}` : `Upload ${label}`}>
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
        </button>
        <div className="text-xs text-ink/60">
          <p>{value ? 'Tap the picture to replace it.' : 'Upload from your phone or computer.'}</p>
          {hint && <p className="mt-0.5">{hint}</p>}
          {value && !busy && <button type="button" onClick={() => onChange('')} className="mt-1.5 inline-flex items-center gap-1 font-semibold text-red-600"><X className="h-3 w-3" />Remove</button>}
        </div>
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} />
    </div>
  )
}

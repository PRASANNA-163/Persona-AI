import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Loader2, Monitor, Smartphone } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth.jsx'

/** Live preview of the portfolio, rendered by the backend with the chosen template + colours. */
export default function Preview({ data, template, theme }) {
  const { getToken } = useAuth()
  const [html, setHtml] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(true)
  const [mobile, setMobile] = useState(false)
  const ctl = useRef(null)
  const box = useRef(null)
  const [boxW, setBoxW] = useState(700)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth))
    ro.observe(el); setBoxW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const H = 560
  const scale = mobile ? 1 : Math.min(1, boxW / 1280)
  const frameW = mobile ? 390 : 1280

  useEffect(() => {
    const t = setTimeout(async () => {
      ctl.current?.abort()
      const c = new AbortController(); ctl.current = c
      setBusy(true); setErr('')
      try {
        const text = await api('/portfolio/preview', { method: 'POST', token: await getToken(), body: { data, template, theme }, as: 'text', signal: c.signal })
        setHtml(text)
      } catch (e) { if (e.name !== 'AbortError') setErr(e.message) }
      finally { if (!c.signal.aborted) setBusy(false) }
    }, 450)
    return () => clearTimeout(t)
  }, [data, template, theme, getToken])

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold">Live preview {busy && <Loader2 className="h-4 w-4 animate-spin text-brand" />}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => setMobile(false)} aria-pressed={!mobile} aria-label="Desktop preview" className={`rounded-lg p-2 ${!mobile ? 'bg-brand-soft text-brand' : 'text-ink/50'}`}><Monitor className="h-4 w-4" /></button>
          <button type="button" onClick={() => setMobile(true)} aria-pressed={mobile} aria-label="Mobile preview" className={`rounded-lg p-2 ${mobile ? 'bg-brand-soft text-brand' : 'text-ink/50'}`}><Smartphone className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="bg-ink/5 p-3">
        <div ref={box} className="relative mx-auto overflow-hidden rounded-xl bg-white shadow-lg" style={{ height: H, width: mobile ? Math.min(390, boxW) : '100%' }}>
          {err ? <p className="p-8 text-center text-sm text-red-600">{err}</p> : (
            <iframe title="Portfolio preview" srcDoc={html} sandbox="allow-scripts allow-popups"
              className="absolute left-0 top-0 origin-top-left border-0 bg-white"
              style={{ width: mobile ? Math.min(390, boxW) : frameW, height: H / scale, transform: `scale(${scale})` }} />
          )}
        </div>
      </div>
    </div>
  )
}

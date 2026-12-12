import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'framer-motion'
import { Check, Copy, Download, ExternalLink, Loader2, Mail, Pencil } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { api } from '../lib/api'
import { useToast } from '../components/Toast.jsx'

export default function Result() {
  const { state } = useLocation()
  const { getToken } = useAuth()
  const toast = useToast()
  const [info, setInfo] = useState(state || null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    if (info) return
    ;(async () => {
      try {
        const m = await api('/portfolio/mine', { token: await getToken() })
        if (m.portfolio) setInfo({ url: m.portfolio.url, slug: m.portfolio.slug, email_sent: null })
        else setMissing(true)
      } catch (e) { toast(e.message, 'error'); setMissing(true) }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function copy() {
    try { await navigator.clipboard.writeText(info.url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    catch { toast('Could not copy. Select the link and copy it manually.', 'error') }
  }

  async function download(kind) {
    setBusy(kind)
    try {
      const blob = await api(kind === 'html' ? '/portfolio/download/html' : '/portfolio/download', { token: await getToken(), as: 'blob' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = kind === 'html' ? `${info.slug || 'portfolio'}.html` : `${info.slug || 'portfolio'}-code.zip`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      toast(kind === 'html' ? 'Downloaded. Double-click the file to open it. It looks exactly like your live portfolio.' : 'Downloaded. Extract the zip first, then open index.html.', 'success')
    } catch (e) { toast(e.message, 'error') } finally { setBusy('') }
  }

  async function resend() {
    setBusy('mail')
    try {
      const r = await api('/portfolio/email', { method: 'POST', token: await getToken() })
      setInfo((i) => ({ ...i, email_sent: r.email_sent, email_message: r.email_message, email_to: r.email_to }))
      toast(r.email_sent ? `Email sent to ${r.email_to}.` : r.email_message, r.email_sent ? 'success' : 'error')
    } catch (e) { toast(e.message, 'error') } finally { setBusy('') }
  }

  if (missing) return <main className="mx-auto max-w-md px-4 py-20 text-center"><p className="text-ink/70">You have not generated a portfolio yet.</p><Link to="/build" className="btn-primary mt-5">Build my portfolio</Link></main>
  if (!info) return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <p className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800"><Check className="h-3.5 w-3.5" />Portfolio is live</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Your portfolio is ready</h1>
        <p className="mt-1 break-all text-ink/60">{info.url}</p>
      </motion.div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-ink/10 bg-white px-4 py-2.5" aria-hidden="true"><i className="h-3 w-3 rounded-full bg-red-400" /><i className="h-3 w-3 rounded-full bg-amber-400" /><i className="h-3 w-3 rounded-full bg-emerald-400" /></div>
          <iframe title="Your live portfolio" src={info.url} sandbox="allow-scripts allow-popups allow-same-origin" className="h-[70vh] w-full bg-white" />
        </div>

        <aside className="grid content-start gap-4">
          <div className="card grid gap-3 p-5">
            <a href={info.url} target="_blank" rel="noopener noreferrer" className="btn-primary"><ExternalLink className="h-4 w-4" />Open portfolio</a>
            <button className="btn-ghost" onClick={copy}>{copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy link'}</button>
            <button className="btn-ghost" onClick={() => download('html')} disabled={busy === 'html'}>{busy === 'html' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download page (.html)</button>
            <button className="btn-ghost" onClick={() => download('zip')} disabled={busy === 'zip'}>{busy === 'zip' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download source (.zip)</button>
            <p className="-mt-1 text-xs text-ink/55">The .html file is the complete portfolio in one file. Just double-click it, or drag it onto netlify.com/drop to host it.</p>
            <Link to="/build" className="btn-ghost"><Pencil className="h-4 w-4" />Edit and regenerate</Link>
          </div>

          <div className="card p-5">
            <p className="flex items-center gap-2 text-sm font-bold"><Mail className="h-4 w-4 text-brand" />Email</p>
            {info.email_sent === true && <p className="mt-2 text-sm text-ink/70">We sent the link and your code to <b>{info.email_to}</b>.</p>}
            {info.email_sent !== true && (
              <>
                <p className="mt-2 text-sm text-ink/70">{info.email_message || 'Send the link and the code to your inbox.'}</p>
                <button className="btn-ghost btn-sm mt-3" onClick={resend} disabled={busy === 'mail'}>{busy === 'mail' && <Loader2 className="h-4 w-4 animate-spin" />}Send email</button>
              </>
            )}
          </div>

          <div className="card grid place-items-center gap-3 p-5">
            <div className="rounded-2xl bg-white p-3"><QRCodeSVG value={info.url} size={150} /></div>
            <p className="text-center text-xs text-ink/60">Scan to open the portfolio on a phone.</p>
          </div>
        </aside>
      </div>
    </main>
  )
}

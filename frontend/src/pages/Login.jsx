import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { DEMO, SUPABASE_URL, SUPABASE_KEY } from '../lib/supabase'
import { useToast } from '../components/Toast.jsx'
import Field from '../components/Field.jsx'

export default function Login({ mode }) {
  const { session, signIn, signUp, google, demoLogin } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const signup = mode === 'signup'
  const [googleOn, setGoogleOn] = useState(true)

  // Ask Supabase whether Google sign-in is switched on, so we can explain instead of showing a raw error page
  useEffect(() => {
    if (DEMO) return
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.external && j.external.google === false) setGoogleOn(false) })
      .catch(() => {})
  }, [])

  useEffect(() => { if (session) nav(loc.state?.from || '/build', { replace: true }) }, [session, nav, loc.state])
  useEffect(() => { setNotice('') }, [mode])

  async function submit(e) {
    e.preventDefault()
    if (password.length < 6) return toast('Password must be at least 6 characters.', 'error')
    setBusy(true)
    try {
      if (signup) {
        const { needsConfirm } = await signUp(email.trim(), password)
        if (needsConfirm) setNotice('Account created. Check your email and click the confirmation link, then log in.')
      } else {
        await signIn(email.trim(), password)
      }
    } catch (err) { toast(err.message || 'Something went wrong.', 'error') } finally { setBusy(false) }
  }

  async function withGoogle() {
    try { await google() } catch (err) { toast(err.message, 'error') }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-md place-items-center px-4 py-10">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold">{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="mt-1 text-sm text-ink/60">{signup ? 'Start building your portfolio in minutes.' : 'Log in to continue your portfolio.'}</p>

        {DEMO ? (
          <div className="mt-6 grid gap-3">
            <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
              Demo mode is on because Supabase is not configured. Real login and Google sign-in switch on as soon as you add your Supabase keys to <code>frontend/.env</code>.
            </p>
            <button className="btn-primary" onClick={demoLogin}>Continue in demo mode</button>
          </div>
        ) : (
          <>
            <button type="button" onClick={withGoogle} disabled={!googleOn} className="btn-ghost mt-6 w-full">
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
              Continue with Google
            </button>
            {!googleOn && (
              <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-xs text-amber-900" role="status">
                Google sign-in is not switched on in this Supabase project yet. In Supabase open <b>Authentication, Providers, Google</b>, turn it on and paste your Google Client ID and Secret. Email login works meanwhile.
              </p>
            )}
            <div className="my-5 flex items-center gap-3 text-xs text-ink/40"><span className="h-px flex-1 bg-ink/10" />or use email<span className="h-px flex-1 bg-ink/10" /></div>
            <form onSubmit={submit} className="grid gap-4">
              <Field label="Email" htmlFor="le"><input id="le" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
              <Field label="Password" htmlFor="lp" hint={signup ? 'At least 6 characters.' : undefined}><input id="lp" className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} /></Field>
              {!signup && <Link to="/forgot" className="-mt-2 w-fit text-sm font-semibold text-brand hover:underline">Forgot password?</Link>}
              {notice && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
              <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{signup ? 'Create account' : 'Log in'}</button>
            </form>
          </>
        )}
        <p className="mt-6 text-center text-sm text-ink/60">
          {signup ? 'Already have an account?' : 'New to Persona AI?'}{' '}
          <Link className="font-semibold text-brand" to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </div>
    </main>
  )
}

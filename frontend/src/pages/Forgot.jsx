import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { DEMO } from '../lib/supabase'
import { useToast } from '../components/Toast.jsx'
import Field from '../components/Field.jsx'

export default function Forgot() {
  const { resetPassword } = useAuth()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try { await resetPassword(email.trim()); setSent(true) }
    catch (err) { toast(err.message || 'Could not send the email. Please try again.', 'error') }
    finally { setBusy(false) }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-md place-items-center px-4 py-10">
      <div className="card w-full p-6 sm:p-8">
        <Link to="/login" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand"><ArrowLeft className="h-4 w-4" />Back to log in</Link>
        <h1 className="font-display text-3xl font-extrabold">Forgot your password?</h1>
        {DEMO ? (
          <p className="mt-4 rounded-2xl bg-amber-50/90 p-4 text-sm text-amber-900">Demo mode has no passwords, so there is nothing to reset. Once Supabase is connected, this page emails a secure reset link.</p>
        ) : sent ? (
          <div className="mt-5 grid gap-3" role="status">
            <MailCheck className="h-10 w-10 text-brand" aria-hidden="true" />
            <p className="text-sm text-ink/80">If an account exists for <b>{email}</b>, we have sent a link to choose a new password. It can take a minute, and it is worth checking your spam folder.</p>
            <button className="btn-ghost btn-sm w-fit" onClick={() => setSent(false)}>Use a different email</button>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink/65">No worries. Enter your email and we will send you a link to set a new one.</p>
            <form onSubmit={submit} className="mt-6 grid gap-4">
              <Field label="Email"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
              <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Send reset link</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}

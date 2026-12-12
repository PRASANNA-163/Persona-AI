import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../components/Toast.jsx'
import Field from '../components/Field.jsx'

export default function ResetPassword() {
  const { session, loading, updatePassword } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (pw.length < 6) return setError('Use at least 6 characters.')
    if (pw !== pw2) return setError('The two passwords do not match.')
    setError(''); setBusy(true)
    try {
      await updatePassword(pw)
      toast('Your password has been updated. Welcome back!', 'success')
      nav('/build', { replace: true })
    } catch (err) { setError(err.message || 'Could not update the password. Please request a new link.') }
    finally { setBusy(false) }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-md place-items-center px-4 py-10">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold">Choose a new password</h1>
        {loading ? (
          <div className="mt-6 grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>
        ) : !session ? (
          <div className="mt-4 grid gap-3" role="alert">
            <p className="rounded-2xl bg-amber-50/90 p-4 text-sm text-amber-900">This reset link is invalid or has expired. Links can only be used once.</p>
            <Link to="/forgot" className="btn-primary">Send me a new link</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 grid gap-4">
            <Field label="New password" hint="At least 6 characters."><input className="input" type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
            <Field label="Confirm new password" error={error}><input className="input" type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
            <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update password</button>
          </form>
        )}
      </div>
    </main>
  )
}

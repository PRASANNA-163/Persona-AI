import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast.jsx'
import { supabase, DEMO } from './supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
const DEMO_KEY = 'persona_demo_session'
const OAUTH_FLAG = 'persona_oauth_pending'

/** Supabase reports sign-in problems in the URL (query or hash). Read them so the user sees WHY it failed. */
function readAuthUrlError() {
  const q = new URLSearchParams(window.location.search)
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const msg = h.get('error_description') || q.get('error_description') || h.get('error') || q.get('error')
  if (!msg) return ''
  window.history.replaceState(null, '', window.location.pathname)
  return msg.replace(/\+/g, ' ')
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()
  const toast = useToast()

  // show the real reason if Google/Supabase sent the user back with an error
  useEffect(() => {
    const err = readAuthUrlError()
    if (err) {
      sessionStorage.removeItem(OAUTH_FLAG)
      toast(`Sign-in failed: ${err}`, 'error')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // returning from Google: whatever page we land on, continue to the builder
  useEffect(() => {
    if (session && sessionStorage.getItem(OAUTH_FLAG)) {
      sessionStorage.removeItem(OAUTH_FLAG)
      nav('/build', { replace: true })
    }
  }, [session, nav])

  useEffect(() => {
    if (DEMO) {
      try { setSession(JSON.parse(localStorage.getItem(DEMO_KEY) || 'null')) } catch { /* ignore */ }
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      // the link in the reset email signs the user in temporarily: send them to choose a new password
      if (event === 'PASSWORD_RECOVERY') nav('/reset-password', { replace: true })
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const demoLogin = useCallback(() => {
    const s = { access_token: 'demo', user: { id: 'demo-user', email: 'demo@persona.ai' } }
    localStorage.setItem(DEMO_KEY, JSON.stringify(s))
    setSession(s)
  }, [])

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }
  const signUp = async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    return { needsConfirm: !data.session }
  }
  const google = async () => {
    sessionStorage.setItem(OAUTH_FLAG, '1')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      // origin only: it always matches Supabase's Site URL, so it cannot be blocked by a missing path rule
      options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } },
    })
    if (error) { sessionStorage.removeItem(OAUTH_FLAG); throw error }
  }
  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` })
    if (error) throw error
  }
  const updatePassword = async (password) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  }
  const signOut = async () => {
    if (DEMO) { localStorage.removeItem(DEMO_KEY); setSession(null) } else { await supabase.auth.signOut() }
  }
  const getToken = useCallback(async () => {
    if (DEMO) return 'demo'
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token || ''
  }, [])

  return (
    <Ctx.Provider value={{ session, user: session?.user || null, loading, demoLogin, signIn, signUp, google, resetPassword, updatePassword, signOut, getToken }}>
      {children}
    </Ctx.Provider>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold">
      <span className="grid h-8 w-8 place-items-center rounded-xl text-white" style={{ background: 'linear-gradient(135deg,#3f7ba6,#e8a58c)' }}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-5 4-7 8-7s8 2 8 7z" /></svg>
      </span>
      Persona <span className="gtext">AI</span>
    </span>
  )
}

export default function Navbar() {
  const { session, signOut } = useAuth()
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-canvas/70 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" aria-label="Persona AI home"><Logo /></Link>
        <nav className="flex items-center gap-2">
          {session ? (
            <>
              <Link to="/build" className="btn-ghost btn-sm">My portfolio</Link>
              <button className="btn-ghost btn-sm" onClick={async () => { await signOut(); nav('/') }} aria-label="Log out"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Log out</span></button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost btn-sm">Log in</Link>
              <Link to="/signup" className="btn-primary btn-sm">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

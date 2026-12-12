import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { API } from '../lib/api'
import { useAuth } from '../lib/auth.jsx'
import { Logo } from '../components/Navbar.jsx'
import Greeting from '../components/Greeting.jsx'

const SHOTS = [
  { t: 'aurora-glass', th: 'sky-prism', name: 'Aurora Glass' },
  { t: 'neon-cyber', th: 'cyber-neon', name: 'Neon Cyber' },
  { t: 'dark-luxury', th: 'obsidian-gold', name: 'Dark Luxury' },
  { t: 'executive', th: 'ice-crystal', name: 'Executive' },
  { t: 'pastel-calm', th: 'blush-calm', name: 'Pastel Calm' },
  { t: 'living-gradient', th: 'northern-lights', name: 'Living Gradient' },
]

/** A scaled-down live render of a template. Falls back quietly if the backend is asleep. */
function Shot({ t, th, className = '' }) {
  const box = useRef(null)
  const [scale, setScale] = useState(0.3)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1280))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className={`relative aspect-[8/5] overflow-hidden bg-ink/5 ${className}`}>
      <iframe title={`${t} template preview`} loading="lazy" tabIndex={-1} aria-hidden="true" sandbox="allow-scripts"
        src={`${API}/demo?template=${t}&theme=${th}`}
        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
        style={{ width: 1280, height: 800, transform: `scale(${scale})` }} />
    </div>
  )
}

export default function Landing() {
  const { session } = useAuth()
  const cta = session ? '/build' : '/signup'
  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <Greeting className="mb-6" />
          <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.04] sm:text-6xl">
            Fill a form.<br />Watch your portfolio <span className="gtext">come to life</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink/75">
            Take a breath and tell Persona AI about your education, skills and projects. We polish your words, choose the layout, add the colourful skill icons and a gentle 3D background, and hand you a live link in minutes. No dragging, no editing.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={cta} className="btn-primary px-8 py-4 text-base">Build my portfolio<ArrowRight className="h-5 w-5" /></Link>
            <a href="#templates" className="btn-ghost px-8 py-4 text-base">See templates</a>
          </div>
          <p className="mt-4 text-sm text-ink/60">Free to start. Your link and your code are yours.</p>
        </motion.div>

        <motion.div className="relative" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }}>
          <div className="card floaty overflow-hidden shadow-2xl shadow-brand/20"><Shot t="aurora-glass" th="sky-prism" /></div>
          <div className="absolute -bottom-6 -left-4 hidden w-44 overflow-hidden rounded-2xl border border-ink/10 shadow-xl sm:block"><Shot t="dark-luxury" th="obsidian-gold" /></div>
          <div className="absolute -right-3 -top-5 hidden w-40 overflow-hidden rounded-2xl border border-ink/10 shadow-xl sm:block"><Shot t="neon-cyber" th="cyber-neon" /></div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-extrabold sm:text-4xl">From blank to live in four steps</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Tell us about you', 'Education, photo, links. The same details every portfolio needs, in one guided form.'],
            ['Add skills and projects', 'Add as many projects as you like. Press Professionalise and your rough notes become clean, confident writing.'],
            ['Choose a look', 'Six templates and 100 colour palettes, from calm pastels to glowing neon. Preview before you commit.'],
            ['Generate', 'Get a live link, a QR code, the source code as a zip, and an email with everything.'],
          ].map(([h, p], i) => (
            <li key={h} className="card p-5">
              <span className="font-display text-3xl font-extrabold gtext">{i + 1}</span>
              <h3 className="mt-2 font-display text-lg font-bold">{h}</h3>
              <p className="mt-1 text-sm text-ink/65">{p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Six templates, every colour palette</h2>
        <p className="mt-2 max-w-2xl text-ink/65">These are live renders. Each one has its own typography, shapes and 3D background, and each works with all 100 palettes.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SHOTS.map((s) => (
            <a key={s.t} href={`${API}/demo?template=${s.t}&theme=${s.th}`} target="_blank" rel="noopener noreferrer" className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
              <Shot t={s.t} th={s.th} />
              <p className="flex items-center justify-between px-4 py-3 font-display font-bold">{s.name}<ArrowRight className="h-4 w-4 text-ink/40 transition group-hover:translate-x-1 group-hover:text-brand" /></p>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {[
            ['Writing that sounds like you, only sharper', 'The AI uses your own education, skills and project details, so the bio and descriptions are specific to you. It never invents facts.'],
            ['Skill icons without any work', 'Type Java, Python or MongoDB and the official colourful logo appears. Unknown skills get a neat lettered badge.'],
            ['Works on every screen', 'Every portfolio is responsive, with a swipeable project carousel on phones.'],
            ['Take your code anywhere', 'Download clean HTML, CSS and JavaScript and host it on Netlify, GitHub Pages or any server.'],
          ].map(([h, p]) => (
            <div key={h}><h3 className="font-display text-xl font-bold">{h}</h3><p className="mt-1.5 text-ink/65">{p}</p></div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-24 pt-8 text-center">
        <h2 className="font-display text-3xl font-extrabold sm:text-5xl">Your portfolio is one form away.</h2>
        <Link to={cta} className="btn-primary mt-8 px-10 py-4 text-base">Start building<ArrowRight className="h-5 w-5" /></Link>
      </section>

      <footer className="border-t border-ink/10 py-8 text-center text-sm text-ink/60"><div className="flex justify-center"><Logo /></div><p className="mt-2">Build once. Look great everywhere.</p></footer>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Moon, Sun, Sunrise, Sunset } from 'lucide-react'

const LINES = [
  'Today is a good day to share your story.',
  'Take your time. We will handle the design.',
  'You have more to show than you think.',
  'Small steps, a calm mind, a beautiful portfolio.',
  'Every project you built is proof of your growth.',
  'Breathe in. Your work deserves a lovely home.',
]

function period(h) {
  if (h >= 5 && h < 12) return { text: 'Good morning', Icon: Sunrise }
  if (h >= 12 && h < 17) return { text: 'Good afternoon', Icon: Sun }
  if (h >= 17 && h < 21) return { text: 'Good evening', Icon: Sunset }
  return { text: 'Good night', Icon: Moon }
}

/** A gentle time-of-day hello with a slowly changing kind line. */
export default function Greeting({ name = '', className = '' }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * LINES.length))
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % LINES.length), 6500); return () => clearInterval(t) }, [])
  const { text, Icon } = period(new Date().getHours())
  const first = name.trim().split(/\s+/)[0]
  return (
    <div className={className}>
      <p className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/60 px-4 py-1.5 text-sm font-semibold text-ink/80 backdrop-blur">
        <Icon className="h-4 w-4 text-peach" aria-hidden="true" />{text}{first ? `, ${first}` : ''}
      </p>
      <div className="relative mt-2 h-6 text-sm text-ink/65" aria-live="off">
        <AnimatePresence mode="wait">
          <motion.p key={i} className="absolute inset-x-0" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.6 }}>
            {LINES[i]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

import { useState } from 'react'

export const swatchBg = (t) => (t.anim ? `linear-gradient(120deg, ${t.anim.join(',')})` : `linear-gradient(135deg, ${t.bg1}, ${t.bg2})`)

export default function ThemePicker({ themes, categories, value, onChange }) {
  const current = themes.find((t) => t.id === value)
  const [cat, setCat] = useState(current?.category || categories[0])
  const list = themes.filter((t) => t.category === cat)
  return (
    <div>
      <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label="Colour categories">
        {categories.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={c === cat} onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${c === cat ? 'bg-ink text-white' : 'bg-white text-ink/70 hover:bg-brand-soft'}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
        {list.map((t) => (
          <button key={t.id} type="button" onClick={() => onChange(t.id)} aria-pressed={t.id === value}
            className={`group rounded-2xl border-2 p-1.5 text-left transition ${t.id === value ? 'border-brand bg-brand-soft' : 'border-transparent bg-white hover:border-brand/40'}`}>
            <div className="relative h-12 overflow-hidden rounded-xl" style={{ background: swatchBg(t) }}>
              <span className="absolute bottom-1.5 right-1.5 h-4 w-4 rounded-full ring-2 ring-white/70" style={{ background: t.a1 }} />
              <span className="absolute bottom-1.5 right-7 h-4 w-4 rounded-full ring-2 ring-white/70" style={{ background: t.a2 }} />
            </div>
            <p className="mt-1.5 truncate px-1 text-xs font-semibold">{t.name}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Field from './Field.jsx'
import ImageInput from './ImageInput.jsx'
import AIButton from './AIButton.jsx'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from './Toast.jsx'

export default function ProjectCard({ project: p, index, onChange, onRemove, canRemove, error }) {
  const { getToken } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [prev, setPrev] = useState(null)
  const [provider, setProvider] = useState('')

  async function polish() {
    if (p.description.trim().length < 10) return toast('Describe the project in your own words first (at least 10 characters).', 'error')
    setBusy(true)
    try {
      const r = await api('/ai/project', { method: 'POST', token: await getToken(), body: { raw_text: p.description, project: { title: p.title, tech_stack: p.tech_stack } } })
      setPrev(p.description); setProvider(r.provider); onChange({ description: r.text })
    } catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }

  return (
    <section className="card p-5 sm:p-6" aria-label={`Project ${index + 1}`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Project {index + 1}</h3>
        {canRemove && <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" />Delete</button>}
      </div>
      <div className="grid gap-4">
        <Field label="Project title" error={error} htmlFor={`t-${p.uid}`}>
          <input id={`t-${p.uid}`} className="input" value={p.title} maxLength={120} onChange={(e) => onChange({ title: e.target.value })} placeholder="Transport Company Computerization" />
        </Field>
        <Field label="Describe it in your own words" hint="What it does, the problem it solves and your role. Then press Professionalise.">
          <textarea className="input min-h-[110px] resize-y" value={p.description} maxLength={1500} onChange={(e) => onChange({ description: e.target.value })} placeholder="i made a app where people can track their parcels, i did the backend and database..." />
          <AIButton onClick={polish} busy={busy} canUndo={prev !== null} onUndo={() => { onChange({ description: prev }); setPrev(null); setProvider('') }} provider={provider} />
        </Field>
        <Field label="Tech stack" hint="Comma separated, for example React, Node.js, MongoDB">
          <input className="input" value={p.tech_stack} maxLength={300} onChange={(e) => onChange({ tech_stack: e.target.value })} placeholder="React, Node.js, MongoDB" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="GitHub link (optional)"><input className="input" inputMode="url" value={p.github} onChange={(e) => onChange({ github: e.target.value })} placeholder="https://github.com/you/project" /></Field>
          <Field label="Live demo link (optional)"><input className="input" inputMode="url" value={p.live_demo} onChange={(e) => onChange({ live_demo: e.target.value })} placeholder="https://myproject.app" /></Field>
        </div>
        <ImageInput label="Project picture" value={p.image} onChange={(v) => onChange({ image: v })} folder={`project-${p.uid}`} max={1100} hint="A screenshot works best." />
      </div>
    </section>
  )
}

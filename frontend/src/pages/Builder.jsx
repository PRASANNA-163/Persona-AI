import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Rocket } from 'lucide-react'
import Field from '../components/Field.jsx'
import ImageInput from '../components/ImageInput.jsx'
import AIButton from '../components/AIButton.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import ThemePicker from '../components/ThemePicker.jsx'
import Preview from '../components/Preview.jsx'
import AvatarPicker from '../components/AvatarPicker.jsx'
import Greeting from '../components/Greeting.jsx'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../lib/auth.jsx'
import { api } from '../lib/api'
import { emptyProject, hydrate, toPayload, validate } from '../lib/form'

const STEPS = ['Identity & Education', 'About & Skills', 'Projects', 'Visual Engine']
const MAX_PROJECTS = 12

function Section({ title, children, sub }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4">{children}</div>
    </section>
  )
}

export default function Builder() {
  const { user, getToken } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const draftKey = `persona_draft_${user?.id}`

  const [ready, setReady] = useState(false)
  const [meta, setMeta] = useState(null)
  const [form, setForm] = useState(() => hydrate(null))
  const [step, setStep] = useState(0)
  const [template, setTemplate] = useState('aurora-glass')
  const [theme, setTheme] = useState('aurora-dream')
  const [errors, setErrors] = useState({})
  const [generating, setGenerating] = useState(false)
  const [bioBusy, setBioBusy] = useState(false)
  const [bioPrev, setBioPrev] = useState(null)
  const [bioProvider, setBioProvider] = useState('')
  const top = useRef(null)

  // load meta + draft / saved portfolio
  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        const m = await api('/meta')
        if (dead) return
        setMeta(m); setTemplate(m.default_template); setTheme(m.default_theme)
        let draft = null
        try { draft = JSON.parse(localStorage.getItem(draftKey) || 'null') } catch { /* ignore */ }
        if (draft?.form) {
          setForm(hydrate(draft.form)); setStep(Math.min(draft.step || 0, 3))
          if (draft.template) setTemplate(draft.template)
          if (draft.theme) setTheme(draft.theme)
        } else {
          const mine = await api('/portfolio/mine', { token: await getToken() })
          if (!dead && mine.portfolio) {
            setForm(hydrate(mine.portfolio.data)); setTemplate(mine.portfolio.template); setTheme(mine.portfolio.theme)
            toast('Loaded your saved portfolio. Edit anything and generate again.')
          } else if (!dead && user?.email) {
            setForm((f) => ({ ...f, email: f.email || user.email }))
          }
        }
      } catch (e) { toast(e.message, 'error') }
      finally { if (!dead) setReady(true) }
    })()
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // autosave draft
  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => {
      try { localStorage.setItem(draftKey, JSON.stringify({ form, step, template, theme })) } catch { /* storage full */ }
    }, 600)
    return () => clearTimeout(t)
  }, [form, step, template, theme, ready, draftKey])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setEdu = (k, v) => setForm((f) => ({ ...f, education: { ...f.education, [k]: v } }))
  const setInter = (k, v) => setForm((f) => ({ ...f, intermediate: { ...f.intermediate, [k]: v } }))
  const setProject = (uid, patch) => setForm((f) => ({ ...f, projects: f.projects.map((p) => (p.uid === uid ? { ...p, ...patch } : p)) }))
  const payload = useMemo(() => toPayload(form), [form])
  const skillChips = useMemo(() => form.skills.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean), [form.skills])

  function go(n) { setStep(n); setErrors({}); setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50) }
  function next() {
    const e = validate(step, form)
    setErrors(e)
    if (Object.keys(e).length) { toast('Please fix the highlighted fields.', 'error'); return }
    go(step + 1)
  }

  async function polishBio() {
    if (form.about.trim().length < 10) return toast('Write a few words about yourself first (at least 10 characters).', 'error')
    setBioBusy(true)
    try {
      const e = form.education
      const r = await api('/ai/bio', {
        method: 'POST', token: await getToken(),
        body: { raw_text: form.about, profile: { full_name: form.full_name, degree: e.degree, branch: e.branch, college_name: e.college_name, year: e.year, status: e.status, details: e.details, skills: form.skills } },
      })
      setBioPrev(form.about); setBioProvider(r.provider); set('about', r.text)
    } catch (err) { toast(err.message, 'error') } finally { setBioBusy(false) }
  }

  async function generate() {
    for (const s of [0, 1, 2]) {
      const e = validate(s, form)
      if (Object.keys(e).length) { setErrors(e); setStep(s); toast('A few details are missing on this step.', 'error'); return }
    }
    setGenerating(true)
    try {
      const res = await api('/portfolio/generate', { method: 'POST', token: await getToken(), body: { data: payload, template, theme, send_email: true } })
      try { localStorage.removeItem(draftKey) } catch { /* ignore */ }
      nav('/done', { state: res })
    } catch (err) { toast(err.message, 'error') } finally { setGenerating(false) }
  }

  if (!ready || !meta) return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>

  const edu = form.education, inter = form.intermediate
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8" ref={top}>
      <Greeting name={form.full_name} className="mb-5" />
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Build your portfolio</h1>
      <p className="mt-1 text-ink/65">Fill in the details at your own pace. We handle the design, the colours and the code, and your progress saves automatically.</p>

      <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => i <= step && go(i)} disabled={i > step}
              className={`w-full text-left ${i > step ? 'cursor-not-allowed' : ''}`} aria-current={i === step ? 'step' : undefined}>
              <span className={`block h-1.5 rounded-full transition-all ${i < step ? 'bg-brand' : i === step ? 'bg-gradient-to-r from-brand to-peach' : 'bg-ink/10'}`} />
              <span className={`mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${i <= step ? 'text-ink' : 'text-ink/40'}`}>
                {i < step ? <Check className="h-4 w-4 text-brand" /> : <span className="font-display">{i + 1}</span>}
                <span className="hidden sm:inline">{s}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
            {step === 0 && (
              <div className="mx-auto grid max-w-3xl gap-5">
                <Section title="About you">
                  <ImageInput label="Your photo" value={form.photo} onChange={(v) => set('photo', v)} folder="profile" round max={700} hint="Shown in the About section." />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" error={errors.full_name} htmlFor="fn"><input id="fn" className="input" value={form.full_name} maxLength={100} onChange={(e) => set('full_name', e.target.value)} autoComplete="name" /></Field>
                    <Field label="Role or headline (optional)" hint="For example: Data Analyst and Software Engineer Aspirant"><input className="input" value={form.headline} maxLength={100} onChange={(e) => set('headline', e.target.value)} /></Field>
                    <Field label="Email" error={errors.email} htmlFor="em"><input id="em" className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
                    <Field label="Mobile number"><input className="input" type="tel" value={form.phone} maxLength={30} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></Field>
                    <Field label="Location (optional)"><input className="input" value={form.location} maxLength={120} onChange={(e) => set('location', e.target.value)} placeholder="City, State, Country" /></Field>
                  </div>
                  <AvatarPicker meta={meta.avatars} avatar={form.avatar} skin={form.skin} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                    <input type="checkbox" className="h-5 w-5 accent-brand" checked={form.open_to_work} onChange={(e) => set('open_to_work', e.target.checked)} />
                    Show an "Available for work" badge
                  </label>
                </Section>

                <Section title="Social links" sub="All optional. Add the ones you use.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[['github', 'GitHub', 'https://github.com/username'], ['linkedin', 'LinkedIn', 'https://linkedin.com/in/username'], ['instagram', 'Instagram', 'https://instagram.com/username'], ['twitter', 'Twitter / X', 'https://x.com/username']].map(([k, l, ph]) => (
                      <Field key={k} label={l}><input className="input" inputMode="url" value={form[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} /></Field>
                    ))}
                  </div>
                </Section>

                <Section title="Education">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="College name" error={errors.college_name} className="sm:col-span-2"><input className="input" value={edu.college_name} maxLength={160} onChange={(e) => setEdu('college_name', e.target.value)} /></Field>
                    <Field label="Degree" error={errors.degree}><input className="input" value={edu.degree} maxLength={120} onChange={(e) => setEdu('degree', e.target.value)} placeholder="B.Tech" /></Field>
                    <Field label="Branch / major"><input className="input" value={edu.branch} maxLength={120} onChange={(e) => setEdu('branch', e.target.value)} placeholder="Computer Science and Engineering" /></Field>
                    <Field label="Year" hint="For example 2023 - 2027"><input className="input" value={edu.year} maxLength={40} onChange={(e) => setEdu('year', e.target.value)} /></Field>
                    <Field label="Status">
                      <select className="input" value={edu.status} onChange={(e) => setEdu('status', e.target.value)}><option>Pursuing</option><option>Completed</option></select>
                    </Field>
                    <Field label="Additional details (optional)" className="sm:col-span-2" hint="For example: I am also doing a minor in Quantum Technologies.">
                      <textarea className="input min-h-[80px]" value={edu.details} maxLength={600} onChange={(e) => setEdu('details', e.target.value)} />
                    </Field>
                  </div>
                  <ImageInput label="College image or logo" value={edu.college_image} onChange={(v) => setEdu('college_image', v)} folder="college" max={600} />
                </Section>

                <Section title="Intermediate / pre-university" sub="Add this if you want it shown in your education timeline.">
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                    <input type="checkbox" className="h-5 w-5 accent-brand" checked={inter.enabled} onChange={(e) => setInter('enabled', e.target.checked)} />
                    Include intermediate education
                  </label>
                  {inter.enabled && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="College name" error={errors.inter_college} className="sm:col-span-2"><input className="input" value={inter.college_name} maxLength={160} onChange={(e) => setInter('college_name', e.target.value)} /></Field>
                      <Field label="Course / group"><input className="input" value={inter.course} maxLength={120} onChange={(e) => setInter('course', e.target.value)} placeholder="Intermediate (MPC)" /></Field>
                      <Field label="Year"><input className="input" value={inter.year} maxLength={40} onChange={(e) => setInter('year', e.target.value)} placeholder="2021 - 2023" /></Field>
                      <Field label="Status"><select className="input" value={inter.status} onChange={(e) => setInter('status', e.target.value)}><option>Completed</option><option>Pursuing</option></select></Field>
                      <ImageInput label="College image or logo" value={inter.image} onChange={(v) => setInter('image', v)} folder="inter" max={600} />
                    </div>
                  )}
                </Section>
              </div>
            )}

            {step === 1 && (
              <div className="mx-auto grid max-w-3xl gap-5">
                <Section title="About me" sub="Write it the way you would say it. Then press Professionalise and we will polish it using your education and skills.">
                  <Field label="About you">
                    <textarea className="input min-h-[150px] resize-y" value={form.about} maxLength={2500} onChange={(e) => set('about', e.target.value)} placeholder="i am a cse student, i like python and making small apps..." />
                    <AIButton onClick={polishBio} busy={bioBusy} canUndo={bioPrev !== null} onUndo={() => { set('about', bioPrev); setBioPrev(null); setBioProvider('') }} provider={bioProvider} />
                  </Field>
                </Section>
                <Section title="Skills">
                  <Field label="Skills, separated by commas" error={errors.skills} hint="Each skill gets its own colourful icon, for example Java, Python, React, MongoDB, Power BI.">
                    <textarea className="input min-h-[90px]" value={form.skills} maxLength={800} onChange={(e) => set('skills', e.target.value)} placeholder="Python, Java, HTML, CSS, JavaScript, MongoDB, Power BI" />
                  </Field>
                  {skillChips.length > 0 && <div className="flex flex-wrap gap-2" aria-label="Skills preview">{skillChips.map((s, i) => <span key={s + i} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{s}</span>)}</div>}
                  <Field label="Resume link (optional)" hint="A Google Drive or website link to your resume."><input className="input" inputMode="url" value={form.resume_link} onChange={(e) => set('resume_link', e.target.value)} placeholder="https://drive.google.com/..." /></Field>
                </Section>
              </div>
            )}

            {step === 2 && (
              <div className="mx-auto grid max-w-3xl gap-5">
                {form.projects.map((p, i) => (
                  <ProjectCard key={p.uid} project={p} index={i} error={errors['title_' + p.uid]} canRemove={form.projects.length > 1}
                    onChange={(patch) => setProject(p.uid, patch)} onRemove={() => set('projects', form.projects.filter((x) => x.uid !== p.uid))} />
                ))}
                <button type="button" className="btn-ghost w-full border-dashed py-4" disabled={form.projects.length >= MAX_PROJECTS}
                  onClick={() => set('projects', [...form.projects, emptyProject()])}>
                  <Plus className="h-4 w-4" />Add another project
                </button>
                {form.projects.length >= MAX_PROJECTS && <p className="text-center text-xs text-ink/60">You can add up to {MAX_PROJECTS} projects.</p>}
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5">
                  <Section title="Pick a template">
                    <div className="grid gap-2">
                      {meta.templates.map((t) => (
                        <button key={t.id} type="button" onClick={() => setTemplate(t.id)} aria-pressed={template === t.id}
                          className={`rounded-2xl border-2 p-3 text-left transition ${template === t.id ? 'border-brand bg-brand-soft' : 'border-ink/10 bg-white hover:border-brand/40'}`}>
                          <span className="block font-display font-bold">{t.name}</span>
                          <span className="block text-xs text-ink/60">{t.desc}</span>
                        </button>
                      ))}
                    </div>
                  </Section>
                  <Section title="Pick your colours" sub={`${meta.themes.length} palettes. Any palette works with any template.`}>
                    <ThemePicker themes={meta.themes} categories={meta.categories} value={theme} onChange={setTheme} />
                  </Section>
                </div>
                <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
                  <Preview data={payload} template={template} theme={theme} />
                  <p className="mt-3 text-xs text-ink/55">The preview is exactly what visitors will see, including the animated background and 3D shapes.</p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mx-auto mt-8 flex max-w-3xl items-center justify-between gap-3 lg:max-w-none">
        <button type="button" className="btn-ghost" onClick={() => go(step - 1)} disabled={step === 0 || generating}><ArrowLeft className="h-4 w-4" />Back</button>
        {step < 3 ? (
          <button type="button" className="btn-primary" onClick={next}>Next<ArrowRight className="h-4 w-4" /></button>
        ) : (
          <button type="button" className="btn-primary px-8" onClick={generate} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {generating ? 'Generating...' : 'Generate portfolio'}
          </button>
        )}
      </div>
    </main>
  )
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export const emptyProject = () => ({ uid: uid(), title: '', description: '', tech_stack: '', github: '', live_demo: '', image: '' })

export const emptyForm = () => ({
  full_name: '', headline: '', email: '', phone: '', location: '', gender: 'other', avatar: 'n-crop', skin: 'tan',
  github: '', linkedin: '', instagram: '', twitter: '', photo: '',
  education: { college_name: '', college_image: '', degree: '', branch: '', year: '', status: 'Pursuing', details: '' },
  intermediate: { enabled: false, college_name: '', course: '', year: '', status: 'Completed', image: '' },
  about: '', skills: '', resume_link: '', open_to_work: true,
  projects: [emptyProject()],
})

/** Merge saved data over defaults so new/missing fields never crash the form. */
export function hydrate(saved) {
  const base = emptyForm()
  if (!saved) return base
  const legacyAvatar = { female: 'f-long', male: 'm-short' }[saved.gender] || 'n-crop'
  return {
    ...base, ...saved,
    avatar: saved.avatar || legacyAvatar,
    skin: saved.skin || base.skin,
    education: { ...base.education, ...(saved.education || {}) },
    intermediate: { ...base.intermediate, ...(saved.intermediate || {}) },
    projects: (saved.projects?.length ? saved.projects : [emptyProject()]).map((p) => ({ ...emptyProject(), ...p, uid: p.uid || uid() })),
  }
}

const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)

/** Returns { fieldKey: message } for the given step (0..2). */
export function validate(step, f) {
  const e = {}
  if (step === 0) {
    if (!f.full_name.trim()) e.full_name = 'Enter your full name.'
    if (!f.email.trim()) e.email = 'Enter your email.'
    else if (!emailOk(f.email.trim())) e.email = 'That email does not look right.'
    if (!f.education.college_name.trim()) e.college_name = 'Enter your college name.'
    if (!f.education.degree.trim()) e.degree = 'Enter your degree, for example B.Tech.'
    if (f.intermediate.enabled && !f.intermediate.college_name.trim()) e.inter_college = 'Enter the intermediate college name or turn this off.'
  }
  if (step === 1) {
    if (!f.skills.trim()) e.skills = 'Add at least one skill, separated by commas.'
  }
  if (step === 2) {
    f.projects.forEach((p) => {
      const any = p.title || p.description || p.tech_stack || p.github || p.live_demo || p.image
      if (any && !p.title.trim()) e['title_' + p.uid] = 'Give this project a title.'
    })
  }
  return e
}

/** Strip UI-only fields and empty projects before sending. */
export function toPayload(f) {
  return {
    ...f,
    projects: f.projects
      .filter((p) => p.title.trim() || p.description.trim())
      .map(({ uid: _u, ...rest }) => rest),
  }
}

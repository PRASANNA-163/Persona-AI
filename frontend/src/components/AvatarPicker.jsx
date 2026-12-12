import { API } from '../lib/api'

/** Pick an illustrated avatar style and skin tone. The pictures come from the backend so they always match the portfolio. */
export default function AvatarPicker({ meta, avatar, skin, onChange }) {
  const url = (a, s) => `${API}/avatar/${a}/${s}.svg`
  return (
    <fieldset>
      <legend className="label">Choose your avatar</legend>
      <p className="-mt-1 mb-3 text-xs text-ink/60">Shown on your home page. Pick the one that feels like you.</p>
      <div className="flex flex-col gap-5 sm:flex-row">
        <img src={url(avatar, skin)} alt="Selected avatar" className="mx-auto h-32 w-32 shrink-0 rounded-full bg-white/70 object-cover ring-4 ring-white/80 shadow-lg sm:mx-0" />
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-label="Avatar style">
            {meta.styles.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={avatar === s.id} aria-label={s.name} title={s.name} onClick={() => onChange({ avatar: s.id })}
                className={`aspect-square overflow-hidden rounded-full border-2 transition ${avatar === s.id ? 'border-brand ring-4 ring-brand/20' : 'border-white/80 hover:border-brand/50'}`}>
                <img src={url(s.id, skin)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3" role="radiogroup" aria-label="Skin tone">
            <span className="text-xs font-semibold text-ink/70">Skin tone</span>
            {meta.skins.map((k) => (
              <button key={k.id} type="button" role="radio" aria-checked={skin === k.id} aria-label={`${k.id} skin tone`} onClick={() => onChange({ skin: k.id })}
                className={`h-8 w-8 rounded-full border-2 transition ${skin === k.id ? 'border-brand ring-4 ring-brand/20' : 'border-white shadow'}`} style={{ background: k.color }} />
            ))}
          </div>
        </div>
      </div>
    </fieldset>
  )
}

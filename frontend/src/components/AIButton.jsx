import { Loader2, Sparkles, Undo2 } from 'lucide-react'

export default function AIButton({ onClick, busy, canUndo, onUndo, provider, label = 'Professionalise' }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <button type="button" onClick={onClick} disabled={busy} className="btn-primary btn-sm">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {busy ? 'Writing...' : label}
      </button>
      {canUndo && <button type="button" onClick={onUndo} className="inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-brand"><Undo2 className="h-3.5 w-3.5" />Undo</button>}
      {provider && <span className="text-xs text-ink/45">Written by {provider}</span>}
    </div>
  )
}

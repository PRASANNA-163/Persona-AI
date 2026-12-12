import { Children, cloneElement, isValidElement, useId } from 'react'

const CONTROLS = ['input', 'select', 'textarea']

/** Label + control + hint/error. Links the label to the first input/select/textarea automatically. */
export default function Field({ label, error, hint, children, className = '', htmlFor }) {
  const auto = useId()
  const kids = Children.toArray(children)
  const first = kids[0]
  const isControl = isValidElement(first) && CONTROLS.includes(first.type)
  const id = (isControl && first.props.id) || htmlFor || auto
  if (isControl && !first.props.id) kids[0] = cloneElement(first, { id })
  return (
    <div className={className}>
      {label && <label className="label" htmlFor={id}>{label}</label>}
      {kids}
      {hint && !error && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  )
}

export const API = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

async function parseError(res) {
  try {
    const j = await res.json()
    if (typeof j.detail === 'string') return j.detail
    if (Array.isArray(j.detail) && j.detail[0]) {
      const d = j.detail[0]
      const field = (d.loc || []).filter((x) => x !== 'body' && x !== 'data').join(' > ')
      return `${field ? field + ': ' : ''}${d.msg}`
    }
  } catch { /* not json */ }
  return `Something went wrong (${res.status}). Please try again.`
}

export async function api(path, { method = 'GET', body, token, as = 'json', signal } = {}) {
  let res
  try {
    res = await fetch(`${API}${path}`, {
      method,
      signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new Error('Cannot reach the server. Check that the backend is running and VITE_API_URL is correct.')
  }
  if (!res.ok) throw new Error(await parseError(res))
  if (as === 'text') return res.text()
  if (as === 'blob') return res.blob()
  return res.json()
}

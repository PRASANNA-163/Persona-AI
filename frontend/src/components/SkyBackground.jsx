import { useMemo } from 'react'

/** Seamless, tileable puffy cloud edge as an SVG data-URI (deterministic per seed). */
function seaTile(seed, height, topShade, blur) {
  let s = seed
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
  const W = 1200, N = 11, cy = 80
  const bumps = Array.from({ length: N }, (_, i) => ({ x: (i * W) / N + rnd() * 40, r: 40 + rnd() * 62, dy: rnd() * 26 }))
  // second, smaller row of puffs gives the soft overlapping billows seen in a real cloud sea
  const puffs = Array.from({ length: N + 3 }, (_, i) => ({ x: (i * W) / (N + 3) + rnd() * 30, r: 26 + rnd() * 40, dy: 24 + rnd() * 30 }))
  const draw = (arr, op) => arr.flatMap((b) => [-W, 0, W].map((o) => `<circle cx="${(b.x + o).toFixed(1)}" cy="${(cy + b.dy).toFixed(1)}" r="${b.r.toFixed(1)}" opacity="${op}"/>`)).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="${topShade}"/><stop offset="1" stop-color="#bccdd5"/></linearGradient>
<filter id="b" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs>
<g fill="#fff" filter="url(#b)">${draw(bumps, 0.95)}${draw(puffs, 0.8)}</g>
<rect x="0" y="${cy + 38}" width="${W}" height="${height - cy - 38}" fill="url(#g)"/>
<rect x="0" y="${cy + 14}" width="${W}" height="30" fill="url(#g)" filter="url(#b)"/></svg>`
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`
}

const CLOUDS = [
  { top: '7%', w: 300, t: 150, d: '-40s', o: 0.7 }, { top: '16%', w: 200, t: 190, d: '-120s', o: 0.55 },
  { top: '27%', w: 360, t: 170, d: '-85s', o: 0.6 }, { top: '40%', w: 240, t: 210, d: '-10s', o: 0.45 },
]

/** The calm, slowly moving sky used behind every page. Purely decorative. */
export default function SkyBackground() {
  const layers = useMemo(() => [
    { h: 220, op: 0.5, t: '150s', img: seaTile(11, 220, '#f7ebe1', 9), bottom: '-40px' },
    { h: 175, op: 0.72, t: '105s', img: seaTile(29, 175, '#e9f0f3', 6), bottom: '-48px' },
    { h: 140, op: 0.9, t: '72s', img: seaTile(47, 140, '#eef4f6', 4), bottom: '-52px' },
  ], [])
  const motes = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    left: `${(i * 37 + 8) % 97}%`, s: `${3 + ((i * 5) % 4)}px`, t: `${22 + ((i * 7) % 18)}s`, d: `-${(i * 3.1).toFixed(1)}s`,
  })), [])
  return (
    <div className="sky" aria-hidden="true">
      <div className="sky-haze" />
      <div className="sky-sun" />
      {CLOUDS.map((c, i) => <i key={i} className="cloud" style={{ top: c.top, '--w': `${c.w}px`, '--t': `${c.t}s`, '--d': c.d, '--o': c.o }} />)}
      {layers.map((l, i) => (
        <div key={i} className="sea" style={{ height: l.h, bottom: l.bottom, opacity: l.op }}>
          <div className="sea-track" style={{ backgroundImage: l.img, '--t': l.t }} />
        </div>
      ))}
      {motes.map((m, i) => <i key={i} className="mote" style={{ left: m.left, '--s': m.s, '--t': m.t, '--d': m.d }} />)}
    </div>
  )
}

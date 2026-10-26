import { useId, type ReactElement } from 'react'

/**
 * Original, stylised artwork for each game — generic geometric motifs only.
 * No official cover art, logos or characters are used anywhere.
 */
type Motif = 'blocks' | 'skyline' | 'night' | 'road' | 'truck' | 'crosshair' | 'drop' | 'runes' | 'ring' | 'clash' | 'pitch' | 'hex'

function motifFor(name: string): Motif {
  const n = name.toLowerCase()
  if (n.includes('minecraft')) return 'blocks'
  if (n.includes('gta')) return 'skyline'
  if (n.includes('spider')) return 'night'
  if (n.includes('truck')) return 'truck'
  if (n.includes('forza') || n.includes('racing') || n.includes('f1') || n.includes('gran')) return 'road'
  if (n.includes('counter') || n.includes('valorant') || n.includes('cs')) return 'crosshair'
  if (n.includes('pubg') || n.includes('battle') || n.includes('fortnite')) return 'drop'
  if (n.includes('god of war')) return 'runes'
  if (n.includes('wwe') || n.includes('2k')) return 'ring'
  if (n.includes('tekken') || n.includes('mortal') || n.includes('street fighter')) return 'clash'
  if (n.includes('fc') || n.includes('fifa') || n.includes('football') || n.includes('efootball')) return 'pitch'
  return 'hex'
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return Math.abs(h)
}

const PALETTES = [
  ['#00F0FF', '#2B6BFF'],
  ['#A855F7', '#2B6BFF'],
  ['#2B6BFF', '#00F0FF'],
  ['#A855F7', '#FF8A00'],
  ['#00F0FF', '#22FFAA'],
]

export function GameArt({ name, className = '' }: { name: string; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const motif = motifFor(name)
  const h = hash(name)
  const [a, b] = PALETTES[h % PALETTES.length]
  const s = { stroke: a, strokeWidth: 2, fill: 'none' as const }

  const shapes: Record<Motif, ReactElement> = {
    blocks: (
      <g>
        {[...Array(12)].map((_, i) => {
          const x = 30 + (i % 4) * 60 + (Math.floor(i / 4) % 2) * 30
          const y = 120 + Math.floor(i / 4) * 34
          return (
            <g key={i} transform={`translate(${x} ${y})`} opacity={0.35 + ((h >> i) & 3) * 0.18}>
              <path d="M0 10 26 -2 52 10 26 22Z" fill={i % 3 ? a : b} fillOpacity=".55" />
              <path d="M0 10v28l26 12V22Z" fill={a} fillOpacity=".25" />
              <path d="M52 10v28L26 50V22Z" fill={b} fillOpacity=".3" />
            </g>
          )
        })}
      </g>
    ),
    skyline: (
      <g>
        <circle cx="200" cy="120" r="56" fill={`url(#sun-${uid})`} />
        {[...Array(10)].map((_, i) => {
          const w = 18 + ((h >> i) % 18)
          const ht = 50 + ((h >> (i + 3)) % 110)
          return <rect key={i} x={i * 30} y={260 - ht} width={w} height={ht} fill="#07070C" stroke={a} strokeOpacity=".5" />
        })}
        <path d="M0 262h300" stroke={b} strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${270 + i * 8}h300`} stroke={b} strokeOpacity={0.4 - i * 0.07} />)}
      </g>
    ),
    night: (
      <g>
        <circle cx="220" cy="80" r="34" fill="none" stroke={a} strokeWidth="2" />
        <circle cx="220" cy="80" r="26" fill={a} fillOpacity=".15" />
        {[...Array(8)].map((_, i) => (
          <rect key={i} x={i * 38} y={140 + ((h >> i) % 70)} width="30" height="200" fill="#07070C" stroke={b} strokeOpacity=".45" />
        ))}
        <path d="M30 40 Q120 170 270 60" {...s} stroke={b} strokeDasharray="4 6" />
        <path d="M10 90 Q140 220 290 120" {...s} strokeOpacity=".5" />
      </g>
    ),
    road: (
      <g>
        <path d="M150 120 L20 300 H280 Z" fill="#07070C" stroke={a} strokeOpacity=".6" />
        <path d="M150 120v180" stroke={b} strokeWidth="3" strokeDasharray="14 12" />
        {[...Array(9)].map((_, i) => (
          <path key={i} d={`M${i < 5 ? 0 : 300} ${150 + i * 14}h${i < 5 ? 70 + i * 6 : -(70 + (i - 5) * 8)}`} stroke={i % 2 ? a : b} strokeOpacity=".6" />
        ))}
        <path d="M0 120h300" stroke={a} strokeWidth="1.5" />
        <circle cx="150" cy="118" r="30" fill={`url(#sun-${uid})`} />
      </g>
    ),
    truck: (
      <g>
        <path d="M0 230h300" stroke={a} strokeWidth="2" />
        <path d="M0 250h300" stroke={b} strokeDasharray="20 14" strokeWidth="2" />
        <g transform="translate(60 150)" stroke={a} strokeWidth="2" fill="#07070C">
          <rect x="0" y="0" width="120" height="62" rx="3" />
          <path d="M120 18h34l20 22v22h-54Z" />
          <path d="M132 24h18l12 14h-30Z" fill={a} fillOpacity=".2" />
          <circle cx="26" cy="72" r="11" />
          <circle cx="98" cy="72" r="11" />
          <circle cx="152" cy="72" r="11" />
        </g>
        <path d="M30 60 L90 110 L150 70 L220 120 L290 80" {...s} stroke={b} strokeOpacity=".4" />
      </g>
    ),
    crosshair: (
      <g transform="translate(150 170)">
        {[80, 56, 30].map((r, i) => <circle key={r} r={r} {...s} stroke={i === 1 ? b : a} strokeOpacity={0.35 + i * 0.25} />)}
        <path d="M-110 0h70M40 0h70M0 -110v70M0 40v70" stroke={a} strokeWidth="2.5" />
        <circle r="4" fill={b} />
        <path d="M-80 -80l18 18M80 -80l-18 18M-80 80l18-18M80 80l-18-18" stroke={b} strokeOpacity=".6" />
      </g>
    ),
    drop: (
      <g>
        <circle cx="150" cy="200" r="110" {...s} strokeDasharray="6 8" strokeOpacity=".6" />
        <circle cx="170" cy="210" r="60" {...s} stroke={b} />
        <g transform="translate(150 70)" stroke={a} strokeWidth="2" fill="none">
          <path d="M-46 0 Q0 -46 46 0" fill={a} fillOpacity=".15" />
          <path d="M-46 0 L0 58 M46 0 L0 58 M-16 0 L0 58 M16 0 L0 58" strokeOpacity=".7" />
          <rect x="-6" y="58" width="12" height="16" fill={b} stroke="none" />
        </g>
      </g>
    ),
    runes: (
      <g transform="translate(150 175)">
        <circle r="96" {...s} strokeOpacity=".5" />
        <circle r="72" {...s} stroke={b} />
        {[...Array(12)].map((_, i) => (
          <g key={i} transform={`rotate(${i * 30}) translate(0 -84)`}>
            <path d={['M-5 -6v12M-5 -6l8 6', 'M0 -7v14M-5 -2l5 5 5-5', 'M-5 -6l10 12M5 -6l-10 12'][i % 3]} stroke={a} strokeWidth="1.6" />
          </g>
        ))}
        <path d="M0 -50 L22 30 L-36 -18 H36 L-22 30Z" fill={a} fillOpacity=".12" stroke={b} />
      </g>
    ),
    ring: (
      <g>
        <path d="M30 230 L60 130 H240 L270 230 Z" fill="#07070C" stroke={a} strokeOpacity=".7" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${42 - i * 4} ${150 + i * 26} H${258 + i * 4}`} stroke={i === 1 ? b : a} strokeWidth="3" />
        ))}
        <rect x="52" y="120" width="10" height="120" fill={a} />
        <rect x="238" y="120" width="10" height="120" fill={b} />
        {[...Array(6)].map((_, i) => <path key={i} d={`M${60 + i * 36} 40 L${90 + i * 20} 128`} stroke={i % 2 ? a : b} strokeOpacity=".25" strokeWidth="6" />)}
      </g>
    ),
    clash: (
      <g>
        {[
          [100, 170, a],
          [200, 170, b],
        ].map(([cx, cy, c], k) => (
          <g key={k} transform={`translate(${cx} ${cy})`}>
            <path
              d="M0 -70 L14 -24 L60 -40 L28 0 L66 30 L18 24 L10 70 L-12 28 L-56 50 L-30 6 L-70 -20 L-20 -22Z"
              fill={c as string}
              fillOpacity=".2"
              stroke={c as string}
              strokeWidth="2"
            />
          </g>
        ))}
        <path d="M150 60 L136 160 L162 150 L146 270" stroke="#fff" strokeWidth="3" fill="none" />
      </g>
    ),
    pitch: (
      <g stroke={a} strokeWidth="2" fill="none" strokeOpacity=".75">
        <rect x="30" y="70" width="240" height="200" rx="4" />
        <path d="M30 170h240" />
        <circle cx="150" cy="170" r="34" stroke={b} />
        <rect x="100" y="70" width="100" height="40" />
        <rect x="100" y="230" width="100" height="40" />
        <circle cx="150" cy="170" r="5" fill={b} />
      </g>
    ),
    hex: (
      <g>
        {[...Array(15)].map((_, i) => {
          const x = 40 + (i % 5) * 56 + (Math.floor(i / 5) % 2) * 28
          const y = 90 + Math.floor(i / 5) * 50
          return <path key={i} transform={`translate(${x} ${y})`} d="M0 -26 22 -13v26L0 26-22 13v-26Z" {...s} stroke={i % 2 ? a : b} strokeOpacity=".5" />
        })}
      </g>
    ),
  }

  return (
    <svg viewBox="0 0 300 340" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={`${name} artwork`}>
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} stopOpacity=".28" />
          <stop offset=".55" stopColor="#0c0c16" />
          <stop offset="1" stopColor={b} stopOpacity=".3" />
        </linearGradient>
        <radialGradient id={`sun-${uid}`}>
          <stop offset="0" stopColor={b} />
          <stop offset="1" stopColor={a} stopOpacity=".2" />
        </radialGradient>
        <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity=".04" />
        </pattern>
      </defs>
      <rect width="300" height="340" fill="#0a0a12" />
      <rect width="300" height="340" fill={`url(#bg-${uid})`} />
      <rect width="300" height="340" fill={`url(#grid-${uid})`} />
      {shapes[motif]}
    </svg>
  )
}

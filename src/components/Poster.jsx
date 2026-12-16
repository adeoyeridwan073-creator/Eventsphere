// Shared pieces of the B · Poster look.

// Two crossed marquee tapes. Purely decorative, so hidden from screen readers.
export function Tapes({ top = [], bottom = [] }) {
  const line = (words) => words.join(' ✺ ') + ' ✺ '
  return (
    <div className="tapes" aria-hidden="true">
      <div className="tape rev"><div className="track"><span>{line(top)}</span><span>{line(top)}</span></div></div>
      <div className="tape fwd"><div className="track"><span>{line(bottom)}</span><span>{line(bottom)}</span></div></div>
    </div>
  )
}

// Round sticker with text running around the edge.
export function SpinBadge({ text = 'BOOK IN A MINUTE ✺ ', id = 'badge' }) {
  const label = text.repeat(Math.max(1, Math.round(30 / text.length)))
  return (
    <div className="badge-spin" aria-hidden="true">
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <defs><path id={id} d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" /></defs>
        <circle cx="60" cy="60" r="58" fill="#D4FF3F" stroke="#0A0A0A" strokeWidth="2.5" />
        <text fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="12" fill="#0A0A0A">
          <textPath href={`#${id}`} textLength="264" lengthAdjust="spacing">{label}</textPath>
        </text>
        <circle cx="60" cy="60" r="15" fill="#0A0A0A" />
        <circle cx="60" cy="60" r="5" fill="#D4FF3F" />
      </svg>
    </div>
  )
}

// Big title where each word slams in and each letter wiggles on hover.
// Screen readers get the plain text once.
export function SlamTitle({ text, highlightLast = false }) {
  const words = String(text).split(/\s+/).filter(Boolean)
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => {
          const hl = highlightLast && words.length > 1 && i === words.length - 1
          return (
            <span key={i}>
              <span className={`slam${hl ? ' hl' : ''}`} style={{ animationDelay: `${i * 0.12}s` }}>
                {hl ? w : [...w].map((ch, j) => <span key={j} className="letter">{ch}</span>)}
              </span>
              {i < words.length - 1 ? ' ' : ''}
            </span>
          )
        })}
      </span>
    </>
  )
}

const hash = (s = '') => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }

// Generated poster art for events without an uploaded poster, one style per category.
export function PosterArt({ category = '', title = '' }) {
  const kind = String(category).toLowerCase()
  const h = hash(title)
  const word = (title.match(/\b(\d+K|\d{4}|[A-Z][a-z]+)\b/g) || ['EVENT'])[0].toUpperCase().slice(0, 8)
  const common = { viewBox: '0 0 300 400', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true, style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } }
  const label = (fill) => <text x="20" y="92" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="32" fill={fill} letterSpacing="-1">{word}</text>

  if (kind.includes('music')) return (
    <svg {...common}>
      <rect width="300" height="400" fill="#121212" />
      <g className="spin"><circle cx="210" cy="140" r="110" fill="none" stroke="#FF5C93" strokeWidth="2" strokeDasharray="4 10" /></g>
      <circle cx="210" cy="140" r="72" fill="#FF5C93" /><circle cx="210" cy="140" r="22" fill="#121212" />
      <path d="M70 330 C 70 250, 120 230, 120 170 L 120 90 L 140 90 L 140 175 C 140 240, 100 260, 100 330 Z" fill="#D4FF3F" />
      <circle cx="86" cy="335" r="30" fill="#D4FF3F" />
      <g className="float"><circle cx="44" cy="120" r="8" fill="#F1F0EA" /><rect x="50" y="70" width="4" height="50" fill="#F1F0EA" /><circle cx="250" cy="300" r="6" fill="#F1F0EA" /><rect x="255" y="262" width="3" height="38" fill="#F1F0EA" /></g>
      {label('#F1F0EA')}
    </svg>
  )
  if (kind.includes('tech') || kind.includes('workshop')) {
    const bg = kind.includes('workshop') ? '#7FC8F8' : '#D4FF3F'
    return (
      <svg {...common}>
        <rect width="300" height="400" fill={bg} />
        <path d="M0 60 H300 M0 120 H300 M0 180 H300 M0 240 H300 M60 0 V400 M120 0 V400 M180 0 V400 M240 0 V400" stroke="#0A0A0A" strokeWidth="1" opacity="0.25" />
        <path d="M95 110 L40 175 L95 240" fill="none" stroke="#0A0A0A" strokeWidth="22" />
        <path d="M205 110 L260 175 L205 240" fill="none" stroke="#0A0A0A" strokeWidth="22" />
        <rect x="138" y="96" width="24" height="158" fill="#0A0A0A" transform="rotate(18 150 175)" />
        <rect className="pulse" x="120" y="282" width="60" height="14" fill="#0A0A0A" />
        {label('#0A0A0A')}
      </svg>
    )
  }
  if (kind.includes('sport')) return (
    <svg {...common}>
      <rect width="300" height="400" fill="#7FC8F8" />
      <circle cx="220" cy="110" r="54" fill="#FFB21A" stroke="#0A0A0A" strokeWidth="3" />
      <g className="wave"><path d="M-20 250 q 30 -18 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 V400 H-20 Z" fill="#1E3A8A" /></g>
      <g className="wave" style={{ animationDuration: '3s' }}><path d="M-20 290 q 30 -14 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 V400 H-20 Z" fill="#0A0A0A" /></g>
      <path d="M40 250 C 90 200, 60 150, 120 120 S 170 70, 150 60" fill="none" stroke="#0A0A0A" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" />
      <rect x="146" y="40" width="5" height="96" fill="#0A0A0A" />
      <g className="float"><rect x="151" y="40" width="48" height="32" fill="#F1F0EA" stroke="#0A0A0A" strokeWidth="3" /><rect x="151" y="40" width="12" height="8" fill="#0A0A0A" /><rect x="175" y="40" width="12" height="8" fill="#0A0A0A" /><rect x="163" y="48" width="12" height="8" fill="#0A0A0A" /><rect x="187" y="48" width="12" height="8" fill="#0A0A0A" /><rect x="151" y="56" width="12" height="8" fill="#0A0A0A" /><rect x="175" y="56" width="12" height="8" fill="#0A0A0A" /></g>
      {label('#0A0A0A')}
    </svg>
  )
  if (kind.includes('movie') || kind.includes('film')) return (
    <svg {...common}>
      <rect width="300" height="400" fill="#14213D" />
      <circle cx="210" cy="86" r="42" fill="#F1F0EA" /><circle cx="226" cy="78" r="38" fill="#14213D" />
      <path className="beam" d="M24 170 L300 66 L300 236 Z" fill="#FFF6C8" />
      <rect x="10" y="156" width="34" height="28" fill="#0A0A0A" stroke="#D4FF3F" strokeWidth="2" />
      <path d="M0 280 H300 V400 H0 Z" fill="#0A0A0A" />
      <g fill="#FFB21A">{[30, 80, 140, 200, 260].map((x, i) => <circle key={x} className="twinkle" cx={x} cy={274 - (i % 2) * 6} r="3" style={{ animationDelay: `${i * 0.4}s` }} />)}</g>
      <path d="M0 300 q 37 -9 75 0 t 75 0 t 75 0 t 75 0" fill="none" stroke="#3A5A9B" strokeWidth="3" />
      {label('#F1F0EA')}
    </svg>
  )
  if (kind.includes('business') || kind.includes('startup')) return (
    <svg {...common}>
      <rect width="300" height="400" fill="#FFB21A" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} className="float" x={30 + i * 50} y={300 - (i + 1) * 40} width="36" height={(i + 1) * 40 + 100} fill={i === 4 ? '#D4FF3F' : '#0A0A0A'} stroke="#0A0A0A" strokeWidth="3" style={{ animationDelay: `${i * 0.25}s` }} />)}
      <path d="M30 250 L250 90" stroke="#FF5C93" strokeWidth="8" strokeLinecap="round" />
      <path d="M232 84 L258 86 L250 110" fill="none" stroke="#FF5C93" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      {label('#0A0A0A')}
    </svg>
  )
  // Anything else: bold circles in a colour picked from the title
  const palettes = [['#FF5C93', '#D4FF3F'], ['#7FC8F8', '#FFB21A'], ['#D4FF3F', '#FF5C93'], ['#F1F0EA', '#7FC8F8']]
  const [bg, fg] = palettes[h % palettes.length]
  return (
    <svg {...common}>
      <rect width="300" height="400" fill={bg} />
      <g className="spin"><circle cx="150" cy="190" r="120" fill="none" stroke="#0A0A0A" strokeWidth="3" strokeDasharray="6 12" /></g>
      <circle cx="150" cy="190" r="80" fill={fg} stroke="#0A0A0A" strokeWidth="3" />
      <circle className="float" cx="150" cy="190" r="28" fill="#0A0A0A" />
      {label('#0A0A0A')}
    </svg>
  )
}

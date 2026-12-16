// Date and display helpers shared by the pages.

// Dates and times are shown in the event's own time zone (e.g. Africa/Lagos), so someone
// browsing from abroad still sees the time printed on the poster.
const DEFAULT_TZ = 'Africa/Lagos'
const tzOpt = (tz) => ({ timeZone: tz || DEFAULT_TZ })

export const fmtDate = (iso, opts = {}, tz) =>
  new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', ...tzOpt(tz), ...opts })

export const fmtTime = (iso, tz) =>
  new Date(iso).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', ...tzOpt(tz) })

export const tzName = (iso, tz) =>
  new Intl.DateTimeFormat('en-NG', { timeZoneName: 'short', ...tzOpt(tz) }).formatToParts(new Date(iso)).find((p) => p.type === 'timeZoneName')?.value || ''

export const fmtRange = (start, end, tz) => {
  const sameDay = fmtDate(start, {}, tz) === fmtDate(end, {}, tz)
  return sameDay
    ? `${fmtDate(start, {}, tz)} · ${fmtTime(start, tz)} – ${fmtTime(end, tz)} ${tzName(start, tz)}`
    : `${fmtDate(start, {}, tz)} ${fmtTime(start, tz)} – ${fmtDate(end, {}, tz)} ${fmtTime(end, tz)} ${tzName(start, tz)}`
}

export const monthDay = (iso, tz) => ({
  mon: new Date(iso).toLocaleDateString('en-NG', { month: 'short', ...tzOpt(tz) }).toUpperCase(),
  day: new Date(iso).toLocaleDateString('en-NG', { day: '2-digit', ...tzOpt(tz) }),
})

// Money: the API sends whole kobo (₦1 = 100 kobo).
export const naira = (kobo) => {
  const n = Number(kobo || 0) / 100
  return '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
}
export const priceLabel = (min, max) => {
  if (min == null) return ''
  if (!max) return 'Free'
  if (!min) return `Free – ${naira(max)}`
  return min === max ? naira(min) : `From ${naira(min)}`
}
export const toKobo = (nairaValue) => Math.round(Number(String(nairaValue).replace(/[^0-9.]/g, '') || 0) * 100)

// One banner colour per category, from the design palette.
const TONES = ['#1E3A5F', '#B4532A', '#2F5D50', '#5B3E7A', '#0B1324', '#8A4B12', '#3A4A66']
export const toneFor = (key = '') => {
  let h = 0
  for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

export const place = (ev) => (ev.mode === 'online' ? 'Online' : [ev.venue_name, ev.city].filter(Boolean).join(' · '))

export const spotsLabel = (ev) => {
  if (ev.spots_left === 0) return 'Full'
  if (ev.spots_left <= Math.max(10, ev.capacity * 0.1)) return `${ev.spots_left} spots left`
  return `${ev.spots_left} of ${ev.capacity} spots left`
}

// For <input type="datetime-local">: ISO → "YYYY-MM-DDTHH:mm" in the browser's time, and back.
export const toLocalInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null)

export const STATUS_LABEL = {
  draft: 'Draft',
  pending: 'Waiting for approval',
  published: 'Published',
  rejected: 'Needs changes',
  cancelled: 'Cancelled',
}

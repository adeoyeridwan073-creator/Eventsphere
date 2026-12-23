import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import jsQR from 'jsqr'
import { api } from '../api.js'
import { fmtDate, fmtTime } from '../format.js'

// What the big result panel says for each answer from the server.
const LOOK = {
  admitted: { word: 'Admit', tone: 'ok' },
  already: { word: 'Already in', tone: 'warn' },
  cancelled: { word: 'Cancelled', tone: 'bad' },
  wrong: { word: 'Wrong event', tone: 'bad' },
  invalid: { word: 'Not valid', tone: 'bad' },
}
const SAME_CODE_PAUSE = 3000 // ignore the same QR held in front of the camera
const SHOW_RESULT_FOR = 2200

export default function CheckIn() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [canUndo, setCanUndo] = useState(false) // the organizer can; door staff can't
  const [result, setResult] = useState(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [camera, setCamera] = useState('off') // off | starting | on | blocked | none
  const [sound, setSound] = useState(true)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const lastRef = useRef({ code: '', at: 0 })
  const busyRef = useRef(false)
  const soundRef = useRef(true)
  soundRef.current = sound

  const load = useCallback(() => {
    api(`/events/${slug}/checkin/`).then((d) => { setStats(d.stats); setRecent(d.recent); setCanUndo(d.can_undo) }).catch((e) => setError(e.message))
  }, [slug])

  useEffect(() => {
    api(`/events/${slug}/`).then(setEvent).catch((e) => setError(e.message))
    load()
    // Other door phones may be scanning too, so refresh the counts now and then.
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  }, [slug, load])

  const submit = useCallback(async (code) => {
    const clean = String(code || '').trim()
    if (!clean || busyRef.current) return
    const now = Date.now()
    if (clean === lastRef.current.code && now - lastRef.current.at < SAME_CODE_PAUSE) return
    lastRef.current = { code: clean, at: now }
    busyRef.current = true
    setBusy(true)
    try {
      const r = await api(`/events/${slug}/checkin/`, { method: 'POST', body: { code: clean } })
      setResult({ ...r, at: Date.now() })
      setStats(r.stats)
      feedback(r.result, soundRef.current)
      if (r.result === 'admitted') {
        setRecent((list) => [{ name: r.name, ticket_type: r.ticket_type, ticket_code: r.ticket_code, checked_in_at: r.checked_in_at }, ...list].slice(0, 20))
      }
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [slug])

  // Clear the big result after a moment so the door person sees the camera is ready again.
  useEffect(() => {
    if (!result) return
    const id = setTimeout(() => setResult((r) => (r && Date.now() - r.at >= SHOW_RESULT_FOR - 50 ? null : r)), SHOW_RESULT_FOR)
    return () => clearTimeout(id)
  }, [result])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCamera('off')
  }, [])

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setCamera('none'); return }
    setCamera('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      streamRef.current = stream
      const v = videoRef.current
      v.srcObject = stream
      await v.play()
      setCamera('on')
    } catch (e) {
      setCamera(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'blocked' : 'none')
    }
  }

  useEffect(() => stopCamera, [stopCamera])

  // Read QR codes from the video a few times a second.
  useEffect(() => {
    if (camera !== 'on') return
    const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    let stopped = false
    const tick = async () => {
      if (stopped) return
      const v = videoRef.current
      if (v && v.readyState >= 2 && !busyRef.current) {
        try {
          let value = null
          if (detector) {
            const found = await detector.detect(v)
            value = found[0]?.rawValue
          } else {
            const w = 480
            const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360
            canvas.width = w; canvas.height = h
            ctx.drawImage(v, 0, 0, w, h)
            value = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data
          }
          if (value) submit(value)
        } catch { /* a bad frame; try the next one */ }
      }
      if (!stopped) setTimeout(tick, 180)
    }
    tick()
    return () => { stopped = true }
  }, [camera, submit])

  const undo = async (code) => {
    try {
      const r = await api(`/events/${slug}/checkin/undo/`, { method: 'POST', body: { code } })
      setStats(r.stats)
      setRecent((list) => list.filter((x) => x.ticket_code !== code))
      setResult(null)
      lastRef.current = { code: '', at: 0 }
    } catch (e) { setError(e.message) }
  }

  const onType = (e) => {
    e.preventDefault()
    lastRef.current = { code: '', at: 0 } // typing the same code again is on purpose
    submit(typed)
    setTyped('')
  }

  if (error && !event) return <div className="wrap"><div className="alert alert-err" style={{ margin: '40px 0' }}>{error}</div></div>
  if (!event || !stats) return <div className="spinner">Opening the door…</div>

  const tz = event.timezone
  const pct = stats.total ? Math.round((stats.checked_in / stats.total) * 100) : 0
  const look = result && LOOK[result.result]
  const closed = event.status !== 'published'

  return (
    <div className="wrap door">
      <div className="door-head">
        <div style={{ minWidth: 0 }}>
          <Link to={canUndo ? '/organizer' : '/door'} className="small" style={{ color: 'var(--ink)', fontWeight: 800 }}>{canUndo ? '← Dashboard' : '← Door'}</Link>
          <h1>{event.title}</h1>
          <div className="small" style={{ color: 'var(--ink)' }}>{fmtDate(event.start_time, {}, tz)} · doors {fmtTime(event.start_time, tz)} · {event.venue_name || 'Online'}</div>
        </div>
        <div className="door-count" aria-live="polite">
          <strong>{stats.checked_in}<span>/{stats.total}</span></strong>
          <small>Checked in · {pct}%</small>
          <div className="meter" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
        </div>
      </div>

      {stats.by_type.length > 1 && (
        <div className="door-types">
          {stats.by_type.map((t) => <span key={t.id} className="status status-draft">{t.name} {t.checked_in}/{t.total}</span>)}
        </div>
      )}

      {closed && <div className="alert alert-err">Check-in is closed: this event is {event.status}.</div>}
      {error && event && <div className="alert alert-err" role="alert">{error}</div>}

      <div className="door-grid">
        <section className="door-scan" aria-label="Scanner">
          <div className={`viewfinder${camera === 'on' ? ' live' : ''}`}>
            <video ref={videoRef} playsInline muted aria-hidden="true" />
            {camera === 'on' && <><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" /><span className="scanline" /></>}
            {camera !== 'on' && (
              <div className="viewfinder-msg">
                {camera === 'blocked' && <p>The camera is blocked. Allow camera access for this site in your browser settings, then try again.</p>}
                {camera === 'none' && <p>No camera here, or this page isn't on https. You can still type codes below.</p>}
                {camera === 'off' && <p>Point the camera at the QR code on each ticket.</p>}
                <button className="btn btn-primary btn-big" onClick={startCamera} disabled={closed || camera === 'starting'}>
                  {camera === 'starting' ? 'Starting camera…' : 'Start camera'}
                </button>
              </div>
            )}

            {look && (
              <div className={`door-result ${look.tone}`} role="status">
                <div className="door-word">{look.word}</div>
                {result.name && <div className="door-name">{result.name}</div>}
                {result.ticket_type && <div className="door-type">{result.ticket_type} · {result.ticket_code}</div>}
                {result.result === 'already' && (
                  <div className="door-note">at {fmtTime(result.checked_in_at, tz)}{result.by ? ` by ${result.by}` : ''}</div>
                )}
                {['invalid', 'wrong', 'cancelled'].includes(result.result) && <div className="door-note">{result.message}</div>}
                {canUndo && result.result === 'admitted' && (
                  <button className="btn btn-sm" onClick={() => undo(result.ticket_code)}>Undo</button>
                )}
              </div>
            )}
          </div>

          <div className="actions" style={{ justifyContent: 'space-between' }}>
            {camera === 'on' ? <button className="btn btn-ghost btn-sm" onClick={stopCamera}>Stop camera</button> : <span />}
            <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)', fontWeight: 800 }}>
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Beep on scan
            </label>
          </div>

          <form className="search" onSubmit={onType} style={{ boxShadow: '4px 4px 0 var(--ink)' }}>
            <label>
              <span>Type a ticket code</span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="ES-7K2Q-91F4" autoCapitalize="characters" autoComplete="off" disabled={closed} />
            </label>
            <button type="submit" disabled={closed || busy || !typed.trim()}>Check in</button>
          </form>
        </section>

        <section aria-labelledby="recent-h">
          <h2 id="recent-h" style={{ fontSize: 28, marginBottom: 12 }}>Just in</h2>
          {recent.length === 0 ? (
            <div className="empty">Nobody yet. Scans show up here.</div>
          ) : (
            <ol className="door-recent">
              {recent.map((r) => (
                <li key={r.ticket_code}>
                  <b>{fmtTime(r.checked_in_at, tz)}</b>
                  <span><strong>{r.name}</strong><small>{r.ticket_type} · {r.ticket_code}</small></span>
                  {canUndo && <button className="btn btn-ghost btn-sm" onClick={() => undo(r.ticket_code)} aria-label={`Undo check-in for ${r.name}`} disabled={closed}>Undo</button>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}

// A short beep and a buzz: high for good, double low for problems.
let audio
function feedback(result, withSound) {
  const good = result === 'admitted'
  try { navigator.vibrate?.(good ? 80 : [120, 80, 120]) } catch { /* not supported */ }
  if (!withSound) return
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    const beeps = good ? [[880, 0]] : result === 'already' ? [[520, 0], [520, 0.18]] : [[220, 0], [220, 0.2]]
    for (const [freq, delay] of beeps) {
      const o = audio.createOscillator(); const g = audio.createGain()
      o.frequency.value = freq; o.type = good ? 'sine' : 'square'
      g.gain.setValueAtTime(0.0001, audio.currentTime + delay)
      g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + delay + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + delay + 0.15)
      o.connect(g).connect(audio.destination)
      o.start(audio.currentTime + delay); o.stop(audio.currentTime + delay + 0.16)
    }
  } catch { /* no audio */ }
}

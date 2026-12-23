import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, qs } from '../api.js'
import EventCard from '../components/EventCard.jsx'
import { SpinBadge, Tapes } from '../components/Poster.jsx'

const WHEN = {
  any: () => ({}),
  weekend: () => {
    const now = new Date()
    const sat = new Date(now); sat.setDate(now.getDate() + (now.getDay() === 0 ? -1 : 6 - now.getDay())); sat.setHours(0, 0, 0, 0)
    const mon = new Date(sat); mon.setDate(sat.getDate() + 2)
    return { starts_after: (sat < now ? now : sat).toISOString(), starts_before: mon.toISOString() }
  },
  month: () => {
    const end = new Date(); end.setDate(end.getDate() + 30)
    return { starts_before: end.toISOString() }
  },
}

export default function Home() {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ q: params.get('q') || '', city: params.get('city') || '', when: params.get('when') || 'any' })

  const category = params.get('category') || ''
  const page = Number(params.get('page') || 1)

  useEffect(() => { api('/categories/', { auth: false }).then(setCategories).catch(() => {}) }, [])

  useEffect(() => {
    const q = params.get('q') || '', city = params.get('city') || '', when = params.get('when') || 'any'
    const isOnline = city.trim().toLowerCase() === 'online'
    setError('')
    api(`/events/${qs({
      search: q, category, page,
      city: isOnline ? '' : city, mode: isOnline ? 'online' : '',
      ...(WHEN[when] || WHEN.any)(),
    })}`, { auth: false })
      .then(setData)
      .catch((e) => setError(e.message))
  }, [params, category, page])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const onSearch = (e) => {
    e.preventDefault()
    update({ q: form.q.trim(), city: form.city.trim(), when: form.when === 'any' ? '' : form.when })
  }

  const filtering = Boolean(params.get('q') || category || params.get('city') || params.get('when'))
  const results = data?.results || []
  const isMovie = (ev) => /movie|film/i.test(ev.category?.name || '')
  // On the plain home page, movies get their own dark row; when filtering, everything shows together.
  const featured = filtering ? results : results.filter((ev) => !isMovie(ev))
  const movies = filtering ? [] : results.filter(isMovie)
  const soon = results.slice(0, 3)
  const cities = [...new Set(results.map((ev) => (ev.mode === 'online' ? 'Online' : ev.city)).filter(Boolean))]

  return (
    <>
      <section className="hero">
        <div className="halftone" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-badge hide-sm"><SpinBadge text="TICKETS IN NAIRA ✺ " id="home-badge" /></div>
          <div className="hero-top">
            <h1>
              <span className="sr-only">Go out more</span>
              <span aria-hidden="true">
                <span className="slam"><L t="Go" /></span>{' '}
                <span className="slam" style={{ animationDelay: '.12s' }}><L t="out" /></span><br />
                <span className="slam" style={{ animationDelay: '.24s' }}><L t="more" /></span><span className="hero-dot" />
              </span>
            </h1>
            {soon.length > 0 && (
              <div className="week">
                <div className="week-head"><span>Coming up</span><span>{soon.length} picks</span></div>
                <ol>
                  {soon.map((ev) => (
                    <li key={ev.id}>
                      <b>{new Date(ev.start_time).toLocaleDateString('en-NG', { weekday: 'short', timeZone: ev.timezone || 'Africa/Lagos' }).toUpperCase()}</b>
                      <Link to={`/events/${ev.slug}`}>{ev.title}</Link>
                    </li>
                  ))}
                </ol>
                <div className="week-foot">Book in a minute ✺ Pay with Paystack</div>
              </div>
            )}
          </div>

          <div className="hero-bottom">
            <p className="rise d5">Concerts, talks, races, movie nights and workshops in Lagos, Abuja, Port Harcourt and online. Your ticket lands in your inbox.</p>
            <form className="search rise d6" role="search" onSubmit={onSearch}>
              <label><span>What</span>
                <input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Search events" />
              </label>
              <label><span>Where</span>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City or Online" />
              </label>
              <label><span>When</span>
                <select value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })}>
                  <option value="any">Any date</option>
                  <option value="weekend">This weekend</option>
                  <option value="month">Next 30 days</option>
                </select>
              </label>
              <button type="submit">Find it</button>
            </form>
          </div>
        </div>
      </section>

      <Tapes
        top={cities.length ? cities : ['Lagos', 'Abuja', 'Port Harcourt', 'Ibadan', 'Online']}
        bottom={['Concerts', 'Talks', 'Races', 'Workshops', 'Pitch nights', 'Movie nights', 'Jazz']}
      />

      <div className="catbar">
        <div className="wrap" role="group" aria-label="Categories">
          <button type="button" className="chip" aria-pressed={!category} onClick={() => update({ category: '' })}>All</button>
          {categories.map((c) => (
            <button key={c.id} type="button" className="chip" aria-pressed={category === c.slug} onClick={() => update({ category: c.slug })}>{c.name}</button>
          ))}
        </div>
      </div>

      <section className="section" id="events">
        <div className="wrap">
          <div className="section-head">
            <h2>{filtering ? 'Matching events' : 'Upcoming'}</h2>
            {data && <span className="count">{data.count} event{data.count === 1 ? '' : 's'}</span>}
          </div>

          {error && <div className="alert alert-err">Couldn't load events: {error}</div>}
          {!data && !error && <div className="spinner">Loading events…</div>}
          {data && results.length === 0 && (
            <div className="empty">No events match that yet. Try another search or category.</div>
          )}
          {featured.length > 0 && (
            <div className="grid">{featured.map((ev, i) => <EventCard key={ev.id} event={ev} index={i} dark={i % 3 === 1} />)}</div>
          )}
        </div>
      </section>

      {movies.length > 0 && (
        <section className="movies" aria-labelledby="movies-h">
          <div className="film-strip" aria-hidden="true" />
          <div className="movies-body">
            <div className="wrap">
              <div className="section-head">
                <h2 id="movies-h">Movie nights <span style={{ color: 'var(--lime)' }}>✺</span></h2>
                <span className="count">Screenings, open-air and late shows</span>
              </div>
              <div className="grid">{movies.map((ev, i) => <EventCard key={ev.id} event={ev} index={i} />)}</div>
            </div>
          </div>
          <div className="film-strip" aria-hidden="true" />
        </section>
      )}

      {data && (data.next || data.previous) && (
        <div className="wrap actions" style={{ justifyContent: 'center', margin: '8px auto 40px' }}>
          <button className="btn btn-ghost" disabled={!data.previous} onClick={() => update({ page: page - 1 > 1 ? page - 1 : '' })}>Previous</button>
          <button className="btn btn-ghost" disabled={!data.next} onClick={() => update({ page: page + 1 })}>Next</button>
        </div>
      )}

      <section className="wrap" style={{ padding: '32px 32px 80px' }}>
        <div className="band">
          <div style={{ flex: '1 1 420px' }}>
            <h2>Hosting something? Put it on a poster.</h2>
            <p>Create your event, upload your poster, set ticket prices in naira and watch the sales come in from one dashboard.</p>
          </div>
          <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <ul className="ticks">
              {['Free to list', 'Paid out through Paystack', 'Attendee list you can export'].map((t) => <li key={t}>{t}</li>)}
            </ul>
            <Link to="/signup?role=organizer" className="btn btn-dark btn-big" style={{ alignSelf: 'flex-start' }}>Start organizing</Link>
          </div>
        </div>
      </section>
    </>
  )
}

// One word whose letters wiggle on hover.
const L = ({ t }) => [...t].map((ch, i) => <span key={i} className="letter">{ch}</span>)

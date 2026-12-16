import { Link } from 'react-router-dom'
import { monthDay, priceLabel, spotsLabel } from '../format.js'
import { PosterArt } from './Poster.jsx'

const weekday = (iso, tz) =>
  new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', timeZone: tz || 'Africa/Lagos' }).toUpperCase()

// A poster-shaped card. The organizer's uploaded poster fills it; without one we draw art for the category.
export default function EventCard({ event, index = 0, dark = false }) {
  const { mon, day } = monthDay(event.start_time, event.timezone)
  const where = event.mode === 'online' ? 'Online' : event.city || event.venue_name
  const meta = [event.category?.name, where, spotsLabel(event).replace(' spots', '')].filter(Boolean).join(' · ')
  const price = priceLabel(event.min_price, event.max_price) || 'Free'
  return (
    <Link
      to={`/events/${event.slug}`}
      className={`pcard${event.poster ? ' has-poster' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 0.08}s` }}
      aria-label={`${event.title}, ${mon} ${day}, ${where}, ${price}`}
    >
      {event.poster
        ? <div className="pcard-art" style={{ backgroundImage: `url(${event.poster})` }} />
        : <PosterArt category={event.category?.name} title={event.title} />}
      <span className="pcard-price">{price}</span>
      <span className="pcard-date">{mon} {day} · {weekday(event.start_time, event.timezone)}</span>
      <div className={`pcard-label${dark ? ' dark' : ''}`}>
        <div className="pcard-meta">{meta}</div>
        <div className="pcard-title"><span>{event.title}</span><span className="pcard-go" aria-hidden="true">→</span></div>
      </div>
    </Link>
  )
}

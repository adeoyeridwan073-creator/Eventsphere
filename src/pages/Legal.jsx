import { Link } from 'react-router-dom'
import { CONTACT_EMAIL, CONTACT_PHONE, phoneHref } from '../contact.js'

const Contact = () => {
  const email = CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  const phone = CONTACT_PHONE && <a href={phoneHref(CONTACT_PHONE)}>{CONTACT_PHONE}</a>
  if (email && phone) return <>{email} or {phone}</>
  return email || phone || <>the EventSphere team</>
}

function Page({ title, children }) {
  return (
    <div className="wrap legal">
      <div className="page-head"><h1>{title}</h1></div>
      <p className="small">Last updated 23 December 2026</p>
      {children}
    </div>
  )
}

export function Privacy() {
  return (
    <Page title="Privacy">
      <h2>What we collect</h2>
      <ul>
        <li><b>Your account:</b> name, phone number, email address, password and whether you attend or host events.</li>
        <li><b>Your bookings:</b> tickets, orders, waitlists and when you checked in at the door.</li>
        <li><b>If you host:</b> your event details and payout account. We keep the last 4 digits of the account number; Paystack holds the rest.</li>
      </ul>
      <p>We never see or store your card details. You enter those on Paystack's own page.</p>
      <h2>How we use it</h2>
      <p>To run your account, issue tickets, take payments, send refunds, email you about your bookings and keep the site safe.</p>
      <h2>Who sees it</h2>
      <ul>
        <li><b>Event organizers</b> see the name, email, ticket and check-in time of people who book their events.</li>
        <li><b>Paystack</b> processes payments, refunds and payouts.</li>
        <li><b>Companies that host our site and send our email</b> handle data for us.</li>
      </ul>
      <h2>On your device</h2>
      <p>We save a sign-in token in your browser so you stay signed in. Signing out removes it.</p>
      <h2>Your choices</h2>
      <p>You can ask for a copy of your data, or ask us to correct or delete it, by contacting <Contact />. We may need to keep some payment records where the law requires it. You can also complain to the Nigeria Data Protection Commission.</p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page title="Terms">
      <h2>What EventSphere does</h2>
      <p>EventSphere lets organizers list events and sell tickets. The organizer, not EventSphere, runs the event and is responsible for it.</p>
      <h2>Your account</h2>
      <p>Give accurate details, keep your password private and don't use someone else's account.</p>
      <h2>Tickets</h2>
      <p>Each ticket has its own code and gets one person in. Don't share a picture of it: the first person to scan it is the one admitted. Refunds follow our <Link to="/refunds">refund policy</Link>.</p>
      <h2>If you host events</h2>
      <ul>
        <li>Describe your event honestly, and only list events you have the right to run.</li>
        <li>We review events before they go live and can send back or remove any that break these terms.</li>
        <li>Ticket money is paid to your linked bank account through Paystack, less Paystack's fees and any EventSphere fee shown on your Payouts page.</li>
        <li>Use attendee details only to run your event.</li>
      </ul>
      <h2>What isn't allowed</h2>
      <p>Fake events, fraud, anything illegal, and attempts to break or misuse the site. We can close accounts that do this.</p>
      <h2>Law and contact</h2>
      <p>These terms follow the laws of Nigeria, and nothing here takes away rights the law gives you. Questions? Contact <Contact />.</p>
    </Page>
  )
}

export function Refunds() {
  return (
    <Page title="Refunds">
      <h2>If the event is cancelled</h2>
      <p>You get a full refund of what you paid, and an email to tell you.</p>
      <h2>If you can't make it</h2>
      <p>You can give back a free ticket yourself in <Link to="/tickets">My tickets</Link>. For a paid ticket, ask the organizer: whether to refund it is their decision, unless the law says otherwise.</p>
      <h2>If you paid but got no ticket</h2>
      <p>If the seats were gone by the time your payment arrived, you get a full refund.</p>
      <h2>How long it takes</h2>
      <p>Refunds go back through Paystack and usually arrive within a few working days. Your bank may take longer.</p>
      <h2>Need help?</h2>
      <p>Contact <Contact /> with your order number, which starts with ESO.</p>
    </Page>
  )
}

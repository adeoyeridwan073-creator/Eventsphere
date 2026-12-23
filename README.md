# EventSphere (React app)

The website for EventSphere: browse and search events, sign up, register, see your QR tickets, and for organizers and admins, create, approve and manage events.

**Stack:** React 18, React Router 7, Vite. Talks to the Django API in the `Eventsphere-backend` folder.

> Needs **Node.js 20.19 or newer** (or 22.12+), because Vite 8 does. Check with `node -v`.

## Run it locally

1. Start the backend first (see its README). It should be running at http://127.0.0.1:8000.
2. Then here:

   ```bash
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

While developing, Vite forwards every `/api/...` call to Django on port 8000, so you don't need any settings. Sign in with the demo accounts from the backend README (for example `attendee@eventsphere.test` / `EventSphere#2026`).

## Build for production

```bash
cp .env.example .env      # set VITE_API_URL to your API's address
npm run build             # the site is written to dist/
```

## Pages

| Address | Page | Who |
|---|---|---|
| `/` | Search, category filters, upcoming events | everyone |
| `/events/:slug` | Event details, ticket picker, promo codes, waitlist and checkout | everyone |
| `/checkout/complete` | Where Paystack sends buyers back: confirms the order and shows the receipt | signed in |
| `/checkout/test-payment` | Test payment page (only when the API runs with `PAYSTACK_FAKE=1`) | signed in |
| `/login`, `/signup` | Sign in / create an account (attend or host) | everyone |
| `/forgot-password`, `/reset-password` | Ask for a reset link / choose a new password from the emailed link | everyone |
| `/privacy`, `/terms`, `/refunds` | Site policies | everyone |
| `/tickets` | Your tickets with QR codes, plus the waitlists you're on | signed in |
| `/organizer` | Your numbers and events: edit, submit, cancel | organizers |
| `/organizer/events/new` | Create an event, with poster and ticket types | organizers |
| `/organizer/events/:slug/edit` | Edit an event | organizers |
| `/organizer/payouts` | Link the bank account ticket money is paid to | organizers |
| `/organizer/events/:slug/report` | Sales report, orders, refunds and CSV | organizers |
| `/organizer/events/:slug/promos` | Make and manage promo codes | organizers |
| `/organizer/events/:slug/checkin` | Door check-in: scan QR codes with the camera or type codes | organizers |
| `/organizer/events/:slug/attendees` | Attendee list with search and CSV export, waitlist and email attendees | organizers |
| `/organizer/events/:slug/staff` | Make one-time codes for door staff, see who joined, remove them | organizers |
| `/door` | Use a staff code; events you can scan for | signed in |
| `/admin` | Platform numbers and events waiting for approval | admins |

## Where things are

```
src/
  api.js          fetch wrapper: adds the token, refreshes it when it expires, readable errors
  auth.jsx        signed-in user, login, signup, logout
  format.js       dates in the event's time zone, naira prices, places, colours
  styles.css      the B · Poster design: paper, black ink, lime, hard shadows, motion
  components/     Layout (header, footer), EventCard (poster cards), Poster (tapes, stickers, generated art), RequireAuth
  pages/          one file per page above
```

Prices come from the API in kobo; `naira()` in `format.js` shows them as ₦. The app never sees card details: paid checkouts go to Paystack's own page.

## Check-in on a phone

Phone browsers only allow the camera on https pages. To scan with your phone on the same Wi-Fi:

1. Run the Django server as usual.
2. Run `npm run dev:phone`. It prints a `Network: https://192.168.x.x:5173` address.
3. Open that address on your phone. You'll see a certificate warning because the certificate is self-made for development: choose to continue.
4. Sign in as the organizer, open Dashboard → Check-in, and tap Start camera.

On your computer, `npm run dev` with `http://localhost:5173` works with the laptop camera, because browsers treat localhost as safe.

`src/safety.js` holds two small guards: `csvCell()` stops names like `=HYPERLINK(...)` running as formulas when an organizer opens a CSV export, and `safeNext()` only follows `?next=` links that stay on this site.

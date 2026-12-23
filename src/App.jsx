import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import Home from './pages/Home.jsx'
import EventDetail from './pages/EventDetail.jsx'
import Login from './pages/Login.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Signup from './pages/Signup.jsx'
import MyTickets from './pages/MyTickets.jsx'
import OrganizerDashboard from './pages/OrganizerDashboard.jsx'
import EventForm from './pages/EventForm.jsx'
import Attendees from './pages/Attendees.jsx'
import Door from './pages/Door.jsx'
import DoorStaff from './pages/DoorStaff.jsx'
import CheckIn from './pages/CheckIn.jsx'
import Promos from './pages/Promos.jsx'
import Payouts from './pages/Payouts.jsx'
import Report from './pages/Report.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import CheckoutComplete from './pages/CheckoutComplete.jsx'
import TestPayment from './pages/TestPayment.jsx'
import { Privacy, Refunds, Terms } from './pages/Legal.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="events/:slug" element={<EventDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="signup" element={<Signup />} />
        <Route path="tickets" element={<RequireAuth><MyTickets /></RequireAuth>} />
        <Route path="checkout/complete" element={<RequireAuth><CheckoutComplete /></RequireAuth>} />
        <Route path="checkout/test-payment" element={<RequireAuth><TestPayment /></RequireAuth>} />
        <Route path="organizer" element={<RequireAuth role="organizer"><OrganizerDashboard /></RequireAuth>} />
        <Route path="organizer/events/new" element={<RequireAuth role="organizer"><EventForm key="new" /></RequireAuth>} />
        <Route path="organizer/events/:slug/edit" element={<RequireAuth role="organizer"><EventForm key="edit" /></RequireAuth>} />
        <Route path="organizer/events/:slug/attendees" element={<RequireAuth role="organizer"><Attendees /></RequireAuth>} />
        <Route path="organizer/events/:slug/staff" element={<RequireAuth role="organizer"><DoorStaff /></RequireAuth>} />
        <Route path="door" element={<RequireAuth><Door /></RequireAuth>} />
        <Route path="organizer/payouts" element={<RequireAuth role="organizer"><Payouts /></RequireAuth>} />
        <Route path="organizer/events/:slug/report" element={<RequireAuth role="organizer"><Report /></RequireAuth>} />
        <Route path="organizer/events/:slug/promos" element={<RequireAuth role="organizer"><Promos /></RequireAuth>} />
        <Route path="organizer/events/:slug/checkin" element={<RequireAuth><CheckIn /></RequireAuth>} />
        <Route path="admin" element={<RequireAuth role="admin"><AdminDashboard /></RequireAuth>} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="refunds" element={<Refunds />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

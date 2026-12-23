// Public support details, set in .env (or on the website's host). Anything left empty stays hidden.
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || '').trim()
export const CONTACT_PHONE = (import.meta.env.VITE_CONTACT_PHONE || '').trim()
// "0803 123 4567" → tel:+2348031234567, so tapping it works from abroad too.
export const phoneHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '').replace(/^0(?=\d{10}$)/, '+234')}`

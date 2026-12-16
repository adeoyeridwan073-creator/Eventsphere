// Small guards used across the app.

// A spreadsheet cell that can't run as a formula. Excel and Google Sheets treat text starting
// with = + - @ (or a tab/carriage return) as a formula, so a buyer named =HYPERLINK(...) could
// run something when an organizer opens the CSV. Prefixing a quote keeps it as plain text.
export function csvCell(value) {
  let s = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

// Only follow ?next= when it's a path inside this site: "/tickets" yes, "//evil.com",
// "/\\evil.com" or "https://evil.com" no.
export function safeNext(next) {
  if (!next || typeof next !== 'string') return null
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null
  if (/[\u0000-\u001f]/.test(next)) return null
  return next
}

import { addCalendarEvent, calendarConfigured } from './googleCalendar.js'
import { sendWhatsApp, whatsappConfigured } from './whatsappAlert.js'

/*
 * Tells us about a new enquiry: a WhatsApp message to our own number and a
 * call-back in the calendar. Runs after the enquiry is saved, so a failure
 * here is logged and never loses anything. Setup: LEADS.md.
 */
const IST_OFFSET = 330 * 60 * 1000
const formatIST = (d) => d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/* About an hour after the enquiry, on a quarter hour; 10:00 the next working
   hour when it comes in at night. */
export function callbackSlot(now = Date.now()) {
  const quarter = 15 * 60 * 1000
  const t = Math.ceil((now + 60 * 60 * 1000) / quarter) * quarter
  const ist = new Date(t + IST_OFFSET)
  const hour = ist.getUTCHours() + ist.getUTCMinutes() / 60
  if (hour >= 10 && hour < 19.5) return new Date(t)
  const day = ist.getUTCDate() + (hour >= 19.5 ? 1 : 0)
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), day, 10, 0) - IST_OFFSET)
}

export function alertLines(phone, form) {
  return [
    `${form.name || 'No name given'}${form.business ? `, ${form.business}` : ''}`,
    [form.type, form.area].filter(Boolean).join(', '),
    `Phone: +${phone}`,
    form.demoDay && `Wants a demo: ${form.demoDay}${form.demoTime ? `, ${form.demoTime}` : ''}`,
    form.services.length > 0 && `Wants: ${form.services.join(', ')}`,
    form.message && `Message: ${form.message}`,
  ].filter(Boolean)
}

export async function alertTeam(phone, form, received = new Date()) {
  const lines = alertLines(phone, form)
  const reply = `https://wa.me/${phone}`
  const jobs = []
  if (whatsappConfigured()) {
    jobs.push(sendWhatsApp(['*New enquiry from ezentix.com*', '', ...lines, '', `Reply on WhatsApp: ${reply}`, `Received ${formatIST(received)}`].join('\n')))
  }
  if (calendarConfigured()) {
    const start = callbackSlot(received.getTime())
    jobs.push(addCalendarEvent({
      summary: `Call back: ${form.name || `+${phone}`}${form.business ? ` (${form.business})` : ''}`,
      description: [...lines.map(esc), `<a href="${reply}">${reply}</a>`].join('<br>'),
      start: { dateTime: start.toISOString(), timeZone: 'Asia/Kolkata' },
      end: { dateTime: new Date(start.getTime() + 15 * 60 * 1000).toISOString(), timeZone: 'Asia/Kolkata' },
      colorId: '11',
    }))
  }
  if (!jobs.length) console.warn('[alerts] none set up, see LEADS.md. The enquiry is saved.')
  for (const r of await Promise.allSettled(jobs)) {
    if (r.status === 'rejected') console.error('[alerts] failed:', r.reason?.message || r.reason)
  }
}

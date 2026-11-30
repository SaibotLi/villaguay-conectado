import { getArgentinaTodayIso } from './dateUtils.js'

const DAY = 86400000
const parse = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(value + 'T00:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value ? d : null
}
export const addDays = (date, days) => new Date(+parse(date) + days * DAY).toISOString().slice(0, 10)
export const isRecurring = event => ['weekly', 'monthly', 'monthly-weekday'].includes(event?.recurrence)
export const recurrenceLabel = event => event?.recurrence === 'weekly' ? 'Cada semana' : event?.recurrence === 'monthly-weekday' ? 'Cada mes · mismo día de la semana' : 'Cada mes'

export function isOccurrence(event, date) {
  const day = parse(date), start = parse(event?.seriesStartDate || event?.date)
  if (!day || !start || day < start) return false
  if (!isRecurring(event)) return date === event.date
  if (event.recurrenceUntil && date > event.recurrenceUntil) return false
  if (event.recurrence === 'weekly') {
    const days = Array.isArray(event.recurrenceDays) && event.recurrenceDays.length ? event.recurrenceDays : [start.getUTCDay()]
    return days.includes(day.getUTCDay())
  }
  if (event.recurrence === 'monthly-weekday') return day.getUTCDay() === start.getUTCDay() && Math.floor((day.getUTCDate() - 1) / 7) === Math.floor((start.getUTCDate() - 1) / 7)
  // Monthly: same numbered day; months without that day are skipped.
  return day.getUTCDate() === start.getUTCDate()
}

export function expandEvents(events, from, to) {
  if (!parse(from) || !parse(to) || from > to) return []
  return events.flatMap(event => {
    if (!isRecurring(event)) return [event]
    const start = event.date > from ? event.date : from
    const end = event.recurrenceUntil && event.recurrenceUntil < to ? event.recurrenceUntil : to
    if (!parse(start) || !parse(end) || start > end) return []
    const result = []
    for (let day = start; day <= end; day = addDays(day, 1)) {
      if (isOccurrence(event, day)) result.push({ ...event, date: day, occurrenceDate: day, seriesStartDate: event.seriesStartDate || event.date })
    }
    return result
  })
}

export function resolveOccurrence(event, requestedDate, today = getArgentinaTodayIso()) {
  if (!event || !isRecurring(event)) return event
  if (requestedDate && isOccurrence(event, requestedDate)) return { ...event, date: requestedDate, occurrenceDate: requestedDate, seriesStartDate: event.seriesStartDate || event.date }
  const start = event.date > today ? event.date : today
  const next = expandEvents([event], start, addDays(start, 62))[0]
  if (next) return next
  const end = event.recurrenceUntil && event.recurrenceUntil < today ? event.recurrenceUntil : today
  const last = expandEvents([event], addDays(end, -62), end).at(-1)
  return last ?? event
}

export function validateSchedule(event) {
  if (!parse(event.date)) return 'Seleccioná una fecha válida.'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.time)) return 'Seleccioná una hora de inicio válida.'
  if (event.endTime && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.endTime) || event.endTime === event.time)) return 'La hora de finalización debe ser válida y distinta del inicio.'
  if (event.recurrence === 'weekly' && (!Array.isArray(event.recurrenceDays) || !event.recurrenceDays.length || event.recurrenceDays.some(d => !Number.isInteger(d) || d < 0 || d > 6))) return 'Seleccioná al menos un día de la semana.'
  if (isRecurring(event) && event.recurrenceUntil && (!parse(event.recurrenceUntil) || event.recurrenceUntil < event.date)) return 'La finalización de la serie no puede ser anterior al inicio.'
  if (isRecurring(event) && event.recurrenceUntil && !expandEvents([event], event.date, event.recurrenceUntil < addDays(event.date, 62) ? event.recurrenceUntil : addDays(event.date, 62)).length) return 'La serie debe incluir al menos una fecha.'
  return ''
}

export function schedulePayload(event) {
  const error = validateSchedule(event)
  if (error) throw new Error(error)
  return {
    endTime: event.endTime || '',
    recurrence: isRecurring(event) ? event.recurrence : 'none',
    recurrenceDays: event.recurrence === 'weekly' ? [...new Set(event.recurrenceDays)].sort() : [],
    recurrenceUntil: isRecurring(event) ? event.recurrenceUntil || '' : '',
  }
}

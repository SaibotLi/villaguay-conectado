import test from 'node:test'
import assert from 'node:assert/strict'
import { expandEvents, isOccurrence, resolveOccurrence, validateSchedule, schedulePayload } from '../src/utils/recurrence.js'
import { formatCalendarDates } from '../src/utils/googleCalendar.js'

const weekly = { id: 'a', date: '2026-12-04', time: '23:30', endTime: '05:00', recurrence: 'weekly', recurrenceDays: [5, 6], recurrenceUntil: '2026-12-12' }
test('weekly multiple days and inclusive end', () => {
  assert.deepEqual(expandEvents([weekly], '2026-12-01', '2026-12-31').map(e => e.date), ['2026-12-04','2026-12-05','2026-12-11','2026-12-12'])
})
test('monthly skips impossible dates, including leap year', () => {
  const series = { ...weekly, date: '2027-01-31', recurrence: 'monthly', recurrenceUntil: '' }
  assert.deepEqual(expandEvents([series], '2027-01-01', '2027-03-31').map(e => e.date), ['2027-01-31','2027-03-31'])
  assert.equal(isOccurrence({...series, date: '2024-01-29'}, '2024-02-29'), true)
})
test('monthly ordinal weekday', () => {
  const series = { ...weekly, date: '2026-12-06', recurrence: 'monthly-weekday', recurrenceUntil: '' }
  assert.deepEqual(expandEvents([series], '2027-01-01', '2027-02-28').map(e => e.date), ['2027-01-03','2027-02-07'])
})
test('detail resolves selected occurrence and rejects invalid dates', () => {
  assert.equal(resolveOccurrence(weekly, '2026-12-12', '2026-12-04').date, '2026-12-12')
  assert.equal(resolveOccurrence(weekly, '2026-12-06', '2026-12-04').date, '2026-12-04')
  assert.equal(resolveOccurrence(weekly, null, '2027-01-01').date, '2026-12-12')
})
test('overnight and default one-hour calendar ranges', () => {
  assert.equal(formatCalendarDates('2026-12-31','23:30','05:00'), '20261231T233000/20270101T050000')
  assert.equal(formatCalendarDates('2026-12-31','23:30'), '20261231T233000/20270101T003000')
})
test('schedule validation and legacy compatibility', () => {
  assert.ok(validateSchedule({...weekly, recurrenceDays: []}))
  assert.ok(validateSchedule({...weekly, recurrenceUntil: '2026-12-01'}))
  assert.equal(validateSchedule(weekly), '')
  assert.equal(schedulePayload({date:'2026-12-04',time:'12:00'}).recurrence, 'none')
})

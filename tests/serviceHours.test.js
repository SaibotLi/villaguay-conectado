import assert from 'node:assert/strict'
import test from 'node:test'
import { getServiceOpenStatus, isServiceOpenNow } from '../src/utils/serviceHours.js'

test('parses Isolina split weekday and Saturday hours in Buenos Aires time', () => {
  const isolinaHours = [
    'Lunes a viernes 08:30–12:00 y 16:30–20:30',
    'Sábados 09:00–12:30 y 16:30–20:00',
  ]

  // Tuesday 2026-12-22 10:00 ART (13:00 UTC) -> open
  assert.equal(getServiceOpenStatus(isolinaHours, new Date('2026-12-22T13:00:00Z')), 'open')
  // Tuesday 2026-12-22 14:00 ART (siesta, 17:00 UTC) -> closed
  assert.equal(getServiceOpenStatus(isolinaHours, new Date('2026-12-22T17:00:00Z')), 'closed')
  // Saturday 2026-12-26 19:30 ART (22:30 UTC) -> open
  assert.equal(getServiceOpenStatus(isolinaHours, new Date('2026-12-26T22:30:00Z')), 'open')
  // Sunday 2026-12-27 10:00 ART (13:00 UTC) -> closed
  assert.equal(getServiceOpenStatus(isolinaHours, new Date('2026-12-27T13:00:00Z')), 'closed')
})

test('supports overnight bar hours, 24h schedules, and missing/unparseable hours', () => {
  const barHours = ['Viernes y sábados 20:00–02:00']
  // Sunday 2026-12-27 01:15 ART (04:15 UTC) is still open from Saturday night
  assert.equal(isServiceOpenNow(barHours, new Date('2026-12-27T04:15:00Z')), true)
  // Sunday 2026-12-27 02:30 ART (05:30 UTC) -> closed
  assert.equal(getServiceOpenStatus(barHours, new Date('2026-12-27T05:30:00Z')), 'closed')

  assert.equal(isServiceOpenNow(['Abierto las 24 horas'], new Date('2026-12-22T06:00:00Z')), true)
  assert.equal(
    isServiceOpenNow(['Todos los días 08:00–22:00'], new Date('2026-12-20T11:30:00Z')),
    true,
  )
  assert.equal(
    getServiceOpenStatus(['Domingos a viernes 09:00–20:00', 'Sábados cerrado'], new Date('2026-12-26T15:00:00Z')),
    'closed',
  )
  assert.equal(
    getServiceOpenStatus(['Miércoles a lunes 09:30–19:30', 'Martes cerrado'], new Date('2026-12-22T15:00:00Z')),
    'closed',
  )
  assert.equal(
    getServiceOpenStatus(['Miércoles a lunes 09:30–19:30', 'Martes cerrado'], new Date('2026-12-20T15:00:00Z')),
    'open',
  )
  assert.equal(getServiceOpenStatus([]), null)
  assert.equal(getServiceOpenStatus(['Consultar por WhatsApp']), null)
})

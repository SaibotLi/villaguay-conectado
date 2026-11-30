import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCategory, matchesCategory } from '../src/utils/eventCategories.js'
import { filterEvents } from '../src/utils/searchUtils.js'

const events = [
  { title: 'Peña', date: '2026-12-05', category: 'cultura' },
  { title: 'Peña anterior', date: '2026-11-05', category: 'cultura' },
  { title: 'Peña deportiva', date: '2026-12-05', category: 'deportes' },
  { title: 'Archivo', date: '2026-12-05' }
]
test('combines category, accent-insensitive search and date', () => {
  assert.deepEqual(filterEvents(events, { query: 'pena', category: 'cultura', todayIso: '2026-11-30' }), [events[0]])
})
test('legacy and invalid categories fall back to otros', () => {
  assert.equal(normalizeCategory('invalid'), 'otros')
  assert.equal(matchesCategory(events[3], 'otros'), true)
  assert.equal(matchesCategory(events[3], ''), true)
})
test('all periods retain category filter', () => {
  assert.deepEqual(filterEvents(events, { category: 'cultura', activeFilter: 'all' }), events.slice(0, 2))
})

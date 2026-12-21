import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCommunityAge, isCommunityPostExpired } from '../src/utils/communityUtils.js'
import { describeWeatherCode } from '../src/services/weatherService.js'

test('expires lost/found posts after 14 days and adoption posts after 30 days', () => {
  const now = Date.parse('2026-12-21T15:00:00Z')
  const daysAgo = (days) => new Date(now - days * 86400000).toISOString()

  assert.equal(isCommunityPostExpired({ category: 'mascota-perdida', createdAt: daysAgo(13) }, now), false)
  assert.equal(isCommunityPostExpired({ category: 'mascota-perdida', createdAt: daysAgo(15) }, now), true)
  assert.equal(isCommunityPostExpired({ category: 'adopcion', createdAt: daysAgo(20) }, now), false)
  assert.equal(isCommunityPostExpired({ category: 'adopcion', createdAt: daysAgo(31) }, now), true)
  assert.equal(formatCommunityAge(daysAgo(1), now), 'Ayer')
})

test('describes weather codes in plain Spanish without leaking max temp key', () => {
  assert.equal(describeWeatherCode(0).label, 'Despejado')
  assert.equal(describeWeatherCode(63).label, 'Lluvia')
  const storm = describeWeatherCode(95)
  assert.equal(storm.label, 'Tormenta')
  assert.equal('max' in storm, false)
})

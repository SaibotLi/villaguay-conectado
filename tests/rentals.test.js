import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildWhatsAppUrl,
  filterAndSortRentals,
  formatBedrooms,
  formatRentalPrice,
  formatVerificationLabel,
  normalizeImageUrls,
} from '../src/utils/rentalUtils.js'

test('formats prices, bedrooms, and verification labels cleanly', () => {
  assert.equal(formatRentalPrice(350000, 'ARS'), '$ 350.000')
  assert.equal(formatRentalPrice(450, 'USD'), 'USD 450')
  assert.equal(formatRentalPrice(0, 'ARS'), 'Consultar precio')
  assert.equal(formatBedrooms(0, 'departamento'), 'Monoambiente')
  assert.equal(formatBedrooms(1, 'casa'), '1 dormitorio')
  assert.equal(formatBedrooms(2, 'departamento'), '2 dormitorios')
  assert.equal(formatBedrooms(0, 'local'), '')
  const now = Date.parse('2026-12-21T15:00:00Z')
  assert.equal(formatVerificationLabel('2026-12-21T12:00:00Z', now), 'Confirmado hoy')
  assert.equal(formatVerificationLabel('2026-12-20T12:00:00Z', now), 'Confirmado ayer')
  assert.equal(formatVerificationLabel('2026-12-16T12:00:00Z', now), 'Confirmado hace 5 días')
})

test('normalizes up to 3 HTTPS image URLs and rejects invalid ones', () => {
  const urls = normalizeImageUrls([
    'https://example.com/1.jpg',
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
    'https://example.com/4.jpg',
  ])
  assert.deepEqual(urls, [
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
  ])
  assert.throws(() => normalizeImageUrls(['http://example.com/insecure.jpg']), /HTTPS/)
})

test('builds WhatsApp link for local phone numbers', () => {
  const url = buildWhatsAppUrl('03455 436036', 'Hola, consulto por el depto')
  assert.match(url, /^https:\/\/wa\.me\/5493455436036\?text=/)
})

test('filters and sorts rentals by type, bedrooms, zone, price, and recency', () => {
  const sample = [
    { id: '1', title: 'Depto Centro', propertyType: 'departamento', bedrooms: 1, zone: 'Centro', price: 320000, verifiedAt: '2026-12-20T10:00:00Z' },
    { id: '2', title: 'Casa Patio', propertyType: 'casa', bedrooms: 3, zone: 'Sur', price: 550000, verifiedAt: '2026-12-21T10:00:00Z' },
    { id: '3', title: 'Mono Centro', propertyType: 'monoambiente', bedrooms: 0, zone: 'Centro', price: 240000, verifiedAt: '2026-12-19T10:00:00Z' },
  ]
  assert.deepEqual(filterAndSortRentals(sample, { zone: 'Centro', sort: 'price-asc' }).map((i) => i.id), ['3', '1'])
  assert.deepEqual(filterAndSortRentals(sample, { bedrooms: '3+' }).map((i) => i.id), ['2'])
  assert.deepEqual(filterAndSortRentals(sample, { maxPrice: '350000' }).map((i) => i.id), ['1', '3'])
})

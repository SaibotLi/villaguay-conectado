import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import {
  buildBusinessPayloads,
  buildWhatsappHref,
  extractCoordinatesFromMapsUrl,
  findPotentialDuplicates,
  generateNextServiceId,
  mergeServiceDirectory,
  normalizeBaseCatalogEntry,
  validateBusinessForm,
} from '../src/utils/serviceDirectory.js'

const require = createRequire(import.meta.url)
const realCatalog = require('../src/data/services.json')

test('preserves a confirmed Maps profile while saving its pin coordinates', () => {
  const values = {
    name: 'Doble Click',
    mapsStatus: 'profile',
    mapsUrl: 'https://www.google.com/maps/place/Doble+Click+Villaguay',
    latitude: '-31.867332',
    longitude: '-59.027632',
  }

  assert.deepEqual(validateBusinessForm(values), {})
  assert.ok(validateBusinessForm({ ...values, longitude: '' }).coordinates)

  const { publicPayload } = buildBusinessPayloads(values, { id: '785', userUid: 'admin' })
  assert.equal(publicPayload.mapsStatus, 'profile')
  assert.equal(publicPayload.mapsUrl, values.mapsUrl)
  assert.equal(publicPayload.latitude, values.latitude)
  assert.equal(publicPayload.longitude, values.longitude)
})

test('preserves Isolina (00), 3240 Bar (01) and Doble Click (785) from base catalog without origin data and filters base drafts from public view', () => {
  const publicMerged = mergeServiceDirectory(realCatalog, [], {}, { includeDrafts: false, includeRetired: false })
  const adminMerged = mergeServiceDirectory(realCatalog, [], {}, { includeDrafts: true, includeRetired: true })

  assert.equal(adminMerged.length, realCatalog.length)
  assert.ok(publicMerged.length > 0 && publicMerged.length <= adminMerged.length)
  assert.equal(publicMerged.every((item) => item.status === 'published'), true)

  const isolina = publicMerged.find((item) => item.id === '00')
  assert.ok(isolina)
  assert.equal(isolina.name, 'Isolina')
  assert.equal(isolina.address, 'San Martín y 9 de Julio, Villaguay, Entre Ríos')
  assert.equal(isolina.mapsStatus, 'coordinates')
  assert.equal(isolina.latitude, '-31.865435')
  assert.equal(isolina.longitude, '-59.027456')
  assert.equal(isolina.ownerUid, '')

  const bar3240 = publicMerged.find((item) => item.id === '01')
  assert.ok(bar3240)
  assert.equal(bar3240.name, '3240 Bar')
  assert.equal(bar3240.category, 'Gastronomía')
  assert.equal(bar3240.address, 'Paso 265, Villaguay, Entre Ríos')
  assert.equal(bar3240.mapsStatus, 'listed')

  const dobleClick = publicMerged.find((item) => item.id === '785')
  assert.ok(dobleClick)
  assert.equal(dobleClick.name, 'Doble Click')
  assert.equal(dobleClick.mapsStatus, 'profile')

  for (const item of adminMerged) {
    assert.equal('tipo' in item, false)
    assert.equal('tipo_enlace_maps' in item, false)
  }
})

test('retiring a base catalog entry hides it from public view and publishing a base draft exposes it publicly', () => {
  const baseSample = [
    { id: '00', name: 'Isolina', category: 'Belleza y cosmética', address: 'San Martín y 9 de Julio', mapsStatus: 'coordinates', mapsUrl: 'https://www.google.com/maps/search/?api=1&query=-31.865435%2C-59.027456', instagram: '', hours: [] },
    { id: '01', name: '3240 Bar', category: 'Gastronomía', address: 'Paso 265, Villaguay, Entre Ríos', mapsStatus: 'listed', mapsUrl: '', instagram: '', hours: [] },
    { id: '99', name: 'Comercio en Borrador', category: 'Comercio', address: 'Mitre 100', mapsStatus: 'search', mapsUrl: '', instagram: '', hours: [], status: 'draft' },
  ]

  const overrides = [
    {
      id: '01',
      name: '3240 Bar',
      category: 'Gastronomía',
      address: 'Paso 265, Villaguay, Entre Ríos',
      status: 'retired',
      contactConfirmed: false,
      hours: [],
      mapsStatus: 'listed',
      mapsUrl: '',
    },
    {
      id: '99',
      name: 'Comercio en Borrador',
      category: 'Comercio',
      address: 'Mitre 100',
      status: 'published',
      contactConfirmed: false,
      hours: [],
      mapsStatus: 'listed',
      mapsUrl: '',
    },
  ]

  const publicList = mergeServiceDirectory(baseSample, overrides, {}, { includeDrafts: false, includeRetired: false })
  assert.deepEqual(publicList.map((entry) => entry.id).sort(), ['00', '99'])

  const adminList = mergeServiceDirectory(baseSample, overrides, {}, { includeDrafts: true, includeRetired: true })
  assert.equal(adminList.length, 3)
  assert.equal(adminList.find((entry) => entry.id === '01').status, 'retired')
})

test('publishes phones and social networks ONLY when confirmed by the business and allows fichas without user account', () => {
  const unconfirmed = buildBusinessPayloads(
    {
      name: '3240 Bar',
      category: 'Gastronomía',
      address: 'Paso 265, Villaguay, Entre Ríos',
      description: 'Bar, picadas y tragos en el centro.',
      hoursText: 'Jueves a domingo 20:00–02:00',
      mapsStatus: 'listed',
      contactConfirmed: false,
      phone: '03455-420123',
      whatsapp: '3455 43-6036',
      instagram: '@3240bar',
      website: '3240bar.com',
      menuUrl: 'https://cards.villaguay/3240',
      ownerUid: '',
      internalNotes: 'Relevado en visita, falta confirmar WhatsApp público.',
    },
    { id: '01', status: 'published', userUid: 'admin-1' },
  )

  assert.equal(unconfirmed.publicPayload.ownerUid, '')
  assert.equal(unconfirmed.publicPayload.contactConfirmed, false)
  assert.equal(unconfirmed.publicPayload.phone, '')
  assert.equal(unconfirmed.publicPayload.whatsapp, '')
  assert.equal(unconfirmed.publicPayload.instagram, '')
  assert.equal(unconfirmed.publicPayload.website, '')
  assert.equal(unconfirmed.publicPayload.menuUrl, '')

  assert.equal(unconfirmed.hasPrivateContent, true)
  assert.equal(unconfirmed.privatePayload.draftPhone, '03455-420123')
  assert.equal(unconfirmed.privatePayload.draftWhatsapp, '3455 43-6036')
  assert.equal(unconfirmed.privatePayload.draftInstagram, 'https://www.instagram.com/3240bar/')

  const confirmed = buildBusinessPayloads(
    {
      name: 'Isolina',
      category: 'Belleza y cosmética',
      address: 'San Martín y 9 de Julio, Villaguay, Entre Ríos',
      description: 'Cosmética y cuidado personal.',
      hoursText: 'Lunes a viernes 08:30–12:00\nSábados 09:00–12:30',
      mapsStatus: 'coordinates',
      latitude: '-31.865435',
      longitude: '-59.027456',
      contactConfirmed: true,
      whatsapp: '3455436036',
      instagram: '@isolinaentrerios',
    },
    { id: '00', status: 'published', userUid: 'admin-1' },
  )

  assert.equal(confirmed.publicPayload.contactConfirmed, true)
  assert.equal(confirmed.publicPayload.whatsapp, '3455436036')
  assert.equal(confirmed.publicPayload.instagram, 'https://www.instagram.com/isolinaentrerios/')
  assert.equal(buildWhatsappHref(confirmed.publicPayload.whatsapp), 'https://wa.me/5493455436036')
  assert.deepEqual(extractCoordinatesFromMapsUrl(confirmed.publicPayload.mapsUrl), {
    latitude: '-31.865435',
    longitude: '-59.027456',
  })
})

test('detects duplicates by name and address and generates non-colliding IDs >= 1000', () => {
  const entries = realCatalog.map(normalizeBaseCatalogEntry)

  const byNameAndStreet = findPotentialDuplicates(entries, {
    name: '3240',
    address: 'J. J. Paso 265',
  })
  assert.ok(byNameAndStreet.some((match) => match.entry.id === '01'))

  const byIsolina = findPotentialDuplicates(entries, {
    name: 'Isolina Cosmética',
    address: 'San Martin y 9 de Julio',
  })
  assert.ok(byIsolina.some((match) => match.entry.id === '00'))

  const nextId = generateNextServiceId(entries)
  assert.equal(nextId, '1000')
})

test('validates required coordinates and profile mapsUrl', () => {
  const coordErrors = validateBusinessForm({
    name: 'Isolina',
    mapsStatus: 'coordinates',
    latitude: '',
    longitude: '',
  })
  assert.ok(coordErrors.coordinates)

  const profileErrors = validateBusinessForm({
    name: 'Doble Click',
    mapsStatus: 'profile',
    mapsUrl: '',
  })
  assert.ok(profileErrors.mapsUrl)
})

test('firestore.rules enforces admin-only writes on businesses and businesses_private and blocks unconfirmed contact leaks', () => {
  const rulesText = fs.readFileSync(path.resolve('firestore.rules'), 'utf8')
  assert.match(rulesText, /match \/businesses\/\{businessId\}/)
  assert.match(rulesText, /allow create: if isAdmin\(\)/)
  assert.match(rulesText, /allow update: if isAdmin\(\)/)
  assert.match(rulesText, /allow delete: if isAdmin\(\)/)
  assert.match(rulesText, /match \/businesses_private\/\{businessId\}[\s\S]*?allow read: if isAdmin\(\)/)
  assert.match(rulesText, /data\.contactConfirmed == true/)
})

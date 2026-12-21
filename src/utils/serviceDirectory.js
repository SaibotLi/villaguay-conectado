import { normalizeSearchText } from './searchUtils.js'

export const DEFAULT_SERVICE_CATEGORIES = [
  'Abogados',
  'Bancos',
  'Belleza y cosmética',
  'Comercio',
  'Deportes',
  'Educación',
  'Entretenimiento',
  'Escribanías',
  'Gastronomía',
  'Gimnasios',
  'Hotelería',
  'Inmobiliarias',
  'Kioscos',
  'Panaderías',
  'Profesionales',
  'Salud',
  'Servicios Públicos',
  'Supermercados',
  'Taxis',
  'Tecnología y telefonía',
  'Transporte',
]

export const MAPS_STATUS_OPTIONS = [
  { id: 'profile', label: 'Ficha confirmada en Google Maps' },
  { id: 'coordinates', label: 'Coordenadas confirmadas (sin ficha de Maps)' },
  { id: 'listed', label: 'Negocio ubicado por búsqueda confirmada en Maps' },
  { id: 'search', label: 'Búsqueda automática (ubicación pendiente de confirmar)' },
  { id: 'none', label: 'Sin ubicación en Maps' },
]

const VALID_MAPS_STATUS = new Set(MAPS_STATUS_OPTIONS.map((option) => option.id))
export const CONFIRMED_MAPS_STATUSES = new Set(['coordinates', 'profile', 'listed'])
const VALID_BUSINESS_STATUS = new Set(['draft', 'published', 'retired'])

const ADDRESS_BOILERPLATE_REGEX = /\b(e3240[a-z]{0,3}|cp\s*3240|3240|villaguay|entre\s+r[ií\s]*os|argentina)\b/gi

export function buildServiceSlug(name = '', id = '') {
  const base = normalizeSearchText(String(name))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
  const suffix = String(id).trim()
  if (base && suffix) return `${base}-${suffix}`.slice(0, 180)
  return (base || suffix || 'servicio').slice(0, 180)
}

export function parseHoursInput(input) {
  if (Array.isArray(input)) {
    return input
      .map((item) => String(item ?? '').trim())
      .filter(Boolean)
      .slice(0, 14)
  }
  if (typeof input !== 'string') return []
  return input
    .split(/\r?\n|\s*\|\s*/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 14)
}

export function formatHoursInput(hours) {
  return parseHoursInput(hours).join('\n')
}

export function extractCoordinatesFromMapsUrl(mapsUrl = '') {
  if (!mapsUrl || typeof mapsUrl !== 'string') {
    return { latitude: '', longitude: '' }
  }
  let decoded
  try {
    decoded = decodeURIComponent(mapsUrl)
  } catch {
    decoded = mapsUrl
  }
  const match = decoded.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/)
  if (!match) {
    return { latitude: '', longitude: '' }
  }
  return {
    latitude: match[1],
    longitude: match[2],
  }
}

export function isValidCoordinatePair(latitude, longitude) {
  const latStr = String(latitude ?? '').trim()
  const lngStr = String(longitude ?? '').trim()
  if (!latStr || !lngStr) return false
  const lat = Number(latStr)
  const lng = Number(lngStr)
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

export function buildMapsUrlForEntry({ name = '', address = '', mapsStatus = 'search', mapsUrl = '', latitude = '', longitude = '' }) {
  const trimmedUrl = String(mapsUrl ?? '').trim()
  const latStr = String(latitude ?? '').trim()
  const lngStr = String(longitude ?? '').trim()

  if (mapsStatus === 'none') {
    return ''
  }

  if (mapsStatus === 'coordinates' && isValidCoordinatePair(latStr, lngStr)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latStr},${lngStr}`)}`
  }

  if (trimmedUrl) {
    return normalizeExternalUrl(trimmedUrl)
  }

  const cleanName = String(name ?? '').trim()
  const cleanAddress = String(address ?? '').trim()
  if (!cleanName && !cleanAddress) return ''

  const hasCity = /villaguay/i.test(cleanAddress)
  const parts = [cleanName, cleanAddress, ...(hasCity ? [] : ['Villaguay, Entre Ríos'])].filter(Boolean)
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`
}

export function normalizeExternalUrl(rawValue = '') {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`
  }
  return ''
}

export function normalizeInstagramUrl(rawValue = '') {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const handle = trimmed
    .replace(/^@+/, '')
    .replace(/^(?:www\.)?instagram\.com\//i, '')
    .replace(/^\/+|\/+$/g, '')
  if (!handle || /\s/.test(handle)) return ''
  return `https://www.instagram.com/${handle}/`
}

export function formatInstagramLabel(instagramUrl = '') {
  const trimmed = String(instagramUrl ?? '').trim()
  if (!trimmed) return 'Instagram'
  const match = trimmed.match(/instagram\.com\/([^/?#]+)/i)
  return match && match[1] ? `@${match[1]}` : 'Instagram'
}

export function buildPhoneHref(phone = '') {
  const cleaned = String(phone ?? '').replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : ''
}

export function buildWhatsappHref(whatsapp = '') {
  const trimmed = String(whatsapp ?? '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(trimmed)) {
    return trimmed
  }
  let digits = trimmed.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10 && !digits.startsWith('54')) {
    digits = `549${digits}`
  } else if (digits.startsWith('54') && !digits.startsWith('549') && digits.length === 12) {
    digits = `549${digits.slice(2)}`
  }
  return `https://wa.me/${digits}`
}

export function normalizeBaseCatalogEntry(raw) {
  const id = String(raw?.id ?? '').trim()
  const mapsStatus = VALID_MAPS_STATUS.has(raw?.mapsStatus) ? raw.mapsStatus : 'search'
  const mapsUrl = String(raw?.mapsUrl ?? '').trim()
  const rawCoords = isValidCoordinatePair(raw?.latitude, raw?.longitude)
    ? { latitude: String(raw.latitude).trim(), longitude: String(raw.longitude).trim() }
    : null
  const coords = rawCoords
    ? rawCoords
    : mapsStatus === 'coordinates'
      ? extractCoordinatesFromMapsUrl(mapsUrl)
      : { latitude: '', longitude: '' }
  const instagram = normalizeInstagramUrl(raw?.instagram ?? '')
  const phone = String(raw?.phone ?? '').trim()
  const hours = parseHoursInput(raw?.hours)

  return {
    id,
    slug: buildServiceSlug(raw?.name ?? '', id),
    name: String(raw?.name ?? '').trim(),
    category: String(raw?.category ?? '').trim(),
    description: String(raw?.description ?? '').trim(),
    address: String(raw?.address ?? '').trim(),
    hours,
    mapsStatus,
    mapsUrl,
    reviewUrl: '',
    latitude: coords.latitude,
    longitude: coords.longitude,
    contactConfirmed: Boolean(instagram || phone),
    phone,
    whatsapp: '',
    instagram,
    website: '',
    menuUrl: '',
    ownerUid: '',
    status: raw?.status === 'draft' ? 'draft' : 'published',
    inBaseCatalog: true,
    hasFirestoreOverride: false,
    updatedAt: null,
    updatedBy: '',
  }
}

export function mergeServiceDirectory(
  baseCatalog = [],
  firestoreDocs = [],
  privateDocsById = {},
  { includeDrafts = false, includeRetired = false } = {},
) {
  const baseMap = new Map()
  for (const raw of baseCatalog) {
    const normalized = normalizeBaseCatalogEntry(raw)
    if (normalized.id) {
      baseMap.set(normalized.id, normalized)
    }
  }

  const overrideMap = new Map()
  for (const docItem of firestoreDocs) {
    const id = String(docItem?.id ?? '').trim()
    if (id) {
      overrideMap.set(id, docItem)
    }
  }

  const allIds = new Set([...baseMap.keys(), ...overrideMap.keys()])
  const merged = []

  for (const id of allIds) {
    const baseEntry = baseMap.get(id) || null
    const override = overrideMap.get(id) || null
    const privateData = privateDocsById[id] || null

    if (!override && baseEntry) {
      if (baseEntry.status === 'draft' && !includeDrafts) continue
      merged.push(
        includeDrafts && privateData
          ? { ...baseEntry, privateData }
          : baseEntry,
      )
      continue
    }

    if (!override) continue

    const status = VALID_BUSINESS_STATUS.has(override.status) ? override.status : 'published'

    if (status === 'retired' && !includeRetired) {
      continue
    }

    if (status === 'draft' && !includeDrafts) {
      // Si es una edición en borrador de una ficha del catálogo base, la vista pública conserva la ficha base publicada.
      if (baseEntry?.status === 'published') {
        merged.push(baseEntry)
      }
      continue
    }

    const mapsStatus = VALID_MAPS_STATUS.has(override.mapsStatus)
      ? override.mapsStatus
      : baseEntry?.mapsStatus || 'search'

    const rawMapsUrl = typeof override.mapsUrl === 'string' ? override.mapsUrl : baseEntry?.mapsUrl || ''
    const extractedCoords = mapsStatus === 'coordinates' ? extractCoordinatesFromMapsUrl(rawMapsUrl) : { latitude: '', longitude: '' }
    const latitude = String(override.latitude ?? extractedCoords.latitude ?? baseEntry?.latitude ?? '').trim()
    const longitude = String(override.longitude ?? extractedCoords.longitude ?? baseEntry?.longitude ?? '').trim()

    const contactConfirmed = Boolean(override.contactConfirmed)

    const entry = {
      id,
      slug: String(override.slug || buildServiceSlug(override.name || baseEntry?.name || '', id)),
      name: String(override.name ?? baseEntry?.name ?? '').trim(),
      category: String(override.category ?? baseEntry?.category ?? '').trim(),
      description: String(override.description ?? baseEntry?.description ?? '').trim(),
      address: String(override.address ?? baseEntry?.address ?? '').trim(),
      hours: Array.isArray(override.hours) ? parseHoursInput(override.hours) : baseEntry?.hours || [],
      mapsStatus,
      mapsUrl: mapsStatus === 'none' ? '' : rawMapsUrl,
      reviewUrl: normalizeExternalUrl(override.reviewUrl ?? ''),
      latitude,
      longitude,
      contactConfirmed,
      phone: contactConfirmed ? String(override.phone ?? '').trim() : '',
      whatsapp: contactConfirmed ? String(override.whatsapp ?? '').trim() : '',
      instagram: contactConfirmed ? normalizeInstagramUrl(override.instagram ?? '') : '',
      website: contactConfirmed ? normalizeExternalUrl(override.website ?? '') : '',
      menuUrl: contactConfirmed ? normalizeExternalUrl(override.menuUrl ?? '') : '',
      ownerUid: String(override.ownerUid ?? '').trim(),
      status,
      inBaseCatalog: Boolean(baseEntry),
      hasFirestoreOverride: true,
      updatedAt: override.updatedAt ?? null,
      updatedBy: String(override.updatedBy ?? ''),
    }

    if (includeDrafts) {
      entry.privateData = privateData
    }

    merged.push(entry)
  }

  return merged.sort((first, second) => first.name.localeCompare(second.name, 'es', { sensitivity: 'base' }))
}

export function collectServiceCategories(entries = []) {
  const set = new Set(DEFAULT_SERVICE_CATEGORIES)
  for (const entry of entries) {
    const category = String(entry?.category ?? '').trim()
    if (category) set.add(category)
  }
  return [...set].sort((first, second) => first.localeCompare(second, 'es', { sensitivity: 'base' }))
}

export function normalizeAddressForComparison(address = '') {
  if (!address || typeof address !== 'string') return ''
  return normalizeSearchText(address.replace(ADDRESS_BOILERPLATE_REGEX, ' '))
    .replace(/\b(bv|bvard|blvd|boulevard)\b/g, 'bv')
    .replace(/\b(av|avda|avenida)\b/g, 'av')
    .replace(/\b(gral|general)\b/g, 'gral')
    .replace(/\b(pte|presidente)\b/g, 'pte')
    .replace(/\b(dr|doctor)\b/g, 'dr')
    .replace(/\b(bartolome\s+mitre|b\s+mitre)\b/g, 'mitre')
    .replace(/\b(leandro\s+n\s+alem|l\s+n\s+alem)\b/g, 'alem')
    .replace(/\b(j\s+de\s+san\s+martin|j\s+de\s+s\s+martin|san\s+martin\s+jose|gral\s+san\s+martin)\b/g, 'san martin')
    .replace(/\b(hipolito\s+yrigoyen|h\s+yrigoyen|yrigoyen\s+pte\s+hipolito)\b/g, 'yrigoyen')
    .replace(/\b(juan\s+jose\s+paso|j\s+j\s+paso)\b/g, 'paso')
    .replace(/\b(bernardino\s+rivadavia|b\s+rivadavia|rivadavia\s+bernardino)\b/g, 'rivadavia')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function findPotentialDuplicates(entries = [], { name = '', address = '', excludeId = '' } = {}) {
  const normName = normalizeSearchText(name).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
  const normAddr = normalizeAddressForComparison(address)
  const excluded = String(excludeId ?? '').trim()

  if (normName.length < 2 && normAddr.length < 4) {
    return []
  }

  const addrNumberMatch = normAddr.match(/\b(\d{1,4})\b/)
  const addrNumber = addrNumberMatch ? addrNumberMatch[1] : ''
  const addrTokens = normAddr.split(' ').filter((token) => token.length >= 3 && !/^\d+$/.test(token))
  const nameTokens = normName.split(' ').filter((token) => token.length >= 3)

  const matches = []

  for (const entry of entries) {
    if (!entry || String(entry.id) === excluded) continue

    const entryName = normalizeSearchText(entry.name).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
    const entryAddr = normalizeAddressForComparison(entry.address)

    let nameScore = 0
    if (normName.length >= 3 && entryName) {
      if (entryName === normName) {
        nameScore = 3
      } else if (
        (normName.length >= 4 && entryName.includes(normName)) ||
        (entryName.length >= 4 && normName.includes(entryName))
      ) {
        nameScore = 2
      } else if (nameTokens.length >= 2 && nameTokens.every((token) => entryName.includes(token))) {
        nameScore = 1
      }
    }

    let addrScore = 0
    if (normAddr.length >= 4 && entryAddr) {
      if (entryAddr === normAddr) {
        addrScore = 3
      } else if (addrNumber && addrTokens.length > 0) {
        const hasSameNumber = new RegExp(`\\b${addrNumber}\\b`).test(entryAddr)
        const sharedStreet = addrTokens.some((token) => entryAddr.includes(token))
        if (hasSameNumber && sharedStreet) {
          addrScore = 2
        }
      } else if (addrTokens.length >= 2 && addrTokens.every((token) => entryAddr.includes(token))) {
        addrScore = 2
      }
    }

    if (nameScore > 0 || addrScore >= 2) {
      const reasons = []
      if (nameScore >= 3) reasons.push('Mismo nombre')
      else if (nameScore > 0) reasons.push('Nombre similar')
      if (addrScore >= 2) reasons.push('Misma dirección')

      matches.push({
        entry,
        score: nameScore * 2 + addrScore * 2,
        exactMatch: nameScore === 3 || (nameScore >= 2 && addrScore >= 2),
        reason: reasons.join(' · '),
      })
    }
  }

  return matches
    .sort((first, second) => second.score - first.score || first.entry.name.localeCompare(second.entry.name, 'es'))
    .slice(0, 6)
}

export function generateNextServiceId(entries = []) {
  const usedIds = new Set()
  let maxNumeric = 999

  for (const entry of entries) {
    const id = String(entry?.id ?? '').trim()
    if (!id) continue
    usedIds.add(id)
    if (/^\d+$/.test(id)) {
      const numeric = Number(id)
      if (Number.isSafeInteger(numeric) && numeric > maxNumeric) {
        maxNumeric = numeric
      }
    }
  }

  let candidate = maxNumeric + 1
  while (usedIds.has(String(candidate))) {
    candidate += 1
  }
  return String(candidate)
}

export function validateBusinessForm(values = {}) {
  const errors = {}
  const name = String(values.name ?? '').trim()
  const category = String(values.category ?? '').trim()
  const description = String(values.description ?? '').trim()
  const address = String(values.address ?? '').trim()
  const mapsStatus = values.mapsStatus || 'search'
  const mapsUrl = String(values.mapsUrl ?? '').trim()
  const reviewUrl = String(values.reviewUrl ?? '').trim()
  const latitude = String(values.latitude ?? '').trim()
  const longitude = String(values.longitude ?? '').trim()
  const instagram = String(values.instagram ?? '').trim()
  const website = String(values.website ?? '').trim()
  const menuUrl = String(values.menuUrl ?? '').trim()

  if (!name) {
    errors.name = 'Ingresá el nombre del comercio o servicio.'
  } else if (name.length > 160) {
    errors.name = 'El nombre no puede superar los 160 caracteres.'
  }

  if (category.length > 80) {
    errors.category = 'El rubro no puede superar los 80 caracteres.'
  }

  if (address.length > 240) {
    errors.address = 'La dirección no puede superar los 240 caracteres.'
  }

  if (description.length > 1200) {
    errors.description = 'La descripción no puede superar los 1200 caracteres.'
  }

  if (mapsStatus === 'coordinates' || (CONFIRMED_MAPS_STATUSES.has(mapsStatus) && (latitude || longitude))) {
    if (!isValidCoordinatePair(latitude, longitude)) {
      errors.coordinates = 'Ingresá latitud y longitud válidas (ej. -31.865435 y -59.027456).'
    }
  }

  if (mapsStatus === 'profile' && !mapsUrl) {
    errors.mapsUrl = 'Pegá el enlace de la ficha confirmada de Google Maps.'
  } else if (mapsUrl && !normalizeExternalUrl(mapsUrl)) {
    errors.mapsUrl = 'Ingresá un enlace válido que comience con https://.'
  }

  if (reviewUrl && !normalizeExternalUrl(reviewUrl)) {
    errors.reviewUrl = 'Ingresá un enlace de reseñas válido (https://...).'
  }

  if (instagram && !normalizeInstagramUrl(instagram)) {
    errors.instagram = 'Ingresá un usuario (@comercio) o enlace válido de Instagram.'
  }

  if (website && !normalizeExternalUrl(website)) {
    errors.website = 'Ingresá una dirección web válida (https://...).'
  }

  if (menuUrl && !normalizeExternalUrl(menuUrl)) {
    errors.menuUrl = 'Ingresá un enlace válido a la carta o catálogo.'
  }

  return errors
}

export function buildBusinessPayloads(values, { id, status = 'published', userUid = '' }) {
  const cleanId = String(id ?? '').trim()
  if (!cleanId) {
    throw new Error('La ficha requiere un identificador válido.')
  }
  if (!userUid) {
    throw new Error('Se requiere sesión de administrador para guardar cambios.')
  }

  const targetStatus = VALID_BUSINESS_STATUS.has(status) ? status : 'published'
  const name = String(values.name ?? '').trim()
  const category = String(values.category ?? '').trim()
  const description = String(values.description ?? '').trim()
  const address = String(values.address ?? '').trim()
  const hours = parseHoursInput(values.hoursText ?? values.hours ?? '')
  const mapsStatus = VALID_MAPS_STATUS.has(values.mapsStatus) ? values.mapsStatus : 'search'
  const latitude = CONFIRMED_MAPS_STATUSES.has(mapsStatus) ? String(values.latitude ?? '').trim() : ''
  const longitude = CONFIRMED_MAPS_STATUSES.has(mapsStatus) ? String(values.longitude ?? '').trim() : ''
  const mapsUrl = buildMapsUrlForEntry({
    name,
    address,
    mapsStatus,
    mapsUrl: values.mapsUrl,
    latitude,
    longitude,
  }).slice(0, 500)
  const reviewUrl = normalizeExternalUrl(values.reviewUrl ?? '').slice(0, 500)

  const rawPhone = String(values.phone ?? '').trim().slice(0, 60)
  const rawWhatsapp = String(values.whatsapp ?? '').trim().slice(0, 80)
  const rawInstagram = normalizeInstagramUrl(values.instagram ?? '').slice(0, 240)
  const rawWebsite = normalizeExternalUrl(values.website ?? '').slice(0, 300)
  const rawMenuUrl = normalizeExternalUrl(values.menuUrl ?? '').slice(0, 300)

  const contactConfirmed = Boolean(values.contactConfirmed)

  const publicPayload = {
    name: name.slice(0, 160),
    slug: buildServiceSlug(name, cleanId),
    category: category.slice(0, 80),
    description: description.slice(0, 1200),
    address: address.slice(0, 240),
    hours,
    mapsStatus,
    mapsUrl,
    reviewUrl,
    latitude: latitude.slice(0, 40),
    longitude: longitude.slice(0, 40),
    contactConfirmed,
    phone: contactConfirmed ? rawPhone : '',
    whatsapp: contactConfirmed ? rawWhatsapp : '',
    instagram: contactConfirmed ? rawInstagram : '',
    website: contactConfirmed ? rawWebsite : '',
    menuUrl: contactConfirmed ? rawMenuUrl : '',
    ownerUid: String(values.ownerUid ?? '').trim().slice(0, 128),
    status: targetStatus,
    updatedBy: userUid,
  }

  const privatePayload = {
    draftPhone: contactConfirmed ? '' : rawPhone,
    draftWhatsapp: contactConfirmed ? '' : rawWhatsapp,
    draftInstagram: contactConfirmed ? '' : rawInstagram,
    draftWebsite: contactConfirmed ? '' : rawWebsite,
    draftMenuUrl: contactConfirmed ? '' : rawMenuUrl,
    confirmedBy: String(values.confirmedBy ?? '').trim().slice(0, 160),
    internalNotes: String(values.internalNotes ?? '').trim().slice(0, 1500),
    updatedBy: userUid,
  }

  const hasPrivateContent = Boolean(
    privatePayload.draftPhone ||
      privatePayload.draftWhatsapp ||
      privatePayload.draftInstagram ||
      privatePayload.draftWebsite ||
      privatePayload.draftMenuUrl ||
      privatePayload.confirmedBy ||
      privatePayload.internalNotes,
  )

  return {
    publicPayload,
    privatePayload,
    hasPrivateContent,
  }
}

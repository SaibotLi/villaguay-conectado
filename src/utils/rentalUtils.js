export const MAX_RENTAL_IMAGES = 3

export const rentalPropertyTypes = [
  { value: 'departamento', label: 'Departamento' },
  { value: 'casa', label: 'Casa' },
  { value: 'monoambiente', label: 'Monoambiente' },
  { value: 'local', label: 'Local comercial' },
  { value: 'terreno', label: 'Terreno / Galpón' },
  { value: 'cochera', label: 'Cochera' },
]

export const rentalPropertyTypeLabels = Object.fromEntries(
  rentalPropertyTypes.map((item) => [item.value, item.label]),
)

export const rentalStatuses = [
  { value: 'draft', label: 'Borrador' },
  { value: 'available', label: 'Disponible' },
  { value: 'rented', label: 'Alquilado' },
]

export const rentalStatusLabels = Object.fromEntries(
  rentalStatuses.map((item) => [item.value, item.label]),
)

export const rentalStatusBadgeVariants = {
  draft: 'pending',
  available: 'approved',
  rented: 'rejected',
}

const numberFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const shortDateFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: 'short',
})

export function formatRentalPrice(price, currency = 'ARS') {
  const amount = Number(price)
  if (!Number.isFinite(amount) || amount <= 0) return 'Consultar precio'
  const formatted = numberFormat.format(amount)
  return currency === 'USD' ? `USD ${formatted}` : `$ ${formatted}`
}

export function formatExpenses(expenses, currency = 'ARS') {
  const amount = Number(expenses)
  if (!Number.isFinite(amount) || amount <= 0) return ''
  const formatted = numberFormat.format(amount)
  return currency === 'USD' ? `+ USD ${formatted} expensas` : `+ $ ${formatted} expensas`
}

export function formatBedrooms(bedrooms, propertyType) {
  if (propertyType === 'local' || propertyType === 'terreno' || propertyType === 'cochera') return ''
  const count = Number(bedrooms)
  if (!Number.isFinite(count) || count <= 0) return 'Monoambiente'
  if (count === 1) return '1 dormitorio'
  return `${count} dormitorios`
}

export function toMillis(timestamp) {
  if (!timestamp) return 0
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis()
  if (typeof timestamp.toDate === 'function') return timestamp.toDate().getTime()
  const parsed = new Date(timestamp).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

export function formatVerificationLabel(verifiedAt, nowMs = Date.now()) {
  const millis = toMillis(verifiedAt)
  if (!millis) return 'Sin fecha de confirmación'
  const diffDays = Math.floor((nowMs - millis) / 86400000)
  if (diffDays <= 0) return 'Confirmado hoy'
  if (diffDays === 1) return 'Confirmado ayer'
  if (diffDays <= 14) return `Confirmado hace ${diffDays} días`
  return `Confirmado el ${shortDateFormat.format(new Date(millis))}`
}

export function normalizeImageUrls(urls) {
  if (!Array.isArray(urls)) return []
  const seen = new Set()
  const cleaned = []
  for (const raw of urls) {
    const trimmed = String(raw || '').trim()
    if (!trimmed) continue
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.href.length > 1600) {
        throw new Error('Cada foto debe tener una URL HTTPS válida.')
      }
      if (!seen.has(parsed.href)) {
        seen.add(parsed.href)
        cleaned.push(parsed.href)
      }
    } catch {
      throw new Error('Cada foto debe tener una URL HTTPS válida.')
    }
    if (cleaned.length >= MAX_RENTAL_IMAGES) break
  }
  return cleaned
}

export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D+/g, '')
  if (!digits) return ''
  let normalized = digits
  if (normalized.startsWith('0')) normalized = normalized.slice(1)
  if (!normalized.startsWith('54')) {
    normalized = normalized.length === 10 ? `549${normalized}` : `54${normalized}`
  }
  const text = encodeURIComponent(message || '')
  return text ? `https://wa.me/${normalized}?text=${text}` : `https://wa.me/${normalized}`
}

export function filterAndSortRentals(items, filters = {}) {
  const {
    propertyType = 'all',
    bedrooms = 'all',
    zone = 'all',
    maxPrice = '',
    sort = 'recent',
    query = '',
  } = filters

  const normalizedQuery = query.trim().toLowerCase()
  const parsedMax = maxPrice !== '' ? Number(maxPrice) : Number.NaN

  const filtered = (items || []).filter((item) => {
    if (propertyType !== 'all' && item.propertyType !== propertyType) return false
    if (zone !== 'all' && (item.zone || '').trim().toLowerCase() !== zone.trim().toLowerCase()) return false
    if (bedrooms !== 'all') {
      const count = Number(item.bedrooms) || 0
      if (bedrooms === '3+' && count < 3) return false
      if (bedrooms !== '3+' && count !== Number(bedrooms)) return false
    }
    if (!Number.isNaN(parsedMax) && parsedMax > 0 && Number(item.price) > parsedMax) return false
    if (normalizedQuery) {
      const haystack = `${item.title || ''} ${item.zone || ''} ${item.agencyName || ''} ${item.description || ''}`.toLowerCase()
      if (!haystack.includes(normalizedQuery)) return false
    }
    return true
  })

  return [...filtered].sort((first, second) => {
    if (sort === 'price-asc') {
      return (Number(first.price) || Number.MAX_SAFE_INTEGER) - (Number(second.price) || Number.MAX_SAFE_INTEGER)
    }
    if (sort === 'price-desc') {
      return (Number(second.price) || 0) - (Number(first.price) || 0)
    }
    return (toMillis(second.verifiedAt) || toMillis(second.updatedAt)) - (toMillis(first.verifiedAt) || toMillis(first.updatedAt))
  })
}

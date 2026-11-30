export const EVENT_CATEGORIES = [
  { id: 'musica', label: 'Música y entretenimiento' },
  { id: 'cultura', label: 'Cultura' },
  { id: 'deportes', label: 'Deportes' },
  { id: 'educacion', label: 'Educación' },
  { id: 'gastronomia', label: 'Gastronomía y ferias' },
  { id: 'comunidad', label: 'Comunidad' },
  { id: 'nocturna', label: 'Vida nocturna' },
  { id: 'otros', label: 'Otros' },
]

export function normalizeCategory(value) {
  return EVENT_CATEGORIES.some(({ id }) => id === value) ? value : 'otros'
}

export function matchesCategory(event, category) {
  return !category || normalizeCategory(event?.category) === category
}

export function categoryLabel(value) {
  return EVENT_CATEGORIES.find(({ id }) => id === normalizeCategory(value)).label
}

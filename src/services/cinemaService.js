import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/firestore'

const cinemaMovies = collection(db, 'cinema_movies')

export const cinemaStatuses = [
  { value: 'showing', label: 'En cartelera' },
  { value: 'upcoming', label: 'Próximo estreno' },
  { value: 'archived', label: 'Archivada' },
]

export const cinemaStatusLabels = Object.fromEntries(
  cinemaStatuses.map((item) => [item.value, item.label]),
)

export const cinemaStatusBadgeVariants = {
  showing: 'approved',
  upcoming: 'pending',
  archived: 'rejected',
}

function toMillis(timestamp) {
  if (!timestamp) return 0
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis()
  if (typeof timestamp.toDate === 'function') return timestamp.toDate().getTime()
  const parsed = new Date(timestamp).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

function validateOptionalHttpsUrl(raw, label) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return ''
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error(`La URL de ${label} no es válida.`)
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.href.length > 1600) {
    throw new Error(`La URL de ${label} debe comenzar con https://`)
  }
  return parsed.href
}

export async function listCinemaMovies({ admin = false } = {}) {
  const q = admin
    ? query(cinemaMovies, limit(100))
    : query(cinemaMovies, where('status', 'in', ['showing', 'upcoming']), limit(40))
  const snapshot = await getDocs(q)
  const items = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }))
  return items.sort((first, second) => {
    if (Boolean(second.isTwoForOne) !== Boolean(first.isTwoForOne)) {
      return second.isTwoForOne ? 1 : -1
    }
    return toMillis(second.updatedAt) - toMillis(first.updatedAt)
  })
}

export async function saveCinemaMovie(values, status, id) {
  const nextStatus = Object.hasOwn(cinemaStatusLabels, status) ? status : 'showing'
  const title = String(values.title || '').trim()
  const showtimes = String(values.showtimes || '').trim()
  const format = String(values.format || '').trim()
  const rating = String(values.rating || '').trim()
  const promoNote = String(values.promoNote || '').trim()
  const synopsis = String(values.synopsis || '').trim()
  const posterUrl = validateOptionalHttpsUrl(values.posterUrl, 'el póster')
  const trailerUrl = validateOptionalHttpsUrl(values.trailerUrl, 'el tráiler')
  const facebookPostUrl = validateOptionalHttpsUrl(values.facebookPostUrl, 'la publicación de Facebook')

  if (!title) throw new Error('Ingresá el título de la película.')

  const payload = {
    title: title.slice(0, 140),
    status: nextStatus,
    showtimes: showtimes.slice(0, 240),
    format: format.slice(0, 60),
    rating: rating.slice(0, 20),
    isTwoForOne: Boolean(values.isTwoForOne),
    promoNote: promoNote.slice(0, 140),
    synopsis: synopsis.slice(0, 800),
    posterUrl,
    trailerUrl,
    facebookPostUrl,
    updatedAt: serverTimestamp(),
  }

  if (id) {
    await updateDoc(doc(cinemaMovies, id), payload)
    return id
  }

  const created = await addDoc(cinemaMovies, payload)
  return created.id
}

export function updateCinemaMovieStatus(id, status) {
  if (!Object.hasOwn(cinemaStatusLabels, status)) {
    throw new Error('Estado inválido.')
  }
  return updateDoc(doc(cinemaMovies, id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export function toggleCinemaTwoForOne(id, isTwoForOne) {
  return updateDoc(doc(cinemaMovies, id), {
    isTwoForOne: Boolean(isTwoForOne),
    updatedAt: serverTimestamp(),
  })
}

export function deleteCinemaMovie(id) {
  return deleteDoc(doc(cinemaMovies, id))
}

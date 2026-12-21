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

const cityAlerts = collection(db, 'city_alerts')

export const alertLevels = [
  { value: 'info', label: 'Informativo' },
  { value: 'warning', label: 'Precaución (corte / obra)' },
  { value: 'error', label: 'Urgente' },
]

export const alertLevelLabels = Object.fromEntries(
  alertLevels.map((item) => [item.value, item.label]),
)

function toMillis(timestamp) {
  if (!timestamp) return 0
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis()
  if (typeof timestamp.toDate === 'function') return timestamp.toDate().getTime()
  const parsed = new Date(timestamp).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

export async function listCityAlerts({ admin = false } = {}) {
  const q = admin
    ? query(cityAlerts, limit(50))
    : query(cityAlerts, where('active', '==', true), limit(5))
  const snapshot = await getDocs(q)
  return snapshot.docs
    .map((entry) => ({ ...entry.data(), id: entry.id }))
    .sort((first, second) => toMillis(second.updatedAt) - toMillis(first.updatedAt))
}

export async function saveCityAlert(values, id) {
  const title = String(values.title || '').trim()
  const message = String(values.message || '').trim()
  const level = ['info', 'warning', 'error'].includes(values.level) ? values.level : 'info'
  const linkUrl = String(values.linkUrl || '').trim()
  const active = Boolean(values.active)

  if (!title) throw new Error('Escribí un título corto para el aviso.')
  if (linkUrl) {
    let parsed
    try {
      parsed = new URL(linkUrl)
    } catch {
      throw new Error('El enlace opcional debe ser una URL válida (https://...).')
    }
    if (!['https:', 'http:'].includes(parsed.protocol) && !linkUrl.startsWith('/')) {
      throw new Error('Usá un enlace https:// o una ruta interna.')
    }
  }

  const payload = {
    title: title.slice(0, 120),
    message: message.slice(0, 280),
    level,
    linkUrl: linkUrl.slice(0, 500),
    active,
    updatedAt: serverTimestamp(),
  }

  if (id) {
    await updateDoc(doc(cityAlerts, id), payload)
    return id
  }
  const created = await addDoc(cityAlerts, payload)
  return created.id
}

export function toggleCityAlertActive(id, active) {
  return updateDoc(doc(cityAlerts, id), {
    active: Boolean(active),
    updatedAt: serverTimestamp(),
  })
}

export function deleteCityAlert(id) {
  return deleteDoc(doc(cityAlerts, id))
}

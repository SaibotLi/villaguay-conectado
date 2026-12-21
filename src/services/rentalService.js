import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/firestore'
import {
  MAX_RENTAL_IMAGES,
  normalizeImageUrls,
  rentalPropertyTypeLabels,
  rentalStatusLabels,
  toMillis,
} from '../utils/rentalUtils'

const rentals = collection(db, 'rentals')

export async function listRentals({ admin = false, size = 60 } = {}) {
  const q = admin
    ? query(rentals, limit(120))
    : query(rentals, where('status', '==', 'available'), limit(size))
  const snapshot = await getDocs(q)
  const items = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }))
  return items.sort((first, second) => {
    const a = admin ? toMillis(first.updatedAt) : (toMillis(first.verifiedAt) || toMillis(first.updatedAt))
    const b = admin ? toMillis(second.updatedAt) : (toMillis(second.verifiedAt) || toMillis(second.updatedAt))
    return b - a
  })
}

export async function getRental(id) {
  if (!id) return null
  const snapshot = await getDoc(doc(rentals, id))
  if (!snapshot.exists()) return null
  return { ...snapshot.data(), id: snapshot.id }
}

export async function saveRental(values, status, id, userUid = '') {
  const nextStatus = Object.hasOwn(rentalStatusLabels, status) ? status : 'draft'
  const propertyType = Object.hasOwn(rentalPropertyTypeLabels, values.propertyType)
    ? values.propertyType
    : 'departamento'
  const title = String(values.title || '').trim()
  const zone = String(values.zone || '').trim()
  const addressLabel = String(values.addressLabel || '').trim()
  const description = String(values.description || '').trim()
  const agencyName = String(values.agencyName || '').trim()
  const contactPhone = String(values.contactPhone || '').trim()
  const businessId = String(values.businessId || '').trim()
  const currency = values.currency === 'USD' ? 'USD' : 'ARS'
  const price = Number(values.price)
  const expenses = values.expenses === '' || values.expenses == null ? 0 : Number(values.expenses)
  const bedrooms = propertyType === 'monoambiente'
    ? 0
    : Math.max(0, Math.min(20, Number.parseInt(values.bedrooms ?? 0, 10) || 0))
  const imageUrls = normalizeImageUrls(values.imageUrls || []).slice(0, MAX_RENTAL_IMAGES)

  if (!title) throw new Error('Ingresá un título para el aviso.')
  if (!zone) throw new Error('Indicá el barrio o zona.')
  if (!Number.isFinite(price) || price <= 0) throw new Error('Ingresá un precio mensual válido mayor a 0.')
  if (!Number.isFinite(expenses) || expenses < 0) throw new Error('Las expensas no pueden ser negativas.')
  if (nextStatus === 'available' && !contactPhone) {
    throw new Error('Para publicar como disponible hace falta un teléfono o WhatsApp de contacto.')
  }

  const payload = {
    title: title.slice(0, 140),
    propertyType,
    bedrooms,
    zone: zone.slice(0, 80),
    addressLabel: addressLabel.slice(0, 140),
    price: Math.round(price),
    currency,
    expenses: Math.round(expenses),
    description: description.slice(0, 1200),
    imageUrls,
    businessId: businessId.slice(0, 80),
    agencyName: agencyName.slice(0, 120),
    contactPhone: contactPhone.slice(0, 60),
    status: nextStatus,
    updatedAt: serverTimestamp(),
  }

  if (id) {
    const updatePayload = {
      ...payload,
      ...(nextStatus === 'available' && !values.verifiedAt ? { verifiedAt: serverTimestamp() } : {}),
    }
    await updateDoc(doc(rentals, id), updatePayload)
    return id
  }

  const created = await addDoc(rentals, {
    ...payload,
    createdBy: userUid,
    verifiedAt: serverTimestamp(),
  })
  return created.id
}

export function confirmRentalAvailability(id) {
  return updateDoc(doc(rentals, id), {
    verifiedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export function setRentalStatus(id, status) {
  if (!Object.hasOwn(rentalStatusLabels, status)) {
    throw new Error('Estado de alquiler inválido.')
  }
  return updateDoc(doc(rentals, id), {
    status,
    updatedAt: serverTimestamp(),
    ...(status === 'available' ? { verifiedAt: serverTimestamp() } : {}),
  })
}

export function deleteRental(id) {
  return deleteDoc(doc(rentals, id))
}

import {
	addDoc,
	collection,
	deleteDoc,
	documentId,
	doc,
	getDoc,
	getDocs,
	query,
	serverTimestamp,
	updateDoc,
	where,
} from 'firebase/firestore'
import { schedulePayload } from '../utils/recurrence'
import { normalizeCategory } from '../utils/eventCategories'
import { db } from '../firebase/firestore'

// Transforma el documento de Firebase en un objeto JavaScript estable para React.
function mapEventDocument(eventDocument) {
	const data = eventDocument.data()

	return {
		id: eventDocument.id,
		title: data.title,
		category: normalizeCategory(data.category),
		description: data.description,
		location: data.location,
		mapsUrl: data.mapsUrl,
		date: data.date,
		time: data.time,
		endTime: data.endTime || '',
		recurrence: data.recurrence || 'none',
		recurrenceDays: data.recurrenceDays || [],
		recurrenceUntil: data.recurrenceUntil || '',
		imageUrl: (data.imageUrl || data.flyerUrl || data.image || '').trim(),
		businessId: data.businessId || '',
		businessName: data.businessName || '',
		status: data.status,
		createdBy: data.createdBy,
		createdAt: data.createdAt,
	}
}

// Mantiene una agenda predecible sin requerir un indice adicional en Firestore.
function sortEventsByCreationDate(events) {
	return events.sort((firstEvent, secondEvent) => {
		const firstCreatedAt = firstEvent.createdAt?.toMillis?.() ?? 0
		const secondCreatedAt = secondEvent.createdAt?.toMillis?.() ?? 0

		return secondCreatedAt - firstCreatedAt
	})
}

// Obtiene unicamente los eventos aprobados desde Firestore.
async function getEvents() {
	return getApprovedEvents()
}

// Obtiene todos los eventos publicados (status approved) desde Firestore.
async function getApprovedEvents() {
	const eventsRef = collection(db, 'events')
	const approvedEventsQuery = query(eventsRef, where('status', '==', 'approved'))
	const snapshot = await getDocs(approvedEventsQuery)

	return sortEventsByCreationDate(snapshot.docs.map(mapEventDocument))
}

// Obtiene unicamente los eventos pendientes desde Firestore.
async function getPendingEvents() {
	const eventsRef = collection(db, 'events')
	const pendingEventsQuery = query(eventsRef, where('status', '==', 'pending'))
	const snapshot = await getDocs(pendingEventsQuery)

	return sortEventsByCreationDate(snapshot.docs.map(mapEventDocument))
}

// Aprueba un evento actualizando unicamente su estado a approved.
async function approveEvent(id) {
	const eventRef = doc(db, 'events', id)

	await updateDoc(eventRef, { status: 'approved' })
}

// Rechaza un evento actualizando unicamente su estado a rejected.
async function rejectEvent(id) {
	const eventRef = doc(db, 'events', id)

	await updateDoc(eventRef, { status: 'rejected' })
}

// Elimina un evento publicado de la coleccion events por su id.
async function deleteEvent(id) {
	const eventRef = doc(db, 'events', id)

	await deleteDoc(eventRef)
}

// Actualiza solo los campos editables de un evento existente.
async function updateEvent(id, eventData) {
	const eventRef = doc(db, 'events', id)
	const payload = {
		title: eventData.title.trim(),
		category: normalizeCategory(eventData.category),
		description: eventData.description.trim(),
		location: eventData.location.trim(),
		mapsUrl: eventData.mapsUrl?.trim() ?? '',
		date: eventData.date,
		time: eventData.time,
		...schedulePayload(eventData),
		imageUrl: eventData.imageUrl?.trim() ?? '',
		businessId: eventData.businessId?.trim() ?? '',
		businessName: eventData.businessName?.trim() ?? '',
	}

	await updateDoc(eventRef, payload)
}

// Obtiene un evento por id y retorna null cuando no existe.
async function getEventById(id) {
	const eventRef = doc(db, 'events', id)
	const eventSnapshot = await getDoc(eventRef)

	if (!eventSnapshot.exists()) {
		return null
	}

	return mapEventDocument(eventSnapshot)
}

// Obtiene un conjunto especifico de eventos a partir de sus ids.
async function getEventsByIds(eventIds) {
	if (!eventIds || eventIds.length === 0) {
		return []
	}

	const eventsRef = collection(db, 'events')
	const chunks = []

	for (let index = 0; index < eventIds.length; index += 10) {
		chunks.push(eventIds.slice(index, index + 10))
	}

	const snapshots = await Promise.all(
		chunks.map((idsChunk) => {
			const eventsByIdsQuery = query(eventsRef, where(documentId(), 'in', idsChunk))
			return getDocs(eventsByIdsQuery)
		}),
	)

	const eventsById = new Map()

	for (const snapshot of snapshots) {
		for (const eventDocument of snapshot.docs) {
			eventsById.set(eventDocument.id, mapEventDocument(eventDocument))
		}
	}

	return eventIds
		.map((eventId) => eventsById.get(eventId))
		.filter(Boolean)
}

// Crea una propuesta de evento y la guarda siempre con estado pendiente de revision.
async function createEvent(eventData) {
	const eventsRef = collection(db, 'events')
	const payload = {
		title: eventData.title.trim(),
		category: normalizeCategory(eventData.category),
		description: eventData.description.trim(),
		location: eventData.location.trim(),
		mapsUrl: eventData.mapsUrl?.trim() ?? '',
		date: eventData.date,
		time: eventData.time,
		...schedulePayload(eventData),
		imageUrl: eventData.imageUrl?.trim() ?? '',
		businessId: eventData.businessId?.trim() ?? '',
		businessName: eventData.businessName?.trim() ?? '',
		status: 'pending',
		createdBy: eventData.createdBy,
		createdAt: serverTimestamp(),
	}

	const newEventRef = await addDoc(eventsRef, payload)

	return newEventRef.id
}

export {
	getEvents,
	getApprovedEvents,
	getPendingEvents,
	approveEvent,
	rejectEvent,
	deleteEvent,
	updateEvent,
	getEventById,
	getEventsByIds,
	createEvent,
}

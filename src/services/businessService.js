import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/firestore'
import { buildBusinessPayloads } from '../utils/serviceDirectory'

const BUSINESSES_COLLECTION = 'businesses'
const BUSINESSES_PRIVATE_COLLECTION = 'businesses_private'

const SANDBOX_PUBLIC_KEY = 'vc_dev_sandbox_businesses'
const SANDBOX_PRIVATE_KEY = 'vc_dev_sandbox_businesses_private'
const SANDBOX_ROLE_KEY = 'vc_dev_sandbox_role'

function readSandboxMap(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeSandboxMap(storageKey, mapObj) {
  window.localStorage.setItem(storageKey, JSON.stringify(mapObj))
}

function assertSandboxAdmin() {
  const currentRole = window.localStorage.getItem(SANDBOX_ROLE_KEY) || 'admin'
  if (currentRole !== 'admin') {
    const err = new Error('Missing or insufficient permissions.')
    err.code = 'permission-denied'
    throw err
  }
}

function mapBusinessDoc(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
  }
}

async function getPublicBusinessOverrides() {
  if (import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_SANDBOX === 'true') {
    const mapObj = readSandboxMap(SANDBOX_PUBLIC_KEY)
    return Object.entries(mapObj)
      .map(([id, data]) => ({ id, ...data }))
      .filter((item) => item.status === 'published' || item.status === 'retired')
  }

  try {
    const businessesRef = collection(db, BUSINESSES_COLLECTION)
    const publicQuery = query(businessesRef, where('status', 'in', ['published', 'retired']))
    const snapshot = await getDocs(publicQuery)
    return snapshot.docs.map(mapBusinessDoc)
  } catch (error) {
    // Si las reglas de Firestore aún no incluyen la colección businesses, mantiene operativo el catálogo base.
    if (error?.code === 'permission-denied') {
      return []
    }
    throw error
  }
}

async function getAdminBusinessRecords() {
  if (import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_SANDBOX === 'true') {
    assertSandboxAdmin()
    const publicMap = readSandboxMap(SANDBOX_PUBLIC_KEY)
    const privateMap = readSandboxMap(SANDBOX_PRIVATE_KEY)
    return {
      firestoreDocs: Object.entries(publicMap).map(([id, data]) => ({ id, ...data })),
      privateDocsById: privateMap,
    }
  }

  const businessesRef = collection(db, BUSINESSES_COLLECTION)
  const privateRef = collection(db, BUSINESSES_PRIVATE_COLLECTION)

  const [publicSnapshot, privateSnapshot] = await Promise.all([
    getDocs(businessesRef),
    getDocs(privateRef),
  ])

  const firestoreDocs = publicSnapshot.docs.map(mapBusinessDoc)
  const privateDocsById = {}

  for (const privateDoc of privateSnapshot.docs) {
    privateDocsById[privateDoc.id] = privateDoc.data()
  }

  return {
    firestoreDocs,
    privateDocsById,
  }
}

async function saveBusinessRecord({ id, values, status = 'published', userUid, isNew = false }) {
  const cleanId = String(id ?? '').trim()
  const { publicPayload, privatePayload, hasPrivateContent } = buildBusinessPayloads(values, {
    id: cleanId,
    status,
    userUid,
  })

  if (import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_SANDBOX === 'true') {
    assertSandboxAdmin()
    const publicMap = readSandboxMap(SANDBOX_PUBLIC_KEY)
    if (isNew && publicMap[cleanId]) {
      throw new Error(`Ya existe una ficha registrada con el ID ${cleanId}.`)
    }
    const nowIso = new Date().toISOString()
    const savedPublic = {
      ...publicPayload,
      createdAt: publicMap[cleanId]?.createdAt || nowIso,
      updatedAt: nowIso,
    }
    publicMap[cleanId] = savedPublic
    writeSandboxMap(SANDBOX_PUBLIC_KEY, publicMap)

    const privateMap = readSandboxMap(SANDBOX_PRIVATE_KEY)
    if (hasPrivateContent) {
      privateMap[cleanId] = { ...privatePayload, updatedAt: nowIso }
    } else {
      delete privateMap[cleanId]
    }
    writeSandboxMap(SANDBOX_PRIVATE_KEY, privateMap)

    return {
      id: cleanId,
      publicDoc: { id: cleanId, ...savedPublic },
      privateDoc: hasPrivateContent ? privateMap[cleanId] : null,
    }
  }

  const businessRef = doc(db, BUSINESSES_COLLECTION, cleanId)
  const existingSnapshot = await getDoc(businessRef)

  if (isNew && existingSnapshot.exists()) {
    throw new Error(`Ya existe una ficha en Firestore con el ID ${cleanId}.`)
  }

  const existingCreatedAt = existingSnapshot.exists() ? existingSnapshot.data()?.createdAt : null

  const firestorePublicPayload = {
    ...publicPayload,
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  await setDoc(businessRef, firestorePublicPayload)

  const privateRef = doc(db, BUSINESSES_PRIVATE_COLLECTION, cleanId)
  if (hasPrivateContent) {
    await setDoc(privateRef, {
      ...privatePayload,
      updatedAt: serverTimestamp(),
    })
  } else {
    try {
      const existingPrivate = await getDoc(privateRef)
      if (existingPrivate.exists()) {
        await deleteDoc(privateRef)
      }
    } catch {
      // No bloquea la publicación si no había documento privado previo.
    }
  }

  return {
    id: cleanId,
    publicDoc: {
      id: cleanId,
      ...publicPayload,
      updatedAt: new Date(),
    },
    privateDoc: hasPrivateContent ? privatePayload : null,
  }
}

async function updateBusinessStatus({ entry, status, userUid }) {
  const privateData = entry.privateData || {}
  const values = {
    name: entry.name,
    category: entry.category,
    description: entry.description,
    address: entry.address,
    hours: entry.hours,
    mapsStatus: entry.mapsStatus,
    mapsUrl: entry.mapsUrl,
    reviewUrl: entry.reviewUrl,
    latitude: entry.latitude,
    longitude: entry.longitude,
    contactConfirmed: entry.contactConfirmed,
    phone: entry.contactConfirmed ? entry.phone : privateData.draftPhone || '',
    whatsapp: entry.contactConfirmed ? entry.whatsapp : privateData.draftWhatsapp || '',
    instagram: entry.contactConfirmed ? entry.instagram : privateData.draftInstagram || '',
    website: entry.contactConfirmed ? entry.website : privateData.draftWebsite || '',
    menuUrl: entry.contactConfirmed ? entry.menuUrl : privateData.draftMenuUrl || '',
    ownerUid: entry.ownerUid || '',
    confirmedBy: privateData.confirmedBy || '',
    internalNotes: privateData.internalNotes || '',
  }

  return saveBusinessRecord({
    id: entry.id,
    values,
    status,
    userUid,
    isNew: false,
  })
}

async function deleteBusinessRecord(id) {
  const cleanId = String(id ?? '').trim()
  if (!cleanId) return

  if (import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_SANDBOX === 'true') {
    assertSandboxAdmin()
    const publicMap = readSandboxMap(SANDBOX_PUBLIC_KEY)
    delete publicMap[cleanId]
    writeSandboxMap(SANDBOX_PUBLIC_KEY, publicMap)

    const privateMap = readSandboxMap(SANDBOX_PRIVATE_KEY)
    delete privateMap[cleanId]
    writeSandboxMap(SANDBOX_PRIVATE_KEY, privateMap)
    return
  }

  await deleteDoc(doc(db, BUSINESSES_COLLECTION, cleanId))
  try {
    await deleteDoc(doc(db, BUSINESSES_PRIVATE_COLLECTION, cleanId))
  } catch {
    // Si no existía documento privado, no bloquea la eliminación.
  }
}

export {
  getPublicBusinessOverrides,
  getAdminBusinessRecords,
  saveBusinessRecord,
  updateBusinessStatus,
  deleteBusinessRecord,
}

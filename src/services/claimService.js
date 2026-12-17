import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/firestore'
import {
  buildBusinessPayloads,
  normalizeExternalUrl,
  normalizeInstagramUrl,
  parseHoursInput,
} from '../utils/serviceDirectory'

const CLAIMS_COLLECTION = 'business_claims'
const BUSINESSES_COLLECTION = 'businesses'

export function buildClaimId(businessId, userId) {
  return `${String(businessId).trim()}_${String(userId).trim()}`
}

export async function submitBusinessClaim({
  businessId,
  businessName,
  userId,
  userEmail = '',
  userName = '',
  relationship = 'titular',
  contactPhone,
  message = '',
}) {
  const cleanBusinessId = String(businessId ?? '').trim()
  const cleanUserId = String(userId ?? '').trim()
  if (!cleanBusinessId || !cleanUserId) {
    throw new Error('Se requiere una ficha y una sesión válida para enviar el reclamo.')
  }

  const cleanPhone = String(contactPhone ?? '').trim()
  if (!cleanPhone) {
    throw new Error('Ingresá un teléfono o WhatsApp de contacto para verificar tu titularidad.')
  }

  const claimId = buildClaimId(cleanBusinessId, cleanUserId)
  const claimRef = doc(db, CLAIMS_COLLECTION, claimId)

  const payload = {
    businessId: cleanBusinessId.slice(0, 64),
    businessName: String(businessName ?? '').trim().slice(0, 160),
    userId: cleanUserId,
    userEmail: String(userEmail ?? '').trim().slice(0, 254),
    userName: String(userName ?? '').trim().slice(0, 120),
    relationship: ['titular', 'encargado', 'autorizado'].includes(relationship)
      ? relationship
      : 'titular',
    contactPhone: cleanPhone.slice(0, 60),
    message: String(message ?? '').trim().slice(0, 600),
    status: 'pending',
    createdAt: serverTimestamp(),
    reviewedBy: '',
    reviewNote: '',
  }

  await setDoc(claimRef, payload)
  return { id: claimId, ...payload, createdAt: new Date() }
}

export async function getUserBusinessClaim(businessId, userId) {
  if (!businessId || !userId) return null
  const claimId = buildClaimId(businessId, userId)
  const snapshot = await getDoc(doc(db, CLAIMS_COLLECTION, claimId))
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() }
}

export async function getUserClaims(userId) {
  if (!userId) return []
  const claimsQuery = query(collection(db, CLAIMS_COLLECTION), where('userId', '==', userId))
  const snapshot = await getDocs(claimsQuery)
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function getAllClaimsForAdmin() {
  const snapshot = await getDocs(collection(db, CLAIMS_COLLECTION))
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() ?? 0
      const bTime = b.createdAt?.toMillis?.() ?? 0
      return bTime - aTime
    })
}

export async function approveBusinessClaim({ claim, entry, adminUid, reviewNote = '' }) {
  if (!claim?.id || !entry?.id || !adminUid) {
    throw new Error('Datos incompletos para aprobar el reclamo.')
  }

  const businessRef = doc(db, BUSINESSES_COLLECTION, entry.id)
  const claimRef = doc(db, CLAIMS_COLLECTION, claim.id)

  const result = await runTransaction(db, async (transaction) => {
    const [claimSnap, businessSnap] = await Promise.all([
      transaction.get(claimRef),
      transaction.get(businessRef),
    ])

    if (!claimSnap.exists()) {
      const err = new Error('El reclamo ya no existe.')
      err.code = 'claim-not-found'
      throw err
    }

    const claimData = claimSnap.data()
    if (claimData.businessId !== entry.id) {
      const err = new Error('El reclamo no corresponde a esta ficha.')
      err.code = 'claim-mismatch'
      throw err
    }

    if (claimData.status !== 'pending') {
      const err = new Error('Este reclamo ya fue procesado anteriormente.')
      err.code = 'claim-already-processed'
      throw err
    }

    const existingBusiness = businessSnap.exists() ? businessSnap.data() : null
    if (existingBusiness?.ownerUid) {
      const err = new Error(
        'Otro reclamo ganó primero: esta ficha ya tiene un titular asignado.',
      )
      err.code = 'claim-conflict'
      throw err
    }

    const preservedStatus = existingBusiness?.status || entry.status || 'published'

    const { publicPayload } = buildBusinessPayloads(
      {
        name: existingBusiness?.name ?? entry.name,
        category: existingBusiness?.category ?? entry.category,
        description: existingBusiness?.description ?? entry.description,
        address: existingBusiness?.address ?? entry.address,
        hours: existingBusiness?.hours ?? entry.hours,
        mapsStatus: existingBusiness?.mapsStatus ?? entry.mapsStatus,
        mapsUrl: existingBusiness?.mapsUrl ?? entry.mapsUrl,
        reviewUrl: existingBusiness?.reviewUrl ?? entry.reviewUrl,
        latitude: existingBusiness?.latitude ?? entry.latitude,
        longitude: existingBusiness?.longitude ?? entry.longitude,
        contactConfirmed: existingBusiness?.contactConfirmed ?? entry.contactConfirmed,
        phone: existingBusiness?.phone ?? entry.phone,
        whatsapp: existingBusiness?.whatsapp ?? entry.whatsapp,
        instagram: existingBusiness?.instagram ?? entry.instagram,
        website: existingBusiness?.website ?? entry.website,
        menuUrl: existingBusiness?.menuUrl ?? entry.menuUrl,
        ownerUid: claimData.userId,
      },
      {
        id: entry.id,
        status: preservedStatus,
        userUid: adminUid,
      },
    )

    transaction.set(businessRef, {
      ...publicPayload,
      createdAt: existingBusiness?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    transaction.update(claimRef, {
      status: 'approved',
      reviewedBy: adminUid,
      reviewedAt: serverTimestamp(),
      reviewNote: String(reviewNote ?? '').trim().slice(0, 300),
    })

    return {
      businessId: entry.id,
      ownerUid: claimData.userId,
    }
  })

  return result
}

export async function rejectBusinessClaim({ claimId, adminUid, reviewNote = '' }) {
  if (!claimId || !adminUid) {
    throw new Error('Datos incompletos para rechazar el reclamo.')
  }
  const claimRef = doc(db, CLAIMS_COLLECTION, claimId)
  await updateDoc(claimRef, {
    status: 'rejected',
    reviewedBy: adminUid,
    reviewedAt: serverTimestamp(),
    reviewNote: String(reviewNote ?? '').trim().slice(0, 300),
  })
}

export async function getOwnedBusinesses(userId) {
  if (!userId) return []
  const ownedQuery = query(collection(db, BUSINESSES_COLLECTION), where('ownerUid', '==', userId))
  const snapshot = await getDocs(ownedQuery)
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function updateOwnedBusiness({ businessId, userId, values }) {
  if (!businessId || !userId) {
    throw new Error('Se requiere sesión de titular verificado.')
  }

  const contactConfirmed = Boolean(values.contactConfirmed)
  const rawPhone = String(values.phone ?? '').trim().slice(0, 60)
  const rawWhatsapp = String(values.whatsapp ?? '').trim().slice(0, 80)
  const rawInstagram = normalizeInstagramUrl(values.instagram ?? '').slice(0, 240)
  const rawWebsite = normalizeExternalUrl(values.website ?? '').slice(0, 300)
  const rawMenuUrl = normalizeExternalUrl(values.menuUrl ?? '').slice(0, 300)

  const businessRef = doc(db, BUSINESSES_COLLECTION, businessId)
  await updateDoc(businessRef, {
    description: String(values.description ?? '').trim().slice(0, 1200),
    hours: parseHoursInput(values.hoursText ?? values.hours ?? ''),
    contactConfirmed,
    phone: contactConfirmed ? rawPhone : '',
    whatsapp: contactConfirmed ? rawWhatsapp : '',
    instagram: contactConfirmed ? rawInstagram : '',
    website: contactConfirmed ? rawWebsite : '',
    menuUrl: contactConfirmed ? rawMenuUrl : '',
    updatedBy: userId,
    updatedAt: serverTimestamp(),
  })
}

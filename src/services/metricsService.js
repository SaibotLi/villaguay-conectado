import { doc, getDoc, increment, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase/firestore'

const METRICS_COLLECTION = 'business_metrics'

const VALID_ACTIONS = new Set([
  'views',
  'whatsapp',
  'phone',
  'directions',
  'review',
  'instagram',
  'menu',
  'website',
])

export async function trackServiceAction(businessId, action) {
  const cleanId = String(businessId ?? '').trim()
  if (!cleanId || !VALID_ACTIONS.has(action)) return

  try {
    await setDoc(
      doc(db, METRICS_COLLECTION, cleanId),
      {
        [action]: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
  } catch {
    // Nunca bloquea la navegación ni la interacción del usuario si falla la métrica.
  }
}

export async function getBusinessMetrics(businessId) {
  const cleanId = String(businessId ?? '').trim()
  const empty = {
    views: 0,
    whatsapp: 0,
    phone: 0,
    directions: 0,
    review: 0,
    instagram: 0,
    menu: 0,
    website: 0,
  }
  if (!cleanId) return empty

  try {
    const snapshot = await getDoc(doc(db, METRICS_COLLECTION, cleanId))
    if (!snapshot.exists()) return empty
    const data = snapshot.data()
    return {
      views: Number(data.views || 0),
      whatsapp: Number(data.whatsapp || 0),
      phone: Number(data.phone || 0),
      directions: Number(data.directions || 0),
      review: Number(data.review || 0),
      instagram: Number(data.instagram || 0),
      menu: Number(data.menu || 0),
      website: Number(data.website || 0),
    }
  } catch {
    return empty
  }
}

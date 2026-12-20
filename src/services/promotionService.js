import { addDoc, collection, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase/firestore'

const promotions = collection(db, 'promotions')
const clicks = collection(db, 'promotion_clicks')

export async function listPromotions(admin = false) {
  const snapshot = await getDocs(admin ? promotions : query(promotions, where('enabled', '==', true)))
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
}

export async function listPromotionMetrics() {
  const snapshot = await getDocs(clicks)
  return Object.fromEntries(snapshot.docs.map((item) => [item.id, item.data()]))
}

export async function listBusinessCampaigns(businessId) {
  const snapshot = await getDocs(query(promotions, where('businessId', '==', businessId)))
  return Promise.all(snapshot.docs.map(async (item) => {
    const metric = await getDoc(doc(clicks, item.id))
    return { ...item.data(), id: item.id, metrics: metric.data() || {} }
  }))
}

export async function createPromotion({ business, placement, startDate, endDate }) {
  if (!business || !['services', 'news'].includes(placement) || !startDate || !endDate || startDate > endDate) {
    throw new Error('Seleccioná un comercio, una ubicación y fechas válidas.')
  }
  const startsAt = Timestamp.fromDate(new Date(`${startDate}T00:00:00-03:00`))
  const endsAt = Timestamp.fromMillis(new Date(`${endDate}T00:00:00-03:00`).getTime() + 86400000)
  return addDoc(promotions, { businessId: business.id, category: business.category, placement, startsAt, endsAt, enabled: true })
}

export function pausePromotion(id) {
  return updateDoc(doc(promotions, id), { enabled: false })
}

export function trackPromotionAction(id, action) {
  const field = action === 'click' ? 'count' : 'impressions'
  return setDoc(doc(clicks, id), { [field]: increment(1), updatedAt: serverTimestamp() }, { merge: true }).catch(() => {})
}

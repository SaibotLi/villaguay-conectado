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
import { communityCategoryLabels, communityStatusLabels, isCommunityPostExpired } from '../utils/communityUtils'
import { toMillis } from '../utils/rentalUtils'

const communityPosts = collection(db, 'community_posts')

function validateOptionalHttpsUrl(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return ''
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('Ingresá una URL HTTPS válida para la foto.')
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.href.length > 1600) {
    throw new Error('La foto debe tener una URL HTTPS válida.')
  }
  return parsed.href
}

export async function listCommunityPosts({ admin = false, category = 'all' } = {}) {
  const q = admin
    ? query(communityPosts, limit(120))
    : query(communityPosts, where('status', '==', 'approved'), limit(80))
  const snapshot = await getDocs(q)
  const items = snapshot.docs
    .map((entry) => ({ ...entry.data(), id: entry.id }))
    .filter((item) => admin || !isCommunityPostExpired(item))
    .filter((item) => category === 'all' || item.category === category)
  return items.sort((first, second) => toMillis(second.createdAt) - toMillis(first.createdAt))
}

export async function createCommunityPost(values, { userUid, isAdmin = false } = {}) {
  if (!userUid) throw new Error('Iniciá sesión para publicar un aviso.')
  const category = Object.hasOwn(communityCategoryLabels, values.category) ? values.category : 'mascota-perdida'
  const title = String(values.title || '').trim()
  const description = String(values.description || '').trim()
  const zone = String(values.zone || '').trim()
  const contactPhone = String(values.contactPhone || '').trim()
  const contactName = String(values.contactName || '').trim()
  const imageUrl = validateOptionalHttpsUrl(values.imageUrl)

  if (!title) throw new Error('Ingresá un título breve para el aviso.')
  if (!contactPhone) throw new Error('Ingresá un teléfono o WhatsApp de contacto.')

  const payload = {
    category,
    title: title.slice(0, 120),
    description: description.slice(0, 800),
    zone: zone.slice(0, 80),
    contactName: contactName.slice(0, 80),
    contactPhone: contactPhone.slice(0, 60),
    imageUrl,
    status: isAdmin ? 'approved' : 'pending',
    createdBy: userUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const created = await addDoc(communityPosts, payload)
  return created.id
}

export function setCommunityPostStatus(id, status) {
  if (!Object.hasOwn(communityStatusLabels, status)) {
    throw new Error('Estado inválido.')
  }
  return updateDoc(doc(communityPosts, id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export function deleteCommunityPost(id) {
  return deleteDoc(doc(communityPosts, id))
}

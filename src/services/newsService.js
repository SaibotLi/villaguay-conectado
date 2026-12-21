import { collection, doc, getDoc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { newsSources } from '../data/newsSources'
import { db } from '../firebase/firestore'

export const newsCategories = ['Comunidad', 'Cultura', 'Deportes', 'Avisos', 'Policiales']

const news = collection(db, 'news')

export async function lastNewsImport() {
  return Promise.all(newsSources.map(async ({ id, name }) => {
    const snapshot = await getDoc(doc(db, 'news_imports', id))
    return { ...snapshot.data(), id, name }
  }))
}

export async function listNewsImports() {
  const snapshot = await getDocs(collection(db, 'news_imports'))
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
}

export async function listNews({ admin = false, size = 30 } = {}) {
  const constraints = admin ? [] : [where('status', '==', 'published'), limit(size)]
  const snapshot = await getDocs(query(news, ...constraints, orderBy('sourceDate', 'desc')))
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
}

export async function saveNews(values, status, id) {
  const url = new URL(values.sourceUrl.trim())
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Ingresá un enlace válido al medio original.')
  }
  url.hash = ''
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key)
  }
  url.searchParams.sort()
  const sourceUrl = url.href
  if (url.pathname !== '/') url.pathname = url.pathname.replace(/\/+$/, '')
  const canonicalUrl = url.href
  const imageUrl = (values.imageUrl || '').trim()
  if (status === 'published' && !imageUrl) {
    throw new Error('Agregá una imagen antes de publicar la noticia.')
  }
  if (imageUrl) {
    const image = new URL(imageUrl)
    if (image.protocol !== 'https:' || image.username || image.password || image.href.length > 1600) {
      throw new Error('Ingresá una URL HTTPS válida para la imagen.')
    }
  }
  const changes = {
    title: values.title.trim(),
    summary: values.summary.trim(),
    source: values.source.trim(),
    sourceDate: values.sourceDate,
    category: values.category,
    imageUrl,
    status,
    updatedAt: serverTimestamp(),
  }
  if (!changes.title || !changes.source || (status === 'published' && !changes.summary)) {
    throw new Error('Completá el título y el medio. Para publicar también hace falta un resumen.')
  }
  if (id) return updateDoc(doc(news, id), changes)

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalUrl))
  const key = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  const reference = doc(news, key)
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(reference)).exists()) {
      const error = new Error('Ya hay una noticia con ese enlace. Buscala en el panel para editarla.')
      error.code = 'duplicate-news'
      throw error
    }
    transaction.set(reference, { ...changes, sourceUrl })
  })
}

export function retireNews(id) {
  return updateDoc(doc(news, id), { status: 'retired', updatedAt: serverTimestamp() })
}

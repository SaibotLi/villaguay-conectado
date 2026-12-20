/* global process */
import { createHash } from 'node:crypto'
import { getFirestoreRestAccessToken } from '../server/firestoreAuth.js'
import { feedUrl, parseNewsFeed } from '../server/newsFeed.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método inválido.' })
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Sin autorización.' })
  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}')
    const project = process.env.VITE_FIREBASE_PROJECT_ID || 'villaguay-conectado'
    if (!account.private_key || !account.client_email || account.project_id !== project) {
      return res.status(503).json({ error: 'Falta configurar la cuenta de Firestore.' })
    }
    const token = await getFirestoreRestAccessToken(account)
    const docs = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const write = (path, fields, method = 'POST') => fetch(`${docs}/${path}`, {
      method, headers, body: JSON.stringify({ fields }), signal: AbortSignal.timeout(8000),
    })
    let created = 0
    let duplicates = 0
    let imported = true
    try {
      const response = await fetch(feedUrl, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('Fuente no disponible.')
      const items = parseNewsFeed(await response.text())
      for (const { canonicalUrl, ...item } of items) {
        const id = createHash('sha256').update(canonicalUrl).digest('hex')
        const fields = Object.fromEntries(Object.entries({
          ...item, source: 'Infor Villaguay', summary: '', status: 'draft',
        }).map(([key, stringValue]) => [key, { stringValue }]))
        const result = await write(`news?documentId=${id}`, { ...fields, updatedAt: { timestampValue: new Date().toISOString() } })
        if (result.status === 409) duplicates += 1
        else if (result.ok) created += 1
        else throw new Error('No se pudo guardar el borrador.')
      }
    } catch {
      imported = false
    }
    const log = await write('news_imports/infor-villaguay', {
      ok: { booleanValue: imported },
      checkedAt: { timestampValue: new Date().toISOString() },
      created: { integerValue: String(created) },
      duplicates: { integerValue: String(duplicates) },
    }, 'PATCH')
    if (!log.ok) return res.status(502).json({ error: 'No se pudo guardar el estado de la importación.' })
    return res.status(imported ? 200 : 502).json({ imported, created, duplicates })
  } catch {
    return res.status(502).json({ error: 'No se pudo completar la importación.' })
  }
}

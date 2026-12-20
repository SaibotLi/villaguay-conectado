/* global process */
import { createHash } from 'node:crypto'
import { getFirestoreRestAccessToken } from '../server/firestoreAuth.js'
import { feedUrl, parseNewsFeed } from '../server/newsFeed.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método inválido.' })
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Sin autorización.' })
  res.setHeader('Cache-Control', 'no-store')
  const dryRun = new URL(req.url, 'https://localhost').searchParams.get('dryRun') === '1'
  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}')
    const project = process.env.VITE_FIREBASE_PROJECT_ID || 'villaguay-conectado'
    if (!account.private_key || !account.client_email || account.project_id !== project) {
      return res.status(503).json({ error: 'Falta configurar la cuenta de Firestore.' })
    }
    const token = await getFirestoreRestAccessToken(account)
    const docs = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const request = (url, body, method = 'POST') => fetch(url, {
      method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    })
    const metrics = { published: 0, drafts: 0, skipped: 0, duplicates: 0 }
    const decisions = { published: [], drafts: [], skipped: [] }
    const seen = new Set()
    let errorMessage = ''
    try {
      const response = await fetch(feedUrl, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error(`Infor Villaguay respondió HTTP ${response.status}.`)
      const candidates = parseNewsFeed(await response.text()).map(({ canonicalUrl, reason, ...item }) => {
        if (item.status === 'skipped') return { item, reason }
        const id = createHash('sha256').update(canonicalUrl).digest('hex')
        return { id, item, reason }
      })
      const existing = new Set()
      if (dryRun) {
        const names = [...new Set(candidates.filter(({ id }) => id).map(({ id }) => `projects/${project}/databases/(default)/documents/news/${id}`))]
        if (names.length) {
          const result = await request(`${docs}:batchGet`, { documents: names, mask: { fieldPaths: ['status'] } })
          if (!result.ok) throw new Error(`No se pudieron comprobar los duplicados (HTTP ${result.status}).`)
          for (const row of await result.json()) if (row.found) existing.add(row.found.name.split('/').at(-1))
        }
      }
      for (const { id, item, reason } of candidates) {
        const preview = { title: item.title, sourceUrl: item.sourceUrl, reason }
        if (!id || seen.has(id) || existing.has(id)) {
          metrics.skipped += 1
          if (id) metrics.duplicates += 1
          decisions.skipped.push(id ? { ...preview, reason: 'El documento ya existe o la URL está repetida.' } : preview)
          continue
        }
        seen.add(id)
        const bucket = item.status === 'published' ? 'published' : 'drafts'
        if (dryRun) {
          metrics[bucket] += 1
          decisions[bucket].push(preview)
          continue
        }
        const fields = Object.fromEntries(Object.entries({
          ...item, source: 'Infor Villaguay',
        }).map(([key, stringValue]) => [key, { stringValue }]))
        const result = await request(`${docs}/news?documentId=${id}`, {
          fields: { ...fields, updatedAt: { timestampValue: new Date().toISOString() } },
        })
        if (result.status === 409) {
          metrics.duplicates += 1
          metrics.skipped += 1
        } else if (result.ok) metrics[bucket] += 1
        else throw new Error(`Firestore rechazó una nota (HTTP ${result.status}).`)
      }
    } catch (cause) {
      errorMessage = cause.message || 'No se pudo consultar la fuente.'
    }
    const ok = !errorMessage
    if (dryRun) return res.status(ok ? 200 : 502).json({ dryRun, ok, ...metrics, decisions, errorMessage })
    const log = await request(`${docs}/news_imports/infor-villaguay`, { fields: {
      ok: { booleanValue: ok },
      checkedAt: { timestampValue: new Date().toISOString() },
      ...Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, { integerValue: String(value) }])),
      errorMessage: { stringValue: errorMessage.slice(0, 300) },
    } }, 'PATCH')
    if (!log.ok) return res.status(502).json({ error: 'No se pudo guardar el estado de la importación.' })
    return res.status(ok ? 200 : 502).json({ imported: ok, ...metrics, errorMessage })
  } catch {
    return res.status(502).json({ error: 'No se pudo completar la importación.' })
  }
}

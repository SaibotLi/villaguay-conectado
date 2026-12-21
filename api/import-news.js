/* global process */
import { createHash } from 'node:crypto'
import { readNewsSource } from '../server/newsFeed.js'
import { newsSources } from '../src/data/newsSources.js'

const importerEmail = 'importador-noticias@villaguayconectado.com.ar'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método inválido.' })
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Sin autorización.' })
  res.setHeader('Cache-Control', 'no-store')
  const dryRun = new URL(req.url, 'https://localhost').searchParams.get('dryRun') === '1'
  try {
    const project = process.env.VITE_FIREBASE_PROJECT_ID || 'villaguay-conectado'
    const password = process.env.NEWS_IMPORTER_PASSWORD
    const apiKey = process.env.VITE_FIREBASE_API_KEY
    const uid = process.env.NEWS_IMPORTER_UID
    if (!password || !apiKey || !uid) {
      return res.status(503).json({ error: 'Falta configurar la identidad técnica de Noticias.' })
    }
    const auth = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: importerEmail, password, returnSecureToken: true }),
      signal: AbortSignal.timeout(8000),
    })
    if (!auth.ok) return res.status(502).json({ error: 'Firebase Auth rechazó el acceso del importador.' })
    const { idToken, localId } = await auth.json()
    if (!idToken || localId !== uid) return res.status(502).json({ error: 'La identidad de Firebase no coincide con el importador configurado.' })
    const documentRoot = `projects/${project}/databases/(default)/documents`
    const docs = `https://firestore.googleapis.com/v1/${documentRoot}`
    const headers = { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' }
    const request = (url, body) => fetch(url, {
      method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    })
    const write = (path, fields, timestampField, createOnly = false) => request(`${docs}:commit`, {
      writes: [{
        update: { name: `${documentRoot}/${path}`, fields },
        updateTransforms: [{ fieldPath: timestampField, setToServerValue: 'REQUEST_TIME' }],
        ...(createOnly && { currentDocument: { exists: false } }),
      }],
    })
    const sources = await Promise.all(newsSources.map(async (source) => {
      const metrics = { published: 0, drafts: 0, skipped: 0, duplicates: 0 }
      const decisions = { published: [], drafts: [], skipped: [] }
      const seen = new Set()
      let errorMessage = ''
      try {
        const candidates = (await readNewsSource(source)).map(({ canonicalUrl, reason, ...item }) => {
          if (item.status === 'skipped') return { item, reason }
          const id = createHash('sha256').update(canonicalUrl).digest('hex')
          return { id, item, reason }
        })
        const existing = new Set()
        if (dryRun) {
          const names = [...new Set(candidates.filter(({ id }) => id).map(({ id }) => `projects/${project}/databases/(default)/documents/news/${id}`))]
          if (names.length) {
            const result = await request(`${docs}:batchGet`, { documents: names })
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
            ...item, source: source.name,
          }).map(([key, stringValue]) => [key, { stringValue }]))
          const result = await write(`news/${id}`, fields, 'updatedAt', true)
          if (result.status === 409 && (await result.json()).error?.status === 'ALREADY_EXISTS') {
            metrics.duplicates += 1
            metrics.skipped += 1
          } else if (result.ok) metrics[bucket] += 1
          else throw new Error(`Firestore rechazó una nota (HTTP ${result.status}).`)
        }
      } catch (cause) {
        errorMessage = cause.message || 'No se pudo consultar la fuente.'
      }
      if (!dryRun) {
        try {
          const log = await write(`news_imports/${source.id}`, {
            ok: { booleanValue: !errorMessage },
            ...Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, { integerValue: String(value) }])),
            errorMessage: { stringValue: errorMessage.slice(0, 300) },
          }, 'checkedAt')
          if (!log.ok) throw new Error('Firestore rechazó el registro de importación.')
        } catch {
          errorMessage = [errorMessage, 'No se pudo guardar el registro de importación.'].filter(Boolean).join(' ')
        }
      }
      return { id: source.id, name: source.name, ok: !errorMessage, ...metrics, errorMessage, ...(dryRun && { decisions }) }
    }))
    const ok = sources.every((source) => source.ok)
    return res.status(ok ? 200 : 502).json({ ok, dryRun, sources })
  } catch {
    return res.status(502).json({ error: 'No se pudo completar la importación.' })
  }
}

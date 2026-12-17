/* global Buffer, process */
import crypto from 'node:crypto'

const VALID_REASONS = new Set([
  'ownership_dispute',
  'wrong_address',
  'wrong_hours',
  'closed_or_invalid',
  'other',
])

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000
const RATE_WINDOW_MS = 60 * 60 * 1000
const MAX_PER_IP_PER_HOUR = 5
const MAX_PER_EMAIL_PER_HOUR = 3

const ipHits = new Map()
const emailHits = new Map()

function isRateLimited(bucket, key, limit) {
  const now = Date.now()
  const recent = (bucket.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= limit) {
    bucket.set(key, recent)
    return true
  }
  recent.push(now)
  bucket.set(key, recent)
  return false
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex')
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || 'unknown'
}

async function getFirestoreRestAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  ).toString('base64url')

  const signer = crypto.createSign('RSA-SHA256')
  signer.update(`${header}.${payload}`)
  const signature = signer.sign(serviceAccount.private_key, 'base64url')
  const assertion = `${header}.${payload}.${signature}`

  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  if (!tokenResp.ok) {
    throw new Error('No se pudo autenticar con Firestore.')
  }
  const data = await tokenResp.json()
  return data.access_token
}

function getConfig() {
  const resendApiKey = process.env.RESEND_API_KEY || ''
  const resendFrom = process.env.RESEND_FROM_EMAIL || ''
  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || ''
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || 'villaguay-conectado'

  if (!resendApiKey || !resendFrom || !serviceAccountRaw) {
    return null
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountRaw)
    return { resendApiKey, resendFrom, serviceAccount, projectId }
  } catch {
    return null
  }
}

async function runFirestoreQuery(config, accessToken, structuredQuery) {
  const url = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents:runQuery`
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ structuredQuery }),
  })
  if (!resp.ok) throw new Error('Error consultando Firestore.')
  const rows = await resp.json()
  return rows.filter((row) => row.document).map((row) => row.document)
}

export default async function handler(req, res) {
  const config = getConfig()
  if (!config) {
    return res.status(503).json({
      enabled: false,
      error:
        'El envío de reportes por correo aún no está configurado en el servidor.',
    })
  }

  if (req.method === 'GET') {
    const rawToken = typeof req.query?.token === 'string' ? req.query.token.trim() : ''
    if (!rawToken || rawToken.length < 20) {
      return res.status(400).send('Enlace de verificación inválido.')
    }

    try {
      const accessToken = await getFirestoreRestAccessToken(config.serviceAccount)
      const tokenHash = hashToken(rawToken)
      const docs = await runFirestoreQuery(config, accessToken, {
        from: [{ collectionId: 'business_reports' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'tokenHash' },
            op: 'EQUAL',
            value: { stringValue: tokenHash },
          },
        },
        limit: 1,
      })

      if (docs.length === 0) {
        return res.status(404).send('El enlace ya fue usado o no existe.')
      }

      const docItem = docs[0]
      const fields = docItem.fields || {}
      const status = fields.status?.stringValue
      const expiresAt = Number(fields.expiresAtMs?.integerValue || 0)

      if (status !== 'pending_verification') {
        return res.status(400).send('Este reporte ya fue confirmado.')
      }

      if (Date.now() > expiresAt) {
        return res.status(410).send('El enlace de verificación venció. Volvé a enviar el reporte.')
      }

      const patchUrl = `https://firestore.googleapis.com/v1/${docItem.name}?updateMask.fieldPaths=status&updateMask.fieldPaths=confirmedAt&updateMask.fieldPaths=tokenHash`
      const patchResp = await fetch(patchUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            status: { stringValue: 'open' },
            confirmedAt: { timestampValue: new Date().toISOString() },
            tokenHash: { stringValue: '' },
          },
        }),
      })

      if (!patchResp.ok) {
        return res.status(500).send('No pudimos confirmar el reporte.')
      }

      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return res.status(200).send(`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reporte confirmado · VillaguayConectado</title></head>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:48px auto;padding:20px;line-height:1.5;color:#1b1f1d">
  <h1 style="color:#0f5c5c">Reporte confirmado</h1>
  <p>Gracias por avisarnos. Un administrador de VillaguayConectado va a revisar tu reporte.</p>
  <p><a href="/servicios" style="color:#0f5c5c;font-weight:600">Volver al directorio de servicios</a></p>
</body></html>`)
    } catch {
      return res.status(500).send('Error interno al confirmar el reporte.')
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Método no permitido.' })
  }

  const body = req.body || {}
  const businessId = String(body.businessId ?? '').trim().slice(0, 64)
  const businessName = String(body.businessName ?? '').trim().slice(0, 160)
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254)
  const reason = String(body.reason ?? '').trim()
  const message = String(body.message ?? '').trim().slice(0, 600)

  if (!businessId || !businessName) {
    return res.status(400).json({ error: 'Falta identificar la ficha.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Ingresá un correo electrónico válido.' })
  }
  if (!VALID_REASONS.has(reason)) {
    return res.status(400).json({ error: 'Seleccioná un motivo válido.' })
  }
  if (message.length < 8) {
    return res.status(400).json({ error: 'Contanos brevemente el problema (mínimo 8 caracteres).' })
  }

  const ip = getClientIp(req)
  if (isRateLimited(ipHits, ip, MAX_PER_IP_PER_HOUR)) {
    return res.status(429).json({ error: 'Demasiados reportes desde esta conexión. Probá más tarde.' })
  }
  if (isRateLimited(emailHits, email, MAX_PER_EMAIL_PER_HOUR)) {
    return res.status(429).json({ error: 'Ya enviaste varios reportes recientemente con este correo.' })
  }

  try {
    const accessToken = await getFirestoreRestAccessToken(config.serviceAccount)

    // Deduplicación: evita reportes abiertos o pendientes del mismo correo para la misma ficha
    const existing = await runFirestoreQuery(config, accessToken, {
      from: [{ collectionId: 'business_reports' }],
      where: {
        compositeFilter: {
          op: 'AND',
          filters: [
            { fieldFilter: { field: { fieldPath: 'businessId' }, op: 'EQUAL', value: { stringValue: businessId } } },
            { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
            {
              fieldFilter: {
                field: { fieldPath: 'status' },
                op: 'IN',
                value: { arrayValue: { values: [{ stringValue: 'pending_verification' }, { stringValue: 'open' }] } },
              },
            },
          ],
        },
      },
      limit: 1,
    })

    if (existing.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un reporte abierto o pendiente de confirmación con este correo para esta ficha.',
      })
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashToken(rawToken)
    const nowMs = Date.now()
    const expiresAtMs = nowMs + TOKEN_TTL_MS

    const createUrl = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/business_reports`
    const createResp = await fetch(createUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          businessId: { stringValue: businessId },
          businessName: { stringValue: businessName },
          email: { stringValue: email },
          reason: { stringValue: reason },
          message: { stringValue: message },
          status: { stringValue: 'pending_verification' },
          tokenHash: { stringValue: tokenHash },
          expiresAtMs: { integerValue: String(expiresAtMs) },
          createdAt: { timestampValue: new Date(nowMs).toISOString() },
        },
      }),
    })

    if (!createResp.ok) {
      return res.status(500).json({ error: 'No pudimos registrar el reporte.' })
    }

    const origin = process.env.PUBLIC_APP_URL || `https://${req.headers.host || 'villaguay-conectado.vercel.app'}`
    const verifyUrl = `${origin}/api/business-reports?token=${encodeURIComponent(rawToken)}`

    const mailResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.resendFrom,
        to: [email],
        subject: `Confirmá tu reporte sobre ${businessName} · VillaguayConectado`,
        html: `<p>Recibimos un reporte sobre <strong>${businessName}</strong>.</p><p>Para confirmarlo y enviarlo al equipo de administración, hacé clic en el siguiente enlace (válido por 24 horas, un solo uso):</p><p><a href="${verifyUrl}">Confirmar reporte</a></p>`,
      }),
    })

    if (!mailResp.ok) {
      return res.status(502).json({ error: 'No pudimos enviar el correo de verificación.' })
    }

    return res.status(201).json({
      ok: true,
      message: 'Te enviamos un enlace a tu correo para confirmar el reporte.',
    })
  } catch {
    return res.status(500).json({ error: 'Error interno al procesar el reporte.' })
  }
}

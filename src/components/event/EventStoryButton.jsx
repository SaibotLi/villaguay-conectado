import { useState } from 'react'
import { Share2 } from 'lucide-react'
import Button from '../ui/Button/Button'
import { categoryLabel } from '../../utils/eventCategories'
import { formatDisplayDate } from '../../utils/dateUtils'

const WIDTH = 1080
const HEIGHT = 1920

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function wrapText(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines = []
  let current = words[0]
  for (let i = 1; i < words.length; i += 1) {
    const test = `${current} ${words[i]}`
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) break
    }
  }
  lines.push(current)
  const usedWords = lines.join(' ').split(/\s+/).length
  if (usedWords < words.length) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/\.*$/, '')}…`
  }
  return lines.slice(0, maxLines)
}

function loadCorsImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null)
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function generateEventStoryBlob(event) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo generar la historia.')

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  grad.addColorStop(0, '#0f5c5c')
  grad.addColorStop(1, '#062828')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Soft decorative glow
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.beginPath()
  ctx.arc(WIDTH - 100, 180, 280, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(80, HEIGHT - 200, 320, 0, Math.PI * 2)
  ctx.fill()

  const pad = 80
  let y = 128

  // Top label
  ctx.font = '700 32px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillStyle = '#f2c179'
  ctx.fillText(categoryLabel(event.category).toUpperCase(), pad, y)
  y += 56

  // Optional flyer image
  const flyer = await loadCorsImage(event.imageUrl?.trim())
  if (flyer) {
    const boxW = WIDTH - pad * 2
    const boxH = 820
    ctx.save()
    drawRoundedRect(ctx, pad, y, boxW, boxH, 32)
    ctx.clip()

    // Blurred/darkened fill backdrop so vertical or horizontal flyers never crop badly
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.fillRect(pad, y, boxW, boxH)
    const scale = Math.min(boxW / flyer.width, boxH / flyer.height)
    const drawW = flyer.width * scale
    const drawH = flyer.height * scale
    const drawX = pad + (boxW - drawW) / 2
    const drawY = y + (boxH - drawH) / 2
    ctx.drawImage(flyer, drawX, drawY, drawW, drawH)
    ctx.restore()

    drawRoundedRect(ctx, pad, y, boxW, boxH, 32)
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 3
    ctx.stroke()

    y += boxH + 64
  } else {
    y += 140
  }

  // Event Title
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 72px -apple-system, Segoe UI, Roboto, sans-serif'
  const titleLines = wrapText(ctx, event.title, WIDTH - pad * 2, flyer ? 3 : 4)
  for (const line of titleLines) {
    ctx.fillText(line, pad, y)
    y += 82
  }
  y += 26

  // Date & location card
  const infoCardH = event.location ? 200 : 124
  drawRoundedRect(ctx, pad, y, WIDTH - pad * 2, infoCardH, 28)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  drawRoundedRect(ctx, pad, y + 24, 12, infoCardH - 48, 6)
  ctx.fillStyle = '#f2c179'
  ctx.fill()

  const textX = pad + 44
  const maxTextW = WIDTH - pad * 2 - 80

  ctx.font = '700 38px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillStyle = '#d9f2f0'
  const dateText = `${formatDisplayDate(event.date)}${event.time ? ` · ${event.time} hs` : ''}`
  ctx.fillText(wrapText(ctx, dateText, maxTextW, 1)[0] || '', textX, y + 76)

  if (event.location) {
    ctx.font = '500 34px -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.fillText(wrapText(ctx, event.location, maxTextW, 1)[0] || '', textX, y + 142)
  }

  // Footer CTA promoting VillaguayConectado
  drawRoundedRect(ctx, pad, HEIGHT - 220, WIDTH - pad * 2, 132, 28)
  ctx.fillStyle = 'rgba(242,193,121,0.16)'
  ctx.fill()
  ctx.strokeStyle = '#f2c179'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 40px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('VillaguayConectado', pad + 40, HEIGHT - 158)

  ctx.fillStyle = '#ffe3b3'
  ctx.font = '600 28px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('Más eventos en villaguay-conectado.vercel.app', pad + 40, HEIGHT - 114)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('No se pudo exportar la imagen.'))
    }, 'image/png')
  })
}

export default function EventStoryButton({ event }) {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  async function handleGenerate() {
    if (!event || busy) return
    setBusy(true)
    setStatus('')
    try {
      const blob = await generateEventStoryBlob(event)
      const fileName = `historia-${(event.id || 'evento').slice(0, 16)}.png`
      const file = new File([blob], fileName, { type: 'image/png' })

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: event.title,
          text: `${event.title} — visto en VillaguayConectado`,
        })
        setStatus('Historia lista para compartir.')
      } else {
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        setStatus('Historia descargada (1080×1920).')
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setStatus('No pudimos generar la historia. Probá de nuevo.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button type="button" variant="secondary" disabled={busy} onClick={() => void handleGenerate()}>
      <Share2 size={16} aria-hidden="true" />
      {busy ? 'Generando…' : status || 'Historia para IG / WA'}
    </Button>
  )
}

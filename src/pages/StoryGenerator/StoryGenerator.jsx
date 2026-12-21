import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import { useApprovedEvents } from '../../hooks/useApprovedEvents'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { formatDayHeading, getArgentinaTodayIso, sortEventsByFilter } from '../../utils/dateUtils'
import { addDays, expandEvents } from '../../utils/recurrence'
import styles from './StoryGenerator.module.css'

const MAX_STORY_EVENTS = 4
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

function wrapText(ctx, text, maxWidth, maxLines = 2) {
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
  if (lines.length > maxLines) return lines.slice(0, maxLines)
  const usedWords = lines.join(' ').split(/\s+/).length
  if (usedWords < words.length) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/\.*$/, '')}…`
  }
  return lines
}

function renderStoryCanvas(canvas, { theme, eyebrow, title, subtitle, events, includePharmacy, footerUrl }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const isDark = theme === 'teal'
  const bgTop = isDark ? '#0f5c5c' : '#f4f7f6'
  const bgBottom = isDark ? '#072f2f' : '#e0ebe8'
  const textMain = isDark ? '#ffffff' : '#1b1f1d'
  const textMuted = isDark ? 'rgba(224,242,241,0.9)' : '#4d5752'
  const cardBg = isDark ? 'rgba(255,255,255,0.12)' : '#ffffff'
  const cardBorder = isDark ? 'rgba(255,255,255,0.2)' : '#d2dfdb'
  const accent = isDark ? '#f2c179' : '#a94b16'
  const primary = isDark ? '#d9f2f0' : '#0f5c5c'

  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  grad.addColorStop(0, bgTop)
  grad.addColorStop(1, bgBottom)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Decorative subtle circles
  ctx.save()
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,92,92,0.06)'
  ctx.beginPath()
  ctx.arc(WIDTH - 80, 180, 260, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(80, HEIGHT - 220, 300, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const pad = 80
  let y = 130

  // Brand top pill
  ctx.font = '700 32px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillStyle = accent
  ctx.fillText((eyebrow || 'AGENDA DE VILLAGUAY').toUpperCase(), pad, y)
  y += 88

  // Main Headline
  ctx.fillStyle = textMain
  ctx.font = '800 84px -apple-system, Segoe UI, Roboto, sans-serif'
  const titleLines = wrapText(ctx, title || '¿Qué hacer este finde?', WIDTH - pad * 2, 2)
  for (const line of titleLines) {
    ctx.fillText(line, pad, y)
    y += 96
  }

  if (subtitle.trim()) {
    y += 6
    ctx.font = '500 38px -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillStyle = textMuted
    const subLines = wrapText(ctx, subtitle, WIDTH - pad * 2, 2)
    for (const line of subLines) {
      ctx.fillText(line, pad, y)
      y += 48
    }
  }

  y += 54

  // Events list
  if (!events.length) {
    drawRoundedRect(ctx, pad, y, WIDTH - pad * 2, 240, 28)
    ctx.fillStyle = cardBg
    ctx.fill()
    ctx.strokeStyle = cardBorder
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = textMuted
    ctx.font = '600 38px -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText('Seleccioná hasta 4 eventos para armar la placa.', pad + 44, y + 132)
    y += 280
  } else {
    for (const ev of events) {
      const cardHeight = 228
      drawRoundedRect(ctx, pad, y, WIDTH - pad * 2, cardHeight, 30)
      ctx.fillStyle = cardBg
      ctx.fill()
      ctx.strokeStyle = cardBorder
      ctx.lineWidth = 2.5
      ctx.stroke()

      // Left accent bar
      drawRoundedRect(ctx, pad, y + 26, 12, cardHeight - 52, 6)
      ctx.fillStyle = accent
      ctx.fill()

      const textX = pad + 44
      const maxTextWidth = WIDTH - pad * 2 - 80

      ctx.font = '700 28px -apple-system, Segoe UI, Roboto, sans-serif'
      ctx.fillStyle = primary
      const dateStr = `${formatDayHeading(ev.date)}${ev.time ? ` · ${ev.time} hs` : ''}`
      ctx.fillText(dateStr, textX, y + 58)

      ctx.font = '800 42px -apple-system, Segoe UI, Roboto, sans-serif'
      ctx.fillStyle = textMain
      const evTitleLines = wrapText(ctx, ev.title, maxTextWidth, 2)
      let lineY = y + 114
      for (const line of evTitleLines) {
        ctx.fillText(line, textX, lineY)
        lineY += 48
      }

      if (ev.location) {
        ctx.font = '500 30px -apple-system, Segoe UI, Roboto, sans-serif'
        ctx.fillStyle = textMuted
        const locLine = wrapText(ctx, ev.location, maxTextWidth, 1)[0] || ''
        ctx.fillText(locLine, textX, y + cardHeight - 30)
      }

      y += cardHeight + 30
    }
  }

  // Optional pharmacy note
  if (includePharmacy) {
    const pillY = Math.max(y + 18, HEIGHT - 330)
    drawRoundedRect(ctx, pad, pillY, WIDTH - pad * 2, 108, 24)
    ctx.fillStyle = isDark ? 'rgba(242,193,121,0.18)' : '#fdf3e3'
    ctx.fill()
    ctx.strokeStyle = accent
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = isDark ? '#ffe3b3' : '#7a460b'
    ctx.font = '700 32px -apple-system, Segoe UI, Roboto, sans-serif'
    ctx.fillText('+ Farmacia de turno y teléfonos útiles en la app', pad + 40, pillY + 65)
  }

  // Bottom footer branding
  ctx.fillStyle = textMain
  ctx.font = '800 44px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText('VillaguayConectado', pad, HEIGHT - 135)

  ctx.fillStyle = textMuted
  ctx.font = '600 30px -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText(footerUrl || 'villaguay-conectado.vercel.app', pad, HEIGHT - 84)
}

export default function StoryGenerator() {
  useDocumentTitle('Generador de Historia · Admin')
  const { events, loading } = useApprovedEvents()
  const canvasRef = useRef(null)

  const todayIso = getArgentinaTodayIso()
  const upcomingEvents = useMemo(() => {
    const expanded = expandEvents(events || [], todayIso, addDays(todayIso, 45))
    return sortEventsByFilter(expanded, 'upcoming', todayIso).slice(0, 20)
  }, [events, todayIso])

  const [selectedIds, setSelectedIds] = useState(null)
  const [theme, setTheme] = useState('teal')
  const [eyebrow, setEyebrow] = useState('Agenda de Villaguay')
  const [title, setTitle] = useState('Este finde en Villaguay')
  const [subtitle, setSubtitle] = useState('Eventos y actividades confirmadas en la ciudad')
  const [includePharmacy, setIncludePharmacy] = useState(true)
  const [footerUrl, setFooterUrl] = useState('villaguay-conectado.vercel.app')

  const activeIds = useMemo(() => {
    if (selectedIds !== null) return selectedIds
    return upcomingEvents.slice(0, MAX_STORY_EVENTS).map((ev) => ev.id)
  }, [selectedIds, upcomingEvents])

  const selectedEvents = useMemo(
    () => upcomingEvents.filter((ev) => activeIds.includes(ev.id)).slice(0, MAX_STORY_EVENTS),
    [upcomingEvents, activeIds],
  )

  useEffect(() => {
    if (!canvasRef.current) return
    renderStoryCanvas(canvasRef.current, {
      theme,
      eyebrow,
      title,
      subtitle,
      events: selectedEvents,
      includePharmacy,
      footerUrl,
    })
  }, [theme, eyebrow, title, subtitle, selectedEvents, includePharmacy, footerUrl])

  function toggleEvent(id) {
    setSelectedIds((prev) => {
      const base = prev !== null ? prev : upcomingEvents.slice(0, MAX_STORY_EVENTS).map((ev) => ev.id)
      if (base.includes(id)) return base.filter((entry) => entry !== id)
      if (base.length >= MAX_STORY_EVENTS) return base
      return [...base, id]
    })
  }

  function handleDownload() {
    if (!canvasRef.current) return
    const link = document.createElement('a')
    link.download = `villaguay-conectado-historia-${todayIso}.png`
    link.href = canvasRef.current.toDataURL('image/png')
    link.click()
  }

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h1>Generador de Historia</h1>
          <p className={styles.subtitle}>Armá una imagen vertical (1080×1920) lista para Historias de Instagram y estados de WhatsApp.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button onClick={handleDownload}>
            <Download size={16} aria-hidden="true" />
            Descargar PNG
          </Button>
          <Button as={Link} to="/admin" variant="secondary">Volver al panel</Button>
        </div>
      </div>

      <div className={styles.layout}>
        <div className={styles.controls}>
          <div className={styles.card}>
            <h2>Texto y estilo</h2>
            <div className={styles.themeRow} role="group" aria-label="Estilo visual">
              <button
                type="button"
                className={`${styles.themeBtn} ${theme === 'teal' ? styles.themeBtnActive : ''}`}
                onClick={() => setTheme('teal')}
              >
                Verde Villaguay (oscuro)
              </button>
              <button
                type="button"
                className={`${styles.themeBtn} ${theme === 'light' ? styles.themeBtnActive : ''}`}
                onClick={() => setTheme('light')}
              >
                Editorial (claro)
              </button>
            </div>
            <label>
              Etiqueta superior
              <input type="text" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} maxLength={40} />
            </label>
            <label>
              Título principal
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={55} />
            </label>
            <label>
              Subtítulo
              <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={80} />
            </label>
            <label>
              Link al pie
              <input type="text" value={footerUrl} onChange={(e) => setFooterUrl(e.target.value)} maxLength={60} />
            </label>
            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={includePharmacy}
                onChange={(e) => setIncludePharmacy(e.target.checked)}
              />
              <span>Incluir recordatorio de farmacia de turno y teléfonos</span>
            </label>
          </div>

          <div className={styles.card}>
            <h2>Eventos ({selectedEvents.length}/{MAX_STORY_EVENTS})</h2>
            {loading ? (
              <p className={styles.meta}>Cargando agenda…</p>
            ) : upcomingEvents.length === 0 ? (
              <p className={styles.meta}>Todavía no hay próximos eventos aprobados en la agenda.</p>
            ) : (
              <div className={styles.eventList}>
                {upcomingEvents.map((ev) => {
                  const checked = activeIds.includes(ev.id)
                  const disabled = !checked && activeIds.length >= MAX_STORY_EVENTS
                  return (
                    <label
                      key={ev.id}
                      className={`${styles.eventOption} ${checked ? styles.eventOptionSelected : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleEvent(ev.id)}
                      />
                      <span className={styles.eventInfo}>
                        <strong>{ev.title}</strong>
                        <span>{formatDayHeading(ev.date)}{ev.time ? ` · ${ev.time} hs` : ''}{ev.location ? ` · ${ev.location}` : ''}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className={styles.previewWrap}>
          <div className={styles.canvasFrame}>
            <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className={styles.canvas} />
          </div>
          <p className={styles.meta}>Vista previa real · Descarga en 1080×1920 px (9:16)</p>
        </div>
      </div>
    </section>
  )
}

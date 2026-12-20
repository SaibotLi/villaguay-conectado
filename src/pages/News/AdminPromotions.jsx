import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button/Button'
import { usePublicServices } from '../../hooks/usePublicServices'
import { createPromotion, listPromotionMetrics, listPromotions, pausePromotion } from '../../services/promotionService'
import styles from './News.module.css'

const dateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short' })
const placementNames = { services: 'Servicios', news: 'Noticias' }

export default function AdminPromotions() {
  const { services, loadingOverrides } = usePublicServices()
  const [campaigns, setCampaigns] = useState(null)
  const [counts, setCounts] = useState({})
  const [placement, setPlacement] = useState('services')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    let active = true
    Promise.all([listPromotions(true), listPromotionMetrics()]).then(([items, metrics]) => {
      if (active) { setCampaigns(items); setCounts(metrics) }
    }).catch(() => {
      if (active) setError('No se pudo cargar el panel de destacados. Revisá las reglas de Firestore.')
    })
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  async function save(action) {
    setError('')
    setBusy(true)
    try {
      await action()
      setCampaigns(await listPromotions(true))
      setCounts(await listPromotionMetrics())
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó el cambio.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const business = services.find((item) => item.id === data.get('businessId'))
    const startDate = data.get('startDate')
    const endDate = data.get('endDate')
    void save(async () => {
      const start = new Date(`${startDate}T00:00:00-03:00`).getTime()
      const end = new Date(`${endDate}T00:00:00-03:00`).getTime() + 86400000
      const current = await listPromotions(true)
      const overlaps = current.filter((item) => item.enabled && item.placement === placement &&
        item.startsAt.toMillis() < end && start < item.endsAt.toMillis())
      if (overlaps.some((item) => item.businessId === business?.id)) {
        throw new Error('Este comercio ya tiene una campaña en esa sección durante esas fechas.')
      }
      const occupied = overlaps.filter((item) => placement === 'news' || item.category === business?.category)
      if (occupied.length >= (placement === 'news' ? 1 : 2)) {
        throw new Error('Los cupos para esas fechas ya están ocupados.')
      }
      await createPromotion({ business, placement, startDate, endDate })
      form.reset()
    })
  }

  const businesses = new Map(services.map((item) => [item.id, item.name]))

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h1>Panel de destacados</h1>
        <Button as={Link} to="/admin" variant="secondary">Volver al panel</Button>
      </div>
      {error && <p role="alert">{error}</p>}
      <form className={styles.form} onSubmit={submit}>
        <h2>Nueva campaña</h2>
        <label>Sección<select value={placement} onChange={(event) => setPlacement(event.target.value)}>
          <option value="services">Servicios · dos cupos por rubro</option>
          <option value="news">Noticias · un cupo</option>
        </select></label>
        <label>Comercio<select name="businessId" defaultValue="" required>
          <option value="" disabled>Elegí una ficha publicada</option>
          {services.filter((item) => placement === 'news' || item.category).map((item) => (
            <option key={item.id} value={item.id}>{item.name}{item.address ? ` · ${item.address}` : ''}</option>
          ))}
        </select></label>
        <label>Desde<input name="startDate" type="date" required /></label>
        <label>Hasta, inclusive<input name="endDate" type="date" required /></label>
        <Button type="submit" disabled={busy || !campaigns || loadingOverrides}>Activar campaña</Button>
      </form>
      <h2>Campañas</h2>
      {!campaigns && !error && <p role="status">Cargando campañas…</p>}
      {campaigns?.length === 0 && <p>Todavía no hay campañas.</p>}
      <div className={styles.list}>
        {campaigns?.map((item) => (
          <article key={item.id} className={styles.card}>
            <span className={styles.category}>{placementNames[item.placement]} · Patrocinado</span>
            <h3>{businesses.get(item.businessId) || item.businessId}</h3>
            <p>{dateFormat.format(item.startsAt.toDate())} al {dateFormat.format(item.endsAt.toMillis() - 1)}</p>
            <p className={styles.meta}>{!item.enabled ? 'Pausada' : item.endsAt.toMillis() <= now ? 'Vencida' : item.startsAt.toMillis() > now ? 'Programada' : 'Activa'}</p>
            <p>{counts[item.id]?.impressions || 0} impresiones · {counts[item.id]?.count || 0} clics</p>
            {item.enabled && item.endsAt.toMillis() > now && <Button variant="secondary" disabled={busy} onClick={() => void save(() => pausePromotion(item.id))}>Pausar</Button>}
          </article>
        ))}
      </div>
    </section>
  )
}

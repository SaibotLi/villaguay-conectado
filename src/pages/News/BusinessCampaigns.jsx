import { useEffect, useState } from 'react'
import { listBusinessCampaigns } from '../../services/promotionService'
import styles from './News.module.css'

const dateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short' })

export default function BusinessCampaigns({ businessId }) {
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    listBusinessCampaigns(businessId).then((result) => {
      if (active) setItems(result.sort((a, b) => b.startsAt.toMillis() - a.startsAt.toMillis()))
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [businessId])

  return (
    <section className={styles.section} aria-labelledby="business-campaigns">
      <h2 id="business-campaigns">Campañas patrocinadas</h2>
      {failed && <p role="alert">No pudimos cargar las métricas de tus campañas.</p>}
      {!failed && items === null && <p role="status">Cargando campañas…</p>}
      {items?.length === 0 && <p>Todavía no hay campañas para esta ficha.</p>}
      <div className={styles.list}>
        {items?.map((item) => (
          <article className={styles.card} key={item.id}>
            <h3>{item.placement === 'news' ? 'Noticias' : 'Servicios'}</h3>
            <p>{dateFormat.format(item.startsAt.toDate())} al {dateFormat.format(item.endsAt.toMillis() - 1)}</p>
            <p>{item.metrics.impressions || 0} impresiones · {item.metrics.count || 0} clics a tu ficha</p>
          </article>
        ))}
      </div>
    </section>
  )
}

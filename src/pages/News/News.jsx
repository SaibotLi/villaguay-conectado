import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import { listNews } from '../../services/newsService'
import styles from './News.module.css'

const dateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', dateStyle: 'medium' })

function NewsCard({ item, compact }) {
  const Heading = compact ? 'h3' : 'h2'
  return (
    <article className={styles.card}>
      {!compact && <span className={styles.category}>{item.category}</span>}
      <Heading>{item.title}</Heading>
      <p className={styles.meta}>{item.source} · <time dateTime={item.sourceDate}>{dateFormat.format(new Date(item.sourceDate))}</time></p>
      {!compact && <p>{item.summary}</p>}
      <a className={styles.source} href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
        Leer en {item.source} <ExternalLink size={14} aria-hidden="true" />
      </a>
    </article>
  )
}

export default function News({ compact = false }) {
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    listNews({ size: compact ? 3 : 30 }).then((result) => {
      if (active) setItems(result)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [compact])

  if (compact && !items?.length) return null
  const Heading = compact ? 'h2' : 'h1'

  return (
    <section className={styles.section} aria-labelledby="news-heading">
      <div className={styles.header}>
        <Heading id="news-heading">{compact ? 'Últimas noticias' : 'Noticias de Villaguay'}</Heading>
        {compact && <Button as={Link} to="/noticias" variant="secondary">Ver todas las noticias</Button>}
      </div>
      {failed && <p role="alert">No pudimos cargar las noticias. Probá de nuevo más tarde.</p>}
      {!failed && items === null && <p role="status">Cargando noticias…</p>}
      {items?.length === 0 && <p>Todavía no hay noticias publicadas.</p>}
      {items?.length > 0 && (
        <div className={styles.list}>{items.map((item) => <NewsCard key={item.id} item={item} compact={compact} />)}</div>
      )}
    </section>
  )
}

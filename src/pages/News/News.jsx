import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import { listNews } from '../../services/newsService'
import { NewsSponsor } from './PromotedBusinesses'
import starterNews from './starterNews'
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

  const visibleItems = failed ? starterNews.slice(0, compact ? 3 : undefined) : items
  if (compact && !visibleItems?.length) return null
  const Heading = compact ? 'h2' : 'h1'

  return (
    <section className={styles.section} aria-labelledby="news-heading">
      <div className={styles.header}>
        <Heading id="news-heading">{compact ? 'Últimas noticias' : 'Noticias de Villaguay'}</Heading>
        {compact && <Button as={Link} to="/noticias" variant="secondary">Ver todas las noticias</Button>}
      </div>
      {failed && (
        <p className={styles.meta}>
          Selección inicial de noticias. Para consultar las últimas publicaciones, visitá{' '}
          <a href="https://infor-villaguay.com/" target="_blank" rel="noopener noreferrer">Infor Villaguay</a>.
        </p>
      )}
      {!failed && items === null && <p role="status">Cargando noticias…</p>}
      {items?.length === 0 && <p>Todavía no hay noticias publicadas.</p>}
      {visibleItems?.length > 0 && (
        <div className={compact ? styles.list : styles.newsFeed}>
          {visibleItems.map((item, index) => (
            <Fragment key={item.id || item.sourceUrl}>
              <NewsCard item={item} compact={compact} />
              {!compact && !failed && index === Math.min(1, visibleItems.length - 1) && <NewsSponsor />}
            </Fragment>
          ))}
        </div>
      )}
    </section>
  )
}
